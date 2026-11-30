import {chromium} from '@playwright/test';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'wsk-block2-'));let fixture;
try {
  const key=join(root,'key.pem'),cert=join(root,'cert.pem');
  assert.equal(spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'}).status,0);
  fixture=spawn(process.execPath,['fixture-block2.mjs'],{env:{...process.env,WSK_TLS_KEY:key,WSK_TLS_CERT:cert},stdio:['ignore','pipe','pipe']});
  let errors='';fixture.stderr.on('data',d=>{errors+=d;});
  await new Promise((ok,fail)=>{fixture.stdout.once('data',ok);fixture.once('exit',()=>fail(Error(errors)));setTimeout(()=>fail(Error('fixture timeout')),5000).unref();});
  for(const cookiesGranted of [true,false]) {
    const extension=join(root,`extension-${cookiesGranted}`);await cp(resolve('.output/chrome-mv3'),extension,{recursive:true});
    const file=join(extension,'manifest.json'),manifest=JSON.parse(await readFile(file,'utf8'));
    if(cookiesGranted){manifest.permissions.push('cookies');delete manifest.optional_permissions;}
    manifest.host_permissions=['https://127.0.0.1/*'];delete manifest.optional_host_permissions;
    await writeFile(file,JSON.stringify(manifest));
    const context=await chromium.launchPersistentContext(join(root,`profile-${cookiesGranted}`),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`,'--no-sandbox']});
    try {
      const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker'), id=new URL(worker.url()).host;
      const a=await context.newPage();await a.goto('https://127.0.0.1:4194/setup');await a.bringToFront();
      const tabA=await worker.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);
      const b=await context.newPage();await b.goto('https://127.0.0.1:4194/other');await b.bringToFront();
      const tabB=await worker.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);assert.notEqual(tabA,tabB);
      const panel=await context.newPage(),logs=[];panel.on('console',m=>logs.push(m.text()));worker.on('console',m=>logs.push(m.text()));await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      const send=msg=>panel.evaluate(m=>chrome.runtime.sendMessage(m),msg),status=()=>send({command:'B2_STATUS'});
      const waitFor=async pred=>{for(let i=0;i<100;i++){const s=await status();if(pred(s))return s;await new Promise(r=>setTimeout(r,50));}throw Error('block2 timeout: '+JSON.stringify(await status()));};
      assert.equal((await send({command:'B2_SELECT',tabId:tabA})).selected,true);
      const starts=await Promise.all([send({command:'B2_BEGIN'}),send({command:'B2_BEGIN'})]);assert.equal(starts.filter(x=>x.started).length,1);
      assert.equal((await send({command:'B2_SELECT',tabId:tabB})).selected,false);
      assert.equal((await send({command:'B2_QUERY'})).started,true);let observed=await waitFor(s=>!s.pending);
      if(!cookiesGranted){assert.equal(observed.phase,'ACTIVE');assert.equal(observed.source,'UNAVAILABLE');assert.equal(observed.facts,null);console.log('No cookies permission: source unavailable, context active.');continue;}
      assert.equal(observed.phase,'ACTIVE');assert.equal(observed.source,'PARTIAL');assert.deepEqual(observed.facts,{unpartitionedFound:true,partitionedFound:true});
      console.log('Two tabs, one active scan, store and partitioned/unpartitioned synthetic facts: passed; partial coverage.');
      for(const stage of ['store','key','query']) {
        assert.equal((await send({command:'B2_QUERY',pause:stage})).started,true);await waitFor(s=>s.stage===stage&&s.pending);
        assert.equal((await send({command:'B2_QUERY'})).started,false);
        await a.reload();let interrupted=await waitFor(s=>s.phase==='INTERRUPTED');assert.equal(interrupted.facts,null);
        assert.equal((await send({command:'B2_BEGIN'})).started,true);assert.equal((await send({command:'B2_QUERY'})).started,true);
        let current=await waitFor(s=>!s.pending);assert.equal(current.phase,'ACTIVE');assert.deepEqual(current.facts,{unpartitionedFound:true,partitionedFound:true});
        await send({command:'B2_RELEASE'});await new Promise(r=>setTimeout(r,150));
        current=await status();assert.equal(current.phase,'ACTIVE');assert.deepEqual(current.facts,{unpartitionedFound:true,partitionedFound:true});
        console.log(`Navigation during ${stage}: old operation invalidated; new scan facts isolated.`);
      }
      assert.equal((await send({command:'B2_QUERY',pause:'query'})).started,true);await waitFor(s=>s.stage==='query'&&s.pending);
      await context.clearCookies({name:'wsk_plain'});await send({command:'B2_RELEASE'});let changed=await waitFor(s=>!s.pending);
      assert.equal(changed.phase,'ACTIVE');assert.equal(changed.source,'PARTIAL');assert.equal(changed.facts.unpartitionedFound,true);
      console.log('Same-document cookie mutation after read: previous snapshot retained; freshness/ABA not established.');
      await send({command:'B2_END'});
      await a.evaluate(()=>{const frame=document.createElement('iframe');frame.src='/frame';document.body.appendChild(frame);});
      await a.waitForSelector('iframe');await a.waitForTimeout(300);
      const childFrame=await worker.evaluate(async tabId=>(await chrome.webNavigation.getAllFrames({tabId})).find(f=>f.frameId!==0)?.frameId,tabA);assert.equal(typeof childFrame,'number');
      await send({command:'TEST_SELECT',tabId:tabA});assert.equal((await send({command:'B1_BEGIN'})).started,true);assert.equal((await send({command:'B1_COLLECT',hold:true})).started,true);
      const otherTab=await send({command:'B1_CHALLENGE',tabId:tabB,frameId:0});const otherFrame=await send({command:'B1_CHALLENGE',tabId:tabA,frameId:childFrame});
      assert.deepEqual(otherTab,{accepted:false});assert.deepEqual(otherFrame,{accepted:false});
      await send({command:'B1_CONTROL',action:'release'});
      let b1=await send({command:'B1_STATUS'});for(let i=0;i<50&&!b1.facts;i++){await new Promise(r=>setTimeout(r,50));b1=await send({command:'B1_STATUS'});}
      assert.ok(b1.facts);assert.ok(b1.rejected>=2);
      console.log('Actual content-script senders from other tab and child frame rejected; authorized main frame accepted.');
      const text=await panel.locator('#output').innerText(),storage=await panel.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
      assert.doesNotMatch(JSON.stringify({observed,changed,b1,logs,text,storage}),/CANARY_COOKIE_(PLAIN|PARTITION)_SECRET/);
      console.log('Cookie canaries absent in exercised snapshots, logs and panel storage. Chrome',context.browser().version());
    } finally {await context.close();}
  }
} finally {if(fixture) fixture.kill();await rm(root,{recursive:true,force:true});}
