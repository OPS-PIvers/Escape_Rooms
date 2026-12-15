import assert from "node:assert/strict";
import {key,newWatch,restore} from "./assets/js/afterlight/case.js";
import {persistence} from "./assets/js/afterlight/storage.js";

const read=v=>restore(JSON.stringify(v));
const original=newWatch(81);
const from=patch=>({...original,...patch});
for(const invalid of [
  {seen:[false]},{hints:[]},{hints:{bath:4}},{hints:{index:"1"}},
  {drawer:6},{shift:-1},{filter:0.2},{dial:69},{focus:11},{alt:3},
  {mix:[2,1,0],drops:[0,0,1,1]},{drops:{}},{drops:["0"]},{drops:[3]},
  {elapsed:-1},{mistakes:1.5},{signal:"beam"},{ended:true},
  {position:{x:0,z:0,pitch:null,yaw:0}},{answer:"1010100"},{sector:9},
])assert.equal(read(from(invalid)),null,JSON.stringify(invalid));
for(const patch of [
  {mix:[3,0,0]},{mix:[3,0,0],drops:[0]},{mix:[1,1,1],drops:[1,2,0]},
  {hints:{bath:3},seen:["brief","index"]},{signal:"bell",caller:0,ended:true},
])assert.deepEqual(read(from(patch)),from(patch));

function fakeStorage(){
  const values=new Map();
  return {
    getItem(k){return values.get(k)??null},
    setItem(k,v){if(this.full)throw Error("Quota exceeded");values.set(k,v)},
    removeItem(k){values.delete(k)}
  };
}
const win={
  localStorage:fakeStorage(),sessionStorage:fakeStorage(),
  history:{state:{other:"existing"},replaceState(s){this.state=s}},
};
const reload=()=>restore(persistence(win).read(key));
const {write}=persistence(win);
assert.equal(reload(),null);
assert.equal(write(key,original),"local");
assert.deepEqual(reload(),original);
win.localStorage.full=true;
const next=from({notes:"1. Check the shutter.",reduced:true});
assert.equal(write(key,next),"tab");
assert.deepEqual(reload(),next);
assert.deepEqual(restore(win.localStorage.getItem(key)),original);
win.sessionStorage.full=true;
assert.equal(write(key,from({notes:"Private notes."})),"memory");
assert.deepEqual(win.history.state,{other:"existing"});
const blank=newWatch(142);
assert.equal(write(key,blank,{restart:true}),"memory");
assert.deepEqual(reload(),blank);
win.localStorage.full=false;
blank.detail="full";
assert.equal(write(key,blank),"local");
assert.deepEqual(win.history.state,{other:"existing"});
assert.deepEqual(reload(),blank);
const blocked=persistence(new Proxy({},{get(){throw Error("Access denied")}}));
assert.equal(blocked.read(key),null);
assert.equal(blocked.write(key,blank,{restart:true}),"memory");
console.log("Damaged watch rejection, partial drop history, quota recovery and private restart passed.");
