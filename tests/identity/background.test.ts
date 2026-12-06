import { parsePanelState } from '../../src/sidepanel/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';

function event() {
  const handlers: ((...args: any[]) => any)[] = [];
  return { addListener(fn: (...args: any[]) => any) { handlers.push(fn); }, emit(...args: any[]) { for (const fn of handlers) fn(...args); } };
}
function setup() {
  const action = event(), connect = event(), before = event(), committed = event(), history = event(), fragment = event(), removed = event(), activated = event(), permission = event();
  const frame = { documentId: '22222222-2222-4222-8222-222222222222', documentLifecycle: 'active', url: 'https://fixture.test/?SYNTHETIC_SECRET' };
  const getFrame = vi.fn().mockResolvedValue(frame);
  const executeScript = vi.fn().mockImplementation(async ({ func }: { func: { name: string } }) => [{ frameId: 0, documentId: frame.documentId, result: func.name === 'inspectResources' ? { resources: [{ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' }], resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE' } : { status: 'COMPLETE', jwtLike: true } }]);
  const chrome = { runtime: { id: 'test-extension', onConnect: connect }, action: { onClicked: action }, sidePanel: { open: vi.fn().mockResolvedValue(undefined) }, webNavigation: { getFrame, onBeforeNavigate: before, onCommitted: committed, onHistoryStateUpdated: history, onReferenceFragmentUpdated: fragment }, scripting: { executeScript }, tabs: { onRemoved: removed, onActivated: activated }, permissions: { onRemoved: permission } };
  const send = vi.fn(); const disconnect = vi.fn();
  const port = { name: 'wsk-panel', sender: { id: 'test-extension', url: 'chrome-extension://test-extension/sidepanel.html' }, postMessage: send, disconnect, onDisconnect: event() };
  vi.stubGlobal('chrome', chrome);
  vi.stubGlobal('defineBackground', (fn: () => void) => fn());
  return { action, connect, before, activated, permission, getFrame, executeScript, frame, port, send, disconnect };
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('background identity and delivery', () => {
  it('starts only on a toolbar action and emits sanitized status for the confirmed document', async () => {
    const x = setup(); await import('../../entrypoints/background'); x.connect.emit(x.port);
    expect(x.executeScript).not.toHaveBeenCalled();
    x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE', result: expect.objectContaining({ evaluations: expect.arrayContaining([expect.objectContaining({ ruleId: 'SEC-005', status: 'FAILED' })]) }) })));
    expect(x.executeScript.mock.calls[0]?.[0].target).toEqual({ tabId: 1, documentIds: [x.frame.documentId] });
    expect(x.executeScript).toHaveBeenCalledTimes(3);
    const completed = x.send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE');
    expect(parsePanelState(completed)).not.toBeNull();
    expect(completed.result.evaluations.map((item: { ruleId: string }) => item.ruleId)).toEqual(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010']);
    expect(completed.result.findings).toHaveLength(4);
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('eyJ');
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('SYNTHETIC_SECRET');
  });
  it('accepts the native 32-hex document ID while keeping identity checks', async () => {
    const x = setup();
    const nativeId = 'A1B2C3D4E5F60718293A4B5C6D7E8F90';
    x.frame.documentId = nativeId;
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE', result: expect.objectContaining({ evaluations: expect.arrayContaining([expect.objectContaining({ ruleId: 'SEC-005', status: 'FAILED' })]) }) })));
  });
  it('rejects a result from another document', async () => {
    const x = setup(); x.executeScript.mockResolvedValue([{ frameId: 0, documentId: 'wrong', result: { status: 'COMPLETE', jwtLike: true } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'RESULT_IDENTITY' }));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });
  it('rejects a document change detected after collection', async () => {
    const x = setup();
    x.getFrame.mockResolvedValueOnce(x.frame).mockResolvedValueOnce({ documentId: '33333333-3333-4333-8333-333333333333', documentLifecycle: 'active' });
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'FRAME_AFTER' }));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });
  it('reports the failed stage without exposing the underlying error', async () => {
    const x = setup(); x.executeScript.mockRejectedValue(new Error('SYNTHETIC_SECRET'));
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'EXECUTION' }));
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('SYNTHETIC_SECRET');
  });
  it('reports an unavailable source without claiming safety', async () => {
    const x = setup(); x.executeScript.mockResolvedValueOnce([{ frameId: 0, documentId: x.frame.documentId, result: { status: 'UNAVAILABLE', jwtLike: false } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE', result: expect.objectContaining({ incomplete: true, evaluations: expect.arrayContaining([expect.objectContaining({ ruleId: 'SEC-005', status: 'NOT_EVALUATED', coverage: expect.objectContaining({ status: 'UNAVAILABLE' }) })]) }) })));
  });
  it('discards a late response after navigation', async () => {
    const x = setup(); let finish!: (value: unknown) => void;
    x.executeScript.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.executeScript).toHaveBeenCalled());
    x.before.emit({ tabId: 1, frameId: 0 });
    finish([{ frameId: 0, documentId: x.frame.documentId, result: { status: 'COMPLETE', jwtLike: true } }]);
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'INTERRUPTED', reason: 'NAVIGATION' }));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });
  it('interrupts on a different active tab and rejects an untrusted panel port', async () => {
    const x = setup(); await import('../../entrypoints/background');
    x.connect.emit({ ...x.port, sender: { id: 'other', url: x.port.sender.url } });
    expect(x.disconnect).toHaveBeenCalled();
    x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    x.activated.emit({ tabId: 2 });
    expect(x.send).toHaveBeenCalledWith({ phase: 'INTERRUPTED', reason: 'TAB_CHANGED' });
  });
  it('interrupts on permission removal while collection is pending', async () => {
    const x = setup(); x.executeScript.mockReturnValue(new Promise(() => {}));
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.executeScript).toHaveBeenCalled()); x.permission.emit({ permissions: ['activeTab'] });
    expect(x.send).toHaveBeenCalledWith({ phase: 'INTERRUPTED', reason: 'PERMISSION_REMOVED' });
  });
  it('rejects a mismatched sessionStorage document even when the other collectors agree', async () => {
    const x = setup();
    x.executeScript.mockResolvedValueOnce([{ frameId: 0, documentId: x.frame.documentId, result: { status: 'COMPLETE', jwtLike: false } }]);
    x.executeScript.mockResolvedValueOnce([{ frameId: 0, documentId: 'wrong-document', result: { status: 'COMPLETE', jwtLike: true } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'RESULT_IDENTITY' }));
    expect(x.send).not.toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' }));
  });
  it('rejects unexpected raw data returned from a collector rather than forwarding it', async () => {
    const x = setup();
    x.executeScript.mockResolvedValueOnce([{ frameId: 0, documentId: x.frame.documentId, result: { status: 'COMPLETE', jwtLike: true, value: 'SYNTHETIC_SECRET' } }]);
    await import('../../entrypoints/background'); x.connect.emit(x.port); x.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(x.send).toHaveBeenCalledWith({ phase: 'ERROR', reason: 'OBSERVATION' }));
    expect(JSON.stringify(x.send.mock.calls)).not.toContain('SYNTHETIC_SECRET');
  });
  it('starts without a recovered result or authorization after a background restart', async () => {
    const first = setup(); await import('../../entrypoints/background');
    first.connect.emit(first.port); first.action.emit({ id: 1, windowId: 1, active: true });
    await vi.waitFor(() => expect(first.send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));

    vi.resetModules();
    const restarted = setup(); await import('../../entrypoints/background');
    restarted.connect.emit(restarted.port);
    expect(restarted.send.mock.calls).toEqual([[{ phase: 'IDLE' }]]);
    expect(restarted.executeScript).not.toHaveBeenCalled();
  });
});
