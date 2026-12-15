import assert from "node:assert/strict";
import {makeCase,newWatch,restore} from "./assets/js/afterlight/case.js";
import {blankTest,readings,opticalBench,matches} from "./assets/js/afterlight/transit.js";
import {revisit,remember,ledger} from "./assets/js/afterlight/replay.js";
import {epilogue} from "./assets/js/afterlight/story.js";
import {confirmation} from "./assets/js/afterlight/home.js";
import {detent} from "./assets/js/afterlight/physical.js";

for(let n=0;n<12;n++){
  for(const direction of [-1,1]){
    const from=Math.PI-.04;
    const to=from+direction*Math.PI/12-2*Math.PI;
    assert.equal(detent(n,from,to,false).stop,(n+direction+12)%12);
  }
}
assert.equal(detent(0,0,-.3,true).stop,0);
assert.equal(detent(6,0,.3,true).stop,6);
assert.equal(detent(0,0,.12,false).stop,0);
assert.equal(detent(detent(0,0,.12,false).travel,.12,.22,false).stop,1);

assert.deepEqual(readings(0,0),[100,0]);
assert.deepEqual(readings(0,3),[50,25]);
assert.deepEqual(readings(1,3),[38,19]);
assert.deepEqual(readings(2,6),[0,0]);
const outcomes=new Set(),zeros=new Set();
for(let seed=0;seed<4096;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  const {dark,orders}=c.transit;
  const nulls=[];
  for(let n=0;n<12;n++){
    s.analyser=n;
    if(opticalBench(c,s)[1]===0)nulls.push(n);
  }
  assert.notEqual(dark,0);
  assert.deepEqual(nulls,[dark]);
  zeros.add(dark);
  s.analyser=dark;s.crossed=true;
  assert.deepEqual(opticalBench(c,s),[100,0]);
  assert.equal(new Set(orders.map(v=>v.meters.join())).size,9);
  for(let sector=0;sector<9;sector++){
    const solution=[];
    for(let i=0;i<3;i++)for(let j=0;j<=6;j++){
      if(matches({...c,sector},{...s,specimen:i,tilt:j}))solution.push([i,j]);
    }
    assert.deepEqual(solution,[[orders[sector].specimen,orders[sector].tilt]]);
  }
  const target=orders[c.sector];
  outcomes.add(target.meters.join());
  s.specimen=target.specimen;s.tilt=target.tilt;s.pairReady=true;
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.equal(restore(JSON.stringify({...s,tilt:0})),null);
}
assert.equal(outcomes.size,15);
assert.equal(zeros.size,11);
const legacy=newWatch(2);
for(const k in blankTest)delete legacy[k];
assert.deepEqual(restore(JSON.stringify(legacy)),newWatch(2));
console.log("4,096 transit cards, 36,864 unique sector solutions, 15 meter pairs and 11 dark stops passed.");

// A draft or an attached recording stays on the island while the wire
// feeds the shutters. Only a different decision can make it public.
for(const caller of [0,1])for(const finding of [null,0,1,2])for(const seed of [1,6,11]){
  const c=makeCase(seed),book=ledger(null);
  const {tilt,specimen}=c.transit.orders[c.sector];
  const filed={...newWatch(seed),analyser:c.transit.dark,crossed:true,tilt,specimen,
    pairReady:true,caller,request:"transit",sector:c.sector,signal:"transit",
    aligned:true,card:true,mounted:true,turn:c.privatePlate.turn,reverse:c.privatePlate.reverse,
    finding,played:true,attach:finding!==null,privateLine:finding===null?"tape":"sheet",ended:true};
  remember(book,c,filed);
  assert.deepEqual(book.found,[9]);
  assert.deepEqual(restore(JSON.stringify(filed)),filed);
  assert.equal(restore(JSON.stringify({...filed,request:"witness"})),null);
  assert.equal(restore(JSON.stringify({...filed,pairReady:false})),null);
  assert.equal(restore(JSON.stringify({...filed,sector:(c.sector+1)%9})),null);
  const text=epilogue(c,filed)[1];
  assert.match(text,/No report sent/);
  assert.match(text,finding===null?/two small circles/:/draft is still/);
  if(finding!==null)assert.match(confirmation(c,filed,"sheet"),/My draft/);
  assert.doesNotMatch(confirmation(c,filed,"tape"),/I sent the recording/);
  for(const radio of [true,false]){
    const replay=structuredClone(filed);
    revisit(replay,radio);
    assert.deepEqual(restore(JSON.stringify(replay)),replay);
    assert.ok(replay.pairReady&&matches(c,replay));
    assert.equal(replay.privateLine,null);
    assert.equal(replay.signal,null);
    assert.equal(replay.request,radio?null:"transit");
    assert.equal(replay.finding,radio?null:finding);
    assert.equal(replay.attach,!radio&&filed.attach);
  }
}
console.log("Both callers, unsent findings and tapes, private messages and both leading-light rewinds passed.");
