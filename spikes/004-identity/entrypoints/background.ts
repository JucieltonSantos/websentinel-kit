import {installBlock3,b3Select,b3Start,b3Prepare,b3Replay,b3Cookie,b3Finish,b3Status,b3Probe} from '../block3';
import {installBlock2,block2Select,block2Begin,block2End,block2Release,block2Status,block2Query} from '../block2';
import { installBlock1, block1Select, block1Begin, block1Collect, block1Control, block1Status, block1Challenge } from '../block1';
import { installRound2, round2Reset, round2Snapshot } from '../round2';
type Phase = 'IDLE'|'AWAITING_RESPONSE'|'AWAITING_COMMIT'|'IDENTITY_CONFIRMED'|'INTERRUPTED';
type State = {phase:Phase; tabId:number; generation:number; requestId?:string; headerDocumentId?:string; documentId?:string; headerCount:number; headerIdSeen:boolean; commitIdSeen:boolean; commits:number; redirects:number; navigationStarted:boolean; reason?:string};
let selected: number | undefined;
let state: State | undefined;
let generation = 0;
const instance = crypto.randomUUID();
const fixture = 'https://127.0.0.1:4194/';
function interrupt(reason:string) { generation++; if (state) { state.phase='INTERRUPTED'; state.reason=reason; delete state.requestId; delete state.headerDocumentId; delete state.documentId; } }
function snapshot() { return {instance, phase:state?.phase ?? 'IDLE', reason:state?.reason ?? null, headerCount:state?.headerCount ?? 0, commits:state?.commits ?? 0, redirects:state?.redirects ?? 0, documentIdInHeaders:state?.headerIdSeen ?? false, documentIdInCommit:state?.commitIdSeen ?? false, associated:state?.phase === 'IDENTITY_CONFIRMED', selected:selected !== undefined}; }
export default defineBackground(() => {
  installRound2();
  installBlock1();
  installBlock2();
  installBlock3();
  chrome.action.onClicked.addListener(tab=>{ if (tab.id !== undefined && tab.url?.startsWith(fixture)) {selected=tab.id; b3Select(tab.id); if(tab.windowId !== undefined) void chrome.sidePanel.open({windowId:tab.windowId});} });
  chrome.webNavigation.onBeforeNavigate.addListener(d=>{if(d.tabId===selected && d.frameId===0) generation++; if (!state || d.tabId!==state.tabId || d.frameId!==0 || state.phase==='INTERRUPTED') return; if(state.phase!=='AWAITING_RESPONSE' || state.navigationStarted) interrupt('unexpected_navigation'); else state.navigationStarted=true;});
  chrome.webRequest.onBeforeRedirect.addListener(d=>{if(state && d.tabId===state.tabId && d.frameId===0 && state.phase!=='INTERRUPTED') state.redirects++;},{urls:['https://127.0.0.1/*'],types:['main_frame']});
  chrome.webRequest.onHeadersReceived.addListener(d=>{
    if(!state || d.tabId!==state.tabId || d.frameId!==0 || state.phase==='INTERRUPTED') return;
    state.headerCount++; state.headerIdSeen ||= !!d.documentId;
    // Redirect responses do not represent the final document.
    if(d.statusCode >= 300 && d.statusCode < 400) return;
    if(state.phase!=='AWAITING_RESPONSE') {interrupt('multiple_final_responses'); return;}
    state.requestId=d.requestId; state.headerDocumentId=d.documentId; state.phase='AWAITING_COMMIT';
  },{urls:['https://127.0.0.1/*'],types:['main_frame']});
  chrome.webNavigation.onCommitted.addListener(d=>{
    if(!state || d.tabId!==state.tabId || d.frameId!==0 || state.phase==='INTERRUPTED') return;
    state.commits++; state.commitIdSeen ||= !!d.documentId;
    // Equality alone has not been validated under concurrency, so no association is accepted.
    interrupt('response_document_link_unproven');
  });
  chrome.webNavigation.onHistoryStateUpdated.addListener(d=>{if(d.tabId===selected && d.frameId===0) generation++; if(state && d.tabId===state.tabId && d.frameId===0) interrupt('history_changed');});
  chrome.webNavigation.onReferenceFragmentUpdated.addListener(d=>{if(d.tabId===selected && d.frameId===0) generation++; if(state && d.tabId===state.tabId && d.frameId===0) interrupt('fragment_changed');});
  chrome.tabs.onRemoved.addListener(tabId=>{if(tabId===selected) generation++; if(state?.tabId===tabId) interrupt('tab_closed'); if(selected===tabId) selected=undefined;});
  chrome.permissions.onRemoved.addListener(()=>{generation++; if(state && state.phase!=='INTERRUPTED') interrupt('permission_removed');});
  chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
    if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('sidepanel.html')) return;
    // Laboratory selection is not a native gesture.
    if(msg?.command==='TEST_SELECT' && Number.isInteger(msg.tabId)) {selected=msg.tabId; block1Select(msg.tabId); respond({selected:true});return;}
    if(msg?.command==='ROUND2_RESET' && selected!==undefined) {round2Reset(selected);respond({ok:true});return;}
    if(msg?.command==='ROUND2_STATUS') {respond(round2Snapshot());return;}
    if(msg?.command==='B3_SELECT' && Number.isInteger(msg.tabId)) {respond(b3Select(msg.tabId));return;}
    if(msg?.command==='B3_START') {void b3Start(typeof msg.durationMs==='number'?msg.durationMs:60000).then(respond);return true;}
    if(msg?.command==='B3_PREPARE') {void b3Prepare().then(respond);return true;}
    if(msg?.command==='B3_REPLAY' && Number.isInteger(msg.tabId)) {void b3Replay(msg.tabId).then(respond);return true;}
    if(msg?.command==='B3_COOKIE') {void b3Cookie().then(respond);return true;}
    if(msg?.command==='B3_END') {respond(b3Finish());return;}
    if(msg?.command==='B3_PROBE') {void b3Probe().then(respond);return true;}
    if(msg?.command==='B3_STATUS') {respond(b3Status());return;}
    if(msg?.command==='B2_SELECT' && Number.isInteger(msg.tabId)) {respond(block2Select(msg.tabId));return;}
    if(msg?.command==='B2_BEGIN') {void block2Begin().then(respond);return true;}
    if(msg?.command==='B2_END') {respond(block2End());return;}
    if(msg?.command==='B2_QUERY') {respond(block2Query(typeof msg.pause==='string'?msg.pause:''));return;}
    if(msg?.command==='B2_RELEASE') {respond(block2Release());return;}
    if(msg?.command==='B2_STATUS') {respond(block2Status());return;}
    if(msg?.command==='B1_CHALLENGE' && Number.isInteger(msg.tabId) && Number.isInteger(msg.frameId)) {void block1Challenge(msg.tabId,msg.frameId).then(respond);return true;}
    if(msg?.command==='B1_BEGIN') {void block1Begin().then(respond);return true;}
    if(msg?.command==='B1_COLLECT') {void block1Collect(msg.hold===true).then(respond);return true;}
    if(msg?.command==='B1_STATUS') {respond(block1Status());return;}
    if(msg?.command==='B1_CONTROL') {void block1Control(msg.action,msg.tabId).then(respond);return true;}
    if(msg?.command==='start') {if(selected===undefined || (state && state.phase!=='INTERRUPTED')) {respond({started:false});return;} generation++; state={phase:'AWAITING_RESPONSE',tabId:selected,generation,headerCount:0,headerIdSeen:false,commitIdSeen:false,commits:0,redirects:0,navigationStarted:false}; respond({started:true});return;}
    if(msg?.command==='status') {respond(snapshot());return;}
    if(msg?.command==='scope') {
      // Independent capability probe; it does not associate a response with this document.
      (async () => {
        try {
          const tabId=selected, revision=generation;
          if(tabId===undefined || !await chrome.permissions.contains({permissions:['cookies']})) return {status:'UNAVAILABLE'};
          const before=await chrome.webNavigation.getFrame({tabId,frameId:0});
          if(!before?.documentId || !before.url.startsWith(fixture) || before.documentLifecycle!=='active') return {status:'UNAVAILABLE'};
          const stores=await chrome.cookies.getAllCookieStores();
          const matches=stores.filter(store=>store.tabIds.includes(tabId));
          if(matches.length!==1) return {status:'UNAVAILABLE'};
          const key=await chrome.cookies.getPartitionKey({tabId,documentId:before.documentId});
          const after=await chrome.webNavigation.getFrame({tabId,frameId:0});
          const permitted=await chrome.permissions.contains({permissions:['cookies'],origins:['https://127.0.0.1/*']});
          const storesAfter=await chrome.cookies.getAllCookieStores();
          const matchesAfter=storesAfter.filter(store=>store.tabIds.includes(tabId));
          if(selected!==tabId || revision!==generation || !permitted || matchesAfter.length!==1 || matchesAfter[0]?.id!==matches[0]?.id || !after || after.documentId!==before.documentId || after.url!==before.url || after.documentLifecycle!=='active' || !key.partitionKey) return {status:'UNAVAILABLE'};
          return {status:'OBSERVED',storeMatched:true,partitionKeyObtained:true,integrated:false};
        } catch {return {status:'UNAVAILABLE'};}
      })().then(respond); return true;
    }
  });
});
