import { z } from 'zod';
import { referenceSchema, sourceSchema, sha256, type KnowledgeHit } from './retrieve';

export type ParentContext = {
  sourceId: string; revision: string; parentChunkId: string; section: string;
  text: string; title: string; url: string; license: string; childChunkIds: string[];
};
export type ParentManifest = { corpusSha256: string; sources: unknown[]; references: unknown[] };
export type ParentExpansion = { status: 'AVAILABLE'; contexts: ParentContext[] } | { status: 'UNAVAILABLE'; contexts: [] };
const parentSchema = referenceSchema.omit({ parentChunkId: true }).extend({ text: z.string().min(1).max(20000) });
const corpusSchema = z.strictObject({ sources: z.array(sourceSchema).length(4), chunks: z.array(parentSchema).min(1).max(2000) });

// Parents provide source context only; they are not ranked or assigned a score.
export async function expandParentContexts(hits: KnowledgeHit[], text: string, expected: ParentManifest): Promise<ParentContext[]> {
  if (text.length > 512 * 1024 || await sha256(text) !== expected.corpusSha256) throw new Error('Parent corpus integrity failure');
  const corpus = corpusSchema.parse(JSON.parse(text));
  const approvedSources = z.array(sourceSchema).length(4).parse(expected.sources);
  const references = z.array(referenceSchema).parse(expected.references);
  const sources = new Map(corpus.sources.map(source => [source.sourceId, source]));
  const parents = new Map(corpus.chunks.map(parent => [parent.chunkId, parent]));
  const children = new Map(references.map(reference => [reference.chunkId, reference]));
  if (sources.size !== 4 || parents.size !== corpus.chunks.length || children.size !== references.length) throw new Error('Duplicate parent corpus reference');
  for (const source of corpus.sources) if (!approvedSources.some(approved => JSON.stringify(approved) === JSON.stringify(source))) throw new Error('Unknown parent source');
  const contexts = new Map<string, ParentContext>();
  for (const hit of hits) {
    const child = children.get(hit.chunkId);
    const parent = child && parents.get(child.parentChunkId);
    const source = parent && sources.get(parent.sourceId);
    if (!child || !parent || !source || child.sourceId !== hit.sourceId || child.revision !== hit.revision || child.section !== hit.section || child.hash !== await sha256(hit.text) || parent.sourceId !== child.sourceId || parent.revision !== child.revision || parent.section !== child.section || source.revision !== parent.revision || parent.hash !== await sha256(parent.text) || hit.url !== source.url || hit.title !== source.title || hit.license !== source.license) throw new Error('Unknown or changed child/parent reference');
    const context = contexts.get(parent.chunkId);
    if (context) {
      if (!context.childChunkIds.includes(hit.chunkId)) context.childChunkIds.push(hit.chunkId);
    } else {
      contexts.set(parent.chunkId, { sourceId: parent.sourceId, revision: parent.revision, parentChunkId: parent.chunkId, section: parent.section, text: parent.text, title: source.title, url: source.url, license: source.license, childChunkIds: [hit.chunkId] });
    }
  }
  return [...contexts.values()];
}
