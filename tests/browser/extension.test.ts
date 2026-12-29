import { showAllDetails } from './helpers/results';
import { chromium, expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Functional compiled-extension check; CDP triggers toolbar actions because the
// panel document is rendered outside Chrome's native Side Panel widget.
test('retrieves packaged knowledge after bilingual explicit consent in installed Chrome', async ({}, testInfo) => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable; no browser is downloaded.');
  const profile = await mkdtemp(join(tmpdir(), 'websentinel-root-'));
  try {
    const extension = resolve('.output/chrome-mv3');
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'], timeout: 10000 });
    try {
      const cdp = await context.browser()!.newBrowserCDPSession();
      const { id } = await cdp.send('Extensions.loadUnpacked', { path: extension });
      const panel = await context.newPage();
      // Chrome extension-scheme fetches were absent from Playwright request
      // events and Resource Timing in this environment. Observe the native
      // fetch response directly; do not fulfill or replace knowledge content.
      await panel.addInitScript(() => {
        const violations: string[] = [];
        document.addEventListener('securitypolicyviolation', event => violations.push(`${event.effectiveDirective}:${event.blockedURI}`));
        Object.assign(globalThis, { __wskCspViolations: violations });
        const reads: { url: string; status: number; sha256: string }[] = [];
        Object.assign(globalThis, { __wskIndexReads: reads });
        const nativeFetch = globalThis.fetch.bind(globalThis);
        globalThis.fetch = async (...args) => {
          const response = await nativeFetch(...args);
          const bytes = await response.clone().arrayBuffer();
          const digest = await crypto.subtle.digest('SHA-256', bytes);
          reads.push({ url: response.url, status: response.status, sha256: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('') });
          return response;
        };
      });
      await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      await expect(panel.getByRole('heading', { name: 'WebSentinelKit' })).toBeVisible();
      await context.route(/^https?:/, async route => {
        const name = new URL(route.request().url()).pathname.split('/').pop() || 'index.html';
        if (!['index.html', 'controlled.js', 'pixel.svg'].includes(name)) { await route.abort(); return; }
        await route.fulfill({ body: readFileSync(resolve('demo', name)), contentType: name.endsWith('.js') ? 'text/javascript' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html' });
      });
      const fixture = await context.newPage();
      await fixture.goto('https://127.0.0.1:4443/index.html');
      await fixture.bringToFront();
      const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
      const target = targetInfos.find(info => info.url === fixture.url());
      expect(target, 'The fixture must have a native tab target').toBeDefined();
      // The page is loaded; collection, retrieval and both languages must work offline.
      await context.setOffline(true);
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
      await expect(panel.getByText('The scan reads localStorage and sessionStorage values transiently', { exact: false })).toBeVisible();
      expect(await panel.evaluate(() => (globalThis as typeof globalThis & { __wskIndexReads: unknown[] }).__wskIndexReads)).toEqual([]);
      await panel.setViewportSize({ width: 420, height: 900 });
      const englishConsentWidth = await panel.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(englishConsentWidth.content).toBeLessThanOrEqual(englishConsentWidth.viewport);
      await panel.screenshot({ path: testInfo.outputPath('consent-en.png'), fullPage: true });
      await panel.setViewportSize({ width: 320, height: 900 });
      await panel.getByRole('button', { name: 'Português', exact: true }).click();
      await expect(panel.getByRole('button', { name: 'Autorizar e iniciar análise', exact: true })).toBeVisible();
      const portugueseConsentWidth = await panel.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(portugueseConsentWidth.content).toBeLessThanOrEqual(portugueseConsentWidth.viewport);
      await panel.screenshot({ path: testInfo.outputPath('consent-pt.png'), fullPage: true });
      await panel.getByRole('button', { name: 'English', exact: true }).click();
      await panel.setViewportSize({ width: 420, height: 900 });
      await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.finding')).toHaveCount(4);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(12);
      await panel.setViewportSize({ width: 420, height: 900 });
      const englishWidth = await panel.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(englishWidth.content).toBeLessThanOrEqual(englishWidth.viewport);
      const evaluation = JSON.parse(readFileSync(resolve('knowledge/v1/evaluation.json'), 'utf8'));
      for (const [index, result] of evaluation.results.entries()) {
        const excerpts = panel.locator('.related-knowledge').nth(index).locator('.knowledge-excerpt');
        for (const [position, hit] of result.top.entries()) {
          const excerpt = excerpts.nth(position);
          expect(await excerpt.locator('pre').textContent()).toBe(hit.text);
          await expect(excerpt).toContainText(`${hit.chunkId} · Cosine similarity ${hit.score.toFixed(3)}`);
          await expect(excerpt.getByRole('link', { name: 'Versioned OWASP source' })).toHaveAttribute('href', hit.url);
          await expect(excerpt).toContainText(hit.revision);
        }
      }
      const corpus = JSON.parse(readFileSync(resolve('knowledge/corpus.json'), 'utf8'));
      await expect(panel.locator('.knowledge-context')).toHaveCount(2);
      for (const parentId of ['third-party-js-002', 'html5-006']) {
        const parent = corpus.chunks.find((item: { chunkId: string }) => item.chunkId === parentId);
        const context = panel.locator(`#context-${parentId}`);
        expect(await context.locator('pre').textContent()).toBe(parent.text);
        await expect(context).toContainText(parent.revision);
        await expect(context).not.toContainText('Cosine similarity');
      }
      await expect(panel.locator('#context-html5-006')).toContainText('html5-006-002, html5-006-001');
      for (const index of [0, 2, 3]) await expect(panel.locator('.related-knowledge').nth(index).locator('.expanded-contexts')).toHaveCount(0);
      const reads = await panel.evaluate(() => (globalThis as typeof globalThis & { __wskIndexReads: { url: string; status: number; sha256: string }[] }).__wskIndexReads);
      const manifest = JSON.parse(readFileSync(resolve('knowledge/v1/manifest.json'), 'utf8'));
      const baseline = JSON.parse(readFileSync(resolve('knowledge/manifest.json'), 'utf8'));
      expect(reads).toHaveLength(2);
      for (const [name, hash] of [['index', manifest.indexSha256], ['corpus', baseline.artifacts['corpus.json'].sha256]]) {
        const matches = reads.filter(read => new RegExp(`^chrome-extension://${id}/assets/${name}-[\\w-]+\\.json$`).test(read.url));
        expect(matches).toHaveLength(1);
        expect(matches[0]!.status).toBe(200);
        expect(matches[0]!.sha256).toBe(hash);
      }
      // Locale changes only presentation: no new scan, collector execution or knowledge fetch.
      await panel.evaluate(() => {
        const events: unknown[] = [];
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(value => events.push(value));
        Object.assign(globalThis, { localeEvents: events, localePort: port });
      });
      await expect.poll(() => panel.evaluate(() => ((globalThis as any).localeEvents as unknown[]).length)).toBe(1);
      const originalMessages = await panel.evaluate(() => JSON.stringify((globalThis as any).localeEvents));
      const originalHits = await panel.locator('.knowledge-meta').allTextContents();
      await expect(panel.locator('html')).toHaveAttribute('lang', 'en-US');
      await expect(panel.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await panel.getByRole('button', { name: 'Português', exact: true }).focus();
      await panel.keyboard.press('Space');
      await expect(panel.getByRole('button', { name: 'Português', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(panel.locator('html')).toHaveAttribute('lang', 'pt-BR');
      await expect(panel.getByText('Análise concluída', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.getByText('Tradução para português pelo WebSentinelKit; não é tradução oficial da OWASP.')).toHaveCount(14);
      await expect(panel.locator('.knowledge-excerpt').first()).toContainText('html5-006-002');
      await panel.setViewportSize({ width: 320, height: 900 });
      const visualWidth = await panel.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(visualWidth.content).toBeLessThanOrEqual(visualWidth.viewport);
      await panel.locator('.knowledge-excerpt').first().getByRole('button', { name: 'Mostrar texto original em inglês' }).click();
      expect(await panel.locator('.knowledge-excerpt').first().locator('pre').textContent()).toBe(evaluation.results[0].top[0].text);
      await panel.locator('.knowledge-excerpt').first().getByRole('button', { name: 'Mostrar tradução em português' }).click();
      await expect(panel.locator('.knowledge-excerpt').first().locator('pre')).not.toHaveText(evaluation.results[0].top[0].text);
      expect(await panel.evaluate(() => JSON.stringify((globalThis as any).localeEvents))).toBe(originalMessages);
      expect(await panel.evaluate(() => (globalThis as any).__wskIndexReads.length)).toBe(2);
      await panel.getByRole('button', { name: 'English', exact: true }).click();
      await expect(panel.locator('html')).toHaveAttribute('lang', 'en-US');
      expect(await panel.locator('.knowledge-meta').allTextContents()).toEqual(originalHits);
      expect(await panel.evaluate(() => JSON.stringify((globalThis as any).localeEvents))).toBe(originalMessages);
      expect(await panel.evaluate(() => (globalThis as any).__wskIndexReads.length)).toBe(2);
      await expect(panel.locator('body')).not.toContainText('eyJhbGciOiJub25lIn0');
      await expect(panel.locator('body')).not.toContainText('synthetic-local-fixture');
      expect(await panel.evaluate(() => (globalThis as any).__wskCspViolations)).toEqual([]);
      // Corrupt only the packaged index response in this test document.
      await panel.addInitScript(() => {
        const nativeFetch = globalThis.fetch.bind(globalThis);
        globalThis.fetch = (...args) => String(args[0]).includes('/assets/index-') ? Promise.resolve(new Response('corrupt', { status: 200 })) : nativeFetch(...args);
      });
      await panel.reload();
        await expect(panel.getByText('Analysis interrupted', { exact: true })).toBeVisible();
        await expect(panel.locator('.finding')).toHaveCount(0);
        await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
        await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
        expect(await panel.evaluate(() => (globalThis as typeof globalThis & { __wskIndexReads: unknown[] }).__wskIndexReads)).toEqual([]);
        await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
        await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
        await showAllDetails(panel);
        await expect(panel.locator('.finding')).toHaveCount(4);
      await expect(panel.getByText('Related knowledge is unavailable. The deterministic analysis and offline recommendation above remain available.')).toHaveCount(4);
      await expect(panel.getByText('Recommendation · Offline deterministic', { exact: true })).toHaveCount(4);
      await expect(panel.locator('.rule')).toHaveCount(10);
    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});

test('retrieves both new rules offline after consent without transporting synthetic secrets in Chrome', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable; no browser is downloaded.');
  const profile = await mkdtemp(join(tmpdir(), 'wsk-v11-semantic-'));
  try {
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'], timeout: 10000 });
    try {
      const cdp = await context.browser()!.newBrowserCDPSession();
      const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve('.output/chrome-mv3') });
      const panel = await context.newPage();
      await panel.addInitScript(() => {
        const reads: { url: string; status: number; sha256: string }[] = [], calls: string[] = [];
        const nativeFetch = globalThis.fetch.bind(globalThis);
        globalThis.fetch = async (...args) => {
          calls.push(String(args[0]));
          const response = await nativeFetch(...args);
          const digest = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
          reads.push({ url: response.url, status: response.status, sha256: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('') });
          return response;
        };
        Object.assign(globalThis, { semanticReads: reads, semanticFetches: calls });
      });
      await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      await panel.evaluate(() => {
        const messages: unknown[] = [];
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => messages.push(message));
        Object.assign(globalThis, { semanticMessages: messages, semanticPort: port });
      });
      const worker = context.serviceWorkers().find(item => item.url() === `chrome-extension://${id}/background.js`)!;
      expect(worker).toBeDefined();
      // Observe real collector return values before background projection and port transport.
      await worker.evaluate(() => {
        const returns: unknown[] = [], fetches: string[] = [];
        const executeOriginal = chrome.scripting.executeScript.bind(chrome.scripting);
        (chrome.scripting as any).executeScript = async (...args: any[]) => {
          const result = await (executeOriginal as any)(...args);
          returns.push(result);
          return result;
        };
        const nativeFetch = globalThis.fetch.bind(globalThis);
        globalThis.fetch = (...args) => { fetches.push(String(args[0])); return nativeFetch(...args); };
        Object.assign(globalThis, { semanticReturns: returns, semanticFetches: fetches });
      });
      const fixtureUrl = 'https://127.0.0.1:4443/semantics.html?PAGE_PRIVATE_QUERY=1#PAGE_PRIVATE_FRAGMENT';
      const formUrl = 'http://127.0.0.1:4443/insecure-submit?FORM_PRIVATE_QUERY=1';
      await context.route('https://127.0.0.1:4443/semantics.html?PAGE_PRIVATE_QUERY=1', route => route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-eval' 'nonce-CSP_PRIVATE_NONCE'"></head><body><form action="/secure-submit"><input name="FORM_PRIVATE_NAME" value="FORM_PRIVATE_VALUE"><button type="submit" formaction="${formUrl}">Send</button></form></body></html>`,
      }));
      const fixture = await context.newPage();
      await fixture.goto(fixtureUrl);
      await fixture.bringToFront();
      const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
      const target = targetInfos.find(info => info.url === fixture.url());
      expect(target).toBeDefined();
      const externalRequests: string[] = [];
      context.on('request', request => { if (/^https?:/.test(request.url())) externalRequests.push(request.url()); });
      await context.setOffline(true);
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
      expect(await worker.evaluate(() => (globalThis as any).semanticReturns)).toEqual([]);
      expect(await panel.evaluate(() => (globalThis as any).semanticFetches)).toEqual([]);
      await expect(panel.locator('.finding')).toHaveCount(0);
      await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.rule')).toHaveCount(10);
      await expect(panel.locator('.finding')).toHaveCount(2);
      for (const ruleId of ['SEC-002', 'SEC-015']) {
        await expect(panel.locator('.rule').filter({ has: panel.locator('strong', { hasText: ruleId }) }).locator('.badge')).toHaveText('FAILED');
      }
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(6);
      await expect(panel.locator('.finding').filter({ hasText: 'SEC-015' }).locator('.recommendation a')).toHaveAttribute('href', 'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html#use-tls-for-all-pages');
      const evaluation = JSON.parse(readFileSync('knowledge/v1.1/evaluation.json', 'utf8'));
      const translations = JSON.parse(readFileSync('src/i18n/owasp-pt.json', 'utf8'));
      for (const row of evaluation.results) {
        const excerpts = panel.locator('.finding').filter({ hasText: row.ruleId }).locator('.knowledge-excerpt');
        await expect(excerpts).toHaveCount(3);
        for (const [position, hit] of row.top.entries()) {
          const excerpt = excerpts.nth(position);
          expect(await excerpt.locator('pre').textContent()).toBe(hit.text);
          await expect(excerpt).toContainText(`${hit.chunkId} · Cosine similarity ${hit.score.toFixed(3)}`);
          await expect(excerpt).toContainText(hit.title);
          await expect(excerpt.getByRole('link', { name: 'Versioned OWASP source' })).toHaveAttribute('href', hit.url);
          await expect(excerpt).toContainText(`${hit.revision} · ${hit.license}`);
        }
      }
      const messagesBeforeLocale = await panel.evaluate(() => JSON.stringify((globalThis as any).semanticMessages));
      const complete = JSON.parse(messagesBeforeLocale).find((message: { phase: string }) => message.phase === 'COMPLETE');
      expect(complete).toBeDefined();
      expect(complete.result.evaluations.slice(0, 6).map((row: { ruleId: string; status: string }) => [row.ruleId, row.status])).toEqual([
        ['SEC-005', 'PASSED'], ['SEC-006', 'PASSED'], ['SEC-009', 'PASSED'], ['SEC-010', 'NOT_APPLICABLE'], ['SEC-002', 'FAILED'], ['SEC-015', 'FAILED'],
      ]);
      expect(complete.evidence).toEqual(expect.arrayContaining([
        expect.objectContaining({ kind: 'meta', facts: { cspPresent: true, scriptPolicy: 'ALLOWS_UNSAFE_EVAL' } }),
        expect.objectContaining({ kind: 'form', facts: { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION' } }),
      ]));
      const reads = await panel.evaluate(() => (globalThis as any).semanticReads as { url: string; status: number; sha256: string }[]);
      const baseManifest = JSON.parse(readFileSync('knowledge/v1/manifest.json', 'utf8'));
      const overlayManifest = JSON.parse(readFileSync('knowledge/v1.1/manifest.json', 'utf8'));
      expect(reads).toHaveLength(2);
      expect(reads.map(read => read.sha256).sort()).toEqual([baseManifest.indexSha256, overlayManifest.indexSha256].sort());
      expect(reads.every(read => read.status === 200 && read.url.startsWith(`chrome-extension://${id}/assets/`))).toBe(true);
      await panel.getByRole('button', { name: 'Português', exact: true }).click();
      await expect(panel.getByText('Análise concluída', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.getByText('Tradução para português pelo WebSentinelKit; não é tradução oficial da OWASP.')).toHaveCount(6);
      for (const row of evaluation.results) {
        const excerpts = panel.locator('.finding').filter({ hasText: row.ruleId }).locator('.knowledge-excerpt');
        for (const [position, hit] of row.top.entries()) {
          const excerpt = excerpts.nth(position);
          await expect(excerpt.locator('pre')).toHaveText(translations[hit.chunkId].text);
          await expect(excerpt.locator('pre')).toHaveAttribute('lang', 'pt-BR');
          await expect(excerpt.getByRole('link', { name: 'Fonte OWASP versionada' })).toHaveAttribute('href', hit.url);
          await expect(excerpt).toContainText(`${hit.revision} · ${hit.license}`);
        }
      }
      expect(await panel.evaluate(() => JSON.stringify((globalThis as any).semanticMessages))).toBe(messagesBeforeLocale);
      expect(await panel.evaluate(() => (globalThis as any).semanticReads)).toEqual(reads);
      const panelData = await panel.evaluate(() => ({ messages: (globalThis as any).semanticMessages, fetches: (globalThis as any).semanticFetches as string[], html: document.body.innerHTML }));
      const workerData = await worker.evaluate(() => ({ returns: (globalThis as any).semanticReturns, fetches: (globalThis as any).semanticFetches }));
      expect(workerData.returns).toHaveLength(5);
      expect(workerData.fetches).toEqual([]);
      expect(panelData.fetches).toHaveLength(2);
      expect(panelData.fetches.every(url => new URL(url, panel.url()).origin === new URL(panel.url()).origin)).toBe(true);
      expect(externalRequests).toEqual([]);
      for (const canary of ['CSP_PRIVATE_NONCE', 'FORM_PRIVATE_NAME', 'FORM_PRIVATE_VALUE', 'FORM_PRIVATE_QUERY', 'PAGE_PRIVATE_QUERY', 'PAGE_PRIVATE_FRAGMENT', fixtureUrl, formUrl, '/insecure-submit', '/secure-submit', "script-src 'self'"]) {
        expect(JSON.stringify({ panelData, workerData })).not.toContain(canary);
      }
      // Exercise the shipped demonstration using only intercepted loopback files.
      await context.setOffline(false);
      await context.route(/^https?:/, async route => {
        const name = new URL(route.request().url()).pathname.split('/').pop();
        if (!name || !['eight-rules.html', 'ten-rules.html', 'policy-validation-clean.html', 'controlled.js', 'pixel.svg'].includes(name)) { await route.abort(); return; }
        await route.fulfill({ body: readFileSync(resolve('demo', name)), contentType: name.endsWith('.js') ? 'text/javascript' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html' });
      });
      await fixture.goto('https://127.0.0.1:4443/eight-rules.html');
      await fixture.bringToFront();
      await context.setOffline(true);
      const requestCount = externalRequests.length;
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await panel.getByRole('button', { name: 'Autorizar e iniciar análise', exact: true }).click();
      await expect(panel.getByText('Análise concluída', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.rule .badge.failed')).toHaveCount(8);
      await expect(panel.locator('.finding')).toHaveCount(8);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(24);
      await expect(panel.locator('body')).not.toContainText('SYNTHETIC_FORM_VALUE');
      await expect(panel.locator('body')).not.toContainText('SYNTHETIC_DEMO_PASSWORD_120');
      await expect(panel.locator('body')).not.toContainText('account_password');
      expect(externalRequests).toHaveLength(requestCount);
      // Ten-rule positive fixture, then negative policy controls, using the same consent flow.
      for (const [name, failedCount] of [['ten-rules.html', 10], ['policy-validation-clean.html', 3]] as const) {
        await context.setOffline(false);
        await fixture.goto(`https://127.0.0.1:4443/${name}`);
        await fixture.bringToFront();
        await context.setOffline(true);
        await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
        await panel.getByRole('button', { name: 'Autorizar e iniciar análise', exact: true }).click();
        await expect(panel.getByText('Análise concluída', { exact: true })).toBeVisible();
        await showAllDetails(panel);
        await expect(panel.locator('.rule')).toHaveCount(10);
        for (const ruleId of ['SEC-011', 'SEC-012']) {
          const rule = panel.locator('.rule').filter({ has: panel.getByText(ruleId, { exact: true }) });
          await expect(rule.locator('.badge')).toHaveClass(name === 'ten-rules.html' ? 'badge failed' : 'badge passed');
        }
        if (name === 'ten-rules.html') {
          await expect(panel.locator('.finding')).toHaveCount(failedCount);
          await expect(panel.locator('.rule .badge.failed')).toHaveCount(10);
          await expect(panel.locator('.knowledge-excerpt')).toHaveCount(30);
          await expect(panel.locator('.finding').filter({ hasText: 'SEC-012' })).toContainText('Hashes de scripts em CSP e metadados SRI têm finalidades distintas.');
        }
      }
      await panel.addInitScript(() => {
        const original = globalThis.fetch.bind(globalThis);
        globalThis.fetch = async (...args) => {
          const response = await original(...args);
          if (String(args[0]).includes('/assets/index-')) {
            const text = await response.clone().text();
            try { if (JSON.parse(text).queries?.['SEC-011']) return new Response('corrupt', { status: 200 }); } catch { /* Integrity validation rejects malformed bytes. */ }
          }
          return response;
        };
      });
      await panel.reload();
      await context.setOffline(false);
      await fixture.goto('https://127.0.0.1:4443/ten-rules.html');
      await fixture.bringToFront();
      await context.setOffline(true);
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await showAllDetails(panel);
      await expect(panel.locator('.rule')).toHaveCount(10);
      await expect(panel.locator('.finding')).toHaveCount(10);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(24);
      for (const ruleId of ['SEC-011', 'SEC-012']) {
        const card = panel.locator('.finding').filter({ hasText: ruleId });
        await expect(card).toContainText('Related knowledge is unavailable. The deterministic analysis and offline recommendation above remain available.');
        await expect(card.getByRole('heading', { name: 'Recommendation · Offline deterministic' })).toBeVisible();
      }


    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});
