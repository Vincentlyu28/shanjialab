import assert from 'node:assert/strict';
import {test} from 'node:test';
import {startBlogRead} from '../lib/blog-read-tracker.ts';

function setup(results=[]){
  let now=0,seq=0,id=0,visible=true;
  const queue=new Map(),calls=[];
  function make(){
    return startBlogRead({
      send:async visit=>{calls.push(visit);return results.shift()??'ok';},
      newVisitId:()=>String(++id),
      visible:()=>visible,
      setTimer:(fn,ms)=>{queue.set(++seq,{fn,at:now+ms});return seq;},
      clearTimer:key=>queue.delete(key),
    });
  }
  const tracker=make();
  async function advance(ms){
    const end=now+ms;
    while(true){
      const item=[...queue.entries()].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!item) break;
      const [k,{at,fn}]=item;
      now=at;queue.delete(k);fn();await Promise.resolve();await Promise.resolve();
    }
    now=end;
  }
  return {tracker,make,advance,calls,show:value=>{visible=value;tracker.check();}};
}
test('exactly five visible seconds count once per visit',async()=>{
  const t=setup();await t.advance(4999);assert.equal(t.calls.length,0);
  await t.advance(1);assert.equal(t.calls.length,1);
  await t.advance(30*60_000);assert.equal(t.calls.length,1);
  t.tracker.restart();await t.advance(5000);assert.equal(t.calls.length,2);
  assert.notEqual(t.calls[0],t.calls[1]);
});
test('separate visit within 30 minutes counts independently',async()=>{
  const t=setup();await t.advance(5000);t.tracker.dispose();
  const second=t.make();await t.advance(5000);second.dispose();
  assert.deepEqual(t.calls,['1','2']);
});
test('hidden time does not count',async()=>{
  const t=setup();await t.advance(4000);t.show(false);await t.advance(10_000);
  assert.equal(t.calls.length,0);t.show(true);await t.advance(4999);assert.equal(t.calls.length,0);
  await t.advance(1);assert.equal(t.calls.length,1);
});
test('transient failures retry the same receipt and stop on success',async()=>{
  const t=setup(['retry','retry','ok']);await t.advance(5000);await t.advance(1000);await t.advance(2000);
  assert.deepEqual(t.calls,['1','1','1']);await t.advance(10_000);assert.equal(t.calls.length,3);
});
test('leaving before five seconds never sends',async()=>{
  const t=setup();await t.advance(4999);t.tracker.dispose();await t.advance(10_000);
  assert.equal(t.calls.length,0);
});
