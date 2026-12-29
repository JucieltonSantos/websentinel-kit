import type { Finding, ScanResult } from '../contracts/results';
import type { RuleEvaluation } from '../contracts/scan';

export const evaluationStatuses = ['PASSED', 'FAILED', 'NOT_APPLICABLE', 'NOT_EVALUATED'] as const;
export const findingSeverities = ['MEDIUM', 'LOW'] as const;
export type SeverityFilter = 'ALL' | Finding['severity'];
export type StatusFilter = 'ALL' | RuleEvaluation['status'];
export type AnalysisSummary = {
  totalRules: number;
  findingCount: number;
  statusCounts: Record<RuleEvaluation['status'], number>;
  severityCounts: Record<Finding['severity'], number>;
};
export type RulePresentation = {
  ruleId: RuleEvaluation['ruleId'];
  evaluation: RuleEvaluation;
  findings: Finding[];
  severity: Finding['severity'] | null;
};
const severityRank = (severity: Finding['severity'] | null) => severity === 'MEDIUM' ? 2 : severity === 'LOW' ? 1 : 0;
const compareIds = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0;

export function summarizeAnalysis(result: ScanResult): AnalysisSummary {
  const summary: AnalysisSummary = { totalRules: result.evaluations.length, findingCount: result.findings.length, statusCounts: { PASSED: 0, FAILED: 0, NOT_APPLICABLE: 0, NOT_EVALUATED: 0 }, severityCounts: { MEDIUM: 0, LOW: 0 } };
  for (const evaluation of result.evaluations) summary.statusCounts[evaluation.status]++;
  for (const finding of result.findings) summary.severityCounts[finding.severity]++;
  return summary;
}

export function sortFindings(findings: readonly Finding[]): Finding[] {
  return [...findings].sort((left, right) => severityRank(right.severity) - severityRank(left.severity) || compareIds(left.ruleId, right.ruleId) || compareIds(left.findingId, right.findingId));
}

export function presentRules(result: ScanResult): RulePresentation[] {
  return result.evaluations.map(evaluation => {
    const findings = sortFindings(result.findings.filter(finding => finding.ruleId === evaluation.ruleId && evaluation.findingIds.includes(finding.findingId)));
    return { ruleId: evaluation.ruleId, evaluation, findings, severity: findings[0]?.severity ?? null };
  }).sort((left, right) => severityRank(right.severity) - severityRank(left.severity) || compareIds(left.ruleId, right.ruleId));
}

export function filterRules(rules: readonly RulePresentation[], severity: SeverityFilter, status: StatusFilter): RulePresentation[] {
  return rules.filter(rule => (severity === 'ALL' || rule.severity === severity) && (status === 'ALL' || rule.evaluation.status === status));
}
