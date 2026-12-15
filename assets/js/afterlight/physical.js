import {registered} from "./plate.js";
import {opticalBench,roman} from "./transit.js";
// Compose each close-up around the working face, independently of which
// corner was picked. The eye and instrument are still in the actual room.
// Entry format: eye, centre, least visible width and height, all in metres.
import {clamp} from "./walk.js";
import {spectrum,sectorName,causes,landmarks,marks,rhythm} from "./case.js";

const views={
  basket:[0,1.472,9.27,0,1.216,9.923,.84,.66],
  polar:[.558,1.454,.038,.562,1.028,-.364,.352,.469],
  slides:[-1.097,1.588,-.041,-1.097,1.023,-.451,.391,.496],
  loupe:[-.292,1.308,-.078,-.292,.95,-.33,.353,.363],
  signal:[.26,1.52,5.437,1.52,1.424,5.437,1.54,1.64],
  report:[1.432,1.67,5.826,1.432,1.222,6.847,1.234,1.19],
  bell:[-1.431,1.537,5.72,-1.432,1.427,6.971,.941,1.637],
  telescope:[2.038,1.344,-1.239,1.943,1.449,-2.512,.949,1.15],
  home:[1.114,1.579,8.853,1.127,1.472,9.802,.807,.939],
  optics:[1.94,1.702,.387,3.19,1.415,.379,1.59,1.23],
  chart:[-2.2,1.676,1.77,-3.6,1.709,1.77,1.32,1.17],
  bath:[-1.476,1.519,.062,-1.092,1.344,-.798,.632,.998],
  rack:[-.084,1.236,.054,-.093,1.089,-.779,.711,.56],
  scope:[-.104,1.474,-.117,-.716,1.322,-.558,.627,.946],
  radio:[-2.013,1.406,-.057,-3.156,1.173,.012,1.234,.86],
  lockers:[-2.121,1.353,1.92,-2.106,1.269,2.755,.683,.729],
  viewer:[-.524,1.527,5.437,-1.553,1.252,5.437,.957,.844],
  tasklight:[.265,1.467,.329,.719,1.29,-.697,.952,.998],
  brief:[.099,1.497,-.261,.094,.937,-.357,.323,.422],
  schedule:[-2.765,1.542,-.711,-3.24,.922,-.679,.337,.419],
  service:[2.828,1.592,1.512,3.26,.922,1.411,.339,.451],
  index:[2.787,1.607,-1.59,3.079,.949,-1.509,.591,.481],
  tide:[-1.602,1.392,-1.769,-1.479,1.238,-2.674,.927,.848],
  tape:[-2.514,1.51,-1.251,-3.28,1.204,-1.126,.965,.843],
  cloth:[.756,1.026,1.079,1.151,.537,-.053,.56,.78],
};
views.beamCheck=views.signal;
views.bellCheck=views.bell;

function drawerView(i){
  const y=1.466-Math.floor(i/3)*.33,z=-1.509+(i%3-1)*.443;
  return [2.582,y+.889,z-.106,2.947,y-.037,z,.753,.81];
}

export const followsVessel=k=>k==="inbound"||k==="moored";
export const hasInspection=k=>Object.hasOwn(views,k)||k==="drawer"||followsVessel(k);

export function inspectView(camera,k,spot,s,w,h,full=false){
  const view=followsVessel(k)?[k==="moored"?1.715:-.87,1.7,9.675,spot.x,spot.y,spot.z,k==="moored"?6.87:5.88,4.79]:
    k==="drawer"&&s.drawer>=0?drawerView(s.drawer):views[k];
  // The sheet takes at most 45vw on the right. Letterbox the field of
  // view on narrow laptops so both ends of a scale remain accessible.
  // With the sheet tucked away the header sits below the instrument.
  camera.setViewOffset(w,h,full?0:w*.239,full?h*.045:0,w,h);
  if(view){
    const [x,y,z,a,b,d,width,height]=view;
    camera.position.set(x,y,z);
    camera.lookAt(a,b,d);
    const range=Math.hypot(x-a,y-b,z-d);
    const extent=full?Math.max(height/.76,width/(w*.91/h)):Math.max(height,width/(w*.492/h));
    camera.fov=2*Math.atan(extent/(2*range))*180/Math.PI;
  }else{
    const dist=camera.position.distanceTo(spot);
    camera.lookAt(spot);
    camera.fov=clamp(2*Math.atan(.64/Math.max(dist,.36))*180/Math.PI,28,camera.fov);
  }
}

