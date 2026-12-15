import * as T from "./assets/vendor/three.module.min.js";
import {inspectView} from "./assets/js/afterlight/physical.js";
// Walk on the shipped set using normal game controls. A seed is installed
// only on the first visit. No injected camera, items, solutions or progress.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {mkdirSync,existsSync} from "node:fs";
import {newWatch,boardAnswer,makeCase,reply,key,letters,ending,safeBerth} from "./assets/js/afterlight/case.js";
const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const output=process.env.AFTERLIGHT_SHOTS;
if(output)mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined),args:["--enable-unsafe-swiftshader"]});
async function play(touch,seed){
  const path=process.env.AFTERLIGHT_ROUTE||(touch?"berth":"master");
  const transit=path==="transit";
  const request=["transit","berth","witness"].includes(path)?path:null;
  const tow=path==="berth"||path==="tow";
  const viewport=touch?{width:390,height:844}:{width:960,height:614};
  const p=await browser.newPage({viewport,reducedMotion:"reduce",isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(15000);
  const prefix=touch?"touch":"desktop";
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,250))});
  const cdp=touch?await p.context().newCDPSession(p):null;
  const tick=n=>p.clock.fastForward(Math.max(1,Math.round(n)));
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const log=t=>console.log(prefix,t);
  const shot=async name=>{
    if(!output)return;
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:output+"/"+prefix+"-"+name+".png"});
  };
  const hit=async l=>touch?l.tap():l.click();
  // Cold shader compilation in software can take longer than tapping a
  // normal control. Wait for the first rendered frame on every navigation.
  const ready=()=>p.locator("#start:enabled").waitFor({timeout:90000});
  async function enter(){
    await ready();
    await hit(p.locator("#start"));
  }
  const direct=process.env.AFTERLIGHT_BENCH==="1";
  const photographed=new Set();
  async function onBench(name,point,dy=0){
    const toggle=p.locator("#benchMode");
    if(touch){
      await hit(toggle);await tick(86);
      assert.equal(await toggle.getAttribute("aria-expanded"),"false");
      if(!photographed.has(name)){
        await shot("hand-"+name);
        photographed.add(name);
      }
    }
    const cam=new T.PerspectiveCamera(59,viewport.width/viewport.height,.023,48);
    inspectView(cam,name,null,await state(),viewport.width,viewport.height,touch);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const ndc=new T.Vector3(...point).project(cam);
    const x=(ndc.x+1)*viewport.width/2,y=(1-ndc.y)*viewport.height/2;
    if(Array.isArray(dy)){
      await pointer("Start",x,y);
      for(const pos of dy){
        const ndc=new T.Vector3(...pos).project(cam);
        await pointer("Move",(ndc.x+1)*viewport.width/2,(1-ndc.y)*viewport.height/2);
      }
      await pointer("End");
    }else if(dy){
      await pointer("Start",x,y);await pointer("Move",x,y+dy);await pointer("End");
    }else if(touch)await p.touchscreen.tap(x,y);
    else await p.mouse.click(x,y);
    await tick(47);
    if(touch&&await toggle.getAttribute("aria-expanded")==="false"){
      await hit(toggle);await tick(48);
      assert.equal(await toggle.getAttribute("aria-expanded"),"true");
    }
  }
  async function onInstrument(action){
    const [op,num]=action.split(":"),i=Number(num);
    const c=makeCase(seed);
    switch(op){
      case "record":await onBench("scope",[-.569,1.615,-.418]);break;
      case "finish":await onBench("basket",[0,1.155,9.879]);break;
      case "polar+":case "polar-":await onBench("polar",[op==="polar+"?.664:.46,1.018,-.246]);break;
      case "slide":await onBench("slides",[-1.097,1.1,-.333-i*.12]);break;
      case "dark":case "balance":await onBench("polar",[.562,1.023,-.227]);break;
      case "steady":await onBench("signal",[1.411,.96,5.659]);break;
      case "az+":await onBench("telescope",[1.772,1.331,-2.464]);break;
      case "alt+":await onBench("telescope",[2.092,1.331,-2.49]);break;
      case "sight":{
        const s=await state();
        const centre=new T.Vector3(1.922,1.536,-2.634);
        const eye=new T.Vector3(1.959,1.496,-2.091).sub(centre);
        const rotation=new T.Euler((1-s.alt)*.097,(1-s.az)*.163,0,"YXZ");
        await onBench("telescope",eye.applyEuler(rotation).add(centre).toArray());break;
      }
      case "finding":{
        const n=i===3?(await state()).finding:i;
        if(n===null)return false;
        await onBench("report",[1.697-n*.265,1.101,6.808]);
        assert.equal((await state()).finding,i===3?null:i);break;
      }
      case "sector":{
        const turns=(i-(await state()).sector+9)%9;
        const clockwise=turns<=4;
        for(let n=0;n<Math.min(turns,9-turns);n++)await onBench("signal",[1.432,1.023,clockwise?5.903:4.971]);
        assert.equal((await state()).sector,i);break;
      }
      case "short":case "long":case "erase":case "arm":{
        const i=["short","long","erase","arm"].indexOf(op);
        await onBench("signal",[1.411,.96,5.437+(i-1.5)*.148]);break;
      }
      case "scan":await onBench("rack",[-.296+i*.065,.972,-.719]);assert.equal((await state()).scans.at(-1),i);break;
      case "add":{
        const before=(await state()).mix[i];
        await onBench("bath",[-1.14+i*.065,1.56,-.803]);
        assert.equal((await state()).mix[i],before+1);break;
      }
      case "turnPlate":await onBench("home",[1.208,1.238,9.727]);break;
      case "flipPlate":await onBench("home",[1.014,1.234,9.732]);break;
      case "photo":await onBench("lockers",[-2.155,1.262,2.73]);break;
      case "wheel":await onBench("lockers",[-1.968-i*.088,1.058,2.706]);break;
      case "unlock":await onBench("lockers",[-2.265,1.013,2.68]);assert.ok((await state()).locker);break;
      case "take":case "shut":{
        const y=1.466-Math.floor(c.batch/3)*.33,z=-1.509+(c.batch%3-1)*.443;
        await onBench("drawer",op==="take"?[2.987,y-.04,z]:[2.796,y-.059,z]);
        assert.ok((await state()).glass);break;
      }
      case "plot":{
        const y=1.71+.817/2-1.16*(185.5+193*Math.floor(i/3))/1000;
        const z=1.77-1.16*(300+260*(i%3)-500)/1000;
        await onBench("chart",[-3.6,y,z]);assert.equal((await state()).plot,i);break;
      }
      case "mirror":{
        const n=c.board.posts[i];
        await onBench("optics",[3.189,1.724-Math.floor(n/5)*.16,.379+(n%5-2)*.16]);break;
      }
      case "fit":await onBench("optics",[3.16,1.385,-.201]);assert.ok((await state()).fitted);break;
      case "filter":await onBench("viewer",[-1.486,.954,5.647-i*.21]);assert.equal((await state()).filter,i);break;
      case "frame":await onBench("viewer",[-1.589,1.343,5.672-i*.235]);assert.equal((await state()).frame,i);break;
      default:return false;
    }
    return true;
  }
  const btn=async action=>{
    if(direct&&await onInstrument(action))return;

    await hit(p.locator(`dialog [data-act="${action}"]`).first());
    await tick(28);
  };
  const close=()=>btn("close");
  async function panel(title){
    assert.equal(await p.locator("dialog").evaluate(el=>el.open),true,"Expected "+title);
    assert.equal(await p.locator("#title").textContent(),title);
    assert.ok(await p.locator("#sheet").evaluate(el=>el.scrollWidth<=el.clientWidth+2),"overflow "+title);
    log(title);
  }
  async function pointer(phase,x,y){
    if(cdp)return cdp.send("Input.dispatchTouchEvent",{type:"touch"+phase,touchPoints:phase==="End"?[]:[{x,y,id:5}]});
    if(phase==="Start"){await p.mouse.move(x,y);await p.mouse.down()}
    else if(phase==="Move")await p.mouse.move(x,y);
    else await p.mouse.up();
  }
  async function look(yaw,pitch){
    const a=(await state()).position;
    const dx=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))/.0042,dy=(a.pitch-pitch)/.0042;
    if(Math.hypot(dx,dy)<.6)return;
    const steps=Math.ceil(Math.max(Math.abs(dx)/(.41*viewport.width),Math.abs(dy)/(.33*viewport.height)));
    const x=viewport.width/2,y=viewport.height/2;
    for(let i=0;i<steps;i++){
      await pointer("Start",x,y);
      if(Math.hypot(dx,dy)/steps<15)await pointer("Move",x+22,y);
      await pointer("Move",x+dx/steps,y+dy/steps);
      await pointer("End");
    }
    await tick(32);
  }
  async function walk(x,z){
    for(let i=0;i<3;i++){
      const a=(await state()).position;
      const d=Math.hypot(x-a.x,z-a.z);
      if(d<.045)return;
      await look(Math.atan2(x-a.x,a.z-z),-.1);
      if(touch){
        const b=await p.locator("#pad").boundingBox();
        await pointer("Start",b.x+b.width*.5,b.y+b.height*.1);
      }else{
        await p.keyboard.down("Shift");await p.keyboard.down("w");
      }
      for(let ms=d*1000/(touch?1.74:3.15);ms>0;ms-=110)await tick(Math.min(110,ms));
      if(touch)await pointer("End");
      else{await p.keyboard.up("w");await p.keyboard.up("Shift")}
      await tick(43);
    }
    const a=(await state()).position;
    assert.ok(Math.hypot(a.x-x,a.z-z)<.1,"Walk blocked toward "+[x,z]);
  }
  async function use(){
    if(touch)await p.locator("#use").tap();else await p.keyboard.press("e");
    await tick(54);
  }
  async function inspect(x,y,z,title){
    const a=(await state()).position;
    await look(Math.atan2(x-a.x,a.z-z),Math.atan2(y-1.658,Math.hypot(x-a.x,z-a.z)));
    await tick(185);
    await use();
    if(title)await panel(title);
  }
  async function set(id,v){
    if(direct&&id!=="shift"){
      if(id==="focus")await onBench("scope",[-.66,1.138,-.73],-15*v);
      if(id==="dial")await onBench("radio",[-3.128,1.268,.145-(v-70)*.0086]);
      assert.equal((await state())[id],v);return;
    }
    const input=p.locator("#"+id);
    await input.focus();
    await input.press("Home");
    const min=Number(await input.getAttribute("min"));
    for(let i=min;i<v;i++)await input.press("ArrowRight");
    await tick(43);
    assert.equal((await state())[id],v);
  }
  try{
    const epoch=new Date("2026-01-01T00:00:00Z");
    await p.clock.install({time:epoch});
    await p.clock.pauseAt(new Date(+epoch+1000));
    await p.addInitScript(([k,s])=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(s))},[key,{...newWatch(seed),reduced:true}]);
    await p.goto(url);await enter();await tick(53);
    const c=makeCase(seed);
    await shot("intro");await use();await panel("For Kit Ross");await close();
    await walk(.09,1.16);
    await inspect(0,.75,.017);
    assert.ok((await state()).tray);
    await inspect(0,.687,.24,"Control film");await close();
    if(!touch||!tow){
      await inspect(-.082,1.106,-.76,"Witness tubes");
      for(let j=0;j<3;j++)await btn("scan:"+j);
      await shot("spectra");await close();
    }
    await walk(-.78,.81);
    await inspect(-1.075,1.196,-.803,"Immersion bath");
    await btn("match");assert.match(await p.locator("#feedback").textContent(),/bright edge/);
    await btn("add:0");await btn("undoDrop");
    for(let i=0;i<3;i++)for(let j=0;j<c.mix[i];j++)await btn("add:"+i);
    await shot("immersion");await btn("match");await close();
    await inspect(-.714,1.367,-.572,"Bench microscope");
    await set("focus",c.focus);await shot("microscope");await btn("record");
    assert.ok((await state()).read);
    await btn("journal");await btn("tab:Notes");
    await p.locator("#notes").fill("Watch the notch.");
    await close();
    await p.reload();await enter();await tick(100);
    assert.equal((await state()).notes,"Watch the notch.");
    await walk(-2.17,.89);await walk(-2.12,-1.88);
    await inspect(-1.49,1.122,-2.623,"Tide recorder");await close();
    await walk(-2.05,-.32);
    await inspect(-3.235,.917,-.68,"Band plan");await close();
    await inspect(-3.14,1.256,-.083,"Coastal receiver");
    await set("dial",c.freq);await btn(touch?"call:1":"call:0");await shot("call");
    if(request){
      await btn("ask:"+request);await panel("Use the reserve cell?");
      await btn("returnRadio");assert.equal((await state()).request,null);
      await btn("ask:"+request);await btn("request:"+request);assert.equal((await state()).request,request);
      await shot("last-message");
    }
    await close();
    await walk(-2.12,1.42);
    await inspect(-3.59,1.68,1.77,"Pilot chart");await btn("plot:"+((c.row*3+c.col+1)%9));
    await btn("unpin");assert.equal((await state()).plot,-1);
    await btn("plot:"+(c.row*3+c.col));assert.equal((await state()).plot,c.row*3+c.col);
    await shot("chart");await close();
    if(!touch||!tow){
      await inspect(-2.108,1.472,2.722,"Staff lockers");await btn("photo");
      await panel("Locker photograph");await btn("pocket");assert.ok((await state()).card);await close();
      await inspect(-2.108,1.472,2.722,"Staff lockers");
      for(let i=0;i<3;i++)for(let n=1;n<c.lock[i];n++)await btn("wheel:"+i);
      await btn("unlock");await tick(230);await shot("locker");
      await inspect(-2.109,1.29,2.918,"Master reel");await close();
      await walk(-2.07,-.39);
      await inspect(-3.209,1.301,-1.189,"Reel recorder");await btn("play");await close();
      assert.ok((await state()).played);
      await walk(-2.03,1.38);
    }
    if(transit){
      const {dark,orders}=c.transit;
      const {specimen,tilt}=orders[c.sector];
      const comparator=()=>inspect(.562,1.039,-.35,"Polarising comparator");
      await walk(.55,.95);await comparator();
      await btn("dark");assert.match(await p.locator("#feedback").textContent(),/lamp/);
      await btn("lamp");await btn("dark");assert.ok(!(await state()).crossed);
      if(direct){
        const rim=n=>[.562+.072*Math.sin(n*Math.PI/12),1.042,-.35-.072*Math.cos(n*Math.PI/12)];
        const card=p.locator("#transitCard");
        await hit(card.locator("summary"));
        await onBench("polar",rim(6),[rim(7),rim(8),rim(9)]);
        assert.equal((await state()).analyser,3);
        assert.ok(await card.evaluate(el=>el.open),"Reading the dials folded the transit card");
        await onBench("polar",rim(9),[rim(8),rim(7),rim(6)]);
        assert.equal((await state()).analyser,0);
        await hit(card.locator("summary"));
      }
      for(let j=0;j<Math.min(dark,12-dark);j++)await btn(dark<=6?"polar+":"polar-");
      await btn("dark");assert.ok((await state()).crossed);await close();
      await walk(-1.08,.87);await inspect(-1.097,1.09,-.454,"Spare slides");
      await btn("slide:"+specimen);assert.equal((await state()).specimen,specimen);await close();
      await walk(.55,.95);await comparator();
      if(direct){
        for(let j=1;j<=3;j++){
          await onBench("polar",[.685,1.028,-.35]);
          assert.equal((await state()).specimen,(specimen+j)%3);
        }
      }
      await btn("balance");assert.ok(!(await state()).pairReady);
      for(let j=0;j<tilt;j++)await btn("polar+");
      await shot("comparator");await btn("balance");
      assert.ok((await state()).pairReady);await close();
      await p.reload();await enter();await tick(90);
      assert.equal((await state()).request,"transit");assert.ok((await state()).pairReady);
    }else if(!touch||!tow){
      await walk(-.08,1.4);await walk(2.046,1.412);await walk(2.04,-1.478);
      await inspect(1.933,1.532,-2.122,"Survey telescope");
      await btn("aimPin");assert.equal((await state()).az,c.col);assert.equal((await state()).alt,c.row);
      await btn("az+");await btn("sight");assert.ok(!(await state()).sighted);
      await btn("az-");
      await btn("sight");assert.ok((await state()).sighted);
      await shot("moth");await close();
    }
    await walk(2.11,1.52);
    await inspect(3.253,.917,1.416,"Service sheet");await close();
    await walk(2.1,-1.26);
    await inspect(3.07,.95,-1.51,"Glass index");await close();
    const b=c.batch;
    await inspect(3.15,1.465-Math.floor(b/3)*.33,-1.509+(b%3-1)*.443,"Drawer "+letters[b]);
    await shot("drawer");await btn("take");await btn("shut");
    await walk(2.04,.37);
    await inspect(3.2,1.41,.37,"Optical interlock");await btn("fit");
    for(const [i,n] of boardAnswer(c.board).entries())for(let j=0;j<n;j++)await btn("mirror:"+i);
    assert.ok((await state()).aligned);
    await shot("mirrors");await close();
    await walk(2.02,1.77);await walk(.02,1.85);await walk(.02,5.45);
    await tick(220);await shot("projection");
    await inspect(-1.625,1.392,5.43,"Negative reader");
    await btn("load");await btn("filter:"+c.filter);await set("shift",c.shift);
    await btn("develop");
    for(const mark of [2,0,1]){
      await btn("frame:"+c.order.indexOf(mark));await btn("clip");
      assert.equal((await state()).proof,mark===1?c.order.indexOf(1):-1);
    }
    await shot("film");await close();
    assert.ok((await state()).developed);
    await walk(.52,5.85);
    await inspect(1.433,1.25,6.852,"Public wire");await btn("finding:"+c.cause);
    if(path==="master"||transit)await btn("attach");
    if(request==="witness")await btn("statement");
    await close();
    if(tow){
      await walk(-.31,6.21);await inspect(-1.425,1.467,6.89,request?"Find a winter mooring":"Call the tow?");
      if(request){
        const berth=safeBerth(c,await state());
        await btn("berth:"+c.sector);await btn("secure");assert.ok(!(await state()).secured);
        await btn("berth:"+berth);await shot("berth");await btn("secure");
        assert.ok((await state()).secured);await panel("Call the tow?");
      }
      await btn("send:bell");
    }else if(transit){
      assert.ok(!(await state()).sighted);
      await walk(.023,5.388);
      await inspect(1.49,1.723,5.435,"Set the leading lights");
      await btn("sector:"+(c.sector+1)%9);await btn("steady");
      assert.match(await p.locator("#feedback").textContent(),/No overlap/);
      await btn("sector:"+c.sector);await btn("steady");await panel("Hold both lights?");
      assert.match(await p.locator("#body").innerText(),/No report will go out/);
      await btn("send:transit");
    }else{
      await walk(.023,5.388);
      await inspect(1.49,1.723,5.435,"Set the pilot light");
      await btn("sector:"+c.sector);
      await btn("short");await btn("erase");assert.equal((await state()).answer,"");
      for(const n of reply(c))await btn(n==="1"?"long":"short");
      await shot("relay");
      await btn("arm");await panel("Send the beam?");await btn("send:beam");
    }
    await panel("Three accounted for");await shot("transmitted");await close();
    if(transit){
      await inspect(1.433,1.25,6.852,"Public wire");
      assert.match(await p.locator("#body").innerText(),/Unsent draft/);await close();
    }
    await walk(0,8.53);await tick(205);await shot("outside");
    if((await state()).card){
      await inspect(1.127,1.521,9.758,"Private lamp");
      await btn("mount");await shot("plate");
      if(c.privatePlate.reverse)await btn("flipPlate");
      for(let i=0;i<c.privatePlate.turn;i++)await btn("turnPlate");
      assert.ok((await p.locator("#body").innerText()).includes(c.privatePlate.word));
      await shot("message");
      const channel=path==="master"?"tape":path==="witness"||transit?"sheet":"steps";
      await btn("personal:"+channel);await panel("Send this to Nell?");
      await btn("lampBack");assert.equal((await state()).privateLine,null);
      await btn("personal:"+channel);await btn("sendHome:"+channel);
      assert.equal((await state()).privateLine,channel);await close();
    }
    await inspect(0,1.079,9.87,"Take the watch");
    for(const vessel of path==="berth"?["moored","inbound"]:["inbound"]){
      const position=(await state()).position;
      await btn("follow:"+vessel);
      await panel(vessel==="moored"?"Moth at the buoy":tow?"The launch":"Moth");
      assert.equal(await p.locator("#benchMode").textContent(),"Notes");
      await shot(vessel);
      await btn("handle");await close();
      const watch=await state();
      assert.equal(watch.ended,false);
      assert.deepEqual(watch.position,position);
      await inspect(0,1.079,9.87,"Take the watch");
    }
    await btn("finish");assert.ok((await state()).ended);
    assert.equal(ending(c,await state()),{master:6,witness:8,berth:7,tow:0,transit:9}[path]);
    if(transit)assert.match(await p.locator("#body").innerText(),/No report sent/);
    await shot("end");
    const history=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+"-watch-log")).found,key);
    const first=ending(c,await state());
    assert.deepEqual(await history(),[first]);
    if(path==="witness"){
      // Reconsider only the final decisions, without silently changing the
      // caller, evidence, hardware or personal notes.
      await hit(p.locator("details.retrace > summary"));await btn("replay:signal");
      const second=await state();
      assert.equal(second.signal,null);assert.equal(second.request,"witness");
      assert.ok(second.developed&&second.sighted&&second.aligned);
      assert.equal(second.notes,"Watch the notch.");
      await inspect(1.433,1.25,6.852,"Public wire");await btn("finding:3");await close();
      await inspect(1.49,1.723,5.435,"Set the pilot light");
      for(const n of reply(c))await btn(n==="1"?"long":"short");
      await btn("arm");await btn("send:beam");await close();
      await walk(0,8.53);await tick(205);await inspect(0,1.079,9.87,"Take the watch");await btn("finish");
      assert.deepEqual(await history(),[8,1]);
      await hit(p.locator("details.outcomes > summary"));await shot("log");
      await hit(p.locator("details.retrace > summary"));await btn("replay:radio");
      const third=await state();
      assert.equal(third.caller,null);assert.equal(third.request,null);assert.equal(third.finding,null);
      assert.equal(third.seed,seed);assert.ok(third.aligned&&third.developed);
      await use();await panel("Coastal receiver");await btn("call:1");await close();
      await walk(-2.11,1.88);await walk(.01,1.88);await walk(-.31,6.21);
      await inspect(-1.425,1.467,6.89,"Call the tow?");await btn("send:bell");await close();
      await walk(0,8.53);await tick(205);await inspect(0,1.079,9.87,"Take the watch");await btn("finish");
      assert.deepEqual(await history(),[8,1,0]);
      log("Replayed the signal and radio call for two further endings");
    }
    await hit(p.locator('dialog [data-act="new"]'));
    await ready();
    assert.notEqual((await state()).seed,seed);
    assert.notEqual(makeCase((await state()).seed).cause,c.cause);
    assert.ok((await history()).includes(first));
    assert.deepEqual(errors,[]);
    log("Completed and restarted");
  }catch(e){
    console.error(errors,await state().catch(()=>null),(await p.locator("body").innerText()).slice(-630));
    await shot("failed");throw e;
  }finally{await p.close()}
}
try{
  if(process.env.AFTERLIGHT_TEST!=="touch")await play(false,Number(process.env.AFTERLIGHT_SEED||1));
  if(process.env.AFTERLIGHT_TEST!=="desktop")await play(true,Number(process.env.AFTERLIGHT_SEED||2));
}finally{await browser.close()}
