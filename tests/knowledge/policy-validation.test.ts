import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { policyValidationCanonicalQueries, createPolicyValidationRetriever } from '../../src/knowledge/retrieve';

const read = (path: string) => readFileSync(path, 'utf8');
const baseText = read('knowledge/v1/index.json'), priorText = read('knowledge/v1.1/index.json');
const base = JSON.parse(read('knowledge/v1/manifest.json')), prior = JSON.parse(read('knowledge/v1.1/manifest.json')), client = JSON.parse(read('knowledge/v1.2/manifest.json'));
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function input() {
  const index = { version: 1, baseIndexSha256: base.indexSha256, supplementalIndexSha256: prior.indexSha256, clientSideIndexSha256: client.indexSha256, model: base.model, queries: Object.fromEntries(Object.entries(policyValidationCanonicalQueries).map(([rule, text]) => [rule, { text, vector: Array.from({ length: 384 }, (_, i) => Number(i === 0)) }])) };
  const text = JSON.stringify(index);
  return { index, text, manifest: { indexSha256: hash(text), baseIndexSha256: base.indexSha256, supplementalIndexSha256: prior.indexSha256, clientSideIndexSha256: client.indexSha256 } };
}
const load = (text = input().text, manifest = input().manifest) => createPolicyValidationRetriever(baseText, base, priorText, prior, client, text, manifest);
describe('policy validation query-only overlay', () => {
  it('accepts exactly the two frozen queries and reuses deterministic cosine ranking', async () => {
    const frozen = JSON.parse(read('knowledge/v1.3/relevance.json'));
    expect(Object.keys(policyValidationCanonicalQueries)).toEqual(['SEC-011', 'SEC-012']);
    for (const row of frozen.canonical) expect(policyValidationCanonicalQueries[row.ruleId as keyof typeof policyValidationCanonicalQueries]).toBe(row.query);
    const retrieve = await load();
    for (const rule of ['SEC-011', 'SEC-012'] as const) {
      const hits = retrieve(rule);
      expect(hits).toHaveLength(3); expect(retrieve(rule)).toEqual(hits);
      expect(hits.every(hit => Number.isFinite(hit.score) && hit.license === 'CC-BY-SA-4.0')).toBe(true);
    }
    expect(() => retrieve('SEC-010' as never)).toThrow();
    expect(() => retrieve('__proto__' as never)).toThrow();
  });
  it.each(['bytes', 'base', 'prior', 'client', 'model', 'query', 'vector', 'chunks', 'sources', 'raw'])('rejects invalid overlay %s', async failure => {
    const { index, manifest } = input();
    if (failure === 'base') index.baseIndexSha256 = '0'.repeat(64);
    if (failure === 'prior') index.supplementalIndexSha256 = '0'.repeat(64);
    if (failure === 'client') index.clientSideIndexSha256 = '0'.repeat(64);
    if (failure === 'model') index.model = { ...index.model, revision: '0'.repeat(40) };
    if (failure === 'query') index.queries['SEC-011']!.text = 'PAGE_CANARY';
    if (failure === 'vector') index.queries['SEC-012']!.vector = [1];
    if (['chunks', 'sources', 'raw'].includes(failure)) Object.assign(index, { [failure]: 'PAGE_CANARY' });
    const text = JSON.stringify(index);
    await expect(load(text, { ...manifest, indexSha256: failure === 'bytes' ? '0'.repeat(64) : hash(text) })).rejects.toThrow();
  });
  it('rejects inherited corruption and incompatible client-side ancestry', async () => {
    const { text, manifest } = input();
    await expect(createPolicyValidationRetriever(baseText + ' ', base, priorText, prior, client, text, manifest)).rejects.toThrow();
    await expect(createPolicyValidationRetriever(baseText, base, priorText + ' ', prior, client, text, manifest)).rejects.toThrow();
    await expect(createPolicyValidationRetriever(baseText, base, priorText, prior, { ...client, baseIndexSha256: '0'.repeat(64) }, text, manifest)).rejects.toThrow();
  });
});
