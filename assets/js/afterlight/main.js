import {world} from "./world.js";
import {newWatch,makeCase,key,restore,watchTime,watchMinutes,flashing} from "./case.js";
import {lines} from "./voice.js";
import {move,clamp} from "./walk.js";
import {hands,stands,rig} from "./hands.js";
import {carry} from "../kit/things.js";
import * as Things from "./things.js";
import * as T from "../../vendor/three.module.min.js";
import {bindLook} from "../kit/look.js";
import {sound} from "./audio.js";
import {panels} from "./panels.js";
import {names,goalFor} from "./story.js";
import {loadMessage} from "../kit/steady.js";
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
const speakers={Nell:"Nell · Moth",Iona:"Iona · Tower",Launch:"Harbour launch"};
const speaker=({who,how})=>how==="letter"?"Nell’s letter":speakers[who]||who;
let captionId=0;
function caption(id,seconds=0){
  clearTimeout(captionId);
  const box=$("caption");
  box.hidden=!id;
  if(!id)return;
  box.firstElementChild.textContent=speaker(lines[id]);
  box.lastElementChild.textContent=lines[id].text;
  captionId=setTimeout(()=>{box.hidden=true},seconds*1000+900);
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
async function game(w){
  const p=s.position;
  if(Math.abs(p.x)>3.8||p.z < -3.21||p.z>(s.signal?10:s.aligned?7.3:3.4)){
    Object.assign(p,newWatch(s.seed).position);
  }
  const keys=new Set();
  let lookInput=null,pad=null,dx=0,dz=0,eye=s.crouch?1.02:1.658;
  let distance=0,foot=0,spot=null,wasMoving=false,lastSave=0,viewKey="";
  let carrying=null;
  const controls=panels({misplaced:()=>carrying?.report(),s,c,lesson,save,audio,release,toast,invalidate:w.invalidate,quality:w.quality,restart,caption,flash:answer=>{shown_=answer;shownAt=performance.now()},farewell,focus:point=>{spot=point}});
  // The six flashes of an answer, as the lamp in Projection shows them.
  let shown_="",shownAt=-1e5;
  function release(){
    keys.clear();dx=dz=0;pad=null;
    $("pad").firstElementChild.style.transform="";
    lookInput?.reset();
  }
  const dialog=document.querySelector("dialog"),view=rig(T,w.camera);
  const inspect=()=>controls.active()&&dialog.classList.contains("side")&&innerWidth>810&&!!spot;
  // Which stand the open panel uses. The field book and the pause page leave
  // the camera wherever it was.
  let stand=null,standId="own";
  function settle(){
    if(inspect()){
      const k=(controls.current().startsWith("card:")?controls.current().slice(5):controls.current());
      const known=stands[k==="glass"?"cabinet":k];
      standId=known?k==="drawer"||k==="index"||k==="cabinet"||k==="glass"?"cabinet":k:"spot";
      stand=known||{point:spot};
    }else if(!controls.active()||innerWidth<=810){stand=null;standId="own"}
  }
  function pose(dt=0){
    const cam=w.camera;
    cam.position.set(p.x,eye,p.z);
    cam.rotation.set(p.pitch,-p.yaw,0,"YXZ");
    const base=innerWidth<innerHeight?73:59;
    cam.fov=zoom?base*.55:base;
    if(leaving){leaving(cam,dt);cam.updateProjectionMatrix();return}
    settle();
    view.place(standId,stand,innerWidth*.229,dt,s.reduced);
    if(view.away&&view.shift>.5)cam.setViewOffset(innerWidth,innerHeight,view.shift,0,innerWidth,innerHeight);
    else if(cam.view?.enabled)cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  // The last view of the watch. The camera lifts off the rail and drifts out
  // toward the lights while Nell's letter is read, then the page comes up.
  let leaving=null;
  function farewell(clips,done){
    const box=$("farewell"),t0=performance.now(),still=s.reduced;
    let finished=false;
    // The boat sits above the words, and a phone held upright sees her alone.
    const tall=innerWidth<innerHeight,narrow=tall?3:13;
    const from=w.camera.position.clone(),turn=w.camera.quaternion.clone(),to=new T.Vector3(-.2,2.15,9.4);
    const aim=new T.Matrix4().lookAt(to,new T.Vector3(s.signal==="beam"||tall?-5.4:-4.9,tall?-2.1:-.55,24),new T.Vector3(0,1,0));
    const end=new T.Quaternion().setFromRotationMatrix(aim);
    leaving=cam=>{
      const k=still?1:1-Math.exp(-(performance.now()-t0)/5200),e=k*k*(3-2*k);
      cam.position.lerpVectors(from,to,e);cam.quaternion.slerpQuaternions(turn,end,Math.min(1,e*1.15));cam.fov=59-narrow*e;
      if(cam.view?.enabled)cam.clearViewOffset();
    };
    const over=()=>{
      if(finished)return;finished=true;
      audio.hush();caption(null);box.hidden=true;$("hud").classList.remove("quiet");$("hud").hidden=true;done();
    };
    $("hud").hidden=false;$("hud").classList.add("quiet");box.hidden=false;box.onclick=over;box.focus({preventScroll:true});
    setTimeout(()=>{if(!finished)audio.say(clips,caption).then(ok=>{if(ok)setTimeout(over,1500)})},still?300:1900);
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
    pose();
    if(carrying?.examine(x,y)){w.invalidate();return}
    const h=target(x,y);
    if(!h){toast("Aim at a nearby object.",1400);return}
    if(!reach(h)){toast("Move closer to "+names[h.id].toLowerCase()+".",1900);return}
    if(controls.direct(h.id)){w.invalidate();hud();return}
    spot=h.point.clone();
    audio.play("click");
    controls.open(h.id);w.invalidate();save();
  }
  // In a lesson the HUD counts down to the reef instead of showing the hour.
  let shown="",goal="";
  function clock(){
    const next=goalFor(s,c);
    if(next!==goal){
      goal=next;
      $("goal").textContent=goal;
      // Restart the little underline that marks a new goal.
      $("goal").classList.remove("new");void $("goal").offsetWidth;$("goal").classList.add("new");
    }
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
    if(!leaving)$("hud").hidden=!active||s.ended;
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
      toast(!storage?"Storage unavailable. Progress lasts in this tab.":old?"Watch resumed · Field book for your leads":coarse?"Left pad to move · Swipe to look · Tap things to use them":"WASD to move · Drag to look · Click things or aim and press E",6600);
      if(s.edition>3&&!s.beats.includes("open"))opening=performance.now()+2600;
    }
    save();w.invalidate();
  }
  start.onclick=()=>begin();
  $("fresh").onclick=()=>begin(true);
  const actions={KeyF:"torch",KeyC:"crouch",KeyZ:"zoom",KeyJ:"journal",KeyE:"use",Space:"use",Escape:"pause"};
  addEventListener("keydown",e=>{
    if(!active||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(leaving&&!controls.active()){
      if(["Escape","Space","Enter"].includes(k)){e.preventDefault();$("farewell").click()}
      return;
    }
    if(controls.active()){
      if(controls.current()==="telescope"&&/^Arrow/.test(k)&&!["INPUT","TEXTAREA"].includes(e.target.tagName)){
        e.preventDefault();
        const n=(e.shiftKey?.3:1)*(s.power?.007:.02);
        return controls.aim((k==="ArrowRight")*n-(k==="ArrowLeft")*n,(k==="ArrowUp")*n-(k==="ArrowDown")*n);
      }
      if(k==="KeyJ"&&e.target.tagName!=="TEXTAREA"&&!s.ended&&!e.repeat){
        if(controls.current()==="journal")controls.close();else act("journal");
      }
      return;
    }
    if(k==="Space"&&e.target.tagName==="BUTTON")return;
    if(!e.repeat&&carrying?.key(k)){e.preventDefault();return}
    if(actions[k]){
      e.preventDefault();
      if(!e.repeat)act(actions[k]);
      return;
    }
    if(k==="KeyM"&&!e.repeat){
      // Mouse lock on or off. Closing a panel brings it back (kit/look.js).
      lookInput.capture();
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
  // turn and tilt arrive in radians from the shared look standard (kit/look.js).
  function look(turn,tilt){
    if(carrying?.look(turn,tilt))return;
    const k=zoom?.476:1;
    p.yaw+=turn*k;p.pitch=clamp(p.pitch-tilt*k,-1.45,1.41);
    w.invalidate();
  }
  const playing=()=>active&&!controls.active()&&!leaving;
  canvas.addEventListener("pointerdown",e=>{if(playing())canvas.focus({preventScroll:true})});
  lookInput=bindLook(canvas,{
    active:playing,look,
    tap:(x,y)=>x===undefined?use():use(x,y),
    end:save,
    button:(e,down)=>{if(down&&e.button===2)act("zoom")},
    refused:()=>toast("Mouse lock unavailable. Drag to look."),
  });
  // If M had locked the mouse, lock it again once a panel closes, unless
  // another panel opens straight away.
  document.querySelector("dialog").addEventListener("close",()=>setTimeout(()=>lookInput.resume()));
  hands({s,w,controls:{...controls,save,mirror:id=>{controls.direct(id,true);w.invalidate();hud()}},inspecting:inspect,
    // Anything else in view can be picked up straight from an open panel.
    reachable:h=>!!names[h.id]&&h.id!=="gallery"&&(h.id!=="mov-film"||s.tray)&&(h.id!=="mov-reel"||s.locker)&&h.distance<2.6&&Math.hypot(h.point.x-p.x,h.point.z-p.z)<3.1});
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
    return !!(forward||side||turn||tilt||lookInput.turning());
  }
  // Moth's first call comes in over the speaker before anyone has tuned it.
  let opening=Infinity,nextWeather=0;
  let last=performance.now(),lastDraw=0,nextHover=0,still=0,low=w.software,minutes=-1;
  function frame(now){
    requestAnimationFrame(frame);
    const elapsed=(now-last)/1000,dt=clamp(elapsed,0,.12);last=now;
    if(!active||document.hidden)return;
    const paused=controls.active()||!!leaving,smooth=!s.reduced;
    w.marine(s,smooth?now/1000:0,p.z>6.72,controls.aim,n=>{if(n!==s.power)controls.act("power:"+n)});
    const showing=now-shownAt<3600;
    w.mood(s,smooth?now/1000:0,p.z>6.72,showing?flashing(shown_,(now-shownAt)/1000):null);
    if(now>nextWeather){
      nextWeather=now+70;
      audio.storm({outside:p.z>7.6,open:!!s.signal&&p.z>3.6,bolt:w.rain.bolt.value});
    }
    if(!paused&&now>opening){
      opening=Infinity;s.beats.push("open");
      audio.say(["open"],caption).then(()=>{if(s.caller===null&&!controls.active())toast("Somebody is calling on the coastal receiver.",4200)});
    }
    // An instrument can update its own HTML without paying for a full
    // re-render behind every keystroke. Keep physical controls live.
    if(paused){
      const key=[controls.current(),s.tray,s.film,s.drawer,s.glass,s.fitted,...s.mirrors,...s.mix,s.focus,s.lamp,s.scans.at(-1),s.locker,s.reel,s.analyser,
        s.dial,s.plot,s.loaded,s.frame,s.developed,s.filter,s.shift,s.aligned,s.signal,s.reduced,s.lens,s.shades,s.matched,...s.wheels].join(":");
      if(key!==viewKey||showing||leaving)w.invalidate();
      viewKey=key;
    }else viewKey="";
    const changing=w.animate(s,smooth?dt:10);
    const moving=!paused&&walk(dt);
    if(!paused){pose();if(carrying?.step(dt,now))w.invalidate()}
    if(view.moving||view.away&&!controls.active())w.invalidate();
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
    const fast=low&&now<still;
    const refresh=smooth&&!paused&&!low&&now-lastDraw>32;
    if(!moving&&!changing&&!w.needsDraw()&&!refresh&&!fast&&Math.abs(goal-eye)<.002)return;
    if(w.busy())return;
    pose(Math.min(dt,(now-lastDraw)/1000));
    if(!paused&&now>nextHover){
      const h=carrying?.label()?null:target(),ok=h&&reach(h);
      $("aim").classList.toggle("live",!!ok);
      $("target").textContent=ok?names[h.id]:"";
      nextHover=now+95;
    }
    if(smooth&&moving&&!paused)w.camera.position.y+=Math.sin(distance*8.85)*.012;
    w.draw(smooth?now/1000:0,fast,moving,now);
    if(fast)w.invalidate();
    lastDraw=now;
  }
  // Fixed poses for tools/room_shots.cjs and the browser checks.
  const room={
    teleport(x,z,yaw=0,pitch=0,crouch=false){
      release();Object.assign(p,{x,z,yaw,pitch});s.crouch=crouch;eye=crouch?1.02:1.658;w.invalidate();
    },
    refresh(){w.animate(s,10);hud();w.invalidate()},
    mark:w.invalidate,quality:w.quality,
  };
  // Things carried by hand (kit/things.js).
  const puzzle=Things.puzzle({world:w,play:audio.play,toast});
  carrying=await carry({view:{scene:w.scene,camera:w.camera,renderer:w.renderer,player:p,mark:w.invalidate},model:w,file:Things.FILE,...Things,...puzzle,save,sound:audio.play,toast,voice:controls.voice});
  puzzle.mount(carrying,s);
  carrying.load(s);
  window.afterlight={hands:carrying,room,world:w,state:()=>s,case:()=>c};
  w.animate(s,10);move(p,w.motion);pose();w.draw(0);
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
  $("storage").textContent=loadMessage(error,"The laboratory could not load. "+error.message);
  start.textContent="Try again";start.disabled=false;start.onclick=()=>location.reload();
});
