import {chromium} from '@playwright/test';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'wsk-identity-'));
let fixture;
try {
  const key=join(root,'key.pem'), cert=join(root,'cert.pem');
  const ssl=spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'}); assert.equal(ssl.status,0);
  fixture=spawn(process.execPath,['fixture.mjs'],{env:{...process.env,WSK_TLS_KEY:key,WSK_TLS_CERT:cert},stdio:['ignore','pipe','pipe']});
  let fixtureError=''; fixture.stderr.on('data',data=>{fixtureError+=data;});
  await new Promise((ok,fail)=>{fixture.stdout.once('data',ok);fixture.once('exit',()=>fail(Error('fixture failed: '+fixtureError))); setTimeout(()=>fail(Error('fixture timeout')),5000).unref();});
  const extension=join(root,'extension'); await cp(resolve('.output/chrome-mv3'),extension,{recursive:true});
  const path=join(extension,'manifest.json'), manifest=JSON.parse(await readFile(path,'utf8'));
  manifest.permissions.push('cookies'); delete manifest.optional_permissions; manifest.host_permissions=['https://127.0.0.1/*']; delete manifest.optional_host_permissions;
  await writeFile(path,JSON.stringify(manifest));
  const context=await chromium.launchPersistentContext(join(root,'profile'),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`,'--no-sandbox']});
  try {
    const worker=context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const id=new URL(worker.url()).host, target=await context.newPage();
    await target.goto('https://127.0.0.1:4194/initial?CANARY_URL_SECRET'); await target.bringToFront();
    const tabId=await worker.evaluate(async()=> (await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);
    const panel=await context.newPage(), logs=[]; panel.on('console',m=>logs.push(m.text())); worker.on('console',m=>logs.push(m.text()));
    await panel.goto(`chrome-extension://${id}/sidepanel.html`);
    const send=(msg)=>panel.evaluate(m=>chrome.runtime.sendMessage(m),msg);
    await send({command:'TEST_SELECT',tabId}); assert.deepEqual(await send({command:'start'}),{started:true});
    assert.deepEqual(await send({command:'start'}),{started:false});
    await target.reload(); await target.waitForTimeout(300);
    const nominal=await send({command:'status'});
    assert.equal(nominal.headerCount,1); assert.equal(nominal.commits,1); assert.equal(nominal.documentIdInHeaders,false); assert.equal(nominal.documentIdInCommit,true);
    assert.equal(nominal.phase,'INTERRUPTED'); assert.equal(nominal.reason,'response_document_link_unproven');
    const scope=await send({command:'scope'}); assert.deepEqual(scope,{status:'OBSERVED',storeMatched:true,partitionKeyObtained:true,integrated:false}); console.log('Independent scope probe:',JSON.stringify(scope));
    const display=await panel.locator('#output').innerText(); const storage=await panel.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
    assert.doesNotMatch(JSON.stringify({nominal,logs,display,storage}),/CANARY_(HEADER|COOKIE|URL)_SECRET/);
    console.log('Chrome:',context.browser().version()); console.log('Nominal controlled reload:',JSON.stringify(nominal));
    assert.deepEqual(await send({command:'start'}),{started:true});
    assert.equal((await send({command:'status'})).phase,'AWAITING_RESPONSE');
    const cdp=await context.newCDPSession(panel); const targets=await cdp.send('Target.getTargets');
    const t=targets.targetInfos.find(x=>x.type==='service_worker' && x.url===`chrome-extension://${id}/background.js`); assert.ok(t);
    assert.equal((await cdp.send('Target.closeTarget',{targetId:t.targetId})).success,true);
    await new Promise(r=>setTimeout(r,200)); const restarted=await send({command:'status'});
    assert.notEqual(restarted.instance,nominal.instance); assert.equal(restarted.phase,'IDLE'); assert.equal(restarted.selected,false);
    console.log('Forced termination: new instance, IDLE, selection absent.');
  } finally {await context.close();}
} finally {if(fixture) fixture.kill(); await rm(root,{recursive:true,force:true});}
