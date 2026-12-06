import { test, expect, chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { inspectStorage, type StorageFacts } from '../../src/collectors/storage';
import { inspectResources } from '../../src/collectors/resources';
import { evaluateStorage } from '../../src/security/storage';
import { evaluateMixedContent, evaluateIntegrity } from '../../src/security/resources';

// Functional DOM/storage and rule coverage only: this does not validate extension identity.
test('collects and evaluates the four rules in installed Chrome using controlled fixture resources', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome is unavailable; no browser is downloaded.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 10000 });
  try {
    const context = await browser.newContext();
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      const name = basename(url.pathname) || 'index.html';
      if (url.hostname !== '127.0.0.1' || !['index.html', 'clean.html', 'integrity.html', 'controlled.js', 'pixel.svg'].includes(name)) { await route.abort(); return; }
      await route.fulfill({ body: readFileSync(resolve('demo', name)), contentType: name.endsWith('.js') ? 'text/javascript' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html', headers: { 'access-control-allow-origin': '*' } });
    });
    const page = await context.newPage();
    await page.goto('https://127.0.0.1:4443/index.html');
    const local = await page.evaluate<StorageFacts, 'localStorage'>(inspectStorage, 'localStorage');
    const session = await page.evaluate<StorageFacts, 'sessionStorage'>(inspectStorage, 'sessionStorage');
    expect(local).toEqual({ status: 'COMPLETE', jwtLike: true });
    expect(session).toEqual({ status: 'COMPLETE', jwtLike: true });
    expect(await page.evaluate(evaluateStorage, local)).toBe('FAILED');
    expect(await page.evaluate(evaluateStorage, session)).toBe('FAILED');
    const facts = await page.evaluate(inspectResources);
    expect(facts.resources).toContainEqual({ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' });
    expect(JSON.stringify(facts)).not.toContain('127.0.0.1');
    expect(await page.evaluate(`(${evaluateMixedContent.toString()})('https', ${JSON.stringify(facts)})`)).toBe('FAILED');
    expect(await page.evaluate(evaluateIntegrity, facts)).toBe('FAILED');
    await page.goto('https://127.0.0.1:4443/clean.html');
    expect(await page.evaluate<StorageFacts, 'localStorage'>(inspectStorage, 'localStorage')).toEqual({ status: 'COMPLETE', jwtLike: false });
    expect(await page.evaluate<StorageFacts, 'sessionStorage'>(inspectStorage, 'sessionStorage')).toEqual({ status: 'COMPLETE', jwtLike: false });
    const clean = await page.evaluate(inspectResources);
    expect(clean).toEqual({ resources: [], resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE' });
    expect(await page.evaluate(`(${evaluateMixedContent.toString()})('https', ${JSON.stringify(clean)})`)).toBe('PASSED');
    expect(await page.evaluate(evaluateIntegrity, clean)).toBe('NOT_APPLICABLE');
    await page.goto('http://127.0.0.1:4179/integrity.html');
    const integrity = await page.evaluate(inspectResources);
    expect(await page.evaluate(evaluateIntegrity, integrity)).toBe('PASSED');
    expect(integrity.resources).toContainEqual({ scheme: 'http', external: true, hasIntegrity: true, state: 'REFERENCED' });
    await context.close();
  } finally { await browser.close(); }
});
