import { describe, expect, it } from 'vitest';
import { parsePanelCommand, parsePanelState } from '../../src/sidepanel/protocol';
import { completeState } from '../fixtures/scan';

describe('final result delivery', () => {
  it('accepts metadata-free consent state and a one-time request-only authorization command', () => {
    const requestId = 'c0a80123-4567-489a-bcde-1234567890ab';
    expect(parsePanelState({ phase: 'CONSENT_PREPARING' })).toEqual({ phase: 'CONSENT_PREPARING' });
    expect(parsePanelState({ phase: 'CONSENT_PENDING', requestId })).toEqual({ phase: 'CONSENT_PENDING', requestId });
    expect(parsePanelCommand({ type: 'AUTHORIZE_SCAN', requestId })).toEqual({ type: 'AUTHORIZE_SCAN', requestId });
  });
  it('rejects authorization messages that attempt to provide target identity or malformed request IDs', () => {
    const requestId = 'c0a80123-4567-489a-bcde-1234567890ab';
    expect(parsePanelCommand({ type: 'AUTHORIZE_SCAN', requestId, tabId: 7 })).toBeNull();
    expect(parsePanelCommand({ type: 'AUTHORIZE_SCAN', requestId, documentId: 'native-document' })).toBeNull();
    expect(parsePanelCommand({ type: 'AUTHORIZE_SCAN', requestId: 'old-request' })).toBeNull();
  });
  it('accepts a validated final result with exactly eight evaluations and sanitized evidence', () => {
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
