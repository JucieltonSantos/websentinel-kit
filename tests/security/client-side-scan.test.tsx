import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../../src/security/scanner';
import { Results } from '../../src/sidepanel/results';
import { validateScanResult } from '../../src/contracts/results';
import type { Coverage, Evidence, ScanContext } from '../../src/contracts/scan';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const context: ScanContext = { scanId: id(1), tabId: 1, frameId: 0, documentId: id(2), navigationId: id(3), origin: 'https://fixture.test', startedAt: '2026-12-12T12:00:00.000Z', phase: 'COLLECTING' };
function inputs() {
  const base = { scanId: context.scanId, documentId: context.documentId!, observedAt: context.startedAt, limitations: [] };
  const evidence: Evidence[] = [
    { ...base, evidenceId: id(4), kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: true, credentialStatus: 'COMPLETE', credentialClasses: ['PASSWORD_CANDIDATE'] } },
    { ...base, evidenceId: id(5), kind: 'storage', source: 'storage', facts: { area: 'sessionStorage', jwtLike: true, credentialStatus: 'COMPLETE', credentialClasses: ['CLIENT_SECRET_CANDIDATE'] } },
    { ...base, evidenceId: id(6), kind: 'csp-inline', source: 'meta', facts: { context: 'SCRIPT_ELEMENT', declarationObserved: true, effect: 'ALLOWS_UNSAFE_INLINE', modifiers: [] } },
    { ...base, evidenceId: id(7), kind: 'csp-inline', source: 'meta', facts: { context: 'SCRIPT_ATTRIBUTE', declarationObserved: true, effect: 'NO_EFFECTIVE_UNSAFE_INLINE', modifiers: ['NONCE_OR_HASH'] } },
  ];
  const cov = (source: Coverage['source']): Coverage => ({ source, status: 'COMPLETE', reason: 'Observed snapshot', limits: [] });
  const coverage: Record<V1RuleId, Coverage> = Object.fromEntries(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015', 'SEC-013', 'SEC-014'].map(rule => [rule, cov(['SEC-005', 'SEC-006', 'SEC-014'].includes(rule) ? 'storage' : ['SEC-002', 'SEC-013'].includes(rule) ? 'meta' : rule === 'SEC-015' ? 'form' : 'resource')])) as Record<V1RuleId, Coverage>;
  const findingIds = Object.fromEntries(Object.keys(coverage).map((rule, i) => [rule, id(i + 20)])) as Record<V1RuleId, string>;
  return { evidence, coverage, findingIds };
}
describe('eight-rule client-side scan integration', () => {
  it('emits exactly eight unique evaluations and aggregates both credential areas', () => {
    const { evidence, coverage, findingIds } = inputs(); const result = evaluateScan(context, evidence, coverage, findingIds);
    expect(v1RuleIds).toHaveLength(8); expect(new Set(result.evaluations.map(e => e.ruleId)).size).toBe(8);
    expect(result.findings.map(f => f.ruleId)).toEqual(['SEC-005', 'SEC-006', 'SEC-013', 'SEC-014']);
    expect(result.findings.find(f => f.ruleId === 'SEC-013')).toMatchObject({ severity: 'MEDIUM', evidenceConfidence: 'HIGH', riskConfidence: 'MEDIUM', evidenceIds: [id(6)] });
    expect(result.findings.find(f => f.ruleId === 'SEC-014')).toMatchObject({ severity: 'MEDIUM', evidenceConfidence: 'HIGH', riskConfidence: 'LOW', evidenceIds: [id(4), id(5)] });
    expect(validateScanResult(result, evidence)).toBe(true);
    expect(validateScanResult({ ...result, evaluations: result.evaluations.slice(0, 6) }, evidence)).toBe(false);
  });
  it('preserves the semantic six-rule results when only new facts change', () => {
    const { evidence, coverage, findingIds } = inputs(); const before = evaluateScan(context, evidence, coverage, findingIds);
    const changed = evidence.map(item => item.kind === 'storage' ? { ...item, facts: { ...item.facts, credentialClasses: [], credentialStatus: 'PARTIAL' as const } } : item.kind === 'csp-inline' ? { ...item, facts: { ...item.facts, declarationObserved: false, effect: 'UNKNOWN' as const, modifiers: [] } } : item);
    coverage['SEC-013'].status = 'PARTIAL'; coverage['SEC-014'].status = 'PARTIAL';
    const after = evaluateScan(context, changed, coverage, findingIds);
    const legacy = (result: typeof before) => ({ evaluations: result.evaluations.filter(e => !['SEC-013', 'SEC-014'].includes(e.ruleId)), findings: result.findings.filter(f => !['SEC-013', 'SEC-014'].includes(f.ruleId)) });
    expect(legacy(after)).toEqual(legacy(before));
    expect(after.evaluations.slice(-2).map(e => e.status)).toEqual(['NOT_EVALUATED', 'NOT_EVALUATED']);
  });
  it('does not pass missing credential summaries, partial negatives, or duplicated areas', () => {
    const { evidence, coverage, findingIds } = inputs();
    const old = evidence.filter(e => e.kind === 'storage').map(e => ({ ...e, facts: { area: e.facts.area, jwtLike: e.facts.jwtLike } }));
    expect(evaluateScan(context, old, coverage, findingIds).evaluations.find(e => e.ruleId === 'SEC-014')?.status).toBe('NOT_EVALUATED');
    const clean = old.map(e => ({ ...e, facts: { ...e.facts, credentialClasses: [], credentialStatus: 'COMPLETE' as const } }));
    expect(evaluateScan(context, clean, coverage, findingIds).evaluations.find(e => e.ruleId === 'SEC-014')?.status).toBe('PASSED');
    expect(evaluateScan(context, [clean[0]!, { ...clean[0]!, evidenceId: id(99) }], coverage, findingIds).evaluations.find(e => e.ruleId === 'SEC-014')?.status).toBe('NOT_EVALUATED');
  });
  it.each(['en-US', 'pt-BR'] as const)('renders minimized facts, correct confidences and deterministic fallback in %s', locale => {
    const { evidence, coverage, findingIds } = inputs(); const result = evaluateScan(context, evidence, coverage, findingIds);
    const text = renderToStaticMarkup(<Results state={{ phase: 'COMPLETE', result, evidence }} locale={locale} />);
    expect(text).toContain(locale === 'en-US' ? 'Potential sensitive credentials in Web Storage' : 'Possíveis credenciais sensíveis em Web Storage');
    expect(text).toContain(locale === 'en-US' ? 'Possible password' : 'Possível senha');
    expect(text).toContain(locale === 'en-US' ? 'Script elements' : 'Elementos script');
    expect(text).toContain(locale === 'en-US' ? 'Broad unsafe-inline authorization neutralized by a nonce or hash source' : 'Autorização ampla por unsafe-inline neutralizada por fonte nonce ou hash');
    expect(text).toContain(locale === 'en-US' ? 'Loading the packaged local knowledge index' : 'Carregando o índice de conhecimento local');
    expect(text).not.toMatch(/PASSWORD_CANDIDATE|CLIENT_SECRET_CANDIDATE|ALLOWS_UNSAFE_INLINE/);
    expect(text).toContain(locale === 'en-US' ? 'risk interpretation low' : 'interpretação do risco baixa');
  });
});
