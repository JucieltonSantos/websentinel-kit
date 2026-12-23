import { afterEach, describe, expect, it, vi } from 'vitest';
import { parsePanelState } from '../../src/sidepanel/protocol';

function event() {
  const handlers: ((...args: any[]) => any)[] = [];
  return { addListener(fn: (...args: any[]) => any) { handlers.push(fn); }, emit(...args: any[]) { for (const fn of handlers) fn(...args); }, count: () => handlers.length };
}

function setup() {
  const action = event(), connect = event(), before = event(), committed = event(), history = event(), fragment = event(), removed = event(), activated = event(), permission = event(), focus = event(), permissionAdded = event();
  const frame = { documentId: '22222222-2222-4222-8222-222222222222', documentLifecycle: 'active', url: 'https://fixture.test/?SYNTHETIC_SECRET' };
  const getFrame = vi.fn().mockResolvedValue(frame);
  const getTab = vi.fn().mockResolvedValue({ id: 1, windowId: 1, active: true });
  const getLastFocused = vi.fn().mockResolvedValue({ id: 1 });
  const executeScript = vi.fn().mockImplementation(async ({ func }: { func: { name: string } }) => [{ frameId: 0, documentId: frame.documentId, result: func.name === 'inspectResources' ? { integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'COMPLETE' }, resources: [{ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' }], resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE' } : func.name === 'inspectForms' ? { targets: [], status: 'COMPLETE' } : func.name === 'inspectMetaCsp' ? { frameAncestors: { metaObserved: false, declarationObserved: false, status: 'COMPLETE' }, policies: [], status: 'COMPLETE', inline: { contexts: [], status: 'COMPLETE' } } : { status: 'COMPLETE', jwtLike: true, credentialClasses: [], credentialStatus: 'COMPLETE' } }]);
  const chrome = { runtime: { id: 'test-extension', onConnect: connect }, action: { onClicked: action }, sidePanel: { open: vi.fn().mockResolvedValue(undefined) }, webNavigation: { getFrame, onBeforeNavigate: before, onCommitted: committed, onHistoryStateUpdated: history, onReferenceFragmentUpdated: fragment }, scripting: { executeScript }, tabs: { get: getTab, onRemoved: removed, onActivated: activated }, windows: { getLastFocused, onFocusChanged: focus }, permissions: { onRemoved: permission, onAdded: permissionAdded } };
  const send = vi.fn(); const disconnect = vi.fn();
  const port = { name: 'wsk-panel', sender: { id: 'test-extension', url: 'chrome-extension://test-extension/sidepanel.html' }, postMessage: send, disconnect, onDisconnect: event(), onMessage: event() };
  vi.stubGlobal('chrome', chrome);
  vi.stubGlobal('defineBackground', (fn: () => void) => fn());
  return { action, connect, before, committed, history, fragment, removed, activated, permission, focus, permissionAdded, getFrame, getTab, getLastFocused, executeScript, frame, port, send, disconnect };
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

async function openConsent(x: ReturnType<typeof setup>, tab = { id: 1, windowId: 1, active: true }) {
  const previous = new Set(x.send.mock.calls.map(call => call[0]).filter((value: { phase?: string }) => value.phase === 'CONSENT_PENDING').map((value: { requestId: string }) => value.requestId));
  x.action.emit(tab);
  await vi.waitFor(() => expect(x.send.mock.calls.some(call => call[0].phase === 'CONSENT_PENDING' && !previous.has(call[0].requestId))).toBe(true));
  return x.send.mock.calls.map(call => call[0]).findLast((value: { phase?: string; requestId?: string }) => value.phase === 'CONSENT_PENDING' && !previous.has(value.requestId!)) as { phase: 'CONSENT_PENDING'; requestId: string };
}

function authorize(x: ReturnType<typeof setup>, requestId: string, extra: Record<string, unknown> = {}) {
  x.port.onMessage.emit({ type: 'AUTHORIZE_SCAN', requestId, ...extra });
}

describe('background consent identity and delivery', () => {
  it('opens the Side Panel with a metadata-only request and does not collect before consent', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    expect(x.executeScript).not.toHaveBeenCalled();
    expect(JSON.stringify(request)).not.toContain('fixture.test');
    expect(JSON.stringify(request)).not.toContain('SYNTHETIC_SECRET');
    expect(x.getFrame).toHaveBeenCalledTimes(1);
    expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'CONSENT_PENDING', requestId: expect.any(String) }));
  });

  it('starts only after explicit authorization and emits sanitized results for the original document', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    expect(x.executeScript).not.toHaveBeenCalled();
    authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE', result: expect.objectContaining({ evaluations: expect.arrayContaining([expect.objectContaining({ ruleId: 'SEC-005', status: 'FAILED' })]) }) })));
    expect(x.executeScript.mock.calls[0]?.[0].target).toEqual({ tabId: 1, documentIds: [x.frame.documentId] });
    expect(x.executeScript).toHaveBeenCalledTimes(5);
    expect(x.executeScript.mock.calls.every(call => JSON.stringify(call[0].target) === JSON.stringify({ tabId: 1, documentIds: [x.frame.documentId] }))).toBe(true);
    const completed = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    expect(parsePanelState(completed)).not.toBeNull();
    expect(completed.result.evaluations.slice(0, 6).map((item: { ruleId: string }) => item.ruleId)).toEqual(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015']);
    expect(completed.result.evaluations.slice(4, 6).map((item: { status: string }) => item.status)).toEqual(['NOT_EVALUATED', 'NOT_APPLICABLE']);
    expect(completed.result.findings).toHaveLength(4);
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('eyJ');
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('SYNTHETIC_SECRET');
  });

  it('accepts native document IDs while retaining exact identity checks', async () => {
    const x = setup(); x.frame.documentId = 'A1B2C3D4E5F60718293A4B5C6D7E8F90';
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.executeScript).toHaveBeenCalledTimes(5));
    expect(x.executeScript.mock.calls[0]?.[0].target.documentIds).toEqual([x.frame.documentId]);
  });

  it('rejects a result from another document', async () => {
    const x = setup(); x.executeScript.mockResolvedValue([{ frameId: 0, documentId: 'wrong', result: { status: 'COMPLETE', jwtLike: true } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'RESULT_IDENTITY' }));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });

  it('rejects a document change detected after collection', async () => {
    const x = setup();
    x.getFrame.mockResolvedValueOnce(x.frame).mockResolvedValueOnce(x.frame).mockResolvedValueOnce({ documentId: '33333333-3333-4333-8333-333333333333', documentLifecycle: 'active' });
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'INTERRUPTED', reason: 'NAVIGATION' }));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });

  it('fails closed without a reliable document identity', async () => {
    const x = setup(); x.frame.documentId = undefined as unknown as string;
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'ERROR', reason: 'FRAME_BEFORE' })));
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('rejects forged, stale and repeated authorization requests', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const oldRequest = await openConsent(x);
    const currentRequest = await openConsent(x);
    authorize(x, oldRequest.requestId);
    authorize(x, currentRequest.requestId, { tabId: 999, documentId: 'attacker' });
    expect(x.executeScript).not.toHaveBeenCalled();
    authorize(x, currentRequest.requestId);
    authorize(x, currentRequest.requestId);
    await vi.waitFor(() => expect(x.executeScript).toHaveBeenCalledTimes(5));
    expect(x.executeScript).toHaveBeenCalledTimes(5);
  });

  it.each([
    ['document navigation', 'before'],
    ['committed document navigation', 'committed'],
    ['SPA navigation', 'history'],
    ['fragment navigation', 'fragment'],
  ] as const)('invalidates consent on %s', async (_label, eventName) => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    x[eventName].emit({ tabId: 1, frameId: 0 });
    authorize(x, request.requestId);
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('does not retarget consent after a reload at the same URL or a document change in the same tab', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    const originalDocument = x.frame.documentId;
    x.frame.documentId = '33333333-3333-4333-8333-333333333333';
    x.before.emit({ tabId: 1, frameId: 0 });
    authorize(x, request.requestId);
    expect(x.executeScript).not.toHaveBeenCalled();
    expect(originalDocument).not.toBe(x.frame.documentId);
  });

  it('rejects a context change while asynchronous authorization validation is pending', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    let finish!: (value: typeof x.frame) => void;
    x.getFrame.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    authorize(x, request.requestId);
    x.history.emit({ tabId: 1, frameId: 0 });
    finish(x.frame);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'INTERRUPTED', reason: 'NAVIGATION' })));
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('rejects an active tab or window change before authorization', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    x.getTab.mockResolvedValueOnce({ id: 1, windowId: 1, active: false });
    authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'INTERRUPTED', reason: 'TAB_CHANGED' })));
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('invalidates consent when browser focus leaves the originating window', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    x.focus.emit(2);
    authorize(x, request.requestId);
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('invalidates a pending request when permission is removed', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    x.permission.emit({ permissions: ['activeTab'] });
    authorize(x, request.requestId);
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('invalidates pending consent when its authenticated panel disconnects and never resumes on reconnect', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x);
    x.port.onDisconnect.emit();
    authorize(x, request.requestId);
    expect(x.executeScript).not.toHaveBeenCalled();
    const reconnected = { ...x.port, postMessage: vi.fn(), onDisconnect: event(), onMessage: event() };
    x.connect.emit(reconnected);
    expect(reconnected.postMessage).toHaveBeenCalledWith(expect.objectContaining({ phase: 'INTERRUPTED' }));
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('rejects authorization from unauthenticated ports', async () => {
    const x = setup(); await import('../../entrypoints/background');
    const untrusted = { ...x.port, sender: { id: 'other', url: x.port.sender.url }, disconnect: vi.fn() };
    x.connect.emit(untrusted);
    expect(untrusted.disconnect).toHaveBeenCalled();
    x.connect.emit(x.port);
    x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'CONSENT_PENDING' })));
    untrusted.onMessage.emit({ type: 'AUTHORIZE_SCAN', requestId: 'anything' });
    expect(x.executeScript).not.toHaveBeenCalled();
  });

  it('interrupts a scan on connection loss without automatically restarting it', async () => {
    const x = setup(); x.executeScript.mockReturnValue(new Promise(() => {}));
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.executeScript).toHaveBeenCalled());
    x.port.onDisconnect.emit();
    const reconnected = { ...x.port, postMessage: vi.fn(), onDisconnect: event(), onMessage: event() };
    x.connect.emit(reconnected);
    expect(reconnected.postMessage).toHaveBeenCalledWith({ phase: 'INTERRUPTED', reason: 'CONNECTION_LOST' });
    expect(x.executeScript).toHaveBeenCalledTimes(5);
  });

  it('rejects unexpected raw collector data rather than forwarding it', async () => {
    const x = setup();
    x.executeScript.mockResolvedValueOnce([{ frameId: 0, documentId: x.frame.documentId, result: { status: 'COMPLETE', jwtLike: true, value: 'SYNTHETIC_SECRET' } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'OBSERVATION' }));
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('SYNTHETIC_SECRET');
  });

  it('starts without recovered state or consent after a background restart', async () => {
    const first = setup(); await import('../../entrypoints/background'); first.connect.emit(first.port);
    await openConsent(first);
    expect(first.executeScript).not.toHaveBeenCalled();
    vi.resetModules();
    const restarted = setup(); await import('../../entrypoints/background'); restarted.connect.emit(restarted.port);
    expect(restarted.send.mock.calls).toEqual([[{ phase: 'IDLE' }]]);
    expect(restarted.executeScript).not.toHaveBeenCalled();
  });
});

