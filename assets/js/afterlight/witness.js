import {paper,button,row,quote,primary} from "./instruments.js";
import {spectrum} from "./case.js";
import {said} from "./voice.js";

const head=(first,cells)=>`<tr><th>${first}</th>${cells.map(v=>`<th>${v}</th>`).join("")}</tr>`;
const slip=c=>`<table>${head("Dial",spectrum)}${c.swatches.map((a,i)=>`<tr><th>${i+1}</th><td>${a.join("</td><td>")}</td></tr>`).join("")}</table>`;
export function photo(c){
  return paper("Slip behind the photograph",`${slip(c)}
    <p class="hand">I saved the master tape and changed your lock. Run the tubes through all three filters on the island and match them to the dials. You should hear what he told me about you. — N</p>`);
}
// Tubes across, filters down, so all seven fit one glance.
export function readings(c,s){
  return `<div class="screen tight"><table aria-label="Witness tube transmission">${head("Tube",c.reads.map((_,i)=>i+1))}
    ${spectrum.map((n,j)=>`<tr><th>${n}</th>${c.reads.map(a=>`<td>${s.scans.includes(j)?a[j]:"—"}</td>`).join("")}</tr>`).join("")}</table></div>`;
}
const key="<aside>Per cent let through. H is 50 or more, L is less.</aside>";
export function photometer(c,s){
  return `<p>One sample from every pour. Tint alone can’t tell them apart, so measure how much light each one lets through.</p>
    <div class="instrument">${row(...spectrum.map((n,i)=>button("scan:"+i,n,"",`aria-pressed="${s.scans.at(-1)===i}"`)))}
    ${readings(c,s)}${key}</div>`+(s.seen.includes("keepsake")?paper("Slip from the locker",slip(c)):"<aside>Two initials are scratched into the base. K.R. The same letters are on a locker by Projection.</aside>");
}
export function safe(c,s){
  if(s.locker)return `<p>${s.reel?"A round mark in the dust where the recording used to be.":"The middle locker is open. Lift the silver reel off the shelf."}</p>`;
  const known=s.seen.includes("keepsake");
  return (known?"":"<p>Three numbered wheels, each with seven stops. A picture is pinned just above them.</p>")+
    `<div class="instrument"><div class="inst-label">K. Ross · sample lock</div>
    ${row(...s.wheels.map((n,i)=>button("wheel:"+i,n,"wheel",`aria-label="Dial ${i+1}, tube ${n}"`)),button("unlock","Pull handle","primary"))}</div>`+
    (known?paper("Slip from the locker",slip(c)):button("photo","Turn over the photograph"))+
    (s.scans.length?readings(c,s)+key:"");
}

export function master(s){
  if(!s.played)return "<p>The leader on the reel from the locker is still intact. The date on the flange is 17 November 1976. Two years ago today.</p>"+primary("play","Thread the master reel");
  return `<div class="micro">Master · two years earlier</div>`+
    quote("Nell. "+said("master-1"))+
    quote("Vale. "+said("master-2"))+
    `<p>A splice clicks. The next voice is yours.</p>`+
    quote("Kit. "+said("master-3"))+
    quote("Vale. "+said("master-4"))+
    row(button("hear:master","Play it again"))+
    `<p>For two years, each of you waited for the other to apologise.</p>
    <aside>The tape explains the split. The film still decides what failed today. Attach both to a finding at the public wire if you want the whole exchange heard.</aside>`;
}
