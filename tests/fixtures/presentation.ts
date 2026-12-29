import type { Coverage } from '../../src/contracts/scan';
import { evaluateScan, v1RuleIds, type V1RuleId } from '../../src/security/scanner';
import { completeState } from './scan';

export function mixedPresentationState() {
  const state = completeState();
  const base = state.evidence[0]!;
  state.evidence.push(
    { ...base, evidenceId: '00000000-0000-4000-8000-000000000040', kind: 'resource', source: 'resource', facts: { scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' } },
    { ...base, evidenceId: '00000000-0000-4000-8000-000000000041', kind: 'meta', source: 'meta', facts: { cspPresent: true, scriptPolicy: 'BLOCKS_UNSAFE_EVAL' } },
  );
  const coverage = Object.fromEntries(state.result.evaluations.map(item => [item.ruleId, item.coverage])) as Record<V1RuleId, Coverage>;
  const ids = Object.fromEntries(v1RuleIds.map((ruleId, index) => [ruleId, `00000000-0000-4000-8000-${String(index + 50).padStart(12, '0')}`])) as Record<V1RuleId, string>;
  state.result = evaluateScan(state.result.context, state.evidence, coverage, ids);
  return state;
}