describe('incremental client-side projection', () => {
  it('retains a non-JWT positive under independent partial coverage and sends ten evaluations', async () => {
    const x = setup(); const original = x.executeScript.getMockImplementation()!;
    x.executeScript.mockImplementation(async (input: any) => {
      if (input.func.name === 'inspectStorage' && input.args[0] === 'localStorage') return [{ frameId: 0, documentId: x.frame.documentId, result: { status: 'UNAVAILABLE', jwtLike: false, credentialStatus: 'PARTIAL', credentialClasses: ['PASSWORD_CANDIDATE'] } }];
      if (input.func.name === 'inspectMetaCsp') return [{ frameId: 0, documentId: x.frame.documentId, result: { frameAncestors: { metaObserved: false, declarationObserved: false, status: 'COMPLETE' }, policies: ['BLOCKS_UNSAFE_EVAL'], status: 'COMPLETE', inline: { status: 'COMPLETE', contexts: [{ context: 'SCRIPT_ELEMENT', declarationObserved: true, effect: 'ALLOWS_UNSAFE_INLINE', modifiers: [] }, { context: 'SCRIPT_ATTRIBUTE', declarationObserved: false, effect: 'NO_EFFECTIVE_UNSAFE_INLINE', modifiers: [] }] } } }];
      return original(input);
    });
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); expect(x.executeScript).not.toHaveBeenCalled(); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));
    const complete = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    expect(complete.result.evaluations).toHaveLength(10);
    expect(complete.result.evaluations.find((e: any) => e.ruleId === 'SEC-005').status).toBe('NOT_EVALUATED');
    expect(complete.result.evaluations.find((e: any) => e.ruleId === 'SEC-013').status).toBe('FAILED');
    expect(complete.result.evaluations.find((e: any) => e.ruleId === 'SEC-014')).toMatchObject({ status: 'FAILED', coverage: { status: 'PARTIAL' } });
    expect(complete.result.findings.find((f: any) => f.ruleId === 'SEC-014')).toMatchObject({ evidenceConfidence: 'HIGH', riskConfidence: 'LOW' });
    expect(parsePanelState(complete)).not.toBeNull();
  });
  it('keeps the 1000 evidence budget without displacing legacy evidence or creating an unsupported finding', async () => {
    const x = setup(); const original = x.executeScript.getMockImplementation()!;
    x.executeScript.mockImplementation(async (input: any) => {
      let result: unknown;
      if (input.func.name === 'inspectResources') result = { integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'COMPLETE' }, resources: Array(497).fill({ scheme: 'https', external: false, state: 'REFERENCED' }), resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE' };
      else if (input.func.name === 'inspectForms') result = { targets: Array(500).fill({ scheme: 'https', targetKind: 'FORM_ACTION' }), status: 'COMPLETE' };
      else if (input.func.name === 'inspectMetaCsp') result = { frameAncestors: { metaObserved: false, declarationObserved: false, status: 'COMPLETE' }, policies: ['BLOCKS_UNSAFE_EVAL'], status: 'COMPLETE', inline: { status: 'COMPLETE', contexts: [{ context: 'SCRIPT_ELEMENT', declarationObserved: true, effect: 'ALLOWS_UNSAFE_INLINE', modifiers: [] }, { context: 'SCRIPT_ATTRIBUTE', declarationObserved: true, effect: 'ALLOWS_UNSAFE_INLINE', modifiers: [] }] } };
      else return original(input);
      return [{ frameId: 0, documentId: x.frame.documentId, result }];
    });
    await import('../../entrypoints/background'); x.connect.emit(x.port); const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));
    const complete = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    expect(complete.evidence).toHaveLength(1000);
    expect(complete.evidence.filter((item: any) => item.kind === 'form')).toHaveLength(500);
    expect(complete.evidence.filter((item: any) => item.kind === 'resource')).toHaveLength(497);
    expect(complete.result.evaluations.find((e: any) => e.ruleId === 'SEC-013')).toMatchObject({ status: 'NOT_EVALUATED', coverage: { status: 'PARTIAL' }, findingIds: [] });
    expect(parsePanelState(complete)).not.toBeNull();
  });
});

