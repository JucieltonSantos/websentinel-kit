import type { ResourceObservation } from '../collectors/resources';
import { validateScanResult, type Finding, type ScanResult } from '../contracts/results';
import { type Coverage, type Evidence, type RuleEvaluation, type ScanContext } from '../contracts/scan';
import { evaluateFrameAncestors, evaluateUnsafeEval, evaluateUnsafeInline } from './csp';
import { evaluateFormSubmission } from './forms';
import { recommendations } from './recommendations';
import { evaluateInvalidIntegrity, evaluateIntegrity, evaluateMixedContent } from './resources';
import { evaluateStorage, evaluateCredentials } from './storage';

export const v1RuleIds = ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015', 'SEC-013', 'SEC-014', 'SEC-011', 'SEC-012'] as const;
export type V1RuleId = typeof v1RuleIds[number];

function pageScheme(context: ScanContext): 'http' | 'https' | undefined {
  if (context.origin?.startsWith('https:')) return 'https';
  if (context.origin?.startsWith('http:')) return 'http';
  return undefined;
}

function evidenceForRule(ruleId: V1RuleId, evidence: Evidence[], resources: Extract<Evidence, { kind: 'resource' }>[]): Evidence[] {
  switch (ruleId) {
    case 'SEC-011': return evidence.filter(item => item.kind === 'csp-frame-ancestors');
    case 'SEC-012': return evidence.filter(item => item.kind === 'sri-validation');
    case 'SEC-013': return evidence.filter(item => item.kind === 'csp-inline');
    case 'SEC-014': return evidence.filter(item => item.kind === 'storage');
    case 'SEC-002': return evidence.filter((item): item is Extract<Evidence, { kind: 'meta' }> => item.kind === 'meta');
    case 'SEC-005': return evidence.filter((item): item is Extract<Evidence, { kind: 'storage' }> => item.kind === 'storage' && item.facts.area === 'localStorage');
    case 'SEC-006': return evidence.filter((item): item is Extract<Evidence, { kind: 'storage' }> => item.kind === 'storage' && item.facts.area === 'sessionStorage');
    case 'SEC-009': return resources;
    case 'SEC-010': return resources.filter(item => item.facts.external && item.facts.hasIntegrity !== undefined);
    case 'SEC-015': return evidence.filter((item): item is Extract<Evidence, { kind: 'form' }> => item.kind === 'form');
  }
}

function positiveEvidence(ruleId: V1RuleId, items: Evidence[]): Evidence[] {
  return items.filter(item => {
    switch (ruleId) {
      case 'SEC-011': return item.kind === 'csp-frame-ancestors' && item.facts.declarationObserved;
      case 'SEC-012': return item.kind === 'sri-validation' && item.facts.invalidObserved;
      case 'SEC-013': return item.kind === 'csp-inline' && item.facts.declarationObserved && item.facts.effect === 'ALLOWS_UNSAFE_INLINE';
      case 'SEC-014': return item.kind === 'storage' && (item.facts.credentialClasses?.length ?? 0) > 0;
      case 'SEC-002': return item.kind === 'meta' && item.facts.cspPresent && item.facts.scriptPolicy === 'ALLOWS_UNSAFE_EVAL';
      case 'SEC-005':
      case 'SEC-006': return item.kind === 'storage' && item.facts.jwtLike;
      case 'SEC-009': return item.kind === 'resource' && item.facts.scheme === 'http';
      case 'SEC-010': return item.kind === 'resource' && item.facts.hasIntegrity === false;
      case 'SEC-015': return item.kind === 'form' && item.facts.scheme === 'http';
    }
  });
}

function evaluateRule(
  ruleId: V1RuleId,
  items: Evidence[],
  positives: Evidence[],
  context: ScanContext,
  resourceFacts: ResourceObservation,
  coverage: Coverage,
): RuleEvaluation['status'] {
  switch (ruleId) {
    case 'SEC-011': return evaluateFrameAncestors(items.length === 1 && items[0]?.kind === 'csp-frame-ancestors' ? items[0].facts : undefined, coverage.status);
    case 'SEC-012': return evaluateInvalidIntegrity(items.length === 1 && items[0]?.kind === 'sri-validation' ? items[0].facts : undefined, coverage.status);
    case 'SEC-013': return evaluateUnsafeInline(items.filter(item => item.kind === 'csp-inline').map(item => item.facts), coverage.status);
    case 'SEC-014': {
      const areas = items.filter((item): item is Extract<Evidence, { kind: 'storage' }> => item.kind === 'storage' && item.facts.credentialClasses !== undefined && item.facts.credentialStatus !== undefined);
      if (!positives.length && new Set(areas.map(item => item.facts.area)).size !== 2) return 'NOT_EVALUATED';
      return evaluateCredentials(areas.map(item => ({ credentialClasses: item.facts.credentialClasses!, credentialStatus: item.facts.credentialStatus! })), coverage.status);
    }
    case 'SEC-002': return evaluateUnsafeEval(items.filter((item): item is Extract<Evidence, { kind: 'meta' }> => item.kind === 'meta'), coverage.status);
    case 'SEC-005':
    case 'SEC-006': return items.length && coverage.status !== 'UNAVAILABLE'
      ? evaluateStorage({ status: coverage.status, jwtLike: positives.length > 0 })
      : 'NOT_EVALUATED';
    case 'SEC-009': return evaluateMixedContent(pageScheme(context), resourceFacts);
    case 'SEC-010': return evaluateIntegrity(resourceFacts);
    case 'SEC-015': return evaluateFormSubmission(pageScheme(context), items.filter((item): item is Extract<Evidence, { kind: 'form' }> => item.kind === 'form').map(item => item.facts), coverage.status);
  }
}

