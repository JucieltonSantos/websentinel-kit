import {describe,it,expect} from 'vitest';
import {senderMatches} from '../sender';
describe('native sender validation with simulated metadata',()=>{
  const expected={extensionId:'extension',tabId:4,documentId:'document-a',origin:'https://127.0.0.1:4194'};
  const sender={id:'extension',tab:{id:4},frameId:0,documentId:'document-a',url:'https://127.0.0.1:4194/page'};
  it('requires extension, tab, main frame, confirmed document and origin',()=>{
    expect(senderMatches(sender,expected)).toBe(true);
    expect(senderMatches({...sender,id:'other'},expected)).toBe(false);
    expect(senderMatches({...sender,tab:{id:5}},expected)).toBe(false);
    expect(senderMatches({...sender,frameId:2},expected)).toBe(false);
    expect(senderMatches({...sender,documentId:'old'},expected)).toBe(false);
    expect(senderMatches({...sender,url:'https://example.com/'},expected)).toBe(false);
    expect(senderMatches({...sender,url:undefined},expected)).toBe(false);
  });
});
