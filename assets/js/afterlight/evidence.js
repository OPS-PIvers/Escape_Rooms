import {frameMarks,frameTime} from "./case.js";
import {paper,primary,row,button} from "./instruments.js";

const stamp=(c,i)=>"Frame "+"ABCD"[i]+" · "+frameTime(c,i);
function describe(c,i){
  const [fork,down,bridge]=frameMarks(c,i);
  return [fork?"Forked line":"Glass clear",down?"index down":"index up",bridge?"contacts joined":"contacts open"].join(", ")+".";
}

// One drawing is used by the loupe and the public-wire copy. Keep the
// observations in text as well so neither colour nor fine vision is required.
function negative(c,i){
  const [fork,down,bridge]=frameMarks(c,i);
  const light=c.order[i]>=c.strike;
  const marks=Array.from({length:36},(_,j)=>`<path d="M0 -69v${j%3?3:6}" transform="rotate(${j*10})"/>`).join("");
  const perfs=Array.from({length:15},(_,j)=>`<rect x="${12+j*20}" y="5" width="10" height="6" rx="1"/><rect x="${12+j*20}" y="193" width="10" height="6" rx="1"/>`).join("");
  return `<svg viewBox="0 0 314 204" role="img" aria-label="${stamp(c,i)}. ${describe(c,i)}" class="negative">
    <rect width="314" height="204" fill="#1c1c1a"/><g fill="#ddbb8f">${perfs}</g>
    <g stroke="#e7c89e" fill="none">
      <rect x="13" y="17" width="288" height="170" stroke-width="2" fill="${light?"#73523e":"#47392d"}"/>
      <path d="M18 44h273M18 155h273M54 38v130M255 38v130" opacity=".32"/>
      <g transform="translate(131 102)">
        <circle r="78" fill="#241e1b"/><circle r="74"/><circle r="63" fill="#614936"/>${marks}
        <circle r="54" stroke-width="2"/><circle r="48" opacity=".4"/>
        <path d="M-21 -27Q-44 -4 -28 20M-32 -30Q-50 -13 -39 17" opacity=".42" stroke-width="3"/>
        <path d="M-12 -30H12L0 -50Z" fill="#ffe3b4" transform="rotate(${down?180:0})"/>
        ${fork?'<path d="M-50 -19 -16 -9 -10 5 14 10 39 36M-10 5 11 -15 29 -10 42 -21" stroke="#ffe6bb" stroke-width="4"/>':""}
      </g>
      <rect x="220" y="42" width="54" height="120" fill="#2a241d"/>
      <circle cx="247" cy="68" r="11"/><circle cx="247" cy="136" r="11"/>
      ${bridge?'<path d="M247 68v68" stroke-width="10" stroke="#ffe6bb"/>':""}
      ${light?'<path d="M23 150 130 99" stroke-width="20" opacity=".24"/><path d="M23 150 130 99" stroke-width="5"/>':""}
    </g>
    <g fill="#ffe9bd" font-family="monospace" font-size="14"><text x="21" y="36">K/${"ABCD"[i]}</text><text x="238" y="181">${frameTime(c,i)}</text></g>
    </svg>`;
}

// The pictures come first. Words for a frame are one press away, and always
// there for a screen reader in the drawing's own label.
export function contact(c,s,interactive=false,told=false){
  const surge=i=>c.order[i]>=c.strike?" A streak of light across the glass.":"";
  if(!interactive){
    const i=s.proof;
    return paper("Control contact print",`
      ${i>=0?negative(c,i)+`<p><b>${stamp(c,i)} · Clipped</b><br>${describe(c,i)}${surge(i)}</p>`:""}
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
