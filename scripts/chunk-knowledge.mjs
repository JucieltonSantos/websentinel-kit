// Build-time only. Uniform non-overlapping chunking; no retrieval or ranking here.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { AutoTokenizer, env } from '../spikes/005-local-rag/node_modules/@huggingface/transformers/dist/transformers.node.mjs';

env.allowRemoteModels = false;
env.allowLocalModels = true;
const modelPath = process.env.WSK_EMBEDDING_MODEL_PATH;
if (!modelPath?.startsWith('/')) throw new Error('WSK_EMBEDDING_MODEL_PATH must name the verified local model directory');
const hash = value => createHash('sha256').update(value).digest('hex');
const corpus = JSON.parse(await readFile(new URL('../knowledge/corpus.json', import.meta.url)));
const relevance = JSON.parse(await readFile(new URL('../knowledge/relevance.json', import.meta.url)));
const verification = JSON.parse(await readFile(new URL('../knowledge/model/provenance.json', import.meta.url)));
for (const file of verification.files) if (hash(await readFile(`${modelPath}/${file.file}`)) !== file.sha256) throw new Error('Model hash mismatch');
const tokenizer = await AutoTokenizer.from_pretrained(modelPath, { local_files_only: true });
const length = async text => (await tokenizer(text, { truncation: false })).input_ids.dims[1];
const chunks = [];
for (const parent of corpus.chunks) {
  const segments = parent.text.split(/\n\s*\n/).filter(text => text.trim());
  let buffer = '';
  let ordinal = 0;
  const flush = async () => {
    if (!buffer.trim()) return;
    const text = buffer.trim();
    const embeddingText = `${parent.section}\n${text}`;
    const tokens = await length(embeddingText);
    if (tokens > 180) throw new Error('Chunk token limit exceeded');
    chunks.push({ sourceId: parent.sourceId, revision: parent.revision, parentChunkId: parent.chunkId, chunkId: `${parent.chunkId}-${String(++ordinal).padStart(3, '0')}`, section: parent.section, text, hash: hash(text), embeddingText, tokens });
    buffer = '';
  };
  for (const segment of segments) {
    if (await length(`${parent.section}\n${buffer}\n\n${segment}`) <= 180) { buffer = buffer ? `${buffer}\n\n${segment}` : segment; continue; }
    await flush();
    if (await length(`${parent.section}\n${segment}`) <= 180) { buffer = segment; continue; }
    // Long paragraphs are split greedily on whitespace, with no overlap.
    for (const word of segment.split(/\s+/)) {
      if (buffer && await length(`${parent.section}\n${buffer} ${word}`) > 180) await flush();
      buffer = buffer ? `${buffer} ${word}` : word;
    }
  }
  await flush();
}
const derived = { version: 1, sources: corpus.sources, chunking: { version: 'paragraph-180-v1', maxTokensIncludingTitle: 180, overlapTokens: 0, policy: 'Uniform across all parent chunks; pack paragraphs, split long paragraphs at whitespace; embed section title plus body.', originalCorpusSha256: hash(await readFile(new URL('../knowledge/corpus.json', import.meta.url))) }, chunks };
const labels = {
  version: 2, baselineRelevanceSha256: hash(await readFile(new URL('../knowledge/relevance.json', import.meta.url))),
  policy: 'Inherited source and section relevance from the frozen baseline, applied uniformly to all child chunks in each labelled section. Labels are fixed before embeddings and ranking. Human review of actual support is still mandatory; section-level labels alone are not semantic approval.',
  thresholds: relevance.thresholds,
  canonical: relevance.canonical.map(query => ({ ruleId: query.ruleId, query: query.query, relevant: query.relevant, relevantChunkIds: chunks.filter(chunk => query.relevant.some(([source, section]) => source === chunk.sourceId && section === chunk.section)).map(chunk => chunk.chunkId) })),
  alternatives: relevance.alternatives.map(({ status, ...query }) => query),
  humanReview: 'PENDING',
};
const corpusBytes = JSON.stringify(derived, null, 2) + '\n';
const labelsBytes = JSON.stringify(labels, null, 2) + '\n';
await writeFile(new URL('../knowledge/v1/corpus.json', import.meta.url), corpusBytes);
await writeFile(new URL('../knowledge/v1/relevance.json', import.meta.url), labelsBytes);
console.log(JSON.stringify({ chunks: chunks.length, maxTokens: Math.max(...chunks.map(chunk => chunk.tokens)), corpusSha256: hash(corpusBytes), relevanceSha256: hash(labelsBytes), labelled: labels.canonical.map(query => ({ ruleId: query.ruleId, chunks: query.relevantChunkIds.length })) }, null, 2));
