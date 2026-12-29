import { showAllDetails } from './helpers/results';
import { chromium, expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Browser metadata and collector results are native. Only delivery timing is held in the worker.
test('rejects native subframe and page ports and discards held results after navigation and redirect', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable');
  const profile = await mkdtemp(join(tmpdir(), 'wsk-races-'));
  const otherServer = createServer((_request, response) => { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<title>Other origin</title>'); });
  await new Promise<void>(resolve => otherServer.listen(0, '127.0.0.1', resolve));
  const originB = `http://127.0.0.1:${(otherServer.address() as AddressInfo).port}`;
  const server = createServer((request, response) => {
    if (request.url === '/redirect') { response.writeHead(302, { location: `${originB}/destination` }); response.end(); return; }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(request.url === '/frame' ? '<title>Frame</title>' : '<title>Parent</title><iframe src="/frame"></iframe>');
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const originA = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'] });
    try {
      const cdp = await context.browser()!.newBrowserCDPSession();
      const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve('.output/chrome-mv3') });
      const panel = await context.newPage();
      await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      await panel.evaluate(() => {
        const messages: unknown[] = [];
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => messages.push(message));
        Object.assign(globalThis, { raceMessages: messages, racePort: port });
      });
      const page = await context.newPage();
      await page.goto(`${originA}/start`);
      await page.bringToFront();
      const action = async (targetPage = page) => {
        const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
        const target = targetInfos.find(item => item.url === targetPage.url());
        expect(target).toBeDefined();
        await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
        await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
        await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      };
      const messages = () => panel.evaluate(() => (globalThis as any).raceMessages as any[]);
      await action();
      await expect.poll(async () => (await messages()).some(item => item.phase === 'COMPLETE')).toBe(true);
      const complete = (await messages()).find(item => item.phase === 'COMPLETE');
      const tabId = complete.result.context.tabId as number;
      const worker = context.serviceWorkers().find(item => item.url() === `chrome-extension://${id}/background.js`)!;
      expect(worker).toBeDefined();
      await worker.evaluate(() => {
        const seen: unknown[] = [];
        chrome.runtime.onConnect.addListener(port => {
          if (port.name === 'wsk-panel' && port.sender?.tab) seen.push({ tabId: port.sender.tab.id, frameId: port.sender.frameId, documentId: port.sender.documentId, url: port.sender.url });
        });
        Object.assign(globalThis, { raceSenders: seen });
      });
      // The injected function connects from the browser-created isolated world of each real frame.
      const ports = await worker.evaluate(async tab => chrome.scripting.executeScript({ target: { tabId: tab, allFrames: true }, func: () => new Promise(resolve => {
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        let received = false;
        port.onMessage.addListener(() => { received = true; });
        port.onDisconnect.addListener(() => resolve({ disconnected: true, received }));
        setTimeout(() => resolve({ disconnected: false, received }), 1500);
      }) }), tabId);
      expect(ports).toHaveLength(2);
      expect(ports.every(item => (item.result as any).disconnected && !(item.result as any).received)).toBe(true);
      const senders = await worker.evaluate(() => (globalThis as any).raceSenders as any[]);
      expect(senders).toHaveLength(2);
      expect(senders.filter(item => item.frameId === 0)).toHaveLength(1);
      expect(senders.filter(item => item.frameId > 0)).toHaveLength(1);
      expect(senders.every(item => item.tabId === tabId && !!item.documentId)).toBe(true);
      expect(senders[0].documentId).not.toBe(senders[1].documentId);
      const other = await context.newPage();
      await other.goto(`${originA}/other`);
      await other.bringToFront();
      await action(other);
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(2);
      const otherComplete = (await messages()).filter(item => item.phase === 'COMPLETE')[1];
      const otherTab = otherComplete.result.context.tabId as number;
      expect(otherTab).not.toBe(tabId);
      const tryPort = (tab: number) => worker.evaluate(async id => chrome.scripting.executeScript({ target: { tabId: id }, func: () => new Promise(resolve => {
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        let received = false;
        port.onMessage.addListener(() => { received = true; });
        port.onDisconnect.addListener(() => resolve({ disconnected: true, received }));
        setTimeout(() => resolve({ disconnected: false, received }), 1500);
      }) }), tab);
      const otherPort = await tryPort(otherTab);
      expect(otherPort[0]!.result).toEqual({ disconnected: true, received: false });
      await other.goto(`${originA}/other-next`);
      const changedPort = await tryPort(otherTab);
      expect(changedPort[0]!.result).toEqual({ disconnected: true, received: false });
      expect(changedPort[0]!.documentId).not.toBe(otherPort[0]!.documentId);
      const allSenders = await worker.evaluate(() => (globalThis as any).raceSenders as any[]);
      expect(allSenders.some(item => item.tabId === otherTab && item.documentId === otherPort[0]!.documentId)).toBe(true);
      expect(allSenders.some(item => item.tabId === otherTab && item.documentId === changedPort[0]!.documentId)).toBe(true);
      await other.close();
      await page.bringToFront();
      // Duplicate the actual native return value at the test boundary to exercise the cardinality check.
      await worker.evaluate(() => {
        const original = chrome.scripting.executeScript.bind(chrome.scripting);
        let first = true;
        (chrome.scripting as any).executeScript = async (...args: any[]) => {
          const result = await (original as any)(...args);
          if (first) { first = false; return [...result, ...result]; }
          return result;
        };
        Object.assign(globalThis, { raceRestore: () => { (chrome.scripting as any).executeScript = original; } });
      });
      const beforeDuplicate = (await messages()).filter(item => item.phase === 'COMPLETE').length;
      await action();
      await expect.poll(async () => (await messages()).some(item => item.phase === 'ERROR' && item.reason === 'RESULT_IDENTITY')).toBe(true);
      expect((await messages()).filter(item => item.phase === 'COMPLETE')).toHaveLength(beforeDuplicate);
      await worker.evaluate(() => (globalThis as any).raceRestore());
      // Hold the real executeScript results after collection, not their sender or document metadata.
      await worker.evaluate(() => {
        const original = chrome.scripting.executeScript.bind(chrome.scripting);
        let release!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        const held: unknown[] = [];
        let delivered = 0;
        (chrome.scripting as any).executeScript = async (...args: any[]) => {
          const result = await (original as any)(...args);
          held.push(result);
          await gate;
          delivered++;
          return result;
        };
        Object.assign(globalThis, { raceHeld: held, raceDelivered: () => delivered, raceRelease: release, raceRestore: () => { (chrome.scripting as any).executeScript = original; } });
      });
      const count = (await messages()).filter(item => item.phase === 'COMPLETE').length;
      await action();
      await expect.poll(async () => worker.evaluate(() => (globalThis as any).raceHeld.length)).toBe(5);
      const held = await worker.evaluate(() => (globalThis as any).raceHeld as any[]);
      expect(held.every(result => result.length === 1 && result[0].frameId === 0 && result[0].documentId === complete.result.context.documentId)).toBe(true);
      await page.goto(`${originA}/next`);
      await expect.poll(async () => (await messages()).some(item => item.phase === 'INTERRUPTED' && item.reason === 'NAVIGATION')).toBe(true);
      await worker.evaluate(() => { (globalThis as any).raceRelease(); (globalThis as any).raceRestore(); });
      await expect.poll(async () => worker.evaluate(() => (globalThis as any).raceDelivered())).toBe(5);
      await expect.poll(async () => (await messages()).at(-1)?.phase).toBe('INTERRUPTED');
      expect((await messages()).filter(item => item.phase === 'COMPLETE')).toHaveLength(count);
      // Repeat with a real HTTP redirect while native collector responses are pending.
      await worker.evaluate(() => {
        const original = chrome.scripting.executeScript.bind(chrome.scripting);
        let release!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        let held = 0, delivered = 0;
        (chrome.scripting as any).executeScript = async (...args: any[]) => { const result = await (original as any)(...args); held++; await gate; delivered++; return result; };
        Object.assign(globalThis, { raceHeldCount: () => held, raceDelivered: () => delivered, raceRelease: release, raceRestore: () => { (chrome.scripting as any).executeScript = original; } });
      });
      await action();
      await expect.poll(async () => worker.evaluate(() => (globalThis as any).raceHeldCount())).toBe(5);
      await page.goto(`${originA}/redirect`);
      expect(page.url()).toBe(`${originB}/destination`);
      await worker.evaluate(() => { (globalThis as any).raceRelease(); (globalThis as any).raceRestore(); });
      await expect.poll(async () => worker.evaluate(() => (globalThis as any).raceDelivered())).toBe(5);
      await expect.poll(async () => (await messages()).at(-1)?.phase).toBe('INTERRUPTED');
      expect((await messages()).filter(item => item.phase === 'COMPLETE')).toHaveLength(count);
      // activeTab access is checked by Chrome itself after cross-origin navigation.
      const access = await worker.evaluate(async tab => {
        try { await chrome.scripting.executeScript({ target: { tabId: tab }, func: () => true }); return 'allowed'; }
        catch { return 'denied'; }
      }, tabId);
      expect(access).toBe('denied');
    } finally { await context.close(); }
  } finally { server.close(); otherServer.close(); await rm(profile, { recursive: true, force: true }); }
});

