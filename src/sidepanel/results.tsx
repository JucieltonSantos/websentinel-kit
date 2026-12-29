import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Finding } from '../contracts/results';
import type { Evidence } from '../contracts/scan';
import { dictionaries, localizeText, recommendation, type Locale } from '../i18n/dictionaries';
import type { RetrievableRuleId } from '../knowledge/retrieve';
import type { V1RuleId } from '../security/scanner';
import type { CompleteState } from './protocol';
import { RelatedKnowledge } from './related-knowledge';
import { Overview } from './overview';
import { RuleDetails } from './rule-details';
import { evaluationStatuses, findingSeverities, filterRules, presentRules, summarizeAnalysis, type SeverityFilter, type StatusFilter } from './presentation';
import { createPresentationState, updatePresentationState, type PresentationAction, type PresentationTab } from './presentation-state';

const knowledgeRuleIds = new Set<RetrievableRuleId>(['SEC-002', 'SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-015', 'SEC-013', 'SEC-014', 'SEC-011', 'SEC-012']);
function hasKnowledge(ruleId: V1RuleId): ruleId is RetrievableRuleId { return knowledgeRuleIds.has(ruleId as RetrievableRuleId); }

function renderStorageEvidence(item: Extract<Evidence, { kind: 'storage' }>, locale: Locale) {
  const t = dictionaries[locale]; const status = item.facts.jwtLike ? t.observed : t.notObserved;
  return <><p>{item.facts.area}: {t.structure} {status}. {t.keysOmitted}</p>{(item.facts.credentialClasses ?? []).map(category => <p key={category}>{item.facts.area}: {t.credentialCategory}: {t[category]}. {t.keysOmitted}</p>)}</>;
}

function renderResourceEvidence(item: Extract<Evidence, { kind: 'resource' }>, locale: Locale) {
  const t = dictionaries[locale];
  let integrity = '';
  if (item.facts.hasIntegrity !== undefined) {
    const declared = item.facts.hasIntegrity ? t.declared : t.missing;
    integrity = ` · ${t.integrity}: ${declared}`;
  }
  const origin = item.facts.external ? t.external : t.same;
  return <p>{t.scheme}: {item.facts.scheme.toUpperCase()} · {origin} · {t.state}: {item.facts.state}{integrity}. {t.urlOmitted}</p>;
}

function renderFormEvidence(item: Extract<Evidence, { kind: 'form' }>, locale: Locale) {
  const t = dictionaries[locale]; const target = item.facts.targetKind === 'FORM_ACTION' ? t.formAction : t.submitterFormAction;
  return <p>{t.formTarget}: {target} · {t.scheme}: {item.facts.scheme.toUpperCase()}. {t.urlOmitted}</p>;
}

function renderMetaEvidence(item: Extract<Evidence, { kind: 'meta' }>, locale: Locale) {
  const t = dictionaries[locale];
  let status = t.unsafeEvalUnknown;
  if (item.facts.scriptPolicy === 'ALLOWS_UNSAFE_EVAL') status = t.unsafeEvalPresent;
  else if (item.facts.scriptPolicy === 'BLOCKS_UNSAFE_EVAL') status = t.unsafeEvalAbsent;
  return <p>{t.cspMeta}: {status}</p>;
}

function renderInlineEvidence(item: Extract<Evidence, { kind: 'csp-inline' }>, locale: Locale) {
  const t = dictionaries[locale]; const facts = item.facts;
  return <p>{t[facts.context]} · {t.inlineDeclaration}: {facts.declarationObserved ? t.observed : t.notObserved}. {t[facts.effect]}. {facts.modifiers.length > 0 && <>{facts.modifiers.map(modifier => t[modifier]).join('; ')}. </>}{t.inlineScope}</p>;
}

