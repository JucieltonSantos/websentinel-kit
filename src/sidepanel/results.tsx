import type { Finding } from '../contracts/results';
import type { Evidence } from '../contracts/scan';
import { dictionaries, localizeText, recommendation, type Locale } from '../i18n/dictionaries';
import type { RetrievableRuleId } from '../knowledge/retrieve';
import type { V1RuleId } from '../security/scanner';
import type { CompleteState } from './protocol';
import { RelatedKnowledge } from './related-knowledge';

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
    <h3>{info.title}</h3><p>{localizeText(locale, finding.technicalJustification)}</p>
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
  const { result, evidence } = state; const t = dictionaries[locale];
  return <>
    <p>{t.origin}: <strong>{result.context.origin ?? t.unavailable}</strong></p>
    {result.incomplete && <p className="notice">{t.incomplete}</p>}
    <div className="evaluations">{result.evaluations.map(evaluation => <article className="rule" key={evaluation.ruleId}>
      <div className="row"><strong>{evaluation.ruleId}</strong><span className={`badge ${evaluation.status.toLowerCase()}`}>{t[evaluation.status]}</span></div>
      <h3>{recommendation(locale, evaluation.ruleId as V1RuleId).title}</h3>
      <p>{localizeText(locale, evaluation.reason)}</p>
      {evaluation.ruleId === 'SEC-013' && evaluation.evidenceIds.map(id => { const item = evidence.find(entry => entry.evidenceId === id); return item?.kind === 'csp-inline' ? <EvidenceSummary key={id} item={item} locale={locale} /> : null; })}
      <small>{t.coverage}: {t[evaluation.coverage.status]} · {localizeText(locale, evaluation.coverage.reason)}</small>
      {evaluation.coverage.limits.length > 0 && <details><summary>{t.limits}</summary><ul>{evaluation.coverage.limits.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul></details>}
    </article>)}</div>
    <h3 className="section-title">{t.findings} ({result.findings.length})</h3>
    {result.findings.length === 0 && <p>{t.noFindings}</p>}
    {result.findings.map(finding => <FindingCard key={finding.findingId} finding={finding} evidence={evidence} locale={locale} />)}
    <details className="limitations"><summary>{t.analysisLimits}</summary><ul>{result.limitations.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul><p>{t.bundled}</p></details>
  </>;
}
