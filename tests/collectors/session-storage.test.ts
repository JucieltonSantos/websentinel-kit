import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectStorage } from '../../src/collectors/storage';
import { sanitizeEvidence } from '../../src/collectors/sanitize';

const jwt = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJTWU5USEVUSUNfU0VDUkVUIn0.';
const fakeStorage = (values: string[]) => ({ length: values.length, key: (index: number) => `SECRET_KEY_${index}`, getItem: (key: string) => values[Number(key.split('_').at(-1))] ?? null });
afterEach(() => vi.unstubAllGlobals());

describe('sessionStorage collection', () => {
  it('inspects the selected area without reading localStorage', () => {
    vi.stubGlobal('localStorage', { get length() { throw new Error('Do not inspect the other area'); } });
    vi.stubGlobal('sessionStorage', fakeStorage([jwt]));
    expect(inspectStorage('sessionStorage')).toMatchObject({ status: 'COMPLETE', jwtLike: true });
  });
  it('reports a complete negative snapshot and an unavailable source separately', () => {
    vi.stubGlobal('localStorage', fakeStorage([jwt]));
    vi.stubGlobal('sessionStorage', fakeStorage(['ordinary', 'not.a.jwt']));
    expect(inspectStorage('sessionStorage')).toMatchObject({ status: 'COMPLETE', jwtLike: false });
    vi.stubGlobal('sessionStorage', { get length() { throw new Error('SYNTHETIC_SECRET'); } });
    expect(inspectStorage('sessionStorage')).toMatchObject({ status: 'UNAVAILABLE', jwtLike: false });
  });
  it('keeps positive evidence when a later entry cannot be read', () => {
    vi.stubGlobal('sessionStorage', { length: 2, key: (index: number) => index === 0 ? 'SECRET_KEY' : null, getItem: () => jwt });
    expect(inspectStorage('sessionStorage')).toMatchObject({ status: 'PARTIAL', jwtLike: true });
  });
  it('projects sessionStorage evidence without keys, token parts, or untrusted text', () => {
    const evidence = sanitizeEvidence({ evidenceId: '11111111-1111-4111-8111-111111111111', scanId: '22222222-2222-4222-8222-222222222222', documentId: '33333333-3333-4333-8333-333333333333', observedAt: '2026-12-06T12:00:00.000Z', kind: 'storage', source: 'storage', facts: { area: 'sessionStorage', jwtLike: true, key: 'SECRET_KEY', value: jwt } });
    expect(evidence?.facts).toEqual({ area: 'sessionStorage', jwtLike: true });
    expect(JSON.stringify(evidence)).not.toContain('SECRET_KEY');
    expect(JSON.stringify(evidence)).not.toContain(jwt);
  });
});
