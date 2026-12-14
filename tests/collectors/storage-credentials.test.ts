import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInNewContext } from 'node:vm';
import { inspectStorage } from '../../src/collectors/storage';
import { evaluateCredentials } from '../../src/security/storage';

const jwt = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJDQU5BUlkifQ.';
function storage(entries: Array<[string, string]>) { return { length: entries.length, key: (index: number) => entries[index]?.[0] ?? null, getItem: (key: string) => entries.find(entry => entry[0] === key)?.[1] ?? null }; }
function collect(key: string, value: string, area: 'localStorage' | 'sessionStorage' = 'localStorage') {
  vi.stubGlobal(area, storage([[key, value]])); return inspectStorage(area);
}
afterEach(() => vi.unstubAllGlobals());
describe('SEC-014 credential heuristics at the origin', () => {
  it.each(['localStorage', 'sessionStorage'] as const)('finds three categories in %s without values or names', area => {
    vi.stubGlobal(area, storage([['password', 'CredentialCanary_123'], ['api_secret', 'ApiCanary_1234567890123'], ['clientSecret', 'ClientCanary_1234567890']]));
    const facts = inspectStorage(area);
    expect(facts).toEqual({ status: 'COMPLETE', jwtLike: false, credentialStatus: 'COMPLETE', credentialClasses: ['PASSWORD_CANDIDATE', 'API_SECRET_CANDIDATE', 'CLIENT_SECRET_CANDIDATE'] });
    expect(JSON.stringify(facts)).not.toMatch(/CredentialCanary|ApiCanary|ClientCanary|password|api_secret|clientSecret/);
  });
  it.each([['password', 'PASSWORD_CANDIDATE'], ['passwd', 'PASSWORD_CANDIDATE'], ['USER_password', 'PASSWORD_CANDIDATE'], [' account.password ', 'PASSWORD_CANDIDATE'], ['api-key', 'API_SECRET_CANDIDATE'], ['API SECRET', 'API_SECRET_CANDIDATE'], ['client_secret', 'CLIENT_SECRET_CANDIDATE']])('uses controlled normalized equality for %s', (key, category) => {
    expect(collect(key, 'abcabcabcabcabcabc1234').credentialClasses).toEqual([category]);
  });
  it.each(['notpassword', 'some_api_key_suffix', 'secret', 'token', 'refresh_token', 'public_client_id', 'apiKey'])('does not infer credentials from generic/substring names: %s', key => {
    expect(collect(key, 'abcabcabcabcabcabc1234').credentialClasses).toEqual([]);
  });
  it.each([[7, false, 'COMPLETE'], [8, true, 'COMPLETE'], [4096, true, 'COMPLETE'], [4097, false, 'PARTIAL']] as const)('tests password bound %i', (size, positive, status) => {
    const facts = collect('password', 'a'.repeat(size));
    expect(facts.credentialClasses.length > 0).toBe(positive); expect(facts.credentialStatus).toBe(status);
  });
  it.each(['api_secret', 'client_secret'])('tests both bounds and low-complexity shapes for %s', key => {
    for (const [size, positive, status] of [[19, false, 'COMPLETE'], [20, true, 'COMPLETE'], [256, true, 'COMPLETE'], [257, false, 'PARTIAL']] as const) {
      const facts = collect(key, 'a'.repeat(size - 1) + '1');
      expect(facts.credentialClasses.length > 0).toBe(positive); expect(facts.credentialStatus).toBe(status);
    }
    expect(collect(key, 'a'.repeat(20)).credentialClasses).toEqual([]); // Defined API shape requires a digit.
    expect(collect(key, 'a'.repeat(20) + '!1').credentialClasses).toEqual([]);
    expect(collect(key, '0123456789abcdef01234').credentialClasses.length).toBe(1);
  });
  it.each(['12345678', 'aaaaaaaa', 'abababab', 'a short passphrase'])('does not discard passwords solely for low entropy: %s', value => {
    expect(collect('password', value).credentialClasses).toEqual(['PASSWORD_CANDIDATE']);
  });
  it.each(['', '   ', 'null', 'undefined', 'none', 'true', 'false', 'password', 'password123', 'changeme', 'change-me', 'replace-me', 'your-api-key', 'your_api_key', 'your-client-secret', 'your_client_secret', 'example', 'sample', 'dummy', 'test', 'redacted', '[redacted]', '<redacted>', '********', 'XXXXXXXX', '${API_SECRET}', '{{CLIENT_SECRET}}', '<YOUR_SECRET>'])('excludes empty or controlled placeholder %s', value => {
    for (const key of ['password', 'api_secret', 'client_secret']) expect(collect(key, value).credentialClasses).toEqual([]);
  });
  it.each(['11111111-1111-4111-8111-111111111111', 'https://public.test/id12345', 'person12345@example.test', 'pk_public123456789012345', 'publishable_public1234567890', 'public_identifier12345678', 'anon_public1234567890123'])('excludes recognized public identifier shapes: %s', value => {
    expect(collect('password', value).credentialClasses).toEqual([]);
  });
  it('deduplicates JWTs per entry while retaining another credential in the same area', () => {
    vi.stubGlobal('localStorage', storage([['api_key', jwt], ['password', 'not-a-real-password-123'], ['account_password', jwt]]));
    const facts = inspectStorage();
    expect(facts.jwtLike).toBe(true); expect(facts.credentialClasses).toEqual(['PASSWORD_CANDIDATE']);
    expect(collect('password', jwt).credentialClasses).toEqual([]);
  });
  it('keeps nested values and overlong keys out of scope without passing incomplete coverage', () => {
    for (const value of ['{"password":"NestedCanary123"}', '["NestedCanary123"]']) {
      const facts = collect('password', value);
      expect(facts.credentialClasses).toEqual([]); expect(facts.credentialStatus).toBe('PARTIAL');
    }
    expect(collect('password' + '_'.repeat(248), 'PasswordCanary123').credentialClasses).toEqual(['PASSWORD_CANDIDATE']);
    const tooLong = collect('password' + '_'.repeat(249), 'PasswordCanary123');
    expect(tooLong.credentialClasses).toEqual([]); expect(tooLong.credentialStatus).toBe('PARTIAL'); expect(tooLong.status).toBe('COMPLETE');
  });
  it('does not process an unrelated long value as a candidate', () => {
    expect(collect('ordinary_setting', 'a'.repeat(4097))).toMatchObject({ credentialStatus: 'COMPLETE', credentialClasses: [] });
  });
  it('retains 1000 entry limits and detects mutations without exposing keys or values', () => {
    for (const count of [1000, 1001]) {
      vi.stubGlobal('localStorage', { length: count, key: (i: number) => `unrelated_${i}`, getItem: () => 'ordinary' });
      expect(inspectStorage().credentialStatus).toBe(count === 1000 ? 'COMPLETE' : 'PARTIAL');
    }
    vi.stubGlobal('localStorage', { length: 2, key: (i: number) => i === 0 ? 'password' : null, getItem: () => 'PasswordCanary123' });
    expect(inspectStorage()).toMatchObject({ credentialClasses: ['PASSWORD_CANDIDATE'], credentialStatus: 'PARTIAL', status: 'PARTIAL' });
  });
  it('retains a non-JWT credential before an exception without changing the JWT status', () => {
    vi.stubGlobal('localStorage', { length: 2, key: (i: number) => { if (i) throw new Error('ERROR_CANARY'); return 'password'; }, getItem: () => 'PasswordCanary123' });
    const facts = inspectStorage();
    expect(facts).toMatchObject({ jwtLike: false, status: 'UNAVAILABLE', credentialStatus: 'PARTIAL', credentialClasses: ['PASSWORD_CANDIDATE'] });
    expect(JSON.stringify(facts)).not.toMatch(/PasswordCanary|ERROR_CANARY/);
  });
  it('orders aggregated classes independently of storage enumeration order', () => {
    vi.stubGlobal('localStorage', storage([['client_secret', 'ClientCanary_1234567890'], ['api_secret', 'ApiCanary_1234567890123'], ['password', 'CredentialCanary_123']]));
    expect(inspectStorage().credentialClasses).toEqual(['PASSWORD_CANDIDATE', 'API_SECRET_CANDIDATE', 'CLIENT_SECRET_CANDIDATE']);
  });
  it('keeps helpers serializable and only returns fixed categories', () => {
    const result = runInNewContext(`(${inspectStorage.toString()})('sessionStorage')`, { sessionStorage: storage([['account.password', 'CredentialCanary_123']]), atob, TextDecoder, Uint8Array });
    expect(result.credentialClasses).toEqual(['PASSWORD_CANDIDATE']);
    expect(JSON.stringify(result)).not.toMatch(/CredentialCanary|account.password/);
  });
});
describe('SEC-014 evaluation across both storage areas', () => {
  it('requires complete negative coverage of both areas, with known positives taking precedence', () => {
    const clean = { credentialClasses: [], credentialStatus: 'COMPLETE' } as const;
    const unavailable = { credentialClasses: [], credentialStatus: 'UNAVAILABLE' } as const;
    const positive = { credentialClasses: ['PASSWORD_CANDIDATE'], credentialStatus: 'PARTIAL' } as const;
    expect(evaluateCredentials([clean, clean], 'COMPLETE')).toBe('PASSED');
    expect(evaluateCredentials([clean], 'COMPLETE')).toBe('NOT_EVALUATED');
    expect(evaluateCredentials([clean, unavailable], 'PARTIAL')).toBe('NOT_EVALUATED');
    expect(evaluateCredentials([positive, unavailable], 'PARTIAL')).toBe('FAILED');
    expect(evaluateCredentials([clean, clean], 'PARTIAL')).toBe('NOT_EVALUATED');
  });
});
