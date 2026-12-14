import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clientSideCanonicalQueries, createClientSideRetriever, createRetriever, createSupplementalRetriever } from '../../src/knowledge/retrieve';

const read = (path: string) => readFileSync(path, 'utf8');
const baseText = read('knowledge/v1/index.json'), priorText = read('knowledge/v1.1/index.json');
const baseManifest = JSON.parse(read('knowledge/v1/manifest.json')), priorManifest = JSON.parse(read('knowledge/v1.1/manifest.json'));
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
function input() {
  const index = { version: 1, baseIndexSha256: baseManifest.indexSha256, supplementalIndexSha256: priorManifest.indexSha256, model: baseManifest.model, queries: Object.fromEntries(Object.entries(clientSideCanonicalQueries).map(([rule, text]) => [rule, { text, vector: Array.from({ length: 384 }, (_, i) => i === 0 ? 1 : 0) }])) };
  const text = JSON.stringify(index);
  const manifest = { indexSha256: hash(text), baseIndexSha256: baseManifest.indexSha256, supplementalIndexSha256: priorManifest.indexSha256 };
  return { index, text, manifest };
}
function load(text = input().text, manifest = input().manifest) { return createClientSideRetriever(baseText, baseManifest, priorText, priorManifest, text, manifest); }
describe('client-side query-only overlay', () => {
  it('freezes exactly two static queries, and ranks inherited vectors without adding chunks', async () => {
    const frozen = JSON.parse(read('knowledge/v1.2/relevance.json'));
    expect(Object.keys(clientSideCanonicalQueries)).toEqual(['SEC-013', 'SEC-014']);
    for (const item of frozen.canonical) expect(clientSideCanonicalQueries[item.ruleId as keyof typeof clientSideCanonicalQueries]).toBe(item.query);
    const retrieve = await load();
    for (const rule of ['SEC-013', 'SEC-014'] as const) {
      const hits = retrieve(rule); expect(hits).toHaveLength(3);
      expect(hits.every(hit => Number.isFinite(hit.score) && hit.license === 'CC-BY-SA-4.0')).toBe(true);
      expect(retrieve(rule)).toEqual(hits);
    }
    expect(() => retrieve('SEC-005' as never)).toThrow();
    expect(() => retrieve('__proto__' as never)).toThrow();
  });
  it('breaks score ties by chunk ID with the existing cosine ranking', async () => {
    const base = JSON.parse(baseText), prior = JSON.parse(priorText);
    for (const chunk of [...base.chunks, ...prior.chunks]) chunk.vector = Array.from({ length: 384 }, (_, i) => i === 0 ? 1 : 0);
    const modifiedBase = JSON.stringify(base), modifiedPrior = JSON.stringify({ ...prior, baseIndexSha256: hash(modifiedBase) });
    const bm = { ...baseManifest, indexSha256: hash(modifiedBase) }, pm = { ...priorManifest, indexSha256: hash(modifiedPrior), baseIndexSha256: hash(modifiedBase) };
    const { index } = input(); index.baseIndexSha256 = bm.indexSha256; index.supplementalIndexSha256 = pm.indexSha256;
    const text = JSON.stringify(index);
    const retrieve = await createClientSideRetriever(modifiedBase, bm, modifiedPrior, pm, text, { indexSha256: hash(text), baseIndexSha256: bm.indexSha256, supplementalIndexSha256: pm.indexSha256 });
    expect(retrieve('SEC-013').map(hit => hit.chunkId)).toEqual([...base.chunks, ...prior.chunks].map(chunk => chunk.chunkId).sort().slice(0, 3));
  });
  it.each(['bytes', 'base', 'prior', 'model', 'query', 'vector', 'chunks', 'raw'])('rejects invalid overlay %s', async failure => {
    const { index, manifest } = input();
    if (failure === 'base') index.baseIndexSha256 = '0'.repeat(64);
    if (failure === 'prior') index.supplementalIndexSha256 = '0'.repeat(64);
    if (failure === 'model') index.model = { ...index.model, revision: '0'.repeat(40) };
    if (failure === 'query') index.queries['SEC-013']!.text = 'PAGE_CANARY';
    if (failure === 'vector') index.queries['SEC-013']!.vector = [1];
    if (failure === 'chunks' || failure === 'raw') Object.assign(index, { [failure]: 'UNTRUSTED_CANARY' });
    const text = JSON.stringify(index);
    await expect(load(text, { ...manifest, indexSha256: failure === 'bytes' ? '0'.repeat(64) : hash(text) })).rejects.toThrow();
  });
  it('validates inherited supplemental bytes and leaves all six historical rankings identical', async () => {
    const { text, manifest } = input();
    await expect(createClientSideRetriever(baseText, baseManifest, priorText + ' ', priorManifest, text, manifest)).rejects.toThrow();
    await load();
    const legacy = await createRetriever(baseText, baseManifest), supplemental = await createSupplementalRetriever(baseText, baseManifest, priorText, priorManifest);
    for (const [path, retrieve] of [['knowledge/v1/evaluation.json', legacy], ['knowledge/v1.1/evaluation.json', supplemental]] as const) {
      for (const row of JSON.parse(read(path)).results) expect(retrieve(row.ruleId as never).map(hit => [hit.chunkId, hit.score])).toEqual(row.top.map((hit: { chunkId: string; score: number }) => [hit.chunkId, hit.score]));
    }
  });
});
