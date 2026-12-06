import type { PartialResult } from '../collectors/partial-result';

type CompleteResult = Extract<PartialResult, { phase: 'COMPLETE' }>;
export type ViewState = { current: PartialResult; previous?: CompleteResult };

export function updateViewState(state: ViewState, next: PartialResult, replayed = false): ViewState {
  // The initial port snapshot may replay a scan started before disconnection.
  // Only a subsequent SCANNING broadcast signals a new toolbar action.
  if (state.current.phase === 'INTERRUPTED' && (replayed || next.phase === 'IDLE' || next.phase === 'COMPLETE')) return state;
  if (next.phase === 'INTERRUPTED' && next.reason === 'CONNECTION_LOST') {
    const previous = state.current.phase === 'COMPLETE' ? state.current : state.previous;
    return previous ? { current: next, previous } : { current: next };
  }
  return { current: next };
}