function evaluationReason(ruleId: V1RuleId, status: RuleEvaluation['status']): string {
  if (status === 'FAILED') return recommendations[ruleId].evidence;
  if (status === 'PASSED') return 'No rule condition observed in the available complete snapshot.';
  if (status === 'NOT_APPLICABLE') {
    if (ruleId === 'SEC-015') return 'No applicable HTTPS form destination was observed.';
    return 'Rule applicability was checked and no applicable context or script was observed.';
  }
  if (ruleId === 'SEC-013') return 'No complete applicable CSP meta inline context could be determined.';
  if (ruleId === 'SEC-002') return 'No applicable CSP meta source list could be determined.';
  return 'Insufficient evidence or coverage; this does not establish safety.';
}

function createFinding(ruleId: V1RuleId, context: ScanContext, findingId: string, evidenceIds: string[]): Finding {
  return {
    findingId, ruleId, scanId: context.scanId, evidenceIds,
    severity: ['SEC-010', 'SEC-012'].includes(ruleId) ? 'LOW' : 'MEDIUM', evidenceConfidence: 'HIGH',
    riskConfidence: ruleId === 'SEC-005' || ruleId === 'SEC-006' || ruleId === 'SEC-014' || ruleId === 'SEC-011' || ruleId === 'SEC-012' ? 'LOW' : 'MEDIUM',
    technicalJustification: recommendations[ruleId].risk, remediationId: ruleId,
  };
}

// Pure evaluation: callers supply trusted context, sanitized evidence and IDs.
export function evaluateScan(context: ScanContext, evidence: Evidence[], coverage: Record<V1RuleId, Coverage>, findingIds: Record<V1RuleId, string>): ScanResult {
  if (evidence.some(item => item.scanId !== context.scanId || item.documentId !== context.documentId)) throw new Error('Evidence context mismatch');
  const resources = evidence.filter((item): item is Extract<Evidence, { kind: 'resource' }> => item.kind === 'resource' && item.facts.state === 'REFERENCED');
  const resourceFacts: ResourceObservation = {
    resources: resources.map(item => ({ ...item.facts, state: 'REFERENCED' })),
    resourceCoverage: coverage['SEC-009'].status, scriptCoverage: coverage['SEC-010'].status,
    integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'UNAVAILABLE' },
  };
  const findings: Finding[] = [];
  const evaluations: RuleEvaluation[] = v1RuleIds.map(ruleId => {
    const items = evidenceForRule(ruleId, evidence, resources.filter((item): item is Extract<Evidence, { kind: 'resource' }> => item.kind === 'resource'));
    const positives = positiveEvidence(ruleId, items);
    const status = evaluateRule(ruleId, items, positives, context, resourceFacts, coverage[ruleId]);
    if (status === 'FAILED') findings.push(createFinding(ruleId, context, findingIds[ruleId], positives.map(item => item.evidenceId)));
    return {
      ruleId, scanId: context.scanId, status, evidenceIds: items.map(item => item.evidenceId),
      findingIds: status === 'FAILED' ? [findingIds[ruleId]] : [], coverage: coverage[ruleId], reason: evaluationReason(ruleId, status),
    };
  });
  const result: ScanResult = {
    context: { ...context, phase: 'COMPLETED' }, status: 'COMPLETED',
    incomplete: Object.values(coverage).some(item => item.status !== 'COMPLETE'),
    evaluations, findings, correlations: [], coverage: v1RuleIds.map(rule => coverage[rule]),
    limitations: ['Momentary observations, not an atomic snapshot or continuous monitoring.', ...new Set(Object.values(coverage).flatMap(item => item.limits))],
  };
  if (!validateScanResult(result, evidence)) throw new Error('Invalid scan result');
  return result;
}