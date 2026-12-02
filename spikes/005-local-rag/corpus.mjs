import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const revision = 'f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89';
const base = new URL('./', import.meta.url);
const definitions = [
 ['csp','Content_Security_Policy','4d5e2f4d1c42ae58672fabb8088b2254ce5e6990432b58e110604942f14b34d0'],
 ['session','Session_Management','ee7f1dec171d35367c02927162bc3898375e1384329f5271ebb850ad787d217c'],
 ['xss','Cross_Site_Scripting_Prevention','e4bbeced6010bb9029061910e97f01f4391cb8b89d1a0f31a390ca5a00a5e9a8'],
 ['html5','HTML5_Security','e60bd4a55f5233938ffcbb3fdf429f13cdc663b8e659a77aeb633bc1e37d2c96'],
 ['third-party-js','Third_Party_Javascript_Management','2fe93a65dc1fb97535ecefb22e927ed9c5b84fcfca1b4336e8965c49a01e3715']
];
const hash = value => createHash('sha256').update(value).digest('hex');
export async function createCorpus() {
 const chunks = []; const sources = [];
 for (const [sourceId, name, expected] of definitions) {
  const filename = `${name}_Cheat_Sheet.md`;
  const content = await readFile(new URL(`sources/${filename}`, base));
  if (hash(content) !== expected) throw Error(`Source hash mismatch: ${sourceId}`);
  sources.push({ sourceId, title: name.replaceAll('_',' '), revision, hash: expected, license:'CC-BY-SA-4.0', url:`https://github.com/OWASP/CheatSheetSeries/blob/${revision}/cheatsheets/${filename}` });
  let section = null; let inFence = false; let lines = []; let ordinal = 0;
  function flush() { if (!section || !lines.join('\n').trim()) return; const text = lines.join('\n').trim(); chunks.push({ sourceId, revision, section, chunkId:`${sourceId}-${String(++ordinal).padStart(3,'0')}`, text, hash:hash(text) }); }
  for (const line of content.toString('utf8').split(/\r?\n/)) {
   if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
   const match = !inFence && /^(#{1,4})\s+(.+?)\s*$/.exec(line);
   if (match) { flush(); section = match[2]; lines = []; } else lines.push(line);
  }
  flush();
 }
 return { sources, chunks };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
 const corpus = await createCorpus();
 const criteria = JSON.parse(await readFile(new URL('relevance.json',base)));
 for (const q of criteria) for (const [source, section] of q.relevant) if (!corpus.chunks.some(c => c.sourceId === source && c.section === section)) throw Error(`Missing relevant section ${q.ruleId}: ${source}/${section}`);
 await writeFile(new URL('corpus.json',base), JSON.stringify(corpus,null,2)+'\n');
 console.log(JSON.stringify({ sources:corpus.sources.length, chunks:corpus.chunks.length, corpusBytes:Buffer.byteLength(JSON.stringify(corpus,null,2)+'\n'), queries:criteria.length, relevancePairs:criteria.reduce((n,q)=>n+q.relevant.length,0) }));
}
