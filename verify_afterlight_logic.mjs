import assert from "node:assert/strict";
import {makeCase,boardAnswer,newWatch,trace,restore,ending,reply,offsets,tideHeight,watchTime,frameMarks,validEvidence,safeBerth,mooringPlan,exhibits,supports,cranks,keyLog,proven,crossed,clashes,onAir,weak,spend,drift,flashing,beat} from "./assets/js/afterlight/case.js";
import {chartGrid,chartSquare,onChart} from "./assets/js/afterlight/prints.js";

assert.equal(watchTime(newWatch(1)),"16:20");
assert.equal(watchTime({elapsed:600}),"16:30");
assert.equal(watchTime({elapsed:27600}),"00:00");

// A tap on the wall chart pins the square that is printed there.
for(let k=0;k<9;k++)for(const [a,b] of [[.02,.02],[.5,.5],[.84,.25],[.98,.98]])
  assert.equal(chartSquare(onChart(chartGrid.x+chartGrid.w*(k%3+a),chartGrid.y+chartGrid.t*(Math.floor(k/3)+b))),k);
for(const [u,v] of [[80,300],[500,60],[900,300],[500,690]])assert.equal(chartSquare(onChart(u,v)),-1);

const boards=new Map(),results=new Set();
for(let seed=0;seed<4096;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.deepEqual(makeCase(seed),c);
  assert.equal(new Set(c.chart).size,9);
  assert.deepEqual([...c.order].sort(),[0,1,2,3]);
  // The first change always comes before the lightning, never on the first
  // frame, and the lightning falls strictly between two stamps.
  assert.ok(c.fault>=1&&c.fault<c.strike&&c.strike<=3);
  assert.ok(c.struck>c.first+4*(c.strike-1)&&c.struck<c.first+4*c.strike);
  assert.ok(c.struck<980,"the lightning is over before the watch starts");
  assert.notEqual(c.cause,c.later);
  c.order.forEach((time,i)=>{
    const defects=frameMarks(c,i);
    assert.equal(defects.filter(Boolean).length,(time>=c.fault)+(time>=c.strike));
    assert.equal(validEvidence(c,i),time===c.fault);
    if(time===c.fault)assert.equal(defects.indexOf(true),c.cause);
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
  // The right finding needs one thing from the station, or a witness, behind it.
  const proof=c.order.indexOf(c.fault);
  const found={...s,signal:"beam",finding:c.cause,seen:[...exhibits],developed:true,proof};
  assert.equal(ending(c,found),9);
  // The cam's third turn shows on the crank and on the day sheet.
  assert.deepEqual(supports(c),[[0],[1,2],[2]][c.cause]);
  for(const exhibit of [0,1,2]){
    const filed={...found,exhibit},right=supports(c).includes(exhibit);
    assert.equal(ending(c,filed),right?3+c.cause:9);
    assert.equal(ending(c,{...filed,played:true,attach:true}),right?6:9);
    assert.deepEqual(restore(JSON.stringify(filed)),filed);
    // A frame taken after the lightning proves nothing, whatever goes with it.
    for(let slot=0;slot<4;slot++)if(slot!==proof)assert.equal(ending(c,{...filed,proof:slot}),9);
    results.add(ending(c,filed));
  }
  results.add(ending(c,{...found,exhibit:c.cause,played:true,attach:true}));
  assert.equal(restore(JSON.stringify({...found,seen:[],exhibit:0})),null,"an exhibit must have been examined");
  assert.equal(restore(JSON.stringify({...s,exhibit:1,seen:[...exhibits]})),null,"an exhibit needs a finding");
  assert.equal(restore(JSON.stringify({...s,analyser:crossed+1})),null);
  // Each clue is out of order only in the watch it explains. No key trip
  // overlaps another line for the same key, and they run in time order.
  const {turns,sealed}=cranks(c),log=keyLog(c),trips=log.filter(r=>r[1]==="Timed cam crank").length;
  const out=log.find(r=>r[1]==="Trial key")[3]==="";
  assert.deepEqual([turns!==2,!sealed,trips>1,out],[c.cause===1,c.cause===1,c.cause===1,c.cause===2]);
  assert.ok(log.every((r,i)=>(!r[3]||r[0]<r[3])&&(!i||log[i-1][0]<r[0])));
  assert.deepEqual(restore(JSON.stringify({...s,wired:"16:21"})).wired,"16:21");
  assert.equal(restore(JSON.stringify({...s,wired:"<b>"})),null);
  // Saves from before the exhibits keep their endings.
  assert.equal(ending(makeCase(seed,3),{...s,edition:3,signal:"beam",finding:c.cause}),3+c.cause);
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
    const signed={...s,caller,request:"witness",statement:true,finding:c.cause,signal:"beam",developed:true,proof};
    assert.equal(ending(c,signed),8);
    assert.equal(ending(c,{...signed,played:true,attach:true}),6);
    assert.equal(ending(c,{...signed,finding:(c.cause+1)%3}),2);
    results.add(ending(c,signed));
  }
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
console.log(`4,096 watches • ${boards.size} uniquely solvable boards • 10 outcomes`);

import {partial,task,hints} from "./assets/js/afterlight/case.js";
for(let seed=0;seed<2048;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  for(const caller of [0,1]){
    s.caller=caller;
    const radio=partial(c,s),mast=partial(c,s,c.lamps.find(l=>l.id==="moth"));
    assert.equal([...radio].filter(x=>x==="_").length,3);
    assert.equal([...mast].filter(x=>x==="_").length,1);
    assert.equal([...radio].map((n,i)=>n==="_"?mast[i]:n).join(""),c.pulse);
    // Every other lamp disagrees with the radio somewhere you can see it.
    for(const lamp of c.lamps)assert.equal(clashes(radio,partial(c,s,lamp)).some(Boolean),lamp.id!=="moth",lamp.id);
    const r=c.col+c.row+1,f=c.col-c.row+3;
    assert.equal((r+f-4)/2,c.col);
    assert.equal((r-f+2)/2,c.row);
  }
  assert.equal(hints(c,s).exhibit.length,3);
  s.caller=null;
  for(const [step,patch] of [["radio",{}],["telescope",{caller:0}],["bath",{sighted:true}],["scope",{matched:true}],["index",{read:true}],["optics",{glass:true}],["signal",{aligned:true}],["outside",{signal:"beam"}]]){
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

// The band and the water. Nothing but Moth answers on her channel, the weak
// carriers sit where a misread tide sends you, and every lamp can be put
// under the cross on its own, however far she has dragged.
{
  const {lampAt,aimAt,reach,place,afloat,onCross}=await import("./assets/js/afterlight/horizon.js");
  for(let seed=0;seed<4096;seed++){
    const c=makeCase(seed),dials=c.signals.map(v=>v.dial);
    assert.equal(dials.length,7);assert.equal(new Set(dials).size,7);
    dials.sort((a,b)=>a-b).forEach((d,i)=>assert.ok(d>=70&&d<=130&&(!i||d-dials[i-1]>2),"stations overlap in "+seed));
    assert.equal(onAir(c,c.freq).id,"moth");
    assert.equal(c.signals.filter(v=>weak.includes(v.id)).length,4);
    const plan=c.schedule.flat().map(d=>d+c.trim);
    for(const v of c.signals)assert.ok(plan.includes(v.dial));
    assert.equal(c.lamps.length,5);assert.equal(new Set(c.lamps.map(l=>l.square)).size,5);
    assert.equal(c.lamps.find(l=>l.id==="moth").square,c.row*3+c.col);
    for(const d of [0,.5,1])c.lamps.forEach((lamp,i)=>{
      const [az,el]=aimAt(c,i,d);
      assert.ok(az>reach.az[0]&&az<reach.az[1]&&el>reach.el[0]&&el<reach.el[1],"out of reach "+lamp.id);
      assert.equal(lampAt(c,[az,el],d),i);
      const [x,z]=afloat(c,i,d),[cx,cz]=place(lamp.square);
      assert.ok(Math.abs(x-cx)<=4.5&&Math.abs(z-cz)<=4.5,"drifted out of her square");
    });
    assert.equal(onCross(c,aimAt(c,0),0,[]),"A lamp");
  }
  const s=newWatch(1);
  spend(s);assert.equal(s.elapsed,60);
  s.limit=100;spend(s);assert.equal(s.elapsed,70);spend(s);assert.equal(s.elapsed,70);
  assert.ok(drift(newWatch(1))===0&&drift({...newWatch(1),caller:0,sighted:true,matched:true,read:true,glass:true,aligned:true,developed:true,proof:1,elapsed:99999})===1);
  assert.ok(flashing("10",.3)&&!flashing("10",.45)&&flashing("10",beat+.1)&&!flashing("10",beat+.2));
  console.log("Seven stations, five lamps, drift and the cost of a wrong call passed.");
}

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

// Every line spoken in any watch has a transcript and a recorded clip.
{
  const {existsSync,readdirSync}=await import("node:fs");
  const {lines,clips,clipPath,callClips,statementClips,sentClip,wideClip,letterClips}=await import("./assets/js/afterlight/voice.js");
  const {beats}=await import("./assets/js/afterlight/story.js");
  const used=new Set(readdirSync("assets/afterlight/voice").map(f=>f.replace(".mp3","")));
  assert.deepEqual([...used].filter(id=>!clips.includes(id)),[],"recordings nobody plays");
  for(const id of clips){assert.ok(existsSync(clipPath(id)),"missing clip "+id);assert.ok(lines[id].text.length>4)}
  for(let seed=0;seed<256;seed++){
    const c=makeCase(seed);
    for(const caller of [0,1]){
      for(const id of [...callClips(c,caller),...statementClips(c,{caller}),...beats.filter(b=>b.clip).map(b=>b.clip({caller},c)),"reply-"+caller,...weak.slice(1)])assert.ok(lines[id],id);
      for(let sector=0;sector<9;sector++)if(sector!==c.sector)assert.ok(lines[wideClip(c,{caller,sector})]);
      for(let n=0;n<10;n++)for(const seen of [[],["keepsake"]])for(const id of letterClips(n,{caller,seen}))assert.ok(lines[id],"letter "+id);
      for(const s of [{signal:"beam"},{signal:"bell"},{signal:"bell",secured:true},{signal:"bell",timeout:true},{signal:"bell",timeout:true,secured:true}])assert.ok(lines[sentClip(s)]);
    }
  }
  console.log(clips.length+" voice lines have transcripts and clips.");
}
