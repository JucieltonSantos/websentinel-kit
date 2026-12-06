import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';

// Functional compiled-extension check, not the V12 identity/privacy gate.
// CDP triggers the action; the panel document is rendered outside the native widget.
test('retrieves packaged knowledge in the compiled extension in installed Chrome', async () => {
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
      await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await expect(panel.locator('.finding')).toHaveCount(4);
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(12);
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
      await expect(panel.locator('body')).not.toContainText('eyJhbGciOiJub25lIn0');
      await expect(panel.locator('body')).not.toContainText('synthetic-local-fixture');
    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});
