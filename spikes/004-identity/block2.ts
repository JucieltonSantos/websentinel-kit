type CookieFacts={unpartitionedFound:boolean;partitionedFound:boolean};
type Run={tabId:number;documentId:string;url:string;revision:number;phase:'ACTIVE'|'INTERRUPTED';scanId:string;pending:boolean;stage:string;facts:CookieFacts|null;source:'NOT_TESTED'|'PARTIAL'|'UNAVAILABLE';reason:string|null};
const origin='https://127.0.0.1:4194';
let selected:number|undefined, revision=0, active:Run|undefined, beginning=false;
let releaseGate:(()=>void)|undefined;
export function uniqueStore(stores:Pick<chrome.cookies.CookieStore,'id'|'tabIds'>[],tabId:number):string|undefined {const matches=stores.filter(s=>s.tabIds.includes(tabId));return matches.length===1?matches[0]?.id:undefined;}
function interrupt(reason:string) {revision++;if(active?.phase==='ACTIVE'){active.phase='INTERRUPTED';active.reason=reason;active.facts=null;active.pending=false;}}
function validFrame(f:chrome.webNavigation.GetFrameResultDetails|null|undefined,run?:Run) {if(!f?.documentId||f.errorOccurred||f.documentLifecycle!=='active')return false;try {if(new URL(f.url).origin!==origin)return false;}catch{return false;}return !run||(f.documentId===run.documentId&&f.url===run.url);}
async function check(run:Run,storeId?:string) {
  if(active!==run||run.phase!=='ACTIVE'||revision!==run.revision) return false;
  if(!await chrome.permissions.contains({permissions:['cookies']})){if(active===run&&run.phase==='ACTIVE'){run.source='UNAVAILABLE';run.reason='cookies_permission_absent';run.facts=null;}return false;}
  if(active!==run||run.phase!=='ACTIVE'||revision!==run.revision)return false;
  const frame=await chrome.webNavigation.getFrame({tabId:run.tabId,frameId:0});
  if(active!==run||run.phase!=='ACTIVE'||revision!==run.revision||!validFrame(frame,run)) {if(active===run&&run.phase==='ACTIVE') interrupt('identity_lost');return false;}
  if(storeId!==undefined){const stores=await chrome.cookies.getAllCookieStores();if(active!==run||run.phase!=='ACTIVE'||revision!==run.revision)return false;if(uniqueStore(stores,run.tabId)!==storeId){run.source='UNAVAILABLE';run.reason='store_changed';return false;}}
  return active===run&&run.phase==='ACTIVE'&&revision===run.revision;
}
async function gate(run:Run,stage:string,pause:string) {run.stage=stage;if(stage===pause) await new Promise<void>(resolve=>{releaseGate=resolve;});return active===run&&run.phase==='ACTIVE'&&revision===run.revision;}
export function installBlock2(){
  chrome.webNavigation.onBeforeNavigate.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('navigation');});
  chrome.webNavigation.onHistoryStateUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('history');});
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(d=>{if(d.tabId===selected&&d.frameId===0)interrupt('fragment');});
  chrome.tabs.onRemoved.addListener(id=>{if(id===active?.tabId)interrupt('tab_closed');});
  chrome.permissions.onRemoved.addListener(p=>{if(p.permissions?.includes('cookies')&&active?.phase==='ACTIVE'){active.source='UNAVAILABLE';active.facts=null;active.reason='cookies_permission_removed';}if(p.origins?.length)interrupt('host_permission_removed');});
}
export function block2Select(tabId:number){if(beginning||active?.phase==='ACTIVE')return {selected:false};selected=tabId;return {selected:true};}
export async function block2Begin(){
  if(selected===undefined||beginning||active?.phase==='ACTIVE')return {started:false};beginning=true;
  const tabId=selected,ticket=revision;
  try{const frame=await chrome.webNavigation.getFrame({tabId,frameId:0});if(selected!==tabId||ticket!==revision||!validFrame(frame))return {started:false};active={tabId,documentId:frame!.documentId,url:frame!.url,revision:ticket,scanId:crypto.randomUUID(),phase:'ACTIVE',pending:false,stage:'idle',facts:null,source:'NOT_TESTED',reason:null};return {started:true};}catch{return {started:false};}finally{beginning=false;}
}
export function block2End(){if(active?.phase==='ACTIVE')interrupt('ended');return {ended:true};}
export function block2Release(){releaseGate?.();releaseGate=undefined;return {released:true};}
export function block2Status(){return {phase:active?.phase??'IDLE',stage:active?.stage??'idle',pending:active?.pending??false,source:active?.source??'NOT_TESTED',facts:active?.facts??null,reason:active?.reason??null};}
export function block2Query(pause:string){
  const run=active;if(!run||run.phase!=='ACTIVE'||run.pending)return {started:false};run.pending=true;run.facts=null;run.reason=null;
  void (async()=>{try{
    if(!await chrome.permissions.contains({permissions:['cookies']})){run.source='UNAVAILABLE';run.reason='cookies_permission_absent';return;}
    if(!await check(run))return;
    const stores=await chrome.cookies.getAllCookieStores();const storeId=uniqueStore(stores,run.tabId);
    if(!storeId){run.source='UNAVAILABLE';run.reason='store_unavailable';return;}
    if(!await gate(run,'store',pause)||!await check(run,storeId))return;
    const result=await chrome.cookies.getPartitionKey({tabId:run.tabId,documentId:run.documentId});
    if(!result.partitionKey){run.source='UNAVAILABLE';run.reason='partition_unavailable';return;}
    if(!await gate(run,'key',pause)||!await check(run,storeId))return;
    // Project on receipt; no raw cookie object, name, store or key is sent to another component.
    const unpartitionedFound=(await chrome.cookies.getAll({url:run.url,storeId,name:'wsk_plain'})).some(c=>c.secure&&c.httpOnly);
    if(!await check(run,storeId))return;
    const partitionedFound=(await chrome.cookies.getAll({url:run.url,storeId,name:'wsk_partitioned',partitionKey:result.partitionKey})).some(c=>c.secure&&c.httpOnly);
    if(!await gate(run,'query',pause)||!await check(run,storeId))return;
    if(!await chrome.permissions.contains({permissions:['cookies']})||!await check(run,storeId)){run.source='UNAVAILABLE';run.reason='permission_or_identity_lost';return;}
    run.facts={unpartitionedFound,partitionedFound};run.source='PARTIAL';run.reason='synthetic_fixture_only';
  }catch{if(active===run&&run.phase==='ACTIVE'){run.source='UNAVAILABLE';run.reason='api_unavailable';run.facts=null;}}finally{if(active===run){run.pending=false;run.stage='done';}}})();
  return {started:true};
}
