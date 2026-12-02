import { chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const dir = path.resolve('spikes/005-local-rag');
const profile = await mkdtemp(path.join(tmpdir(), 'wsk-spike005-'));
let context;
try {
 context = await chromium.launchPersistentContext(profile, {
  executablePath: '/tmp/websentinel-playwright-browsers/chromium-1255/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', `--disable-extensions-except=${dir}`, `--load-extension=${dir}`, '--disable-background-networking', '--disable-component-update', '--proxy-server=127.0.0.1:9']
 });
 let worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker', { timeout: 15000 });
 const extensionId = new URL(worker.url()).host;
 const page = await context.newPage();
 await page.goto(`chrome-extension://${extensionId}/sidepanel.html`);
 await page.click('#check');
 await page.waitForFunction(() => document.querySelector('#output').textContent !== 'Not checked');
 console.log(JSON.stringify({ browser: context.browser()?.version(), panel: 'extension page, not native side panel', probe: JSON.parse(await page.locator('#output').textContent()), network: 'proxy to closed local port; background networking and component update disabled; no packet capture' }, null, 2));
} finally { await context?.close(); await rm(profile, {recursive:true,force:true}); }
