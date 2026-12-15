import assert from "node:assert/strict";
import {makeCase,newWatch,restore} from "./assets/js/afterlight/case.js";
import {blankTest,readings,opticalBench,matches} from "./assets/js/afterlight/transit.js";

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
