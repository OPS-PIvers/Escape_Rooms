import {world} from "./world.js";
import {newWatch,makeCase,key,restore,watchTime,watchMinutes} from "./case.js";
import {move,clamp} from "./walk.js";
import {sound} from "./audio.js";
import {panels} from "./panels.js";
import {names} from "./story.js";
import {findLesson,lessonKey,newQuiz} from "../archiveQuiz.js";
import {FINAL,esc} from "./lesson.js";

const $=id=>document.getElementById(id);
const canvas=$("room"), start=$("start");
const coarse=matchMedia("(pointer:coarse),(hover:none)").matches;
// A teacher's lesson (a downloaded file or a builder link) pins check cards
// to the instruments. Lessons keep their own save, apart from a home game.
const lesson=findLesson(window);
const store=lesson?lessonKey(lesson,"afterlight-lesson-"):key;
let old=null,storage=true;
try{old=restore(localStorage.getItem(store))}catch{storage=false}
const s=old||newWatch();
if(!old)s.reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
// The lesson's minutes are how long Moth can last before the harbour gives up.
if(lesson&&!s.quiz){s.quiz=newQuiz(s.seed,lesson,FINAL);s.limit=lesson.minutes*60}
if(!lesson){delete s.quiz;delete s.limit}
const c=makeCase(s.seed,s.edition);
let active=false,changingWatch=false,toastId=0,zoom=false;
function toast(msg,duration=3700){
  clearTimeout(toastId);$("toast").textContent=msg;
  toastId=setTimeout(()=>{$("toast").textContent=""},duration);
}
function save(){
  if(!active||changingWatch||!storage)return;
  try{localStorage.setItem(store,JSON.stringify(s))}
  catch{storage=false;toast("Browser storage full. This watch will only last in this tab.",7000)}
}
function restart(){
  changingWatch=true;
  const next=newWatch();
  next.muted=s.muted;next.reduced=s.reduced;
  try{localStorage.setItem(store,JSON.stringify(next))}catch{}
  location.reload();
}
const audio=sound(s);
function game(w){
  const p=s.position;
  if(Math.abs(p.x)>3.8||p.z < -3.21||p.z>(s.signal?10:s.aligned?7.3:3.4)){
    Object.assign(p,newWatch(s.seed).position);
  }
  const keys=new Set();
  let drag=null,pad=null,dx=0,dz=0,eye=s.crouch?1.02:1.658;
  let distance=0,foot=0,spot=null,wasMoving=false,lastSave=0,viewKey="";
  const controls=panels({s,c,lesson,save,audio,release,toast,invalidate:w.invalidate,quality:w.quality,restart,focus:point=>{spot=point}});
  function release(){
    keys.clear();dx=dz=0;drag=pad=null;
    $("pad").firstElementChild.style.transform="";
    if(document.pointerLockElement)document.exitPointerLock();
  }
  const inspect=()=>controls.active()&&document.querySelector("dialog").classList.contains("side")&&innerWidth>810&&spot;
  function pose(){
    const cam=w.camera;
    cam.position.set(p.x,eye,p.z);
    cam.rotation.set(p.pitch,-p.yaw,0,"YXZ");
    const base=innerWidth<innerHeight?73:59;
    cam.fov=zoom?base*.55:base;
    if(inspect()){
      const dist=cam.position.distanceTo(spot);
      cam.lookAt(spot);
      cam.fov=clamp(2*Math.atan(.64/Math.max(dist,.36))*180/Math.PI,28,base);
      cam.setViewOffset(innerWidth,innerHeight,innerWidth*.229,0,innerWidth,innerHeight);
    }else if(cam.view?.enabled)cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  function target(clientX=innerWidth*.5,clientY=innerHeight*.5){
    pose();
    const h=w.hit(clientX/innerWidth*2-1,1-clientY/innerHeight*2);
    if(!h||!names[h.id]||h.id==="gallery")return null;
    if(h.id==="mov-film"&&!s.tray)return null;
    if(h.id==="mov-reel"&&!s.locker)return null;
    if(h.id==="basket"&&!s.signal)return null;
    return h;
  }
  const reach=h=>h.distance<=(h.id==="window"?3.2:2.56);
  function use(x,y){
    const h=target(x,y);
    if(!h){toast("Aim at a nearby object.",1400);return}
    if(!reach(h)){toast("Move closer to "+names[h.id].toLowerCase()+".",1900);return}
    spot=h.point.clone();
    audio.play("click");
    controls.open(h.id);w.invalidate();save();
  }
  // In a lesson the HUD counts down to the reef instead of showing the hour.
  let shown="";
  function clock(){
    const left=s.limit&&!s.signal?Math.max(0,Math.ceil((s.limit-s.elapsed)/60)):null;
    const text=left===null?watchTime(s):left+" min";
    if(text===shown)return;
    shown=text;
    $("watch").querySelector("span").textContent=left===null?"Watch":"Reef in";
    document.querySelector("time").textContent=text;
    $("watch").classList.toggle("urgent",left!==null&&left<=5);
  }
  function hud(){
    clock();
    $("hud").hidden=!active||s.ended;
    for(const [id,value] of [["torch",s.torch],["crouch",s.crouch],["mute",s.muted],["zoom",zoom]]){
      document.querySelector(`[data-act="${id}"]`).setAttribute("aria-pressed",String(value));
    }
    document.querySelector('[data-act="mute"]').setAttribute("aria-label",s.muted?"Restore sound":"Mute sound");
    w.uniforms.torch.value=+s.torch;
    w.uniforms.lamp.value=+s.lamp;
  }
  function act(action){
    if(action==="mute"){
      s.muted=!s.muted;audio.volume();
      if(controls.current()==="pause")controls.open("pause");
      else toast(s.muted?"Sound off":"Sound on",1200);
    }else if(action==="crouch")s.crouch=!s.crouch;
    else if(action==="torch")s.torch=!s.torch;
    else if(action==="zoom")zoom=!zoom;
    else if(action==="use")use();
    else controls.act(action);
    audio.play("click");hud();
    if(!controls.active())w.invalidate();
    save();
  }
  // The hand can be released while a thumb is still on the movement
  // pad. A multi-touch gesture doesn't always synthesize a click.
  // Pointer-up opens the instrument before the browser sends its synthetic
  // click. On a narrow screen that click can hit a newly appeared control
  // (including "Put away"). Suppress it only on the two direct-use surfaces.
  for(const target of [canvas,$("use")]){
    target.addEventListener("touchend",e=>{
      if(e.cancelable)e.preventDefault();
    },{passive:false});
  }
  $("use").addEventListener("pointerup",e=>{
    if(active&&!controls.active()&&e.button===0)act("use");
  });
  document.addEventListener("click",e=>{
    const b=e.target.closest("button[data-act]");
    if(b&&active&&(b.id!=="use"||e.detail===0))act(b.dataset.act);
  });
  function begin(fresh=false){
    active=true;audio.start();$("cover").hidden=true;hud();
    if(fresh){controls.open("pause");act("restart")}
    else if(s.ended)controls.open("end");
    else{
      canvas.focus({preventScroll:true});
      toast(!storage?"Storage unavailable. Progress lasts in this tab.":old?"Watch resumed · Field book for your leads":coarse?"Left pad to move · Swipe to look · Tap the clipboard":"WASD to move · Drag to look · Click the clipboard or aim and press E",6600);
    }
    save();w.invalidate();
  }
  start.onclick=()=>begin();
  $("fresh").onclick=()=>begin(true);
  const actions={KeyF:"torch",KeyC:"crouch",KeyZ:"zoom",KeyJ:"journal",KeyE:"use",Space:"use",Escape:"pause"};
  addEventListener("keydown",e=>{
    if(!active||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(controls.active()){
      if(k==="KeyJ"&&e.target.tagName!=="TEXTAREA"&&!s.ended&&!e.repeat){
        if(controls.current()==="journal")controls.close();else act("journal");
      }
      return;
    }
    if(k==="Space"&&e.target.tagName==="BUTTON")return;
    if(actions[k]){
      e.preventDefault();
      if(!e.repeat)act(actions[k]);
      return;
    }
    if(k==="KeyM"&&!e.repeat){
      if(document.pointerLockElement)document.exitPointerLock();
      else canvas.requestPointerLock?.()?.catch(()=>toast("Mouse lock unavailable. Drag to look."));
    }else if(k==="Home"){p.pitch=0;w.invalidate()}
    else if(/^(Key[WASD]|Arrow|Shift|Page)/.test(k)){keys.add(k);e.preventDefault()}
  });
  addEventListener("keyup",e=>keys.delete(e.code));
  addEventListener("blur",()=>{release();save()});
  addEventListener("pagehide",save);
  document.addEventListener("visibilitychange",()=>{
    audio.volume();
    if(document.hidden){release();save()}
  });
  function look(x,y){
    p.yaw+=x*(zoom?.002:.0042);p.pitch=clamp(p.pitch-y*(zoom?.002:.0042),-1.45,1.41);
    w.invalidate();
  }
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("pointerdown",e=>{
    if(!active||controls.active())return;
    canvas.focus({preventScroll:true});
    if(e.button===2){act("zoom");return}
    if(drag||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove",e=>{
    if(!active||controls.active())return;
    if(document.pointerLockElement){look(e.movementX,e.movementY);return}
    if(!drag||drag.id!==e.pointerId)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(x,y)<5)return;
    drag.moved=true;
    look(x,y);drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    const click=!drag.moved;drag=null;
    if(click)document.pointerLockElement?use():use(e.clientX,e.clientY);
    save();
  });
  canvas.addEventListener("pointercancel",()=>drag=null);
  function stick(e){
    if(pad!==e.pointerId)return;
    const r=$("pad").getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const d=Math.max(39,Math.hypot(x,y));
    dx=x/d;dz=-y/d;
    $("pad").firstElementChild.style.transform=`translate(${dx*34}px,${-dz*34}px)`;
  }
  $("pad").onpointerdown=e=>{
    pad=e.pointerId;$("pad").setPointerCapture(pad);stick(e);
  };
  $("pad").onpointermove=stick;
  $("pad").onlostpointercapture=()=>{pad=null;dx=dz=0;$("pad").firstElementChild.style.transform=""};
  const keyDown=(...ks)=>Number(ks.some(k=>keys.has(k)));
  function walk(dt){
    const forward=keyDown("KeyW","ArrowUp")-keyDown("KeyS","ArrowDown")+dz;
    const side=keyDown("KeyD")-keyDown("KeyA")+dx;
    const turn=keyDown("ArrowRight")-keyDown("ArrowLeft"),tilt=keyDown("PageUp")-keyDown("PageDown");
    p.yaw+=turn*dt*(zoom?.85:1.82);p.pitch=clamp(p.pitch+tilt*dt*1.29,-1.45,1.41);
    const stride=dt*(s.crouch?1:keyDown("ShiftLeft","ShiftRight")?3.15:1.74)/Math.max(1,Math.hypot(forward,side));
    const x=p.x,z=p.z;
    move(p,w.motion,stride*(Math.cos(p.yaw)*side+Math.sin(p.yaw)*forward),stride*(Math.sin(p.yaw)*side-Math.cos(p.yaw)*forward));
    distance+=Math.hypot(p.x-x,p.z-z);
    if(distance>foot+.71){audio.play("step");foot=distance}
    return !!(forward||side||turn||tilt||drag?.moved);
  }
  let last=performance.now(),lastDraw=0,nextHover=0,still=0,low=w.software,slow=0,minutes=-1;
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=(now-last)/1000,dt=clamp(elapsed,0,.12);last=now;
    if(!active||document.hidden)return;
    const paused=controls.active(),smooth=!s.reduced;
    w.marine(s,smooth?now/1000:0,p.z>6.72);
    // An instrument can update its own HTML without paying for a full
    // re-render behind every keystroke. Keep physical controls live.
    if(paused){
      const key=[controls.current(),s.tray,s.film,s.drawer,s.glass,s.fitted,...s.mirrors,...s.mix,s.focus,s.lamp,s.scans.at(-1),s.locker,s.reel,
        s.dial,s.plot,s.loaded,s.frame,s.developed,s.filter,s.shift,s.aligned,s.signal,s.reduced].join(":");
      if(key!==viewKey)w.invalidate();
      viewKey=key;
    }else viewKey="";
    const changing=w.animate(s,smooth?dt:10);
    const moving=!paused&&walk(dt);
    const goal=s.crouch?1.02:1.658;
    eye=smooth?eye+(goal-eye)*Math.min(1,dt*13):goal;
    if(!paused){
      s.elapsed+=Math.min(.5,elapsed);
      const minute=watchMinutes(s);
      if(minutes!==minute){
        minutes=minute;
        clock();
        w.invalidate();
      }
      if(s.limit)clock();
      if(s.limit&&!s.signal&&s.elapsed>=s.limit){controls.timeout();hud()}
      if(now>lastSave+1800){save();lastSave=now}
    }
    if(moving||changing||Math.abs(goal-eye)>.002)still=now+135;
    if(wasMoving&&!moving){save();w.invalidate()}
    wasMoving=moving;
    // Judge the GPU only from frames drawn while walking: a dialog, a hidden
    // tab or a first shader compile would otherwise cost a fast machine detail.
    if(!low&&elapsed>.068&&elapsed<.39&&moving&&++slow>6){slow=0;w.degrade()}
    const fast=low&&now<still;
    const refresh=smooth&&!paused&&!low&&now-lastDraw>32;
    if(!moving&&!changing&&!w.needsDraw()&&!refresh&&!fast&&Math.abs(goal-eye)<.002)return;
    pose();
    if(!paused&&now>nextHover){
      const h=target(),ok=h&&reach(h);
      $("aim").classList.toggle("live",!!ok);
      $("target").textContent=ok?names[h.id]:"";
      nextHover=now+95;
    }
    if(smooth&&moving&&!paused)w.camera.position.y+=Math.sin(distance*8.85)*.012;
    w.draw(smooth?now/1000:0,fast,s.signal==="beam");
    if(fast)w.invalidate();
    lastDraw=now;
  }
  w.animate(s,10);move(p,w.motion);pose();w.draw(0,false,s.signal==="beam");
  requestAnimationFrame(frame);
  start.disabled=false;start.style.removeProperty("--done");
  start.textContent=s.ended?"Read the ending":old?"Resume watch":"Enter the laboratory";
  $("fresh").hidden=!old||s.ended;
  if(!storage)$("storage").textContent="Browser storage unavailable. This watch lasts in this tab.";
  if(lesson){
    const note=document.createElement("p");
    note.className="lesson-note";
    note.innerHTML=`<b>${esc(lesson.title||"Your teacher’s lesson")}</b><br>${lesson.questions.length} questions · ${lesson.mode==="quick"?"Quick":"Layered"} · ${lesson.minutes} minutes before Moth reaches the reef`;
    start.before(note);
  }
}
canvas.addEventListener("webglcontextlost",e=>{
  e.preventDefault();save();active=false;$("hud").hidden=true;$("cover").hidden=false;
  start.disabled=false;start.textContent="Reload graphics";start.onclick=()=>location.reload();
});
// The set download is most of the wait. Show it on the start button so a
// slow school connection doesn't look like a frozen page.
function loading(loaded,total){
  if(!start.disabled)return;
  if(!total){start.textContent="Preparing the lab… "+(loaded/1048576).toFixed(1)+" MB";return}
  const done=Math.round(loaded/total*90);
  start.style.setProperty("--done",done+"%");
  start.textContent=loaded<total?"Preparing the lab… "+done+"%":"Setting up the instruments…";
}
world(canvas,c,loading).then(game).catch(error=>{
  console.error(error);
  $("storage").textContent="The laboratory could not load. "+error.message;
  start.textContent="Try again";start.disabled=false;start.onclick=()=>location.reload();
});