const guidance={
  basket:()=>"Pull the brass ring to end your watch",
  polar:(s,c)=>s.pairReady?"Readings held":(!s.crossed||s.specimen>=0?
    (s.crossed?"Slide "+roman[s.specimen]:"Drag the rim")+" · "+15*(s.crossed?s.tilt:s.analyser)+"° · A / B  "+opticalBench(c,s).join(" / "):"Choose a slide beside the microscope"),
  slides:s=>s.pairReady?"Readings held":s.specimen<0?"Choose a brass tab":"Slide "+roman[s.specimen]+" selected",
  signal:s=>s.request==="transit"&&s.pairReady&&!s.sighted?"K − or K + to set sector · TEST to check the pair":s.sighted&&s.caller!==null?"Set the sector with K − or K + and key the return flashes":"",
  report:s=>!s.signal&&s.proof>=0&&s.seen.includes("service")?"Turn a selector to draft a finding. Turn it again to withdraw.":"",
  telescope:s=>s.signal?"":"Left sets north, right sets west. Touch the eyepiece to log.",
  home:(s,c)=>s.mounted&&!registered(c.privatePlate,s)?"Turn the brass wheel or press the ivory key":"",
  optics:s=>s.aligned?"":s.fitted?"Turn a mirror or one of the five brass dials":s.glass?"Fit the lens in the round brass socket":"",
  rack:()=>"Press a filter button on the rack",
  bath:s=>s.matched?"":"Tap a feed tube or its coloured tap",
  scope:(s,c)=>s.matched?(s.focus===c.focus?"Touch an eyepiece to record":"Drag the focus wheel up or down"):"",
  chart:()=>"Pin a square on the chart",
  radio:s=>s.caller===null?"Tune on the scale or drag the tuning knob":"",
  lockers:s=>s.locker?"":"Turn the wheels or inspect the photograph",
  viewer:s=>s.developed?"Select a frame on the contact print":s.loaded?"Press a filter key":"",
  drawer:s=>s.glass?"Pull the brass handle to shut the drawer":"Touch the lens to take it or the handle to shut the drawer",
  tasklight:()=>"Touch the lamp to toggle the light",
};
const control=(action,tip)=>({action,tip});
const dial=(input,tip,value)=>({input,tip,value});
function bearing(x,z){return Math.atan2(x-.562,-.35-z)}
export function detent(position,from,to,crossed){
  // Unwrap the short arc at twelve o'clock. Keep the fractional travel
  // between clicks, even when a finger reverses direction at the stop.
  const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from))*12/Math.PI;
  const travel=crossed?clamp(position+delta,0,6):position+delta;
  return {travel,stop:(Math.round(travel)%12+12)%12};
}
export function controlAt(hit,k,s,c){
  if(!hit)return null;
  const {id,point:{x,y,z}}=hit;
  if(k==="basket"&&id==="basket"&&s.signal&&Math.abs(x)<.098&&y>1.137&&y<1.321&&z<9.909)
    return control("finish","End your watch");
  if(k==="slides"&&id==="slides"&&!s.pairReady){
    const i=Math.round((-z-.333)/.12);
    if(i>=0&&i<3&&Math.abs(x+1.097)<.1)return control("slide:"+i,"Select slide "+roman[i]);
  }
  if(k==="polar"&&id==="polar"&&!s.pairReady&&(!s.crossed||s.specimen>=0)){
    const dx=x-.562;
    if(s.crossed&&dx>.112&&z<-.267){
      const next=(s.specimen+1)%3;
      return control("slide:"+next,"Exchange for slide "+roman[next]);
    }
    if(z>-.253&&Math.abs(dx)<.065){
      if(!s.crossed)return control("dark","Set zero");
      if(s.request==="transit")return control("balance","Hold these readings");
    }
    const radius=Math.hypot(dx,z+.35);
    if(radius>=.043&&radius<.106&&y>1.019){
      return {action:dx>0?"polar+":"polar-",angle:bearing(x,z),tip:guidance.polar(s,c)};
    }
    if(z>-.4&&Math.abs(dx)>.028){
      return dx>0?control("polar+","Turn 15° clockwise"):control("polar-","Turn 15° anticlockwise");
    }
  }
  if(k==="signal"&&id==="signal"&&!s.signal&&s.caller!==null&&(s.sighted||s.request==="transit"&&s.pairReady)&&x<1.508){
    const dz=z-5.437;
    if(Math.abs(y-1.023)<.11&&Math.abs(Math.abs(dz)-.466)<.117){
      const next=(s.sector+(dz<0?8:1))%9;
      return control("sector:"+next,"Select "+sectorName(next));
    }
    if(Math.abs(y-.96)<.065&&Math.abs(dz)<.296){
      const i=Math.floor((dz+.296)/.148);
      if(!s.sighted)return i===3?control("steady","Check both lamps"):null;
      return control(["short","long","erase","arm"][i],["Short flash","Long flash","Undo last flash","Check the sector and reply"][i]);
    }
  }
  if(k==="report"&&id==="report"&&!s.signal&&s.proof>=0&&s.seen.includes("service")&&Math.abs(y-1.101)<.095){
    const i=Math.round((1.697-x)/.265);
    if(i>=0&&i<3&&Math.abs(1.697-x-.265*i)<.093){
      return s.finding===i?control("finding:3","Withhold report"):control("finding:"+i,"Draft · "+causes[i]);
    }
  }
  if(k==="telescope"&&id==="telescope"&&!s.signal){
    if(Math.abs(y-1.331)<.076&&z< -2.34){
      if(Math.abs(x-1.772)<.079)return control("az+","Next north landmark");
      if(Math.abs(x-2.092)<.079)return control("alt+","Next west rock");
    }
    if(s.caller!==null&&!s.sighted&&z> -2.225&&y>1.371)return control("sight","Log mast flashes");
  }
  if(k==="optics"&&(id==="optics"||id.startsWith("mirror"))&&!s.aligned){
    if(!s.fitted)return s.glass&&Math.hypot(z+.201,y-1.385)<.118?control("fit","Fit reference lens"):null;
    let i=c.board.posts.findIndex(n=>Math.hypot(y-(1.724-Math.floor(n/5)*.16),z-(.379+(n%5-2)*.16))<.079);
    if(i<0&&y<1.106&&x<3.093){
      i=Math.round((z+.093)/.236);
      if(Math.abs(z+.093-i*.236)>.091)return null;
    }
    if(i>=0&&i<5)return control("mirror:"+i,"Turn mirror "+(i+1));
  }
  if(k==="rack"&&id==="rack"&&Math.abs(y-.972)<.038&&z>-.74){
    const i=Math.round((x+.296)/.065);
    if(i>=0&&i<3)return control("scan:"+i,"Measure · "+spectrum[i]);
  }
  if(k==="bath"&&!s.matched&&(id==="bath"||id.startsWith("feed"))&&y>1.404&&Math.abs(z+.803)<.056){
    const i=Math.round((x+1.14)/.065);
    if(i>=0&&i<3)return control("add:"+i,"Add one drop · "+"ABC"[i]);
  }
  if(k==="chart"&&id==="chart"){
    const col=Math.floor(((1.77-z)/1.16*1000+330)/260);
    const row=Math.floor(((1.71+.817/2-y)/1.16*1000-89)/193);
    if(col>=0&&col<3&&row>=0&&row<3){
      const i=3*row+col;
      return s.plot===i?control("unpin","Remove pin"):control("plot:"+i,"Pin K"+(c.chart[i]+1));
    }
  }
  if(k==="radio"&&id==="radio"&&s.caller===null){
    if(Math.abs(y-1.268)<.075&&Math.abs(z+.113)<.279)
      return dial("dial","Tune receiver",Math.round(70+(.145-z)/.0086));
    if(Math.hypot(z+.323,y-1.058)<.093)return dial("dial","Drag to tune");
  }
  if(k==="scope"&&id==="scope"&&s.matched&&y>1.555&&z>-.55)return control("record","Record the image");
  if(k==="scope"&&(id==="mov-focus"||id==="scope"&&Math.hypot(x+.671,y-1.138,z+.721)<.083)&&s.matched)return dial("focus","Drag to focus");
  if(k==="tasklight"&&id==="tasklight")return control("lamp",s.lamp?"Switch off":"Switch on");
  if(k==="lockers"&&!s.locker){
    if(id==="mov-photo")return control("photo","Turn over the photograph");
    if(id==="mov-locker"&&Math.abs(y-1.058)<.043){
      const i=Math.round((-1.968-x)/.088);
      if(i>=0&&i<3)return control("wheel:"+i,"Turn wheel "+(i+1));
    }
    if(id==="mov-locker"&&Math.abs(x+2.265)<.049&&Math.abs(y-1.053)<.118)return control("unlock","Pull the handle");
  }
  if(k==="viewer"&&s.loaded){
    if(id==="negative"&&s.developed){
      const i=Math.round((5.672-z)/.235);
      if(i>=0&&i<3)return control("frame:"+i,"Inspect frame "+"ABC"[i]);
    }
    if(id==="viewer"&&!s.developed&&y<.966&&x> -1.58){
      const i=Math.round((5.647-z)/.21);
      if(i>=0&&i<3)return control("filter:"+i,"Select filter "+"ABC"[i]);
    }
  }
  if(k==="home"&&id==="home"&&s.mounted&&!registered(c.privatePlate,s)){
    if(Math.hypot(x-1.208,y-1.238)<.083)return control("turnPlate","Turn the glass clockwise");
    if(Math.abs(x-1.014)<.072&&Math.abs(y-1.234)<.052)return control("flipPlate","Flip the glass");
  }
  if(k==="drawer"&&s.drawer>=0){
    const name="ABCDEF"[s.drawer];
    if(id==="mov-glass"+name&&!s.glass)return control("take","Take reference "+name);
    if(id==="mov-"+name&&x<2.865)return control("shut","Shut drawer "+name);
  }
  return null;
}

