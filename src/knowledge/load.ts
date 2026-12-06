import indexUrl from '../../knowledge/v1/index.json?url';
import manifest from '../../knowledge/v1/manifest.json';
import corpusUrl from '../../knowledge/corpus.json?url';
import baseline from '../../knowledge/manifest.json';
import { createRetriever, type KnowledgeHit } from './retrieve';
import { expandParentContexts, type ParentExpansion } from './context';
import type { V1RuleId } from '../security/scanner';

export type RelatedKnowledge = { status: 'AVAILABLE'; hits: KnowledgeHit[]; expansion?: ParentExpansion } | { status: 'UNAVAILABLE'; hits: [] };
let packagedRetriever: ReturnType<typeof createRetriever> | undefined;
let packagedCorpus: Promise<string> | undefined;

// Only a deterministic rule ID enters retrieval. No scan or page data is accepted.
export async function getRelatedKnowledge(ruleId: V1RuleId): Promise<RelatedKnowledge> {
  try {
    packagedRetriever ??= (async () => {
      if (!manifest.quality.metricsMet) throw new Error('Knowledge quality gate unavailable');
      const response = await fetch(indexUrl);
      if (!response.ok) throw new Error('Packaged knowledge unavailable');
      return createRetriever(await response.text(), manifest);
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
