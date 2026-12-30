// Teacher lessons for Afterlight. A lesson file (from builder.html) pins a
// station check card to six instruments and to about half of the ordinary
// things in the laboratory. The questions, their order and the penalties come
// from the shared archiveQuiz.js, so the format matches Night Shift and The
// Last Lesson. Everything here is plain data or HTML strings.
import {boardAnswer} from "./case.js";

// The six instruments that carry a card, in the order a player reaches them,
// and the final transmission, where every missed card must be put right.
export const LOCKS=["bath","scope","glass","radio","chart","optics"];
export const FINAL="signal";
export const lockNames={
  bath:"Immersion bath",scope:"Bench microscope",glass:"Reference drawers",radio:"Coastal receiver",
  chart:"Pilot chart",optics:"Optical interlock",signal:"Final transmission",
};
// In Quick mode a card is only offered once the instrument could be used,
// so the right answer never skips a step the player hasn't reached.
export function ready(lock,s){
  return {bath:true,scope:s.matched,glass:s.read,radio:true,chart:s.caller!==null,optics:s.glass,signal:true}[lock];
}
// Quick mode: the right answer does the instrument's work.
export function solve(lock,s,c){
  if(lock==="bath"){s.mix=[...c.mix];s.drops=[];s.matched=true}
  else if(lock==="scope"){s.focus=c.focus;s.read=true}
  else if(lock==="glass"){s.drawer=c.batch;s.lens=c.batch;s.glass=true}
  else if(lock==="radio"){s.dial=c.freq;if(!s.tried.includes("moth"))s.tried.push("moth")}
  else if(lock==="chart"){s.plot=c.row*3+c.col}
  else if(lock==="optics"){s.lens=c.batch;s.fitted=true;s.mirrors=[...boardAnswer(c.board)];s.aligned=true}
}
// Ordinary things that can carry a card. Doors, the film drawer, the wire,
// the bell and the projector stay clear so a card never blocks the way out.
const ordinary=new Set(["clock","wash","notice","glassware","rack","slides","tasklight","pencil","rolls","headset",
  "lifering","desk","west","east","tidebase","wirebase","tide","schedule","service","tape","lockers","index",
  "telescope","viewer","keepsake"]);
export function screened(key,seed){
  if(!ordinary.has(key))return false;
  let h=(seed^0x2545f491)>>>0;
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
  h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);
  return ((h^(h>>>12))>>>0)%100<55;
}
const esc=t=>String(t).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
export {esc};
export const minutesText=seconds=>{const n=Math.round(seconds/60);return n+(n===1?" minute":" minutes")};

// v: the card from archiveQuiz.view(). hidden: answers not shown yet.
export function cardHTML(v,{hidden,lock,canStrike}){
  return `<div class="paper check"><div class="stamp">Station check card${v.topic?" · "+esc(v.topic):""}</div>
    <p class="check-q">${esc(v.question)}</p>
    ${hidden?`<p class="check-wait">Read the question. The answers appear in a moment.</p>`:
      `<ol class="check-a">${v.answers.map(a=>`<li${a.struck?' class="struck"':""}><b>${a.figure}</b><span>${esc(a.text)}</span></li>`).join("")}</ol>`}
    </div>
    <div class="inst-label" id="dial-${lock}">Set the check dial to the number beside the right answer</div>
    <div class="dial" role="group" aria-labelledby="dial-${lock}">${[1,2,3,4,5,6,7,8,9].map(f=>`<button data-act="figure:${f}"${hidden?" disabled":""}>${f}</button>`).join("")}</div>
    ${canStrike?`<button data-act="strike">Cross out a wrong answer</button>`:""}`;
}
export function reportHTML(r){
  return `<section class="lesson-report"><div class="line micro">Lesson report</div>
    <p><b>${r.asked} of ${r.assigned} assigned questions tried</b> · ${r.asked?`${r.firstTry} of those ${r.asked} right first time · `:""}${r.flags} ${r.flags===1?"rushed or repeated guess":"rushed or repeated guesses"} · ${r.struck} ${r.struck===1?"answer":"answers"} crossed out</p>
    ${r.missed.length?`<ol>${r.missed.map(m=>`<li>${esc(m.question)}<span>Answer: ${esc(m.answer)} · ${m.tries} ${m.tries===1?"try":"tries"}${m.right?"":" · not yet answered"}</span>${m.why?`<p class="why-line">${esc(m.why)}</p>`:""}</li>`).join("")}</ol>`:r.asked?"<p>No mistakes on the questions tried.</p>":""}
  </section>`;
}
