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
