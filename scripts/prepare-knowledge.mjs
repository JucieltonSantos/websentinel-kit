// Build-time audit/derivation only. No model loading, network or browser runtime.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { retrieve, seal } from '../spikes/005-local-rag/retrieve.mjs';

const original = new URL('../spikes/005-local-rag/', import.meta.url);
const output = new URL('../knowledge/', import.meta.url);
const hash = value => createHash('sha256').update(value).digest('hex');
const expected = {
  'corpus.json': 'fd976e54a028dc9ca30b51947e665226e810b682237026148b8673b1bdf43d1f',
  'index.json': '3e8b5ec04a59ec8e0416b5ad26af300b9dcd1f6f557a2eb8b7816949d36a228d',
  'relevance.json': '75f9d9f836a88f543d6f3687fcfbbab2b7ec9f7fe294e09b2b2fbaf6dcde0f12',
  'evaluation.json': '63fd0d15c0eae73751bc893ca9b460c7e45711d0f2b9579c286754d2a7313006',
};
const inputs = {};
for (const [name, digest] of Object.entries(expected)) {
  const bytes = await readFile(new URL(name, original));
  if (hash(bytes) !== digest) throw new Error(`Historical artifact changed: ${name}`);
  inputs[name] = JSON.parse(bytes);
}
const labelsBytes = await readFile(new URL('relevance.json', output));
const relevanceSha256 = 'a84b481234e58d21d6fb3af99bc331cc1f773086ddd51bbc513ef94ce2a58825';
if (hash(labelsBytes) !== relevanceSha256) throw new Error('Predeclared relevance changed; approval and a new evaluation version are required');
const relevance = JSON.parse(labelsBytes);
const allowed = new Set(['html5', 'xss', 'csp', 'third-party-js']);
const corpus = { sources: inputs['corpus.json'].sources.filter(source => allowed.has(source.sourceId)), chunks: inputs['corpus.json'].chunks.filter(chunk => allowed.has(chunk.sourceId)) };
const files = {};
for (const source of corpus.sources) {
  const name = source.url.split('/').at(-1);
  const bytes = await readFile(new URL(`sources/${name}`, original));
  if (hash(bytes) !== source.hash) throw new Error(`Source hash mismatch: ${source.sourceId}`);
  files[`sources/${name}`] = bytes;
}
files['sources/LICENSE.md'] = await readFile(new URL('sources/LICENSE.md', original));
const references = new Map(corpus.chunks.map(chunk => [`${chunk.sourceId}:${chunk.revision}:${chunk.chunkId}`, chunk]));
if (references.size !== corpus.chunks.length) throw new Error('Duplicate chunk identity');
for (const chunk of corpus.chunks) if (hash(chunk.text) !== chunk.hash || !corpus.sources.some(source => source.sourceId === chunk.sourceId && source.revision === chunk.revision)) throw new Error('Invalid chunk provenance');
const { integrity, ...payload } = inputs['index.json'];
if (hash(JSON.stringify(payload)) !== integrity) throw new Error('Historical index integrity mismatch');
const queries = Object.fromEntries(relevance.canonical.map(query => [query.ruleId, payload.queries[query.ruleId]]));
const index = seal({ ...payload, queries, chunks: payload.chunks.filter(chunk => allowed.has(chunk.sourceId)) });
if (index.chunks.length !== corpus.chunks.length) throw new Error('Incomplete derived corpus');
for (const chunk of index.chunks) {
  const entry = references.get(`${chunk.sourceId}:${chunk.revision}:${chunk.chunkId}`);
  if (!entry || entry.section !== chunk.section) throw new Error('Unknown embedded chunk reference');
}
const results = relevance.canonical.map(query => {
  const top = retrieve(index, query.ruleId, corpus.sources);
  if (JSON.stringify(top) !== JSON.stringify(retrieve(index, query.ruleId, corpus.sources))) throw new Error('Nondeterministic ranking');
  const ranked = top.map(hit => {
    const chunk = references.get(`${hit.sourceId}:${hit.revision}:${hit.chunkId}`);
    if (!chunk) throw new Error('Unknown retrieved reference');
    return { ...hit, relevant: query.relevant.some(([source, section]) => source === hit.sourceId && section === hit.section), text: chunk.text };
  });
  const eligibleRelevantChunks = corpus.chunks.filter(chunk => query.relevant.some(([source, section]) => source === chunk.sourceId && section === chunk.section)).length;
  const count = ranked.filter(hit => hit.relevant).length;
  return { ruleId: query.ruleId, query: query.query, eligibleRelevantChunks, hitAt3: Number(count > 0), precisionAt3: count / 3, top: ranked };
});
const meanHitAt3 = results.reduce((sum, row) => sum + row.hitAt3, 0) / results.length;
const meanPrecisionAt3 = results.reduce((sum, row) => sum + row.precisionAt3, 0) / results.length;
const precisionCeiling = results.reduce((sum, row) => sum + Math.min(row.eligibleRelevantChunks, 3) / 3, 0) / results.length;
const qualityMet = meanHitAt3 === relevance.thresholds.hitAt3 && meanPrecisionAt3 >= relevance.thresholds.meanPrecisionAt3;
const evaluation = { relevanceSha256, methodology: relevance.methodology, results, meanHitAt3, meanPrecisionAt3, precisionCeiling, thresholds: relevance.thresholds, qualityMet, humanReview: 'PENDING', alternatives: relevance.alternatives.map(query => ({ ...query, reason: 'No precomputed vector exists and the model files are absent; no download or re-encoding was authorized.' })) };
files['corpus.json'] = JSON.stringify(corpus, null, 2) + '\n';
files['index.json'] = JSON.stringify(index) + '\n';
files['evaluation.json'] = JSON.stringify(evaluation, null, 2) + '\n';
const artifact = content => ({ sha256: hash(content), bytes: Buffer.byteLength(content) });
const manifest = {
  version: 1, status: 'BASELINE_QUALITY_GATE_NOT_MET', originalArtifacts: expected, relevanceSha256,
  derivation: 'Retain every chunk and unchanged embedding from the four approved sources; retain four unchanged canonical query vectors. No re-embedding, re-chunking or manual ranking selection.',
  sources: corpus.sources, chunks: index.chunks.length, dimensions: index.dimensions,
  model: { id: index.model, revision: index.claimedModelRevision, fileHashes: index.fileHashes, parameters: index.parameters, localWeightsPresent: false, licenseAudit: 'PENDING: pinned revision license is not confirmed by available historical evidence; no model weights are distributed.' },
  artifacts: Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, artifact(bytes)])),
  qualityGate: { met: qualityMet, meanHitAt3, meanPrecisionAt3, precisionCeiling, humanReview: 'PENDING' },
};
files['manifest.json'] = JSON.stringify(manifest, null, 2) + '\n';
const check = process.argv.includes('--check');
for (const [name, bytes] of Object.entries(files)) {
  const url = new URL(name, output);
  if (check) {
    if (!(await readFile(url)).equals(Buffer.from(bytes))) throw new Error(`Derived artifact is not reproducible: ${name}`);
  } else {
    await mkdir(new URL('./', url), { recursive: true });
    await writeFile(url, bytes);
  }
}
for (const [name, digest] of Object.entries(expected)) if (hash(await readFile(new URL(name, original))) !== digest) throw new Error('Historical artifact was modified');
console.log(JSON.stringify({ verified: true, mode: check ? 'check' : 'derive', sources: corpus.sources.length, chunks: index.chunks.length, indexBytes: Buffer.byteLength(files['index.json']), model: index.model, revision: index.claimedModelRevision, dimensions: index.dimensions, meanHitAt3, meanPrecisionAt3, precisionCeiling, qualityMet, results: results.map(({ ruleId, hitAt3, precisionAt3, top }) => ({ ruleId, hitAt3, precisionAt3, top: top.map(hit => ({ chunkId: hit.chunkId, section: hit.section, relevant: hit.relevant })) })) }, null, 2));
if (!qualityMet) process.exitCode = 2;
