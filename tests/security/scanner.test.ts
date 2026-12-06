import { describe, expect, it } from 'vitest';
import { evaluateScan, v1RuleIds } from '../../src/security/scanner';
import { validateScanResult } from '../../src/contracts/results';
import type { Coverage, Evidence, ScanContext } from '../../src/contracts/scan';

const scanId = '11111111-1111-4111-8111-111111111111';
const documentId = '22222222-2222-4222-8222-222222222222';
const context: ScanContext = { scanId, tabId: 1, frameId: 0, documentId, navigationId: scanId, origin: 'https://page.test', startedAt: '2026-12-06T12:00:00.000Z', phase: 'COLLECTING' };
const ids = ['33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555', '66666666-6666-4666-8666-666666666666'];
function inputs() {
  const base = { scanId, documentId, observedAt: context.startedAt, limitations: [] };
  const evidence: Evidence[] = [
    { ...base, evidenceId: ids[0]!, kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: true } },
    { ...base, evidenceId: ids[1]!, kind: 'storage', source: 'storage', facts: { area: 'sessionStorage', jwtLike: true } },
    { ...base, evidenceId: ids[2]!, kind: 'resource', source: 'resource', facts: { scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' } },
  ];
  const cov = (source: Coverage['source']): Coverage => ({ source, status: 'COMPLETE', reason: 'Observed snapshot', limits: [] });
  const coverage = { 'SEC-005': cov('storage'), 'SEC-006': cov('storage'), 'SEC-009': cov('resource'), 'SEC-010': cov('resource') };
  const findingIds = Object.fromEntries(v1RuleIds.map((rule, index) => [rule, ids[index]!])) as Record<typeof v1RuleIds[number], string>;
  return { evidence, coverage, findingIds };
}
describe('complete scanner', () => {
  it('builds exactly four consistent evaluations with findings and separate confidences', () => {
    const { evidence, coverage, findingIds } = inputs();
    const result = evaluateScan(context, evidence, coverage, findingIds);
    expect(result.evaluations.map(item => item.ruleId)).toEqual(v1RuleIds);
    expect(result.evaluations.map(item => item.status)).toEqual(['FAILED', 'FAILED', 'FAILED', 'FAILED']);
    expect(result.findings.map(item => [item.severity, item.evidenceConfidence, item.riskConfidence])).toEqual([
      ['MEDIUM', 'HIGH', 'LOW'], ['MEDIUM', 'HIGH', 'LOW'], ['MEDIUM', 'HIGH', 'MEDIUM'], ['LOW', 'HIGH', 'MEDIUM'],
    ]);
    expect(validateScanResult(result, evidence)).toBe(true);
    expect(result.correlations).toEqual([]);
    expect(evaluateScan(context, evidence, coverage, findingIds)).toEqual(result);
  });
  it('handles a clean document without creating findings or invented evaluations', () => {
    const { evidence, coverage, findingIds } = inputs();
    const clean = evidence.filter(item => item.kind === 'storage').map(item => ({ ...item, facts: { ...item.facts, jwtLike: false } }));
    const result = evaluateScan(context, clean, coverage, findingIds);
    expect(result.evaluations.map(item => item.status)).toEqual(['PASSED', 'PASSED', 'PASSED', 'NOT_APPLICABLE']);
    expect(result.findings).toEqual([]);
    expect(result.incomplete).toBe(false);
  });
  it('keeps failed positive observations and marks insufficient negative snapshots unevaluated', () => {
    const { evidence, coverage, findingIds } = inputs();
    coverage['SEC-005'].status = 'PARTIAL';
    coverage['SEC-006'].status = 'UNAVAILABLE';
    const result = evaluateScan(context, evidence.filter(item => !(item.kind === 'storage' && item.facts.area === 'sessionStorage')), coverage, findingIds);
    expect(result.evaluations.map(item => item.status)).toEqual(['FAILED', 'NOT_EVALUATED', 'FAILED', 'FAILED']);
    expect(result.incomplete).toBe(true);
    expect(validateScanResult(result, evidence.filter(item => !(item.kind === 'storage' && item.facts.area === 'sessionStorage')))).toBe(true);
  });
  it('rejects evidence from another context rather than mixing it into the result', () => {
    const { evidence, coverage, findingIds } = inputs();
    expect(() => evaluateScan(context, evidence.map(item => ({ ...item, documentId: scanId })), coverage, findingIds)).toThrow();
  });
});
