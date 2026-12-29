import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Overview } from '../../src/sidepanel/overview';
import { summarizeAnalysis } from '../../src/sidepanel/presentation';
import { dictionaries } from '../../src/i18n/dictionaries';
import { mixedPresentationState } from '../fixtures/presentation';

describe('analysis overview', () => {
  it('renders exact counters and a textual equivalent of the severity chart', () => {
    const result = mixedPresentationState().result;
    const output = renderToStaticMarkup(<Overview summary={summarizeAnalysis(result)} findings={result.findings} locale="en-US" onSelect={() => {}} />);
    expect(output).toContain('data-summary="totalRules">10');
    expect(output).toContain('data-summary="findingCount">3');
    for (const [status, count] of [['PASSED', 1], ['FAILED', 3], ['NOT_APPLICABLE', 1], ['NOT_EVALUATED', 5]]) expect(output).toContain(`data-status="${status}"><dt>${dictionaries['en-US'][status as 'PASSED']}</dt><dd>${count}</dd>`);
    expect(output).toContain('data-severity="MEDIUM"'); expect(output).toContain('data-severity="LOW"');
    expect(output.match(/data-finding-id=/g)).toHaveLength(3);
    expect(output).toContain('POTENTIAL RISK');
    expect(output).not.toMatch(/security score|100% secure/i);
  });
  it('handles no findings without NaN, Infinity or an approval claim', () => {
    const result = { ...mixedPresentationState().result, findings: [] };
    const output = renderToStaticMarkup(<Overview summary={summarizeAnalysis(result)} findings={[]} locale="en-US" onSelect={() => {}} />);
    expect(output).toContain(dictionaries['en-US'].noFindings);
    expect(output).not.toMatch(/NaN|Infinity|data-finding-id=/);
  });
  it('localizes all new overview labels while retaining canonical identifiers', () => {
    const result = mixedPresentationState().result;
    const output = renderToStaticMarkup(<Overview summary={summarizeAnalysis(result)} findings={result.findings} locale="pt-BR" onSelect={() => {}} />);
    expect(output).toContain('Total de verificações'); expect(output).toContain('Distribuição dos achados');
    expect(output).toContain('RISCO POTENCIAL'); expect(output).toContain('SEC-010');
    expect(output).not.toContain('Finding distribution');
  });
});
