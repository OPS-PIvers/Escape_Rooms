import {bearing} from "./voice.js";
import {tideHeight,partial,codes,letters,signed,trace,offsets,spectrum,sectorName,landmarks,marks, bands, rhythm} from "./case.js";

export const button=(action,label,kind="",attr="")=>`<button data-act="${action}" class="${kind}" ${attr}>${label}</button>`;
export const primary=(action,label)=>button(action,label,"primary");
export const row=(...items)=>`<div class="controls">${items.join("")}</div>`;
export const paper=(caption,body)=>`<div class="paper"><div class="stamp">${caption}</div>${body}</div>`;
export const quote=t=>`<blockquote>${t}</blockquote>`;
const bench=body=>`<div class="instrument">${body}</div>`;
const screen=t=>`<div class="screen">${t}</div>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const svg=(w,h,desc,body)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${desc}" font-family="monospace" text-anchor="middle" fill="currentColor">${body}</svg>`;
function range(action,value,min,max,name){
  return `<div class="row"><label class="inst-label" for="${action}">${name}</label><strong>${value}</strong></div>
    <input type="range" id="${action}" aria-label="${name}" min="${min}" max="${max}" value="${value}">
    ${row(button(action+"-","− 1","",`aria-label="Decrease ${name}"`),button(action+"+","＋ 1","",`aria-label="Increase ${name}"`))}`;
}

// The chip as it looks in the fluid. Each colour of light that is bent by the
// wrong amount leaves a rim of that colour; matched light leaves nothing.
function shard(miss){
  const edge="M66 74 92 28 142 22 171 46 219 33 252 61 238 96 187 103 158 89 118 108Z",inner="M92 28 118 108M142 22 158 89M171 46 187 103M66 74 158 89 252 61";
  const rims=miss.map((d,i)=>{
    const a=Math.min(1,Math.abs(d)/3.2),o=d*1.15+(i-1)*Math.sign(d)*.6;
    return a?`<g stroke="${["#ff6a4d","#6dff8d","#6aa8ff"][i]}" fill="none" style="mix-blend-mode:screen" opacity="${(.3+.7*a).toFixed(2)}" transform="translate(${o.toFixed(1)} ${(o*.6).toFixed(1)})"><path d="${edge}" stroke-width="${(2.2+2.6*a).toFixed(1)}"/><path d="${inner}" stroke-width="1.4" opacity=".6"/></g>`:"";
  }).join("");
  const off=miss.filter(Boolean).length;
  return svg(320,130,off?"The shard still shows. Wrong in "+["red","green","blue"].filter((_,i)=>miss[i]).join(", ")+".":"The shard has vanished.",
    `<rect x="1" y="1" width="318" height="128" rx="6" fill="#0c2626" stroke="#4d6a66"/>
    ${Array.from({length:13},(_,i)=>`<path d="M${10+i*25} 6v118" stroke="#cfe9dc" stroke-width="1" opacity=".16"/>`).join("")}
    <path d="${edge}" fill="#dff" opacity="${(.05*off).toFixed(2)}"/>${rims}`);
}

export function bath(c,s){
  if(s.matched)return paper("Immersion record • K. Ross",`The edges have disappeared. Red, green and blue light all pass straight through as if the glass weren’t there. The bubbles the works sealed in the rim will be the only thing left to see.<p>A × ${s.mix[0]} &nbsp; B × ${s.mix[1]} &nbsp; C × ${s.mix[2]}</p>`)+
    "<p>The prepared slide is on the microscope beside this bath.</p>";
  const values=offsets(s.mix);
  return `<p>Glass shows because it bends light. In a fluid that bends light by exactly as much, it vanishes. The flask already holds a measured base oil. Each drop raises how strongly it bends two of the colours by one step.</p>`+
    bench(shard(values.map((v,i)=>v-c.target[i]))+`<div class="doses">${["#ef9d29","#de4661","#43ccce"].map((color,i)=>`<div class="dose">
      <div class="vial"><i style="height:${(4-s.mix[i])*23}%;--dye:${color}"></i></div>
      ${button("add:"+i,`+ ${letters[i]} · ${s.mix[i]}`,"",`aria-label="Add ${letters[i]}"`)}
    </div>`).join("")}</div>`+screen(`<table><tr><th>Light</th><th>Fluid</th><th>Glass</th></tr>${["Red · A + B","Green · B + C","Blue · A + C"].map((v,i)=>`<tr${values[i]===c.target[i]?' class="met"':""}><td>${v}</td><td>${values[i]}</td><td>${c.target[i]}</td></tr>`).join("")}</table>`)+row(button("undoDrop","Undo drop"),button("drain","Drain")))+primary("match","Test immersion");
}

