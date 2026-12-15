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
  const transit={...s,request:"transit",caller:seed%2,signal:"transit",sector:c.sector,
    analyser:c.transit.dark,tilt:c.transit.orders[c.sector].tilt,crossed:true,
    pairReady:true,specimen:c.transit.orders[c.sector].specimen};
  assert.equal(ending(c,transit),9);
  assert.deepEqual(restore(JSON.stringify(transit)),transit);
  results.add(ending(c,transit));
  boards.set(JSON.stringify(c.board),c.board);
}
assert.deepEqual([...results].sort(),[0,1,2,3,4,5,6,7,8,9]);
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
console.log(`4,096 watches • ${boards.size} uniquely solvable boards • ${results.size} outcomes`);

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

import {ledger,remember,fresh,revisit,collection} from "./assets/js/afterlight/replay.js";
const book=ledger("invalid");
assert.deepEqual(ledger('{"found":[-1,55,4,4,"0"]}').found,[4]);
let last=-1;
for(let round=0;round<120;round++){
  const s=fresh(book,round*31), c=makeCase(s.seed);
  assert.notEqual(c.cause,last);
  last=c.cause;
  Object.assign(s,{signal:"beam",caller:0,request:"witness",statement:true,
    sighted:true,aligned:true,ended:true,notes:"Check the trace",finding:c.cause});
  remember(book,c,s);remember(book,c,s);
  assert.equal(book.recent.length,round%3+1);
  assert.equal(new Set(book.recent).size,book.recent.length);
  assert.equal(book.found.filter(x=>x===8).length,1);
  const position=s.position;
  revisit(s,false);
  assert.equal(s.signal,null);assert.ok(!s.ended);
  assert.equal(s.request,"witness");assert.equal(s.finding,c.cause);
  assert.deepEqual(s,restore(JSON.stringify(s)));
  s.signal="bell";s.ended=true;
  remember(book,c,s);
  revisit(s,true);
  assert.equal(s.caller,null);assert.equal(s.request,null);assert.equal(s.finding,null);
  assert.equal(s.position,position);assert.ok(s.aligned);assert.equal(s.notes,"Check the trace");
  assert.deepEqual(s,restore(JSON.stringify(s)));
  assert.deepEqual(ledger(JSON.stringify(book)),book);
}
assert.deepEqual(book.found,[8,0]);
assert.ok(collection(book).includes("The long tow"));
console.log("120 fresh cases, two replay points, log recovery and a three-incident rotation passed.");

import {initialPlate,registered,marks as glassMarks,movePlate,throughGlass,ink,canSpeak} from "./assets/js/afterlight/plate.js";
const seenPlates=new Set(),words=new Set(),orientations=new Set();
for(let seed=0;seed<96;seed++){
  const key=makeCase(seed).privatePlate;
  const s={...newWatch(seed),caller:0,signal:"beam",card:true,mounted:true};
  seenPlates.add(glassMarks(key));words.add(key.word);
  let hits=0;
  assert.ok(!registered(key,s));
  for(let i=0;i<8;i++){
    const image=throughGlass(key,s);
    let mismatches=0;
    for(let y=0;y<26;y++)for(let x=0;x<26;x++){
      const p=2*x+104*y;
      const coverage=image[p]+image[p+1]+image[p+52]+image[p+53];
      if(coverage!==(ink(key.word,x,y)?4:2))mismatches++;
    }
    assert.equal(registered(key,s),mismatches===0);
    assert.equal(registered(key,s),glassMarks(s)===glassMarks(key));
    assert.equal(canSpeak(key,s,"steps"),mismatches===0);
    orientations.add(glassMarks(s));
    if(!mismatches)hits++;
    movePlate(s,"turn");
    if(i===3)movePlate(s,"flip");
  }
  assert.equal(hits,1);
  Object.assign(s,{turn:key.turn,reverse:key.reverse});
  assert.ok(canSpeak(key,s,"steps"));assert.ok(!canSpeak(key,s,"sheet"));
  assert.ok(!canSpeak(key,s,"tape"));assert.ok(!canSpeak(key,s,"bogus"));
  s.finding=1;s.played=true;
  for(const channel of ["steps","tape","sheet"]){
    s.privateLine=null;
    assert.ok(canSpeak(key,s,channel));
    s.privateLine=channel;
    assert.ok(!canSpeak(key,s,"steps"));
    assert.deepEqual(restore(JSON.stringify(s)),s);
    assert.equal(restore(JSON.stringify({...s,reverse:!s.reverse})),null);
    for(const radio of [true,false]){
      const retry=structuredClone({...s,ended:true});
      revisit(retry,radio);
      assert.equal(retry.privateLine,null);
      assert.ok(registered(key,retry));
      assert.ok(!canSpeak(key,retry,channel));
      retry.signal="bell";retry.caller=1;
      assert.equal(canSpeak(key,retry,channel),!radio||channel!=="sheet");
    }
  }
}
assert.equal(orientations.size,8);assert.equal(words.size,6);assert.equal(seenPlates.size,7);
const noCard=newWatch(2);
for(const key of Object.keys(initialPlate))delete noCard[key];
assert.deepEqual(restore(JSON.stringify(noCard)),newWatch(2));
console.log("96 private plates × eight orientations • six words • one legible registration each.");

import {stationCount,bearingTo,floorPlan} from "./assets/js/afterlight/plan.js";
for(const z of [-2.23,2.45,3.49,3.55,6.5,7.5,7.61,9.47]){
  const s=newWatch(10);
  Object.assign(s.position,{x:-.113,z,yaw:-14*Math.PI});
  const before=structuredClone(s);
  for(let i=0;i<stationCount;i++){
    const route=bearingTo(s,i);
    assert.ok(Number.isFinite(route.yaw)&&Number.isFinite(route.pitch));
    assert.ok(!/NaN|undefined/.test(floorPlan(s,i)));
    if(z<3.51&&i>=8)assert.ok(route.blocked);
  }
  assert.deepEqual(s,before);
}
console.log("Floor plan bearings across all three rooms and both doorways passed.");
