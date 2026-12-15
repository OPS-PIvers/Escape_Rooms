import {inspectView,directControls} from "./physical.js";
import {ledger,remember,fresh,revisit} from "./replay.js";
import {world} from "./world.js";
import {newWatch,makeCase,key,restore,watchTime,watchMinutes} from "./case.js";
import {move,clamp} from "./walk.js";
import {sound} from "./audio.js";
import {panels} from "./panels.js";
import {names} from "./story.js";
import {persistence} from "./storage.js";

const $=id=>document.getElementById(id);
const canvas=$("room"), start=$("start");
function guide(show){
  $("guideText").hidden=!show;
  $("guide").setAttribute("aria-expanded",String(show));
  if(show)$("guideText").scrollIntoView({block:"nearest"});
  else $("guide").focus({preventScroll:true});
}
$("guide").onclick=()=>guide($("guideText").hidden);
$("guideClose").onclick=()=>guide(false);
$("cover").addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("guideText").hidden)guide(false);
});
const coarse=matchMedia("(pointer:coarse),(hover:none)").matches;
const logKey=key+"-watch-log";
const store=persistence(window);
const old=restore(store.read(key)),book=ledger(store.read(logKey));
let storage="local";
const s=old||fresh(book);
if(!old)s.reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const c=makeCase(s.seed,s.edition);
let active=false,changingWatch=false,toastId=0,zoom=false;
function toast(msg,duration=3700){
  clearTimeout(toastId);$("toast").textContent=msg;
  toastId=setTimeout(()=>{$("toast").textContent=""},duration);
}
function save(){
  if(!active||changingWatch)return;
  const mode=store.write(key,s);
  if(storage!==mode){
    storage=mode;
    const message={local:"Progress saved on this device.",tab:"Progress saved for this tab only. Keep it open to return.",memory:"Storage blocked. Reloading or leaving loses this watch."}[mode];
    $("storage").textContent=message;
    toast(message,7000);
  }
}
function restart(){
  changingWatch=true;
  const next=fresh(book);
  next.muted=s.muted;next.reduced=s.reduced;next.detail=s.detail;
  store.write(key,next,{restart:true});
  location.reload();
}
const audio=sound(s,c);
function game(w){
  const p=s.position;
  if(Math.abs(p.x)>3.8||p.z < -3.21||p.z>(s.signal?10:s.aligned?7.3:3.4)){
    Object.assign(p,newWatch(s.seed).position);
  }
  const keys=new Set();
  let drag=null,pad=null,dx=0,dz=0,eye=s.crouch?1.02:1.658;
  let distance=0,foot=0,spot=null,wasMoving=false,lastSave=0,viewKey="";
  function complete(){
    remember(book,c,s);
    store.write(logKey,book);
  }
  function rewind(radio){
    if(!s.ended)return;
    revisit(s,radio);
    eye=1.658;zoom=false;spot=null;
    w.animate(s,10);controls.close();
    hud();w.invalidate();save();
    toast(radio?"The receiver is tuned. Choose a line.":"The signal is unsent. You can revise the report.");
  }
  const controls=panels({s,c,save,audio,release,toast,invalidate:w.invalidate,restart,book,complete,rewind,focus:point=>{spot=point}});
  function release(){
    keys.clear();dx=dz=0;drag=pad=null;
    $("pad").firstElementChild.style.transform="";
    if(document.pointerLockElement)document.exitPointerLock();
  }
  const inspect=()=>controls.active()&&document.querySelector("dialog").classList.contains("side")&&(innerWidth>810||controls.handling())&&spot;
  function pose(){
    const cam=w.camera;
    cam.position.set(p.x,eye,p.z);
    cam.rotation.set(p.pitch,-p.yaw,0,"YXZ");
    const base=innerWidth<innerHeight?73:59;
    cam.fov=zoom?base*.55:base;
    if(inspect()){
      inspectView(cam,controls.current(),spot,s,innerWidth,innerHeight,controls.handling());
    }else if(cam.view?.enabled)cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  function target(clientX=innerWidth*.5,clientY=innerHeight*.5){
    pose();
    const h=w.hit(clientX/innerWidth*2-1,1-clientY/innerHeight*2);
    if(!h||!names[h.id]||h.id==="gallery")return null;
    if(h.id==="mov-film"&&!s.tray)return null;
    if(h.id==="mov-reel"&&!s.locker)return null;
    if((h.id==="basket"||h.id==="home")&&!s.signal)return null;
    return h;
  }
  const reach=h=>h.distance<=(h.id==="window"?3.2:2.56);
  function use(x,y){
    const h=target(x,y);
    if(!h){toast("Aim at a nearby object.",1400);return}
    if(!reach(h)){toast("Move closer to "+names[h.id].toLowerCase()+".",1900);return}
    spot=h.point.clone();
    if(["brief","schedule","service","chart","index","notice","mov-photo"].includes(h.id))audio.play("paper");
    else if(h.id==="tape")audio.play("reel");
    else if(!h.id.startsWith("mov-"))audio.play("click");
    controls.open(h.id);w.invalidate();save();
  }
  const updateTips=directControls({s,c,inspect,controls,hit:target});
  function hud(){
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
    if(!/^(add:|play$|send:|finish$|shut$|frame:|call:|listen|short$|long$|use$|fit$|scan:|request:|match$|record$|take$|unlock$)/.test(action))audio.play("click");
    hud();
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
      toast(old?"Watch resumed · Field book for your leads":coarse?"Left pad to move · Swipe to look · Tap the clipboard":"WASD to move · Drag to look · Click the clipboard or aim and press E",6600);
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
    updateTips();
    const cruising=smooth&&(!w.software||s.detail==="full");
    const speed=w.marine(s,smooth?now/1000:0,p.z>6.72,audio.signalTime(now/1000),cruising?(paused?0:dt):14);
    audio.update(controls.current(),now/1000,speed);
    // An instrument can update its own HTML without paying for a full
    // re-render behind every keystroke. Keep physical controls live.
    if(paused){
      const key=[controls.current(),s.tray,s.film,s.drawer,s.glass,s.fitted,...s.mirrors,...s.mix,s.focus,s.lamp,s.scans.at(-1),...s.wheels,s.locker,s.reel,
        s.dial,s.plot,s.loaded,s.frame,s.developed,s.filter,s.shift,s.mounted,s.turn,s.reverse,s.privateLine,s.aligned,s.signal,s.reduced,
        s.answer,s.sector,s.finding,s.az,s.alt,s.analyser,s.crossed,s.tilt,s.specimen,s.pairReady].join(":");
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
        document.querySelector("time").textContent=watchTime(s);
        w.invalidate();
      }
      if(now>lastSave+1800){save();lastSave=now}
    }
    if(moving||changing||Math.abs(goal-eye)>.002)still=now+135;
    if(wasMoving&&!moving){save();w.invalidate()}
    // Only a sustained dip during actual movement calls for the smaller
    // walking buffer. Idle time and returning to a tab are not GPU timings.
    if(!low&&moving&&wasMoving&&elapsed<.39){
      slow=elapsed>.068?slow+1:Math.max(0,slow-1);
      if(slow>6)low=true;
    }
    wasMoving=moving;
    const preview=s.detail==="auto"?low:s.detail==="quick";
    const fast=preview&&now<still&&(!paused||smooth&&changing);
    const refresh=cruising&&!paused&&now-lastDraw>(preview?89:32);
    if(!moving&&!changing&&!w.needsDraw()&&!refresh&&!fast&&Math.abs(goal-eye)<.002)return;
    pose();
    if(!paused&&now>nextHover){
      const h=target(),ok=h&&reach(h);
      $("aim").classList.toggle("live",!!ok);
      $("target").textContent=ok?names[h.id]:"";
      nextHover=now+95;
    }
    if(smooth&&moving&&!paused)w.camera.position.y+=Math.sin(distance*8.85)*.012;
    w.draw(smooth?now/1000:0,fast,s.signal);
    if(fast)w.invalidate();
    lastDraw=now;
  }
  w.animate(s,10);move(p,w.motion);pose();
  // Submit off-axis shaders too, before the first turn to the instruments.
  w.renderer.compile(w.scene,w.camera);
  w.draw(0,false,s.signal);
  requestAnimationFrame(frame);
  start.disabled=false;
  start.textContent=s.ended?"Read the ending":old?"Resume watch":"Enter the laboratory";
  $("fresh").hidden=!old||s.ended;
}
canvas.addEventListener("webglcontextlost",e=>{
  e.preventDefault();save();active=false;$("hud").hidden=true;$("cover").hidden=false;
  start.disabled=false;start.textContent="Reload graphics";start.onclick=()=>location.reload();
});
world(canvas,c).then(game).catch(error=>{
  console.error(error);
  $("storage").textContent="The laboratory could not load. "+error.message;
  start.textContent="Try again";start.disabled=false;start.onclick=()=>location.reload();
});
