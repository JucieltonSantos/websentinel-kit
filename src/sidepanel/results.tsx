import React from 'react';
import type { CompleteState } from './protocol';
import type { Evidence } from '../contracts/scan';
import type { V1RuleId } from '../security/scanner';
import { dictionaries, localizeText, recommendation, type Locale } from '../i18n/dictionaries';
import { RelatedKnowledge } from './related-knowledge';

function EvidenceSummary({ item, locale }: { item: Evidence; locale: Locale }) {
  const t = dictionaries[locale];
  if (item.kind === 'storage') return <p>{item.facts.area}: {t.structure} {item.facts.jwtLike ? t.observed : t.notObserved}. {t.keysOmitted}</p>;
  if (item.kind === 'resource') return <p>{t.scheme}: {item.facts.scheme.toUpperCase()} · {item.facts.external ? t.external : t.same} · {t.state}: {item.facts.state}{item.facts.hasIntegrity !== undefined && <> · {t.integrity}: {item.facts.hasIntegrity ? t.declared : t.missing}</>}. {t.urlOmitted}</p>;
  return null;
}

export function Results({ state, locale = 'en-US' }: { state: CompleteState; locale?: Locale }) {
  const { result, evidence } = state; const t = dictionaries[locale];
  return <>
    <p>{t.origin}: <strong>{result.context.origin ?? t.unavailable}</strong></p>
    {result.incomplete && <p className="notice">{t.incomplete}</p>}
    <div className="evaluations">{result.evaluations.map(evaluation => <article className="rule" key={evaluation.ruleId}>
      <div className="row"><strong>{evaluation.ruleId}</strong><span className={`badge ${evaluation.status.toLowerCase()}`}>{t[evaluation.status]}</span></div>
      <h3>{recommendation(locale, evaluation.ruleId as V1RuleId).title}</h3>
      <p>{localizeText(locale, evaluation.reason)}</p>
      <small>{t.coverage}: {t[evaluation.coverage.status]} · {localizeText(locale, evaluation.coverage.reason)}</small>
      {evaluation.coverage.limits.length > 0 && <details><summary>{t.limits}</summary><ul>{evaluation.coverage.limits.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul></details>}
    </article>)}</div>
    <h3 className="section-title">{t.findings} ({result.findings.length})</h3>
    {result.findings.length === 0 && <p>{t.noFindings}</p>}
    {result.findings.map(finding => {
      const info = recommendation(locale, finding.ruleId as V1RuleId);
      const severity = locale === 'en-US' ? finding.severity : t[finding.severity].toUpperCase();
      return <article className={`finding severity-${finding.severity.toLowerCase()}`} key={finding.findingId}>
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
        <RelatedKnowledge ruleId={finding.ruleId as V1RuleId} locale={locale} />
      </article>;
    })}
    <details className="limitations"><summary>{t.analysisLimits}</summary><ul>{result.limitations.map(limit => <li key={limit}>{localizeText(locale, limit)}</li>)}</ul><p>{t.bundled}</p></details>
  </>;
}
