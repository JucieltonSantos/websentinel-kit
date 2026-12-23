import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectResources } from '../../src/collectors/resources';
import { sanitizeEvidence } from '../../src/collectors/sanitize';

function element(tagName: string, attributes: Record<string, string> = {}) {
  return { tagName: tagName.toUpperCase(), getAttribute: (name: string) => attributes[name] ?? null };
}
function page(elements: ReturnType<typeof element>[], css = false) {
  vi.stubGlobal('location', { origin: 'https://page.test' });
  vi.stubGlobal('document', { baseURI: 'https://page.test/path/', querySelectorAll: () => elements, querySelector: () => css ? {} : null });
}
afterEach(() => vi.unstubAllGlobals());

describe('document resource facts', () => {
  it('projects an HTTP reference without credentials, path, query, or script contents', () => {
    page([element('script', { src: 'http://user:SECRET@controlled.test/a/SECRET.js?token=SECRET#SECRET' })]);
    expect(inspectResources()).toEqual({ resources: [{ scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' }], resourceCoverage: 'COMPLETE', scriptCoverage: 'COMPLETE', integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'COMPLETE' } });
    expect(JSON.stringify(inspectResources())).not.toContain('SECRET');
  });
  it('resolves relative URLs against the document base and compares origins, including ports', () => {
    page([element('script', { src: '../same.js', integrity: ' sha256-declared ' }), element('script', { src: 'https://page.test:4443/other.js' })]);
    expect(inspectResources().resources).toEqual([
      { scheme: 'https', external: false, hasIntegrity: true, state: 'REFERENCED' },
      { scheme: 'https', external: true, hasIntegrity: false, state: 'REFERENCED' },
    ]);
  });
  it('ignores navigation links, inline scripts and iframe documents', () => {
    page([element('a', { href: 'http://other.test' }), element('link', { rel: 'canonical', href: 'http://other.test' }), element('iframe', { src: 'http://other.test' }), element('script')]);
    expect(inspectResources().resources).toEqual([]);
    expect(inspectResources().scriptCoverage).toBe('COMPLETE');
  });
  it('collects directly declared media and link resources without claiming they loaded', () => {
    page([element('img', { src: 'http://controlled.test/image.svg' }), element('link', { rel: 'PRELOAD', href: 'https://controlled.test/font.woff2' }), element('video', { poster: 'http://controlled.test/poster.svg' })]);
    expect(inspectResources().resources).toHaveLength(3);
    expect(inspectResources().resources.every(item => item.state === 'REFERENCED' && item.hasIntegrity === undefined)).toBe(true);
  });
  it('does not report complete resource coverage for CSS dependencies or unparsed srcset', () => {
    page([element('img', { srcset: 'http://controlled.test/a.svg 1x' })], true);
    expect(inspectResources().resourceCoverage).toBe('PARTIAL');
    expect(inspectResources().scriptCoverage).toBe('COMPLETE');
    page([element('link', { rel: 'stylesheet', href: 'https://controlled.test/style.css' })]);
    expect(inspectResources().resourceCoverage).toBe('PARTIAL');
  });
  it('treats malformed URLs as insufficient coverage rather than a clean snapshot', () => {
    page([element('script', { src: 'http://[' })]);
    expect(inspectResources().resourceCoverage).toBe('PARTIAL');
    expect(inspectResources().scriptCoverage).toBe('PARTIAL');
  });
  it('reports truncation with bounded facts and retains a known risk', () => {
    page(Array.from({ length: 501 }, () => element('script', { src: 'http://controlled.test/s.js' })));
    expect(inspectResources().resources).toHaveLength(500);
    expect(inspectResources().resourceCoverage).toBe('PARTIAL');
    expect(inspectResources().scriptCoverage).toBe('PARTIAL');
  });
  it('reports inaccessible DOM without leaking its error', () => {
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('SECRET'); } });
    expect(inspectResources()).toEqual({ resources: [], resourceCoverage: 'UNAVAILABLE', scriptCoverage: 'UNAVAILABLE', integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'UNAVAILABLE' } });
  });
  it('projects resource evidence through the existing strict evidence contract', () => {
    const output = sanitizeEvidence({ evidenceId: '11111111-1111-4111-8111-111111111111', scanId: '22222222-2222-4222-8222-222222222222', documentId: '33333333-3333-4333-8333-333333333333', observedAt: '2026-12-06T12:00:00.000Z', kind: 'resource', source: 'resource', facts: { scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED', url: 'http://controlled.test/?SECRET' } });
    expect(output?.kind).toBe('resource');
    expect(JSON.stringify(output)).not.toContain('SECRET');
  });
});
