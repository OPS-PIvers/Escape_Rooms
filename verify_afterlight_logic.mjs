import assert from "node:assert/strict";
import {makeCase,boardAnswer,newWatch,trace,restore,ending,reply,offsets,tideHeight,watchTime,frameMarks,validEvidence,safeBerth,mooringPlan} from "./assets/js/afterlight/case.js";

assert.equal(watchTime(newWatch(1)),"17:50");
assert.equal(watchTime({elapsed:600}),"18:00");
assert.equal(watchTime({elapsed:22200}),"00:00");

const boards=new Map(),results=new Set();
for(let seed=0;seed<4096;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.deepEqual(makeCase(seed),c);
  assert.equal(new Set(c.chart).size,9);
  assert.deepEqual([...c.order].sort(),[0,1,2]);
  assert.notEqual(c.cause,c.later);
  c.order.forEach((time,i)=>{
    const defects=frameMarks(c,i);
    assert.equal(defects.filter(Boolean).length,time);
    assert.equal(validEvidence(c,i),time===1);
    if(time===1)assert.equal(defects.indexOf(true),c.cause);
  });
  assert.equal(c.chart[c.row*3+c.col],c.sector);
  assert.ok(c.freq>=70 && c.freq<=130);
  assert.equal(tideHeight(c,1),c.level);
  assert.equal(tideHeight(c,.98)>c.level,Boolean(c.tide));
  assert.equal(c.schedule[c.tide][c.level-1]+c.trim,c.freq);
  assert.notEqual(reply(c),c.pulse);
  assert.deepEqual(offsets(c.mix),c.target);
  assert.equal(ending(c,s),null);
  for(const signal of ["beam","bell"])for(const finding of [null,0,1,2]){
    results.add(ending(c,{...s,signal,finding}));
  }
  assert.equal(new Set(c.reads.map(r=>r.map(v=>v>=50).join())).size,7);
  const recovered=c.swatches.map(pattern=>1+c.reads.findIndex(row=>row.every((v,j)=>(v>=50?"H":"L")===pattern[j])));
  assert.deepEqual(recovered,c.lock);
  results.add(ending(c,{...s,signal:"beam",finding:c.cause,played:true,attach:true}));
  for(const caller of [0,1]){
    const plans=mooringPlan(c);
    const target=safeBerth(c,{caller});
    const pos=c.chart.indexOf(target);
    assert.notEqual(plans[0].sector,plans[1].sector);
    assert.equal(Math.abs(pos%3-c.col)+Math.abs(Math.floor(pos/3)-c.row),1);
    assert.equal(target,plans[caller===0?c.tide:c.level%2===0?1:0].sector);
    const sheltered={...s,caller,request:"berth",mooring:target,secured:true,signal:"bell"};
    assert.equal(ending(c,sheltered),7);
    assert.deepEqual(restore(JSON.stringify(sheltered)),sheltered);
    assert.equal(restore(JSON.stringify({...sheltered,mooring:c.sector})),null);
    results.add(ending(c,sheltered));
    const signed={...s,caller,request:"witness",statement:true,finding:c.cause,signal:"beam"};
    assert.equal(ending(c,signed),8);
    assert.equal(ending(c,{...signed,played:true,attach:true}),6);
    assert.equal(ending(c,{...signed,finding:(c.cause+1)%3}),2);
    results.add(ending(c,signed));
  }
  boards.set(JSON.stringify(c.board),c.board);
}
assert.deepEqual([...results].sort(),[0,1,2,3,4,5,6,7,8]);
assert.ok(boards.size>500);
for(const board of boards.values()){
  const solutions=[];
  for(let n=0;n<243;n++){
    const d=[...n.toString(3).padStart(5,"0")].map(Number);
    if(trace(board,d).ok)solutions.push(d);
  }
  assert.deepEqual(solutions,[boardAnswer(board)]);
}
for(const raw of [null,"{","[]",'{"seed":2}'])assert.equal(restore(raw),null);
console.log(`4,096 watches • ${boards.size} uniquely solvable boards • 9 outcomes`);

import {partial,task,hints} from "./assets/js/afterlight/case.js";
for(let seed=0;seed<2048;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  for(const caller of [0,1]){
    s.caller=caller;
    const radio=partial(c,s),mast=partial(c,s,true);
    assert.equal([...radio].filter(x=>x==="_").length,3);
    assert.equal([...radio].map((n,i)=>n==="_"?mast[i]:n).join(""),c.pulse);
    assert.equal([...mast].map((n,i)=>n==="_"?radio[i]:n).join(""),c.pulse);
    const r=c.col+c.row+1,f=c.col-c.row+3;
    assert.equal((r+f-4)/2,c.col);
    assert.equal((r-f+2)/2,c.row);
  }
  s.caller=null;
  for(const [step,patch] of [["bath",{}],["scope",{matched:true}],["index",{read:true}],["optics",{glass:true}],["radio",{aligned:true}],["telescope",{caller:0}],["signal",{sighted:true}],["outside",{signal:"beam"}]]){
    Object.assign(s,patch);
    assert.equal(task(s),step);assert.equal(hints(c,s)[step].length,3);
  }
  // Ensure old saves retain their optical path and whole radio call.
  const legacy=makeCase(seed,1);
  assert.equal(legacy.freq,c.freq);
  assert.ok(trace(legacy.board,boardAnswer(legacy.board)).ok);
  assert.equal(partial(legacy,{edition:1}),legacy.pulse);
}
console.log("Both callers, complementary records, bearings, staged hints and legacy saves passed.");

const earlier={...newWatch(1),edition:2,developed:true};
for(const k of ["frame","proof","plot"])delete earlier[k];
const resumed=restore(JSON.stringify(earlier));
assert.equal(resumed.proof,1);
assert.ok(validEvidence(makeCase(resumed.seed,resumed.edition),resumed.proof));
console.log("Control exposures, secondary damage and earlier developed films passed.");

// Teacher lessons. Quick mode's right answers must leave every instrument in
// the state its own puzzle would, and cards land on about half of the
// ordinary things in each watch.
{
  const {LOCKS,solve,ready,screened}=await import("./assets/js/afterlight/lesson.js");
  let pinned=0,checked=0;
  for(let seed=0;seed<512;seed++){
    const c=makeCase(seed),s=newWatch(seed);
    for(const lock of LOCKS){
      if(lock==="chart")s.caller=seed%2;
      assert.ok(ready(lock,s),lock+" ready in order");
      solve(lock,s,c);
    }
    assert.deepEqual(offsets(s.mix),c.target);
    assert.ok(s.matched&&s.read&&s.glass&&s.aligned);
    assert.equal(s.focus,c.focus);
    assert.equal(s.drawer,c.batch);
    assert.equal(s.dial,c.freq);
    assert.equal(s.plot,c.row*3+c.col);
    assert.ok(trace(c.board,s.mirrors).ok);
    assert.deepEqual(restore(JSON.stringify(s)),s);
    for(const k of ["clock","wash","tide","schedule","service","index","telescope","lockers","rack","notice"]){checked++;if(screened(k,seed))pinned++}
    for(const k of ["door","exit","bell","signal","report","mov-tray","basket"])assert.equal(screened(k,seed),false);
  }
  assert.ok(pinned/checked>.45&&pinned/checked<.65,"about half pinned: "+pinned/checked);
  // Saves from before the radio log still load.
  const older=newWatch(7);delete older.beats;
  assert.deepEqual(restore(JSON.stringify(older)).beats,[]);
  console.log("Quick-mode answers, check card placement and radio log saves passed.");
}