// Keep keyboard controls and the modal's focus trap. Native dialogs route
// backdrop pointers to the dialog itself. Only operate the matching part
// of the open instrument, and use the same actions as its accessible face.
export function directControls({s,c,hit,inspect,controls}){
  const dialog=document.querySelector("dialog");
  const tip=document.createElement("div");
  tip.id="benchTip";tip.setAttribute("aria-hidden","true");
  document.body.append(tip);
  let drag=null,hot=null,current="",last=null,dirty=false;
  const k=()=>inspect()?controls.current():"";
  function update(next){
    hot=next;
    const id=k();
    let help=next?.tip||guidance[id]?.(s,c)||"";
    if(controls.handling()&&!next){
      if(id==="bath"&&!s.matched)help+=" · A "+s.mix[0]+"  B "+s.mix[1]+"  C "+s.mix[2];
      if(id==="scope"&&s.matched)help+=" · "+s.focus;
      if(id==="radio"&&s.caller===null)help+=" · "+s.dial;
      if(id==="signal"&&help)help=sectorName(s.sector)+" · "+(s.sighted?(rhythm(s.answer)||"No flashes")+" · ":"")+help;
      if(id==="report"&&help)help=(causes[s.finding]||"No draft")+" · "+help;
      if(id==="telescope"&&!s.signal)help=landmarks[s.az]+" · "+marks[s.alt]+" · "+
        (s.az===c.col&&s.alt===c.row?"Moth in sight":"Open water")+" · "+help;
    }
    if(tip.textContent!==help)tip.textContent=help;
    tip.classList.toggle("ready",!!next);
    if(last!==next?.action){
      dialog.querySelector(".indicated")?.classList.remove("indicated");
      if(next?.action)button(next.action)?.classList.add("indicated");
      last=next?.action;
    }
    dialog.classList.toggle("aiming",!!next);
    dialog.classList.toggle("turning",!!next?.input);
  }
  function button(id){
    return Array.from(dialog.querySelectorAll("button[data-act]")).find(b=>b.dataset.act===id&&!b.disabled);
  }
  function under(e){
    if(!inspect())return null;
    const b=dialog.getBoundingClientRect();
    if(controls.handling()?e.clientY>=b.top:e.clientX>=b.left)return null;
    return controlAt(hit(e.clientX,e.clientY),k(),s,c);
  }
  function adjust(e){
    const t=drag,range=document.getElementById(t.control.input);
    if(!range)return;
    const scale=t.control.input==="dial"?6.5:15;
    const delta=(e.clientX-t.x-(e.clientY-t.y))/scale;
    const value=clamp(Math.round(t.initial+delta),+range.min,+range.max);
    if(value!==+range.value){
      range.value=value;range.dispatchEvent(new Event("input",{bubbles:true}));t.changed=true;
    }
    update({...t.control,tip:(t.control.input==="dial"?"Receiver · ":"Fine focus · ")+value});
  }
  function rotate(e){
    const p=hit(e.clientX,e.clientY)?.point;
    if(!p)return;
    const r=Math.hypot(p.x-.562,p.z+.35);
    if(r<.03||r>.161)return;
    const angle=bearing(p.x,p.z);
    const {travel,stop}=detent(drag.travel,drag.angle,angle,s.crossed);
    drag.angle=angle;drag.travel=travel;
    if(stop!==(s.crossed?s.tilt:s.analyser)){
      drag.changed=true;
      controls.turnFilter(stop);
    }
    update({tip:guidance.polar(s,c)});
  }
  dialog.addEventListener("pointerdown",e=>{
    if(e.button!==0||drag||e.target!==dialog)return;
    const control=under(e);
    if(!control)return;
    e.preventDefault();
    drag={id:e.pointerId,control,x:e.clientX,y:e.clientY,key:k(),initial:control.value??s[control.input]};
    dialog.setPointerCapture(e.pointerId);
    if(control.angle!==undefined){
      drag.angle=control.angle;
      drag.travel=s.crossed?s.tilt:s.analyser;
      update(control);
    }else if(control.input)adjust(e);
    else update(control);
  });
  // A handled touch can change or close the sheet before the browser's
  // synthetic click. Never let that click land on the surface underneath.
  dialog.addEventListener("touchend",e=>{
    if(e.target===dialog&&e.cancelable)e.preventDefault();
  },{passive:false});
  dialog.addEventListener("pointermove",e=>{
    if(drag){
      if(drag.id===e.pointerId&&drag.control.input)adjust(e);
      else if(drag.id===e.pointerId&&drag.angle!==undefined)rotate(e);
      return;
    }
    if(e.target===dialog&&inspect()){
      if(!dirty){
        dirty=true;
        requestAnimationFrame(()=>{dirty=false;if(!drag)update(under(e))});
      }
    }else if(hot)update(null);
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    const t=drag;drag=null;
    if(t.key===k()){
      if(t.control.input&&t.changed)document.getElementById(t.control.input)?.dispatchEvent(new Event("change",{bubbles:true}));
      else if(!t.changed&&t.control.action&&e.type==="pointerup"&&under(e)?.action===t.control.action)button(t.control.action)?.click();
    }
    update(null);
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"])dialog.addEventListener(event,release);
  dialog.addEventListener("pointerleave",()=>{if(!drag)update(null)});
  return ()=>{
    const id=k();
    if(current!==id){
      current=id;drag=null;update(null);
    }else if(id&&!hot)update(null);
  };
}
