import type { ResourceObservation } from '../collectors/resources';
import type { RuleEvaluation } from '../contracts/scan';

export function evaluateMixedContent(scheme: 'http' | 'https' | undefined, facts: ResourceObservation): RuleEvaluation['status'] {
  if (scheme === 'http') return 'NOT_APPLICABLE';
  if (scheme !== 'https' || facts.resourceCoverage === 'UNAVAILABLE') return 'NOT_EVALUATED';
  if (facts.resources.some(item => item.scheme === 'http')) return 'FAILED';
  return facts.resourceCoverage === 'COMPLETE' ? 'PASSED' : 'NOT_EVALUATED';
}
export function evaluateIntegrity(facts: ResourceObservation): RuleEvaluation['status'] {
  if (facts.scriptCoverage === 'UNAVAILABLE') return 'NOT_EVALUATED';
  const applicable = facts.resources.filter(item => item.external && item.hasIntegrity !== undefined);
  if (applicable.some(item => item.hasIntegrity === false)) return 'FAILED';
  if (facts.scriptCoverage !== 'COMPLETE') return 'NOT_EVALUATED';
  return applicable.length ? 'PASSED' : 'NOT_APPLICABLE';
}

// Existence of structural candidates only, never digest/content correspondence.
export function evaluateInvalidIntegrity(
  facts: import('../contracts/scan').SRIValidationSummary | undefined,
  coverage = facts?.status ?? 'UNAVAILABLE',
): RuleEvaluation['status'] {
  if (facts?.invalidObserved && facts.status !== 'UNAVAILABLE' && coverage !== 'UNAVAILABLE') return 'FAILED';
  if (!facts || facts.status !== 'COMPLETE' || coverage !== 'COMPLETE') return 'NOT_EVALUATED';
  return facts.applicableObserved ? 'PASSED' : 'NOT_APPLICABLE';
}
