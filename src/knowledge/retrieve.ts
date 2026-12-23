import { z } from 'zod';
export type KnowledgeRuleId = 'SEC-005' | 'SEC-006' | 'SEC-009' | 'SEC-010';
export type SupplementalRuleId = 'SEC-002' | 'SEC-015';
export type ClientSideRuleId = 'SEC-013' | 'SEC-014';
export type PolicyValidationRuleId = 'SEC-011' | 'SEC-012';
export type RetrievableRuleId = KnowledgeRuleId | SupplementalRuleId | ClientSideRuleId | PolicyValidationRuleId;

export const canonicalQueries: Record<KnowledgeRuleId, string> = {
  'SEC-005': 'A JWT-like value is present in localStorage and may be accessible to JavaScript. What are the risks?',
  'SEC-006': 'A JWT-like value is present in sessionStorage and may be accessible to JavaScript. What are the risks?',
  'SEC-009': 'An HTTPS document references an HTTP resource. How can insecure or mixed content be prevented?',
  'SEC-010': 'An external script is missing an integrity attribute. How does Subresource Integrity protect a third-party script?',
};
export const supplementalCanonicalQueries: Record<SupplementalRuleId, string> = {
  'SEC-002': "What does the 'unsafe-eval' source expression allow in scripts?",
  'SEC-015': 'OWASP recommends TLS for all pages. Which guidance also explains restricting HTML form submission destinations with form-action?',
};
export const clientSideCanonicalQueries: Record<ClientSideRuleId, string> = {
  'SEC-013': 'How can unsafe-inline in a script CSP be replaced with nonces, hashes, and external scripts or event listeners?',
  'SEC-014': 'Why should passwords, API secrets, and client secrets not be kept in localStorage or sessionStorage accessible to JavaScript?',
};
export const policyValidationCanonicalQueries: Record<PolicyValidationRuleId, string> = {
  'SEC-011': 'Why is frame-ancestors ignored in CSP meta tags, and how should it be delivered in the Content-Security-Policy response header?',
  'SEC-012': 'How should valid SHA-256, SHA-384, or SHA-512 integrity metadata be declared and maintained for third-party scripts?',
};
const digestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const revisionSchema = z.string().regex(/^[a-f0-9]{40}$/);
const sourceIdSchema = z.enum(['html5', 'xss', 'csp', 'third-party-js', 'tls']);
const idSchema = z.string().min(1).max(160).regex(/^[a-z0-9-]+$/);
export const sourceSchema = z.strictObject({ sourceId: sourceIdSchema, title: z.string().min(1).max(200), revision: revisionSchema, hash: digestSchema, license: z.literal('CC-BY-SA-4.0'), url: z.url().startsWith('https://github.com/OWASP/CheatSheetSeries/blob/') });
const reference = { sourceId: sourceIdSchema, revision: revisionSchema, parentChunkId: idSchema, chunkId: idSchema, section: z.string().min(1).max(200), hash: digestSchema };
export const referenceSchema = z.strictObject(reference);
const vectorSchema = z.array(z.number().finite()).length(384).refine(vector => Math.abs(Math.hypot(...vector) - 1) < 0.0001);
const modelSchema = z.strictObject({ id: z.literal('Xenova/all-MiniLM-L6-v2'), revision: z.literal('b93c588d2682bc2c3ced0fae8a50f3f48004185a'), dimensions: z.literal(384), parameters: z.strictObject({ dtype: z.literal('q8'), device: z.literal('cpu'), pooling: z.literal('mean'), normalize: z.literal(true), truncation: z.literal(true), tokenizerMaxLength: z.literal(512) }) });
const chunkSchema = z.strictObject({ ...reference, text: z.string().min(1).max(4000), vector: vectorSchema });
const indexSchema = z.strictObject({
  version: z.literal(1),
  model: modelSchema,
  sources: z.array(sourceSchema).length(4),
  queries: z.strictObject({
    'SEC-005': z.strictObject({ text: z.literal(canonicalQueries['SEC-005']), vector: vectorSchema }),
    'SEC-006': z.strictObject({ text: z.literal(canonicalQueries['SEC-006']), vector: vectorSchema }),
    'SEC-009': z.strictObject({ text: z.literal(canonicalQueries['SEC-009']), vector: vectorSchema }),
    'SEC-010': z.strictObject({ text: z.literal(canonicalQueries['SEC-010']), vector: vectorSchema }),
  }),
  chunks: z.array(chunkSchema).min(3).max(2000),
});
const supplementalIndexSchema = z.strictObject({
  version: z.literal(1),
  baseIndexSha256: digestSchema,
  model: modelSchema,
  sources: z.array(sourceSchema).min(1).max(10),
  queries: z.strictObject({
    'SEC-002': z.strictObject({ text: z.literal(supplementalCanonicalQueries['SEC-002']), vector: vectorSchema }),
    'SEC-015': z.strictObject({ text: z.literal(supplementalCanonicalQueries['SEC-015']), vector: vectorSchema }),
  }),
  chunks: z.array(chunkSchema).max(20),
});
const clientSideIndexSchema = z.strictObject({
  version: z.literal(1), baseIndexSha256: digestSchema, supplementalIndexSha256: digestSchema, model: modelSchema,
  queries: z.strictObject({
    'SEC-013': z.strictObject({ text: z.literal(clientSideCanonicalQueries['SEC-013']), vector: vectorSchema }),
    'SEC-014': z.strictObject({ text: z.literal(clientSideCanonicalQueries['SEC-014']), vector: vectorSchema }),
  }),
});
export type ClientSideKnowledgeManifest = { indexSha256: string; baseIndexSha256: string; supplementalIndexSha256: string };
const policyValidationIndexSchema = z.strictObject({
  version: z.literal(1), baseIndexSha256: digestSchema, supplementalIndexSha256: digestSchema, clientSideIndexSha256: digestSchema, model: modelSchema,
  queries: z.strictObject({
    'SEC-011': z.strictObject({ text: z.literal(policyValidationCanonicalQueries['SEC-011']), vector: vectorSchema }),
    'SEC-012': z.strictObject({ text: z.literal(policyValidationCanonicalQueries['SEC-012']), vector: vectorSchema }),
  }),
});
export type PolicyValidationKnowledgeManifest = ClientSideKnowledgeManifest & { clientSideIndexSha256: string };
export type KnowledgeManifest = { indexSha256: string; sources: unknown[]; references: unknown[] };
export type SupplementalKnowledgeManifest = { indexSha256: string; baseIndexSha256: string; sources: unknown[]; references: unknown[] };
export type KnowledgeHit = { sourceId: string; revision: string; chunkId: string; section: string; score: number; text: string; title: string; url: string; license: string };

