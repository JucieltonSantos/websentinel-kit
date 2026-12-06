import { z } from 'zod';
import type { V1RuleId } from '../security/scanner';

export const canonicalQueries: Record<V1RuleId, string> = {
  'SEC-005': 'A JWT-like value is present in localStorage and may be accessible to JavaScript. What are the risks?',
  'SEC-006': 'A JWT-like value is present in sessionStorage and may be accessible to JavaScript. What are the risks?',
  'SEC-009': 'An HTTPS document references an HTTP resource. How can insecure or mixed content be prevented?',
  'SEC-010': 'An external script is missing an integrity attribute. How does Subresource Integrity protect a third-party script?',
};
const digestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const revisionSchema = z.string().regex(/^[a-f0-9]{40}$/);
const sourceIdSchema = z.enum(['html5', 'xss', 'csp', 'third-party-js']);
const idSchema = z.string().min(1).max(160).regex(/^[a-z0-9-]+$/);
export const sourceSchema = z.strictObject({ sourceId: sourceIdSchema, title: z.string().min(1).max(200), revision: revisionSchema, hash: digestSchema, license: z.literal('CC-BY-SA-4.0'), url: z.url().startsWith('https://github.com/OWASP/CheatSheetSeries/blob/') });
const reference = { sourceId: sourceIdSchema, revision: revisionSchema, parentChunkId: idSchema, chunkId: idSchema, section: z.string().min(1).max(200), hash: digestSchema };
export const referenceSchema = z.strictObject(reference);
const vectorSchema = z.array(z.number().finite()).length(384).refine(vector => Math.abs(Math.hypot(...vector) - 1) < 0.0001);
const indexSchema = z.strictObject({
  version: z.literal(1),
  model: z.strictObject({ id: z.literal('Xenova/all-MiniLM-L6-v2'), revision: z.literal('b93c588d2682bc2c3ced0fae8a50f3f48004185a'), dimensions: z.literal(384), parameters: z.strictObject({ dtype: z.literal('q8'), device: z.literal('cpu'), pooling: z.literal('mean'), normalize: z.literal(true), truncation: z.literal(true), tokenizerMaxLength: z.literal(512) }) }),
  sources: z.array(sourceSchema).length(4),
  queries: z.strictObject({
    'SEC-005': z.strictObject({ text: z.literal(canonicalQueries['SEC-005']), vector: vectorSchema }),
    'SEC-006': z.strictObject({ text: z.literal(canonicalQueries['SEC-006']), vector: vectorSchema }),
    'SEC-009': z.strictObject({ text: z.literal(canonicalQueries['SEC-009']), vector: vectorSchema }),
    'SEC-010': z.strictObject({ text: z.literal(canonicalQueries['SEC-010']), vector: vectorSchema }),
  }),
  chunks: z.array(z.strictObject({ ...reference, text: z.string().min(1).max(4000), vector: vectorSchema })).min(3).max(2000),
});
export type KnowledgeManifest = { indexSha256: string; sources: unknown[]; references: unknown[] };
export type KnowledgeHit = { sourceId: string; revision: string; chunkId: string; section: string; score: number; text: string; title: string; url: string; license: string };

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
export async function createRetriever(text: string, expected: KnowledgeManifest): Promise<(ruleId: V1RuleId) => KnowledgeHit[]> {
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
  return ruleId => {
    if (!Object.hasOwn(canonicalQueries, ruleId)) throw new Error('Unsupported canonical query');
    const query = index.queries[ruleId].vector;
    return index.chunks.map(chunk => {
      const source = sources.get(chunk.sourceId)!;
      return { sourceId: chunk.sourceId, revision: chunk.revision, chunkId: chunk.chunkId, section: chunk.section, score: cosine(chunk.vector, query), text: chunk.text, title: source.title, url: source.url, license: source.license };
    }).sort((a, b) => b.score - a.score || (a.chunkId < b.chunkId ? -1 : a.chunkId > b.chunkId ? 1 : 0)).slice(0, 3);
  };
}
