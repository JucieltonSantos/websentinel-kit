// Offline build step. Uses only explicitly downloaded and verified model files.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pipeline, env } from '../spikes/005-local-rag/node_modules/@huggingface/transformers/dist/transformers.node.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const corpusBytes = await readFile(new URL('../knowledge/v1/corpus.json', import.meta.url));
const labelsBytes = await readFile(new URL('../knowledge/v1/relevance.json', import.meta.url));
if (hash(corpusBytes) !== 'f8c82aeff7d83fdcce816ee75a723c2bed2ed389cfb855e8bde0c5fa11070150' || hash(labelsBytes) !== '814b1d9676ae9dd6aeaef34dc9c7e32ee7491d51c8c9cc6c54fff5d3d1289ac2') throw new Error('Predeclared corpus or labels changed');
const corpus = JSON.parse(corpusBytes);
const labels = JSON.parse(labelsBytes);
const baseline = JSON.parse(await readFile(new URL('../knowledge/index.json', import.meta.url)));
const provenance = JSON.parse(await readFile(new URL('../knowledge/model/provenance.json', import.meta.url)));
const modelPath = process.env.WSK_EMBEDDING_MODEL_PATH;
if (!modelPath?.startsWith('/')) throw new Error('Verified local model path required');
for (const file of provenance.files) if (hash(await readFile(`${modelPath}/${file.file}`)) !== file.sha256) throw new Error(`Model hash mismatch: ${file.file}`);
env.allowRemoteModels = false;
env.allowLocalModels = true;
const extractor = await pipeline('feature-extraction', modelPath, { dtype: 'q8', device: 'cpu', local_files_only: true });
const encode = async text => Array.from((await extractor(text, { pooling: 'mean', normalize: true })).data);
const chunks = [];
for (const { embeddingText, tokens, ...chunk } of corpus.chunks) chunks.push({ ...chunk, vector: await encode(embeddingText) });
const queries = Object.fromEntries(labels.canonical.map(query => [query.ruleId, { text: query.query, vector: baseline.queries[query.ruleId] }]));
const alternatives = [];
for (const query of labels.alternatives) alternatives.push({ ...query, vector: await encode(query.query) });
for (const vector of [...chunks.map(chunk => chunk.vector), ...Object.values(queries).map(query => query.vector), ...alternatives.map(query => query.vector)]) if (vector.length !== 384 || vector.some(value => !Number.isFinite(value)) || Math.abs(Math.hypot(...vector) - 1) > 0.0001) throw new Error('Invalid embedding');
const payload = { version: 1, model: { id: baseline.model, revision: baseline.claimedModelRevision, dimensions: 384, parameters: baseline.parameters }, sources: corpus.sources, queries, chunks };
const bytes = JSON.stringify(payload) + '\n';
await writeFile(new URL('../knowledge/v1/index.json', import.meta.url), bytes);
await writeFile(new URL('../knowledge/v1/alternatives.json', import.meta.url), JSON.stringify(alternatives) + '\n');
const manifest = {
  version: 1, indexSha256: hash(bytes), indexBytes: Buffer.byteLength(bytes), chunks: chunks.length,
  dimensions: 384, model: payload.model, sourceRevision: corpus.sources[0].revision,
  corpusSha256: hash(corpusBytes), relevanceSha256: hash(labelsBytes),
  generation: { library: '@huggingface/transformers', version: '4.3.2', offline: true, chunking: corpus.chunking, canonicalVectorsReused: true, newChunkVectors: chunks.length, alternativeVectors: alternatives.length },
  quality: { metricsMet: false, humanReview: 'PENDING' }, modelLicense: provenance,
  sources: corpus.sources,
  references: corpus.chunks.map(({ sourceId, revision, parentChunkId, chunkId, section, hash }) => ({ sourceId, revision, parentChunkId, chunkId, section, hash })),
};
await writeFile(new URL('../knowledge/v1/manifest.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
await import('./evaluate-knowledge.mjs');