type BaseIndex = z.infer<typeof indexSchema>;
type IndexChunk = z.infer<typeof chunkSchema>;

async function loadBaseIndex(text: string, expected: KnowledgeManifest): Promise<{ index: BaseIndex; sources: Map<string, z.infer<typeof sourceSchema>> }> {
  if (text.length > 3 * 1024 * 1024 || await sha256(text) !== expected.indexSha256) throw new Error('Knowledge index integrity failure');
  const index = indexSchema.parse(JSON.parse(text));
  const approvedSources = z.array(sourceSchema).length(4).parse(expected.sources);
  const approvedReferences = z.array(referenceSchema).parse(expected.references);
  const sources = new Map(index.sources.map(source => [source.sourceId, source]));
  const references = new Map(approvedReferences.map(item => [item.chunkId, item]));
  if (sources.size !== 4 || references.size !== approvedReferences.length || index.chunks.length !== references.size) throw new Error('Duplicate or missing knowledge references');
  for (const source of index.sources) if (!approvedSources.some(approved => JSON.stringify(approved) === JSON.stringify(source))) throw new Error('Unknown source');
  const ids = new Set<string>();
  await Promise.all(index.chunks.map(async chunk => {
    const approved = references.get(chunk.chunkId);
    const source = sources.get(chunk.sourceId);
    if (!approved || !source || source.revision !== chunk.revision || ids.has(chunk.chunkId) || Object.entries(approved).some(([key, value]) => chunk[key as keyof typeof approved] !== value) || await sha256(chunk.text) !== chunk.hash) throw new Error('Unknown or changed chunk');
    ids.add(chunk.chunkId);
  }));
  if (ids.size !== index.chunks.length) throw new Error('Duplicate chunk');
  return { index, sources };
}

