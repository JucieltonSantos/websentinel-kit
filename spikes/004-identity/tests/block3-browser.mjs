import {chromium} from '@playwright/test';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'wsk-block3-'));let fixture;
try {
  const key=join(root,'key.pem'),cert=join(root,'cert.pem');
  assert.equal(spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'}).status,0);
  fixture=spawn(process.execPath,['fixture-block2.mjs'],{env:{...process.env,WSK_TLS_KEY:key,WSK_TLS_CERT:cert},stdio:['ignore','pipe','pipe']});let errors='';fixture.stderr.on('data',d=>{errors+=d;});
  await new Promise((ok,fail)=>{fixture.stdout.once('data',ok);fixture.once('exit',()=>fail(Error(errors)));setTimeout(()=>fail(Error('fixture timeout')),5000).unref();});
  for(const hostRequired of [true,false]) {
    const extension=join(root,`extension-${hostRequired}`);await cp(resolve('.output/chrome-mv3'),extension,{recursive:true});
    const file=join(extension,'manifest.json'),manifest=JSON.parse(await readFile(file,'utf8'));
    if(hostRequired){manifest.host_permissions=['https://127.0.0.1/*'];delete manifest.optional_host_permissions;}
    await writeFile(file,JSON.stringify(manifest));
    const context=await chromium.launchPersistentContext(join(root,`profile-${hostRequired}`),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`,'--no-sandbox']});
    try {
      let worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');const id=new URL(worker.url()).host;
      const page=await context.newPage();await page.goto('https://127.0.0.1:4194/setup?CANARY_URL_SECRET');await page.bringToFront();
      let tabId=await worker.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);
      const panel=await context.newPage(),logs=[];panel.on('console',m=>logs.push(m.text()));worker.on('console',m=>logs.push(m.text()));await panel.goto(`chrome-extension://${id}/sidepanel.html`);
      const send=msg=>panel.evaluate(m=>chrome.runtime.sendMessage(m),msg),status=()=>send({command:'B3_STATUS'});
      const waitFor=async(pred,fn=status)=>{for(let i=0;i<100;i++){const s=await fn();if(pred(s))return s;await new Promise(r=>setTimeout(r,50));}throw Error('state timeout: '+JSON.stringify(await fn()));};
      if(!hostRequired){
        await panel.click('#b3-host-grant');const granted=await panel.evaluate(()=>chrome.permissions.contains({origins:['https://127.0.0.1/*']}));
        if(!granted){console.log('Optional host grant unavailable: actual host revocation inconclusive.');continue;}
        await send({command:'B3_SELECT',tabId});assert.equal((await send({command:'B3_START'})).started,true);
        await panel.click('#b3-host-remove');const removed=!(await panel.evaluate(()=>chrome.permissions.contains({origins:['https://127.0.0.1/*']})));
        const result=await waitFor(s=>s.phase==='INTERRUPTED');assert.ok(removed);assert.equal(result.reason,'host_permission_removed');
        console.log('Optional local host revoked without native activeTab gesture: context interrupted.');continue;
      }
      await send({command:'B3_SELECT',tabId});await panel.click('#b3-start');assert.equal(await panel.locator('#b3-output').innerText(),'ACTIVE');
      assert.equal((await send({command:'B3_PREPARE'})).prepared,true);
      await page.goto('https://127.0.0.1:4194/new-document');let s=await waitFor(x=>x.phase==='INTERRUPTED');assert.equal(s.reason,'navigation');assert.equal(s.fact,null);assert.equal(s.pending,false);
      await panel.click('#b3-status');assert.match(await panel.locator('#b3-output').innerText(),/INTERRUPTED/);assert.equal((await status()).phase,'INTERRUPTED');
      console.log('I09 navigation: interruption, invalidation, no automatic restart.');
      const initialHistoryUrl=page.url();
      const getDocument=()=>worker.evaluate(async id=>(await chrome.webNavigation.getFrame({tabId:id,frameId:0})).documentId,tabId);
      for(const step of ['push','replace','back','fragment']) {
        const doc=await getDocument();assert.equal((await send({command:'B3_START'})).started,true);assert.equal((await send({command:'B3_PREPARE'})).prepared,true);
        if(step==='push')await page.evaluate(()=>history.pushState({},'',location.pathname+'?synthetic'));
        if(step==='replace')await page.evaluate(()=>history.replaceState({},'',location.pathname+'?replaced'));
        if(step==='back')await page.evaluate(()=>history.back());
        if(step==='fragment')await page.evaluate(()=>location.hash='fixture');
        s=await waitFor(x=>x.phase==='INTERRUPTED');assert.equal(await getDocument(),doc);assert.equal(s.fact,null);if(step==='back')assert.equal(page.url(),initialHistoryUrl);
        assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false});
        console.log(`I10 ${step}: same document, interrupted, old message rejected.`);
      }
      assert.equal((await send({command:'B3_START',durationMs:500})).started,true);assert.equal((await send({command:'B3_PREPARE'})).prepared,true);
      s=await waitFor(x=>x.phase==='INTERRUPTED');assert.equal(s.reason,'timeout');assert.equal(s.fact,null);assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false});
      assert.equal((await send({command:'B3_START'})).started,true);assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false});
      console.log('I16 timeout: interrupted; late message rejected even after new explicit scan.');
      await send({command:'B3_END'});await panel.click('#b3-start');assert.equal(await panel.locator('#b3-output').innerText(),'ACTIVE');assert.equal((await send({command:'B3_PREPARE'})).prepared,true);
      const before=await status(),cdp=await context.newCDPSession(panel),targets=await cdp.send('Target.getTargets');
      const target=targets.targetInfos.find(x=>x.type==='service_worker'&&x.url===`chrome-extension://${id}/background.js`);assert.ok(target);assert.equal((await cdp.send('Target.closeTarget',{targetId:target.targetId})).success,true);await cdp.detach();
      await new Promise(r=>setTimeout(r,200));await panel.click('#b3-status');await panel.waitForFunction(()=>document.querySelector('#b3-output')?.textContent==='INTERRUPTED: worker instance lost');assert.equal(await panel.locator('#b3-output').innerText(),'INTERRUPTED: worker instance lost');
      s=await status();assert.notEqual(s.instance,before.instance);assert.equal(s.phase,'IDLE');assert.equal(s.selected,false);assert.equal((await send({command:'B3_START'})).started,false);
      assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false});
      console.log('I13 forced worker termination: panel reports interruption on check; old message rejected; explicit reselection required.');
      await panel.click('#b3-cookies-grant');const cookies=await panel.evaluate(()=>chrome.permissions.contains({permissions:['cookies']}));
      if(cookies){
        await send({command:'B2_SELECT',tabId});assert.equal((await send({command:'B2_BEGIN'})).started,true);assert.equal((await send({command:'B2_QUERY',pause:'key'})).started,true);
        const cookieStatus=()=>send({command:'B2_STATUS'});await waitFor(x=>x.stage==='key'&&x.pending,cookieStatus);
        await panel.click('#b3-cookies-remove');assert.equal(await panel.evaluate(()=>chrome.permissions.contains({permissions:['cookies']})),false);
        await send({command:'B2_RELEASE'});const c=await waitFor(x=>!x.pending,cookieStatus);assert.equal(c.phase,'ACTIVE');assert.equal(c.source,'UNAVAILABLE');assert.equal(c.facts,null);
        console.log('I15 cookies permission removed during paused cookie operation: source unavailable, context active.');
      } else console.log('I15 optional cookies grant unavailable: revocation inconclusive.');
      await send({command:'B3_SELECT',tabId});await panel.click('#b3-start');await panel.waitForFunction(()=>document.querySelector('#b3-output')?.textContent==='ACTIVE');assert.equal((await send({command:'B3_PREPARE'})).prepared,true);
      await page.close();s=await waitFor(x=>x.phase==='INTERRUPTED');assert.equal(s.reason,'tab_closed');assert.equal(s.fact,null);assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false,delivery:false});
      await panel.click('#b3-status');await panel.waitForFunction(()=>document.querySelector('#b3-output')?.textContent?.includes('tab_closed'));
      const next=await context.newPage();await next.goto('https://127.0.0.1:4194/new-context');await next.bringToFront();
      const nextId=await panel.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);assert.notEqual(nextId,tabId);
      assert.equal((await send({command:'B3_SELECT',tabId:nextId})).selected,true);assert.equal((await send({command:'B3_START'})).started,true);
      assert.deepEqual(await send({command:'B3_REPLAY',tabId}),{accepted:false,delivery:false});assert.equal((await status()).fact,null);
      console.log('I16 tab closure: interrupted; old sender unavailable; new scan has no prior facts.');
      const text=await panel.locator('#b3-output').innerText(),storage=await panel.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
      assert.doesNotMatch(JSON.stringify({s,text,storage,logs}),/CANARY_(URL|COOKIE)/);console.log('Canaries absent in exercised panel state, storage and logs. Chrome',context.browser().version());
    } finally{await context.close();}
  }
} finally {if(fixture)fixture.kill();await rm(root,{recursive:true,force:true});}
