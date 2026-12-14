import {paper,button,row,quote,primary} from "./instruments.js";
import {spectrum} from "./case.js";

export function photo(c){
  return paper("Slip behind the photograph",`<p>Kit’s locker · last three witness pours</p>
    <table><tr><th>Dial</th><th>Amber</th><th>Cyan</th><th>Violet</th></tr>
    ${c.swatches.map((a,i)=>`<tr><td>${i+1}</td><td>${a.join("</td><td>")}</td></tr>`).join("")}</table>
    <p class="hand">I saved the master tape. Run the tubes through all three filters on the island. Use the matching tube numbers. You should hear what he told me about you. — N</p>`);
}
export function readings(c,s){
  return `<div class="screen"><table aria-label="Witness tube transmission"><tr><th>No.</th><th>Amber</th><th>Cyan</th><th>Violet</th></tr>${c.reads.map((a,i)=>`<tr><th>${i+1}</th>${a.map((v,j)=>`<td>${s.scans.includes(j)?v+"%":"—"}</td>`).join("")}</tr>`).join("")}</table></div>
    <aside>H · 50% or higher &nbsp; / &nbsp; L · below 50%</aside>`;
}
export function photometer(c,s){
  return `<p>One retained sample from every pour. A tint alone cannot identify a pour. Measure how much light passes through each sample.</p>
    <div class="instrument"><div class="inst-label">Transmission · choose a filter</div>
    ${row(...spectrum.map((n,i)=>button("scan:"+i,n,"",`aria-pressed="${s.scans.at(-1)===i}"`)))}
    ${readings(c,s)}</div>`+(s.seen.includes("keepsake")?photo(c):"<aside>Two initials scratched into the base. K.R. The same letters are on a locker by Projection.</aside>");
}
export function safe(c,s){
  if(s.locker)return `<p>${s.reel?"A round mark in the dust where the recording used to be.":"The middle locker is open. Lift the silver reel off the shelf."}</p>`+button("photo","Examine the photograph");
  return `<p>Three numbered wheels, each with seven stops. A picture is pinned just above them.</p>`+
    button("photo","Turn over the photograph")+
    `<div class="instrument"><div class="inst-label">K. Ross · sample lock</div>
    ${row(...s.wheels.map((n,i)=>button("wheel:"+i,n,"wheel",`aria-label="Dial ${i+1}, tube ${n}"`)))}</div>`+
    primary("unlock","Pull locker handle")+
    (s.seen.includes("keepsake")?photo(c):"")+
    (s.scans.length?readings(c,s):"");
}

export function master(s){
  if(!s.played)return "<p>The leader on the reel from the locker is still intact. The date on the flange is 17 November 1976. Two years ago today.</p>"+primary("play","Thread the master reel");
  return `<div class="micro">Master · two years earlier</div>`+
    quote("Nell. “Kit says the automatic light needs a second pair of eyes. I won’t sail without them.”")+
    quote("Vale. “Your sister signed the redundancy order herself. Ask her.”")+
    `<p>A splice clicks. The next voice is yours.</p>`+
    quote("Kit. “I won’t sign. Is Nell still downstairs?”")+
    quote("Vale. “Gone. She asked me to tell you there was no room for you on the boat.”")+
    `<p>For two years, each of you waited for the other to apologise.</p>
    <aside>The tape explains the split. The film still decides what failed today. Attach both to a finding at the public wire if you want the whole exchange heard.</aside>`;
}
