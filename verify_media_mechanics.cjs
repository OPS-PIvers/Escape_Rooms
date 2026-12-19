// Operate the exposed models with the mouse. Coordinates come from projecting
// the hardware in the 3D camera, so a displaced control fails this check.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const { newGame } = await import("./assets/js/media/case.js");
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH, args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1110, height: 690 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0,500)); });
    const ev = (fn,arg) => page.evaluate(fn,arg);
    const wait = fn => page.waitForFunction(fn, null, {timeout: 90000});
    const click = name => page.getByRole("button", { name, exact:true }).click();
    const shot = name => process.env.MEDIA_SNAPSHOTS
      ? page.screenshot({path: process.env.MEDIA_SNAPSHOTS + "/" + name + ".png", timeout:90000})
      : Promise.resolve();
    const proof = () => ev(() => window.media.state().proof);
    const move = p => page.mouse.move(...p);
    const point = (x,y,z) => ev(([x,y,z]) => {
      const r = window.media.room;
      const p = r.camera.position.clone().set(x,y,z).project(r.camera);
      const px = (p.x+1)*innerWidth/2, py = (1-p.y)*innerHeight/2;
      const surface = document.elementFromPoint(px,py);
      if (!surface?.matches(".rig-hit-area")) {
        throw Error("Cannot reach " + [x,y,z] + " at " + [px,py] + " over " + surface?.outerHTML.slice(0,160));
      }
      return [px,py];
    },[x,y,z]);
    const interact = name => ev(name => {
      const m = window.media;
      m.interact(name,{}, {x:-7});
      m.room.refresh();
      m.room.draw();
    },name);
    const maps = async visible => {
      const you = await ev(() => window.media.room.player);
      await page.keyboard.press("f");
      await page.waitForSelector("dialog.directory[open]");
      assert.equal(await page.locator("[data-place=booth]").count(), visible ? 1 : 0);
      assert.equal(await page.locator(".map-you").getAttribute("transform"), "translate("+you.x+" "+you.z+")");
      await page.locator("#place").selectOption("class");
      assert.match(await page.locator(".directions").innerText(),/display/);
      await page.locator("[data-place=office]").click();
      assert.equal(await page.locator("#place").inputValue(),"office");
      assert.match(await page.locator(".directions").innerText(),/glass/);
      assert.ok(await ev(() => {
        const d = document.querySelector("dialog");
        return d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right <= innerWidth+1;
      }));
      await shot("directory"+(visible?"-phone":""));
      await click("Back to notebook");
      await click("Floor plan");
      await click("Close map");
      assert.deepEqual(await ev(() => window.media.room.player),you);
    };
    await page.goto(base+"media.html");
    await page.waitForFunction(()=>window.media?.room,null,{timeout:180000});
    const early = { ...newGame(27), seen:["intro"], elapsed:40 };
    const start = s=>ev(s=>window.media.begin(s),s);
    const heldPages = () => ev(() => {
      const r = window.media.room;
      r.draw();
      let pages = 0;
      r.camera.parent.traverseVisible(o => {
        if (o.name==="tray" && o.geometry?.attributes.color) pages++;
      });
      return pages;
    });
    await start(early);
    // A player who knows the PIN can release the job with page one still
    // in the tray. The animation may be skipped. The pages must survive.
    assert.equal(await heldPages(),1);
    await interact("copier");
    const pin = await ev(()=>window.media.case().pin);
    await page.keyboard.type(pin);
    assert.equal(await ev(()=>window.media.room.pose.pin),pin);
    await shot("pin");
    await page.keyboard.press("Enter");
    assert.equal(await heldPages(),5);
    await shot("paper");
    await click("Leave in the tray");
    assert.ok(await ev(()=>window.media.state().trayFull));
    await page.reload();
    await wait(()=>window.media?.room);
    await page.click("#enter");
    await wait(()=>window.media.state()?.released);
    assert.equal(await heldPages(),5);
    await interact("copier");
    await click("Take the pages");
    assert.equal(await heldPages(),0);
    assert.ok(await ev(()=>["page1","pages","page6"].every(i=>window.media.state().items.includes(i))));
    assert.ok((await page.locator(".dairy svg").boundingBox()).height>100);
    await click("Read page 6");
    await click("Put away");
    console.log("The PIN, all five physical sheets and the release survive a reload.");
    await start({...early,items:["page1"],trayFull:false});
    await interact("copier");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.keyboard.type(pin);
    await page.keyboard.press("Enter");
    assert.ok(await ev(()=>window.media.room.pose.feed != null));
    await wait(()=>window.media.room.pose.feed == null);
    assert.equal(await heldPages(),4);
    await page.mouse.click(...await point(1.85,.856,-.69));
    assert.equal(await heldPages(),0);
    await page.emulateMedia({reducedMotion:"reduce"});
    console.log("The timed roller feed deposits four printed pages that can be picked up directly.");
    const s = {...newGame(27), serverIn:true, released:true, seen:["intro"], items:["pages"], elapsed:65};
    Object.assign(s.proof,{open:true, registered:true, handle:true, fitted:true});
    await start(s);
    await maps(false);
    console.log("Floor plan locates rooms, keeps the hidden passage secret and preserves position.");

    await interact("lab-file-1");
    await shot("pulls");
    const pull = async (n, open = false) => page.mouse.click(...await point(-6.56,.14+.74*(7.5-n)/7,2.854+(open ? .315 : 0)));
    await pull(1,true);
    assert.equal((await proof()).file,0);
    await wait(()=>window.media.room.pose.files[0]===0);
    await pull(5);
    assert.equal((await proof()).file,5);
    await click("Take a practice copy");
    await wait(()=>window.media.room.pose.files.every(v=>!v));
    assert.ok((await proof()).stock);
    console.log("Physical drawer pulls close, select and release the practice copy.");

    await interact("lab-trimmer");
    const guide = i => point(-6.469-.042*i,.949,2.41);
    async function slide(from,to) {
      await move(await guide(from));
      await page.mouse.down();
      await page.mouse.move(...await guide(to),{steps:4});
      await page.mouse.up();
      assert.equal(await page.locator("input[aria-label='Paper guide']").inputValue(),String(to));
      await page.waitForFunction(i=>window.media.room.pose.guide===i,to);
    }
    await shot("cut");
    await slide(2,0);
    await slide(0,2);
    const lower = async () => {
      await page.mouse.click(...await point(-6.24,1.066,2.53));
      await wait(()=>!window.media.room.pose.blade);
    };
    await lower();
    assert.equal((await proof()).cuts,1);
    await slide(2,3);
    await lower();
    assert.equal((await proof()).cuts,2);
    await click("Step back");
    console.log("The metal guide, rule, arm and both cuts agree.");

    await interact("lab-shelf");
    await shot("drive");
    const knob = a => point(-8.56-.105*Math.cos(a),1.21-.105*Math.sin(a),4.85);
    const turn = async (start,dir) => {
      await move(await knob(start*Math.PI/2));
      await page.mouse.down();
      for (let i=1; i<=8; i++) await move(await knob((start+dir*i/8)*Math.PI/2));
      await page.mouse.up();
    };
    await turn(1,-1);
    assert.equal((await proof()).resets,1);
    await turn(1,1);
    assert.equal((await proof()).winding,1);
    await turn(2,-1);
    assert.equal((await proof()).winding,2);
    await page.getByRole("button",{name:"↶ Left"}).press("Enter");
    assert.equal((await proof()).winding,3);
    await turn(0,1);
    assert.ok((await proof()).booth);
    await wait(()=>window.media.room.pose.booth===1);
    console.log("Drag and keyboard turns share the ratchet and actually move the bookcase.");
    await page.setViewportSize({width:320,height:600});
    await maps(true);
    assert.deepEqual(errors,[]);
    console.log("The newly revealed booth appears in the phone directory.");
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode = 1; });
