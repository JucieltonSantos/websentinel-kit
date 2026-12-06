// Same Chrome-compatible retriever used by the UI; Node is only the file harness.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRetriever, cosine } from '../src/knowledge/retrieve.ts';
const base = new URL('../knowledge/v1/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const text = await readFile(new URL('index.json', base), 'utf8');
const manifest = JSON.parse(await readFile(new URL('manifest.json', base)));
const labelsBytes = await readFile(new URL('relevance.json', base));
if (sha(labelsBytes) !== manifest.relevanceSha256) throw new Error('Frozen relevance changed');
const labels = JSON.parse(labelsBytes);
const index = JSON.parse(text);
const retrieve = await createRetriever(text, manifest);
const assess = (ruleId, query, top) => {
  const relevant = new Set(labels.canonical.find(entry => entry.ruleId === ruleId).relevantChunkIds);
  const ranked = top.map(hit => ({ ...hit, relevant: relevant.has(hit.chunkId) }));
  const count = ranked.filter(hit => hit.relevant).length;
  return { ruleId, query, hitAt3: Number(count > 0), precisionAt3: count / 3, top: ranked };
};
const results = labels.canonical.map(query => assess(query.ruleId, query.query, retrieve(query.ruleId)));
const vectors = JSON.parse(await readFile(new URL('alternatives.json', base)));
const alternatives = vectors.map(query => {
  const top = index.chunks.map(chunk => {
    const source = index.sources.find(source => source.sourceId === chunk.sourceId);
    return { chunkId: chunk.chunkId, sourceId: chunk.sourceId, revision: chunk.revision, section: chunk.section, text: chunk.text, url: source.url, title: source.title, license: source.license, score: cosine(chunk.vector, query.vector) };
  }).sort((a, b) => b.score - a.score || (a.chunkId < b.chunkId ? -1 : a.chunkId > b.chunkId ? 1 : 0)).slice(0, 3);
  return { id: query.id, ...assess(query.ruleId, query.query, top) };
});
const meanHitAt3 = results.reduce((sum, row) => sum + row.hitAt3, 0) / 4;
const meanPrecisionAt3 = results.reduce((sum, row) => sum + row.precisionAt3, 0) / 4;
const metricsMet = meanHitAt3 === 1 && meanPrecisionAt3 >= 0.5;
const evaluation = { corpusSha256: manifest.corpusSha256, relevanceSha256: manifest.relevanceSha256, methodology: labels.policy, results, meanHitAt3, meanPrecisionAt3, metricsMet, humanReview: 'PENDING', alternatives };
const bytes = JSON.stringify(evaluation, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (bytes !== await readFile(new URL('evaluation.json', base), 'utf8')) throw new Error('Evaluation is not reproducible');
} else {
  await writeFile(new URL('evaluation.json', base), bytes);
  manifest.quality = { metricsMet, meanHitAt3, meanPrecisionAt3, humanReview: 'PENDING' };
  await writeFile(new URL('manifest.json', base), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(JSON.stringify({ metricsMet, meanHitAt3, meanPrecisionAt3, humanReview: 'PENDING', results: results.map(row => ({ ruleId: row.ruleId, hitAt3: row.hitAt3, precisionAt3: row.precisionAt3, top: row.top.map(hit => hit.chunkId) })), alternatives: alternatives.map(row => ({ id: row.id, hitAt3: row.hitAt3, precisionAt3: row.precisionAt3 })) }, null, 2));
if (!metricsMet) process.exitCode = 2;
