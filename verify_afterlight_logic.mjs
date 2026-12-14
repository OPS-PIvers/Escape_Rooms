import assert from "node:assert/strict";
import {makeCase,newWatch,trace,restore,ending,reply,offsets} from "./assets/js/afterlight/case.js";

const boards=new Map(),results=new Set();
for(let seed=0;seed<4096;seed++){
  const c=makeCase(seed),s=newWatch(seed);
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.deepEqual(makeCase(seed),c);
  assert.equal(new Set(c.chart).size,9);
  assert.equal(c.chart[c.row*3+c.col],c.sector);
  assert.ok(c.freq>=70 && c.freq<=130);
  assert.equal(c.schedule[c.tide][c.level-1]+c.trim,c.freq);
  assert.notEqual(reply(c),c.pulse);
  assert.deepEqual(offsets(c.mix),c.target);
  assert.equal(ending(c,s),null);
  for(const signal of ["beam","bell"])for(const finding of [null,0,1,2]){
    results.add(ending(c,{...s,signal,finding}));
  }
  boards.set(JSON.stringify(c.board),c.board);
}
assert.deepEqual([...results].sort(),[0,1,2,3,4,5]);
assert.equal(boards.size,16);
for(const board of boards.values()){
  const solutions=[];
  for(let n=0;n<243;n++){
    const d=[...n.toString(3).padStart(5,"0")].map(Number);
    if(trace(board,d).ok)solutions.push(d);
  }
  const a=board.entry===0?2:1,b=board.exit===0?1:2;
  assert.deepEqual(solutions,[[a,a,0,b,b]]);
}
for(const raw of [null,"{","[]",'{"seed":2}'])assert.equal(restore(raw),null);
console.log("4,096 watches • 16 uniquely solvable boards • 6 outcomes");
