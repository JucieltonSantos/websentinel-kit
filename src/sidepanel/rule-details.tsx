import type { ReactNode } from 'react';
import { dictionaries, recommendation, type Locale } from '../i18n/dictionaries';
import type { V1RuleId } from '../security/scanner';
import type { RulePresentation } from './presentation';

type Props = {
  rules: readonly RulePresentation[];
  visibleRuleIds: ReadonlySet<string>;
  expandedRuleIds: ReadonlySet<string>;
  locale: Locale;
  onToggle: (ruleId: string) => void;
  onBulk: (expanded: boolean) => void;
  renderBody: (rule: RulePresentation) => ReactNode;
};

export function RuleDetails({ rules, visibleRuleIds, expandedRuleIds, locale, onToggle, onBulk, renderBody }: Props) {
  const t = dictionaries[locale];
  return <>
    <div className="details-toolbar">
      <p className="muted">{t.visibleChecks}: <strong>{visibleRuleIds.size} / {rules.length}</strong></p>
      <div className="bulk-controls">
        <button type="button" disabled={visibleRuleIds.size === 0} onClick={() => onBulk(true)}>{t.expandVisible}</button>
        <button type="button" disabled={visibleRuleIds.size === 0} onClick={() => onBulk(false)}>{t.collapseVisible}</button>
      </div>
    </div>
    {visibleRuleIds.size === 0 && <p role="status">{t.noMatchingChecks}</p>}
    <div className="evaluations">{rules.map(rule => {
      const expanded = expandedRuleIds.has(rule.ruleId);
      return <details className="rule" key={rule.ruleId} data-rule-id={rule.ruleId} hidden={!visibleRuleIds.has(rule.ruleId)} open={expanded}>
        <summary id={`rule-${rule.ruleId}`} aria-expanded={expanded} aria-controls={`body-${rule.ruleId}`} onClick={event => { event.preventDefault(); onToggle(rule.ruleId); }}>
          <span className="rule-header-meta"><strong>{rule.ruleId}</strong><span className={`badge ${rule.evaluation.status.toLowerCase()}`}>{t[rule.evaluation.status]}</span>{rule.severity && <span className={`severity-label severity-${rule.severity.toLowerCase()}`}>{t[rule.severity]}</span>}</span>
          <span className="rule-title">{recommendation(locale, rule.ruleId as V1RuleId).title}</span>
        </summary>
        <div className="rule-body" id={`body-${rule.ruleId}`}>{renderBody(rule)}</div>
      </details>;
    })}</div>
  </>;
}
