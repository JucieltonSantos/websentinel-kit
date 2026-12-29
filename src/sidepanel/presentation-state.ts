import type { SeverityFilter, StatusFilter } from './presentation';

export type PresentationTab = 'overview' | 'details';
export type PresentationState = {
  scanId: string;
  activeTab: PresentationTab;
  severityFilter: SeverityFilter;
  statusFilter: StatusFilter;
  expandedRuleIds: Set<string>;
};
export type PresentationAction =
  | { type: 'scan'; scanId: string }
  | { type: 'tab'; tab: PresentationTab }
  | { type: 'severity'; severity: SeverityFilter }
  | { type: 'status'; status: StatusFilter }
  | { type: 'clear' }
  | { type: 'select' | 'toggle'; ruleId: string }
  | { type: 'bulk'; ruleIds: readonly string[]; expanded: boolean };

export function createPresentationState(scanId: string): PresentationState {
  return { scanId, activeTab: 'overview', severityFilter: 'ALL', statusFilter: 'ALL', expandedRuleIds: new Set() };
}

export function updatePresentationState(state: PresentationState, action: PresentationAction, knownRuleIds: readonly string[]): PresentationState {
  switch (action.type) {
    case 'scan': return action.scanId === state.scanId ? state : createPresentationState(action.scanId);
    case 'tab': return { ...state, activeTab: action.tab };
    case 'severity': return { ...state, severityFilter: action.severity };
    case 'status': return { ...state, statusFilter: action.status };
    case 'clear': return { ...state, severityFilter: 'ALL', statusFilter: 'ALL' };
    case 'select': return knownRuleIds.includes(action.ruleId) ? { ...state, activeTab: 'details', severityFilter: 'ALL', statusFilter: 'ALL', expandedRuleIds: new Set([action.ruleId]) } : state;
    case 'toggle': {
      if (!knownRuleIds.includes(action.ruleId)) return state;
      const expandedRuleIds = new Set(state.expandedRuleIds);
      if (expandedRuleIds.has(action.ruleId)) expandedRuleIds.delete(action.ruleId);
      else expandedRuleIds.add(action.ruleId);
      return { ...state, expandedRuleIds };
    }
    case 'bulk': {
      const expandedRuleIds = new Set(state.expandedRuleIds);
      for (const ruleId of action.ruleIds) {
        if (!knownRuleIds.includes(ruleId)) continue;
        if (action.expanded) expandedRuleIds.add(ruleId);
        else expandedRuleIds.delete(ruleId);
      }
      return { ...state, expandedRuleIds };
    }
  }
}