function rankChunks(chunks: IndexChunk[], sources: Map<string, z.infer<typeof sourceSchema>>, query: number[]): KnowledgeHit[] {
  return chunks.map(chunk => {
    const source = sources.get(chunk.sourceId);
    if (!source) throw new Error('Unknown chunk source');
    return { sourceId: chunk.sourceId, revision: chunk.revision, chunkId: chunk.chunkId, section: chunk.section, score: cosine(chunk.vector, query), text: chunk.text, title: source.title, url: source.url, license: source.license };
  }).sort((a, b) => b.score - a.score || (a.chunkId < b.chunkId ? -1 : a.chunkId > b.chunkId ? 1 : 0)).slice(0, 3);
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}
export function cosine(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length || a.length > 4096 || [...a, ...b].some(value => !Number.isFinite(value))) throw new Error('Invalid vector dimensions or values');
  const normA = Math.hypot(...a), normB = Math.hypot(...b);
  if (!normA || !normB || !Number.isFinite(normA) || !Number.isFinite(normB)) throw new Error('Invalid vector norm');
  const score = a.reduce((sum, value, index) => sum + (value / normA) * (b[index]! / normB), 0);
  return Math.max(-1, Math.min(1, score));
}
export async function createRetriever(text: string, expected: KnowledgeManifest): Promise<(ruleId: KnowledgeRuleId) => KnowledgeHit[]> {
  const { index, sources } = await loadBaseIndex(text, expected);
  return ruleId => {
    if (!Object.hasOwn(canonicalQueries, ruleId)) throw new Error('Unsupported canonical query');
    return rankChunks(index.chunks, sources, index.queries[ruleId].vector);
  };
}

export async function createSupplementalRetriever(
  baseText: string,
  baseExpected: KnowledgeManifest,
  supplementalText: string,
  supplementalExpected: SupplementalKnowledgeManifest,
): Promise<(ruleId: SupplementalRuleId) => KnowledgeHit[]> {
  const { index: baseIndex, sources: baseSources } = await loadBaseIndex(baseText, baseExpected);
  if (supplementalExpected.baseIndexSha256 !== baseExpected.indexSha256 || supplementalText.length > 512 * 1024 || await sha256(supplementalText) !== supplementalExpected.indexSha256) throw new Error('Supplemental knowledge integrity failure');
  const supplemental = supplementalIndexSchema.parse(JSON.parse(supplementalText));
  const expectedSources = z.array(sourceSchema).min(1).max(10).parse(supplementalExpected.sources);
  const expectedReferences = z.array(referenceSchema).parse(supplementalExpected.references);
  const sources = new Map([...baseSources, ...supplemental.sources.map(source => [source.sourceId, source] as const)]);
  const references = new Map(expectedReferences.map(reference => [reference.chunkId, reference]));
  if (supplemental.baseIndexSha256 !== baseExpected.indexSha256 || JSON.stringify(supplemental.model) !== JSON.stringify(baseIndex.model) || references.size !== expectedReferences.length || references.size !== supplemental.chunks.length) throw new Error('Supplemental index does not match the approved base');
  for (const source of supplemental.sources) if (!expectedSources.some(approved => JSON.stringify(approved) === JSON.stringify(source))) throw new Error('Unknown supplemental source');
  const ids = new Set(baseIndex.chunks.map(chunk => chunk.chunkId));
  await Promise.all(supplemental.chunks.map(async chunk => {
    const approved = references.get(chunk.chunkId);
    const source = sources.get(chunk.sourceId);
    if (!approved || !source || source.revision !== chunk.revision || ids.has(chunk.chunkId) || Object.entries(approved).some(([key, value]) => chunk[key as keyof typeof approved] !== value) || await sha256(chunk.text) !== chunk.hash) throw new Error('Unknown or changed supplemental chunk');
    ids.add(chunk.chunkId);
  }));
  const chunks = [...baseIndex.chunks, ...supplemental.chunks];
  return ruleId => rankChunks(chunks, sources, supplemental.queries[ruleId].vector);
}


