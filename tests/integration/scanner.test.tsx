import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parsePanelState } from '../../src/sidepanel/protocol';
import { Results } from '../../src/sidepanel/results';

function event() {
  const handlers: ((...args: any[]) => unknown)[] = [];
  return { addListener(fn: (...args: any[]) => unknown) { handlers.push(fn); }, emit(...args: any[]) { for (const fn of handlers) fn(...args); } };
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('four-rule flow with simulated Chrome APIs', () => {
  it('runs serialized collectors, evaluates the final contract and renders offline without canaries', async () => {
    const jwt = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJTWU5USEVUSUNfU0VDUkVUIn0.c3ludGhldGlj';
    const storage = { length: 1, key: () => 'SECRET_KEY', getItem: () => jwt };
    const frame = { documentId: 'A1B2C3D4E5F60718293A4B5C6D7E8F90', documentLifecycle: 'active', url: 'https://controlled.test/page?RAW_QUERY' };
    const form = { action: 'https://controlled.test/submit' };
    const submitter = { tagName: 'BUTTON', type: 'submit', form, formAction: 'http://controlled.test/legacy?FORM_SECRET', getAttribute: (name: string) => name === 'formaction' ? 'http://controlled.test/legacy?FORM_SECRET' : null };
    const policy = "script-src 'self' 'unsafe-eval' 'nonce-CSP_SECRET'";
    const cspMeta = { getAttribute: (name: string) => name === 'http-equiv' ? 'Content-Security-Policy' : name === 'content' ? policy : null };
    const document = { baseURI: frame.url, querySelector: () => null, querySelectorAll: (selector: string) => selector === 'form' ? [form] : selector === 'button, input' ? [submitter] : selector === 'meta[http-equiv]' ? [cspMeta] : [{ tagName: 'SCRIPT', getAttribute: (name: string) => name === 'src' ? 'http://controlled.test/script.js?RAW_QUERY' : null }] };
    const fetch = vi.fn(() => { throw new Error('No network requests allowed'); });
    const executeScript = vi.fn(async ({ func, args = [] }: { func: Function; args?: string[] }) => [{ frameId: 0, documentId: frame.documentId, result: runInNewContext(`(${func.toString()})(...args)`, { args, localStorage: storage, sessionStorage: storage, document, location: { origin: 'https://controlled.test' }, URL, atob, Uint8Array, TextDecoder, fetch }) }]);
    const clicked = event(), connected = event(), send = vi.fn(), panelCommands = event();
    vi.stubGlobal('chrome', {
      runtime: { id: 'test-extension', onConnect: connected }, action: { onClicked: clicked },
      sidePanel: { open: vi.fn().mockResolvedValue(undefined) }, scripting: { executeScript },
      webNavigation: { getFrame: vi.fn().mockResolvedValue(frame), onBeforeNavigate: event(), onCommitted: event(), onHistoryStateUpdated: event(), onReferenceFragmentUpdated: event() },
      tabs: { get: vi.fn().mockResolvedValue({ id: 1, active: true, windowId: 1 }), onActivated: event(), onRemoved: event() },
      windows: { getLastFocused: vi.fn().mockResolvedValue({ id: 1 }), onFocusChanged: event() }, permissions: { onRemoved: event() },
    });
    vi.stubGlobal('defineBackground', (fn: () => void) => fn());
    await import('../../entrypoints/background');
    connected.emit({ name: 'wsk-panel', sender: { id: 'test-extension', url: 'chrome-extension://test-extension/sidepanel.html' }, postMessage: send, onDisconnect: event(), onMessage: panelCommands });
    clicked.emit({ id: 1, active: true, windowId: 1 });
    await vi.waitFor(() => expect(send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'CONSENT_PENDING' })));
    expect(executeScript).not.toHaveBeenCalled();
    const consent = send.mock.calls.map(call => call[0]).find(value => value.phase === 'CONSENT_PENDING');
    panelCommands.emit({ type: 'AUTHORIZE_SCAN', requestId: consent.requestId });
    await vi.waitFor(() => expect(send).toHaveBeenCalledWith(expect.objectContaining({ phase: 'COMPLETE' })));
    const completed = parsePanelState(send.mock.calls.map(call => call[0]).find(value => value.phase === 'COMPLETE'));
    expect(completed?.phase).toBe('COMPLETE');
    if (completed?.phase !== 'COMPLETE') throw new Error('Missing result');
    expect(completed.result.evaluations.slice(0, 6).map(item => item.ruleId)).toEqual(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015']);
    expect(completed.result.evaluations.slice(0, 6).map(item => item.status)).toEqual(['FAILED', 'FAILED', 'FAILED', 'FAILED', 'FAILED', 'FAILED']);
    expect(completed.result.findings.map(item => item.ruleId)).toEqual(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015']);
    const rendered = renderToStaticMarkup(<Results state={completed} />);
    const renderedPt = renderToStaticMarkup(<Results state={completed} locale="pt-BR" />);
    expect(rendered).toContain('Offline deterministic');
    expect(rendered).toContain('Form destination: submitter formaction · Scheme: HTTP. URL omitted.');
    expect(rendered).toContain('observed in the applicable script source list.');
    expect(renderedPt).toContain('Destino do formulário: formaction do controle · Esquema: HTTP. URL omitida.');
    expect(renderedPt).toContain('observado na lista de fontes aplicável a scripts.');
    expect(rendered).toContain('LOW SEVERITY');
    for (const canary of ['SECRET_KEY', 'RAW_QUERY', 'FORM_SECRET', 'CSP_SECRET', policy, 'controlled.test/legacy', ...jwt.split('.')]) {
      expect(JSON.stringify(send.mock.calls)).not.toContain(canary);
      expect(rendered).not.toContain(canary);
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(executeScript).toHaveBeenCalledTimes(5);
  });
});
