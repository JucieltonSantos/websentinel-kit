import { readFile, writeFile } from 'node:fs/promises';
import { retrieve } from './retrieve.mjs';
const base = new URL('./', import.meta.url);
const index = JSON.parse(await readFile(new URL('index.json',base)));
const {sources,chunks} = JSON.parse(await readFile(new URL('corpus.json',base)));
const queries = JSON.parse(await readFile(new URL('relevance.json',base)));
const results = [];
for (const query of queries) {
 const top = retrieve(index, query.ruleId, sources);
 const repeated = retrieve(index, query.ruleId, sources);
 if (JSON.stringify(top)!==JSON.stringify(repeated)) throw Error('Ordering changed');
 const ranked = top.map(hit => {
  const original=chunks.find(c=>c.chunkId===hit.chunkId && c.sourceId===hit.sourceId && c.revision===hit.revision);
  if (!original || original.section !== hit.section) throw Error('Unknown chunk reference');
  return {...hit,relevant:query.relevant.some(([source,section])=>source===hit.sourceId && section===hit.section)};
 });
 const relevant = ranked.filter(r=>r.relevant).length;
 results.push({ruleId:query.ruleId,hitAt3:Number(relevant>0),precisionAt3:relevant/3,top:ranked});
}
const evaluation = { methodology:'predeclared source+section labels; binary hit and relevant count / 3', results, macroHitAt3:results.reduce((n,r)=>n+r.hitAt3,0)/results.length, macroPrecisionAt3:results.reduce((n,r)=>n+r.precisionAt3,0)/results.length };
await writeFile(new URL('evaluation.json',base),JSON.stringify(evaluation,null,2)+'\n');
for (const r of results) console.log(`${r.ruleId} hit=${r.hitAt3} precision=${r.precisionAt3.toFixed(3)} ${r.top.map(x=>`${x.sourceId}/${x.section}(${x.score.toFixed(3)},${x.relevant?'Y':'N'})`).join(' | ')}`);
console.log(`macro hit=${evaluation.macroHitAt3.toFixed(3)} precision=${evaluation.macroPrecisionAt3.toFixed(3)}`);
