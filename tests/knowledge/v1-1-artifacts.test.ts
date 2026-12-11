import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import baseManifest from '../../knowledge/v1/manifest.json';
import { supplementalCanonicalQueries } from '../../src/knowledge/retrieve';

const relevance = JSON.parse(readFileSync('knowledge/v1.1/relevance.json', 'utf8'));
const corpus = JSON.parse(readFileSync('knowledge/v1.1/corpus.json', 'utf8'));
const manifest = JSON.parse(readFileSync('knowledge/v1.1/manifest.json', 'utf8'));

describe('v1.1 frozen semantic artifacts', () => {
  it('binds corpus, relevance, supplemental vectors and model provenance to their frozen hashes', () => {
    const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
    const indexBytes = readFileSync('knowledge/v1.1/index.json');
    const index = JSON.parse(indexBytes.toString());
    expect(digest(indexBytes)).toBe(manifest.indexSha256);
    expect(indexBytes.length).toBe(manifest.indexBytes);
    expect(digest(readFileSync('knowledge/v1.1/corpus.json'))).toBe(manifest.corpusSha256);
    expect(digest(readFileSync('knowledge/v1.1/relevance.json'))).toBe(manifest.relevanceSha256);
    expect(digest(readFileSync('knowledge/v1/relevance.json'))).toBe(relevance.baselineRelevanceSha256);
    expect(manifest.model).toEqual(baseManifest.model);
    expect(index.model).toEqual(baseManifest.model);
    expect(manifest.modelLicense).toEqual(JSON.parse(readFileSync('knowledge/model/provenance.json', 'utf8')));
    expect(index.sources).toEqual(corpus.sources);
    expect(index.sources).toEqual(manifest.sources);
    expect(index.chunks).toHaveLength(corpus.chunks.length);
    for (const [position, { embeddingText, embeddingTextSha256, ...chunk }] of corpus.chunks.entries()) {
      expect(digest(chunk.text)).toBe(chunk.hash);
      expect(digest(embeddingText)).toBe(embeddingTextSha256);
      const { vector, ...indexed } = index.chunks[position];
      expect(indexed).toEqual(chunk);
      expect(vector).toHaveLength(384);
      expect(Math.hypot(...vector)).toBeCloseTo(1, 4);
    }
  });

  it('freezes two canonical queries and direct-support relevance labels before ranking', () => {
    expect(relevance.criteriaFrozenBeforeRanking).toBe(true);
    expect(relevance.baseIndexSha256).toBe(baseManifest.indexSha256);
    expect(relevance.canonical.map((item: { ruleId: string }) => item.ruleId).sort()).toEqual(['SEC-002', 'SEC-015']);
    for (const item of relevance.canonical) {
      expect(item.query).toBe(supplementalCanonicalQueries[item.ruleId as keyof typeof supplementalCanonicalQueries]);
      expect(item.relevantChunkIds.length).toBeGreaterThan(0);
      expect(item.rationale).toBeTruthy();
    }
  });

  it('adds only the provenance-verified TLS chunk without touching the 193 base chunks', () => {
    expect(corpus.baseIndexSha256).toBe(baseManifest.indexSha256);
    expect(baseManifest.chunks).toBe(193);
    expect(corpus.chunks).toHaveLength(1);
    expect(corpus.sources).toHaveLength(1);
    expect(corpus.sources[0]).toMatchObject({ sourceId: 'tls', revision: 'f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89', license: 'CC-BY-SA-4.0' });
    expect(relevance.canonical.find((item: { ruleId: string }) => item.ruleId === 'SEC-015').relevantChunkIds).toContain(corpus.chunks[0].chunkId);
  });
});
