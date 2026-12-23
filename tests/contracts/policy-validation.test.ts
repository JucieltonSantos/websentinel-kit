import { describe, expect, it } from 'vitest';
import { frameAncestorSummarySchema, sriValidationSummarySchema, evidenceSchema } from '../../src/contracts/scan';
import { findingSchema } from '../../src/contracts/results';
import { sanitizeEvidence } from '../../src/collectors/sanitize';
const base = { evidenceId: '11111111-1111-4111-8111-111111111111', scanId: '22222222-2222-4222-8222-222222222222', documentId: '33333333-3333-4333-8333-333333333333', observedAt: '2026-12-18T12:00:00.000Z' };
describe('policy validation boundaries', () => {
  it.each([
    ['csp-frame-ancestors', 'meta', { metaObserved: true, declarationObserved: true, status: 'PARTIAL' }],
    ['sri-validation', 'resource', { applicableObserved: true, invalidObserved: true, status: 'PARTIAL' }],
  ])('accepts and minimizes %s evidence', (kind, source, facts) => {
    const input = { ...base, kind, source, facts };
    expect(evidenceSchema.safeParse({ ...input, limitations: [] }).success).toBe(true);
    expect(sanitizeEvidence({ ...input, facts: { ...facts, policy: 'RAW_CANARY', integrity: 'DIGEST_CANARY', url: 'URL_CANARY' } })).toEqual({ ...input, limitations: [] });
    expect(evidenceSchema.safeParse({ ...input, facts: { ...facts, raw: 'CANARY' }, limitations: [] }).success).toBe(false);
  });
  it('rejects contradictory or unavailable positive summaries', () => {
    expect(frameAncestorSummarySchema.safeParse({ metaObserved: false, declarationObserved: true, status: 'COMPLETE' }).success).toBe(false);
    expect(frameAncestorSummarySchema.safeParse({ metaObserved: true, declarationObserved: false, status: 'UNAVAILABLE' }).success).toBe(false);
    expect(sriValidationSummarySchema.safeParse({ applicableObserved: false, invalidObserved: true, status: 'PARTIAL' }).success).toBe(false);
    expect(sriValidationSummarySchema.safeParse({ applicableObserved: true, invalidObserved: true, status: 'UNAVAILABLE' }).success).toBe(false);
  });
  it.each([['SEC-011', 'MEDIUM'], ['SEC-012', 'LOW']])('enforces classifications for %s', (ruleId, severity) => {
    const f = { findingId: base.evidenceId, scanId: base.scanId, ruleId, severity, evidenceConfidence: 'HIGH', riskConfidence: 'LOW', evidenceIds: [base.evidenceId], technicalJustification: 'Declarative observation', remediationId: ruleId };
    expect(findingSchema.safeParse(f).success).toBe(true);
    expect(findingSchema.safeParse({ ...f, evidenceConfidence: 'MEDIUM' }).success).toBe(false);
    expect(findingSchema.safeParse({ ...f, riskConfidence: 'MEDIUM' }).success).toBe(false);
  });
});
