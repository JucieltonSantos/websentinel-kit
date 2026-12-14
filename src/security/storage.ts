import type { StorageFacts } from '../collectors/storage';
export function evaluateStorage(facts: Pick<StorageFacts, 'status' | 'jwtLike'>): 'FAILED' | 'PASSED' | 'NOT_EVALUATED' {
  if (facts.jwtLike) return 'FAILED';
  return facts.status === 'COMPLETE' ? 'PASSED' : 'NOT_EVALUATED';
}


export function evaluateCredentials(
  areas: readonly { credentialClasses: readonly import('../contracts/scan').CredentialSummary['credentialClasses'][number][]; credentialStatus: import('../contracts/scan').CredentialSummary['credentialStatus'] }[],
  coverage: 'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE',
): 'FAILED' | 'PASSED' | 'NOT_EVALUATED' {
  if (areas.some(area => area.credentialClasses.length > 0)) return 'FAILED';
  return coverage === 'COMPLETE' && areas.length === 2 && areas.every(area => area.credentialStatus === 'COMPLETE') ? 'PASSED' : 'NOT_EVALUATED';
}
