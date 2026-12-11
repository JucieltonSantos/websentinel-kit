import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import supplementalIndexUrl from '../../knowledge/v1.1/index.json?url';
import supplementalManifest from '../../knowledge/v1.1/manifest.json';
import { completeState } from '../fixtures/scan';

const index = readFileSync('knowledge/v1/index.json', 'utf8');
const corpus = readFileSync('knowledge/corpus.json', 'utf8');
const supplementalIndex = readFileSync('knowledge/v1.1/index.json', 'utf8');
const supplementalEvaluation = JSON.parse(readFileSync('knowledge/v1.1/evaluation.json', 'utf8'));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('packaged knowledge and fallback', () => {
  it('loads the index once and the parent corpus only for SEC-006, without changing any ranking', async () => {
    const fetch = vi.fn(async (url: string) => new Response(url.includes('corpus') ? corpus : index)); vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(); const original = JSON.stringify(scan);
    const first = await getRelatedKnowledge('SEC-005');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveProperty('expansion');
    const second = await getRelatedKnowledge('SEC-006');
    expect(first.status).toBe('AVAILABLE'); expect(second.status).toBe('AVAILABLE');
    if (first.status === 'AVAILABLE') expect(first.hits.map(hit => hit.chunkId)).toEqual(['html5-006-002', 'html5-006-001', 'third-party-js-002-001']);
    if (second.status === 'AVAILABLE') {
      expect(second.hits.map(hit => hit.chunkId)).toEqual(['third-party-js-002-001', 'html5-006-002', 'html5-006-001']);
      expect(second.expansion?.status).toBe('AVAILABLE');
      expect(second.expansion?.contexts).toHaveLength(2);
    }
    const frozen = JSON.parse(readFileSync('knowledge/v1/evaluation.json', 'utf8'));
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010'] as const) {
      const state = await getRelatedKnowledge(rule);
      expect(state.status).toBe('AVAILABLE');
      if (state.status === 'AVAILABLE') {
        expect(state.hits).toEqual(frozen.results.find((row: { ruleId: string }) => row.ruleId === rule).top.map(({ relevant, ...hit }: { relevant: boolean }) => hit));
        if (rule !== 'SEC-006') expect(state).not.toHaveProperty('expansion');
      }
    }
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0]).toHaveLength(1);
    expect(String(fetch.mock.calls[0]?.[0])).toContain('index');
    expect(JSON.stringify(scan)).toBe(original);
  });
  it.each(['missing', 'corrupt'])('keeps retrieved hits and deterministic results when the parent corpus is %s', async failure => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.includes('corpus') ? new Response(failure === 'missing' ? '' : 'corrupt', { status: failure === 'missing' ? 404 : 200 }) : new Response(index)));
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(); const original = JSON.stringify(scan);
    const state = await getRelatedKnowledge('SEC-006');
    expect(state.status).toBe('AVAILABLE');
    if (state.status === 'AVAILABLE') {
      expect(state.hits).toHaveLength(3);
      expect(state.expansion).toEqual({ status: 'UNAVAILABLE', contexts: [] });
    }
    expect(JSON.stringify(scan)).toBe(original);
  });
  it.each([new Response('corrupt'), new Response('', { status: 404 })])('returns unavailable on an invalid or missing index, preserving deterministic results', async response => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(); const original = JSON.stringify(scan);
    expect(await getRelatedKnowledge('SEC-005')).toEqual({ status: 'UNAVAILABLE', hits: [] });
    expect(JSON.stringify(scan)).toBe(original);
  });

  it('loads SEC-002 and SEC-015 from the local supplemental overlay and preserves baseline rankings', async () => {
    const fetch = vi.fn(async (url: string) => new Response(url === supplementalIndexUrl ? supplementalIndex : index));
    vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    const scan = completeState(); const before = JSON.stringify(scan);
    for (const ruleId of ['SEC-002', 'SEC-015'] as const) {
      const state = await getRelatedKnowledge(ruleId);
      expect(state.status).toBe('AVAILABLE');
      if (state.status === 'AVAILABLE') {
        const expected = supplementalEvaluation.results.find((row: { ruleId: string }) => row.ruleId === ruleId).top.map(({ relevant, ...hit }: { relevant: boolean }) => hit);
        expect(state.hits).toEqual(expected);
        expect(state.hits).toHaveLength(3);
      }
    }
    expect(fetch).toHaveBeenCalledWith(supplementalIndexUrl);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('index'));
    expect(JSON.stringify(scan)).toBe(before);
    expect(supplementalManifest.quality.metricsMet).toBe(true);
  });

  it.each(['missing', 'corrupt'])('isolates an unavailable supplemental overlay (%s) from legacy retrieval', async failure => {
    const fetch = vi.fn(async (url: string) => url === supplementalIndexUrl
      ? new Response(failure === 'missing' ? '' : 'corrupt', { status: failure === 'missing' ? 404 : 200 })
      : new Response(index));
    vi.stubGlobal('fetch', fetch);
    const { getRelatedKnowledge } = await import('../../src/knowledge/load');
    for (const ruleId of ['SEC-002', 'SEC-015'] as const) {
      expect(await getRelatedKnowledge(ruleId)).toEqual({ status: 'UNAVAILABLE', hits: [] });
    }
    expect((await getRelatedKnowledge('SEC-005')).status).toBe('AVAILABLE');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
