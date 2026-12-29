import { chromium, expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Inspect the production bundle using the parser already used by package.test.ts.
// An entry breakpoint counts retrieval invocations, including cached results.
// Async coverage also counts resumptions, so it is unsuitable as an exact call counter.
function retrievalEntry(): { lineNumber: number; columnNumber: number } {
  const fromWxt = createRequire(import.meta.resolve('wxt'));
  const { parseSync } = createRequire(fromWxt.resolve('vite'))('rolldown/utils');
  const bundle = readdirSync('.output/chrome-mv3/chunks').find(name => /^sidepanel-.*\.js$/.test(name))!;
  const code = readFileSync(join('.output/chrome-mv3/chunks', bundle), 'utf8');
  const entries: { lineNumber: number; columnNumber: number }[] = [];
  function visit(node: any) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (node.type === 'FunctionDeclaration') {
      const body = code.slice(node.start, node.end);
      if (body.includes('Policy validation knowledge unavailable') && body.includes('Client-side knowledge unavailable')) {
        const prefix = code.slice(0, node.body.start + 1).split('\n');
        entries.push({ lineNumber: prefix.length - 1, columnNumber: prefix.at(-1)!.length });
      }
    }
    Object.values(node).forEach(visit);
  }
  visit(parseSync('bundle.js', code).program);
  expect(entries).toHaveLength(1);
  return entries[0]!;
}

async function setup() {
  const profile = await mkdtemp(join(tmpdir(), 'wsk-ux-'));
  let context: Awaited<ReturnType<typeof chromium.launchPersistentContext>> | undefined;
  try {
    context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'], timeout: 10000 });
    const cdp = await context.browser()!.newBrowserCDPSession();
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: resolve('.output/chrome-mv3') });
    const panel = await context.newPage();
    await panel.addInitScript(() => {
      const fetches: string[] = [], messages: any[] = [];
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = (...args) => { fetches.push(String(args[0])); return original(...args); };
      Object.assign(globalThis, { uxFetches: fetches, uxMessages: messages });
    });
    await panel.goto(`chrome-extension://${id}/sidepanel.html`);
    await panel.evaluate(() => {
      const port = chrome.runtime.connect({ name: 'wsk-panel' });
      port.onMessage.addListener(value => (globalThis as any).uxMessages.push(value));
      Object.assign(globalThis, { uxPort: port });
    });
    const debuggerSession = await context.newCDPSession(panel);
    let bundleScriptId = '', retrievalCalls = 0, entryBreakpoint = '';
    debuggerSession.on('Debugger.scriptParsed', script => { if (/\/chunks\/sidepanel-/.test(script.url)) bundleScriptId = script.scriptId; });
    debuggerSession.on('Debugger.paused', event => {
      if (event.hitBreakpoints?.includes(entryBreakpoint)) retrievalCalls++;
      void debuggerSession.send('Debugger.resume');
    });
    await debuggerSession.send('Debugger.enable');
    expect(bundleScriptId).not.toBe('');
    const breakpoint = await debuggerSession.send('Debugger.setBreakpoint', { location: { scriptId: bundleScriptId, ...retrievalEntry() } });
    entryBreakpoint = breakpoint.breakpointId;
    const takeRetrievalCalls = async () => { const calls = retrievalCalls; retrievalCalls = 0; return calls; };
    const worker = context.serviceWorkers().find(item => item.url() === `chrome-extension://${id}/background.js`)!;
    expect(worker).toBeDefined();
    await worker.evaluate(() => {
      const original = chrome.scripting.executeScript.bind(chrome.scripting);
      let calls = 0;
      (chrome.scripting as any).executeScript = (...args: any[]) => { calls++; return (original as any)(...args); };
      Object.assign(globalThis, { uxCollectorCalls: () => calls });
    });
    await context.route(/^https?:/, async route => {
      const name = new URL(route.request().url()).pathname.split('/').pop()!;
      if (!['ten-rules.html', 'policy-validation-clean.html', 'controlled.js', 'pixel.svg'].includes(name)) { await route.abort(); return; }
      await route.fulfill({ body: readFileSync(resolve('demo', name)), contentType: name.endsWith('.js') ? 'text/javascript' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html' });
    });
    const fixture = await context.newPage();
    await fixture.goto('https://127.0.0.1:4443/ten-rules.html');
    await fixture.bringToFront();
    const request = async () => {
      await fixture.bringToFront();
      const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
      const target = targetInfos.find(item => item.url === fixture.url())!;
      expect(target).toBeDefined();
      await cdp.send('Extensions.triggerAction', { id, targetId: target.targetId });
      await expect(panel.locator('.authorize')).toBeVisible();
    };
    const complete = async () => {
      await panel.locator('.authorize').click();
      await expect(panel.locator('.badge.complete')).toBeVisible();
      await expect(panel.getByRole('tab', { name: 'Overview', exact: true })).toHaveAttribute('aria-selected', 'true');
      await expect(panel.locator('.knowledge-excerpt')).toHaveCount(30);
    };
    return { context, panel, fixture, worker, request, complete, takeRetrievalCalls, getRetrievalCalls: () => retrievalCalls, close: async () => { await context!.close(); await rm(profile, { recursive: true, force: true }); } };
  } catch (error) { await context?.close(); await rm(profile, { recursive: true, force: true }); throw error; }
}

