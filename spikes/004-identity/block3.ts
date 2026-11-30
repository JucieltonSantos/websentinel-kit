import {senderMatches} from './sender';
type Run={tabId:number;documentId:string;url:string;scanId:string;token:string;phase:'ACTIVE'|'INTERRUPTED';reason:string|null;pending:boolean;fact:boolean|null;cookie:'UNKNOWN'|'READY'|'UNAVAILABLE';cookieRevision:number};
const origin='https://127.0.0.1:4194';
const instance=crypto.randomUUID();let selected:number|undefined,run:Run|undefined,revision=0,rejected=0;let timer:ReturnType<typeof setTimeout>|undefined;
function interrupt(reason:string){revision++;if(run?.phase==='ACTIVE'){run.phase='INTERRUPTED';run.reason=reason;run.pending=false;run.fact=null;}if(timer){clearTimeout(timer);timer=undefined;}}
function frameValid(frame:chrome.webNavigation.GetFrameResultDetails|null|undefined,current?:Run){if(!frame?.documentId||frame.documentLifecycle!=='active'||frame.errorOccurred)return false;try {if(new URL(frame.url).origin!==origin)return false;}catch{return false;}return !current||(current.documentId===frame.documentId&&current.url===frame.url);}
export function installBlock3(){
  chrome.webNavigation.onBeforeNavigate.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('navigation');});
  chrome.webNavigation.onHistoryStateUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('history');});
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('fragment');});
  chrome.tabs.onRemoved.addListener(id=>{if(id===selected)interrupt('tab_closed');});
  chrome.permissions.onRemoved.addListener(p=>{if(p.permissions?.includes('cookies')&&run?.phase==='ACTIVE'){run.cookie='UNAVAILABLE';run.cookieRevision++;}if(p.origins?.includes('https://127.0.0.1/*'))interrupt('host_permission_removed');});
  chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
    if(msg?.type!=='B3_EVIDENCE')return;
    const r=run,ticket=revision;
    if(!r||r.phase!=='ACTIVE'||!r.pending||msg.scanId!==r.scanId||msg.token!==r.token||!senderMatches(sender,{extensionId:chrome.runtime.id,tabId:r.tabId,documentId:r.documentId,origin})||Object.keys(msg).sort().join(',')!=='fact,scanId,token,type'||msg.fact!==true){rejected++;respond({accepted:false});return;}
    void(async()=>{try{const f=await chrome.webNavigation.getFrame({tabId:r.tabId,frameId:0});if(run!==r||r.phase!=='ACTIVE'||revision!==ticket||!r.pending||!frameValid(f,r)){rejected++;respond({accepted:false});return;}r.pending=false;r.fact=true;respond({accepted:true});}catch{interrupt('identity_unavailable');rejected++;respond({accepted:false});}})();return true;
  });
}
export function b3Select(tabId:number){if(run?.phase==='ACTIVE')return {selected:false};selected=tabId;return {selected:true};}
export async function b3Start(durationMs:number){if(selected===undefined)return {started:false,instance,reason:'NO_SELECTED_TAB'};if(run?.phase==='ACTIVE')return {started:false,instance,reason:'ALREADY_ACTIVE'};const tabId=selected,ticket=revision;try{const f=await chrome.webNavigation.getFrame({tabId,frameId:0});if(selected!==tabId||revision!==ticket)return {started:false,instance,reason:'CONTEXT_CHANGED'};if(!frameValid(f))return {started:false,instance,reason:'DOCUMENT_NOT_CONFIRMED'};run={tabId,documentId:f!.documentId,url:f!.url,scanId:crypto.randomUUID(),token:crypto.randomUUID(),phase:'ACTIVE',reason:null,pending:true,fact:null,cookie:'UNKNOWN',cookieRevision:0};timer=setTimeout(()=>interrupt('timeout'),Math.max(300,Math.min(durationMs,120000)));return {started:true,instance};}catch{return {started:false,instance,reason:'DOCUMENT_QUERY_FAILED'};}}
export async function b3Prepare(){const r=run;if(!r||r.phase!=='ACTIVE'||!r.pending)return {prepared:false};try{await chrome.tabs.sendMessage(r.tabId,{type:'B3_PREPARE',scanId:r.scanId,token:r.token},{documentId:r.documentId});return {prepared:true};}catch{return {prepared:false};}}
export async function b3Replay(tabId:number){try{return await chrome.tabs.sendMessage(tabId,{type:'B3_REPLAY'},{frameId:0});}catch{return {accepted:false,delivery:false};}}
export async function b3Cookie(){const r=run;if(!r||r.phase!=='ACTIVE')return {available:false};try{const permitted=await chrome.permissions.contains({permissions:['cookies']});if(run!==r||r.phase!=='ACTIVE')return {available:false};r.cookie=permitted?'READY':'UNAVAILABLE';return {available:permitted};}catch{if(run===r&&r.phase==='ACTIVE')r.cookie='UNAVAILABLE';return {available:false};}}
export function b3Finish(){interrupt('ended');return {ended:true};}
export function b3Status(){return {instance,phase:run?.phase??'IDLE',reason:run?.reason??null,pending:run?.pending??false,fact:run?.fact??null,cookie:run?.cookie??'UNKNOWN',rejected,selected:selected!==undefined};}

// Manual laboratory probe; result cannot identify the source of authorization.
export async function b3Probe(){
  if(selected===undefined)return {probe:'NO_SELECTED_TAB'};
  try {const value=await chrome.scripting.executeScript({target:{tabId:selected,frameIds:[0]},func:()=>true});return {probe:value[0]?.result===true?'SUCCEEDED':'FAILED'};}
  catch{return {probe:'FAILED'};}
}
