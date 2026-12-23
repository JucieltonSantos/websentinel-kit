import { describe, expect, it } from 'vitest';
import { evaluateMixedContent, evaluateIntegrity } from '../../src/security/resources';
import type { ResourceFact, ResourceObservation } from '../../src/collectors/resources';

const script: ResourceFact = { scheme: 'http', external: true, hasIntegrity: false, state: 'REFERENCED' };
function facts(resources: ResourceFact[] = [], coverage: ResourceObservation['resourceCoverage'] = 'COMPLETE'): ResourceObservation {
  return { resources, resourceCoverage: coverage, scriptCoverage: coverage, integrityValidation: { applicableObserved: false, invalidObserved: false, status: 'UNAVAILABLE' } };
}
describe('SEC-009', () => {
  it('fails on an HTTP reference in HTTPS without claiming successful loading', () => {
    expect(evaluateMixedContent('https', facts([script]))).toBe('FAILED');
    expect(evaluateMixedContent('https', facts([script], 'PARTIAL'))).toBe('FAILED');
  });
  it('distinguishes a sufficient negative snapshot from insufficient coverage', () => {
    expect(evaluateMixedContent('https', facts([{ ...script, scheme: 'https' }]))).toBe('PASSED');
    expect(evaluateMixedContent('https', facts([], 'PARTIAL'))).toBe('NOT_EVALUATED');
    expect(evaluateMixedContent('https', facts([], 'UNAVAILABLE'))).toBe('NOT_EVALUATED');
  });
  it('uses proven non-applicability before unavailable resource coverage', () => {
    expect(evaluateMixedContent('http', facts([script], 'UNAVAILABLE'))).toBe('NOT_APPLICABLE');
    expect(evaluateMixedContent(undefined, facts([script]))).toBe('NOT_EVALUATED');
  });
});
describe('SEC-010', () => {
  it('fails on an applicable script without SRI, including with partial coverage', () => {
    expect(evaluateIntegrity(facts([script]))).toBe('FAILED');
    expect(evaluateIntegrity(facts([script], 'PARTIAL'))).toBe('FAILED');
  });
  it('passes only with sufficient coverage and a declared nonempty integrity attribute', () => {
    expect(evaluateIntegrity(facts([{ ...script, hasIntegrity: true }]))).toBe('PASSED');
    expect(evaluateIntegrity(facts([{ ...script, hasIntegrity: true }], 'PARTIAL'))).toBe('NOT_EVALUATED');
  });
  it('excludes same-origin scripts and non-script resources', () => {
    const { hasIntegrity: _, ...image } = script;
    expect(evaluateIntegrity(facts([image, { ...script, external: false }]))).toBe('NOT_APPLICABLE');
    expect(evaluateIntegrity(facts())).toBe('NOT_APPLICABLE');
  });
  it('does not prove non-applicability from unavailable script coverage', () => {
    expect(evaluateIntegrity(facts([], 'UNAVAILABLE'))).toBe('NOT_EVALUATED');
    expect(evaluateIntegrity({ ...facts([script]), scriptCoverage: 'UNAVAILABLE' })).toBe('NOT_EVALUATED');
  });
});
