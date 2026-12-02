import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retrieve, seal } from './retrieve.mjs';
// Synthetic unit fixtures only: these do not demonstrate semantic retrieval.
const sources = [{sourceId:'s',revision:'r'}];
const chunk = {sourceId:'s',revision:'r',chunkId:'s-001',section:'test',vector:[1,0]};
const fixture = () => seal({dimensions:2,queries:{'SEC-001':[1,0]},chunks:[chunk]});
test('rejects changed index',()=>{const i=fixture();i.chunks[0]={...chunk,section:'changed'};assert.throws(()=>retrieve(i,'SEC-001',sources),/integrity/);});
test('rejects absent source',()=>assert.throws(()=>retrieve(fixture(),'SEC-001',[]),/Missing source/));
test('rejects dimension mismatch',()=>assert.throws(()=>retrieve(seal({dimensions:3,queries:{'SEC-001':[1,0]},chunks:[chunk]}),'SEC-001',sources),/dimension/));
test('stable tie by chunk id',()=>{const i=seal({dimensions:2,queries:{'SEC-001':[1,0]},chunks:[{...chunk,chunkId:'z'},{...chunk,chunkId:'a'}]});assert.deepEqual(retrieve(i,'SEC-001',sources).map(c=>c.chunkId),['a','z']);});
