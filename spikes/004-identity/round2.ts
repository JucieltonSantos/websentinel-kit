type Entry = {kind:string; request?:number; hasDocument?:boolean; documentMatchesCommit?:boolean; document?:number; status?:'redirect'|'final'};
let activeTab: number|undefined;
let entries:Entry[]=[];
let requests=new Map<string,number>();
let committedDocument:string|undefined;
const documents = new Map<string,number>();
const documentNumber = (id:string) => {let n=documents.get(id);if(!n){n=documents.size+1;documents.set(id,n);}return n;};
const record=(entry:Entry) => {if(entries.length<60) entries.push(entry);};
const relevant=(d:{tabId:number;frameId:number})=>d.tabId===activeTab && d.frameId===0;
const requestNumber=(id:string)=>{let n=requests.get(id);if(!n){n=requests.size+1;requests.set(id,n);}return n;};
export function installRound2() {
  const filter={urls:['https://127.0.0.1/*'],types:['main_frame' as const]};
  chrome.webRequest.onBeforeRequest.addListener(d=>{if(relevant(d)) record({kind:'before',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webRequest.onBeforeSendHeaders.addListener(d=>{if(relevant(d)) record({kind:'beforeSend',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webRequest.onResponseStarted.addListener(d=>{if(relevant(d)) record({kind:'responseStarted',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webRequest.onHeadersReceived.addListener(d=>{if(relevant(d)) record({kind:'headers',request:requestNumber(d.requestId),hasDocument:!!d.documentId,status:d.statusCode>=300&&d.statusCode<400?'redirect':'final'});},filter);
  chrome.webRequest.onBeforeRedirect.addListener(d=>{if(relevant(d)) record({kind:'redirect',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webRequest.onCompleted.addListener(d=>{if(relevant(d)) record({kind:'completed',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webRequest.onErrorOccurred.addListener(d=>{if(relevant(d)) record({kind:'error',request:requestNumber(d.requestId),hasDocument:!!d.documentId});},filter);
  chrome.webNavigation.onBeforeNavigate.addListener(d=>{if(relevant(d)) record({kind:'navigation'});});
  chrome.webNavigation.onCommitted.addListener(d=>{if(relevant(d)) {committedDocument=d.documentId;record({kind:'commit',hasDocument:!!d.documentId,document:documentNumber(d.documentId)});}});
  chrome.runtime.onMessage.addListener((message,sender)=>{
    if(message?.type!=='ROUND2_CONTENT' || sender.id!==chrome.runtime.id || sender.tab?.id!==activeTab || sender.frameId!==0 || !sender.documentId) return;
    record({kind:'content',hasDocument:true,document:documentNumber(sender.documentId),documentMatchesCommit:!!committedDocument && sender.documentId===committedDocument});
  });
}
export function round2Reset(tabId:number) {activeTab=tabId;entries=[];requests=new Map();committedDocument=undefined;}
export function round2Snapshot() {return {events:entries.map(e=>({...e})),associationProven:false};}
