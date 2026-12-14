import { describe, expect, it } from 'vitest';
import { credentialSummarySchema, evidenceSchema, inlineContextSchema, inlineObservationSchema } from '../../src/contracts/scan';
import { findingSchema } from '../../src/contracts/results';
import { sanitizeEvidence } from '../../src/collectors/sanitize';

const base = { evidenceId: '11111111-1111-4111-8111-111111111111', scanId: '22222222-2222-4222-8222-222222222222', documentId: '33333333-3333-4333-8333-333333333333', observedAt: '2026-12-12T12:00:00.000Z' };
const inline = { context: 'SCRIPT_ELEMENT', declarationObserved: true, effect: 'ALLOWS_UNSAFE_INLINE', modifiers: [] };
const credentials = { credentialClasses: ['PASSWORD_CANDIDATE'], credentialStatus: 'COMPLETE' };
describe('client-side security contracts', () => {
  it('accepts minimized inline and credential facts', () => {
    expect(inlineContextSchema.safeParse(inline).success).toBe(true);
    expect(credentialSummarySchema.safeParse(credentials).success).toBe(true);
    expect(inlineObservationSchema.safeParse({ contexts: [inline], status: 'PARTIAL' }).success).toBe(true);
  });
  it('rejects duplicate contexts, modifiers and credential categories', () => {
    expect(inlineObservationSchema.safeParse({ contexts: [inline, inline], status: 'COMPLETE' }).success).toBe(false);
    expect(inlineContextSchema.safeParse({ ...inline, modifiers: ['SHADOWED', 'SHADOWED'] }).success).toBe(false);
    expect(credentialSummarySchema.safeParse({ ...credentials, credentialClasses: ['PASSWORD_CANDIDATE', 'PASSWORD_CANDIDATE'] }).success).toBe(false);
  });
  it('rejects positives without declarations and unavailable positive credential summaries', () => {
    expect(inlineContextSchema.safeParse({ ...inline, declarationObserved: false }).success).toBe(false);
    expect(credentialSummarySchema.safeParse({ ...credentials, credentialStatus: 'UNAVAILABLE' }).success).toBe(false);
  });
  it('rejects untrusted fields instead of accepting credential or CSP text', () => {
    expect(inlineContextSchema.safeParse({ ...inline, policy: 'CSP_CANARY' }).success).toBe(false);
    expect(credentialSummarySchema.safeParse({ ...credentials, key: 'KEY_CANARY' }).success).toBe(false);
  });
  it('projects only allowlisted CSP facts and omits raw policy, nonce and hashes', () => {
    const projected = sanitizeEvidence({ ...base, kind: 'csp-inline', source: 'meta', facts: { ...inline, content: 'POLICY_CANARY', nonce: 'NONCE_CANARY', hash: 'HASH_CANARY' } });
    expect(projected).toEqual({ ...base, kind: 'csp-inline', source: 'meta', facts: inline, limitations: [] });
    expect(JSON.stringify(projected)).not.toMatch(/CANARY/);
    expect(evidenceSchema.safeParse({ ...projected, facts: { ...inline, content: 'CANARY' } }).success).toBe(false);
  });
  it('projects credential classes without key, value, fragments or fingerprints', () => {
    const projected = sanitizeEvidence({ ...base, kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: false, ...credentials, key: 'KEY_CANARY', value: 'VALUE_CANARY', prefix: 'PREFIX_CANARY', hash: 'DIGEST_CANARY' } });
    expect(projected?.facts).toEqual({ area: 'localStorage', jwtLike: false, ...credentials });
    expect(JSON.stringify(projected)).not.toMatch(/CANARY/);
  });
  it.each([['SEC-013', 'MEDIUM'], ['SEC-014', 'LOW']])('enforces separate confidences for %s', (ruleId, riskConfidence) => {
    const finding = { findingId: base.evidenceId, ruleId, scanId: base.scanId, evidenceIds: [base.evidenceId], severity: 'MEDIUM', evidenceConfidence: 'HIGH', riskConfidence, technicalJustification: 'Potential risk', remediationId: ruleId };
    expect(findingSchema.safeParse(finding).success).toBe(true);
    expect(findingSchema.safeParse({ ...finding, riskConfidence: riskConfidence === 'LOW' ? 'MEDIUM' : 'LOW' }).success).toBe(false);
    expect(findingSchema.safeParse({ ...finding, evidenceConfidence: 'MEDIUM' }).success).toBe(false);
  });
});
