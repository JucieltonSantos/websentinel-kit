import type { StorageFacts } from '../collectors/storage';
export function evaluateStorage(facts: StorageFacts): 'FAILED' | 'PASSED' | 'NOT_EVALUATED' {
  if (facts.jwtLike) return 'FAILED';
  return facts.status === 'COMPLETE' ? 'PASSED' : 'NOT_EVALUATED';
}
