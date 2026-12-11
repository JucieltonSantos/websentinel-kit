// Evaluate v1.1 queries against the frozen union of the v1 base and supplemental chunks.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRetriever, createSupplementalRetriever } from '../src/knowledge/retrieve.ts';

const hash = value => createHash('sha256').update(value).digest('hex');
const baseDir = new URL('../knowledge/v1/', import.meta.url);
const overlayDir = new URL('../knowledge/v1.1/', import.meta.url);
const baseText = await readFile(new URL('index.json', baseDir), 'utf8');
const baseManifest = JSON.parse(await readFile(new URL('manifest.json', baseDir), 'utf8'));
const historicalEvaluationText = await readFile(new URL('evaluation.json', baseDir), 'utf8');
const historicalEvaluation = JSON.parse(historicalEvaluationText);
const overlayText = await readFile(new URL('index.json', overlayDir), 'utf8');
const manifestText = await readFile(new URL('manifest.json', overlayDir), 'utf8');
const manifest = JSON.parse(manifestText);
const relevanceBytes = await readFile(new URL('relevance.json', overlayDir));
const relevance = JSON.parse(relevanceBytes);
if (hash(baseText) !== baseManifest.indexSha256 || hash(baseText) !== manifest.baseIndexSha256 || hash(baseText) !== relevance.baseIndexSha256) throw new Error('Base v1 integrity mismatch');
if (hash(overlayText) !== manifest.indexSha256 || hash(relevanceBytes) !== manifest.relevanceSha256) throw new Error('Supplemental artifact integrity mismatch');
if (relevance.criteriaFrozenBeforeRanking !== true) throw new Error('Relevance criteria were not frozen before ranking');

const legacyRetrieve = await createRetriever(baseText, baseManifest);
const priorRows = new Map(historicalEvaluation.results.map(row => [row.ruleId, row.top]));
const legacyPreserved = {};
for (const ruleId of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010']) {
  const before = priorRows.get(ruleId);
  const after = legacyRetrieve(ruleId);
  const scores = after.map(hit => [hit.chunkId, hit.score]);
  const expected = before.map(hit => [hit.chunkId, hit.score]);
  if (JSON.stringify(scores) !== JSON.stringify(expected)) throw new Error(`Legacy ranking changed for ${ruleId}`);
  legacyPreserved[ruleId] = true;
}

const retrieve = await createSupplementalRetriever(baseText, baseManifest, overlayText, manifest);
const results = relevance.canonical.map(({ ruleId, query, relevantChunkIds }) => {
  const relevant = new Set(relevantChunkIds);
  const top = retrieve(ruleId).map(hit => ({ ...hit, relevant: relevant.has(hit.chunkId) }));
  const count = top.filter(hit => hit.relevant).length;
  return { ruleId, query, top, hitAt3: Number(count > 0), precisionAt3: count / 3 };
});
const thresholds = relevance.thresholds;
const hitAt3PerRule = Object.fromEntries(results.map(result => [result.ruleId, result.hitAt3]));
const meanHitAt3 = results.reduce((sum, result) => sum + result.hitAt3, 0) / results.length;
const meanPrecisionAt3 = results.reduce((sum, result) => sum + result.precisionAt3, 0) / results.length;
const metricsMet = results.every(result => result.hitAt3 >= thresholds.hitAt3PerRule) && meanPrecisionAt3 >= thresholds.meanPrecisionAt3;
const evaluation = {
  baseIndexSha256: baseManifest.indexSha256,
  supplementalIndexSha256: manifest.indexSha256,
  corpusSha256: manifest.corpusSha256,
  relevanceSha256: manifest.relevanceSha256,
  methodology: relevance.policy,
  criteriaFrozenBeforeRanking: true,
  thresholds,
  baseChunkCountReused: manifest.baseChunkCountReused,
  supplementalChunkCount: manifest.supplementalChunkCount,
  results,
  meanHitAt3,
  meanPrecisionAt3,
  metricsMet,
  legacyRankingsPreserved: legacyPreserved,
  humanReview: relevance.humanReview,
};
const evaluationBytes = JSON.stringify(evaluation, null, 2) + '\n';
const checkOnly = process.argv.includes('--check');
if (checkOnly) {
  if (evaluationBytes !== await readFile(new URL('evaluation.json', overlayDir), 'utf8')) throw new Error('Supplemental evaluation is not reproducible');
} else {
  await writeFile(new URL('evaluation.json', overlayDir), evaluationBytes);
  manifest.quality = { metricsMet, hitAt3PerRule, meanHitAt3, meanPrecisionAt3, humanReview: relevance.humanReview };
  await writeFile(new URL('manifest.json', overlayDir), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(JSON.stringify({ metricsMet, hitAt3PerRule, meanHitAt3, meanPrecisionAt3, legacyRankingsPreserved: legacyPreserved, results: results.map(row => ({ ruleId: row.ruleId, hitAt3: row.hitAt3, precisionAt3: row.precisionAt3, top: row.top.map(hit => ({ chunkId: hit.chunkId, score: hit.score, sourceId: hit.sourceId, revision: hit.revision, relevant: hit.relevant })) })) }, null, 2));
if (!metricsMet) process.exitCode = 2;