test('checks synthetic canaries at worker, port, storage and retrieval boundaries', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable');
  const profile = await mkdtemp(join(tmpdir(), 'wsk-privacy-'));
  const canaries = ['V12_PRIVATE_KEY', 'V12_PRIVATE_VALUE', 'V12_PRIVATE_QUERY', 'V12_PRIVATE_FRAGMENT', 'V12_PRIVATE_RESOURCE', 'eyJhbGciOiJub25lIn0', 'eyJzdWIiOiJWMTJfU0VDUkVUIn0', 'A_c_c_o_u_n_t._P_a_s_s_w_o_r_d', 'A_P_I._S_E_C_R_E_T', 'V13_CREDENTIAL_CANARY_123', 'V13_CREDENTIAL', 'CREDENTIAL_CANARY_123', 'V13_API_CANARY_1234567890', 'V13_API_CANARY', 'API_CANARY_1234567890', 'V13_NONCE_CANARY', 'V13_HASH_CANARY', 'V130_FRAME_CANARY', 'V130_DIGEST_CANARY', 'V130_OPTION_CANARY', 'V130_SCRIPT_CANARY'];
  try {
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'] });
    try {
      const cdp = await context.browser()!.newBrowserCDPSession();
      const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve('.output/chrome-mv3') });
      await context.route('http://127.0.0.1:4179/**', route => route.fulfill({ contentType: 'text/html', body: `<html><head><script>localStorage.clear(); sessionStorage.clear(); localStorage.setItem("V12_PRIVATE_KEY", "V12_PRIVATE_VALUE"); sessionStorage.setItem("V12_PRIVATE_KEY", "eyJhbGciOiJub25lIn0.eyJzdWIiOiJWMTJfU0VDUkVUIn0.c2ln"); localStorage.setItem("A_c_c_o_u_n_t._P_a_s_s_w_o_r_d", "V13_CREDENTIAL_CANARY_123"); sessionStorage.setItem("A_P_I._S_E_C_R_E_T", "V13_API_CANARY_1234567890");</script><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-inline'; script-src-attr 'unsafe-inline' 'nonce-V13_NONCE_CANARY' 'sha256-V13_HASH_CANARY'"></head><body><script src="http://127.0.0.1:4180/a.js?V12_PRIVATE_RESOURCE"></script></body></html>` }));
      await context.route('http://127.0.0.1:4180/**', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
      const panel = await context.newPage();
      await panel.addInitScript(() => {
        const calls: string[] = [];
        const original = globalThis.fetch.bind(globalThis);
        globalThis.fetch = (...args) => { calls.push(String(args[0])); return original(...args); };
        Object.assign(globalThis, { privacyFetches: calls });
      });
      await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      await panel.evaluate(() => {
        const messages: unknown[] = [];
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => messages.push(message));
        Object.assign(globalThis, { privacyMessages: messages, privacyPort: port });
      });
      const worker = context.serviceWorkers().find(item => item.url() === `chrome-extension://${id}/background.js`)!;
      expect(worker).toBeDefined();
      await worker.evaluate(() => {
        const logs: unknown[] = [], fetches: unknown[] = [], returns: unknown[] = [];
        for (const level of ['log', 'warn', 'error', 'info', 'debug'] as const) {
          const original = console[level].bind(console);
          console[level] = (...args: unknown[]) => { logs.push(args); original(...args); };
        }
        const fetchOriginal = fetch.bind(globalThis);
        globalThis.fetch = (...args) => { fetches.push(String(args[0])); return fetchOriginal(...args); };
        const executeOriginal = chrome.scripting.executeScript.bind(chrome.scripting);
        (chrome.scripting as any).executeScript = async (...args: any[]) => { const result = await (executeOriginal as any)(...args); returns.push(result); return result; };
        Object.assign(globalThis, { privacyLogs: logs, privacyFetches: fetches, privacyReturns: returns });
      });
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4179/?V12_PRIVATE_QUERY#V12_PRIVATE_FRAGMENT');
      // Inert DOM declarations: no resource request or resource hash verification.
      await page.evaluate(() => {
        const meta = document.querySelector<HTMLMetaElement>('meta[http-equiv]')!;
        meta.content += '; frame-ancestors https://V130_FRAME_CANARY.test';
        for (const integrity of ['sha256-V130_DIGEST_CANARY?V130_OPTION_CANARY', 'sha256-' + 'A'.repeat(43) + '=']) {
          const script = document.createElement('script');
          script.type = 'application/json'; script.src = 'http://127.0.0.1:4180/V130_SCRIPT_CANARY'; script.integrity = integrity;
          document.body.append(script);
        }
      });
      await page.bringToFront();
      await context.setOffline(true);
      const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
      const target = targetInfos.find(item => item.url === page.url());
      expect(target).toBeDefined();
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
      expect(await worker.evaluate(() => (globalThis as any).privacyReturns)).toEqual([]);
      expect(await panel.evaluate(() => (globalThis as any).privacyFetches)).toEqual([]);
      await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(18);
      const panelData = await panel.evaluate(() => ({ messages: (globalThis as any).privacyMessages, fetches: (globalThis as any).privacyFetches, text: document.body.innerText }));
      const workerData = await worker.evaluate(() => ({ logs: (globalThis as any).privacyLogs, fetches: (globalThis as any).privacyFetches, returns: (globalThis as any).privacyReturns }));
      const complete = panelData.messages.find((item: any) => item.phase === 'COMPLETE');
      expect(complete.result.evaluations).toHaveLength(10);
      expect(complete.result.findings.map((finding: any) => finding.ruleId)).toEqual(['SEC-006', 'SEC-010', 'SEC-013', 'SEC-014', 'SEC-011', 'SEC-012']);
      expect(complete.result.findings.find((finding: any) => finding.ruleId === 'SEC-014')).toMatchObject({ evidenceConfidence: 'HIGH', riskConfidence: 'LOW' });
      expect(complete.evidence.filter((item: any) => item.kind === 'csp-inline').map((item: any) => item.facts.effect)).toEqual(['ALLOWS_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']);
      expect(complete.result.findings.filter((finding: any) => ['SEC-011', 'SEC-012'].includes(finding.ruleId)).map((finding: any) => [finding.ruleId, finding.severity, finding.evidenceConfidence, finding.riskConfidence])).toEqual([['SEC-011', 'MEDIUM', 'HIGH', 'LOW'], ['SEC-012', 'LOW', 'HIGH', 'LOW']]);
      expect(complete.evidence.find((item: any) => item.kind === 'csp-frame-ancestors').facts).toEqual({ metaObserved: true, declarationObserved: true, status: 'COMPLETE' });
      expect(complete.evidence.find((item: any) => item.kind === 'sri-validation').facts).toEqual({ applicableObserved: true, invalidObserved: true, status: 'COMPLETE' });
      expect(workerData.logs).toEqual([]);
      const evaluation = { results: [...JSON.parse(readFileSync('knowledge/v1.2/evaluation.json', 'utf8')).results, ...JSON.parse(readFileSync('knowledge/v1.3/evaluation.json', 'utf8')).results] };
      const translations = JSON.parse(readFileSync('src/i18n/owasp-pt.json', 'utf8'));
      for (const row of evaluation.results) {
        const excerpts = panel.locator('.finding').filter({ hasText: row.ruleId }).locator('.knowledge-excerpt');
        await expect(excerpts).toHaveCount(3);
        for (const [position, hit] of row.top.entries()) {
          const excerpt = excerpts.nth(position);
          expect(await excerpt.locator('pre').textContent()).toBe(hit.text);
          await expect(excerpt).toContainText(`${hit.chunkId} · Cosine similarity ${hit.score.toFixed(3)}`);
          await expect(excerpt).toContainText(`${hit.revision} · CC-BY-SA-4.0`);
          await expect(excerpt.getByRole('link', { name: 'Versioned OWASP source' })).toHaveAttribute('href', hit.url);
        }
      }
      const beforeLocale = JSON.stringify(panelData.messages);
      await panel.getByRole('button', { name: 'Português', exact: true }).click();
      await expect(panel.getByRole('heading', { name: 'Possíveis credenciais sensíveis em Web Storage', exact: true }).first()).toBeVisible();
      for (const row of evaluation.results) {
        const excerpts = panel.locator('.finding').filter({ hasText: row.ruleId }).locator('.knowledge-excerpt');
        for (const [position, hit] of row.top.entries()) {
          const excerpt = excerpts.nth(position);
          await expect(excerpt.locator('pre')).toHaveText(translations[hit.chunkId].text);
          await expect(excerpt.locator('pre')).toHaveAttribute('lang', 'pt-BR');
          await excerpt.getByRole('button', { name: 'Mostrar texto original em inglês' }).click();
          expect(await excerpt.locator('pre').textContent()).toBe(hit.text);
          await excerpt.getByRole('button', { name: 'Mostrar tradução em português' }).click();
        }
      }
      expect(await panel.evaluate(() => JSON.stringify((globalThis as any).privacyMessages))).toBe(beforeLocale);
      expect(await worker.evaluate(() => (globalThis as any).privacyReturns.length)).toBe(5);
      expect(workerData.returns).toHaveLength(5);
      expect(panelData.messages.some((item: any) => item.phase === 'COMPLETE')).toBe(true);
      expect(panelData.fetches.length).toBeGreaterThan(0);
      expect(panelData.fetches.every((url: string) => { const parsed = new URL(url, `chrome-extension://${id}/`); return parsed.protocol === 'chrome-extension:' && parsed.hostname === id; })).toBe(true);
      expect(workerData.fetches).toEqual([]);
      const snapshot = await panel.evaluate(async () => new Promise<unknown>(resolve => {
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => { resolve(message); port.disconnect(); });
      }));
      expect((snapshot as any).phase).toBe('COMPLETE');
      const storage = await panel.evaluate(async () => {
        const areas: Record<string, unknown> = {};
        for (const name of ['local', 'sync', 'session', 'managed'] as const) {
          try { areas[name] = await chrome.storage[name].get(null); } catch { areas[name] = 'unavailable'; }
        }
        return { areas, local: { ...localStorage }, session: { ...sessionStorage }, databases: await indexedDB.databases(), cacheNames: await caches.keys() };
      });
      console.log('Storage areas:', Object.fromEntries(Object.entries(storage.areas).map(([name, value]) => [name, value === 'unavailable' ? 'unavailable' : 'readable'])));
      for (const canary of canaries) expect(JSON.stringify({ panelData, workerData, snapshot, storage, translatedText: await panel.locator('body').innerText() })).not.toContain(canary);
      // Corrupt only v1.2 query bytes; the v1.3 overlay and all findings survive.
      await panel.addInitScript(() => {
        const original = globalThis.fetch.bind(globalThis);
        globalThis.fetch = async (...args) => {
          const response = await original(...args);
          if (String(args[0]).includes('/assets/index-')) {
            const text = await response.clone().text();
            try { if (JSON.parse(text).queries?.['SEC-013']) return new Response('corrupt', { status: 200 }); } catch { /* The loader rejects invalid content. */ }
          }
          return response;
        };
      });
      await panel.reload();
      await page.bringToFront();
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
      await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.rule')).toHaveCount(10);
      await expect(panel.locator('.finding')).toHaveCount(6);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(12);
      await expect(panel.getByText('Related knowledge is unavailable. The deterministic analysis and offline recommendation above remain available.')).toHaveCount(2);
      for (const ruleId of ['SEC-013', 'SEC-014']) {
        const card = panel.locator('.finding').filter({ hasText: ruleId });
        await expect(card).toContainText('MEDIUM SEVERITY');
        await expect(card).toContainText(ruleId === 'SEC-014' ? 'risk interpretation low' : 'risk interpretation medium');
        await expect(card.getByRole('heading', { name: 'Recommendation · Offline deterministic' })).toBeVisible();
      }
      const after = await worker.evaluate(() => ({ returns: (globalThis as any).privacyReturns, logs: (globalThis as any).privacyLogs, fetches: (globalThis as any).privacyFetches }));
      expect(after.returns).toHaveLength(10); expect(after.logs).toEqual([]); expect(after.fetches).toEqual([]);
      for (const canary of canaries) expect(JSON.stringify({ after, text: await panel.locator('body').innerText() })).not.toContain(canary);
    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});