test.beforeEach(() => { test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable; no download.'); });

test('preserves consent, real counts, navigation, filters and isolated expansion without extra work', async ({}, testInfo) => {
  const app = await setup();
  const { panel, worker } = app;
  try {
    await app.request();
    expect(await worker.evaluate(() => (globalThis as any).uxCollectorCalls())).toBe(0);
    expect(await panel.evaluate(() => (globalThis as any).uxFetches)).toEqual([]);
    expect(await app.takeRetrievalCalls()).toBe(0);
    await app.complete();
    const initialRetrievals = await app.takeRetrievalCalls();
    expect(initialRetrievals).toBe(10);
    const calls = await worker.evaluate(() => (globalThis as any).uxCollectorCalls());
    expect(calls).toBe(5);
    const baseline = await panel.evaluate(() => JSON.stringify({ fetches: (globalThis as any).uxFetches, messages: (globalThis as any).uxMessages }));
    await expect(panel.locator('[data-summary="totalRules"]')).toHaveText('10');
    await expect(panel.locator('[data-summary="findingCount"]')).toHaveText('10');
    await expect(panel.locator('[data-status="FAILED"] dd')).toHaveText('10');
    for (const status of ['PASSED', 'NOT_APPLICABLE', 'NOT_EVALUATED']) await expect(panel.locator(`[data-status="${status}"] dd`)).toHaveText('0');
    await expect(panel.locator('[data-severity="MEDIUM"] dd')).toHaveText('8');
    await expect(panel.locator('[data-severity="LOW"] dd')).toHaveText('2');
    await expect(panel.locator('.rule[open]')).toHaveCount(0);
    await panel.getByRole('tab', { name: 'Details', exact: true }).click();
    await expect(panel.locator('.rule')).toHaveCount(10);
    await expect(panel.locator('.rule[open]')).toHaveCount(0);
    await panel.locator('#rule-SEC-005').click();
    await panel.locator('#rule-SEC-009').focus(); await panel.keyboard.press('Space');
    await expect(panel.locator('.rule[open]')).toHaveCount(2);
    await panel.locator('#rule-SEC-005').click();
    await expect(panel.locator('.rule[open]')).toHaveCount(1);
    await panel.getByLabel('Severity filter', { exact: true }).selectOption('LOW');
    await expect(panel.locator('.rule:visible')).toHaveCount(2);
    await panel.getByRole('button', { name: 'Expand visible', exact: true }).click();
    await expect(panel.locator('.rule[open]:visible')).toHaveCount(2);
    await panel.getByRole('button', { name: 'Collapse visible', exact: true }).click();
    await expect(panel.locator('.rule[open]:visible')).toHaveCount(0);
    await panel.getByRole('button', { name: 'Português', exact: true }).click();
    await expect(panel.getByLabel('Filtro de severidade', { exact: true })).toHaveValue('LOW');
    await panel.getByLabel('Filtro de status', { exact: true }).selectOption('PASSED');
    await expect(panel.getByText('Nenhuma verificação corresponde aos filtros.', { exact: true })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Expandir visíveis', exact: true })).toBeDisabled();
    await panel.getByRole('tab', { name: 'Resumo', exact: true }).click();
    await panel.locator('.finding-link').filter({ hasText: 'SEC-014' }).click();
    await expect(panel.getByRole('tab', { name: 'Detalhes', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(panel.locator('.rule[open]')).toHaveCount(1);
    await expect(panel.locator('#rule-SEC-014')).toBeFocused();
    await expect(panel.getByLabel('Filtro de severidade', { exact: true })).toHaveValue('ALL');
    await expect(panel.getByLabel('Filtro de status', { exact: true })).toHaveValue('ALL');
    await panel.getByLabel('Filtro de status', { exact: true }).selectOption('FAILED');
    await panel.getByRole('button', { name: 'English', exact: true }).click();
    await expect(panel.getByLabel('Status filter', { exact: true })).toHaveValue('FAILED');
    await expect(panel.locator('[data-rule-id="SEC-014"]')).toHaveAttribute('open', '');
    await panel.getByRole('tab', { name: 'Overview', exact: true }).click();
    await panel.getByRole('tab', { name: 'Details', exact: true }).click();
    await expect(panel.locator('[data-rule-id="SEC-014"]')).toHaveAttribute('open', '');
    expect(await app.takeRetrievalCalls()).toBe(0);
    expect(await worker.evaluate(() => (globalThis as any).uxCollectorCalls())).toBe(calls);
    expect(await panel.evaluate(() => JSON.stringify({ fetches: (globalThis as any).uxFetches, messages: (globalThis as any).uxMessages }))).toBe(baseline);
    await testInfo.attach('execution-counts', { body: JSON.stringify({ beforeConsent: { collectors: 0, retrievals: 0 }, initialCollectors: calls, initialRetrievals, additionalCollectors: 0, additionalRetrievals: 0, additionalFetches: 0 }), contentType: 'application/json' });
  } finally { await app.close(); }
});

test('resets only on a new valid scan and discards results after same-URL document replacement', async () => {
  const app = await setup();
  const { panel, fixture } = app;
  try {
    await app.request(); await app.complete();
    await panel.locator('.finding-link').first().click();
    await panel.getByLabel('Severity filter', { exact: true }).selectOption('MEDIUM');
    const previousScan = await panel.evaluate(() => (globalThis as any).uxMessages.filter((message: any) => message.phase === 'COMPLETE').at(-1).result.context.scanId);
    await app.request();
    await expect(panel.locator('.result-tabs')).toHaveCount(0);
    await app.complete();
    const nextScan = await panel.evaluate(() => (globalThis as any).uxMessages.filter((message: any) => message.phase === 'COMPLETE').at(-1).result.context.scanId);
    expect(nextScan).not.toBe(previousScan);
    await panel.getByRole('tab', { name: 'Details', exact: true }).click();
    await expect(panel.getByLabel('Severity filter', { exact: true })).toHaveValue('ALL');
    await expect(panel.getByLabel('Status filter', { exact: true })).toHaveValue('ALL');
    await expect(panel.locator('.rule[open]')).toHaveCount(0);
    await fixture.reload();
    await expect(panel.locator('.badge.interrupted')).toBeVisible();
    await expect(panel.locator('.rule')).toHaveCount(0);
    await expect(panel.locator('.finding-link')).toHaveCount(0);
    await app.request();
    expect(await app.takeRetrievalCalls()).toBe(20);
    await expect(panel.locator('.rule')).toHaveCount(0);
  } finally { await app.close(); }
});

async function contrastRatios(panel: Page) {
  return panel.evaluate(() => {
    const luminance = (rgb: number[]) => rgb.map(value => { const s = value / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i]!, 0);
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d')!;
    const rgba = (value: string) => { context.clearRect(0, 0, 1, 1); context.fillStyle = value; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data]; };
    const ratios: { selector: string; ratio: number }[] = [];
    for (const selector of ['.overview dt', '.finding-link-title', '.finding-link-risk', '.severity-legend dt', '.rule-title', '.badge.failed', '.severity-label.severity-medium', '.severity-label.severity-low', '.bulk-controls button', '.result-tabs [aria-selected="true"]']) {
      const element = document.querySelector<HTMLElement>(selector)!;
      if (!element) continue;
      const ancestors: HTMLElement[] = [];
      for (let parent: HTMLElement | null = element; parent; parent = parent.parentElement) ancestors.unshift(parent);
      let background = [11, 18, 32];
      for (const parent of ancestors) {
        const color = rgba(getComputedStyle(parent).backgroundColor), alpha = color[3]! / 255;
        background = background.map((value, index) => color[index]! * alpha + value * (1 - alpha));
      }
      const foreground = rgba(getComputedStyle(element).color).slice(0, 3);
      const a = luminance(foreground), b = luminance(background);
      ratios.push({ selector, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
    }
    return ratios;
  });
}

test('supports keyboard access, sticky tabs, contrast and narrow bilingual layouts with real captures', async ({}, testInfo) => {
  const app = await setup();
  const { panel } = app;
  try {
    await app.request(); await app.complete();
    const measurements: unknown[] = [];
    for (const locale of ['en', 'pt'] as const) {
      await panel.getByRole('button', { name: locale === 'en' ? 'English' : 'Português', exact: true }).click();
      for (const width of [320, 420]) {
        await panel.setViewportSize({ width, height: 1000 });
        await panel.getByRole('tab', { name: locale === 'en' ? 'Overview' : 'Resumo', exact: true }).click();
        await panel.evaluate(() => window.scrollTo(0, 0));
        await panel.screenshot({ path: testInfo.outputPath(`overview-${locale}-${width}.png`), fullPage: true });
        const tab = panel.getByRole('tab', { name: locale === 'en' ? 'Overview' : 'Resumo', exact: true });
        await tab.focus(); await panel.keyboard.press('ArrowRight');
        const detailsTab = panel.getByRole('tab', { name: locale === 'en' ? 'Details' : 'Detalhes', exact: true });
        await expect(detailsTab).toBeFocused(); await expect(detailsTab).toHaveAttribute('aria-selected', 'true');
        await panel.getByRole('button', { name: locale === 'en' ? 'Collapse visible' : 'Recolher visíveis', exact: true }).click();
        await panel.evaluate(() => window.scrollTo(0, 0));
        await panel.screenshot({ path: testInfo.outputPath(`details-collapsed-${locale}-${width}.png`), fullPage: true });
        await panel.locator('#rule-SEC-014').focus(); await panel.keyboard.press('Enter');
        await expect(panel.locator('#rule-SEC-014')).toHaveAttribute('aria-expanded', 'true');
        await panel.locator('#rule-SEC-014').evaluate(element => element.scrollIntoView({ block: 'start' }));
        await panel.screenshot({ path: testInfo.outputPath(`details-expanded-${locale}-${width}.png`) });
        const original = panel.locator('[data-rule-id="SEC-014"] .knowledge-excerpt').first();
        if (locale === 'pt') {
          await original.getByRole('button', { name: 'Mostrar texto original em inglês' }).click();
          await expect(original.locator('pre')).toHaveAttribute('lang', 'en');
          await original.getByRole('button', { name: 'Mostrar tradução em português' }).click();
        }
        const ratios = await contrastRatios(panel);
        expect(ratios.length).toBeGreaterThanOrEqual(8);
        for (const ratio of ratios) expect(ratio.ratio, ratio.selector).toBeGreaterThanOrEqual(4.5);
        await panel.getByRole('button', { name: locale === 'en' ? 'Expand visible' : 'Expandir visíveis', exact: true }).click();
        await panel.locator('#rule-SEC-015').focus();
        await panel.keyboard.press('Tab'); await panel.keyboard.press('Shift+Tab');
        await expect(panel.locator('#rule-SEC-015')).toBeFocused();
        const sticky = await panel.locator('.result-tabs').boundingBox();
        const focus = await panel.locator('#rule-SEC-015').boundingBox();
        expect(sticky!.y).toBeGreaterThanOrEqual(0);
        expect(focus!.y).toBeGreaterThanOrEqual(sticky!.y + sticky!.height);
        const outline = await panel.locator('#rule-SEC-015').evaluate(element => ({ style: getComputedStyle(element).outlineStyle, width: getComputedStyle(element).outlineWidth }));
        expect(outline.style).not.toBe('none'); expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);
        for (const zoom of [1, 2]) {
          await panel.evaluate(value => { document.documentElement.style.zoom = String(value); }, zoom);
          const measurement = await panel.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth, nestedScrollers: [...document.querySelectorAll<HTMLElement>('main *')].filter(element => ['auto', 'scroll'].includes(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight).length }));
          expect(measurement.content).toBeLessThanOrEqual(measurement.viewport);
          expect(measurement.nestedScrollers).toBe(0);
          measurements.push({ locale, width, zoom, ...measurement, ratios });
        }
        await panel.evaluate(() => { document.documentElement.style.zoom = '1'; });
        await panel.getByRole('button', { name: locale === 'en' ? 'Collapse visible' : 'Recolher visíveis', exact: true }).click();
        await detailsTab.focus(); await panel.keyboard.press('Home');
        await expect(panel.getByRole('tab', { name: locale === 'en' ? 'Overview' : 'Resumo', exact: true })).toBeFocused();
        await panel.keyboard.press('End'); await expect(detailsTab).toBeFocused();
      }
    }
    await testInfo.attach('layout-and-contrast', { body: JSON.stringify(measurements, null, 2), contentType: 'application/json' });
  } finally { await app.close(); }
});


test('preserves mounted retrieval while knowledge responses are pending', async ({}, testInfo) => {
  const app = await setup();
  const { panel, worker } = app;
  try {
    await panel.evaluate(() => {
      let release!: () => void;
      const gate = new Promise<void>(resolve => { release = resolve; });
      const original = globalThis.fetch.bind(globalThis);
      globalThis.fetch = async (...args) => { const response = await original(...args); await gate; return response; };
      Object.assign(globalThis, { uxReleaseKnowledge: release });
    });
    await app.request();
    await panel.locator('.authorize').click();
    await expect(panel.locator('.badge.complete')).toBeVisible();
    await expect.poll(app.getRetrievalCalls).toBe(10);
    expect(await app.takeRetrievalCalls()).toBe(10);
    const collectors = await worker.evaluate(() => (globalThis as any).uxCollectorCalls());
    await expect(panel.locator('.knowledge-excerpt')).toHaveCount(0);
    await panel.getByRole('tab', { name: 'Details', exact: true }).click();
    await panel.getByLabel('Severity filter', { exact: true }).selectOption('LOW');
    await panel.getByRole('button', { name: 'Expand visible', exact: true }).click();
    await panel.getByRole('button', { name: 'Português', exact: true }).click();
    await panel.getByRole('tab', { name: 'Resumo', exact: true }).click();
    await panel.locator('.finding-link').filter({ hasText: 'SEC-005' }).click();
    expect(await app.takeRetrievalCalls()).toBe(0);
    await panel.evaluate(() => (globalThis as any).uxReleaseKnowledge());
    await expect(panel.locator('.knowledge-excerpt')).toHaveCount(30);
    await expect(panel.locator('[data-rule-id="SEC-005"]')).toHaveAttribute('open', '');
    expect(await app.takeRetrievalCalls()).toBe(0);
    expect(await worker.evaluate(() => (globalThis as any).uxCollectorCalls())).toBe(collectors);
    await testInfo.attach('pending-retrieval-counts', { body: JSON.stringify({ initialRetrievals: 10, additionalDuringInteractions: 0, additionalAfterResolution: 0, collectors }), contentType: 'application/json' });
  } finally { await app.close(); }
});
