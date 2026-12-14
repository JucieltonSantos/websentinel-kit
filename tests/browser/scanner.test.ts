import { test, expect, chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { inspectStorage, type StorageFacts } from '../../src/collectors/storage';
import { inspectMetaCsp } from '../../src/collectors/meta-csp';
import { evaluateUnsafeInline } from '../../src/security/csp';
import { inspectResources } from '../../src/collectors/resources';
import { evaluateCredentials, evaluateStorage } from '../../src/security/storage';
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
    expect(local).toMatchObject({ status: 'COMPLETE', jwtLike: true });
    expect(session).toMatchObject({ status: 'COMPLETE', jwtLike: true });
    expect(await page.evaluate(evaluateStorage, local)).toBe('FAILED');
    expect(await page.evaluate(evaluateStorage, session)).toBe('FAILED');
    const facts = await page.evaluate(inspectResources);
    expect(facts.resources).toContainEqual({ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' });
    expect(JSON.stringify(facts)).not.toContain('127.0.0.1');
    expect(await page.evaluate(`(${evaluateMixedContent.toString()})('https', ${JSON.stringify(facts)})`)).toBe('FAILED');
    expect(await page.evaluate(evaluateIntegrity, facts)).toBe('FAILED');
    await page.goto('https://127.0.0.1:4443/clean.html');
    expect(await page.evaluate<StorageFacts, 'localStorage'>(inspectStorage, 'localStorage')).toMatchObject({ status: 'COMPLETE', jwtLike: false });
    expect(await page.evaluate<StorageFacts, 'sessionStorage'>(inspectStorage, 'sessionStorage')).toMatchObject({ status: 'COMPLETE', jwtLike: false });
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


test('checks client-side CSP contexts and credential heuristics in native Chrome collectors', async () => {
  test.skip(!existsSync('/usr/bin/google-chrome'), 'Installed Chrome unavailable; no browser is downloaded.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 10000 });
  try {
    const context = await browser.newContext();
    let policy = "script-src 'unsafe-inline'; script-src-attr 'none'";
    await context.route('https://127.0.0.1:4443/client-side', route => route.fulfill({ contentType: 'text/html', body: `<html><head><meta http-equiv="Content-Security-Policy" content="${policy}"></head><body>Controlled fixture</body></html>` }));
    const page = await context.newPage();
    for (const [content, expected] of [
      ["script-src 'unsafe-inline'; script-src-attr 'none'", ['ALLOWS_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']],
      ["script-src 'unsafe-inline' 'nonce-Tk9OQ0VfQ0FOQVJZ'", ['NO_EFFECTIVE_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']],
      ["script-src 'unsafe-inline' 'strict-dynamic'", ['NO_EFFECTIVE_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']],
      ["script-src 'none'; script-src 'unsafe-inline'", ['NO_EFFECTIVE_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']],
      ["script-src 'none', script-src 'unsafe-inline'", ['ALLOWS_UNSAFE_INLINE', 'ALLOWS_UNSAFE_INLINE']],
    ] as const) {
      policy = content; await page.goto('https://127.0.0.1:4443/client-side');
      const facts = await page.evaluate(inspectMetaCsp);
      expect(facts.inline.contexts.map(item => item.effect)).toEqual(expected);
      expect(evaluateUnsafeInline(facts.inline.contexts, facts.inline.status)).toBe(expected.some(effect => effect === 'ALLOWS_UNSAFE_INLINE') ? 'FAILED' : 'PASSED');
      expect(JSON.stringify(facts)).not.toMatch(/Tk9OQ0V|script-src|nonce-/);
    }
    await page.evaluate(() => {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem('password', '11111111');
      localStorage.setItem('api_key', 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJDQU5BUlkifQ.');
      sessionStorage.setItem('api_secret', 'aaaaaaaaaaaaaaaaaaa1');
      sessionStorage.setItem('client_secret', 'ClientCanary_1234567890');
    });
    const local = await page.evaluate<StorageFacts, 'localStorage'>(inspectStorage, 'localStorage');
    const session = await page.evaluate<StorageFacts, 'sessionStorage'>(inspectStorage, 'sessionStorage');
    expect(local).toMatchObject({ jwtLike: true, credentialClasses: ['PASSWORD_CANDIDATE'], credentialStatus: 'COMPLETE' });
    expect(session.credentialClasses).toEqual(['API_SECRET_CANDIDATE', 'CLIENT_SECRET_CANDIDATE']);
    expect(evaluateCredentials([local, session], 'COMPLETE')).toBe('FAILED');
    expect(JSON.stringify([local, session])).not.toMatch(/11111111|aaaaaaaaa|ClientCanary|password|api_key|client_secret|eyJ/);
    await context.close();
  } finally { await browser.close(); }
});
