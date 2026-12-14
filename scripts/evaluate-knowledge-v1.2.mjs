// Reproduce frozen v1.2 relevance metrics and all six historical rankings.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createClientSideRetriever, createRetriever, createSupplementalRetriever } from '../src/knowledge/retrieve.ts';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const json = async path => JSON.parse(await read(path));
const hash = value => createHash('sha256').update(value).digest('hex');
const baseText = await read('knowledge/v1/index.json'), priorText = await read('knowledge/v1.1/index.json'), queryText = await read('knowledge/v1.2/index.json');
const base = await json('knowledge/v1/manifest.json'), prior = await json('knowledge/v1.1/manifest.json'), manifest = await json('knowledge/v1.2/manifest.json');
const relevanceBytes = await read('knowledge/v1.2/relevance.json'), freezeBytes = await read('knowledge/v1.2/freeze.json');
const relevance = JSON.parse(relevanceBytes), freeze = JSON.parse(freezeBytes);
if (hash(relevanceBytes) !== freeze.relevanceSha256 || hash(relevanceBytes) !== manifest.relevanceSha256 || hash(freezeBytes) !== manifest.freezeSha256 || relevance.criteriaFrozenBeforeRanking !== true) throw new Error('Frozen relevance or preservation ledger mismatch');
for (const [path, digest] of Object.entries(freeze.historicalFiles)) if (hash(await readFile(new URL(`../${path}`, import.meta.url))) !== digest) throw new Error(`Historical bytes changed: ${path}`);
const legacy = await createRetriever(baseText, base), supplemental = await createSupplementalRetriever(baseText, base, priorText, prior);
const historicalRankingsPreserved = {};
for (const [path, retrieve] of [['knowledge/v1/evaluation.json', legacy], ['knowledge/v1.1/evaluation.json', supplemental]]) {
  for (const row of (await json(path)).results) {
    const after = retrieve(row.ruleId).map(hit => [hit.chunkId, hit.score]);
    if (JSON.stringify(after) !== JSON.stringify(row.top.map(hit => [hit.chunkId, hit.score]))) throw new Error(`Historical ranking changed: ${row.ruleId}`);
    historicalRankingsPreserved[row.ruleId] = true;
  }
}
const retrieve = await createClientSideRetriever(baseText, base, priorText, prior, queryText, manifest);
const results = relevance.canonical.map(({ ruleId, query, relevantChunkIds }) => {
  const top = retrieve(ruleId).map(hit => ({ ...hit, relevant: relevantChunkIds.includes(hit.chunkId) }));
  const count = top.filter(hit => hit.relevant).length;
  return { ruleId, query, top, hitAt3: Number(count > 0), precisionAt3: count / 3 };
});
const meanHitAt3 = results.reduce((sum, row) => sum + row.hitAt3, 0) / 2;
const meanPrecisionAt3 = results.reduce((sum, row) => sum + row.precisionAt3, 0) / 2;
const metricsMet = results.every(row => row.hitAt3 >= relevance.thresholds.hitAt3PerRule) && meanPrecisionAt3 >= relevance.thresholds.meanPrecisionAt3;
const humanReview = manifest.quality.humanReview;
if (!['PENDING', 'APPROVED'].includes(humanReview)) throw new Error('Invalid human review status');
if (humanReview === 'APPROVED' && manifest.humanReviewRecord?.decision !== 'APPROVED') throw new Error('Missing human approval record');
const evaluation = { indexSha256: manifest.indexSha256, baseIndexSha256: base.indexSha256, supplementalIndexSha256: prior.indexSha256, relevanceSha256: manifest.relevanceSha256, freezeSha256: manifest.freezeSha256, criteriaFrozenBeforeRanking: true, methodology: relevance.policy, thresholds: relevance.thresholds, chunkCountReused: 194, results, meanHitAt3, meanPrecisionAt3, metricsMet, historicalFilesPreserved: Object.keys(freeze.historicalFiles).length, historicalRankingsPreserved, humanReview };
const bytes = JSON.stringify(evaluation, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (bytes !== await read('knowledge/v1.2/evaluation.json')) throw new Error('Evaluation is not reproducible');
  if (manifest.quality.metricsMet !== metricsMet || manifest.quality.humanReview !== evaluation.humanReview) throw new Error('Quality status mismatch');
} else {
  await writeFile(new URL('../knowledge/v1.2/evaluation.json', import.meta.url), bytes);
  manifest.quality = { metricsMet, hitAt3PerRule: Object.fromEntries(results.map(row => [row.ruleId, row.hitAt3])), meanHitAt3, meanPrecisionAt3, humanReview };
  await writeFile(new URL('../knowledge/v1.2/manifest.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(JSON.stringify({ metricsMet, meanHitAt3, meanPrecisionAt3, historicalRankingsPreserved, results: results.map(({ top, ...row }) => ({ ...row, top: top.map(({ chunkId, sourceId, score, relevant }) => ({ chunkId, sourceId, score, relevant })) })) }, null, 2));
if (!metricsMet) process.exitCode = 2;
