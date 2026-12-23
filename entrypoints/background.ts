import { createContextGuard } from '../src/collectors/context';
import { formObservationSchema, inspectForms } from '../src/collectors/forms';
import { inspectMetaCsp, metaCspObservationSchema } from '../src/collectors/meta-csp';
import { inspectResources, resourceObservationSchema } from '../src/collectors/resources';
import { sanitizeEvidence } from '../src/collectors/sanitize';
import { inspectStorage, storageFactsSchema } from '../src/collectors/storage';
import type { Coverage, Evidence, ScanContext } from '../src/contracts/scan';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../src/security/scanner';
import { isPanelSender, parsePanelCommand, type PanelState } from '../src/sidepanel/protocol';

type ConsentRequest = {
  requestId: string;
  tabId: number;
  windowId: number;
  documentId?: string;
  origin?: string;
  workerInstanceId: string;
  generation: number;
};

export default defineBackground(() => {
  const guard = createContextGuard();
  const workerInstanceId = crypto.randomUUID();
  const ports = new Set<chrome.runtime.Port>();
  let state: PanelState = { phase: 'IDLE' };
  let selectedTab: number | undefined;
  let selectedWindow: number | undefined;
  let request: ConsentRequest | undefined;
  let revision = 0;

  function publish(next: PanelState) {
    state = next;
    for (const port of ports) {
      try { port.postMessage(next); } catch { ports.delete(port); }
    }
  }

  function interrupt(reason: Extract<PanelState, { phase: 'INTERRUPTED' }>['reason'], tabId?: number) {
    if (selectedTab === undefined || (tabId !== undefined && selectedTab !== tabId)) return;
    revision++;
    guard.reset();
    request = undefined;
    selectedTab = undefined;
    selectedWindow = undefined;
    publish({ phase: 'INTERRUPTED', reason });
  }

  function projectEvidence(
    context: ScanContext,
    local: ReturnType<typeof storageFactsSchema.parse>,
    session: ReturnType<typeof storageFactsSchema.parse>,
    resources: ReturnType<typeof resourceObservationSchema.parse>,
    forms: ReturnType<typeof formObservationSchema.parse>,
    metaCsp: ReturnType<typeof metaCspObservationSchema.parse>,
  ): { evidence: Evidence[]; coverage: Record<V1RuleId, Coverage> } {
    const evidence: Evidence[] = [];
    function add(kind: 'storage' | 'resource' | 'form' | 'meta' | 'csp-inline' | 'csp-frame-ancestors' | 'sri-validation', facts: unknown) {
      const item = sanitizeEvidence({ evidenceId: crypto.randomUUID(), scanId: context.scanId, documentId: context.documentId, observedAt: context.startedAt, kind, source: kind === 'csp-inline' || kind === 'csp-frame-ancestors' ? 'meta' : kind === 'sri-validation' ? 'resource' : kind, facts });
      if (!item) throw new Error('Invalid evidence');
      evidence.push(item);
    }
    if (local.status !== 'UNAVAILABLE' || local.credentialStatus !== 'UNAVAILABLE') add('storage', { area: 'localStorage', jwtLike: local.jwtLike, credentialClasses: local.credentialClasses, credentialStatus: local.credentialStatus });
    if (session.status !== 'UNAVAILABLE' || session.credentialStatus !== 'UNAVAILABLE') add('storage', { area: 'sessionStorage', jwtLike: session.jwtLike, credentialClasses: session.credentialClasses, credentialStatus: session.credentialStatus });
    for (const facts of resources.resources) add('resource', facts);
    for (const facts of forms.targets) add('form', facts);
    for (const scriptPolicy of metaCsp.policies) add('meta', { cspPresent: true, scriptPolicy });
    const remaining = Math.max(0, 1000 - evidence.length);
    for (const facts of metaCsp.inline.contexts.slice(0, remaining)) add('csp-inline', facts);
    function appendSummary(kind: 'csp-frame-ancestors' | 'sri-validation', facts: typeof metaCsp.frameAncestors | typeof resources.integrityValidation): Coverage['status'] {
      if (facts.status === 'UNAVAILABLE') return 'UNAVAILABLE';
      if (evidence.length >= 1000) return 'PARTIAL';
      add(kind, facts);
      return facts.status;
    }
    const frameAncestorCoverage = appendSummary('csp-frame-ancestors', metaCsp.frameAncestors);
    const integrityValidationCoverage = appendSummary('sri-validation', resources.integrityValidation);
    const credentialStatuses = [local.credentialStatus, session.credentialStatus];
    const credentialCoverage = credentialStatuses.every(status => status === 'COMPLETE') ? 'COMPLETE' : credentialStatuses.every(status => status === 'UNAVAILABLE') ? 'UNAVAILABLE' : 'PARTIAL';
    const coverage: Record<V1RuleId, Coverage> = {
      'SEC-011': { source: 'meta', status: frameAncestorCoverage, reason: 'CSP meta frame ancestor declarations', limits: ['Only DOM declarations; framing defenses and HTTP headers are not evaluated.', 'At most 500 meta elements; policy text limited to 65536 code units.'] },
      'SEC-012': { source: 'resource', status: integrityValidationCoverage, reason: 'External script integrity structure', limits: ['Structure only; no resource downloads, hashing or digest correspondence.', 'At most 16384 integrity code units and 256 tokens per declaration.'] },
      'SEC-013': { source: 'meta', status: metaCsp.inline.contexts.length > remaining ? 'PARTIAL' : metaCsp.inline.status, reason: 'Main document CSP meta inline declarations', limits: ['Only script elements and event attributes are summarized.', 'Declarations are evaluated per meta policy; headers and the combined effective policy are not evaluated.', 'At most 500 meta elements and policies; inline policy text limited to 65536 code units.'] },
      'SEC-014': { source: 'storage', status: credentialCoverage, reason: 'Potential credentials in Web Storage', limits: ['At most 1000 entries per area; keys limited to 256 code units and candidate values to 4096.', 'Explicit key and value heuristics only; nested data and credential validity are not evaluated.', 'JWT entries are excluded individually; names and values are not retained.'] },
      'SEC-005': { source: 'storage', status: local.status, reason: 'localStorage snapshot', limits: ['At most 1000 entries inspected; values and keys are not retained.'] },
      'SEC-006': { source: 'storage', status: session.status, reason: 'sessionStorage snapshot', limits: ['At most 1000 entries inspected; values and keys are not retained.'] },
      'SEC-009': { source: 'resource', status: resources.resourceCoverage, reason: 'Main document resource references', limits: ['At most 500 HTTP or HTTPS references from 1000 elements.', 'CSS dependencies, srcset, frames and runtime network requests are not inspected.', 'References do not prove loading, blocking or upgrades.'] },
      'SEC-010': { source: 'resource', status: resources.scriptCoverage, reason: 'Main document external script declarations', limits: ['At most 500 HTTP or HTTPS references from 1000 elements.', 'Nonempty integrity is a declaration, not hash validation or browser enforcement.'] },
      'SEC-002': { source: 'meta', status: metaCsp.status, reason: 'Main document CSP meta declarations', limits: ['Only applicable script-src or default-src source lists are summarized.', 'Multiple policies are evaluated independently; the combined effective policy is not inferred.'] },
      'SEC-015': { source: 'form', status: forms.status, reason: 'Main document form destinations', limits: ['At most 500 forms and 1000 submit controls are inspected.', 'Declarations do not prove submission or data transmission.'] },
    };
    return { evidence, coverage };
  }

  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'wsk-panel' || !isPanelSender(port.sender, chrome.runtime.id)) { port.disconnect(); return; }
    ports.add(port);
    port.onDisconnect.addListener(() => {
      ports.delete(port);
      if (selectedTab !== undefined) interrupt('CONNECTION_LOST');
    });
    port.onMessage.addListener(value => {
      const command = parsePanelCommand(value);
      if (!command || !ports.has(port) || !request || request.requestId !== command.requestId || request.documentId === undefined || request.origin === undefined || request.workerInstanceId !== workerInstanceId) return;
      const accepted = request;
      request = undefined;
      const startRevision = ++revision;
      publish({ phase: 'SCANNING' });
      void scan(accepted, port, startRevision);
    });
    port.postMessage(state);
  });

  chrome.webNavigation.onBeforeNavigate.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onCommitted.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onHistoryStateUpdated.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(event => { if (event.frameId === 0) interrupt('NAVIGATION', event.tabId); });
  chrome.tabs.onRemoved.addListener(tabId => interrupt('TAB_CLOSED', tabId));
  chrome.tabs.onActivated.addListener(info => {
    if (selectedTab !== undefined && (selectedTab !== info.tabId || selectedWindow !== info.windowId)) interrupt('TAB_CHANGED');
  });
  chrome.windows.onFocusChanged.addListener(windowId => {
    if (selectedWindow !== undefined && selectedWindow !== windowId) interrupt('TAB_CHANGED');
  });
  chrome.permissions.onRemoved.addListener(() => interrupt('PERMISSION_REMOVED'));

  chrome.action.onClicked.addListener(tab => {
    if (tab.windowId !== undefined) void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    if (selectedTab !== undefined) interrupt('NEW_SCAN');
    else revision++;
    guard.reset();
    request = undefined;
    selectedTab = undefined;
    selectedWindow = undefined;

    if (tab.id === undefined || tab.windowId === undefined || !tab.active) {
      revision++;
      publish({ phase: 'ERROR', reason: 'TAB' });
      return;
    }

    const pending: ConsentRequest = {
      requestId: crypto.randomUUID(),
      tabId: tab.id,
      windowId: tab.windowId,
      workerInstanceId,
      generation: ++revision,
    };
    request = pending;
    selectedTab = pending.tabId;
    selectedWindow = pending.windowId;
    publish({ phase: 'CONSENT_PREPARING' });

    void (async () => {
      try {
        const [frame, currentTab, focusedWindow] = await Promise.all([
          chrome.webNavigation.getFrame({ tabId: pending.tabId, frameId: 0 }),
          chrome.tabs.get(pending.tabId),
          chrome.windows.getLastFocused(),
        ]);
        if (revision !== pending.generation || request !== pending || pending.workerInstanceId !== workerInstanceId) return;
        if (!frame?.documentId || frame.documentLifecycle !== 'active') throw new Error('Document identity unavailable');
        if (currentTab.id !== pending.tabId || currentTab.windowId !== pending.windowId || !currentTab.active || focusedWindow.id !== pending.windowId) {
          interrupt('TAB_CHANGED');
          return;
        }
        const origin = new URL(frame.url).origin;
        if (!origin.startsWith('https://') && !origin.startsWith('http://')) throw new Error('Unsupported page');
        pending.documentId = frame.documentId;
        pending.origin = origin;
        publish({ phase: 'CONSENT_PENDING', requestId: pending.requestId });
      } catch {
        if (revision !== pending.generation || request !== pending) return;
        revision++;
        request = undefined;
        selectedTab = undefined;
        selectedWindow = undefined;
        publish({ phase: 'ERROR', reason: 'FRAME_BEFORE' });
      }
    })();
  });

  async function scan(accepted: ConsentRequest, port: chrome.runtime.Port, startRevision: number) {
    let stage: Extract<PanelState, { phase: 'ERROR' }>['reason'] = 'FRAME_BEFORE';
    const isCurrent = () => revision === startRevision
      && accepted.workerInstanceId === workerInstanceId
      && selectedTab === accepted.tabId
      && selectedWindow === accepted.windowId
      && ports.has(port);
    async function contextChange(): Promise<'TAB_CHANGED' | 'NAVIGATION' | undefined> {
      const [currentTab, focusedWindow, frame] = await Promise.all([
        chrome.tabs.get(accepted.tabId),
        chrome.windows.getLastFocused(),
        chrome.webNavigation.getFrame({ tabId: accepted.tabId, frameId: 0 }),
      ]);
      if (!isCurrent()) return;
      if (currentTab.id !== accepted.tabId || currentTab.windowId !== accepted.windowId || !currentTab.active || focusedWindow.id !== accepted.windowId) return 'TAB_CHANGED';
      if (frame?.documentLifecycle !== 'active' || frame.documentId !== accepted.documentId || new URL(frame.url).origin !== accepted.origin) return 'NAVIGATION';
    }
    function stopIfChanged(reason: 'TAB_CHANGED' | 'NAVIGATION' | undefined): boolean {
      if (!isCurrent()) return true;
      if (reason) { interrupt(reason); return true; }
      return false;
    }

    try {
      let changed = await contextChange();
      if (stopIfChanged(changed)) return;
      const scanId = guard.begin(accepted.tabId, accepted.documentId!);
      const context: ScanContext = {
        scanId,
        tabId: accepted.tabId,
        frameId: 0,
        documentId: accepted.documentId!,
        navigationId: crypto.randomUUID(),
        origin: accepted.origin!,
        startedAt: new Date().toISOString(),
        phase: 'COLLECTING',
      };
      const target = { tabId: accepted.tabId, documentIds: [accepted.documentId!] };
      stage = 'EXECUTION';
      const collected = await Promise.all([
        chrome.scripting.executeScript({ target, func: inspectStorage, args: ['localStorage'] }),
        chrome.scripting.executeScript({ target, func: inspectStorage, args: ['sessionStorage'] }),
        chrome.scripting.executeScript({ target, func: inspectResources }),
        chrome.scripting.executeScript({ target, func: inspectForms }),
        chrome.scripting.executeScript({ target, func: inspectMetaCsp }),
      ]);
      if (!isCurrent()) return;
      stage = 'RESULT_IDENTITY';
      for (const results of collected) {
        const result = results.length === 1 ? results[0] : undefined;
        if (!result || !guard.accept(scanId, { tabId: accepted.tabId, frameId: result.frameId, documentId: result.documentId })) throw new Error('Document mismatch');
      }
      stage = 'OBSERVATION';
      const local = storageFactsSchema.parse(collected[0][0]!.result);
      const session = storageFactsSchema.parse(collected[1][0]!.result);
      const resources = resourceObservationSchema.parse(collected[2][0]!.result);
      const forms = formObservationSchema.parse(collected[3][0]!.result);
      const metaCsp = metaCspObservationSchema.parse(collected[4][0]!.result);
      stage = 'FRAME_AFTER';
      changed = await contextChange();
      if (stopIfChanged(changed)) return;
      stage = 'EVIDENCE';
      const { evidence, coverage } = projectEvidence(context, local, session, resources, forms, metaCsp);
      const findingIds = Object.fromEntries(v1RuleIds.map(rule => [rule, crypto.randomUUID()])) as Record<V1RuleId, string>;
      publish({ phase: 'COMPLETE', result: evaluateScan(context, evidence, coverage, findingIds), evidence });
    } catch {
      if (!isCurrent()) return;
      guard.reset();
      selectedTab = undefined;
      selectedWindow = undefined;
      revision++;
      publish({ phase: 'ERROR', reason: stage });
    }
  }
});
