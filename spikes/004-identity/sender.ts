type Sender = {id?:string;tab?:{id?:number};frameId?:number;documentId?:string;url?:string};
export function senderMatches(sender:Sender,expected:{extensionId:string;tabId:number;documentId:string;origin:string}):boolean {
  let senderOrigin='';try {senderOrigin=new URL(sender.url ?? '').origin;} catch {return false;}
  return sender.id===expected.extensionId && sender.tab?.id===expected.tabId && sender.frameId===0 && sender.documentId===expected.documentId && senderOrigin===expected.origin;
}
