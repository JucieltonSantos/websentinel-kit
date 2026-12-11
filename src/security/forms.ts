import type { Evidence, RuleEvaluation } from '../contracts/scan';

export type FormTarget = Extract<Evidence, { kind: 'form' }>['facts'];

export function evaluateFormSubmission(
  pageScheme: 'http' | 'https' | undefined,
  targets: FormTarget[],
  coverage: 'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE',
): RuleEvaluation['status'] {
  if (pageScheme !== 'https') return 'NOT_APPLICABLE';
  if (targets.some(target => target.scheme === 'http')) return 'FAILED';
  if (coverage !== 'COMPLETE') return 'NOT_EVALUATED';
  if (targets.length === 0) return 'NOT_APPLICABLE';
  return 'PASSED';
}
