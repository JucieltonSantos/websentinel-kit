import { describe, expect, it } from 'vitest';
import { summarizeAnalysis, presentRules, sortFindings, filterRules } from '../../src/sidepanel/presentation';
import { parsePanelState } from '../../src/sidepanel/protocol';
import { mixedPresentationState } from '../fixtures/presentation';

describe('analysis presentation', () => {
  it('counts ten real evaluations in four distinct states', () => {
    const state = mixedPresentationState();
    expect(parsePanelState(state)).not.toBeNull();
    expect(summarizeAnalysis(state.result)).toEqual({ totalRules: 10, findingCount: 3, statusCounts: { PASSED: 1, FAILED: 3, NOT_APPLICABLE: 1, NOT_EVALUATED: 5 }, severityCounts: { MEDIUM: 2, LOW: 1 } });
  });
  it('does not turn partial coverage or unevaluated rules into passed checks', () => {
    const state = mixedPresentationState();
    expect(state.result.incomplete).toBe(true);
    expect(summarizeAnalysis(state.result).statusCounts.PASSED).toBe(1);
  });
  it('keeps explicit zeros for empty inputs without a security score', () => {
    const result = mixedPresentationState().result;
    const summary = summarizeAnalysis({ ...result, evaluations: [], findings: [] });
    expect(summary).toEqual({ totalRules: 0, findingCount: 0, statusCounts: { PASSED: 0, FAILED: 0, NOT_APPLICABLE: 0, NOT_EVALUATED: 0 }, severityCounts: { MEDIUM: 0, LOW: 0 } });
    expect(summary).not.toHaveProperty('score');
  });
  it('does not equate the number of findings with failed evaluations', () => {
    const result = mixedPresentationState().result;
    const extra = { ...result.findings[0]!, findingId: '00000000-0000-4000-8000-000000000090' };
    result.findings.push(extra);
    result.evaluations.find(item => item.ruleId === extra.ruleId)!.findingIds.push(extra.findingId);
    expect(summarizeAnalysis(result).findingCount).toBe(4);
    expect(summarizeAnalysis(result).statusCounts.FAILED).toBe(3);
    expect(presentRules(result).find(item => item.ruleId === extra.ruleId)!.findings).toHaveLength(2);
  });
  it('associates original evaluations and findings without inventing severity', () => {
    const result = mixedPresentationState().result;
    const rows = presentRules(result);
    expect(rows).toHaveLength(10);
    const positive = rows.find(item => item.ruleId === 'SEC-005')!;
    expect(positive.evaluation).toBe(result.evaluations.find(item => item.ruleId === 'SEC-005'));
    expect(positive.findings[0]).toBe(result.findings[0]);
    expect(positive.severity).toBe('MEDIUM');
    expect(rows.filter(item => item.findings.length === 0).every(item => item.severity === null)).toBe(true);
  });
  it('sorts findings and cards by real severity then stable identifiers', () => {
    const result = mixedPresentationState().result;
    result.findings.reverse(); result.evaluations.reverse();
    expect(sortFindings(result.findings).map(item => item.ruleId)).toEqual(['SEC-005', 'SEC-009', 'SEC-010']);
    expect(presentRules(result).map(item => item.ruleId)).toEqual(['SEC-005', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-006', 'SEC-011', 'SEC-012', 'SEC-013', 'SEC-014', 'SEC-015']);
    const first = result.findings.find(item => item.ruleId === 'SEC-005')!;
    const later = { ...first, findingId: 'ffffffff-ffff-4fff-8fff-ffffffffffff' };
    expect(sortFindings([later, first]).map(item => item.findingId)).toEqual([first.findingId, later.findingId]);
  });
  it('combines severity and status filters without changing the global summary', () => {
    const result = mixedPresentationState().result;
    const rows = presentRules(result), before = summarizeAnalysis(result);
    expect(filterRules(rows, 'LOW', 'FAILED').map(item => item.ruleId)).toEqual(['SEC-010']);
    expect(filterRules(rows, 'MEDIUM', 'PASSED')).toEqual([]);
    expect(filterRules(rows, 'ALL', 'NOT_EVALUATED')).toHaveLength(5);
    expect(filterRules(rows, 'ALL', 'ALL')).toHaveLength(10);
    expect(summarizeAnalysis(result)).toEqual(before);
  });
  it('preserves the input when projecting, sorting and filtering', () => {
    const result = mixedPresentationState().result, before = JSON.stringify(result);
    filterRules(presentRules(result), 'MEDIUM', 'ALL'); sortFindings(result.findings); summarizeAnalysis(result);
    expect(JSON.stringify(result)).toBe(before);
  });
});
