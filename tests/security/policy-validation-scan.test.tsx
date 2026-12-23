import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Coverage, Evidence, ScanContext } from '../../src/contracts/scan';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../../src/security/scanner';
import { validateScanResult } from '../../src/contracts/results';
import { Results } from '../../src/sidepanel/results';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const context: ScanContext = { scanId: id(1), tabId: 1, frameId: 0, documentId: id(2), navigationId: id(3), origin: 'https://page.test', startedAt: '2026-12-18T12:00:00.000Z', phase: 'COLLECTING' };
const base = { scanId: context.scanId, documentId: context.documentId!, observedAt: context.startedAt, limitations: [] };
function inputs() {
  const evidence: Evidence[] = [
    { ...base, evidenceId: id(4), kind: 'csp-frame-ancestors', source: 'meta', facts: { metaObserved: true, declarationObserved: true, status: 'PARTIAL' } },
    { ...base, evidenceId: id(5), kind: 'sri-validation', source: 'resource', facts: { applicableObserved: true, invalidObserved: true, status: 'PARTIAL' } },
    { ...base, evidenceId: id(6), kind: 'resource', source: 'resource', facts: { scheme: 'https', external: true, hasIntegrity: true, state: 'REFERENCED' } },
  ];
  const coverage = Object.fromEntries(v1RuleIds.map(rule => [rule, { source: ['SEC-002', 'SEC-011', 'SEC-013'].includes(rule) ? 'meta' : 'resource', status: ['SEC-011', 'SEC-012'].includes(rule) ? 'PARTIAL' : 'COMPLETE', reason: 'Observed snapshot', limits: [] } as Coverage])) as Record<V1RuleId, Coverage>;
  const findingIds = Object.fromEntries(v1RuleIds.map((rule, i) => [rule, id(i + 20)])) as Record<V1RuleId, string>;
  return { evidence, coverage, findingIds };
}
describe('policy validation scan integration', () => {
  it('adds ten unique evaluations with positive partial evidence and no duplicate SEC-010 finding', () => {
    const { evidence, coverage, findingIds } = inputs();
    const result = evaluateScan(context, evidence, coverage, findingIds);
    expect(result.evaluations).toHaveLength(10);
    expect(new Set(result.evaluations.map(e => e.ruleId)).size).toBe(10);
    expect(result.findings.map(f => [f.ruleId, f.severity, f.evidenceConfidence, f.riskConfidence])).toEqual([['SEC-011', 'MEDIUM', 'HIGH', 'LOW'], ['SEC-012', 'LOW', 'HIGH', 'LOW']]);
    expect(result.evaluations.find(e => e.ruleId === 'SEC-010')?.status).toBe('PASSED');
    expect(validateScanResult(result, evidence)).toBe(true);
    expect(validateScanResult(result, [...evidence, { ...evidence[0]!, evidenceId: id(99) }])).toBe(false);
  });
  it('preserves all eight historical evaluations/findings when only the new facts change', () => {
    const { evidence, coverage, findingIds } = inputs();
    const before = evaluateScan(context, evidence, coverage, findingIds);
    const legacy = (r: typeof before) => ({ evaluations: r.evaluations.filter(e => !['SEC-011', 'SEC-012'].includes(e.ruleId)), findings: r.findings.filter(f => !['SEC-011', 'SEC-012'].includes(f.ruleId)) });
    const after = evaluateScan(context, evidence.filter(e => e.kind === 'resource'), coverage, findingIds);
    expect(legacy(after)).toEqual(legacy(before));
    expect(after.evaluations.slice(-2).map(e => e.status)).toEqual(['NOT_EVALUATED', 'NOT_EVALUATED']);
    expect(() => evaluateScan(context, [{ ...evidence[0]!, documentId: id(100) }], coverage, findingIds)).toThrow('Evidence context mismatch');
  });
  it.each(['en-US', 'pt-BR'] as const)('renders ten evaluations, minimized facts and deterministic fallback in %s', locale => {
    const { evidence, coverage, findingIds } = inputs(); const result = evaluateScan(context, evidence, coverage, findingIds);
    const text = renderToStaticMarkup(<Results state={{ phase: 'COMPLETE', result, evidence }} locale={locale} />);
    expect((text.match(/class="rule"/g) ?? []).length).toBe(10);
    expect(text).toContain(locale === 'en-US' ? 'CSP Ineffective Frame Ancestors' : 'Frame Ancestors ineficaz em CSP meta');
    expect(text).toContain(locale === 'en-US' ? 'Invalid Subresource Integrity' : 'Subresource Integrity inválido');
    expect(text).toContain(locale === 'en-US' ? 'risk interpretation low' : 'interpretação do risco baixa');
    expect(text).not.toContain('knowledge-excerpt');
  });
});
