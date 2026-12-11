// Incremental offline generation for v1.1 queries and only newly added chunks.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { AutoTokenizer, env, pipeline } from '../spikes/005-local-rag/node_modules/@huggingface/transformers/dist/transformers.node.mjs';
import { supplementalCanonicalQueries } from '../src/knowledge/retrieve.ts';

const hash = value => createHash('sha256').update(value).digest('hex');
const baseDir = new URL('../knowledge/v1/', import.meta.url);
const overlayDir = new URL('../knowledge/v1.1/', import.meta.url);
const baseText = await readFile(new URL('index.json', baseDir), 'utf8');
const baseManifest = JSON.parse(await readFile(new URL('manifest.json', baseDir), 'utf8'));
const corpusBytes = await readFile(new URL('corpus.json', overlayDir));
const relevanceBytes = await readFile(new URL('relevance.json', overlayDir));
const corpus = JSON.parse(corpusBytes);
const relevance = JSON.parse(relevanceBytes);
if (hash(baseText) !== baseManifest.indexSha256 || hash(baseText) !== corpus.baseIndexSha256 || hash(baseText) !== relevance.baseIndexSha256) throw new Error('Base v1 index integrity mismatch');
if (relevance.criteriaFrozenBeforeRanking !== true) throw new Error('Relevance criteria must be frozen before embedding and ranking');
if (corpus.sources.length !== 1 || corpus.chunks.length > 20) throw new Error('Unexpected supplemental corpus scope');
for (const query of relevance.canonical) if (supplementalCanonicalQueries[query.ruleId] !== query.query) throw new Error(`Unexpected canonical query for ${query.ruleId}`);

const modelPath = process.env.WSK_EMBEDDING_MODEL_PATH;
if (!modelPath?.startsWith('/')) throw new Error('WSK_EMBEDDING_MODEL_PATH must name the verified local model directory');
const provenance = JSON.parse(await readFile(new URL('../knowledge/model/provenance.json', import.meta.url), 'utf8'));
for (const file of provenance.files) {
  const bytes = await readFile(`${modelPath}/${file.file}`);
  if (bytes.length !== file.bytes || hash(bytes) !== file.sha256) throw new Error(`Model hash/size mismatch: ${file.file}`);
}

