import {senderMatches} from './sender';
type Facts = {domMarker:boolean;localEntry:boolean;sessionEntry:boolean};
type Run = {scanId:string; tabId:number; documentId:string; url:string; revision:number; phase:'ACTIVE'|'INTERRUPTED'; pending?:string; accepted:Set<string>; facts?:Facts; reason?:string};
let selected: number|undefined;
let revision=0;
let run:Run|undefined;
let rejected=0;
const origin='https://127.0.0.1:4194';
function invalidate(reason:string) {revision++;if(run?.phase==='ACTIVE'){run.phase='INTERRUPTED';run.reason=reason;run.pending=undefined;run.facts=undefined;}}
function frameValid(frame:chrome.webNavigation.GetFrameResultDetails|null|undefined, expected?:Run) {
  if(!frame || frame.errorOccurred || frame.documentLifecycle!=='active' || !frame.documentId) return false;
  try {if(new URL(frame.url).origin!==origin) return false;} catch {return false;}
  return !expected || (frame.documentId===expected.documentId && frame.url===expected.url);
}
function isFacts(value:unknown):value is Facts {
  if(!value || typeof value!=='object' || Array.isArray(value)) return false;
  const f=value as Record<string,unknown>;
  return Object.keys(f).sort().join(',')==='domMarker,localEntry,sessionEntry' && typeof f.domMarker==='boolean' && typeof f.localEntry==='boolean' && typeof f.sessionEntry==='boolean';
}
export function installBlock1() {
  chrome.webNavigation.onBeforeNavigate.addListener(d=>{if(d.tabId===selected&&d.frameId===0) invalidate('navigation');});
  chrome.webNavigation.onHistoryStateUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0) invalidate('history');});
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0) invalidate('fragment');});
  chrome.tabs.onRemoved.addListener(id=>{if(id===selected) invalidate('tab_closed');});
  chrome.permissions.onRemoved.addListener(()=>invalidate('permission_removed'));
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(message?.type==='B1_SOURCE_CHANGED') {
      const active=run,ticket=revision;
      if(!active || active.phase!=='ACTIVE' || !senderMatches(sender,{extensionId:chrome.runtime.id,tabId:active.tabId,documentId:active.documentId,origin}) || message.scanId!==active.scanId || message.documentId!==active.documentId || message.requestId!==active.pending || Object.keys(message).sort().join(',')!=='documentId,requestId,scanId,type') {rejected++;respond({accepted:false});return;}
      void (async()=>{try {
        const frame=await chrome.webNavigation.getFrame({tabId:active.tabId,frameId:0});
        if(run!==active || active.phase!=='ACTIVE' || ticket!==revision || active.pending!==message.requestId || !frameValid(frame,active)) {rejected++;respond({accepted:false});return;}
        active.pending=undefined;active.facts=undefined;active.reason='source_changed';respond({accepted:true});
      } catch {invalidate('identity_unavailable');respond({accepted:false});}})();return true;
    }
    if(message?.type!=='B1_EVIDENCE') return;
    const active=run, ticket=revision;
    const keys=Object.keys(message).sort().join(',');
    if(!active || active.phase!=='ACTIVE' || !senderMatches(sender,{extensionId:chrome.runtime.id,tabId:active.tabId,documentId:active.documentId,origin}) || message.scanId!==active.scanId || message.documentId!==active.documentId || message.requestId!==active.pending || active.accepted.has(message.requestId) || keys!=='documentId,facts,requestId,scanId,type' || !isFacts(message.facts)) {rejected++;respond({accepted:false});return;}
    const facts:Facts={domMarker:message.facts.domMarker,localEntry:message.facts.localEntry,sessionEntry:message.facts.sessionEntry};
    const requestId:string=message.requestId;
    void (async()=>{
      try {
        const frame=await chrome.webNavigation.getFrame({tabId:active.tabId,frameId:0});
        if(run!==active || active.phase!=='ACTIVE' || ticket!==revision || active.revision!==revision || active.pending!==requestId || !frameValid(frame,active)) {rejected++;respond({accepted:false});return;}
        active.accepted.add(requestId);active.pending=undefined;active.facts=facts;respond({accepted:true});
      } catch {invalidate('identity_unavailable');rejected++;respond({accepted:false});}
    })();return true;
  });
}
export function block1Select(tabId:number) {invalidate('selection_changed');selected=tabId;run=undefined;rejected=0;}
export async function block1Begin() {
  if(selected===undefined) return {started:false};
  const tabId=selected,ticket=revision;
  try {
    const frame=await chrome.webNavigation.getFrame({tabId,frameId:0});
    if(selected!==tabId || revision!==ticket || !frameValid(frame)) return {started:false};
    run={scanId:crypto.randomUUID(),tabId,documentId:frame!.documentId,url:frame!.url,revision:ticket,phase:'ACTIVE',accepted:new Set()};
    return {started:true};
  } catch {return {started:false};}
}
export async function block1Collect(hold:boolean) {
  const current=run,ticket=revision;
  if(!current || current.phase!=='ACTIVE' || current.pending) return {started:false};
  try {
    const frame=await chrome.webNavigation.getFrame({tabId:current.tabId,frameId:0});
    if(run!==current || current.phase!=='ACTIVE' || revision!==ticket || current.revision!==revision || !frameValid(frame,current)) {invalidate('identity_unavailable');return {started:false};}
    const requestId=crypto.randomUUID();current.pending=requestId;
    await chrome.tabs.sendMessage(current.tabId,{type:'B1_COLLECT',scanId:current.scanId,documentId:current.documentId,requestId,hold},{documentId:current.documentId});
    if(run!==current || current.phase!=='ACTIVE' || revision!==ticket) return {started:false};
    return {started:true};
  } catch {invalidate('collector_unavailable');return {started:false};}
}
export async function block1Control(action:string,tabId?:number) {
  const current=run;if(!current) return {sent:false};
  try {return await chrome.tabs.sendMessage(tabId ?? current.tabId,{type:'B1_TEST_CONTROL',action},{frameId:0});} catch {return {sent:false};}
}
export function block1Status() {return {phase:run?.phase ?? 'IDLE',reason:run?.reason ?? null,headers:'UNAVAILABLE',facts:run?.facts ?? null,pending:!!run?.pending,rejected};}

// Test-only: forward a valid synthetic envelope through another actual content-script sender.
export async function block1Challenge(tabId:number,frameId:number) {
  const current=run;if(!current || current.phase!=='ACTIVE' || !current.pending)return {sent:false};
  const payload={type:'B1_EVIDENCE',scanId:current.scanId,documentId:current.documentId,requestId:current.pending,facts:{domMarker:true,localEntry:true,sessionEntry:true}};
  try {return await chrome.tabs.sendMessage(tabId,{type:'B1_CHALLENGE',payload},{frameId});} catch{return {sent:false};}
}
