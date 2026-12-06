import { describe, expect, it } from 'vitest';
import { parsePanelState } from '../../src/sidepanel/protocol';
import { completeState } from '../fixtures/scan';

describe('final result delivery', () => {
  it('accepts a validated final result with exactly four evaluations and sanitized evidence', () => {
    const state = completeState();
    expect(parsePanelState(state)).toEqual(state);
  });
  it('rejects the retired partial result and missing or duplicate evaluations', () => {
    expect(parsePanelState({ phase: 'COMPLETE', evaluation: 'FAILED', coverage: 'COMPLETE' })).toBeNull();
    const state = completeState();
    expect(parsePanelState({ ...state, result: { ...state.result, evaluations: state.result.evaluations.slice(1) } })).toBeNull();
    expect(parsePanelState({ ...state, result: { ...state.result, evaluations: [state.result.evaluations[0], ...state.result.evaluations.slice(0, 3)] } })).toBeNull();
  });
  it('rejects raw values, foreign evidence and oversized messages', () => {
    const state = completeState();
    expect(parsePanelState({ ...state, token: 'SYNTHETIC_SECRET' })).toBeNull();
    expect(parsePanelState({ ...state, evidence: state.evidence.map(item => ({ ...item, value: 'SYNTHETIC_SECRET' })) })).toBeNull();
    expect(parsePanelState({ ...state, evidence: state.evidence.map(item => ({ ...item, documentId: item.scanId })) })).toBeNull();
    expect(parsePanelState({ phase: 'ERROR', reason: 'x'.repeat(1024 * 1024) })).toBeNull();
  });
});