// One step either side of true is still readable.
export const defocus=(c,s)=>{const d=Math.abs(c.focus-s.focus);return d?Math.min(9,.5+(d-1)*2.6):0};

export function scope(c,s){
  const pattern=codes[c.batch];
  const blur=!s.matched?11:defocus(c,s);
  const diagram=svg(320,280,blur?"Blurred glass. Adjust focus.":`Clusters ${c.inverted?[...pattern].reverse().join(", "):[...pattern].join(", ")} left to right. Notch on the ${c.inverted?"right":"left"}.`,`
    <defs>
      <radialGradient id="light"><stop stop-color="#f9ffe0"/><stop offset=".76" stop-color="#b5d9d3"/><stop offset=".96" stop-color="#387383"/><stop offset="1" stop-color="#0b1b21"/></radialGradient>
      <clipPath id="field"><circle cx="160" cy="140" r="126"/></clipPath>
      <filter id="defocus"><feGaussianBlur stdDeviation="${blur}"/></filter>
    </defs>
    <circle cx="160" cy="140" r="134" fill="url(#light)" stroke="#0a1417" stroke-width="9"/>
    <g clip-path="url(#field)">
    ${repeat(63,i=>`<circle cx="${i*107%320}" cy="${i*i*29%277}" r="${i%5+.35}" stroke="#1849532e" fill="none"/>`)}
    <g transform="rotate(${c.inverted?171:-9} 160 140)" filter="url(#defocus)">
      <path d="M48 88h224v104H48v-36l18-16-18-16Z" fill="#7ab7ba1c" stroke="#37626b" stroke-opacity=".42" stroke-width="1.6"/>
      <path d="M48 156l18-16-18-16" fill="none" stroke="#274f58" stroke-width="3"/>
      ${repeat(3,i=>repeat(+pattern[i],j=>`<g transform="translate(${98+62*i} ${140+(j-(pattern[i]-1)/2)*26})"><circle r="10" fill="#183c4f" stroke="#56767e"/><path d="M-6 1A6 6 0 0 1 3-5" fill="none" stroke="#effbed" stroke-width="2"/></g>`))}
    </g></g>
    ${repeat(48,i=>`<path transform="rotate(${i*7.5} 160 140)" d="M160 17v${i%6?5:12}" stroke="#092632"/>`)}`);
  return bench(diagram+(s.matched?range("focus",s.focus,0,10,"Fine focus"):""))+
    (s.matched?"<p>The edges are almost gone. Only the V-shaped notch and the bubbles sealed inside still show. Start at the notch and count each group.</p>"+primary("record",s.read?"Check the slide":"Record in field book"):"<p>Scattered light fills the eyepiece. Use the three dispensing tubes to match the immersion fluid first.</p>");
}

export const indexBook=(c,s)=>paper("Reference glass • drawer index",`
  Read from the notch toward the uncut end. Each row is one lens.
  <table><tr><th>Drawer</th><th>I</th><th>II</th><th>III</th></tr>
  ${codes.map((p,i)=>`<tr><th>${letters[i]}</th>${[...p].map(n=>`<td>${"●".repeat(+n)}</td>`).join("")}</tr>`).join("")}</table>`)+
  (s.read?`<p>Your slide · ${s.matched?(c.inverted?[...codes[c.batch]].reverse().join(" / ")+" ◁":"▷ "+[...codes[c.batch]].join(" / ")):""} <small>(as seen)</small></p>`:"");

