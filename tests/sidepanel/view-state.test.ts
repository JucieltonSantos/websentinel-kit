import { describe, expect, it } from 'vitest';
import { updateViewState } from '../../src/sidepanel/view-state';

const complete = { phase: 'COMPLETE', evaluation: 'FAILED', coverage: 'COMPLETE' } as const;
const lost = { phase: 'INTERRUPTED', reason: 'CONNECTION_LOST' } as const;

describe('panel view state', () => {
  it('keeps a completed snapshot explicitly separate from the interrupted state', () => {
    expect(updateViewState({ current: complete }, lost)).toEqual({ current: lost, previous: complete });
  });
  it('does not turn an unfinished analysis into a snapshot', () => {
    expect(updateViewState({ current: { phase: 'SCANNING' } }, lost)).toEqual({ current: lost });
  });
  it('does not restore the snapshot as current when an idle worker reconnects', () => {
    expect(updateViewState({ current: lost, previous: complete }, { phase: 'IDLE' })).toEqual({ current: lost, previous: complete });
  });
  it('does not restore a completed result after a connection loss or context change', () => {
    for (const state of [
      { current: lost, previous: complete },
      { current: { phase: 'INTERRUPTED', reason: 'TAB_CHANGED' } } as const,
    ]) {
      expect(updateViewState(state, complete)).toEqual(state);
    }
  });
  it('accepts a new result only after a new analysis starts following interruption', () => {
    const scanning = updateViewState({ current: lost, previous: complete }, { phase: 'SCANNING' });
    expect(updateViewState(scanning, complete)).toEqual({ current: complete });
  });
  it('does not treat a replayed scanning snapshot on reconnection as a new user action', () => {
    const state = { current: lost, previous: complete };
    expect(updateViewState(state, { phase: 'SCANNING' }, true)).toEqual(state);
  });
  it('clears the snapshot on a new analysis or other interruption', () => {
    const state = { current: lost, previous: complete };
    expect(updateViewState(state, { phase: 'SCANNING' })).toEqual({ current: { phase: 'SCANNING' } });
    expect(updateViewState(state, { phase: 'INTERRUPTED', reason: 'NAVIGATION' })).toEqual({ current: { phase: 'INTERRUPTED', reason: 'NAVIGATION' } });
  });
  it('does not retain a snapshot when the context changes while disconnected', () => {
    expect(updateViewState({ current: lost, previous: complete }, { phase: 'INTERRUPTED', reason: 'TAB_CHANGED' })).toEqual({ current: { phase: 'INTERRUPTED', reason: 'TAB_CHANGED' } });
  });
});
