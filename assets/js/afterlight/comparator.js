import {button,primary,paper,row} from "./instruments.js";
import {grades,roman,opticalBench,flux} from "./transit.js";
import {fieldLens} from "./fieldLens.js";
import {sectorName} from "./case.js";

const pick=s=>row(...roman.map((num,i)=>button("slide:"+i,num+" · "+grades[i]+"%","","aria-pressed='"+(s.specimen===i)+"'")));

export function slideBox(s){
  return paper("Transit • intermediate filters",
    "<p>Only three have brass tabs. Their numbers mark how much light the glass itself passes.</p>"+
    '<p class="hand">I thought two crossed filters meant dark for good. Kit, put a third one between them and give it a turn. — Nell</p>')+
    (s.pairReady?"<aside>The settings for the leading lights are locked.</aside>":
      "<p>Choose the first slide for the comparator. You can change it at the bench.</p>"+pick(s)+
      (s.specimen<0?"":"<aside>Slide "+roman[s.specimen]+" selected. The brass comparator is beside the pencils on the island.</aside>"));
}

export function transitCard(c,s){
  const pinned=s.plot<0?-1:c.chart[s.plot];
  const table=c.transit.orders.map((order,i)=>{
    const selected=i===pinned;
    return '<tr'+(selected?' class="pinned"':'')+'><th scope="row">'+sectorName(i)+(selected?" • pin":"")+"</th><td>"+order.meters.join("</td><td>")+"</td></tr>";
  }).join("");
  return paper("Leading lights • photometry",
    "<p>Use the sector where Moth is lying. Match the two meters on the small brass comparator beside the pencils.</p>"+
    "<table><thead><tr><th>Sector</th><th>A</th><th>B</th></tr></thead><tbody>"+table+"</tbody></table>"+
    '<p class="hand">One light above the other. Keep them in line and you’ll pass between the rocks. — I.</p>');
}

function scales(c,s){
  const [first,last]=opticalBench(c,s);
  const dial=(name,n,x)=>`<g transform="translate(${x} 73)">
    <path d="M-48 5a48 48 0 1 1 96 0v22h-96Z" fill="#f3e6bf" stroke="#866242" stroke-width="3"/>
    ${Array.from({length:11},(_,i)=>`<path transform="rotate(${(i-5)*16} 0 2)" d="M0 -40v${i%5===0?8:5}" stroke="#233535" stroke-width="2"/>`).join("")}
    <path transform="rotate(${n*1.6-80} 0 2)" stroke="#a1291d" stroke-width="2.6" d="M0 4v-37"/>
    <circle cy="2" r="4" fill="#291a15"/>
    <text y="21" text-anchor="middle" fill="#1c3435" font-size="15" font-weight="bold">${name}  ${n}</text></g>`;
  const light=Math.round(15+210*Math.sqrt(last/100));
  return `<svg class="meters" viewBox="0 0 336 119" role="img" aria-label="Meter A reads ${first}. Meter B reads ${last}.">
    ${dial("A",first,54)}${dial("B",last,282)}
    <circle cx="168" cy="63" r="52" fill="#151f21" stroke="#c0995a" stroke-width="4"/>
    <circle cx="168" cy="63" r="41" fill="rgb(${light} ${light+6} ${light+10})"/>
    <g transform="rotate(${15*(s.crossed?s.tilt:s.analyser)} 168 63)">
    <path d="M168 26v74" stroke="#6b9299" stroke-width="2"/>
    <path d="M161 14h14l-7 11Z" fill="#ef6140"/></g></svg>`;
}

export function comparator(c,s){
  const angle=15*(s.crossed?s.tilt:s.analyser);
  const heading=s.crossed?"Intermediate slide":"Cross the filters";
  const rotary=row(button("polar-","− 15°"),'<b class="setting">'+angle+'°</b>',button("polar+","+ 15°"));
  const fitted=s.crossed&&s.specimen>=0;
  const box='<div class="instrument"><div class="inst-label">'+heading+'</div>'+scales(c,s)+
    (!s.pairReady&&(!s.crossed||fitted)?rotary:"")+"</div>";
  const message=s.request==="transit"?
    '<details id="transitCard"><summary>Transit card · meter targets</summary>'+transitCard(c,s)+'</details>':
    "<aside>On a reserve call, either voice can help you set up two steady lights.</aside>";
  if(s.pairReady)return box+"<p>Slide "+roman[s.specimen]+" at "+angle+"°. The comparator has held the readings for "+sectorName(c.sector)+".</p>"+
    (s.request==="transit"?"<aside>Set the same sector at the pilot light in Projection.</aside>":message);
  if(!s.crossed)return "<p>Turn the outer filter until B goes dark. Set zero with the red bench lamp off.</p>"+box+
    row(button("lamp",s.lamp?"Switch off bench lamp":"Switch lamp on"),primary("dark","Set zero"))+message;
  if(!fitted)return box+'<p>The outer filters are crossed. Both are clear on their own, but together they block the light.</p>'+
    '<aside>Collect a brass-tabbed slide from the wooden box beside the microscope.</aside>'+message;
  return box+pick(s)+"<p>The scale now reads the middle slide. Turn the rim or tap the brass tab to change slides. A measures light just before the upper filter. B measures what comes through it.</p>"+
    (s.request==="transit"?primary("balance","Hold these readings"):"")+message;
}

export function mountComparator(parts,c,{v,hand,pivot,mount,roomReflection},T){
  const centre=v(.562,1.036,-.35),up=v(0,1,0);
  const cell=mount(parts.polar,new T.CircleGeometry(.063,64),0xfff1b4,.562,1.039,-.35);
  cell.material.dispose();
  cell.material=fieldLens(T,roomReflection);
  cell.rotation.x=-Math.PI/2;
  const needles=[-.062,.062].map(x=>hand("polar",v(.562+x,1.055,-.4278),0,.038,.0017,0xb71e17));
  const slots=roman.map((_,i)=>v(-1.097,1.024,-.333-i*.12));
  const holder=v(.588,1.016,-.35);
  let angle=0;
  return (s,dt,step)=>{
    const desired=(s.crossed?s.tilt:s.analyser)*Math.PI/12;
    // Opposite pointers share the scale. At 165° the next clockwise
    // detent is 0° again, only one click away.
    if(!s.crossed)angle-=Math.round((angle-desired)/Math.PI)*Math.PI;
    angle=step(angle,desired,8);
    const values=flux(c,s,angle*12/Math.PI);
    cell.material.uniforms.optics.value.set(angle,values[1]/100,+s.lamp,s.crossed?s.specimen:-1);
    needles.forEach((needle,i)=>needle((values[i]-50)*.0405));
    pivot(parts["mov-analyser"],centre,up,-angle);
    for(let i=0;i<3;i++){
      const slide=parts["mov-sample"+i];
      const fitted=s.crossed&&s.specimen===i;
      if(fitted!==slide.userData.fitted){
        // Lay the selected plate in the brass slot beside the aperture,
        // leaving its place in the slide box empty. Return exchanged
        // plates to their original grooves.
        slide.userData.fitted=fitted;
        slide.position.set(0,0,0);
        slide.rotation.set(0,0,0);
        slide.scale.set(1,1,1);
        if(fitted){
          slide.rotation.set(-Math.PI/2,-Math.PI/2,0,"YXZ");
          slide.scale.y=1.65;
          slide.position.copy(slots[i]).multiply(slide.scale).applyQuaternion(slide.quaternion).negate().add(holder);
        }
      }
      if(!fitted)slide.position.y=step(slide.position.y,s.specimen===i?.027:0,.18);
    }
  };
}