env.allowRemoteModels = false;
env.allowLocalModels = true;
const tokenizer = await AutoTokenizer.from_pretrained(modelPath, { local_files_only: true });
const tokenCount = async text => (await tokenizer(text, { truncation: false })).input_ids.dims[1];
for (const chunk of corpus.chunks) {
  if (hash(chunk.text) !== chunk.hash || hash(chunk.embeddingText) !== chunk.embeddingTextSha256) throw new Error(`Corpus chunk hash mismatch: ${chunk.chunkId}`);
  if (await tokenCount(chunk.embeddingText) > corpus.chunking.maxTokensIncludingTitle) throw new Error(`Chunk token limit exceeded: ${chunk.chunkId}`);
}
let previousSupplemental;
try {
  const previousBytes = await readFile(new URL('index.json', overlayDir), 'utf8');
  const previousManifest = JSON.parse(await readFile(new URL('manifest.json', overlayDir), 'utf8'));
  if (hash(previousBytes) !== previousManifest.indexSha256 || previousManifest.baseIndexSha256 !== baseManifest.indexSha256) throw new Error('Existing supplemental artifact integrity mismatch');
  previousSupplemental = JSON.parse(previousBytes);
  if (JSON.stringify(previousSupplemental.model) !== JSON.stringify(baseManifest.model)) throw new Error('Existing supplemental model mismatch');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const extractor = await pipeline('feature-extraction', modelPath, { dtype: 'q8', device: 'cpu', local_files_only: true });
const encode = async text => Array.from((await extractor(text, { pooling: 'mean', normalize: true })).data);
const queries = {};
let generatedQueryVectors = 0;
let reusedQueryVectors = 0;
for (const { ruleId, query } of relevance.canonical) {
  const prior = previousSupplemental?.queries?.[ruleId];
  const reusable = prior?.text === query && prior.vector?.length === 384 && prior.vector.every(Number.isFinite) && Math.abs(Math.hypot(...prior.vector) - 1) <= 0.0001;
  queries[ruleId] = { text: query, vector: reusable ? prior.vector : await encode(query) };
  if (reusable) reusedQueryVectors++;
  else generatedQueryVectors++;
}
const reusableChunks = previousSupplemental?.chunks?.length === corpus.chunks.length
  && corpus.chunks.every((chunk, index) => {
    const previous = previousSupplemental.chunks[index];
    return previous.chunkId === chunk.chunkId && previous.sourceId === chunk.sourceId && previous.revision === chunk.revision && previous.hash === chunk.hash && previous.text === chunk.text && previous.vector?.length === 384 && previous.vector.every(Number.isFinite) && Math.abs(Math.hypot(...previous.vector) - 1) <= 0.0001;
  });
const chunks = [];
for (let index = 0; index < corpus.chunks.length; index++) {
  const chunk = corpus.chunks[index];
  const vector = reusableChunks ? previousSupplemental.chunks[index].vector : await encode(chunk.embeddingText);
  chunks.push({ ...chunk, vector });
}
for (const vector of [...Object.values(queries).map(item => item.vector), ...chunks.map(item => item.vector)]) {
  if (vector.length !== 384 || vector.some(value => !Number.isFinite(value)) || Math.abs(Math.hypot(...vector) - 1) > 0.0001) throw new Error('Invalid MiniLM embedding');
}
const index = { version: 1, baseIndexSha256: baseManifest.indexSha256, model: baseManifest.model, sources: corpus.sources, queries, chunks: chunks.map(({ embeddingText, embeddingTextSha256, ...chunk }) => chunk) };
const indexBytes = JSON.stringify(index) + '\n';
const references = chunks.map(({ sourceId, revision, parentChunkId, chunkId, section, hash: chunkHash }) => ({ sourceId, revision, parentChunkId, chunkId, section, hash: chunkHash }));
const manifest = {
  version: 1,
  indexSha256: hash(indexBytes),
  indexBytes: Buffer.byteLength(indexBytes),
  baseIndexSha256: baseManifest.indexSha256,
  baseChunkCountReused: baseManifest.chunks,
  supplementalChunkCount: chunks.length,
  dimensions: baseManifest.dimensions,
  model: baseManifest.model,
  corpusSha256: hash(corpusBytes),
  relevanceSha256: hash(relevanceBytes),
  generation: { library: '@huggingface/transformers', version: '4.3.2', offline: true, dtype: 'q8', device: 'cpu', pooling: 'mean', normalize: true, tokenizerMaxLength: 512, generatedQueryVectors, reusedQueryVectors, generatedChunkVectors: reusableChunks ? 0 : chunks.length, reusedSupplementalChunkVectors: reusableChunks ? chunks.length : 0, baseVectorsRegenerated: false },
  modelLicense: provenance,
  sources: corpus.sources,
  references,
  quality: { metricsMet: false, hitAt3PerRule: {}, meanPrecisionAt3: 0, humanReview: 'PENDING' },
};
await writeFile(new URL('index.json', overlayDir), indexBytes);
await writeFile(new URL('manifest.json', overlayDir), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ indexSha256: manifest.indexSha256, corpusSha256: manifest.corpusSha256, relevanceSha256: manifest.relevanceSha256, baseChunkCountReused: manifest.baseChunkCountReused, supplementalChunkCount: chunks.length, generatedQueryVectors, reusedQueryVectors, generatedChunkVectors: manifest.generation.generatedChunkVectors, reusedSupplementalChunkVectors: manifest.generation.reusedSupplementalChunkVectors, baseVectorsRegenerated: false }, null, 2));
