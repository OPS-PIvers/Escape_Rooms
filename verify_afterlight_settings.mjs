// Exercise fresh start, an unrestricted-motion watch, responsive inspection
// and the tab fallback with a browser that can read but cannot write a save.
import {createRequire} from "node:module";
import {existsSync} from "node:fs";
import assert from "node:assert/strict";
import {key} from "./assets/js/afterlight/case.js";
const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined),
  args:["--enable-unsafe-swiftshader"]
});
try{
  const p=await browser.newPage({viewport:{width:375,height:768},hasTouch:true,isMobile:true,reducedMotion:"no-preference"});
  p.setDefaultTimeout(60000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,150))});
  const state=()=>p.evaluate(key=>JSON.parse(sessionStorage.getItem(key+"-tab")||localStorage.getItem(key)),key);
  const btn=op=>p.locator('dialog [data-act="'+op+'"]').first().tap();
  const mode=p.locator("#benchMode");
  const close=()=>p.keyboard.press("Escape");
  const begin=()=>p.locator("#start").tap();
  // Hold only the room mesh. The guide and cover must remain usable
  // before the heavy geometry arrives, even on a cold first visit.
  let resume;
  const held=new Promise(resolve=>{resume=resolve});
  await p.route("**/afterlight/station.bin",async route=>{
    await held;
    await route.continue();
  },{times:1});
  await p.goto(url);
  assert.ok(await p.locator("#preparing").isVisible());
  assert.ok(await p.locator("#start").isDisabled());
  await p.locator("#guide").tap();
  assert.ok(await p.locator("#guideText").isVisible());
  assert.ok(await p.locator("#guideText .touchGuide").first().isVisible());
  assert.equal(await p.locator("#guideText .keyGuide").first().isVisible(),false);
  assert.equal(await p.locator("#guideText li").count(),4);
  assert.equal(await p.evaluate(()=>document.activeElement.id),"guideText");
  await close();
  assert.equal(await p.evaluate(()=>document.activeElement.id),"guide");
  await p.locator("#guide").tap();
  await p.locator("#guideClose").tap();
  assert.equal(await p.locator("#guideText").isVisible(),false);
  resume();
  await p.locator("#start:enabled").waitFor();
  assert.equal(await p.locator("#preparing").isVisible(),false);
  console.log("Field guide, download status, keyboard focus and first ready frame passed.");
  await begin();
  const initial=await state();
  assert.equal(initial.reduced,false);
  assert.equal(initial.detail,"auto");
  await p.keyboard.press("e");
  assert.equal(await p.locator("#title").textContent(),"For Kit Ross");
  await mode.tap();
  assert.equal(await p.locator("#sheet").isVisible(),false);
  assert.equal(await p.evaluate(()=>document.activeElement.id),"benchMode");
  await p.setViewportSize({width:844,height:390});
  await close();
  assert.ok(await p.locator("#sheet").isVisible());
  assert.equal(await mode.getAttribute("aria-expanded"),"true");
  await close();
  assert.equal(await p.evaluate(()=>document.activeElement.id),"room");
  await p.keyboard.press("j");
  await btn("tab:Plan");
  assert.ok(await p.locator(".plan").isVisible());
  await p.locator("#bearing").selectOption({label:"Radio"});
  await btn("face");
  const oriented=await state();
  assert.equal(oriented.position.x,initial.position.x);
  assert.equal(oriented.position.z,initial.position.z);
  assert.ok(oriented.position.yaw<-.9);
  await p.keyboard.press("j");
  await btn("tab:Plan");
  await p.locator("#bearing").selectOption({label:"Island bench"});
  await btn("face");
  await p.locator('nav [data-act="pause"]').tap();
  await p.locator("#detail summary").tap();
  for(const detail of ["full","auto","quick"]){
    await btn("detail:"+detail);
    assert.equal((await state()).detail,detail);
    assert.equal(await p.locator('#detail [aria-pressed="true"]').getAttribute("data-act"),"detail:"+detail);
  }
  await btn("mute");
  await btn("motion");
  await btn("close");
  await p.keyboard.down("w");
  await p.waitForFunction(()=>document.querySelector("#room").width<innerWidth*.9);
  await p.keyboard.up("w");
  await p.waitForFunction(()=>document.querySelector("#room").width>=innerWidth);
  const saved=await state();
  assert.ok(saved.muted&&saved.reduced);
  assert.ok(saved.position.z<initial.position.z);
  assert.equal(saved.detail,"quick");
  console.log("Live movement, reduced effects, walking resolution and inspection focus passed.");
  await p.addInitScript(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(this===localStorage)throw new DOMException("Quota exceeded","QuotaExceededError");
      return set.call(this,k,v);
    };
  });
  await p.reload();
  await begin();
  assert.equal((await state()).seed,initial.seed);
  assert.match(await p.locator("#storage").textContent(),/tab only/);
  await p.keyboard.press("j");
  await btn("tab:Notes");
  await p.locator("#notes").fill("Across the Sound");
  await close();
  await p.reload();
  await begin();
  assert.equal((await state()).notes,"Across the Sound");
  await p.locator('nav [data-act="pause"]').tap();
  await btn("restart");
  await Promise.all([p.waitForEvent("framenavigated"),btn("new")]);
  await begin();
  const fresh=await state();
  assert.equal(fresh.notes,"");
  assert.notEqual(fresh.seed,saved.seed);
  assert.equal(fresh.detail,"quick");
  assert.ok(fresh.muted&&fresh.reduced);
  assert.deepEqual(errors,[]);
  console.log("Tab-only notes, reload, fresh evidence and settings persistence passed.");
}finally{await browser.close()}

// Timing policy is tested independently of the browser's machine speed.
import {picture,queue,nativePixels} from "./assets/js/afterlight/resolution.js";
for(const software of [false,true]){
  const frame=picture(software);
  const full=nativePixels(software);
  const motion=software?104000:full;
  for(let i=0;i<55;i++){
    assert.equal(frame("auto",true,false,.17),motion);
    assert.equal(frame("auto",true,true,1.2),motion);
    assert.equal(frame("auto",true,true,.016),motion);
  }
  const history=new Set();
  for(let i=0;i<70;i++)history.add(frame("auto",true,true,.085));
  assert.equal(history.size,software?1:6);
  assert.ok(Math.min(...history)>=(software?104000:460000));
  assert.equal(frame("auto",false,false,.03),full);
  assert.equal(frame("quick",true,true,.17),software?104000:640000);
  assert.equal(frame("full",true,true,.17),full);
  assert.equal(frame("auto",true,true,.019),motion);
}
let busy=true,released=0;
const frames=queue({fenceSync:()=>({}),clientWaitSync:()=>busy?1:2,TIMEOUT_EXPIRED:1,deleteSync(){released++}});
assert.ok(frames.free());frames.submit();
assert.equal(frames.free(),false);
busy=false;assert.ok(frames.free());assert.ok(frames.free());
assert.equal(released,1);
console.log("Adaptive, full and faster walking modes and pending GPU frame checks passed.");
