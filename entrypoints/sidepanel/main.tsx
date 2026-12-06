import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { parsePanelState, type PanelState } from '../../src/sidepanel/protocol';
import { Results } from '../../src/sidepanel/results';
import { updateViewState, type ViewState } from '../../src/sidepanel/view-state';
import './style.css';

function App() {
  const [view, setView] = useState<ViewState>({ current: { phase: 'IDLE' } });
  const result = view.current;
  const setResult = (next: PanelState) => setView(state => updateViewState(state, next));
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
        const parsed = parsePanelState(value);
        if (!parsed) { setResult({ phase: 'ERROR', reason: 'MESSAGE' }); return; }
        setView(state => updateViewState(state, parsed, replayed));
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
      {result.phase === 'SCANNING' && <p>Inspecting storage and resource references in the authorized document…</p>}
      {result.phase === 'INTERRUPTED' && <><p>The page, tab, permission or extension context changed. Click the extension icon again to start a new analysis.</p><p>Diagnostic code: <strong>{result.reason}</strong></p></>}
      {result.phase === 'ERROR' && <><p>Could not confirm the authorized document or access the page. Open a normal HTTP(S) page and click the extension icon again.</p><p>Diagnostic code: <strong>{result.reason}</strong></p></>}
      {view.previous && <p><strong>Previous result:</strong> the connection was lost. This snapshot may no longer reflect the page and is not an active analysis.</p>}
      {displayed && <Results state={displayed} />}
  </section><footer>Four deterministic rules · Local analysis · Offline recommendations</footer>
  </main>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
