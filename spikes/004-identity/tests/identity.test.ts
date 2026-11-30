import {describe,it,expect} from 'vitest';
import {candidateDocumentLink} from '../identity';
describe('candidate document link',()=>{
  it('requires matching native document identifiers after response',()=>{
    expect(candidateDocumentLink('AWAITING_COMMIT','doc-a','doc-a')).toBe(true);
    expect(candidateDocumentLink('AWAITING_COMMIT',undefined,'doc-a')).toBe(false);
    expect(candidateDocumentLink('AWAITING_COMMIT','doc-a','doc-b')).toBe(false);
    expect(candidateDocumentLink('AWAITING_RESPONSE','doc-a','doc-a')).toBe(false);
    expect(candidateDocumentLink('AWAITING_COMMIT','','')).toBe(false);
  });
});
