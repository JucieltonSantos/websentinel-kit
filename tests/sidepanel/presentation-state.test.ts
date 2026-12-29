import { describe, expect, it } from 'vitest';
import { createPresentationState, updatePresentationState } from '../../src/sidepanel/presentation-state';
const rules = ['SEC-005', 'SEC-009', 'SEC-010'] as const;
const initial = () => createPresentationState('scan-a');

describe('presentation state', () => {
  it('starts in overview with all filters and no expanded cards', () => {
    expect(initial()).toEqual({ scanId: 'scan-a', activeTab: 'overview', severityFilter: 'ALL', statusFilter: 'ALL', expandedRuleIds: new Set() });
  });
  it('keeps independent expansion across tab and filter changes', () => {
    let state = updatePresentationState(initial(), { type: 'toggle', ruleId: 'SEC-005' }, rules);
    state = updatePresentationState(state, { type: 'tab', tab: 'details' }, rules);
    state = updatePresentationState(state, { type: 'severity', severity: 'LOW' }, rules);
    state = updatePresentationState(state, { type: 'status', status: 'FAILED' }, rules);
    expect(state.expandedRuleIds).toEqual(new Set(['SEC-005']));
    expect(state.severityFilter).toBe('LOW'); expect(state.statusFilter).toBe('FAILED');
  });
  it('toggles cards independently without mutating the old state', () => {
    const first = updatePresentationState(initial(), { type: 'toggle', ruleId: 'SEC-005' }, rules);
    const second = updatePresentationState(first, { type: 'toggle', ruleId: 'SEC-009' }, rules);
    const third = updatePresentationState(second, { type: 'toggle', ruleId: 'SEC-005' }, rules);
    expect(first.expandedRuleIds).toEqual(new Set(['SEC-005']));
    expect(second.expandedRuleIds).toEqual(new Set(['SEC-005', 'SEC-009']));
    expect(third.expandedRuleIds).toEqual(new Set(['SEC-009']));
  });
  it('expands and collapses only visible known cards', () => {
    let state = updatePresentationState(initial(), { type: 'toggle', ruleId: 'SEC-005' }, rules);
    state = updatePresentationState(state, { type: 'bulk', ruleIds: ['SEC-010', 'SEC-999'], expanded: true }, rules);
    expect(state.expandedRuleIds).toEqual(new Set(['SEC-005', 'SEC-010']));
    state = updatePresentationState(state, { type: 'bulk', ruleIds: ['SEC-010'], expanded: false }, rules);
    expect(state.expandedRuleIds).toEqual(new Set(['SEC-005']));
  });
  it('opens only the selected finding and clears filters', () => {
    let state = updatePresentationState(initial(), { type: 'toggle', ruleId: 'SEC-005' }, rules);
    state = updatePresentationState(state, { type: 'severity', severity: 'LOW' }, rules);
    state = updatePresentationState(state, { type: 'select', ruleId: 'SEC-009' }, rules);
    expect(state).toEqual({ ...initial(), activeTab: 'details', expandedRuleIds: new Set(['SEC-009']) });
  });
  it('clears filters without losing expansion', () => {
    let state = updatePresentationState(initial(), { type: 'toggle', ruleId: 'SEC-005' }, rules);
    state = updatePresentationState(state, { type: 'severity', severity: 'LOW' }, rules);
    expect(updatePresentationState(state, { type: 'clear' }, rules)).toEqual({ ...initial(), expandedRuleIds: new Set(['SEC-005']) });
  });
  it('resets only for a different accepted scan', () => {
    const state = updatePresentationState(initial(), { type: 'select', ruleId: 'SEC-009' }, rules);
    expect(updatePresentationState(state, { type: 'scan', scanId: 'scan-a' }, rules)).toBe(state);
    expect(updatePresentationState(state, { type: 'scan', scanId: 'scan-b' }, rules)).toEqual(createPresentationState('scan-b'));
  });
  it('ignores unknown targets', () => {
    const state = initial();
    expect(updatePresentationState(state, { type: 'toggle', ruleId: 'SEC-999' }, rules)).toBe(state);
    expect(updatePresentationState(state, { type: 'select', ruleId: 'SEC-999' }, rules)).toBe(state);
  });
});
