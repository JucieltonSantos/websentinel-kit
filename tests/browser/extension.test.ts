import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';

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
        await expect(panel.locator('.finding')).toHaveCount(4);
      await expect(panel.getByText('Related knowledge is unavailable. The deterministic analysis and offline recommendation above remain available.')).toHaveCount(4);
      await expect(panel.getByText('Recommendation · Offline deterministic', { exact: true })).toHaveCount(4);
      await expect(panel.locator('.rule')).toHaveCount(4);
    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});
