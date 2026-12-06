import { describe, expect, it } from 'vitest';
import { createRetriever, cosine, type KnowledgeManifest } from '../../src/knowledge/retrieve';
import manifest from '../../knowledge/v1/manifest.json';
import { readFileSync } from 'node:fs';

const original = readFileSync('knowledge/v1/index.json', 'utf8');
const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))).map(byte => byte.toString(16).padStart(2, '0')).join('');
async function changed(change: (index: any) => void) {
  const index = JSON.parse(original); change(index);
  const text = JSON.stringify(index);
  return { text, expected: { ...manifest, indexSha256: await hash(text) } as KnowledgeManifest };
}

describe('cosine similarity', () => {
  it('calculates cosine independently of vector magnitude', () => {
    expect(cosine([1, 0], [2, 0])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosine([1, 0], [-1, 0])).toBeCloseTo(-1);
  });
  it.each([
    [[1], [1, 0]], [[0, 0], [1, 0]], [[Infinity, 0], [1, 0]], [[NaN, 0], [1, 0]], [[], []],
  ])('rejects incompatible or invalid vectors %#', (a, b) => expect(() => cosine(a, b)).toThrow());
});

describe('MV3 semantic retrieval', () => {
  it('uses only the canonical query associated with the deterministic rule', async () => {
    const retrieve = await createRetriever(original, manifest);
    expect(retrieve('SEC-005').map(hit => hit.chunkId)).toEqual(['html5-006-002', 'html5-006-001', 'third-party-js-002-001']);
    expect(retrieve('SEC-006').map(hit => hit.chunkId)).toEqual(['third-party-js-002-001', 'html5-006-002', 'html5-006-001']);
    expect(() => retrieve('SYNTHETIC_SECRET' as 'SEC-005')).toThrow();
    for (const hit of retrieve('SEC-010')) {
      expect(hit.text.length).toBeGreaterThan(0);
      expect(hit.url).toMatch(/^https:\/\/github.com\/OWASP\/CheatSheetSeries\/blob\//);
      expect(hit.license).toBe('CC-BY-SA-4.0');
      expect(hit).not.toHaveProperty('vector');
    }
  });
  it('orders by descending cosine and breaks ties by chunk ID', async () => {
    const { text, expected } = await changed(index => {
      const vector = index.queries['SEC-010'].vector;
      index.chunks.forEach((chunk: any) => { chunk.vector = vector; });
    });
    const retrieve = await createRetriever(text, expected);
    const ids = JSON.parse(text).chunks.map((chunk: { chunkId: string }) => chunk.chunkId).sort().slice(0, 3);
    expect(retrieve('SEC-010').map(hit => hit.chunkId)).toEqual(ids);
    expect(retrieve('SEC-010')).toEqual(retrieve('SEC-010'));
  });
  it('rejects a corrupted index even when the JSON is syntactically valid', async () => {
    await expect(createRetriever(original.replace('Local Storage', 'Changed section'), manifest)).rejects.toThrow();
  });
  it.each([
    (index: any) => { index.chunks[0].vector.pop(); },
    (index: any) => { index.queries['SEC-005'].vector[0] = null; },
    (index: any) => { index.chunks[0].vector.fill(0); },
    (index: any) => { index.chunks[0].sourceId = 'missing-source'; },
    (index: any) => { index.chunks[0].chunkId = 'missing-999'; },
    (index: any) => { index.sources[0].revision = '0'.repeat(40); },
    (index: any) => { index.sources[0].url = 'https://untrusted.test/'; },
    (index: any) => { index.queries['SEC-005'].text = index.queries['SEC-006'].text; },
    (index: any) => { index.chunks[0].text = 'Changed text'; },
  ])('rejects invalid vectors, dimensions, references and rule associations %#', async change => {
    const { text, expected } = await changed(change);
    await expect(createRetriever(text, expected)).rejects.toThrow();
  });
});
