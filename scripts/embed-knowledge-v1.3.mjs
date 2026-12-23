// Authorized offline query-only increment. Never invoked by build or runtime.
import { createHash } from 'node:crypto';
import { readFile, writeFile, access } from 'node:fs/promises';
import { env, pipeline } from '../spikes/005-local-rag/node_modules/@huggingface/transformers/dist/transformers.node.mjs';
import { policyValidationCanonicalQueries } from '../src/knowledge/retrieve.ts';

const hash = value => createHash('sha256').update(value).digest('hex');
const dir = new URL('../knowledge/v1.3/', import.meta.url);
const relevanceBytes = await readFile(new URL('relevance.json', dir));
const relevance = JSON.parse(relevanceBytes);
const freeze = JSON.parse(await readFile(new URL('freeze.json', dir)));
if (hash(relevanceBytes) !== freeze.relevanceSha256 || relevance.criteriaFrozenBeforeRanking !== true || relevance.humanReview !== 'PENDING') throw new Error('Frozen relevance mismatch');
for (const [path, digest] of Object.entries(freeze.historicalFiles)) if (hash(await readFile(new URL(`../${path}`, import.meta.url))) !== digest) throw new Error(`Historical artifact changed: ${path}`);
for (const item of relevance.canonical) if (policyValidationCanonicalQueries[item.ruleId] !== item.query) throw new Error('Frozen query mismatch');
if (relevance.canonical.length !== 2) throw new Error('Exactly two queries required');
try { await access(new URL('index.json', dir)); throw new Error('Query index already exists; historical or new embeddings must not be regenerated'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const base = JSON.parse(await readFile(new URL('../knowledge/v1/manifest.json', import.meta.url)));
const clientSide = JSON.parse(await readFile(new URL('../knowledge/v1.2/manifest.json', import.meta.url)));
const prior = JSON.parse(await readFile(new URL('../knowledge/v1.1/manifest.json', import.meta.url)));
if (base.indexSha256 !== relevance.baseIndexSha256 || prior.indexSha256 !== relevance.supplementalIndexSha256 || clientSide.indexSha256 !== relevance.clientSideIndexSha256 || JSON.stringify(base.model) !== JSON.stringify(prior.model)) throw new Error('Model or ancestry mismatch');
const modelPath = process.env.WSK_EMBEDDING_MODEL_PATH;
if (!modelPath?.startsWith('/')) throw new Error('WSK_EMBEDDING_MODEL_PATH must be an absolute verified local directory');
const provenance = JSON.parse(await readFile(new URL('../knowledge/model/provenance.json', import.meta.url)));
for (const file of provenance.files) {
  const bytes = await readFile(`${modelPath}/${file.file}`);
  if (bytes.length !== file.bytes || hash(bytes) !== file.sha256) throw new Error(`Model integrity failure: ${file.file}`);
}
const library = JSON.parse(await readFile(new URL('../spikes/005-local-rag/node_modules/@huggingface/transformers/package.json', import.meta.url)));
if (library.version !== prior.generation.version) throw new Error('Existing embedding library version mismatch');
env.allowRemoteModels = false;
env.allowLocalModels = true;
const extractor = await pipeline('feature-extraction', modelPath, { dtype: 'q8', device: 'cpu', local_files_only: true });
const queries = {};
for (const { ruleId, query } of relevance.canonical) {
  const vector = Array.from((await extractor(query, { pooling: 'mean', normalize: true, truncation: true, max_length: 512 })).data);
  if (vector.length !== 384 || vector.some(value => !Number.isFinite(value)) || Math.abs(Math.hypot(...vector) - 1) > 0.0001) throw new Error('Invalid normalized MiniLM vector');
  queries[ruleId] = { text: query, vector };
}
const index = { version: 1, baseIndexSha256: base.indexSha256, supplementalIndexSha256: prior.indexSha256, clientSideIndexSha256: clientSide.indexSha256, model: base.model, queries };
const indexBytes = JSON.stringify(index) + '\n';
const manifest = {
  version: 1, indexSha256: hash(indexBytes), indexBytes: Buffer.byteLength(indexBytes),
  baseIndexSha256: base.indexSha256, supplementalIndexSha256: prior.indexSha256, clientSideIndexSha256: clientSide.indexSha256,
  relevanceSha256: freeze.relevanceSha256, freezeSha256: hash(await readFile(new URL('freeze.json', dir))),
  model: base.model, modelLicense: provenance, chunkCountReused: 194,
  generation: { library: library.name, version: library.version, offline: true, ...base.model.parameters, generatedQueryVectors: 2, generatedChunkVectors: 0, historicalVectorsRegenerated: false, modelFilesVerified: true, modelDownloadRequired: process.env.WSK_MODEL_PREPARATION_DOWNLOADED === 'true' },
  quality: { metricsMet: false, humanReview: 'PENDING' },
  historicalTranslations: freeze.historicalTranslations,
};
await writeFile(new URL('index.json', dir), indexBytes);
await writeFile(new URL('manifest.json', dir), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ indexSha256: manifest.indexSha256, relevanceSha256: manifest.relevanceSha256, ...manifest.generation, chunkCountReused: 194 }));
