// The physical shelf, the bookmark, a draw and the thirteenth ending.
// Run against the same local server as verify_media_mechanics.cjs.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const {newGame, makeCase} = await import("./assets/js/media/case.js");
  const {game436, move, socket} = await import("./assets/js/media/draw.js");
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH, args:["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({viewport:{width:1210,height:744},reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if (m.type()==="error") errors.push(m.text().slice(0,500));});
    page.setDefaultTimeout(90000);
    const ev = (fn,arg) => page.evaluate(fn,arg);
    const shot = name => process.env.MEDIA_SNAPSHOTS ?
      page.screenshot({path:process.env.MEDIA_SNAPSHOTS+"/"+name+".png"}) : Promise.resolve();
    const click = name => page.getByRole("button",{name,exact:true}).click();
    const state = () => ev(()=>window.media.state());
    const close = () => page.keyboard.press("Escape");
    const redraw = () => ev(()=>{ const r=window.media.room; r.refresh(); r.draw(); });
    const use = async (name,p={},at={}) => {
      await ev(([n,p,a])=>window.media.interact(n,p,a),[name,p,at]);
      await redraw();
    };
    const stand = async (x,z,yaw,pitch,crouch=false) => {
      await ev(p=>{const r=window.media.room; r.teleport(...p);r.draw();},[x,z,yaw,pitch,crouch]);
      await page.keyboard.press("e");
    };
    const project = (x,y,z) => ev(p=>{
      const r = window.media.room;
      const v = r.camera.position.clone().set(...p).project(r.camera);
      const px = (1+v.x)*innerWidth/2, py = (1-v.y)*innerHeight/2;
      const hit = document.elementFromPoint(px,py);
      if (!hit?.matches(".rig-hit-area")) throw Error("Covered: "+p+" at "+[px,py]+" by "+hit?.outerHTML.slice(0,120));
      return [px,py];
    },[x,y,z]);
    const wake = async () => {
      await page.waitForFunction(()=>window.media?.room,null,{timeout:180000});
      await page.locator("#enter").click();
      await page.waitForFunction(()=>window.media.state()?.seen.includes("intro"));
    };
    const seed = 27, c=makeCase(seed), game=game436(seed);
    const s = {...newGame(seed),elapsed:13,seen:["intro","dark"],aisle:5,limit:1800};
    // A version-2 save from before the lunch game.
    delete s.gameOpen;
    delete s.gameMove;
    delete s.leftGame;
    await page.goto(base+"media.html");
    await ev(s=>localStorage.setItem("media-center-save",JSON.stringify(s)),s);
    await page.reload();
    await wake();
    assert.equal((await state()).gameMove,-1);
    await stand(.42,-7.55,-Math.PI/2,-.348);
    await page.waitForSelector('dialog[data-insert="spines"][open]');
    await redraw();
    const pos = c.books.findIndex(([call])=>call===c.book[0]);
    const binding = i => ev(async i=>{
      const T = await import("./assets/vendor/three.module.min.js");
      const book = window.media.room.parts["history-"+i];
      const box = new T.Box3().setFromObject(book), centre = box.getCenter(new T.Vector3());
      return [box.max.x,centre.y,centre.z];
    },i);
    const reach = async i => project(...await binding(i));
    await shot("shelf");
    await page.mouse.move(...await reach(2));
    await page.waitForFunction(()=>window.media.room.pose.pulls[2]===1);
    await page.mouse.click(...await reach(2));
    assert.match(await page.locator("article").innerText(),/due-date/);
    assert.ok((await state()).limit <= 1740);
    await click("Back to the shelf");
    await redraw();
    await page.locator('[data-b="'+pos+'"]').focus();
    await page.waitForFunction(i=>window.media.room.pose.pulls[i]===1,pos);
    await shot("spine");
    await page.mouse.click(...await reach(pos));
    assert.ok((await state()).items.includes("envelope"));
    await redraw();
    assert.ok(await ev(i=>!window.media.room.parts["history-"+i].visible,pos));
    await close();
    await use("range-5",{x:.1,z:-7.5},{aisle:5});
    await shot("gap");
    await close();
    console.log("Scrolled shelf, actual wrong and right spines, old save and missing volume OK.");

    await stand(3.5,4.54,-.19,-.622,true);
    await page.waitForSelector("dialog.lunch[open]");
    assert.equal(await page.locator("[data-square]:enabled").count(),0);
    await close();
    await stand(2.867,1.587,3.03,-.614);
    await page.waitForSelector('dialog[data-insert="bookmark"][open]');
    await redraw();
    await shot("bookmark");
    await page.mouse.click(...await project(2.913,1.035,2.204));
    assert.ok((await state()).items.includes("magnet"));
    await close();
    await stand(3.5,4.54,-.19,-.622,true);
    await page.waitForSelector("dialog.lunch[open]");
    await redraw();
    const cell = result => [...game].findIndex((_,i)=>move(game,i)===result);
    const disk = result => {
      const p = socket(cell(result));
      return project(3.38+p.x,.437,3.92+p.z);
    };
    assert.equal(await page.locator("[data-square]:enabled").count(),3);
    await page.mouse.click(...await disk("loss"));
    assert.match(await page.locator(".lunch-result").innerText(),/leaves Jess/);
    await page.locator('[data-square="'+cell("win")+'"]').press("Enter");
    assert.match(await page.locator(".lunch-result").innerText(),/streak ends/);
    assert.ok(!(await state()).gameOpen);
    await shot("lunch");
    const magnet = await project(3.158,.442,4.028);
    const drag = async target => {
      await page.mouse.move(...magnet);
      await page.mouse.down();
      await page.mouse.move(...target,{steps:5});
      await page.mouse.up();
    };
    await drag(await project(3.57,.437,3.81));
    assert.ok(!(await state()).gameOpen);
    await drag(await disk("draw"));
    await page.waitForSelector('dialog[data-insert="scorebook"][open]');
    await redraw();
    assert.equal((await state()).gameMove,cell("draw"));
    assert.ok(await ev(()=>window.media.room.pose.game===1));
    await shot("inside");
    await page.mouse.click(...await project(3.259,.363,3.966));
    assert.ok((await state()).items.includes("challenge"));
    await close();
    await page.reload();
    await wake();
    assert.equal((await state()).gameMove,cell("draw"));
    assert.equal((await state()).seen.filter(v=>v==="secret:game").length,1);
    await use("game-chest");
    await shot("empty");
    await close();
    console.log("Scorecard appears only after a legal draw, real clasp drag and reload OK.");

    await use("note");
    await click("Write your answer");
    assert.equal(await page.locator("#challenge").count(),0);
    await close();
    await use("server");
    await page.locator("#pw").fill(c.nickname);
    await page.locator("#pw").press("Enter");
    await close();
    assert.ok((await state()).serverIn);
    const signed = await state();
    await page.setViewportSize({width:320,height:600});
    const begin = state=>ev(s=>window.media.begin(s),state);
    await begin({...signed,items:[...signed.items,"page6"],proof:{...signed.proof,reply:true}});
    await use("note");
    await click("Write your answer");
    for (const [key,value] of Object.entries({who:"jess",when:"may",where:"server",plug:"dale",cause:"blink",lift:"theo",k:"varga"}))
      await page.locator('[data-blank="'+key+'"]').selectOption(value);
    await page.locator("#give").check();
    await page.locator("#pair").check();
    await page.locator("#challenge").check();
    assert.ok(!await page.locator("#give").isChecked());
    assert.ok(!await page.locator("#pair").isChecked());
    await page.locator("#give").check();
    assert.ok(!await page.locator("#challenge").isChecked());
    await page.locator("#challenge").check();
    await click("Leave the note");
    assert.equal((await state()).over,"draw");
    assert.equal(await page.locator("#title").innerText(),"Your Move");
    assert.match(await page.locator("article").innerText(),/436 ties/);
    await shot("ending-phone");
    await click("Try this case again");
    await click("Begin");
    assert.equal((await state()).gameOpen,false);
    assert.ok(!await ev(()=>window.media.state().items.includes("magnet")));
    assert.deepEqual(await ev(()=>JSON.parse(localStorage.getItem("media-center-endings"))),["draw"]);
    await begin({...newGame(seed),seen:["intro","dark"],items:["magnet"]});
    await use("game-chest");
    await shot("lunch-phone");
    assert.ok(await ev(()=>{const d=document.querySelector("dialog");return d.scrollWidth<=d.clientWidth+1;}));
    await page.locator('[data-square="'+cell("draw")+'"]').click();
    await click("Take the challenge card");
    assert.ok((await state()).items.includes("challenge"));
    assert.deepEqual(errors,[]);
    console.log("Phone controls, challenge report, ending 13, replay reset and ending history OK.");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
