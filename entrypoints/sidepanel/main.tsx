import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { defaultLocale, diagnostic, dictionaries, type Locale } from '../../src/i18n/dictionaries';
import { parsePanelState, type PanelState } from '../../src/sidepanel/protocol';
import { Results } from '../../src/sidepanel/results';
import { updateViewState, type ViewState } from '../../src/sidepanel/view-state';
import './style.css';

const privacyPolicyUrl = 'https://jucieltonsantos.github.io/websentinel-kit/privacy/';

function App() {
  const [locale, setLocale] = useState<Locale>(defaultLocale);
  const t = dictionaries[locale];
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const [view, setView] = useState<ViewState>({ current: { phase: 'IDLE' } });
  const [authorizing, setAuthorizing] = useState(false);
  const portRef = useRef<chrome.runtime.Port | undefined>(undefined);
  const result = view.current;
  const setResult = (next: PanelState) => setView(state => updateViewState(state, next));
  useEffect(() => {
    let active = true;
    let port: chrome.runtime.Port | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function connect() {
      if (!active) return;
      port = chrome.runtime.connect({ name: 'wsk-panel' });
      portRef.current = port;
      let initialSnapshot = true;
      port.onMessage.addListener(value => {
        const replayed = initialSnapshot;
        initialSnapshot = false;
        const parsed = parsePanelState(value);
        if (!parsed) { setResult({ phase: 'ERROR', reason: 'MESSAGE' }); return; }
        setAuthorizing(false);
        setView(state => updateViewState(state, parsed, replayed));
      });
      port.onDisconnect.addListener(() => {
        if (!active) return;
        if (portRef.current === port) portRef.current = undefined;
        setAuthorizing(false);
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
  const status = result.phase === 'IDLE' ? t.ready : result.phase === 'CONSENT_PREPARING' ? t.consentPreparing : result.phase === 'CONSENT_PENDING' ? t.consentRequired : result.phase === 'SCANNING' ? t.scanning : result.phase === 'COMPLETE' ? t.complete : result.phase === 'INTERRUPTED' ? t.interrupted : t.error;
  function authorizeScan() {
    if (authorizing || result.phase !== 'CONSENT_PENDING' || !portRef.current) return;
    setAuthorizing(true);
    try { portRef.current.postMessage({ type: 'AUTHORIZE_SCAN', requestId: result.requestId }); }
    catch {
      setAuthorizing(false);
      setResult({ phase: 'INTERRUPTED', reason: 'CONNECTION_LOST' });
    }
  }
  return <main className={displayed ? 'app has-results' : 'app'}>
    <header className="brand">
      <img className="brand-icon" src="/icons/websentinelkit-48.png" width="40" height="40" alt="" aria-hidden="true" />
      <div className="brand-copy"><h1>WebSentinelKit</h1><p>Detect. Understand. Secure.</p></div>
      <fieldset className="language" aria-label={t.language}>
        <legend className="sr-only">{t.language}</legend>
        {(['en-US', 'pt-BR'] as const).map(value => <button key={value} type="button" lang={value} aria-label={value === 'en-US' ? 'English' : 'Português'} aria-pressed={locale === value} onClick={() => setLocale(value)}>{value === 'en-US' ? 'EN' : 'PT'}</button>)}
      </fieldset>
    </header>
    <section className="intro"><span className="eyebrow">{t.eyebrow}</span><h2>{t.intro}</h2><p>{t.introText}</p></section>
    {result.phase === 'IDLE' && <section className="instruction"><strong>{t.start}</strong><p>{t.instruction}</p></section>}
    {result.phase === 'CONSENT_PREPARING' && <section className="instruction" role="status"><p>{t.consentPreparing}</p></section>}
    {result.phase === 'CONSENT_PENDING' && <section className="consent" aria-labelledby="consent-title">
      <h2 id="consent-title">{t.consentTitle}</h2>
      <p>{t.consentPurpose}</p>
      <ul>
        <li>{t.consentMetadata}</li>
        <li>{t.consentStorage}</li>
        <li>{t.consentResources}</li>
        <li>{t.consentForms}</li>
        <li>{t.consentCsp}</li>
        <li>{t.consentContext}</li>
        <li>{t.consentLocal}</li>
        <li>{t.consentNoExternal}</li>
      </ul>
      <a href={privacyPolicyUrl} target="_blank" rel="noreferrer">{t.consentPrivacy}</a>
      <p className="consent-close">{t.consentClose}</p>
      <button className="authorize" type="button" disabled={authorizing} aria-busy={authorizing} onClick={authorizeScan}>{t.consentButton}</button>
    </section>}
    <section className="results" aria-live="polite"><div className="row"><h2>{t.analysis}</h2><span className={`badge ${result.phase.toLowerCase()}`} role="status">{status}</span></div>
      {result.phase === 'IDLE' && <p>{t.waiting}</p>}
      {result.phase === 'CONSENT_PREPARING' && <p>{t.consentPreparing}</p>}
      {result.phase === 'CONSENT_PENDING' && <p>{t.consentRequired}</p>}
      {result.phase === 'SCANNING' && <p>{t.inspecting}</p>}
      {result.phase === 'INTERRUPTED' && <><p>{t.interruptedText}</p><p>{t.diagnostic}: <strong>{diagnostic(locale, result.reason)}</strong></p></>}
      {result.phase === 'ERROR' && <><p>{t.errorText}</p><p>{t.diagnostic}: <strong>{diagnostic(locale, result.reason)}</strong></p></>}
      {view.previous && <p><strong>{t.previous}</strong> {t.previousText}</p>}
      {displayed && <Results state={displayed} locale={locale} />}
  </section><footer>{t.footer}</footer>
  </main>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
