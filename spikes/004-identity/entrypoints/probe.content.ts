export default defineContentScript({
  matches:['https://127.0.0.1/*'],
  runAt:'document_idle',
  allFrames:true,
  main() {
    void chrome.runtime.sendMessage({type:'ROUND2_CONTENT'}).catch(()=>undefined);
    let b3payload:Record<string,unknown>|undefined;
    let release:(()=>void)|undefined;
    let previous:Record<string,unknown>|undefined;
    chrome.runtime.onMessage.addListener((message,sender,respond)=>{
      if(sender.id!==chrome.runtime.id || !sender.url?.startsWith(`chrome-extension://${chrome.runtime.id}/`)) return;
      if(message?.type==='B3_PREPARE') {b3payload={type:'B3_EVIDENCE',scanId:message.scanId,token:message.token,fact:true};respond({prepared:true});return;}
      if(message?.type==='B3_REPLAY' && b3payload) {void chrome.runtime.sendMessage(b3payload).then(r=>respond(r)).catch(()=>respond({accepted:false}));return true;}
      if(message?.type==='B1_COLLECT') {
        const {scanId,documentId,requestId,hold}=message;
        void (async()=>{
          try {
            // Fixed boolean facts only; storage contents and DOM text never leave.
            const facts={domMarker:document.querySelector('[data-wsk-fixture]')!==null,localEntry:localStorage.getItem('wsk_local_fixture')!==null,sessionEntry:sessionStorage.getItem('wsk_session_fixture')!==null};
            const payload={type:'B1_EVIDENCE',scanId,documentId,requestId,facts};previous=payload;
            if(hold) await new Promise<void>(resolve=>{release=resolve;});
            const latest={domMarker:document.querySelector('[data-wsk-fixture]')!==null,localEntry:localStorage.getItem('wsk_local_fixture')!==null,sessionEntry:sessionStorage.getItem('wsk_session_fixture')!==null};
            if(Object.keys(facts).some(k=>facts[k as keyof typeof facts]!==latest[k as keyof typeof latest])) {
              await chrome.runtime.sendMessage({type:'B1_SOURCE_CHANGED',scanId,documentId,requestId});
              return;
            }
            await chrome.runtime.sendMessage(payload);
          } catch { /* An inaccessible source produces no evidence. */ }
        })();
        respond({queued:true});return;
      }
      if(message?.type==='B1_CHALLENGE') {
        void chrome.runtime.sendMessage(message.payload).then(r=>respond(r)).catch(()=>respond({accepted:false}));return true;
      }
      if(message?.type==='B1_TEST_CONTROL') {
        if(message.action==='release') {release?.();release=undefined;respond({sent:true});return;}
        if(previous && ['duplicate','wrong_scan','wrong_document','extra'].includes(message.action)) {
          const payload={...previous};
          if(message.action==='wrong_scan') payload.scanId=crypto.randomUUID();
          if(message.action==='wrong_document') payload.documentId=crypto.randomUUID();
          if(message.action==='extra') payload.unexpected='UNEXPECTED_TEST_FIELD';
          void chrome.runtime.sendMessage(payload).then(r=>respond(r)).catch(()=>respond({accepted:false}));return true;
        }
        respond({sent:false});
      }
    });
  },
});
