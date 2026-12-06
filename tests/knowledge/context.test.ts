import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createRetriever, sha256, type KnowledgeHit } from '../../src/knowledge/retrieve';
import { expandParentContexts } from '../../src/knowledge/context';
import manifest from '../../knowledge/v1/manifest.json';
import baseline from '../../knowledge/manifest.json';

const index = readFileSync('knowledge/v1/index.json', 'utf8');
const corpus = readFileSync('knowledge/corpus.json', 'utf8');
const expected = { corpusSha256: baseline.artifacts['corpus.json'].sha256, sources: manifest.sources, references: manifest.references };
const hits = async () => (await createRetriever(index, manifest))('SEC-006');

describe('SEC-006 parent context expansion', () => {
  it('associates real child hits with their complete original parents, deduplicating in hit order without scores', async () => {
    const retrieved = await hits();
    const before = JSON.stringify(retrieved);
    const contexts = await expandParentContexts(retrieved, corpus, expected);
    expect(contexts.map(context => context.parentChunkId)).toEqual(['third-party-js-002', 'html5-006']);
    expect(contexts[1]!.childChunkIds).toEqual(['html5-006-002', 'html5-006-001']);
    for (const context of contexts) {
      const parent = JSON.parse(corpus).chunks.find((item: { chunkId: string }) => item.chunkId === context.parentChunkId);
      expect(context.text).toBe(parent.text);
      expect(context.revision).toBe(parent.revision);
      expect(context).not.toHaveProperty('score');
      expect(context.url).toContain(`/blob/${parent.revision}/`);
      expect(context.license).toBe('CC-BY-SA-4.0');
    }
    expect(contexts[1]!.text).toContain('steal all the data in these objects');
    expect(JSON.stringify(retrieved)).toBe(before);
  });
  it('rejects corrupted parent corpus bytes', async () => {
    await expect(expandParentContexts(await hits(), corpus.replace('Local Storage', 'Changed section'), expected)).rejects.toThrow();
  });
  it.each(['missing', 'duplicate', 'text', 'revision', 'source', 'section'])('rejects %s parents even if a fixture supplies an updated whole-file hash', async kind => {
    const value = JSON.parse(corpus);
    const parent = value.chunks.find((item: { chunkId: string }) => item.chunkId === 'html5-006');
    if (kind === 'missing') value.chunks = value.chunks.filter((item: { chunkId: string }) => item.chunkId !== 'html5-006');
    if (kind === 'duplicate') value.chunks.push(parent);
    if (kind === 'text') parent.text += ' changed';
    if (kind === 'revision') parent.revision = '0'.repeat(40);
    if (kind === 'source') parent.sourceId = 'csp';
    if (kind === 'section') parent.section = 'Different section';
    const text = JSON.stringify(value);
    await expect(expandParentContexts(await hits(), text, { ...expected, corpusSha256: await sha256(text) })).rejects.toThrow();
  });
  it.each(['id', 'source', 'text', 'url'])('rejects a hit with an unknown or mismatched %s', async kind => {
    const retrieved = await hits();
    const hit = retrieved[1]!;
    if (kind === 'id') hit.chunkId = 'missing-999';
    if (kind === 'source') hit.sourceId = 'csp';
    if (kind === 'text') hit.text += ' changed';
    if (kind === 'url') hit.url = 'https://untrusted.test/';
    await expect(expandParentContexts(retrieved, corpus, expected)).rejects.toThrow();
  });
});
