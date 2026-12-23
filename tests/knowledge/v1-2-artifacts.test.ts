import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import queryUrl from '../../knowledge/v1.2/index.json?url';
import priorUrl from '../../knowledge/v1.1/index.json?url';
import manifest from '../../knowledge/v1.2/manifest.json';
import { clientSideCanonicalQueries, createClientSideRetriever } from '../../src/knowledge/retrieve';
import { translateExcerpt } from '../../src/i18n/knowledge';
import translations from '../../src/i18n/owasp-pt.json';
import { completeState } from '../fixtures/scan';

const read = (path: string) => readFileSync(path, 'utf8');
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const evaluation = JSON.parse(read('knowledge/v1.2/evaluation.json'));
const freeze = JSON.parse(read('knowledge/v1.2/freeze.json'));
const baseText = read('knowledge/v1/index.json'), priorText = read('knowledge/v1.1/index.json'), queryText = read('knowledge/v1.2/index.json');
const baseManifest = JSON.parse(read('knowledge/v1/manifest.json')), priorManifest = JSON.parse(read('knowledge/v1.1/manifest.json'));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
describe('v1.2 frozen query-only artifacts', () => {
  it('preserves all historical bytes and binds frozen labels, query vectors and model provenance', () => {
    for (const [path, digest] of Object.entries(freeze.historicalFiles)) expect(hash(read(path))).toBe(digest);
    expect(hash(read('knowledge/v1.2/relevance.json'))).toBe(freeze.relevanceSha256);
    expect(hash(read('knowledge/v1.2/freeze.json'))).toBe(manifest.freezeSha256);
    expect(hash(queryText)).toBe(manifest.indexSha256);
    expect(Buffer.byteLength(queryText)).toBe(manifest.indexBytes);
    const index = JSON.parse(queryText);
    expect(index).not.toHaveProperty('chunks'); expect(index).not.toHaveProperty('sources');
    expect(Object.keys(index.queries)).toEqual(['SEC-013', 'SEC-014']);
    expect(manifest.model).toEqual(baseManifest.model); expect(manifest.model).toEqual(priorManifest.model);
    expect(manifest.modelLicense).toEqual(JSON.parse(read('knowledge/model/provenance.json')));
    expect(manifest.generation).toMatchObject({ generatedQueryVectors: 2, generatedChunkVectors: 0, historicalVectorsRegenerated: false, offline: true, modelFilesVerified: true });
    expect(manifest.chunkCountReused).toBe(194);
    expect(manifest.quality.humanReview).toBe('APPROVED');
    expect(evaluation.humanReview).toBe('APPROVED');
    const historicalTranslations = Object.fromEntries(manifest.historicalTranslations.entryIds.map(id => [id, (translations as Record<string, unknown>)[id]]));
    expect(hash(JSON.stringify(historicalTranslations))).toBe(manifest.historicalTranslations.sha256);
  });
  it('reproduces the first frozen evaluation without changing a single relevance label', async () => {
    const retrieve = await createClientSideRetriever(baseText, baseManifest, priorText, priorManifest, queryText, manifest);
    const relevance = JSON.parse(read('knowledge/v1.2/relevance.json'));
    for (const row of evaluation.results) {
      const ids = relevance.canonical.find((item: { ruleId: string }) => item.ruleId === row.ruleId).relevantChunkIds;
      expect(retrieve(row.ruleId).map(hit => ({ ...hit, relevant: ids.includes(hit.chunkId) }))).toEqual(row.top);
      expect(row.hitAt3).toBe(1);
    }
    expect(evaluation.results[0].top[2]).toMatchObject({ chunkId: 'csp-017-001', relevant: false });
    expect(evaluation.meanPrecisionAt3).toBeGreaterThanOrEqual(0.5);
    expect(evaluation.metricsMet).toBe(true);
    expect(Object.values(evaluation.historicalRankingsPreserved)).toEqual(Array(6).fill(true));
  });
  it('reuses existing translations and provides integrity-bound translations for all six results', async () => {
    for (const row of evaluation.results) for (const hit of row.top) {
      const excerpt = { id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: hit.text };
      expect(await translateExcerpt(excerpt)).toBe((translations as Record<string, { text: string }>)[hit.chunkId]?.text);
      expect(await translateExcerpt(excerpt)).not.toBeNull();
      expect(await translateExcerpt({ ...excerpt, text: hit.text + 'CHANGED' })).toBeNull();
      expect(await translateExcerpt({ ...excerpt, revision: '0'.repeat(40) })).toBeNull();
    }
    expect(Object.keys(clientSideCanonicalQueries)).toHaveLength(2);
  });
  it('fetches only packaged indexes with fixed rule IDs and preserves the deterministic scan', async () => {
    const fetch = vi.fn(async (url: string) => new Response(url === queryUrl ? queryText : url === priorUrl ? priorText : baseText));
    vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(), before = JSON.stringify(scan);
    for (const rule of ['SEC-013', 'SEC-014'] as const) {
      const state = await getRelatedKnowledge(rule);
      expect(state.status).toBe('AVAILABLE');
      if (state.status === 'AVAILABLE') expect(state.hits).toEqual(evaluation.results.find((row: { ruleId: string }) => row.ruleId === rule).top.map(({ relevant, ...hit }: { relevant: boolean }) => hit));
    }
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls.every(call => call.length === 1 && !String(call[0]).includes('CANARY'))).toBe(true);
    expect(JSON.stringify(scan)).toBe(before);
    expect(scan.result.evaluations).toHaveLength(10);
  });
  it.each(['missing', 'corrupt'])('isolates %s new query index and keeps all six previous routes available', async failure => {
    const fetch = vi.fn(async (url: string) => url === queryUrl ? new Response(failure === 'missing' ? '' : 'corrupt', { status: failure === 'missing' ? 404 : 200 }) : new Response(url === priorUrl ? priorText : baseText));
    vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(), before = JSON.stringify(scan);
    for (const rule of ['SEC-013', 'SEC-014'] as const) expect(await getRelatedKnowledge(rule)).toEqual({ status: 'UNAVAILABLE', hits: [] });
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015'] as const) expect((await getRelatedKnowledge(rule)).status).toBe('AVAILABLE');
    expect(JSON.stringify(scan)).toBe(before);
  });
});