describe('policy validation projection', () => {
  it('preserves partial positives, minimizes summary fields and keeps the original target', async () => {
    const x = setup(); const original = x.executeScript.getMockImplementation()!;
    x.executeScript.mockImplementation(async (input: any) => {
      const result = await original(input);
      if (input.func.name === 'inspectMetaCsp') result[0].result.frameAncestors = { metaObserved: true, declarationObserved: true, status: 'PARTIAL' };
      if (input.func.name === 'inspectResources') result[0].result.integrityValidation = { applicableObserved: true, invalidObserved: true, status: 'PARTIAL' };
      return result;
    });
    await import('../../entrypoints/background'); x.connect.emit(x.port);
    const request = await openConsent(x); expect(x.executeScript).not.toHaveBeenCalled(); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));
    const complete = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    for (const rule of ['SEC-011', 'SEC-012']) {
      expect(complete.result.evaluations.find((item: any) => item.ruleId === rule)).toMatchObject({ status: 'FAILED', coverage: { status: 'PARTIAL' } });
      expect(complete.result.findings.find((item: any) => item.ruleId === rule)).toMatchObject({ evidenceConfidence: 'HIGH', riskConfidence: 'LOW' });
    }
    expect(x.executeScript.mock.calls.every(call => call[0].target.documentIds[0] === x.frame.documentId)).toBe(true);
  });
  it('does not turn dropped positive summaries into findings when the evidence budget is exhausted', async () => {
    const x = setup(); const original = x.executeScript.getMockImplementation()!;
    x.executeScript.mockImplementation(async (input: any) => {
      const result = await original(input);
      if (input.func.name === 'inspectMetaCsp') result[0].result = { policies: ['BLOCKS_UNSAFE_EVAL'], status: 'COMPLETE', inline: { contexts: [], status: 'COMPLETE' }, frameAncestors: { metaObserved: true, declarationObserved: true, status: 'COMPLETE' } };
      if (input.func.name === 'inspectResources') result[0].result = { resources: Array(497).fill({ scheme: 'https', external: false, state: 'REFERENCED' }), resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE', integrityValidation: { applicableObserved: true, invalidObserved: true, status: 'COMPLETE' } };
      if (input.func.name === 'inspectForms') result[0].result = { targets: Array(500).fill({ scheme: 'https', targetKind: 'FORM_ACTION' }), status: 'COMPLETE' };
      return result;
    });
    await import('../../entrypoints/background'); x.connect.emit(x.port); const request = await openConsent(x); authorize(x, request.requestId);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));
    const complete = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    expect(complete.evidence).toHaveLength(1000);
    expect(complete.evidence.some((item: any) => ['csp-frame-ancestors', 'sri-validation'].includes(item.kind))).toBe(false);
    for (const rule of ['SEC-011', 'SEC-012']) expect(complete.result.evaluations.find((item: any) => item.ruleId === rule)).toMatchObject({ status: 'NOT_EVALUATED', coverage: { status: 'PARTIAL' }, findingIds: [] });
  });
});
