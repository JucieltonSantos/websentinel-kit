import { z } from 'zod';
import { createContextGuard } from '../src/collectors/context';
import { sanitizeEvidence } from '../src/collectors/sanitize';
import { inspectLocalStorage } from '../src/collectors/storage';
import { isPanelSender, type PartialResult } from '../src/collectors/partial-result';
import { evaluateStorage } from '../src/security/storage';

export default defineBackground(() => {
  const guard = createContextGuard();
  const ports = new Set<chrome.runtime.Port>();
  const observation = z.strictObject({ status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), jwtLike: z.boolean() });
  let state: PartialResult = { phase: 'IDLE' };
  let selectedTab: number | undefined;
  let revision = 0;

  function publish(next: PartialResult) {
    state = next;
    for (const port of ports) { try { port.postMessage(next); } catch { ports.delete(port); } }
  }
  function interrupt(reason: Extract<PartialResult, { phase: 'INTERRUPTED' }>['reason'], tabId?: number) {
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
      let stage: Extract<PartialResult, { phase: 'ERROR' }>['reason'] = 'FRAME_BEFORE';
      try {
        const before = await chrome.webNavigation.getFrame({ tabId, frameId: 0 });
        if (revision !== startRevision) return;
        if (!before?.documentId || before.documentLifecycle !== 'active') throw new Error('Document identity unavailable');
        const scanId = guard.begin(tabId, before.documentId);
        stage = 'EXECUTION';
        const results = await chrome.scripting.executeScript({ target: { tabId, documentIds: [before.documentId] }, func: inspectLocalStorage });
        if (revision !== startRevision) return;
        stage = 'RESULT_IDENTITY';
        const result = results.length === 1 ? results[0] : undefined;
        if (!result || !guard.accept(scanId, { tabId, frameId: result.frameId, documentId: result.documentId })) throw new Error('Document mismatch');
        stage = 'OBSERVATION';
        const facts = observation.safeParse(result.result);
        if (!facts.success || (facts.data.status === 'UNAVAILABLE' && facts.data.jwtLike)) throw new Error('Invalid observation');
        stage = 'FRAME_AFTER';
        const after = await chrome.webNavigation.getFrame({ tabId, frameId: 0 });
        if (revision !== startRevision) return;
        if (!after || after.documentLifecycle !== 'active' || !guard.accept(scanId, { tabId, frameId: 0, documentId: after.documentId })) throw new Error('Document changed');
        if (facts.data.status === 'UNAVAILABLE') {
          publish({ phase: 'COMPLETE', evaluation: 'NOT_EVALUATED', coverage: 'UNAVAILABLE' });
          return;
        }
        stage = 'EVIDENCE';
        const evidence = sanitizeEvidence({ evidenceId: crypto.randomUUID(), scanId, documentId: before.documentId, observedAt: new Date().toISOString(), kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: facts.data.jwtLike } });
        if (!evidence) throw new Error('Invalid evidence');
        publish({ phase: 'COMPLETE', evaluation: evaluateStorage(facts.data), coverage: facts.data.status });
      } catch {
        if (revision !== startRevision) return;
        guard.reset(); selectedTab = undefined; revision++;
        publish({ phase: 'ERROR', reason: stage });
      }
    })();
  });
});
