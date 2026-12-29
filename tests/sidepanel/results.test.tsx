import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parsePanelState } from '../../src/sidepanel/protocol';
import { Results } from '../../src/sidepanel/results';
import { completeState } from '../fixtures/scan';

describe('scanner results UI', () => {
  it('renders ten evaluations, separate confidence, sanitized evidence and offline guidance', () => {
    const output = renderToStaticMarkup(<Results state={completeState()} />);
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015', 'SEC-013', 'SEC-014']) expect(output).toContain(rule);
    expect(output).toContain('MEDIUM SEVERITY');
    expect(output).toContain('evidence high; risk interpretation low');
    expect(output).toContain('Offline deterministic');
    expect(output).toContain('Static reference');
    expect(output).toContain('NOT EVALUATED');
    expect(output).not.toContain('eyJ');
  });
  it('does not invent findings when the available result has none', () => {
    const state = completeState();
    state.result.findings = [];
    state.evidence = state.evidence.map(item => item.kind === 'storage' ? { ...item, facts: { ...item.facts, jwtLike: false } } : item);
    state.result.evaluations = state.result.evaluations.map(item => item.ruleId === 'SEC-005' ? { ...item, status: 'PASSED', findingIds: [] } : item);
    expect(parsePanelState(state)).not.toBeNull();
    const output = renderToStaticMarkup(<Results state={state} />);
    expect(output).toContain('Findings (0)');
    expect(output).not.toContain('POTENTIAL RISK');
    expect(output).not.toContain('Offline deterministic');
  });
});

describe('tabbed results', () => {
  it('selects overview by default and leaves all ten rule bodies collapsed', () => {
    const output = renderToStaticMarkup(<Results state={completeState()} />);
    expect(output).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Overview/);
    expect(output).toMatch(/role="tabpanel"[^>]*hidden=""/);
    expect(output.match(/data-rule-id=/g)).toHaveLength(10);
    expect(output.match(/aria-expanded="false"/g)).toHaveLength(10);
    expect(output).not.toContain(' open=""');
  });
  it('keeps existing evidence, two confidence dimensions and guidance mounted in both locales', () => {
    for (const locale of ['en-US', 'pt-BR'] as const) {
      const output = renderToStaticMarkup(<Results state={completeState()} locale={locale} />);
      expect(output).toContain(locale === 'en-US' ? 'Sanitized evidence' : 'Evidência sanitizada');
      expect(output).toContain(locale === 'en-US' ? 'risk interpretation low' : 'interpretação do risco baixa');
      expect(output).toContain(locale === 'en-US' ? 'Potential risk' : 'Risco potencial');
      expect(output).toContain('class="related-knowledge"');
    }
  });
});
