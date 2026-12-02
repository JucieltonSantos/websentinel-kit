import { createHash } from 'node:crypto';
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function seal(data) { return { ...data, integrity: hash(data) }; }
export function retrieve(index, ruleId, sources) {
 const { integrity, ...payload } = index;
 if (typeof integrity !== 'string' || hash(payload) !== integrity) throw Error('Index integrity failure');
 if (!Number.isInteger(payload.dimensions) || payload.dimensions <= 0 || !Array.isArray(payload.chunks)) throw Error('Invalid index');
 const sourceSet = new Set(sources.map(s=>`${s.sourceId}:${s.revision}`));
 const validate = v => Array.isArray(v) && v.length === payload.dimensions && v.every(Number.isFinite) && Math.abs(Math.hypot(...v)-1) < 0.0001;
 const query = payload.queries[ruleId];
 if (!validate(query)) throw Error('Query dimension or norm invalid');
 return payload.chunks.map(item => {
  if (!sourceSet.has(`${item.sourceId}:${item.revision}`)) throw Error('Missing source');
  if (!item.chunkId || !validate(item.vector)) throw Error('Chunk dimension or norm invalid');
  return { sourceId:item.sourceId, revision:item.revision, chunkId:item.chunkId, section:item.section, score:item.vector.reduce((sum, n, i)=>sum+n*query[i],0) };
 }).sort((a,b)=>b.score-a.score || a.chunkId.localeCompare(b.chunkId,'en')).slice(0,3);
}
