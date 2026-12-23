import type { Coverage, Evidence, ScanContext } from '../../src/contracts/scan';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../../src/security/scanner';
import type { CompleteState } from '../../src/sidepanel/protocol';

export function completeState(): CompleteState {
  const id = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
  const context: ScanContext = { scanId: id(1), tabId: 1, frameId: 0, documentId: id(2), navigationId: id(3), origin: 'https://page.test', startedAt: '2026-12-06T12:00:00.000Z', phase: 'COLLECTING' };
  const evidence: Evidence[] = [{ evidenceId: id(4), scanId: context.scanId, documentId: context.documentId!, observedAt: context.startedAt, kind: 'storage', source: 'storage', facts: { area: 'localStorage', jwtLike: true }, limitations: [] }];
  const cov = (source: Coverage['source']): Coverage => ({ source, status: 'COMPLETE', reason: 'Observed snapshot', limits: [] });
  const coverage = { 'SEC-005': cov('storage'), 'SEC-006': cov('storage'), 'SEC-009': cov('resource'), 'SEC-010': cov('resource'), 'SEC-002': cov('meta'), 'SEC-015': cov('form'), 'SEC-013': cov('meta'), 'SEC-014': cov('storage'), 'SEC-011': cov('meta'), 'SEC-012': cov('resource') };
  coverage['SEC-006'].status = 'UNAVAILABLE';
  const findingIds = Object.fromEntries(v1RuleIds.map((rule, index) => [rule, id(index + 5)])) as Record<V1RuleId, string>;
  return { phase: 'COMPLETE', result: evaluateScan(context, evidence, coverage, findingIds), evidence };
}
