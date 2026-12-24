import {frameMarks,frameTime} from "./case.js";
import {paper,primary,row,button} from "./instruments.js";

const stamp=(c,i)=>"Frame "+"ABCD"[i]+" · "+frameTime(c,i);
function describe(c,i){
  const [fork,down,bridge]=frameMarks(c,i);
  return [fork?"Forked line":"Glass clear",down?"index down":"index up",bridge?"contacts joined":"contacts open"].join(", ")+".";
}

// The loupe over one frame, filled by the camera's own picture once the room
// has film to show. The marks are in the label as well, so neither colour nor
// fine vision is required.
export const loupe={enlarge:null};
function negative(c,i,printed=false){
  const holes=Array.from({length:8},(_,j)=>`<rect x="${10+j*40}" y="4.500" width="14" height="9" rx="2"/><rect x="${10+j*40}" y="190.500" width="14" height="9" rx="2"/>`).join("");
  return `<svg viewBox="0 0 314 204" role="img" aria-label="${stamp(c,i)}. ${describe(c,i)}" class="negative${printed?" printed":""}">
    <rect width="314" height="204" fill="#e3924a"/><g fill="#fff3da">${holes}</g>
    <rect x="13" y="17" width="288" height="170" rx="2" fill="#b0663a"/>
    ${loupe.enlarge?`<image x="13" y="17" width="288" height="170" preserveAspectRatio="none" href="${loupe.enlarge(i)}"/>`:""}
    <g fill="#2a1409" font-family="monospace" font-weight="bold" font-size="15"><text x="20" y="34">K/${"ABCD"[i]}</text><text x="295" y="180" text-anchor="end">${frameTime(c,i)}</text></g>
    </svg>`;
}

// The pictures come first. Words for a frame are one press away, and always
// there for a screen reader in the drawing's own label.
export function contact(c,s,interactive=false,told=false){
  const surge=i=>c.order[i]>=c.strike?" A streak of light across the glass.":"";
  if(!interactive){
    const i=s.proof;
    return paper("Control contact print",`
      ${i>=0?negative(c,i,true)+`<p><b>${stamp(c,i)} · Clipped</b><br>${describe(c,i)}${surge(i)}</p>`:""}
      <p>${c.order.map((_,j)=>j===i?"":stamp(c,j)).filter(Boolean).join("<br>")}</p>`)+
      (i<0?"<aside>Clip the first frame that changed at the negative reader.</aside>":"");
  }
  const i=s.frame;
  const selection=row(...c.order.map((_,j)=>button("frame:"+j,"ABCD"[j]+(s.proof===j?" ✓":""),"",`aria-pressed="${i===j}" aria-label="Frame ${"ABCD"[j]}${s.proof===j?", clipped":""}"`)),
    told?"":button("describe","Describe"));
  return `<div class="instrument">${selection}${negative(c,i)}${told?`<p>${describe(c,i)}${surge(i)}</p>`:""}</div>
    <p>The cassette turned between shots, so go by the stamps. A surge can crack glass, throw a mount or weld contacts. The time lightning hit the tower is in the log by the lab clock.</p>
    ${s.proof===i?`<aside>Clipped. The service sheet beside Photometry names each mark.</aside>`:primary("clip",s.proof<0?"Clip the first frame that changed":"Clip this one instead")}`;
}
// Just the clipped frame, beside the choice of fault at the public wire.
export const clipping=(c,s)=>`<div class="instrument">${negative(c,s.proof)}<p>${stamp(c,s.proof)}</p></div>`;
