import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectResources } from '../../src/collectors/resources';
import { evaluateIntegrity, evaluateInvalidIntegrity } from '../../src/security/resources';
const digest = (size: number) => Buffer.alloc(size, 255).toString('base64');
function script(integrity?: string, src = 'https://cdn.test/script.js') {
  return { tagName: 'SCRIPT', getAttribute: (name: string) => name === 'src' ? src : name === 'integrity' ? integrity ?? null : null };
}
function page(items: ReturnType<typeof script>[]) {
  vi.stubGlobal('location', { origin: 'https://page.test' });
  vi.stubGlobal('document', { baseURI: 'https://page.test/', querySelector: () => null, querySelectorAll: () => items });
}
const collect = (value: string) => { page([script(value)]); return inspectResources(); };
afterEach(() => vi.unstubAllGlobals());
describe('structural integrity declarations without resource verification', () => {
  it.each([[256, 32], [384, 48], [512, 64]])('accepts SHA-%i bytes, optional padding, URL alphabet and options', (algorithm, size) => {
    const d = digest(size);
    for (const value of [d, d.replace(/=+$/, ''), d.replace(/\+/g, '-').replace(/\//g, '_'), d.replace(/=+$/, '') + '?future=value??other']) {
      const facts = collect(`sha${algorithm}-${value}`);
      expect(facts.integrityValidation).toEqual({ applicableObserved: true, invalidObserved: false, status: 'COMPLETE' });
      expect(evaluateInvalidIntegrity(facts.integrityValidation)).toBe('PASSED');
      expect(evaluateIntegrity(facts)).toBe('PASSED');
    }
  });
  it.each(['sha1-AAAA', 'md5-AAAA', 'sha999-AAAA', 'SHA256-' + digest(32), 'sha256-', 'sha256-!!!!', 'sha256-A', 'sha256-' + digest(31), 'sha256-' + digest(33), 'sha384-' + digest(47), 'sha384-' + digest(49), 'sha512-' + digest(63), 'sha512-' + digest(65), 'sha256-' + digest(32) + '=', 'sha256-=AAAA', 'sha256-AA=AA', 'sha256-AAAA,sha384-AAAA'])('rejects no-usable-candidate declaration %s', value => {
    const facts = collect(value);
    expect(evaluateInvalidIntegrity(facts.integrityValidation)).toBe('FAILED');
    expect(evaluateIntegrity(facts)).toBe('PASSED');
  });
  it('accepts multiple hashes, invalid or unsupported companions and stronger malformed metadata', () => {
    const valid = 'sha256-' + digest(32);
    for (const value of [`${valid} sha512-${digest(64)}`, `${valid} INVALID`, `INVALID ${valid}`, `${valid} sha999-AAAA`, `sha512-AA ${valid}`, `\t\r\n${valid}\f sha384-${digest(48)} `, `${valid} ${valid}`]) {
      expect(evaluateInvalidIntegrity(collect(value).integrityValidation)).toBe('PASSED');
    }
  });
  it('accepts documented Chrome aliases and noncanonical discarded bits without hashing', () => {
    expect(evaluateInvalidIntegrity(collect('sha-256-' + digest(32)).integrityValidation)).toBe('PASSED');
    expect(evaluateInvalidIntegrity(collect('sha-384-' + digest(48)).integrityValidation)).toBe('PASSED');
    expect(evaluateInvalidIntegrity(collect('sha-512-' + digest(64)).integrityValidation)).toBe('PASSED');
    // The low two discarded bits need not be zero under forgiving Base64 decoding.
    expect(evaluateInvalidIntegrity(collect('sha256-' + 'A'.repeat(42) + 'B=').integrityValidation)).toBe('PASSED');
  });
  it.each([undefined, '', ' \t\r\n', '\u00a0'])('leaves missing/empty SRI exclusively to SEC-010: %s', value => {
    page([script(value)]); const facts = inspectResources();
    expect(evaluateInvalidIntegrity(facts.integrityValidation)).toBe('NOT_APPLICABLE');
    expect(evaluateIntegrity(facts)).toBe('FAILED');
  });
  it('keeps observations independent between scripts and excludes same-origin and non-HTTP resources', () => {
    page([script('sha256-' + digest(32)), script('INVALID'), script()]);
    const facts = inspectResources();
    expect(evaluateInvalidIntegrity(facts.integrityValidation)).toBe('FAILED');
    expect(evaluateIntegrity(facts)).toBe('FAILED');
    page([script('INVALID', '/same.js'), script('INVALID', 'data:text/javascript,void 0')]);
    expect(evaluateInvalidIntegrity(inspectResources().integrityValidation)).toBe('NOT_APPLICABLE');
  });
  it.each(['ed25519-AAAA', 'sha256-AAAA\vsha256-AAAA', 'sha256-AAAA?\u00e9'])('keeps out-of-profile or ambiguous cases unevaluated: %s', value => {
    expect(evaluateInvalidIntegrity(collect(value).integrityValidation)).toBe('NOT_EVALUATED');
    expect(evaluateInvalidIntegrity(collect(value + ' sha384-' + digest(48)).integrityValidation)).toBe('PASSED');
  });
  it('bounds text and tokens and never calls truncation a negative result', () => {
    expect(evaluateInvalidIntegrity(collect('x'.repeat(16384)).integrityValidation)).toBe('FAILED');
    expect(evaluateInvalidIntegrity(collect('x'.repeat(16385)).integrityValidation)).toBe('NOT_EVALUATED');
    expect(evaluateInvalidIntegrity(collect(Array(256).fill('bad').join(' ')).integrityValidation)).toBe('FAILED');
    expect(evaluateInvalidIntegrity(collect(Array(257).fill('bad').join(' ')).integrityValidation)).toBe('NOT_EVALUATED');
    expect(evaluateInvalidIntegrity(collect('sha256-' + digest(32) + ' ' + Array(256).fill('bad').join(' ')).integrityValidation)).toBe('PASSED');
  });
  it('retains positive evidence under resource truncation or later exceptions', () => {
    page(Array.from({ length: 501 }, () => script('INVALID')));
    const facts = inspectResources();
    expect(facts.integrityValidation.status).toBe('PARTIAL');
    expect(evaluateInvalidIntegrity(facts.integrityValidation)).toBe('FAILED');
    page([script('INVALID'), { tagName: 'SCRIPT', getAttribute() { throw new Error('SECRET_EXCEPTION'); } }]);
    const partial = inspectResources();
    expect(partial.integrityValidation).toEqual({ applicableObserved: true, invalidObserved: true, status: 'PARTIAL' });
    expect(evaluateInvalidIntegrity(partial.integrityValidation)).toBe('FAILED');
    expect(JSON.stringify(partial)).not.toContain('SECRET');
  });
  it('distinguishes unavailable, partial and absent applicable evidence', () => {
    page([]); expect(evaluateInvalidIntegrity(inspectResources().integrityValidation)).toBe('NOT_APPLICABLE');
    vi.stubGlobal('document', { querySelectorAll() { throw new Error('SECRET'); } });
    expect(inspectResources().integrityValidation).toEqual({ applicableObserved: false, invalidObserved: false, status: 'UNAVAILABLE' });
    expect(evaluateInvalidIntegrity(inspectResources().integrityValidation)).toBe('NOT_EVALUATED');
    expect(evaluateInvalidIntegrity(undefined)).toBe('NOT_EVALUATED');
    page([script('valid', 'http://[')]);
    expect(evaluateInvalidIntegrity(inspectResources().integrityValidation)).toBe('NOT_EVALUATED');
  });
  it('reads integrity once and exports neither digest nor source nor options', () => {
    const getAttribute = vi.fn(script('sha256-' + digest(32) + '?OPTION_CANARY', 'https://cdn.test/PATH_CANARY?TOKEN_CANARY').getAttribute);
    page([{ tagName: 'SCRIPT', getAttribute }]);
    const facts = inspectResources();
    expect(getAttribute.mock.calls.filter(([name]) => name === 'integrity')).toHaveLength(1);
    expect(JSON.stringify(facts)).not.toMatch(/CANARY|sha256|____|\/\//);
    expect(facts.integrityValidation.invalidObserved).toBe(false);
  });
});
