import { readFile, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pipeline, env } from '@huggingface/transformers';
import { seal } from './retrieve.mjs';
const modelPath = process.env.SPIKE005_MODEL_PATH;
// Scaffold only: do not use for a gate until model files and hashes are independently verified.
if (process.env.SPIKE005_MODEL_VERIFIED !== 'yes') throw Error('Verify model file provenance and hashes before running this experiment');
if (!modelPath || !modelPath.startsWith('/')) throw Error('SPIKE005_MODEL_PATH must name an explicitly prepared absolute local model directory');
await access(modelPath);
const expected = {
 'config.json': '7135149f7cffa1a573466c6e4d8423ed73b62fd2332c575bf738a0d033f70df7',
 'tokenizer.json': 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
 'tokenizer_config.json': '9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3',
 'onnx/model_quantized.onnx': 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'
};
for (const [name, digest] of Object.entries(expected)) {
 const actual = createHash('sha256').update(await readFile(path.join(modelPath, name))).digest('hex');
 if (actual !== digest) throw Error(`Model file hash mismatch: ${name}`);
}
env.allowRemoteModels = false;
env.allowLocalModels = true;
const corpus = JSON.parse(await readFile(new URL('corpus.json', import.meta.url)));
const queries = JSON.parse(await readFile(new URL('relevance.json', import.meta.url)));
const started = performance.now();
const extractor = await pipeline('feature-extraction', modelPath, { dtype:'q8', device:'cpu', local_files_only:true });
const encode = async text => Array.from((await extractor(text, { pooling:'mean', normalize:true })).data);
const chunks = [];
for (const c of corpus.chunks) chunks.push({sourceId:c.sourceId, revision:c.revision, chunkId:c.chunkId, section:c.section, vector:await encode(c.text)});
const queryVectors = {};
for (const q of queries) queryVectors[q.ruleId] = await encode(q.query);
const dimensions = chunks[0]?.vector.length;
if (!dimensions || [...chunks.map(c=>c.vector),...Object.values(queryVectors)].some(v=>v.length !== dimensions || v.some(n=>!Number.isFinite(n)) || Math.abs(Math.hypot(...v)-1)>0.0001)) throw Error('Vector validation failed');
const output = seal({model:'Xenova/all-MiniLM-L6-v2', claimedModelRevision:'b93c588d2682bc2c3ced0fae8a50f3f48004185a', fileHashes:expected, provenance:'revision b93c588, quantized LFS sha256 verified against Hugging Face API', parameters:{dtype:'q8',device:'cpu',pooling:'mean',normalize:true,truncation:true,tokenizerMaxLength:512},dimensions,queries:queryVectors,chunks});
await writeFile(new URL('index.json',import.meta.url), JSON.stringify(output));
console.log(JSON.stringify({ dimensions, chunks:chunks.length, queries:queries.length, seconds:(performance.now()-started)/1000, peakRssBytes:process.resourceUsage().maxRSS*1024 }));
