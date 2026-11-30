import {describe,it,expect} from 'vitest';
import {uniqueStore} from '../block2';
describe('store selection using simulated browser metadata',()=>{
  it('rejects missing and ambiguous tab association',()=>{
    expect(uniqueStore([{id:'a',tabIds:[1]},{id:'b',tabIds:[2]}],1)).toBe('a');
    expect(uniqueStore([{id:'a',tabIds:[1]}],2)).toBeUndefined();
    expect(uniqueStore([{id:'a',tabIds:[1]},{id:'b',tabIds:[1]}],1)).toBeUndefined();
  });
});
