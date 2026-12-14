import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectMetaCsp } from '../../src/collectors/meta-csp';

function meta(httpEquiv: string, content: string | null) {
  return { getAttribute: (name: string) => name === 'http-equiv' ? httpEquiv : name === 'content' ? content : null };
}
function page(elements: ReturnType<typeof meta>[]) {
  vi.stubGlobal('document', { querySelectorAll: (selector: string) => selector === 'meta[http-equiv]' ? elements : [] });
}
afterEach(() => vi.unstubAllGlobals());

describe('CSP meta policy summaries', () => {
  it('detects an exact unsafe-eval source expression case-insensitively', () => {
    page([meta('Content-Security-Policy', "default-src 'self'; script-src 'self' 'UNSAFE-EVAL'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['ALLOWS_UNSAFE_EVAL'], status: 'COMPLETE' });
  });

  it('uses default-src only when script-src is absent', () => {
    page([meta('Content-Security-Policy', "default-src 'unsafe-eval'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['ALLOWS_UNSAFE_EVAL'], status: 'COMPLETE' });
    page([meta('Content-Security-Policy', "script-src 'self'; default-src 'unsafe-eval'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['BLOCKS_UNSAFE_EVAL'], status: 'COMPLETE' });
  });

  it('uses only the first duplicate directive occurrence', () => {
    page([meta('Content-Security-Policy', "script-src 'self'; script-src 'unsafe-eval'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['BLOCKS_UNSAFE_EVAL'], status: 'COMPLETE' });
    page([meta('Content-Security-Policy', "script-src 'unsafe-eval'; script-src 'self'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['ALLOWS_UNSAFE_EVAL'], status: 'COMPLETE' });
  });

  it('summarizes multiple policies independently without combining them', () => {
    page([
      meta('Content-Security-Policy', "script-src 'self'"),
      meta('content-security-policy', "default-src 'unsafe-eval'"),
      meta('refresh', "script-src 'unsafe-eval'"),
    ]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['BLOCKS_UNSAFE_EVAL', 'ALLOWS_UNSAFE_EVAL'], status: 'COMPLETE' });
  });

  it('does not treat script-src-elem or script-src-attr as the eval source list', () => {
    page([meta('Content-Security-Policy', "script-src-elem 'unsafe-eval'; script-src-attr 'unsafe-eval'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['UNKNOWN'], status: 'COMPLETE' });
  });

  it('returns no policy summaries when no CSP meta declaration exists', () => {
    page([meta('refresh', "script-src 'unsafe-eval'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: [], status: 'COMPLETE' });
  });

  it('marks a CSP meta without an applicable source list unknown', () => {
    page([meta('Content-Security-Policy', "img-src 'self'")]);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['UNKNOWN'], status: 'COMPLETE' });
  });

  it('omits policy text and marks missing content as partial', () => {
    const secret = "script-src 'nonce-SYNTHETIC_SECRET' 'unsafe-eval'";
    page([meta('Content-Security-Policy', secret), meta('Content-Security-Policy', null)]);
    const result = inspectMetaCsp();
    expect(result).toMatchObject({ policies: ['ALLOWS_UNSAFE_EVAL', 'UNKNOWN'], status: 'PARTIAL' });
    expect(JSON.stringify(result)).not.toContain('SYNTHETIC_SECRET');
    expect(JSON.stringify(result)).not.toContain("script-src");
  });

  it('reports inaccessible policy inspection without exposing the exception', () => {
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('SYNTHETIC_SECRET'); } });
    const result = inspectMetaCsp();
    expect(result).toMatchObject({ policies: [], status: 'UNAVAILABLE' });
    expect(JSON.stringify(result)).not.toContain('SYNTHETIC_SECRET');
  });
});
