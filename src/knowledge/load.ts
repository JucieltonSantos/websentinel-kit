import clientSideIndexUrl from '../../knowledge/v1.2/index.json?url';
import clientSideManifest from '../../knowledge/v1.2/manifest.json';
import policyValidationIndexUrl from '../../knowledge/v1.3/index.json?url';
import policyValidationManifest from '../../knowledge/v1.3/manifest.json';
import corpusUrl from '../../knowledge/corpus.json?url';
import baseline from '../../knowledge/manifest.json';
import supplementalIndexUrl from '../../knowledge/v1.1/index.json?url';
import supplementalManifest from '../../knowledge/v1.1/manifest.json';
import indexUrl from '../../knowledge/v1/index.json?url';
import manifest from '../../knowledge/v1/manifest.json';
import { expandParentContexts, type ParentExpansion } from './context';
import { createPolicyValidationRetriever, createClientSideRetriever, createRetriever, createSupplementalRetriever, type KnowledgeHit, type RetrievableRuleId } from './retrieve';

export type RelatedKnowledge = { status: 'AVAILABLE'; hits: KnowledgeHit[]; expansion?: ParentExpansion } | { status: 'UNAVAILABLE'; hits: [] };
let packagedClientSideRetriever: ReturnType<typeof createClientSideRetriever> | undefined;
let packagedPolicyValidationRetriever: ReturnType<typeof createPolicyValidationRetriever> | undefined;
let packagedSupplementalText: Promise<string> | undefined;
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

async function loadSupplementalIndexText(): Promise<string> {
  packagedSupplementalText ??= (async () => {
    if (!supplementalManifest.quality.metricsMet) throw new Error('Supplemental knowledge quality gate unavailable');
    const response = await fetch(supplementalIndexUrl);
    if (!response.ok) throw new Error('Supplemental knowledge unavailable');
    return response.text();
  })();
  return packagedSupplementalText;
}

// Only a deterministic rule ID enters retrieval. No scan or page data is accepted.
export async function getRelatedKnowledge(ruleId: RetrievableRuleId): Promise<RelatedKnowledge> {
  try {
    if (ruleId === 'SEC-011' || ruleId === 'SEC-012') {
      packagedPolicyValidationRetriever ??= (async () => {
        if (!policyValidationManifest.quality.metricsMet) throw new Error('Policy validation knowledge quality gate unavailable');
        const [baseText, priorText, response] = await Promise.all([loadBaseIndexText(), loadSupplementalIndexText(), fetch(policyValidationIndexUrl)]);
        if (!response.ok) throw new Error('Policy validation knowledge unavailable');
        return createPolicyValidationRetriever(baseText, manifest, priorText, supplementalManifest, clientSideManifest, await response.text(), policyValidationManifest);
      })();
      return { status: 'AVAILABLE', hits: (await packagedPolicyValidationRetriever)(ruleId) };
    }
    if (ruleId === 'SEC-013' || ruleId === 'SEC-014') {
      packagedClientSideRetriever ??= (async () => {
        if (!clientSideManifest.quality.metricsMet) throw new Error('Client-side knowledge quality gate unavailable');
        const [baseText, priorText, response] = await Promise.all([loadBaseIndexText(), loadSupplementalIndexText(), fetch(clientSideIndexUrl)]);
        if (!response.ok) throw new Error('Client-side knowledge unavailable');
        return createClientSideRetriever(baseText, manifest, priorText, supplementalManifest, await response.text(), clientSideManifest);
      })();
      return { status: 'AVAILABLE', hits: (await packagedClientSideRetriever)(ruleId) };
    }
    if (ruleId === 'SEC-002' || ruleId === 'SEC-015') {
      packagedSupplementalRetriever ??= (async () => {
        const [baseText, priorText] = await Promise.all([loadBaseIndexText(), loadSupplementalIndexText()]);
        return createSupplementalRetriever(baseText, manifest, priorText, supplementalManifest);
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
