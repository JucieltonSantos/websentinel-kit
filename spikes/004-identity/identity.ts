export function candidateDocumentLink(phase: string, headerDocumentId: string | undefined, committedDocumentId: string | undefined): boolean {
  return phase === 'AWAITING_COMMIT' && !!headerDocumentId && !!committedDocumentId && headerDocumentId === committedDocumentId;
}