// Query-only increment: all 194 chunk vectors remain in their original indexes.
export async function createClientSideRetriever(
  baseText: string,
  baseExpected: KnowledgeManifest,
  supplementalText: string,
  supplementalExpected: SupplementalKnowledgeManifest,
  queryText: string,
  queryExpected: ClientSideKnowledgeManifest,
): Promise<(ruleId: ClientSideRuleId) => KnowledgeHit[]> {
  const { index: base, sources } = await loadBaseIndex(baseText, baseExpected);
  // Reuse the existing integrity boundary for the inherited v1.1 chunk/source.
  await createSupplementalRetriever(baseText, baseExpected, supplementalText, supplementalExpected);
  if (queryText.length > 64 * 1024 || await sha256(queryText) !== queryExpected.indexSha256) throw new Error('Client-side query integrity failure');
  const queryIndex = clientSideIndexSchema.parse(JSON.parse(queryText));
  if (queryExpected.baseIndexSha256 !== baseExpected.indexSha256 || queryIndex.baseIndexSha256 !== baseExpected.indexSha256 || queryExpected.supplementalIndexSha256 !== supplementalExpected.indexSha256 || queryIndex.supplementalIndexSha256 !== supplementalExpected.indexSha256 || JSON.stringify(queryIndex.model) !== JSON.stringify(base.model)) throw new Error('Client-side query ancestry mismatch');
  const supplemental = supplementalIndexSchema.parse(JSON.parse(supplementalText));
  for (const source of supplemental.sources) sources.set(source.sourceId, source);
  const chunks = [...base.chunks, ...supplemental.chunks];
  if (chunks.length !== 194) throw new Error('Unexpected inherited chunk count');
  return ruleId => {
    if (!Object.hasOwn(clientSideCanonicalQueries, ruleId)) throw new Error('Unsupported client-side query');
    return rankChunks(chunks, sources, queryIndex.queries[ruleId].vector);
  };
}

// Independent query-only overlay. v1.2 is pinned, but its query bytes are not
// needed to rank inherited chunks; failure in that route stays isolated.
export async function createPolicyValidationRetriever(
  baseText: string,
  baseExpected: KnowledgeManifest,
  supplementalText: string,
  supplementalExpected: SupplementalKnowledgeManifest,
  clientSideExpected: ClientSideKnowledgeManifest,
  queryText: string,
  queryExpected: PolicyValidationKnowledgeManifest,
): Promise<(ruleId: PolicyValidationRuleId) => KnowledgeHit[]> {
  const { index: base, sources } = await loadBaseIndex(baseText, baseExpected);
  await createSupplementalRetriever(baseText, baseExpected, supplementalText, supplementalExpected);
  if (queryText.length > 64 * 1024 || await sha256(queryText) !== queryExpected.indexSha256) throw new Error('Policy validation query integrity failure');
  const queryIndex = policyValidationIndexSchema.parse(JSON.parse(queryText));
  for (const candidate of [queryExpected, queryIndex, clientSideExpected]) {
    if (candidate.baseIndexSha256 !== baseExpected.indexSha256 || candidate.supplementalIndexSha256 !== supplementalExpected.indexSha256) throw new Error('Policy validation query ancestry mismatch');
  }
  if (queryExpected.clientSideIndexSha256 !== clientSideExpected.indexSha256 || queryIndex.clientSideIndexSha256 !== clientSideExpected.indexSha256 || JSON.stringify(queryIndex.model) !== JSON.stringify(base.model)) throw new Error('Policy validation model or client-side ancestry mismatch');
  const supplemental = supplementalIndexSchema.parse(JSON.parse(supplementalText));
  for (const source of supplemental.sources) sources.set(source.sourceId, source);
  const chunks = [...base.chunks, ...supplemental.chunks];
  if (chunks.length !== 194) throw new Error('Unexpected inherited chunk count');
  return ruleId => {
    if (!Object.hasOwn(policyValidationCanonicalQueries, ruleId)) throw new Error('Unsupported policy validation query');
    return rankChunks(chunks, sources, queryIndex.queries[ruleId].vector);
  };
}
