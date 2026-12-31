// Work both locks beside the real models and from a phone-sized screen.
// Seed 13 exercises 0, the 9→0 seam, and a missing laptop on each shelf.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const {newGame, makeCase, THEO} = await import("./assets/js/media/case.js");
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH, args:["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({viewport:{width:1210,height:744},reducedMotion:"reduce",hasTouch:true});
    const errors = [];
    page.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
    page.on("console",m=>{if (m.type()==="error") errors.push(m.text().slice(0,400));});
    page.setDefaultTimeout(30000);
    const ev = (fn,arg) => page.evaluate(fn,arg);
    const shot = name => process.env.MEDIA_SNAPSHOTS ?
      page.screenshot({path:process.env.MEDIA_SNAPSHOTS+"/"+name+".png"}) : Promise.resolve();
    const click = name => page.getByRole("button",{name,exact:true}).click();
    const state = () => ev(()=>window.media.state());
    const close = () => page.keyboard.press("Escape");
    const draw = () => ev(()=>{ const r=window.media.room; r.refresh(); r.draw(); });
    const use = async (name,at={}) => {
      await ev(([n,a])=>window.media.interact(n,{},a),[name,at]);
      await draw();
    };
    const insert = async id => {
      await page.waitForSelector('dialog[open][data-insert="'+id+'"]');
      await draw();
    };
    const stand = async (...pos) => {
      await ev(p=>{ const r=window.media.room; r.teleport(...p);r.draw(); },pos);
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
    const play = seed => ({...newGame(seed),elapsed:12,seen:["intro"],limit:1800});
    const seed = 13, c=makeCase(seed), game=play(seed);
    delete game.loans; // resume an older version-2 save
    await page.goto(base+"media.html");
    await ev(s=>localStorage.setItem("media-center-save",JSON.stringify(s)),game);
    await page.reload();
    await wake();
    assert.deepEqual((await state()).loans,[]);
    await use("theo-papers",{x:-5.36});
    assert(!(await state()).items.includes("page1"));
    await close();
    await stand(4.025,-5.6585,Math.PI/2,-.534);
    await insert("loans");
    const rows = c.rows.filter(r => c.out.includes(r.slot) && !r.back && !r.note);
    assert.equal(rows.length,2);
    const line = async k => {
      const y=(420-166-51*(k+.5))/3000;
      return project(4.6801+Math.cos(.15)*y,1.0906,-5.6585-Math.sin(.15)*y);
    };
    const tapLine = async k => page.mouse.click(...await line(k));
    await tapLine(2);
    assert.deepEqual((await state()).loans,[2]);
    await tapLine(2);
    assert.deepEqual((await state()).loans,[]);
    await tapLine(rows[0].k);
    // The typed copy stays out of the way until you ask for it.
    const typed = page.locator("tr button").filter({hasText:rows[1].name});
    const tucked = () => ev(()=>getComputedStyle(document.querySelector(".twin")).clipPath !== "none");
    assert(await tucked());
    await click("Use buttons instead");
    assert(!(await tucked()));
    await typed.click();
    assert.deepEqual((await state()).loans,rows.map(r=>r.k));
    await click("Hide the buttons");
    await draw();
    await shot("loans");
    console.log("The paper and accessible table share two pencil marks.");
    await close();
    await page.reload();
    await wake();
    assert.deepEqual((await state()).loans,rows.map(r=>r.k));
    await stand(3.65,-5.48,Math.PI/2,-.377,true);
    await insert("dials");
    assert.match(await page.locator(".loan-memo").innerText(),new RegExp(THEO));
    await click("Read the sign-out sheet");
    await insert("loans");
    await click("Back to the lock");
    await insert("dials");
    const pull = async (z,y,dy) => {
      const start=await project(4.245,y,z);
      const end=await project(4.245,y+dy,z);
      await page.mouse.move(...start);
      await page.mouse.down();
      await page.mouse.move(...end,{steps:3});
      await page.mouse.up();
    };
    const turn = (i,by) => pull(-5.48+(i-1.5)*.019,.623,.0115*by);
    const tryLock = () => pull(-5.48,.59,-.026);
    await tryLock();
    assert(!(await state()).cartOpen);
    assert.match(await page.locator(".lock-message").innerText(),/shackle/);
    await turn(0,-1);
    assert.equal((await state()).lock[0],9);
    await turn(0,1);
    for (let i=0; i<4; i++) {
      const n = Number(c.cartCode[i]);
      if (n) await turn(i,n>5?n-10:n);
    }
    assert.equal((await state()).lock.join(""),c.cartCode);
    await draw();
    await shot("lock");
    await tryLock();
    await insert("cart");
    assert((await state()).cartOpen);
    const empty = () => ev(()=>Array.from({length:30},(_,i)=>i+1).filter(n=>!window.media.room.parts["cart-device-"+n].visible));
    assert.deepEqual(await empty(),c.out);
    await shot("open");
    // The crank hangs over the top rack: lift it off its hook.
    const crank = () => ev(()=>{
      const r = window.media.room;
      let at = null;
      r.camera.parent.traverseVisible(o=>{
        if (o.name==="lab-crank" && !at) at = o.getWorldPosition(r.camera.position.clone()).toArray();
      });
      return at;
    });
    const hook = await crank();
    await page.mouse.click(...await project(...hook));
    assert((await state()).proof.handle);
    await draw();
    assert.equal(await crank(),null);
    assert(!(await page.locator("dialog[open]").count()));
    console.log("Wrong grip, wraparound, four moving wheels, two real gaps, the crank.");
    await stand(-5.235,9.52,-Math.PI/2,.012);
    await insert("slip");
    await shot("reserved");
    await click("Use the keypad");
    await insert("studyKeys");
    const key = async glyph => {
      const i = [..."123456789⌫0✓"].indexOf(glyph);
      const point = await project(-5.632,1.231-Math.floor(i/3)*.024,9.777-(i%3-1)*.028);
      await page.mouse.click(...point);
    };
    for (const k of "0000✓") await key(k);
    assert(!(await state()).studyOpen);
    await key("8");
    await key("⌫");
    for (const k of c.doorCode) await key(k);
    assert.equal((await page.locator(".keypad-read").innerText()).replaceAll(" ",""),c.doorCode);
    await draw();
    await shot("reader");
    await key("✓");
    assert((await state()).studyOpen);
    await close();
    await use("theo-papers",{x:-5.36});
    assert(!(await state()).items.includes("page1"));
    await use("laptop",{x:-6.14});
    await insert("theo");
    await shot("jobs");
    assert((await page.locator("article").innerText()).includes(c.theoTag));
    await page.mouse.click(...await project(-7.257,.816,10.289)); // Close on the computer
    assert(!(await page.locator("dialog[open]").count()));
    await use("theo-papers",{x:-6.32});
    assert((await state()).items.includes("page1"));
    await insert("poem");
    const over = index => {
      const x=-.0915+.003*index;
      return project(-7.19+Math.sin(.2)*x-Math.cos(.2)*.06,.743,9.71-Math.cos(.2)*x-Math.sin(.2)*.06);
    };
    await page.mouse.move(...await over(42));
    await page.mouse.down();
    await page.mouse.move(...await over(0),{steps:4});
    await page.mouse.up();
    assert.equal(await page.locator(".reader-strip output").innerText(),c.word);
    await draw();
    await shot("reading");
    await close();
    console.log("Reservation, wrong code, corrected keypad, no reach through glass.");
    await use("computer");
    await insert("catalog");
    const query = page.locator("#q");
    await query.fill("ZZZ");
    await page.mouse.click(...await project(-1.21,1.229,-4.0262));
    assert.match(await page.locator("#hits").innerText(),/No results/);
    await query.fill(c.word);
    await page.mouse.click(...await project(-1.21,1.229,-4.0262));
    await insert("catalog");
    await page.mouse.click(...await project(-1,1.16,-4.0262));
    assert.equal((await state()).call,c.book[0]);
    await draw();
    await shot("lookup");
    await close();
    await page.keyboard.press("j");
    await page.waitForSelector("dialog.notes[open]");
    assert.equal(await page.locator(".call-slip b").innerText(),c.book[0]);
    assert.equal(await page.locator(".sample b").innerText(),c.word);
    await close();
    console.log("Reading guide, empty search, touch display and notebook call slip.");
    // Rebuild in place, with both absent devices on the same shelf.
    await ev(s=>window.media.begin(s),play(3));
    await use("cart-lock");
    await page.keyboard.type(makeCase(3).cartCode);
    await page.keyboard.press("Enter");
    await insert("cart");
    assert.deepEqual(await empty(),makeCase(3).out);
    await close();
    await use("lab-crank");
    await click("Take the crank");
    assert((await state()).proof.handle);
    await close();
    await page.setViewportSize({width:360,height:720});
    await ev(s=>window.media.begin(s),play(4));
    await use("clipboard");
    await page.locator("tr button").nth(5).tap();
    assert.deepEqual((await state()).loans,[5]);
    assert(await ev(()=>{const d=document.querySelector("dialog");return d.scrollWidth<=d.clientWidth+1;}));
    await shot("mobile-list");
    await close();
    await use("chromebooks");
    await shot("mobile-lock");
    const phoneCase = makeCase(4);
    for (const [i,n] of [...phoneCase.cartCode].entries()) {
      for (let j=0; j<Number(n); j++) await page.locator('[data-w="'+i+':1"]').tap();
    }
    await click("Pull the lock");
    await draw();
    assert.deepEqual(await empty(),phoneCase.out);
    await click("Take the crank");
    assert((await state()).proof.handle);
    assert.deepEqual(errors,[]);
    console.log("Keyboard, mobile and slots across three different saved cases OK.");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
