import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateOutput} from './output-validation.mjs';
const used = [{sourceId:'session',revision:'r',chunkId:'session-014'}];
const valid = {risk:'risk',mitigation:'mitigation',limitations:'limits',references:[used[0]]};
const check = value => validateOutput(JSON.stringify(value),used);
test('accepts only exact structure and used reference',()=>assert.equal(check(valid).valid,true));
test('rejects invalid JSON and markdown wrapper',()=>{assert.equal(validateOutput('{',used).reason,'invalid_json'); assert.equal(validateOutput('```json\n{}\n```',used).reason,'invalid_json');});
test('rejects nonexistent and valid but unused references',()=>{
 const corpus = [...used,{sourceId:'html5',revision:'r',chunkId:'html5-006'}];
 const missing = {sourceId:'session',revision:'r',chunkId:'missing'};
 const unused = corpus[1];
 assert.equal(corpus.some(c=>c.chunkId===unused.chunkId),true);
 for(const ref of [missing,unused]) assert.equal(check({...valid,references:[ref]}).reason,'invalid_or_unused_reference');
});
test('rejects unexpected keys and finding alterations',()=>{for(const field of ['extra','severity','evidenceConfidence','riskConfidence','evidence','findings']) assert.equal(check({...valid,[field]:'altered'}).reason,'invalid_fields'); assert.equal(check({...valid,references:[{...used[0],extra:'x'}]}).reason,'invalid_or_unused_reference');});
