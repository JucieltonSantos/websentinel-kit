import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectStorage } from '../../src/collectors/storage';
import { evaluateStorage } from '../../src/security/storage';

const jwt = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ0ZXN0In0.';
function fakeStorage(values: string[]) { return { length: values.length, key: (i: number) => `key-${i}`, getItem: (key: string) => values[Number(key.slice(4))] ?? null }; }
afterEach(() => vi.unstubAllGlobals());

describe('localStorage collection', () => {
  it('returns only facts for a synthetic JWT-like value', () => {
    vi.stubGlobal('localStorage', fakeStorage([jwt]));
    const result = inspectStorage();
    expect(result).toMatchObject({ status: 'COMPLETE', jwtLike: true });
    expect(JSON.stringify(result)).not.toContain(jwt);
    expect(JSON.stringify(result)).not.toContain('key-0');
  });
  it.each(['not.a.jwt', 'W10.e30.', 'e30.e30.!', 'e30.e30.e30.extra'])('rejects malformed structures %s', value => {
    vi.stubGlobal('localStorage', fakeStorage([value]));
    expect(inspectStorage()).toMatchObject({ status: 'COMPLETE', jwtLike: false });
  });
  it('handles inaccessible storage conservatively', () => {
    vi.stubGlobal('localStorage', { get length() { throw new Error('blocked'); } });
    expect(inspectStorage()).toMatchObject({ status: 'UNAVAILABLE', jwtLike: false });
  });
  it('reports truncation while preserving a positive observation', () => {
    vi.stubGlobal('localStorage', fakeStorage([jwt, ...Array(1000).fill('ordinary')]));
    expect(inspectStorage()).toMatchObject({ status: 'PARTIAL', jwtLike: true });
  });
});

describe('SEC-005', () => {
  it.each([
    [{ status: 'COMPLETE', jwtLike: true }, 'FAILED'],
    [{ status: 'PARTIAL', jwtLike: true }, 'FAILED'],
    [{ status: 'COMPLETE', jwtLike: false }, 'PASSED'],
    [{ status: 'PARTIAL', jwtLike: false }, 'NOT_EVALUATED'],
    [{ status: 'UNAVAILABLE', jwtLike: false }, 'NOT_EVALUATED'],
  ] as const)('uses positive evidence and coverage precedence', (facts, expected) => {
    expect(evaluateStorage(facts)).toBe(expected);
  });
});
