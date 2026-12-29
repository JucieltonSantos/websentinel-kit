import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import queryUrl from '../../knowledge/v1.3/index.json?url';
import baseUrl from '../../knowledge/v1/index.json?url';
import clientUrl from '../../knowledge/v1.2/index.json?url';
import priorUrl from '../../knowledge/v1.1/index.json?url';
import manifest from '../../knowledge/v1.3/manifest.json';
import { createPolicyValidationRetriever, createClientSideRetriever, createRetriever, createSupplementalRetriever } from '../../src/knowledge/retrieve';
import { translateExcerpt } from '../../src/i18n/knowledge';
import translations from '../../src/i18n/owasp-pt.json';
import { completeState } from '../fixtures/scan';

const read = (path: string) => readFileSync(path, 'utf8');
const json = (path: string) => JSON.parse(read(path));
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const evaluation = json('knowledge/v1.3/evaluation.json'), freeze = json('knowledge/v1.3/freeze.json'), relevance = json('knowledge/v1.3/relevance.json');
const baseText = read('knowledge/v1/index.json'), priorText = read('knowledge/v1.1/index.json'), clientText = read('knowledge/v1.2/index.json'), queryText = read('knowledge/v1.3/index.json');
const base = json('knowledge/v1/manifest.json'), prior = json('knowledge/v1.1/manifest.json'), client = json('knowledge/v1.2/manifest.json');
const legacyIds = ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015', 'SEC-013', 'SEC-014'] as const;
const allText = (url: string) => url === queryUrl ? queryText : url === clientUrl ? clientText : url === priorUrl ? priorText : baseText;
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
describe('v1.3 frozen semantic increment', () => {
  it('preserves frozen history with only the authorized package version change', () => {
    expect(Object.keys(freeze.historicalFiles)).toHaveLength(39);
    for (const [path, digest] of Object.entries(freeze.historicalFiles)) {
      const text = read(path);
      if (path === 'package.json') {
        // The v1.3.1 release authorizes only another version bump; keep the v1.3 ledger immutable.
        expect(JSON.parse(text).version).toBe('1.3.1');
        expect(manifest.authorizedHistoricalChanges['package.json']).toMatchObject({ fromVersion: '1.2.0', toVersion: '1.3.0', approvedOn: '2026-12-23', change: 'version only', baselineSha256: digest });
        expect(hash(text.replace('"version": "1.3.1"', '"version": "1.2.0"'))).toBe(digest);
      } else expect(hash(text)).toBe(digest);
    }
    expect(evaluation.historicalFilesPreserved).toBe(38);
    expect(evaluation.authorizedHistoricalChanges).toEqual(manifest.authorizedHistoricalChanges);
    expect(hash(read('knowledge/v1.3/relevance.json'))).toBe(freeze.relevanceSha256);
    expect(hash(read('knowledge/v1.3/freeze.json'))).toBe(manifest.freezeSha256);
    expect(hash(queryText)).toBe(manifest.indexSha256);
    expect(Buffer.byteLength(queryText)).toBe(manifest.indexBytes);
    expect(hash(JSON.stringify(Object.fromEntries(freeze.historicalTranslations.entryIds.map((id: string) => [id, (translations as Record<string, unknown>)[id]]))))).toBe(freeze.historicalTranslations.sha256);
    expect(freeze.historicalTranslations.entryIds).toHaveLength(21);
    expect(relevance.criteriaFrozenBeforeRanking).toBe(true);
    expect(relevance.humanReview).toBe('PENDING');
  });
  it('adds only two query vectors using the verified historical model and offline pipeline', () => {
    const index = JSON.parse(queryText);
    expect(Object.keys(index.queries)).toEqual(['SEC-011', 'SEC-012']);
    expect(index).not.toHaveProperty('chunks'); expect(index).not.toHaveProperty('sources');
    expect(manifest.model).toEqual(base.model); expect(manifest.model).toEqual(client.model);
    expect(manifest.modelLicense).toEqual(json('knowledge/model/provenance.json'));
    expect(manifest.generation).toMatchObject({ generatedQueryVectors: 2, generatedChunkVectors: 0, historicalVectorsRegenerated: false, modelFilesVerified: true, modelDownloadRequired: true, offline: true, version: '4.3.2' });
    expect(manifest.chunkCountReused).toBe(194);
    expect(manifest.quality.humanReview).toBe('APPROVED'); expect(evaluation.humanReview).toBe('APPROVED');
    expect(manifest.humanReviewRecord).toMatchObject({ decision: 'APPROVED', disposition: 'APPROVED WITH DOCUMENTED LIMITATIONS', date: '2026-12-23', manualInternationalizationChecksConfirmed: 5 });
  });
  it('reproduces the first evaluation including irrelevant CSP results for SRI', async () => {
    const retrieve = await createPolicyValidationRetriever(baseText, base, priorText, prior, client, queryText, manifest);
    for (const row of evaluation.results) {
      const ids = relevance.canonical.find((r: { ruleId: string }) => r.ruleId === row.ruleId).relevantChunkIds;
      expect(retrieve(row.ruleId).map(hit => ({ ...hit, relevant: ids.includes(hit.chunkId) }))).toEqual(row.top);
      expect(row.hitAt3).toBe(1);
      expect(row.precisionAt3).toBe(row.top.filter((hit: { relevant: boolean }) => hit.relevant).length / 3);
    }
    expect(evaluation.results.map((row: { precisionAt3: number }) => row.precisionAt3)).toEqual([2 / 3, 1 / 3]);
    expect(evaluation.results[1].top.slice(0, 2).map((hit: { relevant: boolean }) => hit.relevant)).toEqual([false, false]);
    expect(evaluation.meanPrecisionAt3).toBe(0.5); expect(evaluation.metricsMet).toBe(true);
  });
  it('preserves exactly all eight historical rankings and scores', async () => {
    const routes = [await createRetriever(baseText, base), await createSupplementalRetriever(baseText, base, priorText, prior), await createClientSideRetriever(baseText, base, priorText, prior, clientText, client)];
    for (const [i, version] of ['v1', 'v1.1', 'v1.2'].entries()) {
      for (const row of json(`knowledge/${version}/evaluation.json`).results) expect(routes[i]!(row.ruleId as never).map(hit => [hit.chunkId, hit.score])).toEqual(row.top.map((hit: { chunkId: string; score: number }) => [hit.chunkId, hit.score]));
    }
    expect(Object.values(evaluation.historicalRankingsPreserved)).toEqual(Array(8).fill(true));
  });
  it('binds all six PT adaptations to original source revision and text, preserving fallback', async () => {
    for (const row of evaluation.results) for (const hit of row.top) {
      const excerpt = { id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: hit.text };
      expect(await translateExcerpt(excerpt)).toBe((translations as Record<string, { text: string }>)[hit.chunkId]?.text);
      expect(await translateExcerpt(excerpt)).not.toBeNull();
      expect(await translateExcerpt({ ...excerpt, text: hit.text + 'CANARY' })).toBeNull();
      expect(await translateExcerpt({ ...excerpt, revision: '0'.repeat(40) })).toBeNull();
    }
  });
  it('retrieves both rules through packaged files only, without accepting page data or changing ten evaluations', async () => {
    const fetch = vi.fn(async (url: string) => new Response(allText(url))); vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(), before = JSON.stringify(scan);
    for (const rule of ['SEC-011', 'SEC-012'] as const) {
      const result = await getRelatedKnowledge(rule); expect(result.status).toBe('AVAILABLE');
      if (result.status === 'AVAILABLE') expect(result.hits).toEqual(evaluation.results.find((r: { ruleId: string }) => r.ruleId === rule).top.map(({ relevant, ...hit }: { relevant: boolean }) => hit));
    }
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls.every(call => call.length === 1)).toBe(true);
    expect(fetch.mock.calls.map(call => call[0]).sort()).toEqual([baseUrl, priorUrl, queryUrl].sort());
    expect(JSON.stringify(scan)).toBe(before); expect(scan.result.evaluations).toHaveLength(10);
  });
  it.each(['missing', 'corrupt', 'throws'])('isolates a %s policy index and preserves all eight routes and deterministic scan', async failure => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url !== queryUrl) return new Response(allText(url));
      if (failure === 'throws') throw new Error('CANARY');
      return new Response(failure === 'missing' ? '' : 'corrupt', { status: failure === 'missing' ? 404 : 200 });
    }));
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(), before = JSON.stringify(scan);
    for (const rule of ['SEC-011', 'SEC-012'] as const) expect(await getRelatedKnowledge(rule)).toEqual({ status: 'UNAVAILABLE', hits: [] });
    for (const rule of legacyIds) expect((await getRelatedKnowledge(rule)).status).toBe('AVAILABLE');
    expect(JSON.stringify(scan)).toBe(before);
  });
  it('keeps new routes available when the independent v1.2 query bytes are corrupt', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(url === clientUrl ? 'corrupt' : allText(url))));
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    expect((await getRelatedKnowledge('SEC-013')).status).toBe('UNAVAILABLE');
    for (const rule of ['SEC-011', 'SEC-012'] as const) expect((await getRelatedKnowledge(rule)).status).toBe('AVAILABLE');
  });
});
