import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, fallback, validateReferences } from './fallback.mjs';
const chunk = { sourceId: 'synthetic', revision: 'test', chunkId: 'section-1' };
for (const [name, input] of [
 ['no consent', { consent: false, available: true }],
 ['model unavailable', { consent: true, available: false }],
 ['timeout', { consent: true, available: true, timedOut: true }],
 ['invalid output', { consent: true, available: true, output: {} }],
 ['nonexistent reference', { consent: true, available: true, output: { text: 'Example', references: [{...chunk, chunkId:'missing'}] }, chunks:[chunk] }],
 ['wrong revision', { consent: true, available: true, output: { text: 'Example', references: [{...chunk, revision:'other'}] }, chunks:[chunk] }]
]) test(name, () => assert.equal(decide('SEC-001', input).mode, 'DETERMINISTIC'));
test('reference validation is structural only', () => assert.equal(validateReferences([chunk], [chunk]), true));
test('all ten rules have fallback', () => { for (let n = 1; n <= 10; n++) assert.equal(fallback(`SEC-${String(n).padStart(3,'0')}`, 'test').references.length, 0); });