function EvidenceSummary({ item, locale }: Readonly<{ item: Evidence; locale: Locale }>) {
  switch (item.kind) {
    case 'csp-frame-ancestors': return <p>{dictionaries[locale].frameAncestorDeclaration}: {item.facts.declarationObserved ? dictionaries[locale].observed : dictionaries[locale].notObserved}. {dictionaries[locale].policyValidationScope}</p>;
    case 'sri-validation': return <p>{dictionaries[locale].integrityInvalidDeclaration}: {item.facts.invalidObserved ? dictionaries[locale].observed : dictionaries[locale].notObserved}. {dictionaries[locale].policyValidationScope}</p>;
    case 'csp-inline': return renderInlineEvidence(item, locale);
    case 'storage': return renderStorageEvidence(item, locale);
    case 'resource': return renderResourceEvidence(item, locale);
    case 'form': return renderFormEvidence(item, locale);
    case 'meta': return renderMetaEvidence(item, locale);
    default: return null;
  }
}

function FindingCard({ finding, evidence, locale }: Readonly<{ finding: Finding; evidence: Evidence[]; locale: Locale }>) {
  const t = dictionaries[locale];
  const info = recommendation(locale, finding.ruleId as V1RuleId);
  const severity = locale === 'en-US' ? finding.severity : t[finding.severity].toUpperCase();
  const knowledge = hasKnowledge(finding.ruleId as V1RuleId) ? <RelatedKnowledge ruleId={finding.ruleId as RetrievableRuleId} locale={locale} /> : <p className="muted">{t.relatedUnavailable}</p>;
  return <article className={`finding severity-${finding.severity.toLowerCase()}`}>
    <div className="finding-meta">
      <span className="rule-label">{finding.ruleId} · {t.potential}</span>
      <span className={`severity-label severity-${finding.severity.toLowerCase()}`}>{locale === 'pt-BR' ? `${t.severity} ${severity}` : `${severity} ${t.severity}`}</span>
    </div>
    <h3>{info.title}</h3><h4>{t.potentialRisk}</h4><p>{localizeText(locale, finding.technicalJustification)}</p>
    <p><strong>{t.confidence}</strong> {t.evidence} {t[finding.evidenceConfidence]}; {t.interpretation} {t[finding.riskConfidence]}.</p>
    <h4>{t.sanitized}</h4>
    {finding.evidenceIds.slice(0, 3).map(id => { const item = evidence.find(entry => entry.evidenceId === id); return item ? <EvidenceSummary key={id} item={item} locale={locale} /> : null; })}
    {finding.evidenceIds.length > 3 && <p>{finding.evidenceIds.length - 3} {t.additional}</p>}
    <div className="recommendation">
      <h4>{t.recommendation}</h4><p>{info.action}</p>
      <p><a href={info.url} target="_blank" rel="noopener noreferrer">{info.source}</a> · {t.static}</p>
    </div>
    <p className="muted">{info.limitation}</p>
    {finding.ruleId === 'SEC-011' && <p className="muted">{t.frameKnowledgeScope}</p>}
    {finding.ruleId === 'SEC-012' && <p className="muted">{t.sriKnowledgeScope}</p>}
    {knowledge}
  </article>;
}

export function Results({ state, locale = 'en-US' }: Readonly<{ state: CompleteState; locale?: Locale }>) {
  // A new accepted scan gets a new presentation boundary; locale changes keep it mounted.
  return <ResultPresentation key={state.result.context.scanId} state={state} locale={locale} />;
}

