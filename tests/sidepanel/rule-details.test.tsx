import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RuleDetails } from '../../src/sidepanel/rule-details';
import { presentRules } from '../../src/sidepanel/presentation';
import { mixedPresentationState } from '../fixtures/presentation';
const rows = () => presentRules(mixedPresentationState().result);

describe('rule details', () => {
  it('renders ten accessible initially collapsed rule headers', () => {
    const rules = rows();
    const output = renderToStaticMarkup(<RuleDetails rules={rules} visibleRuleIds={new Set(rules.map(row => row.ruleId))} expandedRuleIds={new Set()} locale="en-US" onToggle={() => {}} onBulk={() => {}} renderBody={row => <p>{row.evaluation.reason}</p>} />);
    expect(output.match(/data-rule-id=/g)).toHaveLength(10);
    expect(output.match(/aria-expanded="false"/g)).toHaveLength(10);
    expect(output).not.toContain(' open=""');
    expect(output).toContain('Expand visible'); expect(output).toContain('Collapse visible');
    expect(output).toContain('NOT EVALUATED');
  });
  it('keeps filtered bodies mounted and preserves hidden expansion', () => {
    const rules = rows();
    const output = renderToStaticMarkup(<RuleDetails rules={rules} visibleRuleIds={new Set(['SEC-010'])} expandedRuleIds={new Set(['SEC-005'])} locale="pt-BR" onToggle={() => {}} onBulk={() => {}} renderBody={row => <p>Body {row.ruleId}</p>} />);
    expect(output.match(/data-rule-id=/g)).toHaveLength(10);
    expect(output.match(/Body SEC-/g)).toHaveLength(10);
    expect(output).toContain('data-rule-id="SEC-005" hidden="" open=""');
    expect(output).toContain('Expandir visíveis');
  });
  it('disables bulk controls when no cards match and retains their content', () => {
    const output = renderToStaticMarkup(<RuleDetails rules={rows()} visibleRuleIds={new Set()} expandedRuleIds={new Set()} locale="en-US" onToggle={() => {}} onBulk={() => {}} renderBody={row => <p>Body {row.ruleId}</p>} />);
    expect(output.match(/disabled=""/g)).toHaveLength(2);
    expect(output).toContain('No checks match these filters.');
    expect(output.match(/Body SEC-/g)).toHaveLength(10);
  });
});
