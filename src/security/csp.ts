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

// A permissive declaration in one meta policy is not the document's combined policy.
export function evaluateUnsafeInline(
  contexts: import('../contracts/scan').InlineContext[],
  coverage: 'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE',
): RuleEvaluation['status'] {
  if (contexts.some(context => context.declarationObserved && context.effect === 'ALLOWS_UNSAFE_INLINE')) return 'FAILED';
  if (coverage !== 'COMPLETE' || contexts.length !== 2 || new Set(contexts.map(context => context.context)).size !== 2 || contexts.some(context => context.effect === 'UNKNOWN')) return 'NOT_EVALUATED';
  return 'PASSED';
}

// Delivery-channel validation only; this says nothing about other framing defenses.
export function evaluateFrameAncestors(
  facts: import('../contracts/scan').FrameAncestorSummary | undefined,
  coverage = facts?.status ?? 'UNAVAILABLE',
): RuleEvaluation['status'] {
  if (facts?.declarationObserved && facts.status !== 'UNAVAILABLE' && coverage !== 'UNAVAILABLE') return 'FAILED';
  if (!facts || facts.status !== 'COMPLETE' || coverage !== 'COMPLETE') return 'NOT_EVALUATED';
  return facts.metaObserved ? 'PASSED' : 'NOT_APPLICABLE';
}
