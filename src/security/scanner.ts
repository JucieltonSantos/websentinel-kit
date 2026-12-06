import { validateScanResult, type Finding, type ScanResult } from '../contracts/results';
import { type Coverage, type Evidence, type RuleEvaluation, type ScanContext } from '../contracts/scan';
import type { ResourceObservation } from '../collectors/resources';
import { evaluateStorage } from './storage';
import { evaluateIntegrity, evaluateMixedContent } from './resources';
import { recommendations } from './recommendations';

export const v1RuleIds = ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010'] as const;
export type V1RuleId = typeof v1RuleIds[number];

// Pure evaluation: callers supply trusted context, sanitized evidence and IDs.
export function evaluateScan(context: ScanContext, evidence: Evidence[], coverage: Record<V1RuleId, Coverage>, findingIds: Record<V1RuleId, string>): ScanResult {
  if (evidence.some(item => item.scanId !== context.scanId || item.documentId !== context.documentId)) throw new Error('Evidence context mismatch');
  const resources = evidence.filter((item): item is Extract<Evidence, { kind: 'resource' }> => item.kind === 'resource' && item.facts.state === 'REFERENCED');
  const resourceFacts: ResourceObservation = {
    resources: resources.map(item => ({ ...item.facts, state: 'REFERENCED' })),
    resourceCoverage: coverage['SEC-009'].status, scriptCoverage: coverage['SEC-010'].status,
  };
  const scheme = context.origin?.startsWith('https:') ? 'https' : context.origin?.startsWith('http:') ? 'http' : undefined;
  const findings: Finding[] = [];
  const evaluations: RuleEvaluation[] = v1RuleIds.map(ruleId => {
    const storageRule = ruleId === 'SEC-005' || ruleId === 'SEC-006';
    const area = ruleId === 'SEC-005' ? 'localStorage' : 'sessionStorage';
    const items = storageRule ? evidence.filter((item): item is Extract<Evidence, { kind: 'storage' }> => item.kind === 'storage' && item.facts.area === area) : ruleId === 'SEC-009' ? resources : resources.filter(item => item.facts.external && item.facts.hasIntegrity !== undefined);
    const positive = items.filter(item => {
      if (item.kind === 'storage') return item.facts.jwtLike;
      return ruleId === 'SEC-009' ? item.facts.scheme === 'http' : item.facts.hasIntegrity === false;
    });
    let status: RuleEvaluation['status'];
    if (storageRule) {
      status = items.length && coverage[ruleId].status !== 'UNAVAILABLE'
        ? evaluateStorage({ status: coverage[ruleId].status, jwtLike: positive.length > 0 })
        : 'NOT_EVALUATED';
    } else {
      status = ruleId === 'SEC-009' ? evaluateMixedContent(scheme, resourceFacts) : evaluateIntegrity(resourceFacts);
    }
    const reason = status === 'FAILED' ? recommendations[ruleId].evidence : status === 'PASSED' ? 'No rule condition observed in the available complete snapshot.' : status === 'NOT_APPLICABLE' ? 'Rule applicability was checked and no applicable context or script was observed.' : 'Insufficient evidence or coverage; this does not establish safety.';
    if (status === 'FAILED') findings.push({ findingId: findingIds[ruleId], ruleId, scanId: context.scanId, evidenceIds: positive.map(item => item.evidenceId), severity: ruleId === 'SEC-010' ? 'LOW' : 'MEDIUM', evidenceConfidence: 'HIGH', riskConfidence: storageRule ? 'LOW' : 'MEDIUM', technicalJustification: recommendations[ruleId].risk, remediationId: ruleId });
    return { ruleId, scanId: context.scanId, status, evidenceIds: items.map(item => item.evidenceId), findingIds: status === 'FAILED' ? [findingIds[ruleId]] : [], coverage: coverage[ruleId], reason };
  });
  const result: ScanResult = { context: { ...context, phase: 'COMPLETED' }, status: 'COMPLETED', incomplete: Object.values(coverage).some(item => item.status !== 'COMPLETE'), evaluations, findings, correlations: [], coverage: v1RuleIds.map(rule => coverage[rule]), limitations: ['Momentary observations, not an atomic snapshot or continuous monitoring.', ...new Set(Object.values(coverage).flatMap(item => item.limits))] };
  if (!validateScanResult(result, evidence)) throw new Error('Invalid scan result');
  return result;
}
