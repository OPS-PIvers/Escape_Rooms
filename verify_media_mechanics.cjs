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
    const click = name => page.getByRole("button", { name, exact:true }).click({timeout:9000});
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
    const early = { ...newGame(27), trayFull:true, seen:["intro","dark"], elapsed:40 };
    const start = s=>ev(s=>window.media.begin(s),s);
    const wheel = async i => {
      const x = await ev(i => {
        const r = window.media.room;
        const bearing = r.parts["wheel-"+i].parent;
        return bearing.getWorldPosition(r.camera.position.clone()).x;
      },i);
      await ev(x => {
        const r = window.media.room;
        r.teleport(x,-5.28,0,-.46);
        r.draw();
        r.examine(innerWidth/2,innerHeight/2);
        r.draw();
      },x);
      assert.equal(await ev(()=>document.querySelector("dialog").dataset.insert),"wheel");
      return x;
    };
    const dragWheel = async (x,arc) => {
      const start = -Math.PI/2 - await getAngle();
      const grip = a => point(x+.243*Math.cos(a),1.08-.243*Math.sin(a),-5.99);
      // The pawl commits at 60° and closes the insert while the last
      // pointer events are in flight. Project the drag on the initial view.
      const path = await Promise.all([0,.3,.6,.75,1].map(v=>grip(start+v*arc)));
      await move(path.shift());
      await page.mouse.down();
      for (const p of path) await move(p);
      await page.mouse.up();
      await ev(()=>{const r=window.media.room; r.refresh(); r.draw();});
    };
    await start(early);
    const x = await wheel(4);
    await shot("wheel");
    const getAngle = () => ev(()=>window.media.room.parts["wheel-4"].parent.rotation.z);
    const initial = await getAngle();
    await dragWheel(x,.4);
    assert.equal(await getAngle(),initial,"unfinished turns spring back");
    await dragWheel(x,1.27);
    assert.equal(await ev(()=>window.media.state().aisle),5);
    assert.notEqual(await getAngle(),initial);
    assert.ok(await ev(()=>window.media.room.pose.shift.every(d=>d===.9)));
    await interact("server");
    await page.keyboard.type("ABC");
    assert.equal(await ev(()=>window.media.room.pose.passwordSize),3);
    await shot("terminal");
    await click("Step back");
    const moved = await wheel(4);
    assert.ok(Math.abs(moved-x-.9)<.001);
    await dragWheel(moved,-1.27);
    assert.equal(await ev(()=>window.media.state().aisle),0);
    const first = await wheel(0);
    await page.mouse.click(...await point(first,1.63,-6.09));
    await wait(()=>window.media.room.pose.label===1);
    await shot("label");
    assert.ok(!(await ev(()=>window.media.state().items.includes("piece-2"))),"finding the piece isn't taking it");
    await click("Take the piece");
    assert.ok(await ev(()=>window.media.state().items.includes("piece-2")));
    await click("Put it in your folder");
    await wait(()=>window.media.room.pose.label===0);
    console.log("The shelf cranks turn, roll both ways and carry the label and its hidden piece.");
    await interact("drawer");
    await interact("drawer");
    assert.equal(await ev(()=>window.media.room.pose.lid),1);
    await shot("tin");
    await click("Close the drawer");
    await wait(()=>window.media.room.pose.drawer===0 && window.media.room.pose.lid===0);
    console.log("The mint tin hinges open and closes with its drawer.");
    await start({...early, items: [0,1,2,3].map(i=>"piece-"+i)});
    await interact("puzzle-table");
    // The pieces lie on the table beside the puzzle. Drag them with the mouse
    // from where they are drawn to the hole they are drawn over.
    const lying = k => ev(k => {
      const r = window.media.room;
      r.draw();
      let mesh;
      r.camera.parent.traverseVisible(o => { if (o.name==="sky-"+k) mesh ??= o; });
      return mesh.parent.parent.getWorldPosition(r.camera.position.clone()).toArray();
    },k);
    const hole = g => ev(async g => {
      const J = await import("./assets/js/media/jigsaw.js");
      const r = window.media.room;
      let face;
      r.camera.parent.traverse(o => { if (o.name==="puzzle-table" && o.geometry?.type==="PlaneGeometry") face = o; });
      const x = -J.BIG.w/2+(J.CORNER_COL+J.GAP_COLS[g]+.5)*J.BIG.w/J.BIG.cols;
      const y = J.BIG.h/2-(J.GAP_ROW+.5)*J.BIG.h/J.BIG.rows;
      return face.localToWorld(r.camera.position.clone().set(x,y,0)).toArray();
    },g);
    const settle = () => ev(() => { const r = window.media.room; for (let i=0;i<4;i++) { r.refresh(); r.draw(); } });
    const place = async (k,g) => {
      const from = await point(...await lying(k)), to = await point(...await hole(g));
      await move(from);
      await page.mouse.down();
      await page.mouse.move(...to,{steps:6});
      await page.mouse.up();
      await settle();
      return ev(k=>window.media.state().placed[k],k);
    };
    const quarter = async k => page.mouse.click(...await point(...await lying(k)));
    assert.equal(await place(0,1),-1,"drag to wrong hole");
    await page.waitForTimeout(1200);
    assert.equal(await place(3,3),-1,"drag before turning");
    await page.waitForTimeout(1200);
    await quarter(3);
    assert.equal(await ev(()=>window.media.state().turned[3]),1,"a click turns a piece");
    assert.equal(await place(3,3),3);
    assert.equal(await place(0,2),2);
    await shot("puzzle");
    // The labelled copy works with the keyboard alone.
    await click("Use buttons instead");
    for (const [k,g,turns] of [[1,1,3],[2,0,2]]) {
      await page.locator('[data-p="'+k+'"]').press("Space");
      for (let n=0;n<turns;n++) await page.locator(".spin-piece").press("Enter");
      await page.locator('[data-g="'+g+'"]').press("Enter");
      assert.equal(await ev(k=>window.media.state().placed[k],k),g);
    }
    await click("Turn the strip over");
    assert.ok(await ev(()=>window.media.state().flipped));
    await click("Back to the puzzle");
    await click("Hide the flat copy");
    await click("Step back");
    console.log("Drag, rotate and keyboard controls fit the actual shapes and reveal the writing.");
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
    const pressPanel = async (x,z,h=.0145) => {
      const a = .55;
      await page.mouse.click(...await point(1.81+h*Math.sin(a)+z*Math.cos(a),
        1.037+h*Math.cos(a)-z*Math.sin(a),-1.184-x));
    };
    const tap = async digit => {
      const n = [..."123456789⌫0✓"].indexOf(digit);
      await pressPanel((438+98*(n%3)+45.5)/3000-.125, (87+86*Math.floor(n/3)+39.5)/3000-.08);
    };
    await tap("3");
    await tap("0");
    await tap("⌫");
    assert.equal(await ev(()=>window.media.room.pose.pin),"3");
    await pressPanel(-.135,.062,.0159); // delete button beside the screen
    assert.equal(await ev(()=>window.media.room.pose.pin),"");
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
    assert.ok(await ev(()=>["page2","pages","page6"].every(i=>window.media.state().items.includes(i))));
    assert.ok((await page.locator(".dairy svg").boundingBox()).height>100);
    await click("Read page 6");
    await click("Put away");
    console.log("The PIN, all five physical sheets and the release survive a reload.");
    await start({...early,items:["page2"],trayFull:false});
    await interact("copier");
    for (const k of "9999✓") await tap(k);
    assert.equal(await ev(()=>window.media.state().released),false);
    for (const k of pin) await tap(k);
    assert.equal(await ev(()=>window.media.room.pose.pin),pin);
    await page.emulateMedia({reducedMotion:"no-preference"});
    await pressPanel(.135,.062,.0159); // green release key
    assert.ok(await ev(()=>window.media.room.pose.feed != null));
    await wait(()=>window.media.room.pose.feed == null);
    assert.equal(await heldPages(),4);
    await page.mouse.click(...await point(1.85,.856,-.69));
    assert.equal(await heldPages(),0);
    await page.emulateMedia({reducedMotion:"reduce"});
    console.log("The timed roller feed deposits four printed pages that can be picked up directly.");
    const s = {...newGame(27), serverIn:true, released:true, seen:["intro","dark"], items:["pages"], elapsed:65};
    Object.assign(s.proof,{open:true, registered:true, handle:true, fitted:true});
    await start(s);
    await maps(false);
    console.log("Floor plan locates rooms, keeps the hidden passage secret and preserves position.");
    await interact("release-1");
    await shot("form");
    await page.keyboard.press("Escape");

    await interact("lab-file-1");
    await shot("pulls");
    const pull = async (n, open = false) => page.mouse.click(...await point(-6.56,.14+.74*(7.5-n)/7,2.854+(open ? .315 : 0)));
    await pull(1,true);
    assert.equal((await proof()).file,0);
    await wait(()=>window.media.room.pose.files[0]===0);
    await pull(5);
    assert.equal((await proof()).file,5);
    await wait(()=>window.media.room.pose.files[4]===1);
    await shot("stock");
    await page.mouse.click(...await point(-6.793,.384,3.046));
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
