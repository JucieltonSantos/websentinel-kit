import { describe, expect, it } from 'vitest';
import { validateScanResult } from '../../src/contracts/results';
import type { Coverage, Evidence, ScanContext } from '../../src/contracts/scan';
import { evaluateScan, v1RuleIds } from '../../src/security/scanner';

const scanId = '11111111-1111-4111-8111-111111111111';
const documentId = '22222222-2222-4222-8222-222222222222';
const activeRuleIds = ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015'] as const;
const context: ScanContext = { scanId, tabId: 1, frameId: 0, documentId, navigationId: scanId, origin: 'https://page.test', startedAt: '2026-12-06T12:00:00.000Z', phase: 'COLLECTING' };
const ids = ['33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', '55555555-5555-4555-8555-555555555555', '66666666-6666-4666-8666-666666666666', '77777777-7777-4777-8777-777777777777', '88888888-8888-4888-8888-888888888888', '99999999-9999-4999-8999-999999999999', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'];
const formEvidenceIds = ['bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'];
function inputs() {
  const base = { scanId, documentId, observedAt: context.startedAt, limitations: [] };
  const evidence: Evidence[] = [
    { ...base, evidenceId: ids[0]!, kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: true } },
    { ...base, evidenceId: ids[1]!, kind: 'storage', source: 'storage', facts: { area: 'sessionStorage', jwtLike: true } },
    { ...base, evidenceId: ids[2]!, kind: 'resource', source: 'resource', facts: { scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' } },
  ];
  const cov = (source: Coverage['source']): Coverage => ({ source, status: 'COMPLETE', reason: 'Observed snapshot', limits: [] });
  const coverage = { 'SEC-005': cov('storage'), 'SEC-006': cov('storage'), 'SEC-009': cov('resource'), 'SEC-010': cov('resource'), 'SEC-002': cov('meta'), 'SEC-015': cov('form'), 'SEC-013': cov('meta'), 'SEC-014': cov('storage'), 'SEC-011': cov('meta'), 'SEC-012': cov('resource') };
  const findingIds = Object.fromEntries(v1RuleIds.map((rule, index) => [rule, ids[index] ?? '77777777-7777-4777-8777-777777777777'])) as Record<typeof v1RuleIds[number], string>;
  return { evidence, coverage, findingIds };
}
describe('complete scanner', () => {
  it('reserves six rule evaluations while preserving existing results', () => {
    const { evidence, coverage, findingIds } = inputs();
    const result = evaluateScan(context, evidence, coverage, findingIds);
    expect(result.evaluations.slice(0, 6).map(item => item.ruleId)).toEqual(activeRuleIds);
    expect(result.evaluations.slice(0, 4).map(item => item.status)).toEqual(['FAILED', 'FAILED', 'FAILED', 'FAILED']);
    expect(result.evaluations.slice(4, 6).map(item => item.status)).toEqual(['NOT_EVALUATED', 'NOT_APPLICABLE']);
    expect(result.findings.map(item => item.ruleId)).toEqual(activeRuleIds.slice(0, 4));
    expect(validateScanResult(result, evidence)).toBe(true);
  });
  it('builds six consistent evaluations with four existing findings and separate confidences', () => {
    const { evidence, coverage, findingIds } = inputs();
    const result = evaluateScan(context, evidence, coverage, findingIds);
    expect(result.evaluations.slice(0, 6).map(item => item.ruleId)).toEqual(v1RuleIds.slice(0, 6));
    expect(result.evaluations.slice(0, 6).map(item => item.status)).toEqual(['FAILED', 'FAILED', 'FAILED', 'FAILED', 'NOT_EVALUATED', 'NOT_APPLICABLE']);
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
    expect(result.evaluations.slice(0, 6).map(item => item.status)).toEqual(['PASSED', 'PASSED', 'PASSED', 'NOT_APPLICABLE', 'NOT_EVALUATED', 'NOT_APPLICABLE']);
    expect(result.findings).toEqual([]);
    expect(result.incomplete).toBe(false);
  });
  it('keeps failed positive observations and marks insufficient negative snapshots unevaluated', () => {
    const { evidence, coverage, findingIds } = inputs();
    coverage['SEC-005'].status = 'PARTIAL';
    coverage['SEC-006'].status = 'UNAVAILABLE';
    const result = evaluateScan(context, evidence.filter(item => !(item.kind === 'storage' && item.facts.area === 'sessionStorage')), coverage, findingIds);
    expect(result.evaluations.slice(0, 6).map(item => item.status)).toEqual(['FAILED', 'NOT_EVALUATED', 'FAILED', 'FAILED', 'NOT_EVALUATED', 'NOT_APPLICABLE']);
    expect(result.incomplete).toBe(true);
    expect(validateScanResult(result, evidence.filter(item => !(item.kind === 'storage' && item.facts.area === 'sessionStorage')))).toBe(true);
  });
  it('rejects evidence from another context rather than mixing it into the result', () => {
    const { evidence, coverage, findingIds } = inputs();
    expect(() => evaluateScan(context, evidence.map(item => ({ ...item, documentId: scanId })), coverage, findingIds)).toThrow();
  });
});

describe('SEC-015 insecure form submission', () => {
  function evaluateWithForm(origin: string, targets: Array<{ scheme: 'http' | 'https'; targetKind: 'FORM_ACTION' | 'SUBMITTER_FORMACTION' }>, status: Coverage['status']) {
    const { evidence, coverage, findingIds } = inputs();
    const formEvidence: Evidence[] = targets.map((facts, index) => ({
      evidenceId: formEvidenceIds[index]!, scanId, documentId, observedAt: context.startedAt, kind: 'form', source: 'form', facts, limitations: [],
    }));
    coverage['SEC-015'] = { source: 'form', status, reason: 'Declared form destinations', limits: [] };
    const allEvidence = [...evidence, ...formEvidence];
    return { result: evaluateScan({ ...context, origin }, allEvidence, coverage, findingIds), evidence: allEvidence };
  }

  it('fails on any observed HTTP action or applicable formaction in an HTTPS page', () => {
    const { result, evidence } = evaluateWithForm('https://page.test', [
      { scheme: 'https', targetKind: 'FORM_ACTION' },
      { scheme: 'http', targetKind: 'SUBMITTER_FORMACTION' },
    ], 'COMPLETE');
    const evaluation = result.evaluations.find(item => item.ruleId === 'SEC-015');
    expect(evaluation?.status).toBe('FAILED');
    expect(evaluation?.evidenceIds).toEqual(formEvidenceIds);
    expect(result.findings.find(item => item.ruleId === 'SEC-015')?.evidenceIds).toEqual([formEvidenceIds[1]]);
    expect(validateScanResult(result, evidence)).toBe(true);
  });

  it('retains a known HTTP risk under partial coverage', () => {
    const { result } = evaluateWithForm('https://page.test', [{ scheme: 'http', targetKind: 'FORM_ACTION' }], 'PARTIAL');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-015')?.status).toBe('FAILED');
  });

  it('does not pass an incomplete negative snapshot', () => {
    const { result } = evaluateWithForm('https://page.test', [], 'PARTIAL');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-015')?.status).toBe('NOT_EVALUATED');
  });

  it('marks a non-HTTPS document not applicable', () => {
    const { result } = evaluateWithForm('http://page.test', [{ scheme: 'http', targetKind: 'FORM_ACTION' }], 'COMPLETE');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-015')?.status).toBe('NOT_APPLICABLE');
  });

  it('marks complete HTTPS snapshots without forms not applicable', () => {
    const { result } = evaluateWithForm('https://page.test', [], 'COMPLETE');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-015')?.status).toBe('NOT_APPLICABLE');
  });
});

describe('SEC-002 unsafe CSP evaluation', () => {
  function evaluateWithPolicies(states: Array<'ALLOWS_UNSAFE_EVAL' | 'BLOCKS_UNSAFE_EVAL' | 'UNKNOWN'>, status: Coverage['status']) {
    const { evidence, coverage, findingIds } = inputs();
    const metaEvidence: Evidence[] = states.map((scriptPolicy, index) => ({
      evidenceId: ids[index + 6]!, scanId, documentId, observedAt: context.startedAt, kind: 'meta', source: 'meta', facts: { cspPresent: true, scriptPolicy }, limitations: [],
    }));
    coverage['SEC-002'] = { source: 'meta', status, reason: 'CSP meta policy summaries', limits: [] };
    const allEvidence = [...evidence, ...metaEvidence];
    return { result: evaluateScan(context, allEvidence, coverage, findingIds), evidence: allEvidence };
  }

  it('fails when any observed meta policy has an applicable unsafe-eval declaration', () => {
    const { result, evidence } = evaluateWithPolicies(['BLOCKS_UNSAFE_EVAL', 'ALLOWS_UNSAFE_EVAL'], 'COMPLETE');
    const evaluation = result.evaluations.find(item => item.ruleId === 'SEC-002');
    expect(evaluation?.status).toBe('FAILED');
    expect(evaluation?.evidenceIds).toEqual([ids[6], ids[7]]);
    expect(result.findings.find(item => item.ruleId === 'SEC-002')?.evidenceIds).toEqual([ids[7]]);
    expect(validateScanResult(result, evidence)).toBe(true);
  });

  it('retains a known declaration under partial coverage', () => {
    const { result } = evaluateWithPolicies(['ALLOWS_UNSAFE_EVAL', 'UNKNOWN'], 'PARTIAL');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-002')?.status).toBe('FAILED');
  });

  it('passes only when at least one applicable policy is known and every observed one excludes the token', () => {
    const { result } = evaluateWithPolicies(['BLOCKS_UNSAFE_EVAL'], 'COMPLETE');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-002')?.status).toBe('PASSED');
  });

  it('does not pass when there is no CSP meta policy or no applicable source list', () => {
    const absent = evaluateWithPolicies([], 'COMPLETE');
    const unknown = evaluateWithPolicies(['UNKNOWN'], 'COMPLETE');
    expect(absent.result.evaluations.find(item => item.ruleId === 'SEC-002')?.status).toBe('NOT_EVALUATED');
    expect(unknown.result.evaluations.find(item => item.ruleId === 'SEC-002')?.status).toBe('NOT_EVALUATED');
  });

  it('does not pass a negative result with partial coverage', () => {
    const { result } = evaluateWithPolicies(['BLOCKS_UNSAFE_EVAL'], 'PARTIAL');
    expect(result.evaluations.find(item => item.ruleId === 'SEC-002')?.status).toBe('NOT_EVALUATED');
  });
});
