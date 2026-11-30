import {chromium} from '@playwright/test';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';import {spawn,spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'wsk-natural-'));let fixture;
try {
 const key=join(root,'key.pem'),cert=join(root,'cert.pem');assert.equal(spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'}).status,0);
 fixture=spawn(process.execPath,['fixture-block2.mjs'],{env:{...process.env,WSK_TLS_KEY:key,WSK_TLS_CERT:cert},stdio:['ignore','pipe','pipe']});await new Promise((ok,fail)=>{fixture.stdout.once('data',ok);fixture.once('exit',()=>fail(Error('fixture failed')));setTimeout(()=>fail(Error('fixture timeout')),5000).unref();});
 const ext=join(root,'extension');await cp(resolve('.output/chrome-mv3'),ext,{recursive:true});const file=join(ext,'manifest.json'),manifest=JSON.parse(await readFile(file,'utf8'));manifest.host_permissions=['https://127.0.0.1/*'];delete manifest.optional_host_permissions;await writeFile(file,JSON.stringify(manifest));
 const context=await chromium.launchPersistentContext(join(root,'profile'),{channel:'chromium',headless:true,ignoreHTTPSErrors:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--no-sandbox']});
 try {
 const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker'),id=new URL(worker.url()).host;const page=await context.newPage();await page.goto('https://127.0.0.1:4194/setup');await page.bringToFront();
 const tabId=await worker.evaluate(async()=>(await chrome.tabs.query({active:true,lastFocusedWindow:true}))[0].id);const panel=await context.newPage();await panel.goto(`chrome-extension://${id}/sidepanel.html`);
 const send=msg=>panel.evaluate(m=>chrome.runtime.sendMessage(m),msg);await send({command:'B3_SELECT',tabId});const started=await send({command:'B3_START'});assert.equal(started.started,true);const initial=await send({command:'B3_STATUS'});await panel.close();
 let closed=false;worker.on('close',()=>{closed=true;});await new Promise(r=>setTimeout(r,42000));
 const panel2=await context.newPage();await panel2.goto(`chrome-extension://${id}/sidepanel.html`);const after=await panel2.evaluate(()=>chrome.runtime.sendMessage({command:'B3_STATUS'}));
 console.log(JSON.stringify({chrome:context.browser().version(),waitSeconds:42,workerCloseObserved:closed,newInstance:after.instance!==initial.instance,phase:after.phase,selected:after.selected,method:'no CDP, panel closed, no polling'}));
 if(after.instance!==initial.instance){assert.equal(after.phase,'IDLE');assert.equal(after.selected,false);}
 }finally{await context.close();}
}finally{if(fixture)fixture.kill();await rm(root,{recursive:true,force:true});}
