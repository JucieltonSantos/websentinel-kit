import type { Finding } from '../contracts/results';
import { dictionaries, recommendation, type Locale } from '../i18n/dictionaries';
import type { V1RuleId } from '../security/scanner';
import { evaluationStatuses, findingSeverities, sortFindings, type AnalysisSummary } from './presentation';

type Props = {
  summary: AnalysisSummary;
  findings: readonly Finding[];
  locale: Locale;
  onSelect: (ruleId: string) => void;
};

export function Overview({ summary, findings, locale, onSelect }: Props) {
  const t = dictionaries[locale];
  return <section className="overview" aria-label={t.overview}>
    <dl className="summary-totals">
      <div><dt>{t.totalRules}</dt><dd data-summary="totalRules">{summary.totalRules}</dd></div>
      <div><dt>{t.findings}</dt><dd data-summary="findingCount">{summary.findingCount}</dd></div>
    </dl>
    <dl className="status-grid">{evaluationStatuses.map(status => <div className={`status-metric status-${status.toLowerCase()}`} key={status} data-status={status}><dt>{t[status]}</dt><dd>{summary.statusCounts[status]}</dd></div>)}</dl>
    <section className="distribution" aria-label={t.findingDistribution}>
      <h3>{t.findingDistribution}</h3>
      <div className="distribution-bar" aria-hidden="true">{findingSeverities.map(severity => <span className={`distribution-segment severity-${severity.toLowerCase()}`} key={severity} style={{ width: `${summary.findingCount ? summary.severityCounts[severity] / summary.findingCount * 100 : 0}%` }} />)}</div>
      <dl className="severity-legend">{findingSeverities.map(severity => <div key={severity} data-severity={severity}><dt><span className={`legend-dot severity-${severity.toLowerCase()}`} aria-hidden="true" />{t[severity]}</dt><dd>{summary.severityCounts[severity]}</dd></div>)}</dl>
    </section>
    <h3 className="section-title">{t.findings} ({summary.findingCount})</h3>
    {findings.length === 0 ? <p>{t.noFindings}</p> : <ul className="finding-list">{sortFindings(findings).map(finding => <li key={finding.findingId}>
      <button type="button" className="finding-link" data-finding-id={finding.findingId} onClick={() => onSelect(finding.ruleId)}>
        <span className="finding-link-meta"><span>{finding.ruleId}</span><span className={`severity-label severity-${finding.severity.toLowerCase()}`}>{t[finding.severity]}</span></span>
        <span className="finding-link-title">{recommendation(locale, finding.ruleId as V1RuleId).title}</span>
        <span className="finding-link-risk">{t.potential}<span aria-hidden="true"> →</span></span>
      </button>
    </li>)}</ul>}
  </section>;
}
