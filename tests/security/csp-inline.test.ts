import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInNewContext } from 'node:vm';
import { inspectMetaCsp } from '../../src/collectors/meta-csp';
import { evaluateUnsafeInline } from '../../src/security/csp';

function page(contents: Array<string | null>, inHead = true) {
  const elements = contents.map(content => ({ getAttribute: (name: string) => name === 'http-equiv' ? 'Content-Security-Policy' : content }));
  vi.stubGlobal('document', { head: { contains: () => inHead }, querySelectorAll: () => elements });
}
function collect(content: string) { page([content]); return inspectMetaCsp().inline; }
function states(content: string) { return collect(content).contexts.map(item => item.effect); }
afterEach(() => vi.unstubAllGlobals());
describe('SEC-013 contextual CSP meta summaries', () => {
  it('evaluates script elements and event attributes independently', () => {
    expect(states("script-src 'unsafe-inline'; script-src-elem 'self'")).toEqual(['NO_EFFECTIVE_UNSAFE_INLINE', 'ALLOWS_UNSAFE_INLINE']);
    expect(states("script-src 'unsafe-inline'; script-src-attr 'none'")).toEqual(['ALLOWS_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']);
    expect(states("default-src 'unsafe-inline'; script-src-elem; script-src-attr 'self'")).toEqual(['NO_EFFECTIVE_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE']);
  });
  it.each(["default-src 'unsafe-inline'", "SCRIPT-SRC\t'UNSAFE-INLINE'", "script-src 'unsafe-inline'; script-src 'none'"])( 'recognizes applicable exact tokens: %s', content => {
    expect(states(content)).toEqual(['ALLOWS_UNSAFE_INLINE', 'ALLOWS_UNSAFE_INLINE']);
  });
  it.each(["script-src 'none'; script-src 'unsafe-inline'", 'script-src unsafe-inline', "script-src 'x-unsafe-inline'", "script-src 'none'; style-src 'unsafe-inline'"])( 'does not invent an effective declaration: %s', content => {
    const result = collect(content);
    expect(evaluateUnsafeInline(result.contexts, result.status)).toBe('PASSED');
  });
  it.each(["'nonce-YWJj'", "'sha256-YWJj='", "'sha384-YWJj'", "'sha512-YWJj'", "'strict-dynamic'", "'STRICT-DYNAMIC' 'unsafe-hashes'"])( 'neutralizes only the selected list with %s', source => {
    const result = collect(`script-src 'unsafe-inline' ${source}; script-src-attr 'unsafe-inline'`);
    expect(result.contexts[0]).toMatchObject({ declarationObserved: true, effect: 'NO_EFFECTIVE_UNSAFE_INLINE' });
    expect(result.contexts[1]?.effect).toBe('ALLOWS_UNSAFE_INLINE');
  });
  it.each(["'nonce-'", "'nonce-bad!value'", "'sha999-YWJj'", "'sha256-'", "'strict-dynamic-x'", "'unsafe-hashes'"])( 'does not neutralize by a malformed source or unrelated keyword: %s', source => {
    expect(states(`script-src 'unsafe-inline' ${source}`)[0]).toBe('ALLOWS_UNSAFE_INLINE');
  });
  it('records shadowed declarations and only contextual neutralization', () => {
    const result = collect("default-src 'unsafe-inline'; script-src 'self' 'nonce-YWJj'");
    expect(result.contexts[0]).toMatchObject({ declarationObserved: true, effect: 'NO_EFFECTIVE_UNSAFE_INLINE', modifiers: ['SHADOWED'] });
    expect(states("script-src 'unsafe-inline'; default-src 'nonce-YWJj'")).toEqual(['ALLOWS_UNSAFE_INLINE', 'ALLOWS_UNSAFE_INLINE']);
  });
  it('keeps a permissive declaration across multiple meta policies and comma lists', () => {
    page(["script-src 'none'", "script-src 'unsafe-inline'"]);
    expect(evaluateUnsafeInline(inspectMetaCsp().inline.contexts, 'COMPLETE')).toBe('FAILED');
    expect(states("script-src 'none', script-src 'unsafe-inline'")).toEqual(['ALLOWS_UNSAFE_INLINE', 'ALLOWS_UNSAFE_INLINE']);
  });
  it('does not infer absent CSP, applicability from styles, or a missing event source list', () => {
    page([]); const absent = inspectMetaCsp().inline;
    expect(evaluateUnsafeInline(absent.contexts, absent.status)).toBe('NOT_EVALUATED');
    for (const content of ["style-src 'unsafe-inline'", "script-src-elem 'none'"]) {
      const result = collect(content);
      expect(evaluateUnsafeInline(result.contexts, result.status)).toBe('NOT_EVALUATED');
    }
  });
  it('treats outside-head and malformed/oversized policies as unknown without changing unsafe-eval', () => {
    page(["script-src 'unsafe-inline' 'unsafe-eval'"], false);
    expect(inspectMetaCsp()).toMatchObject({ policies: ['ALLOWS_UNSAFE_EVAL'], status: 'COMPLETE', inline: { status: 'PARTIAL' } });
    for (const content of [null, "script-src 'unsafe-inline' é", ' '.repeat(65537)]) {
      page([content]); const result = inspectMetaCsp().inline;
      expect(result.status).toBe('PARTIAL');
      expect(evaluateUnsafeInline(result.contexts, result.status)).toBe('NOT_EVALUATED');
    }
  });
  it('preserves positive observations under partial coverage and never passes missing contexts', () => {
    page(["script-src 'unsafe-inline'", null]); const result = inspectMetaCsp().inline;
    expect(result.status).toBe('PARTIAL');
    expect(evaluateUnsafeInline(result.contexts, result.status)).toBe('FAILED');
    expect(evaluateUnsafeInline(collect("script-src 'self'").contexts.slice(0, 1), 'COMPLETE')).toBe('NOT_EVALUATED');
    expect(evaluateUnsafeInline([], 'UNAVAILABLE')).toBe('NOT_EVALUATED');
  });
  it('retains the 500-element/policy limit, and serialized functions leak no nonce/hash/policy or exception', () => {
    for (const count of [500, 501]) {
      page(Array(count).fill("script-src 'self'"));
      expect(inspectMetaCsp().inline.status).toBe(count === 500 ? 'COMPLETE' : 'PARTIAL');
    }
    const prefix = "script-src 'self';";
    page([prefix + ' '.repeat(65536 - prefix.length)]);
    expect(inspectMetaCsp().inline.status).toBe('COMPLETE');
    page([Array(501).fill("script-src 'self'").join(',')]); expect(inspectMetaCsp().inline.status).toBe('PARTIAL');
    const content = "script-src 'unsafe-inline' 'nonce-Tk9OQ0VfQ0FOQVJZ' 'sha256-SEFTSF9DQU5BUlk='";
    const element = { getAttribute: (name: string) => name === 'http-equiv' ? 'Content-Security-Policy' : content };
    const result = runInNewContext(`(${inspectMetaCsp.toString()})()`, { document: { head: { contains: () => true }, querySelectorAll: () => [element] } });
    expect(result.inline.contexts[0].effect).toBe('NO_EFFECTIVE_UNSAFE_INLINE');
    expect(JSON.stringify(result)).not.toMatch(/Tk9OQ0V|SEFTSF9|script-src|unsafe-inline|nonce-/);
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('ERROR_CANARY'); } });
    expect(inspectMetaCsp().inline).toEqual({ contexts: [], status: 'UNAVAILABLE' });
    expect(JSON.stringify(inspectMetaCsp())).not.toContain('ERROR_CANARY');
  });
});
