import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

describe('knowledge derivation provenance', () => {
  it('retains every approved-source chunk and embedding unchanged, rather than selecting known hits', () => {
    const original = read('spikes/005-local-rag/index.json');
    const derived = read('knowledge/index.json');
    const allowed = new Set(['html5', 'xss', 'csp', 'third-party-js']);
    const expected = original.chunks.filter((chunk: { sourceId: string }) => allowed.has(chunk.sourceId));
    expect(derived.chunks).toEqual(expected);
    expect(derived.chunks).toHaveLength(102);
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010']) expect(derived.queries[rule]).toEqual(original.queries[rule]);
    expect(Object.keys(derived.queries)).toEqual(['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010']);
  });
  it('binds source bytes, corpus texts, revisions and the predeclared labels to their hashes', () => {
    const corpus = read('knowledge/corpus.json');
    const manifest = read('knowledge/manifest.json');
    expect(corpus.sources).toHaveLength(4);
    for (const source of corpus.sources) {
      expect(sha256(readFileSync(`knowledge/sources/${source.url.split('/').at(-1)}`))).toBe(source.hash);
    }
    for (const chunk of corpus.chunks) {
      expect(sha256(chunk.text)).toBe(chunk.hash);
      expect(corpus.sources.some((source: { sourceId: string; revision: string }) => source.sourceId === chunk.sourceId && source.revision === chunk.revision)).toBe(true);
    }
    expect(sha256(readFileSync('knowledge/relevance.json'))).toBe(manifest.relevanceSha256);
    for (const [name, entry] of Object.entries(manifest.artifacts) as [string, { sha256: string }][]) expect(sha256(readFileSync(`knowledge/${name}`))).toBe(entry.sha256);
  });
  it('records the failed quality gate without treating artifact integrity as semantic approval', () => {
    const manifest = read('knowledge/manifest.json');
    expect(manifest.qualityGate.met).toBe(false);
    expect(manifest.qualityGate.meanPrecisionAt3).toBeLessThan(0.5);
    expect(manifest.qualityGate.precisionCeiling).toBeLessThan(0.5);
    const evaluation = read('knowledge/evaluation.json');
    expect(evaluation.humanReview).toBe('PENDING');
    expect(evaluation.alternatives).toHaveLength(8);
    expect(evaluation.alternatives.every((query: { status: string }) => query.status === 'PENDING_EMBEDDING')).toBe(true);
  });
  it('preserves every parent text without overlap and records the new frozen evaluation separately', () => {
    const original = read('knowledge/corpus.json');
    const corpus = read('knowledge/v1/corpus.json');
    const manifest = read('knowledge/v1/manifest.json');
    const index = read('knowledge/v1/index.json');
    const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();
    expect(corpus.chunks).toHaveLength(193);
    for (const parent of original.chunks) {
      const children = corpus.chunks.filter((chunk: { parentChunkId: string }) => chunk.parentChunkId === parent.chunkId);
      expect(children.length).toBeGreaterThan(0);
      expect(normalize(children.map((chunk: { text: string }) => chunk.text).join(' '))).toBe(normalize(parent.text));
    }
    expect(corpus.chunks.every((chunk: { tokens: number }) => chunk.tokens <= 180)).toBe(true);
    expect(sha256(readFileSync('knowledge/v1/corpus.json'))).toBe(manifest.corpusSha256);
    expect(sha256(readFileSync('knowledge/v1/relevance.json'))).toBe('814b1d9676ae9dd6aeaef34dc9c7e32ee7491d51c8c9cc6c54fff5d3d1289ac2');
    expect(sha256(readFileSync('knowledge/v1/index.json'))).toBe(manifest.indexSha256);
    const baseline = read('knowledge/index.json');
    for (const [rule, query] of Object.entries(index.queries) as [string, { vector: number[] }][]) expect(query.vector).toEqual(baseline.queries[rule]);
    const evaluation = read('knowledge/v1/evaluation.json');
    expect(evaluation.metricsMet).toBe(true);
    expect(evaluation.humanReview).toBe('PENDING');
    expect(evaluation.alternatives.filter((row: { hitAt3: number }) => row.hitAt3 === 0)).toHaveLength(2);
  });
});
