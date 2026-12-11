import { describe, expect, it, vi } from 'vitest';
import { sanitizeEvidence } from '../../src/collectors/sanitize';
import { validateMessage } from '../../src/contracts/messages';
import { validateEvidence } from '../../src/contracts/scan';

const scanId = '11111111-1111-4111-8111-111111111111';
const documentId = '22222222-2222-4222-8222-222222222222';
const evidenceId = '33333333-3333-4333-8333-333333333333';
const raw = { evidenceId, scanId, documentId, observedAt: '2026-11-26T12:00:00.000Z', kind: 'storage', source: 'storage', limitations: [], facts: { area: 'localStorage', jwtLike: true } };
const canary = 'SYNTHETIC_SECRET_CANARY_17A9';
const jwt = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJzeW50aGV0aWMifQ.signature';

describe('storage evidence sanitization', () => {
  it('preserves only allowed facts and trusted identifiers', () => {
    const input = { ...raw, url: `https://example.test/?token=${canary}`, facts: { ...raw.facts, key: canary, value: jwt }, personalInfo: canary };
    const output = sanitizeEvidence(input);
    expect(output).toEqual(raw);
    expect(validateEvidence(output)).toBe(true);
    expect(JSON.stringify(output)).not.toContain(canary);
    expect(JSON.stringify(output)).not.toContain(jwt);
  });
  it('accepts the negative flag without changing it', () => {
    expect(sanitizeEvidence({ ...raw, facts: { ...raw.facts, jwtLike: false } })?.facts).toEqual({ area: 'localStorage', jwtLike: false });
  });
  it('creates a valid evidence envelope without secrets', () => {
    const evidence = sanitizeEvidence({ ...raw, facts: { ...raw.facts, value: jwt, key: canary } });
    const message = { version: 1, type: 'EVIDENCE', requestId: scanId, scanId, documentId, payload: { evidence: [evidence], coverage: [] } };
    const sender = { id: 'extension', url: 'https://example.test/', tab: { id: 1 }, frameId: 0, documentId };
    expect(validateMessage(message, sender, 'extension', { scanId, documentId, tabId: 1 })).toBe(true);
    expect(JSON.stringify(message)).not.toContain(jwt);
    expect(JSON.stringify(message)).not.toContain(canary);
  });
  it('does not log input', () => {
    const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map(name => vi.spyOn(console, name).mockImplementation(() => {}));
    try {
      expect(sanitizeEvidence({ ...raw, facts: { ...raw.facts, value: jwt, key: canary } })).not.toBeNull();
      for (const spy of spies) { expect(JSON.stringify(spy.mock.calls)).not.toContain(jwt); expect(JSON.stringify(spy.mock.calls)).not.toContain(canary); }
    } finally { vi.restoreAllMocks(); }
  });
  it.each([
    { ...raw, scanId: undefined },
    { ...raw, documentId: 'bad' },
    { ...raw, facts: undefined },
    { ...raw, facts: { ...raw.facts, jwtLike: 'true' } },
    { ...raw, facts: { ...raw.facts, area: canary } },
    { ...raw, kind: 'header' },
    null,
  ])('rejects malformed, missing or unsupported inputs %#', input => expect(sanitizeEvidence(input)).toBeNull());
  it('does not propagate untrusted text in limitations', () => {
    expect(sanitizeEvidence({ ...raw, limitations: [canary] })).toEqual(raw);
  });
  it('keeps emitted evidence within existing limitation bounds', () => {
    const output = sanitizeEvidence({ ...raw, limitations: Array(1001).fill('x'.repeat(161)) });
    expect(validateEvidence(output)).toBe(true);
    expect(output?.limitations).toEqual([]);
  });
});

describe('form destination evidence sanitization', () => {
  it('projects only destination scheme and category at the source', () => {
    const formEvidence = {
      evidenceId, scanId, documentId, observedAt: '2026-11-26T12:00:00.000Z', kind: 'form', source: 'form', limitations: [],
      facts: { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION', url: `http://example.test/submit?token=${canary}`, value: canary },
    };
    const output = sanitizeEvidence(formEvidence);
    expect(output).toEqual({ ...formEvidence, facts: { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION' } });
    expect(validateEvidence(output)).toBe(true);
    expect(JSON.stringify(output)).not.toContain('example.test');
    expect(JSON.stringify(output)).not.toContain(canary);
  });
  it('rejects invalid form evidence facts', () => {
    expect(sanitizeEvidence({ ...raw, kind: 'form', source: 'form', facts: { scheme: 'ftp', targetKind: 'FORM_ACTION' } })).toBeNull();
  });
});

describe('CSP meta evidence sanitization', () => {
  it('projects only the normalized policy state and presence flag', () => {
    const policy = "script-src 'nonce-SYNTHETIC_SECRET' 'unsafe-eval'";
    const output = sanitizeEvidence({
      evidenceId, scanId, documentId, observedAt: '2026-11-26T12:00:00.000Z', kind: 'meta', source: 'meta', limitations: [],
      facts: { cspPresent: true, scriptPolicy: 'ALLOWS_UNSAFE_EVAL', raw: policy, content: policy },
    });
    expect(output).toEqual({ evidenceId, scanId, documentId, observedAt: '2026-11-26T12:00:00.000Z', kind: 'meta', source: 'meta', limitations: [], facts: { cspPresent: true, scriptPolicy: 'ALLOWS_UNSAFE_EVAL' } });
    expect(validateEvidence(output)).toBe(true);
    expect(JSON.stringify(output)).not.toContain('SYNTHETIC_SECRET');
    expect(JSON.stringify(output)).not.toContain('script-src');
  });
});
