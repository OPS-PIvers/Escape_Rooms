// Check the actual microscope canvas and pointer handling independently
// of the room renderer. The complete walk also tests the physical wheel.
import {createRequire} from "node:module";
import {existsSync} from "node:fs";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined)});
try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  // Leave the game itself on its cover while exercising the instrument.
  await p.route("**/afterlight/world.js",route=>route.fulfill({
    contentType:"text/javascript",body:"export function world(){return new Promise(()=>{});}"
  }));
  await p.goto(url);
  await p.evaluate(async()=>{
    const {panels}=await import("./assets/js/afterlight/panels.js");
    const {makeCase,newWatch,codes}=await import("./assets/js/afterlight/case.js");
    const no=()=>{};
    const c=makeCase(37),s=newWatch(37);
    const ui=panels({s,c,invalidate:no,release:no,save:no,restart:no,rewind:no,toast:no,complete:no,focus:no,
      book:{found:[]},audio:{play:no,flashes:no}});
    document.addEventListener("click",e=>{
      const b=e.target.closest("button[data-act]");
      if(b)ui.act(b.dataset.act);
    });
    ui.open("scope");
    window.experiment={s,c,ui,codes};
  });
  const glass=p.locator("#micrograph");
  assert.match(await glass.getAttribute("aria-label"),/dry glass/);
  await p.evaluate(()=>{const {s,ui}=window.experiment;s.matched=true;ui.open("scope")});
  await p.locator('[data-act="record"]').tap();
  assert.match(await p.locator("#feedback").textContent(),/blurred/);
  const cdp=await p.context().newCDPSession(p);
  const box=await glass.boundingBox();
  const focus=await p.evaluate(()=>window.experiment.c.focus);
  const x=box.x+box.width/2,y=box.y+box.height*.76;
  for(const [type,d] of [["touchStart",0],["touchMove",-focus*14],["touchEnd",0]])
    await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y:y+d,id:1}]});
  await p.waitForFunction(()=>window.experiment.s.focus===window.experiment.c.focus);
  assert.match(await glass.getAttribute("aria-label"),/In focus/);
  await p.locator("#benchMode").tap();
  await p.locator("#ocular").waitFor({timeout:3000});
  await p.locator("#benchMode").tap();
  await p.locator('[data-act="record"]').tap();
  assert.ok(await p.evaluate(()=>window.experiment.s.read));
  // A mouse or keyboard must still open and close the same view once.
  const mode=p.locator("#benchMode");
  await mode.click();
  assert.equal(await mode.getAttribute("aria-expanded"),"false");
  await mode.press("Space");
  assert.equal(await mode.getAttribute("aria-expanded"),"true");
  const cases=await p.evaluate(async()=>{
    const {underLens,pits}=await import("./assets/js/afterlight/eyepiece.js");
    const {s,c,codes}=window.experiment;
    const field=document.querySelector("#micrograph"),g=field.getContext("2d");
    const images=new Set();
    for(let batch=0;batch<6;batch++)for(const inverted of [true,false]){
      const test={...c,batch,inverted};
      underLens(test,s,field);
      const order=[...codes[batch]];
      if(inverted)order.reverse();
      if(!field.ariaLabel.includes(order.join(", "))||!field.ariaLabel.includes(inverted?"right":"left"))
        throw Error("Accessible reading differs from the slide");
      // Locate the centres in the rendered field, including the half-turn
      // of the chip and the small angle of the eyepiece.
      const a=(inverted?Math.PI:0)-.115;
      for(const [x,y] of pits(test)){
        const u=400+6.04*(x*Math.cos(a)+y*Math.sin(a));
        const v=400+6.04*(x*Math.sin(a)-y*Math.cos(a));
        const centre=g.getImageData(u,v,1,1).data;
        const rim=g.getImageData(u-17,v,1,1).data;
        if(rim[0]+rim[1]>centre[0]+centre[1])throw Error("Missing dark wall of a pit");
      }
      images.add(field.toDataURL());
    }
    return images.size;
  });
  assert.equal(cases,12);
  assert.deepEqual(errors,[]);
  console.log("All 12 flint images, dark pit edges, descriptions, live inset and touch focusing passed.");
}finally{await browser.close()}
