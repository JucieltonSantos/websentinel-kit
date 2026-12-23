import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectMetaCsp } from '../../src/collectors/meta-csp';
import { evaluateFrameAncestors } from '../../src/security/csp';
function meta(content: string | null, equiv = 'Content-Security-Policy') {
  return { getAttribute: (name: string) => name === 'http-equiv' ? equiv : content };
}
function page(items: ReturnType<typeof meta>[]) {
  vi.stubGlobal('document', { querySelectorAll: () => items, head: { contains: () => true } });
}
afterEach(() => vi.unstubAllGlobals());
describe('CSP frame-ancestors meta declarations', () => {
  it.each(["frame-ancestors 'none'", "frame-ancestors 'self'", 'frame-ancestors https://parent.test', 'frame-ancestors *', 'frame-ancestors', "\tFrAmE-AnCeStOrS\n 'none' ;", "default-src 'self';; frame-ancestors 'none'; frame-ancestors *", "frame-ancestors 'none'; frame-ancestors 'self'"] )('detects a directive: %s', content => {
    page([meta(content)]);
    const facts = inspectMetaCsp().frameAncestors;
    expect(facts).toEqual({ metaObserved: true, declarationObserved: true, status: 'COMPLETE' });
    expect(evaluateFrameAncestors(facts)).toBe('FAILED');
  });
  it.each(["default-src 'self'", 'frame-src *', "x-frame-ancestors 'none'", "frame-ancestors-extra 'none'", 'frame-ancestors=none', "script-src frame-ancestors", "default-src 'self', frame-ancestors 'none'", "frame-ancestors\u00a0'none'", "frame-ancestors https://é.test", '', null])('does not match unrelated or unparsed names: %s', content => {
    page([meta(content)]);
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('PASSED');
  });
  it('keeps exact http-equiv semantics separate from legacy parsing and Report-Only', () => {
    page([meta('frame-ancestors *', ' Content-Security-Policy '), meta('frame-ancestors *', 'Content-Security-Policy-Report-Only')]);
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('NOT_APPLICABLE');
    page([meta('frame-ancestors *', 'CONTENT-SECURITY-POLICY')]);
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('FAILED');
  });
  it('observes multiple metas including declarations outside head without claiming enforcement', () => {
    page([meta("script-src 'none'"), meta('frame-ancestors *')]);
    vi.stubGlobal('document', { querySelectorAll: () => [meta("script-src 'none'"), meta('frame-ancestors *')], head: { contains: () => false } });
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('FAILED');
    expect(inspectMetaCsp().policies).toEqual(['BLOCKS_UNSAFE_EVAL', 'UNKNOWN']);
  });
  it('ignores a non-ASCII segment and continues with the next independent directive', () => {
    page([meta("default-src é; FRAME-ANCESTORS 'none'")]);
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('FAILED');
  });
  it('does not treat missing or oversized observations as absence', () => {
    page([]); expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('NOT_APPLICABLE');
    page([meta('a'.repeat(65537))]); expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('NOT_EVALUATED');
    page(Array.from({ length: 501 }, () => meta('default-src *'))); expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('NOT_EVALUATED');
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('POLICY_CANARY'); } });
    const unavailable = inspectMetaCsp();
    expect(unavailable.frameAncestors).toEqual({ metaObserved: false, declarationObserved: false, status: 'UNAVAILABLE' });
    expect(evaluateFrameAncestors(unavailable.frameAncestors)).toBe('NOT_EVALUATED');
    expect(JSON.stringify(unavailable)).not.toContain('CANARY');
  });
  it('retains a positive before truncation or a later DOM error', () => {
    page([meta('frame-ancestors *'), ...Array.from({ length: 500 }, () => meta('default-src *'))]);
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('FAILED');
    page([meta('frame-ancestors *'), { getAttribute() { throw new Error('RAW_CANARY'); } }]);
    expect(inspectMetaCsp().frameAncestors).toEqual({ metaObserved: true, declarationObserved: true, status: 'PARTIAL' });
    expect(evaluateFrameAncestors(inspectMetaCsp().frameAncestors)).toBe('FAILED');
  });
  it('never exports policy, source URL, nonce or digest', () => {
    page([meta("frame-ancestors https://POLICY_CANARY.test; script-src 'nonce-NONCE_CANARY' 'sha256-DIGEST_CANARY'")]);
    expect(JSON.stringify(inspectMetaCsp())).not.toMatch(/CANARY|https:|frame-ancestors/);
  });
});
