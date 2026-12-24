// Window cards and report, starting at a solved print queue. Exercise the
// metal pulls with the player's actual ray, then the controls at phone and
// laptop widths. Verify a real save/reload in the middle of the two cuts.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const { newGame, makeCase } = await import("./assets/js/media/case.js");
  const { edition, proofCase } = await import("./assets/js/media/proof.js");
  const { cardKey, emblems } = await import("./assets/js/media/postcard.js");
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:390,height:760},reducedMotion:"reduce",hasTouch:true});
    const errors = [];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{ if (m.type()==="error") errors.push(m.text()); });
    page.on("response",r=>{if (r.status()>=400) errors.push(r.status()+" "+r.url());});
    await page.goto(base+"media.html");
    const ev = (f,arg) => page.evaluate(f,arg);
    const ready = () => page.waitForFunction(()=>window.media?.room,null,{timeout:180000});
    const click = name => page.getByRole("button",{name,exact:true}).click();
    const back = () => click("Step back");
    const state = () => ev(()=>window.media.state());
    const proof = async () => (await state()).proof;
    const fits = async () => assert.ok(await ev(()=>{
      const d=document.querySelector("dialog");
      return d.open && d.scrollWidth <= d.clientWidth+1 &&
        d.getBoundingClientRect().right <= innerWidth+1;
    }), "inspection fits the screen");
    const aim = (x,z,tx,ty,tz,low=false) => ev(async ([x,z,tx,ty,tz,low])=>{
      const r=window.media.room;
      const W = await import("./assets/js/media/walk.js");
      const p={x,z};
      W.shove(p,r.pose);
      if (Math.hypot(x-p.x,z-p.z)>.01) throw Error("Position inside furniture "+JSON.stringify(p));
      const pitch = Math.atan2(ty-W.EYE[low?"crouch":"stand"],Math.hypot(tx-x,tz-z));
      r.teleport(x,z,Math.atan2(tx-x,z-tz),pitch,low);
      r.examine();
    },[x,z,tx,ty,tz,low]);
    const file = n => aim(-6.56,3.94,-6.56,.14+.74*(7.5-n)/7,2.85,true);
    const trim = () => aim(-6.46,3.62,-6.48,.94,2.41);
    const light = () => aim(-7.4,3.16,-8.52,.98,3.16);
    const closed = () => page.waitForFunction(()=>window.media.room.pose.files.every(x=>x===0),null,{timeout:90000});
    const lowered = () => page.waitForFunction(()=>!window.media.room.pose.blade,null,{timeout:90000});
    const cut = async stop => {
      await click("Set guide to "+emblems[stop]);
      await click("Lower the arm");
      await lowered();
    };
    await ready();
    for (const [run,seed] of [26,27,72,73].entries()) {
      const which = run === 1 || run === 2;
      if (run===2) await page.setViewportSize({width:1110,height:690});
      const s = {...newGame(seed),serverIn:true,seen:["intro","dark","queue"],elapsed:70,released:true,
        items:["page6","pages"],trayFull:false};
      // Simulate an existing save from before the cabinet was functional.
      const key = proofCase(makeCase(seed));
      const card = cardKey(seed);
      s.proof={open:true,plate:key.offsets.map(n=>4-n),registered:false,winding:0};
      await ev(s=>window.media.begin(s),s);
      assert.equal((await proof()).cuts,0);
      await file(card.drawer);
      assert.equal((await proof()).file,card.drawer);
      assert.equal(await page.getByText("Take a practice copy",{exact:true}).isVisible(),false);
      await back();
      await closed();
      await light();
      assert.match(await page.locator("output").innerText(),new RegExp("FLAT FILE\\s+0"+card.drawer));
      await back();
      if (!run) for (let n=1;n<=7;n++) {
        await file(n);
        assert.equal((await proof()).file,n);
        await page.waitForFunction(i=>window.media.room.pose.files[i]===1,n-1,{timeout:90000});
        const shift = await ev(i=>window.media.room.parts["lab-file-"+i].position.z,n);
        assert.equal(shift,.315);
        await fits();
        await back();
        await closed();
      }
      await file(1);
      // On a wide screen the drawers themselves are the buttons. Ask for the others.
      const typed = page.getByRole("button",{name:"Use buttons instead",exact:true});
      if (await typed.isVisible()) await typed.click();
      if (card.drawer!==1) await click("Drawer "+card.drawer);
      await click("Take a practice copy");
      assert.ok((await proof()).stock);
      await closed();
      await trim();
      await fits();
      await page.locator("summary").click();
      await fits();
      await page.locator("summary").click();
      const [hat,bell]=card.marks;
      await cut(hat);
      assert.equal((await proof()).cuts,1);
      await cut(hat);
      assert.equal((await proof()).cuts,0);
      assert.equal((await proof()).scraps,1);
      await cut(hat);
      if (!run) {
        await page.reload();
        await ready();
        await page.click("#enter");
        assert.equal((await proof()).cuts,1);
        assert.equal((await state()).seed,seed);
        await trim();
      }
      await cut(bell);
      assert.equal((await proof()).cuts,2);
      assert.ok((await state()).items.includes("page6"));
      await back();
      await light();
      await click("Lay the card over the type");
      await fits();
      await click("Trace this message");
      assert.equal((await proof()).reply,false);
      let position = (await proof()).strip;
      while (position!==card.position) {
        await click(position>card.position?"← Back":"Next →");
        position = (await proof()).strip;
      }
      await click("Trace this message");
      assert.ok((await proof()).reply);
      assert.ok((await state()).seen.includes("secret:reply"));
      await click("Check the films");
      await click("Read the window card");
      await fits();
      await back();
      if (which) await ev(()=>{
        Object.assign(window.media.state().proof,{booth:true,restored:true,verified:true,disposition:"cut"});
      });
      await ev(()=>window.media.interact("note",{},{x:0}));
      await click("Write your answer");
      for (const [key,value] of Object.entries({who:"jess",when:"may",where:"server",plug:"dale",cause:"blink",lift:"theo",k:"varga"}))
        await page.locator('[data-blank="'+key+'"]').selectOption(value);
      assert.ok(await page.locator("#pair").isDisabled());
      await page.check("#give");
      await page.check("#pair");
      await fits();
      await click("Leave the note");
      assert.equal((await state()).over,which?"live":"waiting");
      await click("▷ Play the recording");
      await click("■ Stop");
      await page.locator(".history summary").click();
      assert.match(await page.locator(".history").innerText(), which ? /Both Mics Live/ : /Two O’Clock/);
      await fits();
      const saved = await ev(()=>JSON.parse(localStorage.getItem("media-center-endings")));
      assert.ok(saved.includes(which?"live":"waiting"));
      await click("New case");
      const next=await state();
      assert.notEqual(edition(next.seed),edition(seed));
      assert.equal(next.proof.reply,false);
      assert.equal(next.proof.stock,false);
      console.log("Window card",seed,"fits, survives mistakes, reaches",which?"Both Mics Live":"Two O’Clock");
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
