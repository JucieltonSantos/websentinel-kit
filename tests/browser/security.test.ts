import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// CDP action and a panel document are instrumented: neither proves a native user gesture.
test('isolates document snapshots and synthetic canaries in compiled Chrome extension', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable');
  const profile = await mkdtemp(join(tmpdir(), 'websentinel-security-'));
  const canaries = ['V12_STORAGE_KEY', 'V12_STORAGE_VALUE', 'V12_QUERY_SECRET', 'V12_FRAGMENT_SECRET', 'V12_RESOURCE_SECRET', 'eyJhbGciOiJub25lIn0', 'eyJzdWIiOiJWMTJfU0VDUkVUIn0', 'V12_IFRAME_SECRET'];
  try {
    const context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'] });
    try {
      const cdp = await context.browser()!.newBrowserCDPSession();
      const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve('.output/chrome-mv3') });
      const manifest = JSON.parse(readFileSync(resolve('.output/chrome-mv3/manifest.json'), 'utf8'));
      expect(manifest.permissions.sort()).toEqual(['activeTab', 'scripting', 'sidePanel', 'webNavigation'].sort());
      expect(manifest.host_permissions).toBeUndefined();
      const requests: string[] = [], logs: string[] = [];
      context.on('request', request => { if (request.url().startsWith(`chrome-extension://${id}/`)) requests.push(request.url() + (request.postData() ?? '')); });
      context.on('console', message => logs.push(message.text()));
      context.on('weberror', error => logs.push(error.error().message));
      await context.route('http://127.0.0.1:4179/**', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/frame') return route.fulfill({ contentType: 'text/html', body: '<p>V12_IFRAME_SECRET</p>' });
        return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>V12</title><iframe src="/frame"></iframe><script>localStorage.setItem("V12_STORAGE_KEY", "V12_STORAGE_VALUE"); sessionStorage.setItem("V12_STORAGE_KEY", "eyJhbGciOiJub25lIn0.eyJzdWIiOiJWMTJfU0VDUkVUIn0.c2ln");</script><script src="http://127.0.0.1:4180/a.js?V12_RESOURCE_SECRET"></script>' });
      });
      await context.route('http://127.0.0.1:4180/**', route => route.fulfill(new URL(route.request().url()).pathname === '/other' ? { contentType: 'text/html', body: '<title>Other origin</title>' } : { contentType: 'text/javascript', body: '' }));
      const panel = await context.newPage();
      await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      await panel.evaluate(() => {
        const messages: unknown[] = [];
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => messages.push(message));
        Object.assign(globalThis, { v12Messages: messages, v12Port: port });
      });
      const page = await context.newPage();
      const url = 'http://127.0.0.1:4179/?V12_QUERY_SECRET#V12_FRAGMENT_SECRET';
      await page.goto(url);
      await page.bringToFront();
      const action = async (targetPage = page) => {
        const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
        const target = targetInfos.find(item => item.url === targetPage.url());
        expect(target).toBeDefined();
        await cdp.send('Extensions.triggerAction', { id, targetId: target!.targetId });
        await expect(panel.getByRole('button', { name: 'Authorize and start scan', exact: true })).toBeVisible();
        await panel.getByRole('button', { name: 'Authorize and start scan', exact: true }).click();
      };
      const messages = () => panel.evaluate(() => (globalThis as any).v12Messages as any[]);
      await expect.poll(async () => (await messages()).length).toBeGreaterThan(0);
      expect((await messages()).some(item => item.phase === 'COMPLETE')).toBe(false);
      await action();
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(1);
      const first = (await messages()).find(item => item.phase === 'COMPLETE');
      expect(first.result.context.tabId).toBeGreaterThanOrEqual(0);
      expect(first.result.context.documentId).toBeTruthy();
      expect(first.evidence.every((item: any) => item.scanId === first.result.context.scanId && item.documentId === first.result.context.documentId)).toBe(true);
      expect(first.result.evaluations.find((item: any) => item.ruleId === 'SEC-006').status).toBe('FAILED');
      await expect(panel.getByText('Analysis complete', { exact: true })).toBeVisible();
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(6);
      const observed = JSON.stringify(await messages()) + await panel.locator('body').innerText() + JSON.stringify(requests) + JSON.stringify(logs);
      for (const canary of canaries) expect(observed).not.toContain(canary);
      expect(requests.every(request => request.startsWith(`chrome-extension://${id}/`))).toBe(true);
      const extensionStorage = await panel.evaluate(async () => ({ local: { ...localStorage }, session: { ...sessionStorage }, databases: await indexedDB.databases(), chromeStorage: typeof chrome.storage }));
      for (const canary of canaries) expect(JSON.stringify(extensionStorage)).not.toContain(canary);
      await page.reload();
      await expect.poll(async () => (await messages()).some(item => item.phase === 'INTERRUPTED' && item.reason === 'NAVIGATION')).toBe(true);
      await action();
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(2);
      const second = (await messages()).filter(item => item.phase === 'COMPLETE')[1];
      expect(second.result.context.tabId).toBe(first.result.context.tabId);
      expect(second.result.context.documentId).not.toBe(first.result.context.documentId);
      expect(second.result.context.scanId).not.toBe(first.result.context.scanId);
      await page.evaluate(() => history.pushState({}, '', '/history'));
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'INTERRUPTED' && item.reason === 'NAVIGATION').length).toBeGreaterThanOrEqual(2);
      const other = await context.newPage();
      await other.goto('http://127.0.0.1:4179/other');
      await page.bringToFront();
      await action();
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(3);
      await other.bringToFront();
      await expect.poll(async () => (await messages()).some(item => item.phase === 'INTERRUPTED' && item.reason === 'TAB_CHANGED')).toBe(true);
      await action(other);
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(4);
      const sameOrigin = (await messages()).filter(item => item.phase === 'COMPLETE')[3];
      expect(sameOrigin.result.context.tabId).not.toBe(first.result.context.tabId);
      expect(sameOrigin.result.context.documentId).not.toBe(first.result.context.documentId);
      await other.goto('http://127.0.0.1:4180/other');
      await action(other);
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(5);
      const differentOrigin = (await messages()).filter(item => item.phase === 'COMPLETE')[4];
      expect(differentOrigin.result.context.origin).toBe('http://127.0.0.1:4180');
      expect(differentOrigin.result.context.documentId).not.toBe(sameOrigin.result.context.documentId);
      expect(differentOrigin.result.evaluations.find((item: any) => item.ruleId === 'SEC-006').status).toBe('PASSED');
      await other.close();
      await expect.poll(async () => (await messages()).some(item => item.phase === 'INTERRUPTED' && item.reason === 'TAB_CLOSED')).toBe(true);
      await page.bringToFront();
      await action();
      await expect.poll(async () => (await messages()).filter(item => item.phase === 'COMPLETE').length).toBe(6);
      const targets = await cdp.send('Target.getTargets');
      const worker = targets.targetInfos.find(item => item.type === 'service_worker' && item.url === `chrome-extension://${id}/background.js`);
      expect(worker).toBeDefined();
      await cdp.send('Target.closeTarget', { targetId: worker!.targetId });
      await expect(panel.getByText('CONNECTION_LOST', { exact: true })).toBeVisible();
      await expect(panel.getByText('Previous result:', { exact: false })).toBeVisible();
      await expect(panel.getByText('Analysis complete', { exact: true })).not.toBeVisible();
      const restarted = await panel.evaluate(async () => new Promise<unknown>(resolve => {
        const port = chrome.runtime.connect({ name: 'wsk-panel' });
        port.onMessage.addListener(message => { resolve(message); port.disconnect(); });
      }));
      expect(restarted).toEqual({ phase: 'IDLE' });
      await expect(panel.getByText('CONNECTION_LOST', { exact: true })).toBeVisible();
    } finally { await context.close(); }
  } finally { await rm(profile, { recursive: true, force: true }); }
});
