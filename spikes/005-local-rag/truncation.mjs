import { readFile } from 'node:fs/promises';
import { AutoTokenizer, env } from '@huggingface/transformers';
env.allowRemoteModels=false;
const t=await AutoTokenizer.from_pretrained('/tmp/websentinel-spike005-model',{local_files_only:true});
const {chunks}=JSON.parse(await readFile(new URL('corpus.json',import.meta.url)));
const queries=JSON.parse(await readFile(new URL('relevance.json',import.meta.url)));
const lengths=[];
for(const c of chunks){const tokens=(await t(c.text,{truncation:false})).input_ids.dims[1]; if(tokens>512) lengths.push({id:c.chunkId,sourceId:c.sourceId,section:c.section,tokens,expected:queries.some(q=>q.relevant.some(([s,h])=>s===c.sourceId&&h===c.section))});}
console.log(JSON.stringify({total:chunks.length,truncated:lengths.length,maxTokens:Math.max(...lengths.map(x=>x.tokens)),relevantTruncated:lengths.filter(x=>x.expected),examples:lengths.slice(0,5)},null,2));
