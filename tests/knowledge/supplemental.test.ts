import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import baseIndex from '../../knowledge/v1/index.json';
import baseManifest from '../../knowledge/v1/manifest.json';
import { createRetriever, createSupplementalRetriever, supplementalCanonicalQueries } from '../../src/knowledge/retrieve';

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const unitVector = (index: number) => Array.from({ length: 384 }, (_, position) => position === index ? 1 : 0);
const baseIndexText = readFileSync('knowledge/v1/index.json', 'utf8');
const tlsSource = {
  sourceId: 'tls', title: 'Transport Layer Security', revision: 'f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89',
  hash: '9ee01542698c08958d7dbb295be4c1e44db447d8406113d69220c43fea811e62', license: 'CC-BY-SA-4.0',
  url: 'https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Transport_Layer_Security_Cheat_Sheet.md',
};
const tlsChunk = {
  sourceId: 'tls', revision: tlsSource.revision, parentChunkId: 'tls-use-tls-for-all-pages',
  chunkId: 'tls-use-tls-for-all-pages-001', section: 'Use TLS For All Pages',
  text: 'TLS should be used for all pages.', hash: digest('TLS should be used for all pages.'), vector: unitVector(0),
};
function overlayIndex(baseIndexSha256: string) {
  return {
    version: 1,
    baseIndexSha256,
    model: baseIndex.model,
    sources: [tlsSource],
    queries: {
      'SEC-002': { text: supplementalCanonicalQueries['SEC-002'], vector: unitVector(0) },
      'SEC-015': { text: supplementalCanonicalQueries['SEC-015'], vector: unitVector(0) },
    },
    chunks: [tlsChunk],
  };
}
function supplementalManifest(indexText: string, baseIndexSha256 = baseManifest.indexSha256) {
  return {
    indexSha256: digest(indexText),
    baseIndexSha256,
    sources: [tlsSource],
    references: [{ sourceId: tlsSource.sourceId, revision: tlsSource.revision, parentChunkId: tlsChunk.parentChunkId, chunkId: tlsChunk.chunkId, section: tlsChunk.section, hash: tlsChunk.hash }],
  };
}

describe('supplemental semantic queries', () => {
  it('ranks the unchanged base chunks together with only the new supplemental chunk', async () => {
    const baseText = baseIndexText;
    const overlayText = JSON.stringify(overlayIndex(baseManifest.indexSha256));
    const retrieve = await createSupplementalRetriever(baseText, baseManifest, overlayText, supplementalManifest(overlayText));
    const hits = retrieve('SEC-015');
    expect(hits).toHaveLength(3);
    expect(hits[0]).toMatchObject({ chunkId: tlsChunk.chunkId, sourceId: 'tls', title: tlsSource.title, revision: tlsSource.revision });
    expect(hits[0]?.url).toBe(tlsSource.url);
    expect(hits.every(hit => Number.isFinite(hit.score) && hit.score >= -1 && hit.score <= 1)).toBe(true);
  });

  it('rejects supplemental queries bound to a different base index', async () => {
    const baseText = baseIndexText;
    const overlayText = JSON.stringify(overlayIndex('0'.repeat(64)));
    await expect(createSupplementalRetriever(baseText, baseManifest, overlayText, supplementalManifest(overlayText, '0'.repeat(64)))).rejects.toThrow();
  });

  it('keeps canonical queries free of page-derived values and fixed to the two new rules', () => {
    expect(Object.keys(supplementalCanonicalQueries).sort()).toEqual(['SEC-002', 'SEC-015']);
    expect(JSON.stringify(supplementalCanonicalQueries)).not.toMatch(/https?:\/\/|nonce-|token=|password/i);
  });

  it('leaves legacy query ranking unchanged when supplemental rules are requested', async () => {
    const baseText = baseIndexText;
    const legacy = await createRetriever(baseText, baseManifest);
    const overlayText = JSON.stringify(overlayIndex(baseManifest.indexSha256));
    await createSupplementalRetriever(baseText, baseManifest, overlayText, supplementalManifest(overlayText));
    const evaluation = JSON.parse(readFileSync('knowledge/v1/evaluation.json', 'utf8'));
    for (const ruleId of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010'] as const) {
      const expected = evaluation.results.find((result: { ruleId: string }) => result.ruleId === ruleId).top;
      expect(legacy(ruleId).map(hit => [hit.chunkId, hit.score])).toEqual(expected.map((hit: { chunkId: string; score: number }) => [hit.chunkId, hit.score]));
    }
  });
});
