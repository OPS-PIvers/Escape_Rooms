// The three things in the station that can back up the film: the spare lens
// in the strain viewer, the sealed cam crank and the trial key's day sheet.
import {cranks,keyLog,crossed,struckTime} from "./case.js";
import {paper,row,button} from "./instruments.js";

// ---- Strain viewer -------------------------------------------------------
// Real photoelasticity. Squeezed glass splits light by up to a few
// wavelengths. Between crossed polarisers only that split gets through, so an
// unstressed lens goes black and a strained one shows coloured bands.
const size=300;
const forks=[[[-.78,-.28],[-.24,-.12]],[[-.24,-.12],[.18,.1]],[[.18,.1],[.62,.46]],[[-.24,-.12],[.16,-.36]],[[.16,-.36],[.66,-.42]]];
let field;
function strain(fork){
  if(field?.fork===fork)return field;
  const a=new Float32Array(size*size),b=new Float32Array(size*size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1,k=j*size+i,r=Math.hypot(x,y);
    if(r>1)continue;
    // Annealing leaves a little radial strain in any lens.
    a[k]=.2*(x*x-y*y);b[k]=.4*x*y;
    // Three screws hold it in the ring.
    for(const t of [1.57,3.66,5.76]){
      const dx=x-1.03*Math.cos(t),dy=y-1.03*Math.sin(t),d=Math.hypot(dx,dy),m=.03/(d+.035);
      a[k]+=m*(dx*dx-dy*dy)/(d*d);b[k]+=m*2*dx*dy/(d*d);
    }
    if(!fork)continue;
    for(const [[x0,y0],[x1,y1]] of forks){
      const ux=x1-x0,uy=y1-y0,l=Math.hypot(ux,uy);
      const n=Math.max(0,Math.min(1,((x-x0)*ux+(y-y0)*uy)/(l*l)));
      const dx=x-x0-n*ux,dy=y-y0-n*uy,d=Math.hypot(dx,dy);
      // Tension runs across the flaw and bunches up at both ends of it.
      const m=1.2*Math.exp(-d/.07)+.16*Math.exp(-d/.26);
      const c=(uy*uy-ux*ux)/(l*l),s=-2*ux*uy/(l*l);
      a[k]+=m*c;b[k]+=m*s;
    }
  }
  return field={fork,a,b};
}
const waves=[.62,.545,.455],lamp=[1,.93,.78];
// step is how far the second sheet has turned, or -1 when there isn't one.
// With no second sheet the strain is there but nothing shows it.
export function drawStrain(canvas,fork,step){
  if(canvas.height!==size)canvas.width=canvas.height=size;
  const g=canvas.getContext("2d"),out=g.createImageData(size,size),{a,b}=strain(fork);
  const alone=step<0,turn=alone?0:step/crossed*Math.PI/2,open=Math.cos(turn)**2;
  for(let k=0;k<size*size;k++){
    const x=(k%size+.5)/size*2-1,y=(Math.floor(k/size)+.5)/size*2-1,r=Math.hypot(x,y);
    if(r>1)continue;
    const split=Math.hypot(a[k],b[k]),axis=Math.atan2(b[k],a[k]);
    const mix=alone?0:Math.sin(axis)*Math.sin(axis-2*turn);
    // Glass at the rim is thicker and the lamp falls off a little.
    const shade=(1-.28*r*r)*Math.min(1,(1-r)*60);
    for(let n=0;n<3;n++){
      const light=Math.max(0,open-mix*Math.sin(Math.PI*split*.55/waves[n])**2)+.006;
      out.data[k*4+n]=255*Math.min(1,(light*lamp[n]*shade*.95)**(1/2.2));
    }
    out.data[k*4+3]=255;
  }
  g.putImageData(out,0,0);
}
// The front polariser has gone missing. One sheet alone hides the strain, so
// the glass looks sound until something else in the station that polarises
// light is held in front of it.
export function polariscope(c,s){
  const dark=s.analyser===crossed,fork=c.cause===0;
  if(!s.shades)return `<p>Our spare from the same pour, in front of a lamp and one polarising sheet. The ring that held the second sheet is empty.</p>
    <div class="instrument"><canvas id="strain" role="img" aria-label="Lamplight floods the glass. It looks sound."></canvas></div>
    <p>It looks perfect. One sheet can’t show you strain. You’d need a second to look through, and it wouldn’t have to be a good one.</p>`;
  return `<p>Hold Iona’s dark glasses in the empty ring and turn them. Sound glass goes dark with the lamp. Strained glass stays lit.</p>
    <div class="instrument"><canvas id="strain" role="img" aria-label="${dark?(fork?"A bright forked band crosses the dark glass.":"The glass is dark apart from three small glows at the rim."):"Lamplight floods the glass."}"></canvas>
    <div class="range"><label class="inst-label" for="analyser">Dark glasses</label><strong>${s.analyser*15}°</strong>
    ${button("analyser-","−","",'aria-label="Turn back 15 degrees"')}<input type="range" id="analyser" min="0" max="${crossed}" value="${s.analyser}" aria-valuetext="${s.analyser*15} degrees">${button("analyser+","＋","",'aria-label="Turn on 15 degrees"')}</div></div>`+
    (dark?(fork?
      "<p>The lamp goes out, and a fork of colour stays lit right through the middle. The stress was locked in when it was poured. Put this glass in a hot lamp and that’s where it would crack.</p>":
      "<p>The lamp goes out. Three small glows sit where the screws grip the rim. The middle is dark. This pour is sound.</p>"):
      "<aside>The lamp still floods through. Keep turning.</aside>");
}

// ---- Key press and day sheet ---------------------------------------------
export function keypress(c){
  const {turns,sealed}=cranks(c);
  return `<p>Every loose key in the station hangs here. The two under red labels work the tower light.</p>`+
    paper("Tag on the timed cam crank",`<p class="hand">Set 2 turns. Seal it after. — N. Ross</p>
      <table><tr><th>Counter</th><td>${turns} turns</td></tr><tr><th>Lead seal</th><td>${sealed?"whole":"snapped"}</td></tr></table>`)+
    (sealed?"<p>Two turns on the tag and two on the counter. The wire is still tight through the lead. Nobody has touched the cam since Nell set it.</p>":
      "<p>One turn too many, and the wire has been pulled through the lead. The cam was wound again after it was sealed. The day sheet underneath says who had the crank.</p>")+
    `<p>${c.cause===2?"The hook marked TRIAL is empty.":"The trial key is on its hook."}</p>`;
}
export function register(c){
  return paper("Tower light • keys out • 17 November",`<table><tr><th>Out</th><th>Key</th><th>Taken by</th><th>Back</th></tr>
    ${keyLog(c).map(([out,item,who,back])=>`<tr><td>${out}</td><td>${item}</td><td>${who}</td><td>${back||"—"}</td></tr>`).join("")}</table>`)+
    (c.cause===2?"<p>Vale signed for the trial key and never signed it back in.</p>":
      c.cause===1?"<p>Nell brought the crank back at "+keyLog(c)[0][3]+". A minute later she signed it out again. The trial key was home by "+keyLog(c).at(-1)[3]+".</p>":
      "<p>Crank and trial key were both back on their hooks by "+keyLog(c).at(-1)[3]+".</p>")+
    "<aside>Until lightning hit the tower at "+struckTime(c)+", only the trial key could close the test circuit.</aside>";
}
export const pages={polar:polariscope,keypress,register};
export const exhibitNames=["Strain viewer · spare lens","Key press · cam crank","Day sheet · keys out"];
