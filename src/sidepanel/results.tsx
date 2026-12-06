import React from 'react';
import type { CompleteState } from './protocol';
import type { Evidence } from '../contracts/scan';
import { recommendations } from '../security/recommendations';
import type { V1RuleId } from '../security/scanner';
import { RelatedKnowledge } from './related-knowledge';

function EvidenceSummary({ item }: { item: Evidence }) {
  if (item.kind === 'storage') return <p>{item.facts.area}: JWT-like structure {item.facts.jwtLike ? 'observed' : 'not observed'}. Keys and values omitted.</p>;
  if (item.kind === 'resource') return <p>Scheme: {item.facts.scheme.toUpperCase()} · {item.facts.external ? 'External origin' : 'Same origin'} · State: {item.facts.state}{item.facts.hasIntegrity !== undefined && <> · Integrity attribute: {item.facts.hasIntegrity ? 'declared' : 'missing or empty'}</>}. URL omitted.</p>;
  return null;
}

export function Results({ state }: { state: CompleteState }) {
  const { result, evidence } = state;
  return <>
    <p>Analyzed origin: <strong>{result.context.origin ?? 'Unavailable'}</strong></p>
    {result.incomplete && <p className="notice">Some evidence is incomplete or unavailable. Unevaluated rules do not establish safety.</p>}
    <div className="evaluations">{result.evaluations.map(evaluation => <article className="rule" key={evaluation.ruleId}>
      <div className="row"><strong>{evaluation.ruleId}</strong><span className={`badge ${evaluation.status.toLowerCase()}`}>{evaluation.status.replaceAll('_', ' ')}</span></div>
      <h3>{recommendations[evaluation.ruleId as V1RuleId].title}</h3>
      <p>{evaluation.reason}</p>
      <small>Coverage: {evaluation.coverage.status.toLowerCase()} · {evaluation.coverage.reason}</small>
      {evaluation.coverage.limits.length > 0 && <details><summary>Coverage limits</summary><ul>{evaluation.coverage.limits.map(limit => <li key={limit}>{limit}</li>)}</ul></details>}
    </article>)}</div>
    <h3 className="section-title">Findings ({result.findings.length})</h3>
    {result.findings.length === 0 && <p>No findings in the available evidence. Review rule coverage and applicability above.</p>}
    {result.findings.map(finding => {
      const info = recommendations[finding.ruleId as V1RuleId];
      return <article className="finding" key={finding.findingId}>
        <span className="eyebrow">{finding.ruleId} · POTENTIAL RISK · {finding.severity} SEVERITY</span>
        <h3>{info.title}</h3><p>{finding.technicalJustification}</p>
        <p><strong>Confidence:</strong> evidence {finding.evidenceConfidence.toLowerCase()}; risk interpretation {finding.riskConfidence.toLowerCase()}.</p>
        <h4>Sanitized evidence</h4>
        {finding.evidenceIds.slice(0, 3).map(id => { const item = evidence.find(entry => entry.evidenceId === id); return item ? <EvidenceSummary key={id} item={item} /> : null; })}
        {finding.evidenceIds.length > 3 && <p>{finding.evidenceIds.length - 3} additional sanitized observations support this finding.</p>}
        <h4>Recommendation · Offline deterministic</h4><p>{info.action}</p>
        <p><a href={info.url} target="_blank" rel="noopener noreferrer">{info.source}</a> · Static reference</p>
        <p className="muted">{info.limitation}</p>
        <RelatedKnowledge ruleId={finding.ruleId as V1RuleId} />
      </article>;
    })}
    <details className="limitations"><summary>Analysis limitations</summary><ul>{result.limitations.map(limit => <li key={limit}>{limit}</li>)}</ul><p>Recommendations are bundled deterministic text. Related knowledge is retrieved separately from the packaged index using only a fixed rule query. No text generation is used.</p></details>
  </>;
}
