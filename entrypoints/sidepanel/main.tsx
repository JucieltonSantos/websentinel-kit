import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { partialResultSchema, type PartialResult } from '../../src/collectors/partial-result';
import { updateViewState, type ViewState } from '../../src/sidepanel/view-state';
import './style.css';

function App() {
  const [view, setView] = useState<ViewState>({ current: { phase: 'IDLE' } });
  const result = view.current;
  const setResult = (next: PartialResult) => setView(state => updateViewState(state, next));
  useEffect(() => {
    let active = true;
    let port: chrome.runtime.Port | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function connect() {
      if (!active) return;
      port = chrome.runtime.connect({ name: 'wsk-panel' });
      let initialSnapshot = true;
      port.onMessage.addListener(value => {
        const replayed = initialSnapshot;
        initialSnapshot = false;
        const parsed = partialResultSchema.safeParse(value);
        if (!parsed.success) { setResult({ phase: 'ERROR', reason: 'MESSAGE' }); return; }
        setView(state => updateViewState(state, parsed.data, replayed));
      });
      port.onDisconnect.addListener(() => {
        if (!active) return;
        setResult({ phase: 'INTERRUPTED', reason: 'CONNECTION_LOST' });
        timer = setTimeout(connect, 1000);
      });
    }
    // Once the worker is gone, conservatively discard the displayed snapshot on
    // any relevant browser context change; no tab identity is inferred here.
    const discardPrevious = (reason: 'TAB_CHANGED' | 'TAB_CLOSED' | 'NAVIGATION' | 'PERMISSION_REMOVED') => {
      setView(state => state.previous ? updateViewState(state, { phase: 'INTERRUPTED', reason }) : state);
    };
    const onActivated = () => discardPrevious('TAB_CHANGED');
    const onRemoved = () => discardPrevious('TAB_CLOSED');
    const onNavigation = (details: { frameId: number }) => { if (details.frameId === 0) discardPrevious('NAVIGATION'); };
    const onPermissionRemoved = () => discardPrevious('PERMISSION_REMOVED');
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onRemoved.addListener(onRemoved);
    chrome.webNavigation.onBeforeNavigate.addListener(onNavigation);
    chrome.webNavigation.onHistoryStateUpdated.addListener(onNavigation);
    chrome.webNavigation.onReferenceFragmentUpdated.addListener(onNavigation);
    chrome.permissions.onRemoved.addListener(onPermissionRemoved);
    connect();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      port?.disconnect();
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onRemoved.removeListener(onRemoved);
      chrome.webNavigation.onBeforeNavigate.removeListener(onNavigation);
      chrome.webNavigation.onHistoryStateUpdated.removeListener(onNavigation);
      chrome.webNavigation.onReferenceFragmentUpdated.removeListener(onNavigation);
      chrome.permissions.onRemoved.removeListener(onPermissionRemoved);
    };
  }, []);
  const displayed = result.phase === 'COMPLETE' ? result : view.previous;
  const status = result.phase === 'IDLE' ? 'Ready' : result.phase === 'SCANNING' ? 'Analyzing' : result.phase === 'COMPLETE' ? 'Analysis complete' : result.phase === 'INTERRUPTED' ? 'Analysis interrupted' : 'Unable to analyze';
  return <main className="app">
    <header className="brand"><span className="brand-mark" aria-hidden="true">W</span><div><h1>WebSentinelKit</h1><p>Detect. Understand. Secure.</p></div></header>
    <section className="intro"><span className="eyebrow">LOCAL SECURITY ANALYSIS</span><h2>Understand your page</h2><p>Inspect the current page for potential security risks. Analysis stays on your device.</p></section>
    <section className="instruction"><strong>Start analysis</strong><p>Open the page you want to inspect, then click the WebSentinelKit extension icon in the browser toolbar. The click authorizes the current tab.</p></section>
    <section className="results" aria-live="polite"><div className="row"><h2>Analysis</h2><span className={`badge ${result.phase.toLowerCase()}`}>{status}</span></div>
      {result.phase === 'IDLE' && <p>Waiting for an explicit action.</p>}
      {result.phase === 'SCANNING' && <p>Inspecting local storage in the authorized document…</p>}
      {result.phase === 'INTERRUPTED' && <><p>The page, tab, permission or extension context changed. Click the extension icon again to start a new analysis.</p><p>Diagnostic code: <strong>{result.reason}</strong></p></>}
      {result.phase === 'ERROR' && <><p>Could not confirm the authorized document or access the page. Open a normal HTTP(S) page and click the extension icon again.</p><p>Diagnostic code: <strong>{result.reason}</strong></p></>}
      {view.previous && <p><strong>Previous result:</strong> the connection was lost. This snapshot may no longer reflect the page and is not an active analysis.</p>}
      {displayed && <><div className="rule"><div className="row"><strong>SEC-005</strong><span className={`badge ${displayed.evaluation.toLowerCase()}`}>{displayed.evaluation.replace('_', ' ')}</span></div><p>Potential JWT in localStorage</p><small>Coverage: {displayed.coverage.toLowerCase()}</small></div>
        {displayed.evaluation === 'FAILED' && <article className="finding"><span className="eyebrow">POTENTIAL RISK · MEDIUM SEVERITY</span><h3>JWT-like data is accessible to page scripts</h3><p>A value with a JWT-like structure was observed in localStorage. Scripts running in this origin may be able to read it.</p><p><strong>Evidence:</strong> JWT-like structure detected in localStorage. No key or value is displayed.</p><p><strong>Confidence:</strong> evidence high; risk interpretation low.</p><p className="muted">This does not verify the token, its signature, or its purpose. Storage is a momentary observation, not continuous monitoring.</p></article>}
        {displayed.evaluation === 'PASSED' && <p>No JWT-like structure was observed in the available localStorage snapshot.</p>}
        {displayed.evaluation === 'NOT_EVALUATED' && <p>Storage could not be inspected sufficiently. Its contents are unknown.</p>}
      </>}
  </section><footer>Partial preview · SEC-005 only · Local analysis</footer>
  </main>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
