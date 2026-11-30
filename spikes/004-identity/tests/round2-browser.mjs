import {chromium} from '@playwright/test';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'wsk-identity-round2-'));
let fixture;
try {
  const key=join(root,'key.pem'),cert=join(root,'cert.pem');
  assert.equal(spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'}).status,0);
  fixture=spawn(process.execPath,['fixture.mjs'],{env:{...process.env,WSK_TLS_KEY:key,WSK_TLS_CERT:cert},stdio:['ignore','pipe','pipe']});
  let errors='';fixture.stderr.on('data',d=>{errors+=d;});
  await new Promise((ok,fail)=>{fixture.stdout.once('data',ok);fixture.once('exit',()=>fail(Error(errors)));setTimeout(()=>fail(Error('fixture timeout')),5000).unref();});
  const extension=join(root,'extension');await cp(resolve('.output/chrome-mv3'),extension,{recursive:true});
  const manifestPath=join(extension,'manifest.json'),manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  manifest.host_permissions=['https://127.0.0.1/*'];delete manifest.optional_host_permissions;
  await writeFile(manifestPath,JSON.stringify(manifest));
  const context=await chromium.launchPersistentContext(join(root,'profile'),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`,'--no-sandbox']});
  try {
    const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');const id=new URL(worker.url()).host;
    const target=await context.newPage();await target.goto('https://127.0.0.1:4194/initial?CANARY_URL_SECRET');await target.bringToFront();
    const tabId=await worker.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);
    const panel=await context.newPage(),logs=[];panel.on('console',m=>logs.push(m.text()));worker.on('console',m=>logs.push(m.text()));await panel.goto(`chrome-extension://${id}/sidepanel.html`);
    const send=msg=>panel.evaluate(m=>chrome.runtime.sendMessage(m),msg);
    await send({command:'TEST_SELECT',tabId});
    const run=async(label,action)=>{
      await send({command:'ROUND2_RESET'});await action();
      await target.waitForTimeout(500);const result=await send({command:'ROUND2_STATUS'});
      assert.equal(result.associationProven,false);
      assert.ok(result.events.some(e=>e.kind==='headers'));
      assert.ok(result.events.some(e=>e.kind==='commit'));
      assert.ok(result.events.some(e=>e.kind==='completed'));
      assert.ok(result.events.some(e=>e.kind==='content'&&e.documentMatchesCommit));
      assert.doesNotMatch(JSON.stringify({result,logs}),/CANARY_(HEADER|COOKIE|URL)_SECRET/);
      console.log(label,JSON.stringify(result));
      return result;
    };
    console.log('Chrome',context.browser().version());
    const first=await run('reload-1',()=>target.reload());
    const second=await run('reload-2-same-url',()=>target.reload());
    assert.notEqual(first.events.find(e=>e.kind==='commit').document,second.events.find(e=>e.kind==='commit').document);
    await run('redirect',()=>target.goto('https://127.0.0.1:4194/redirect'));
  } finally {await context.close();}
} finally {if(fixture) fixture.kill();await rm(root,{recursive:true,force:true});}
