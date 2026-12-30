// Walk on the shipped set using normal game controls. A seed is installed
// only on the first visit. No injected camera, items, solutions or progress.
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {mkdirSync,existsSync} from "node:fs";
import {newWatch,boardAnswer,makeCase,reply,key,letters,ending,safeBerth,drift,onAir,weak} from "./assets/js/afterlight/case.js";
import {aimAt} from "./assets/js/afterlight/horizon.js";
import {readLesson,lessonKey} from "./assets/js/archiveQuiz.js";
// AFTERLIGHT_TEST=lesson walks the desktop route with a Layered teacher
// lesson: every check card is answered, one of them wrongly first.
const lessonData={config:{mode:"layered",minutes:60,title:"Optics review"},questions:Array.from({length:12},(_,i)=>({t:"Light",q:"Question "+(i+1)+": which is right?",o:["Right "+(i+1),"Wrong A","Wrong B","Wrong C"],c:0,w:"Remember rule "+(i+1)+"."}))};
const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const output=process.env.AFTERLIGHT_SHOTS;
if(output)mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined),args:["--enable-unsafe-swiftshader"]});
async function play(touch,seed,withLesson=false){
  const store=withLesson?lessonKey(readLesson(lessonData),"afterlight-lesson-"):key;
  const page=withLesson?url+"?data="+encodeURIComponent(Buffer.from(JSON.stringify(lessonData)).toString("base64")):url;
  let cardsAnswered=0,wrongGiven=false;
  const path=process.env.AFTERLIGHT_ROUTE||(touch?"berth":"master");
  const request=path==="berth"?"berth":path==="witness"?"witness":null;
  const tow=path==="berth"||path==="tow";
  const viewport=touch?{width:390,height:844}:{width:960,height:614};
  const p=await browser.newPage({viewport,reducedMotion:"reduce",isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(15000);
  const prefix=withLesson?"lesson":touch?"touch":"desktop";
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,250))});
  const cdp=touch?await p.context().newCDPSession(p):null;
  const tick=n=>p.clock.fastForward(Math.max(1,Math.round(n)));
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),store);
  const log=t=>console.log(prefix,t);
  const shot=async name=>{
    if(!output)return;
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:output+"/"+prefix+"-"+name+".png"});
  };
  const hit=async l=>touch?l.tap():l.click();
  const btn=async action=>{
    await hit(p.locator(`dialog [data-act="${action}"]:visible`).first());
    await tick(28);
  };
  const close=()=>btn("close");
  // Answer any check cards in the way: wait for the answers, then set the
  // dial to the figure beside the right one. The first card is missed once.
  async function cards(){
    while(await p.locator("dialog[open] .dial").count()){
      await tick(3100);
      const figures=await p.locator(".check-a li").evaluateAll(items=>items.map(li=>[li.querySelector("b").textContent,li.querySelector("span").textContent]));
      assert.equal(figures.length,4,"card answers shown");
      if(!cardsAnswered)await shot("card");
      const right=figures.find(([,text])=>text.startsWith("Right"))[0];
      if(!wrongGiven){
        wrongGiven=true;
        const wrong=figures.find(([,text])=>!text.startsWith("Right"))[0];
        await hit(p.locator(`dialog [data-act="figure:${wrong}"]`));await tick(60);
        // The teacher's explanation comes first, then a different question.
        assert.match(await p.locator(".why-text").textContent(),/^Remember rule/);
        assert.match(await p.locator(".why-cost").textContent(),/closer to the reef/);
        await shot("why");
        await btn("why-next");
        // A rushed guess locks the dial for ten seconds.
        await tick(10500);
        continue;
      }
      await hit(p.locator(`dialog [data-act="figure:${right}"]`));
      cardsAnswered++;
      await tick(950);
    }
  }
  async function panel(title){
    if(withLesson)await cards();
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
    const gain=(touch?2.46:2.18)/Math.max(355,Math.min(viewport.width,viewport.height));
    const dx=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))/gain,dy=(a.pitch-pitch)/gain;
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
    await p.addInitScript(([k,s])=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(s))},[store,{...newWatch(seed),reduced:true}]);
    await p.goto(page);await hit(p.locator("#start"));await tick(53);
    const c=makeCase(seed);
    await shot("intro");await use();await panel("For Kit Ross");await close();
    // The pause menu's Look row saves the shared invert setting (kit/look.js).
    if(!touch){
      await p.keyboard.press("Escape");await tick(28);
      await btn("look:invert");
      assert.equal(await p.evaluate(()=>localStorage.getItem("escape-rooms-invert-look")),"1");
      await btn("look:normal");await close();
    }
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
    await p.reload();await hit(p.locator("#start"));await tick(100);
    assert.equal((await state()).notes,"Watch the notch.");
    await walk(-2.17,.89);await walk(-2.12,-1.88);
    await inspect(-1.49,1.122,-2.623,"Tide recorder");await close();
    await walk(-2.05,-.32);
    await inspect(-3.235,.917,-.68,"Band plan");await close();
    await inspect(-3.14,1.256,-.083,"Coastal receiver");
    // Somebody else answers on a weak channel first, and it costs a minute.
    const other=c.signals.find(v=>weak.includes(v.id)&&v.id!=="moth");
    await set("dial",other.dial);const before=(await state()).elapsed;
    await btn("hail");assert.ok((await state()).elapsed-before>59,"a wrong call costs a minute");
    assert.equal((await state()).caller,null);assert.ok((await state()).tried.includes(other.id));
    assert.equal(await p.locator('dialog [data-act^="call:"], dialog [data-act="hail"]').count(),0,"nothing more to ask her");
    await set("dial",c.freq);assert.equal(onAir(c,c.freq).id,"moth");
    await btn("hail");await btn(touch?"call:1":"call:0");await shot("call");
    if(request){
      await btn("callPage:last");await btn("ask:"+request);await panel("Use the reserve cell?");
      await btn("returnRadio");assert.equal((await state()).request,null);await btn("callPage:last");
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
      await panel("Locker photograph");await close();
      await inspect(-2.108,1.472,2.722,"Staff lockers");
      for(let i=0;i<3;i++)for(let n=1;n<c.lock[i];n++)await btn("wheel:"+i);
      await btn("unlock");await tick(230);await shot("locker");
      await inspect(-2.109,1.29,2.918,"Master reel");await close();
      await walk(-2.07,-.39);
      await inspect(-3.209,1.301,-1.189,"Reel recorder");await btn("play");await close();
      assert.ok((await state()).played);
      await walk(-2.03,1.38);
      await walk(-.08,1.4);await walk(2.046,1.412);await walk(2.04,-1.478);
      await inspect(1.933,1.532,-2.122,"Survey telescope");
      // Point it by hand: wide first, then close, one step at a time.
      const point=async i=>{
        for(const [power,step] of [[0,.05],[1,.022]]){
          await btn("power:"+power);
          const now=await state(),want=aimAt(c,i,drift(now));
          const [nx,ny]=[0,1].map(k=>Math.round((want[k]-now.aim[k])/step));
          for(let n=0;n<Math.abs(nx);n++)await btn(`pan:${Math.sign(nx)},0`);
          for(let n=0;n<Math.abs(ny);n++)await btn(`pan:0,${Math.sign(ny)}`);
        }
      };
      const lamp=id=>c.lamps.findIndex(v=>v.id===id);
      await point(lamp("buoy"));await btn("sight");assert.ok(!(await state()).sighted);
      assert.ok((await state()).logged.includes(lamp("buoy")));
      await shot("buoy");
      await point(lamp("moth"));await btn("sight");assert.ok((await state()).sighted);
      await shot("moth");await close();
    }
    await walk(2.11,1.52);
    await inspect(3.253,.917,1.416,"Service sheet");await close();
    if(path==="master"){
      // The viewer has no front sheet until Iona's glasses are held in it.
      await inspect(3.1285,1.105,1.99,"Strain viewer");
      assert.equal(await p.locator("#analyser").count(),0);await close();
      await walk(2.04,-1.478);await inspect(1.980,1.616,-2.41,"Dark glasses");await close();
      assert.ok((await state()).shades);
      await walk(2.11,1.52);await inspect(3.1285,1.105,1.99,"Strain viewer");
      assert.ok(!(await state()).seen.includes("polar"),"uncrossed glass proves nothing");
      await set("analyser",6);await shot("strain");await close();
      assert.ok((await state()).seen.includes("polar"));
    }
    await walk(2.1,-1.26);
    await inspect(3.07,.95,-1.51,"Glass index");await close();
    const b=c.batch;
    await inspect(3.15,1.465-Math.floor(b/3)*.33,-1.509+(b%3-1)*.443,"Drawer "+letters[b]);
    await btn("take");await btn("shut");
    await walk(2.04,.37);
    await inspect(3.2,1.41,.37,"Optical interlock");await btn("fit");
    for(const [i,n] of boardAnswer(c.board).entries())for(let j=0;j<n;j++)await btn("mirror:"+i);
    assert.ok((await state()).aligned);
    await shot("mirrors");await close();
    await walk(2.02,1.77);
    if(path==="master"){
      await walk(1.02,2.2);
      await inspect(1.03,1.62,3.34,"Key press");await shot("keypress");await close();
      await inspect(1.065,1.02,3.35,"Key day sheet");await shot("register");await close();
    }
    await walk(.02,1.85);await walk(.02,5.45);
    await tick(220);await shot("projection");
    await inspect(-1.625,1.392,5.43,"Negative reader");
    await btn("load");await btn("filter:"+c.filter);await set("shift",c.shift);
    await btn("develop");
    // Any frame can be clipped. Only the report finds out if it was the wrong one.
    for(const time of [0,3,c.fault]){
      await btn("frame:"+c.order.indexOf(time));await btn("clip");
      assert.equal((await state()).proof,c.order.indexOf(time));
    }
    await shot("film");await close();
    assert.ok((await state()).developed);
    await walk(.52,5.85);
    await inspect(1.433,1.25,6.852,"Public wire");await btn("finding:"+c.cause);
    if(path==="master"){
      await btn("exhibit:"+[1,0,0][c.cause]);assert.equal(ending(c,{...await state(),signal:"beam"}),9);
      await btn("exhibit:"+c.cause);assert.equal((await state()).exhibit,c.cause);
      await shot("wire");await btn("wirePage:also");await btn("attach");
    }
    if(request==="witness"){await btn("wirePage:also");await btn("statement")}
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
    }else{
      await walk(.023,5.388);
      await inspect(1.49,1.723,5.435,"Signal lamp");
      // Straight back instead of last flash first: she can't trust it.
      await btn("sector:"+c.sector);
      for(const n of c.pulse)await btn(n==="1"?"long":"short");
      await btn("arm");await panel("Signal lamp");
      assert.equal((await state()).signal,null);
      for(let i=0;i<6;i++)await btn("erase");
      await btn("sector:"+c.sector);
      for(const n of reply(c))await btn(n==="1"?"long":"short");
      await btn("arm");await panel("Hold the beam?");await btn("send:beam");
      if(withLesson){
        assert.equal(await p.locator("#title").textContent(),"Final transmission");
        await cards();
      }
    }
    await panel("Three accounted for");await close();
    await walk(0,8.53);await tick(205);await shot("outside");
    await inspect(0,.95,9.76,"Take the watch");
    await btn("finish");assert.ok((await state()).ended);
    // The last view of the Sound, with the letter read over it. It can be skipped.
    assert.equal(await p.locator("dialog").evaluate(el=>el.open),false);
    assert.ok(await p.locator("#farewell").isVisible());
    await tick(2500);await shot("farewell");
    if(touch)await p.locator("#farewell").tap();else await p.keyboard.press("Escape");
    await tick(60);assert.ok(await p.locator("dialog").evaluate(el=>el.open),"the page after the letter");
    assert.equal(ending(c,await state()),{master:6,witness:8,berth:7,tow:0}[path]);
    await shot("end");
    if(withLesson){
      assert.equal(await p.locator(".lesson-report").count(),1,"lesson report on the ending");
      const q=(await state()).quiz;
      assert.ok(cardsAnswered>=7,"cards answered: "+cardsAnswered);
      assert.equal(q.missed.filter(m=>!q.results[m.q]?.right).length,0,"missed cards put right");
      assert.ok((await state()).limit<3600,"a wrong answer brought the reef closer");
      log(cardsAnswered+" check cards answered");
    }
    await hit(p.locator('dialog [data-act="new"]'));
    await p.waitForSelector("#start:enabled");
    assert.notEqual((await state()).seed,seed);
    assert.deepEqual(errors,[]);
    log("Completed and restarted");
  }catch(e){
    console.error(errors,await state().catch(()=>null),(await p.locator("body").innerText()).slice(-630));
    await shot("failed");throw e;
  }finally{await p.close()}
}
try{
  const only=process.env.AFTERLIGHT_TEST;
  if(!only||only==="desktop")await play(false,Number(process.env.AFTERLIGHT_SEED||1));
  if(!only||only==="touch")await play(true,Number(process.env.AFTERLIGHT_SEED||2));
  if(!only||only==="lesson")await play(false,Number(process.env.AFTERLIGHT_SEED||3),true);
}finally{await browser.close()}
