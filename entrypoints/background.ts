import { createContextGuard } from '../src/collectors/context';
import { sanitizeEvidence } from '../src/collectors/sanitize';
import { inspectStorage, storageFactsSchema } from '../src/collectors/storage';
import { inspectResources, resourceObservationSchema } from '../src/collectors/resources';
import { isPanelSender, type PanelState } from '../src/sidepanel/protocol';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../src/security/scanner';
import type { Coverage, Evidence, ScanContext } from '../src/contracts/scan';

export default defineBackground(() => {
  const guard = createContextGuard();
  const ports = new Set<chrome.runtime.Port>();
  let state: PanelState = { phase: 'IDLE' };
  let selectedTab: number | undefined;
  let revision = 0;

  function publish(next: PanelState) {
    state = next;
    for (const port of ports) { try { port.postMessage(next); } catch { ports.delete(port); } }
  }
  function interrupt(reason: Extract<PanelState, { phase: 'INTERRUPTED' }>['reason'], tabId?: number) {
    if (selectedTab === undefined || (tabId !== undefined && selectedTab !== tabId)) return;
    revision++;
    guard.reset();
    selectedTab = undefined;
    publish({ phase: 'INTERRUPTED', reason });
  }
  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'wsk-panel' || !isPanelSender(port.sender, chrome.runtime.id)) { port.disconnect(); return; }
    ports.add(port);
    port.onDisconnect.addListener(() => ports.delete(port));
    port.postMessage(state);
  });
  chrome.webNavigation.onBeforeNavigate.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onCommitted.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onHistoryStateUpdated.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.tabs.onRemoved.addListener(tabId => interrupt('TAB_CLOSED', tabId));
  chrome.tabs.onActivated.addListener(info => { if (selectedTab !== undefined && selectedTab !== info.tabId) interrupt('TAB_CHANGED'); });
  chrome.permissions.onRemoved.addListener(() => interrupt('PERMISSION_REMOVED'));

  chrome.action.onClicked.addListener(tab => {
    if (tab.windowId !== undefined) void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    interrupt('NEW_SCAN');
    if (tab.id === undefined || !tab.active) { publish({ phase: 'ERROR', reason: 'TAB' }); return; }
    const tabId = tab.id;
    selectedTab = tabId;
    const startRevision = ++revision;
    publish({ phase: 'SCANNING' });
    void (async () => {
      let stage: Extract<PanelState, { phase: 'ERROR' }>['reason'] = 'FRAME_BEFORE';
      try {
        const before = await chrome.webNavigation.getFrame({ tabId, frameId: 0 });
        if (revision !== startRevision) return;
        if (!before?.documentId || before.documentLifecycle !== 'active') throw new Error('Document identity unavailable');
        const origin = new URL(before.url).origin;
        if (!origin.startsWith('https://') && !origin.startsWith('http://')) throw new Error('Unsupported page');
        const scanId = guard.begin(tabId, before.documentId);
        const context: ScanContext = { scanId, tabId, frameId: 0, documentId: before.documentId, navigationId: crypto.randomUUID(), origin, startedAt: new Date().toISOString(), phase: 'COLLECTING' };
        const target = { tabId, documentIds: [before.documentId] };
        stage = 'EXECUTION';
        const collected = await Promise.all([
          chrome.scripting.executeScript({ target, func: inspectStorage, args: ['localStorage'] }),
          chrome.scripting.executeScript({ target, func: inspectStorage, args: ['sessionStorage'] }),
          chrome.scripting.executeScript({ target, func: inspectResources }),
        ]);
        if (revision !== startRevision) return;
        stage = 'RESULT_IDENTITY';
        for (const results of collected) {
          const result = results.length === 1 ? results[0] : undefined;
          if (!result || !guard.accept(scanId, { tabId, frameId: result.frameId, documentId: result.documentId })) throw new Error('Document mismatch');
        }
        stage = 'OBSERVATION';
        const local = storageFactsSchema.parse(collected[0][0]!.result);
        const session = storageFactsSchema.parse(collected[1][0]!.result);
        const resources = resourceObservationSchema.parse(collected[2][0]!.result);
        stage = 'FRAME_AFTER';
        const after = await chrome.webNavigation.getFrame({ tabId, frameId: 0 });
        if (revision !== startRevision) return;
        if (!after || after.documentLifecycle !== 'active' || !guard.accept(scanId, { tabId, frameId: 0, documentId: after.documentId })) throw new Error('Document changed');
        stage = 'EVIDENCE';
        const evidence: Evidence[] = [];
        function add(kind: 'storage' | 'resource', facts: unknown) {
          const item = sanitizeEvidence({ evidenceId: crypto.randomUUID(), scanId, documentId: before!.documentId, observedAt: context.startedAt, kind, source: kind, facts });
          if (!item) throw new Error('Invalid evidence');
          evidence.push(item);
        }
        if (local.status !== 'UNAVAILABLE') add('storage', { area: 'localStorage', jwtLike: local.jwtLike });
        if (session.status !== 'UNAVAILABLE') add('storage', { area: 'sessionStorage', jwtLike: session.jwtLike });
        for (const facts of resources.resources) add('resource', facts);
        const coverage: Record<V1RuleId, Coverage> = {
          'SEC-005': { source: 'storage', status: local.status, reason: 'localStorage snapshot', limits: ['At most 1000 entries inspected; values and keys are not retained.'] },
          'SEC-006': { source: 'storage', status: session.status, reason: 'sessionStorage snapshot', limits: ['At most 1000 entries inspected; values and keys are not retained.'] },
          'SEC-009': { source: 'resource', status: resources.resourceCoverage, reason: 'Main document resource references', limits: ['At most 500 HTTP or HTTPS references from 1000 elements.', 'CSS dependencies, srcset, frames and runtime network requests are not inspected.', 'References do not prove loading, blocking or upgrades.'] },
          'SEC-010': { source: 'resource', status: resources.scriptCoverage, reason: 'Main document external script declarations', limits: ['At most 500 HTTP or HTTPS references from 1000 elements.', 'Nonempty integrity is a declaration, not hash validation or browser enforcement.'] },
        };
        const findingIds = Object.fromEntries(v1RuleIds.map(rule => [rule, crypto.randomUUID()])) as Record<V1RuleId, string>;
        publish({ phase: 'COMPLETE', result: evaluateScan(context, evidence, coverage, findingIds), evidence });
      } catch {
        if (revision !== startRevision) return;
        guard.reset(); selectedTab = undefined; revision++;
        publish({ phase: 'ERROR', reason: stage });
      }
    })();
  });
});