export function board(c,s){
  if(!s.fitted)return "<p>The test beam cannot cross the board without a matching reference lens. The socket is empty.</p>"+
    (s.glass?primary("fit","Fit lens "+letters[c.batch]):"<aside>Look in the indexed wooden cabinet beside the board.</aside>");
  const {posts,cells,entry,exit}=c.board;
  const {points,lit}=trace(c.board,s.mirrors);
  const xy=k=>[k%5*60+30,Math.floor(k/5)*60+30];
  const diagram=svg(300,300,"Light path through the five movable mirrors",`
    ${repeat(25,i=>`<circle cx="${xy(i)[0]}" cy="${xy(i)[1]}" r="2" fill="#647c7b"/>`)}
    ${cells.map(k=>`<circle cx="${xy(k)[0]}" cy="${xy(k)[1]}" r="15" stroke="${lit.has(k)?"#89ffbb":"#ffc166"}" stroke-width="5" fill="none"/>`).join("")}
    <path d="M0 ${entry*60+30}h10" stroke="#9af" stroke-width="19"/>
    <path d="M300 ${exit*60+30}h-10" stroke="${s.aligned?"#9effbc":"#ffab4a"}" stroke-width="19"/>
    <polyline points="${points.map(([x,y])=>[x*60+30,y*60+30].join(",")).join(" ")}" stroke="#3ceadf" stroke-width="7" opacity=".27" fill="none"/>
    <polyline points="${points.map(([x,y])=>[x*60+30,y*60+30].join(",")).join(" ")}" stroke="#beffff" stroke-width="2" fill="none"/>
    ${posts.map((k,i)=>`<path transform="translate(${xy(k).join(" ")}) rotate(${[0,-45,45][s.mirrors[i]]})" d="M-19 0h38" stroke="${s.mirrors[i]?"#f9f0dc":"#829895"}" stroke-width="5" stroke-dasharray="${s.mirrors[i]?"none":"4 4"}"/>`).join("")}`);
  return bench(`<div class="board">${diagram}${posts.map((k,i)=>button("mirror:"+i,`<span>${i+1}</span>`,"",`style="left:${xy(k)[0]/3}%;top:${xy(k)[1]/3}%" aria-label="Mirror ${i+1}, ${["clear","slash","backslash"][s.mirrors[i]]}" ${s.aligned?"disabled":""}`)).join("")}</div>`+
    screen(`Gold rings lit ${lit.size} of 2${s.aligned?" &nbsp; · &nbsp; LOCK RELEASED":""}`))+
    (s.aligned?"<p>The steel door marked Projection is open.</p>":"<p>Route light from blue through both gold rings and into the amber port. Tap each numbered mirror to cycle through clear, / and \\. You can also turn the mirrors on the board itself.</p>"+button("resetMirrors","Clear mirrors"));
}

export function tide(c){
  return paper("Float recorder • last 13 hours",svg(352,218,`Tide ${bands[c.tide]}, last mark ${c.level} feet`,`
    ${repeat(6,i=>`<text x="13" y="${188-i*33}">${i}</text><path d="M27 ${184-i*33}H339" stroke="#5f7776" stroke-width=".7"/>`)}
    ${repeat(9,i=>`<path d="M${30+38*i} 14v170" stroke="#5f7776" opacity=".5"/>`)}
    <polyline points="${repeat(153,i=>`${30+i*2},${184-33*tideHeight(c,i/152)} `)}" stroke="#9c3720" stroke-width="3" fill="none"/>
    <circle cx="334" cy="${184-33*c.level}" r="5" fill="#9c3720"/>
    <text x="50" y="207">03:20</text><text x="312" y="207">16:20</text>`)+
    `<p>Feet above datum. Use the rightmost dot and the direction the pen was moving.</p>`);
}

export function schedule(c){
  return paper("Emergency band • Carra Sound",`<table><tr><th>ft</th><th>Flood ↑</th><th>Ebb ↓</th></tr>${repeat(4,i=>`<tr><th>${i+1}</th><td>${c.schedule[0][i]}</td><td>${c.schedule[1][i]}</td></tr>`)}</table>
    <p>Channels shift with the tide so boats in the narrows don’t talk over each other. Use the last trace on the window recorder. Flood rises. Ebb falls.</p>
    <p class="hand">${c.trim?`Receiver drift today. Add ${signed(c.trim)} to the dial number.`:"No drift today. Dial the number as it stands."} — Iona</p>`);
}

export function radio(c,s) {
  const tuned=s.dial===c.freq;
  const dial=svg(320,77,"Tuning band, 70 to 130",`
    <rect x="1" y="2" width="318" height="73" rx="7" fill="#efbe70"/>
    <g fill="#231b14">${repeat(61,i=>`<path d="M${16+i*4.8} 12v${i%5?13:24}" stroke="#322218"/>${i%10?"":`<text x="${16+i*4.8}" y="58">${70+i}</text>`}`)}</g>
    <path d="M${16+(s.dial-70)*4.8} 4v68" stroke="#ac230e" stroke-width="3"/>`);
  return bench(dial+range("dial",s.dial,70,130,"Receiver")+screen(tuned?"LOCK &nbsp; / &nbsp; TWO CALLS":"~ &nbsp; Atmospheric noise"))+
    (tuned?`<p>The backup cell can hold <b>one conversation</b>. Latching either line will drop the other.</p>${row(button("call:0","Moth · Nell"),button("call:1","Tower · Iona"))}`:"<p>Somebody is calling through the static. Match the last tide trace to the band plan beside the set. Check the note about drift. The whistle drops as you get close.</p>");
}

export function plotName(c,plot){
  return sectorName(c.chart[plot])+" · "+landmarks[plot%3]+" / "+marks[Math.floor(plot/3)];
}

export function chart(c,caller,plot=-1,interactive=false){
  const shore=caller===1;
  const grid=repeat(9,i=>{
    const x=i%3,y=Math.floor(i/3);
    return `<g transform="translate(${77+x*86},${50+y*77})">
      <rect width="86" height="77" fill="${plot===i?"#efd690":"none"}" stroke="#4a6561"/>
      ${shore?`<path d="M0 77 86 0" stroke="#21737c"/><path d="M0 0 86 77" stroke="#ab5435"/>
      <text x="19" y="16" fill="#8c341a" font-size="13">F${x-y+3}</text>
      <text x="19" y="70" fill="#145054" font-size="13">R${x+y+1}</text>`:""}
      <rect x="25" y="25" width="36" height="25" fill="#e8e6cb"/>
      <text x="43" y="44" font-size="18" font-weight="bold">${sectorName(c.chart[i])}</text>
      ${plot===i?'<circle cx="68" cy="14" r="8" fill="#97382a" stroke="#fff1c2" stroke-width="2"/><circle cx="66" cy="12" r="2" fill="#f1b690"/>':""}</g>`;
  });
  const relief=repeat(15,i=>`<path d="M71 ${42+i*16}q35 -21 69 1t98 2t108 0" fill="none" stroke="#779b95" opacity=".29"/>`);
  const slots=interactive?repeat(9,i=>{
    const x=i%3,y=Math.floor(i/3);
    const description=plotName(c,i)+(shore?`, R${x+y+1}, F${x-y+3}`:"");
    return button("plot:"+i,"","plot",`style="left:${(77+x*86)/3.42}%;top:${(50+y*77)/2.94}%" aria-label="Pin ${description}" aria-pressed="${plot===i}"`);
  }):"";
  const directions=shore?"Find the crossing of Iona’s two lines. R rises to the right. F falls.":"Read from the north shore down and from the western rocks across.";
  const map=svg(342,294,"Pilot grid. North up.",`
    <defs><clipPath id="limits"><rect x="77" y="50" width="258" height="231"/></clipPath></defs>
    <g clip-path="url(#limits)"><rect x="77" y="50" width="258" height="231" fill="#c4d7cb"/>
      ${relief}<path fill="#dee1b9" stroke="#829570" d="M71 42h277l-29 21-26-3-20 6-33-11-49 15-38-12-23 6-29-9-6 11-6 16-3 33 15 22-8 26 5 31-13 18 11 21-2 30-23 26Z"/>
    </g><text x="34" y="28" font-weight="bold">N ↑</text>
    ${repeat(3,i=>`<text x="${120+i*86}" y="32">${landmarks[i]}</text><text x="34" y="${93+i*77}">${marks[i]}</text>`)}
    ${grid}`);
  return paper("Pilot sectors • north up",`<div class="survey">${map}${slots}</div>
    <p>${directions} ${interactive?"Pin a square to mark it at the telescope.":""}</p>
    ${plot>=0?`<p class="plot-note">Pin · ${plotName(c,plot)}</p>`:""}`)+
    (interactive&&caller!==null?quote(bearing(c,caller)):"")+
    (interactive&&plot>=0?button("unpin","Remove chart pin"):"");
}
export function projector(s) {
  return bench(`<div class="inst-label">Beam sector</div>
    <div class="doses">${repeat(9,i=>button("sector:"+i,sectorName(i),"",`aria-pressed="${s.sector===i}"`))}</div>
    <div class="inst-label">Return flashes · last received first</div>
    ${screen(`<div class="flash">${rhythm(s.answer)} ${'<i class="slot">_</i> '.repeat(6-s.answer.length)}</div>`)}
    ${row(button("short","• Short"),button("long","━ Long"),button("erase","Undo"))}`)+primary("arm","Check beam & reply");
}

export function viewer(c,s) {
  if(!s.film)return "<p>The clips are empty. The lightproof drawer under the central lab bench is marked EXPOSURES.</p>";
  if(!s.loaded)return primary("load","Hang the negative");
  const ok=c.filter===s.filter, delta=(s.shift-c.shift)*8;
  const colors=["#ffbe62","#82f5fd","#ddb0ff"];
  return bench(`<div class="inst-label">Film leader · ${spectrum[c.filter]} pass</div>`+
    svg(326,133,"Align the two triangles on the film leader",`
    <rect x="2" y="1" width="322" height="131" rx="4" fill="${colors[s.filter]}"/>
    <path d="M154 4h18l-9 11Z" fill="#182d35"/>
    <g transform="translate(${delta} 0)" fill="#301f1a">
      <rect x="36" y="17" width="254" height="96"/>
      ${repeat(3,i=>`<rect x="${46+82*i}" y="32" width="70" height="64" fill="${colors[s.filter]}" opacity="${ok?.72:.21}"/>`)}
      ${repeat(24,i=>`<path d="M${42+10*i} 24h6m-6 81h6" stroke="${colors[s.filter]}" stroke-width="5"/>`)}
      <path d="M154 128h18l-9-11Z"/>
      ${ok?repeat(3,i=>`<text x="${81+i*82}" y="71" font-size="18">${"ABC"[i]}</text>`):""}
    </g>`)+
    row(...spectrum.map((t,i)=>button("filter:"+i,t,"",`aria-pressed="${s.filter===i}"`)))+
    range("shift",s.shift,0,6,"Registration"))+
    "<p>Match the leader filter and line up both triangles.</p>"+primary("develop","Print contact sheet");
}

export function telescope(c,s){
  const found=s.az===c.col&&s.alt===c.row;
  const adjust=(axis,values)=>row(button(axis+"-","‹","","aria-label='Previous "+axis+"'"),`<strong class="setting">${values[s[axis]]}</strong>`,button(axis+"+","›","","aria-label='Next "+axis+"'"));
  return bench(`<div class="finder" id="finder" aria-label="${found?"Moth in sight":"Open water"}"></div>`+
    adjust("az",landmarks)+adjust("alt",marks)+screen(found?"MOTH · LAMP IN SIGHT":"NO CONTACT"))+
    (s.plot>=0?row(button("aimPin","Aim at "+plotName(c,s.plot))):"")+
    (s.caller===null?"<p>Use the radio to learn where to look and synchronise the receiver.</p>":
      s.sighted?signals(c,s):"<p>Set the north landmark and west rock for the square in the distress call. The mast lamp can fill the gaps in your radio log.</p>"+primary("sight","Log mast flashes"))+
    (s.seen.includes("chart")?`<details><summary>Pilot chart</summary>${chart(c,s.caller,s.plot)}</details>`:"<aside>The pilot chart hangs beside the radio.</aside>");
}
// A missed flash must not look like a long one. Show it as a dim question mark.
const gaps=p=>rhythm(p).replace(/_/g,'<i class="gap" title="Missed">?</i>');
export function signals(c,s){
  return screen(`<div class="pulse"><span>Radio</span><b>${gaps(partial(c,s))}</b>${s.sighted&&s.edition!==1?`<span>Mast</span><b>${gaps(partial(c,s,true))}</b>`:""}</div>`)+
    (s.sighted?"<aside>One flash per column. Read from the right for the return signal.</aside>":"<aside>? marks a missed flash. Use the survey telescope near the window to fill the gaps.</aside>");
}