function ResultPresentation({ state, locale }: Readonly<{ state: CompleteState; locale: Locale }>) {
  const { result, evidence } = state;
  const t = dictionaries[locale];
  const id = useId();
  const rules = useMemo(() => presentRules(result), [result]);
  const summary = useMemo(() => summarizeAnalysis(result), [result]);
  const knownIds = useMemo(() => rules.map(rule => rule.ruleId), [rules]);
  const [presentation, setPresentation] = useState(() => createPresentationState(result.context.scanId));
  const focusRule = useRef<string | null>(null);
  const dispatch = (action: PresentationAction) => setPresentation(current => updatePresentationState(current, action, knownIds));
  const visibleIds = new Set(filterRules(rules, presentation.severityFilter, presentation.statusFilter).map(rule => rule.ruleId));
  useEffect(() => {
    if (!focusRule.current) return;
    const target = document.getElementById(`rule-${focusRule.current}`);
    focusRule.current = null;
    target?.focus();
    target?.scrollIntoView({ block: 'nearest' });
  }, [presentation]);
  function selectFinding(ruleId: string) {
    focusRule.current = ruleId;
    dispatch({ type: 'select', ruleId });
  }
  function changeTab(tab: PresentationTab, focus = false) {
    dispatch({ type: 'tab', tab });
    if (focus) document.getElementById(`${id}-${tab}-tab`)?.focus();
  }
  return <>
    <p className="result-origin">{t.origin}: <strong>{result.context.origin ?? t.unavailable}</strong></p>
    {result.incomplete && <p className="notice">{t.incomplete}</p>}
    <div className="result-tabs" role="tablist" aria-label={t.resultNavigation}>
      {(['overview', 'details'] as const).map((tab, index) => <button type="button" role="tab" key={tab} id={`${id}-${tab}-tab`} aria-controls={`${id}-${tab}-panel`} aria-selected={presentation.activeTab === tab} tabIndex={presentation.activeTab === tab ? 0 : -1} onClick={() => changeTab(tab)} onKeyDown={event => {
        let next: PresentationTab | undefined;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = index === 0 ? 'details' : 'overview';
        else if (event.key === 'Home') next = 'overview';
        else if (event.key === 'End') next = 'details';
        if (next) { event.preventDefault(); changeTab(next, true); }
      }}>{t[tab]}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-overview-panel`} aria-labelledby={`${id}-overview-tab`} hidden={presentation.activeTab !== 'overview'}>
      <Overview summary={summary} findings={result.findings} locale={locale} onSelect={selectFinding} />
    </div>
    <div role="tabpanel" id={`${id}-details-panel`} aria-labelledby={`${id}-details-tab`} hidden={presentation.activeTab !== 'details'}>
      <div className="result-filters">
        <div className="filter-field"><label htmlFor={`${id}-severity`}>{t.filterSeverity}</label><select id={`${id}-severity`} value={presentation.severityFilter} onChange={event => dispatch({ type: 'severity', severity: event.target.value as SeverityFilter })}>
          <option value="ALL">{t.allSeverities}</option>{findingSeverities.map(severity => <option key={severity} value={severity}>{t[severity]}</option>)}
        </select></div>
        <div className="filter-field"><label htmlFor={`${id}-status`}>{t.filterStatus}</label><select id={`${id}-status`} value={presentation.statusFilter} onChange={event => dispatch({ type: 'status', status: event.target.value as StatusFilter })}>
          <option value="ALL">{t.allStatuses}</option>{evaluationStatuses.map(status => <option key={status} value={status}>{t[status]}</option>)}
        </select></div>
        <button type="button" className="clear-filters" onClick={() => dispatch({ type: 'clear' })}>{t.clearFilters}</button>
      </div>
      <RuleDetails rules={rules} visibleRuleIds={visibleIds} expandedRuleIds={presentation.expandedRuleIds} locale={locale} onToggle={ruleId => dispatch({ type: 'toggle', ruleId })} onBulk={expanded => dispatch({ type: 'bulk', ruleIds: [...visibleIds], expanded })} renderBody={({ evaluation, findings }) => <>
        <p>{localizeText(locale, evaluation.reason)}</p>
        {evaluation.ruleId === 'SEC-013' && evaluation.evidenceIds.map(evidenceId => { const item = evidence.find(entry => entry.evidenceId === evidenceId); return item?.kind === 'csp-inline' ? <EvidenceSummary key={evidenceId} item={item} locale={locale} /> : null; })}
        <small>{t.coverage}: {t[evaluation.coverage.status]} · {localizeText(locale, evaluation.coverage.reason)}</small>
        {evaluation.coverage.limits.length > 0 && <details><summary>{t.limits}</summary><ul>{evaluation.coverage.limits.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul></details>}
        {findings.map(finding => <FindingCard key={finding.findingId} finding={finding} evidence={evidence} locale={locale} />)}
      </>} />
    </div>
    <details className="limitations"><summary>{t.analysisLimits}</summary><ul>{result.limitations.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul><p>{t.bundled}</p></details>
  </>;
}
