import {newWatch,makeCase,ending} from "./case.js";
import {endings} from "./story.js";

const leads=[
  "Choose the bell without arranging a berth.",
  "Guide Moth home and leave the report blank.",
  "An accusation the print cannot support.",
  "Sign a finding on the pilot glass itself.",
  "Find what happened to the fitter’s index.",
  "Look for the director’s test circuit.",
  "Give the clerk a recording from the locker.",
  "Find a winter berth before calling the launch.",
  "Back a finding with a statement from the radio.",
  "Ask for the old leading lights. Try a third slide between two crossed filters.",
];

export function ledger(raw){
  let data;
  try{data=JSON.parse(raw)}catch{}
  const ids=(a,max)=>Array.isArray(a)?[...new Set(a.filter(i=>Number.isInteger(i)&&i>=0&&i<max))]:[];
  return {found:ids(data?.found,endings.length),recent:ids(data?.recent,3),
    lastSeed:Number.isInteger(data?.lastSeed)?data.lastSeed:null};
}

// Idempotent on reload and when replaying one watch with a different rescue.
export function remember(book,c,s){
  const result=ending(c,s);
  if(!s.ended||result===null)return;
  if(!book.found.includes(result))book.found.push(result);
  if(book.lastSeed!==s.seed){
    if(book.recent.length===3)book.recent=[];
    if(!book.recent.includes(c.cause))book.recent.push(c.cause);
    book.lastSeed=s.seed;
  }
}

// Vary the incident as well as the apparatus. Avoid repeating the last
// cause on a boundary between two groups of three completed watches.
export function fresh(book,seed=newWatch().seed){
  const avoid=book.recent.length<3?book.recent:book.recent.slice(-1);
  for(let i=0;i<128;i++){
    if(seed!==book.lastSeed&&!avoid.includes(makeCase(seed).cause))break;
    seed=(seed+0x9e3779b9)>>>0;
  }
  return newWatch(seed);
}

export function revisit(s,radio){
  // The movement controller keeps the position object by reference.
  if(!s.ended)return;
  s.ended=false;
  s.privateLine=null;
  s.signal=null;
  s.secured=false;
  s.mooring=-1;
  s.answer="";
  s.crouch=false;
  s.tray=false;
  s.drawer=-1;
  if(radio){
    Object.assign(s,{caller:null,request:null,statement:false,finding:null,attach:false,
      plot:-1,sector:0,sighted:s.edition===1,az:1,alt:1});
    Object.assign(s.position,{x:-2.11,z:-.082,yaw:-Math.PI/2,pitch:-.343});
  }else{
    Object.assign(s.position,{x:0,z:5.57,yaw:2.34,pitch:-.21});
  }
}

export function collection(book){
  if(!book.found.length)return "";
  return `<details class="outcomes"><summary>Watch log · ${book.found.length} of ${endings.length} endings</summary>
    <ol>${endings.map(([title],i)=>`<li>${book.found.includes(i)?`<strong>${title}</strong>`:`<details><summary>Undiscovered · Show a lead</summary><p>${leads[i]}</p></details>`}</li>`).join("")}</ol></details>`;
}
