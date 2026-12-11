import corpusUrl from '../../knowledge/corpus.json?url';
import baseline from '../../knowledge/manifest.json';
import supplementalIndexUrl from '../../knowledge/v1.1/index.json?url';
import supplementalManifest from '../../knowledge/v1.1/manifest.json';
import indexUrl from '../../knowledge/v1/index.json?url';
import manifest from '../../knowledge/v1/manifest.json';
import { expandParentContexts, type ParentExpansion } from './context';
import { createRetriever, createSupplementalRetriever, type KnowledgeHit, type RetrievableRuleId } from './retrieve';

export type RelatedKnowledge = { status: 'AVAILABLE'; hits: KnowledgeHit[]; expansion?: ParentExpansion } | { status: 'UNAVAILABLE'; hits: [] };
let packagedRetriever: ReturnType<typeof createRetriever> | undefined;
let packagedSupplementalRetriever: ReturnType<typeof createSupplementalRetriever> | undefined;
let packagedIndexText: Promise<string> | undefined;
let packagedCorpus: Promise<string> | undefined;

async function loadBaseIndexText(): Promise<string> {
  packagedIndexText ??= (async () => {
    if (!manifest.quality.metricsMet) throw new Error('Knowledge quality gate unavailable');
    const response = await fetch(indexUrl);
    if (!response.ok) throw new Error('Packaged knowledge unavailable');
    return response.text();
  })();
  return packagedIndexText;
}

// Only a deterministic rule ID enters retrieval. No scan or page data is accepted.
export async function getRelatedKnowledge(ruleId: RetrievableRuleId): Promise<RelatedKnowledge> {
  try {
    if (ruleId === 'SEC-002' || ruleId === 'SEC-015') {
      packagedSupplementalRetriever ??= (async () => {
        if (!supplementalManifest.quality.metricsMet) throw new Error('Supplemental knowledge quality gate unavailable');
        const [baseText, response] = await Promise.all([loadBaseIndexText(), fetch(supplementalIndexUrl)]);
        if (!response.ok) throw new Error('Supplemental knowledge unavailable');
        return createSupplementalRetriever(baseText, manifest, await response.text(), supplementalManifest);
      })();
      const hits = await (await packagedSupplementalRetriever)(ruleId);
      return { status: 'AVAILABLE', hits };
    }
    packagedRetriever ??= (async () => {
      return createRetriever(await loadBaseIndexText(), manifest);
    })();
    const hits = (await packagedRetriever)(ruleId);
    if (ruleId !== 'SEC-006') return { status: 'AVAILABLE', hits };
    try {
      packagedCorpus ??= (async () => {
        const response = await fetch(corpusUrl);
        if (!response.ok) throw new Error('Packaged parent corpus unavailable');
        return response.text();
      })();
      const contexts = await expandParentContexts(hits, await packagedCorpus, { corpusSha256: baseline.artifacts['corpus.json'].sha256, sources: manifest.sources, references: manifest.references });
      return { status: 'AVAILABLE', hits, expansion: { status: 'AVAILABLE', contexts } };
    } catch {
      return { status: 'AVAILABLE', hits, expansion: { status: 'UNAVAILABLE', contexts: [] } };
    }
  } catch { return { status: 'UNAVAILABLE', hits: [] }; }
}
