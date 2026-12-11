import type { Evidence, RuleEvaluation } from '../contracts/scan';

export type CspMetaPolicy = Extract<Evidence, { kind: 'meta' }>;

export function evaluateUnsafeEval(
  policies: CspMetaPolicy[],
  coverage: 'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE',
): RuleEvaluation['status'] {
  const observed = policies.filter(policy => policy.facts.cspPresent);
  if (observed.some(policy => policy.facts.scriptPolicy === 'ALLOWS_UNSAFE_EVAL')) return 'FAILED';
  if (coverage !== 'COMPLETE' || observed.length === 0 || observed.some(policy => policy.facts.scriptPolicy !== 'BLOCKS_UNSAFE_EVAL')) return 'NOT_EVALUATED';
  return 'PASSED';
}
