type DocumentIdentity = { tabId: number; frameId: number; documentId?: string };
export function createContextGuard() {
  let current: { scan: string; tabId: number; documentId: string } | undefined;
  return {
    begin(tabId: number, documentId: string) {
      current = { scan: crypto.randomUUID(), tabId, documentId };
      return current.scan;
    },
    accept(scan: string, actual: DocumentIdentity) {
      return !!current && current.scan === scan && current.tabId === actual.tabId && actual.frameId === 0 && current.documentId === actual.documentId;
    },
    invalidate(tabId: number) { if (current?.tabId === tabId) current = undefined; },
    reset() { current = undefined; },
  };
}
