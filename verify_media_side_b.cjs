// Exercise Side B on top of a resolved server login. The original browser
// walkthrough covers the login itself and the four original endings.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({viewport:{width:390,height:760}, reducedMotion:"reduce"});
    const errors = [], audio = new Set();
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => {
      if (!r.ok() && r.status() !== 304) errors.push(r.status()+" "+r.url());
      if (r.url().includes("/tape/")) audio.add(r.url().split("/").pop());
    });
    await page.goto(base + "media.html");
    await page.waitForFunction(() => window.media?.room, null, {timeout:180000});
    const ev = (fn, a) => page.evaluate(fn,a);
    const { proofCase, timeline, records, dispositionNames } = await import("./assets/js/media/proof.js");
    const { makeCase, newGame } = await import("./assets/js/media/case.js");
    const state = () => ev(() => window.media.state().proof);
    const title = () => ev(() => document.querySelector("#title")?.textContent);
    const close = () => ev(() => document.querySelector("dialog").close());
    const click = label => ev(l => {
      const btn = [...document.querySelectorAll("article button")].find(b => b.textContent === l);
      if (!btn || btn.disabled) throw Error("Unusable button " + l + " on " + document.querySelector("#title").textContent);
      btn.click();
    },label);
    const use = id => ev(n => window.media.interact(n,{x:0,y:1,z:0},{x:-7,z:3.2}),id);
    const aim = (x,z,yaw,pitch) => ev(async args => {
      const r = window.media.room;
      const { shove } = await import("./assets/js/media/walk.js");
      const p = {x:args[0],z:args[1]};
      shove(p,r.pose);
      if (Math.hypot(p.x-args[0],p.z-args[1]) > .01) throw Error("Blocked camera position " + args);
      r.teleport(...args);
      r.examine();
    },[x,z,yaw,pitch]);
    const type = digits => ev(d => {
      for (const k of d+"✓") document.querySelector('[data-k="'+k+'"]').click();
    }, digits);
    const noOverflow = async () => assert.ok(await ev(() => {
      const d = document.querySelector("dialog");
      return d.scrollWidth <= d.clientWidth+1;
    }), "dialog fits phone width");
    for (const seed of [0,1]) {
      const c = makeCase(seed), key = proofCase(c);
      const s = {...newGame(seed), seen:["intro","dark"], serverIn:false};
      await ev(s => window.media.begin(s), s);
      await aim(-4.55,4.73,-Math.PI/2,.06);
      assert.equal(await title(),"Print lab");
      assert.match(await ev(() => document.querySelector("article").textContent),/Nobody has written the code/);
      await close();
      await ev(() => window.media.state().serverIn = true);
      await aim(-4.55,4.73,-Math.PI/2,.06);
      await type("0000");
      assert.ok(!(await state()).open);
      await type(key.code);
      await page.waitForFunction(() => window.media.room.pose.lab === 1,null,{timeout:120000});
      await aim(-7.4,3.16,-Math.PI/2,-.42);
      assert.equal(await title(),"The last proof");
      await noOverflow();
      for (const [i, ink] of ["Cyan","Magenta","Yellow"].entries()) {
        for (let j=key.offsets[i];j<4;j++) await click("↻ "+ink);
      }
      assert.ok((await state()).registered);
      await close();
      // Ms. Varga locks the crank up with the chargers. The socket says so.
      await aim(-7.85,4.08,-2.44,-.24);
      assert.equal(await title(),"A square socket");
      await noOverflow();
      await close();
      await ev(() => window.media.state().cartOpen = true);
      await use("cart-lock");
      assert.equal(await title(),"Inside the cart");
      await noOverflow();
      await click("Take the crank");
      await aim(-7.85,4.08,-2.44,-.24);
      assert.equal(await title(),"A perfect fit");
      await click("Fit the crank");
      const turn = dir => click(dir<0 ? "↶ Left":"Right ↷");
      await turn(-key.winds[0]);
      assert.equal((await state()).winding,0);
      for (const dir of key.winds) for (let j=0;j<Math.abs(dir);j++) await turn(dir);
      assert.ok((await state()).booth);
      await page.waitForFunction(() => window.media.room.pose.booth === 1,null,{timeout:120000});
      await aim(-7.12,7.06,-Math.PI/2,-.17);
      assert.equal(await title(),"Three loose cuts");
      await noOverflow();
      for (const letter of "ABC") await click("▷ "+letter);
      const letters = timeline(key).map(id => "ABC"[key.order.indexOf(id)]);
      for (const l of [...letters].reverse()) await click("Splice "+l);
      await click("Play assembly");
      assert.ok(!(await state()).restored);
      await page.waitForFunction(() => /Playing/.test(document.querySelector(".transport small").textContent),null,{timeout:45000});
      await click("■ Stop");
      for (let i=0;i<3;i++) await click("Undo splice");
      for (const l of letters) await click("Splice "+l);
      await click("Play assembly");
      assert.ok((await state()).restored);
      await page.waitForFunction(() => /Playing/.test(document.querySelector(".transport small").textContent),null,{timeout:45000});
      const seconds = await ev(() => parseInt(document.querySelector(".transport small").textContent.match(/\d+/)[0]));
      assert.ok(seconds >= 17, "The player hears their three splices before the program");
      await noOverflow();
      const save = await ev(() => JSON.parse(localStorage.getItem("media-center-save")));
      assert.ok(save.proof.restored && save.proof.booth);
      await close();
      for (const [kind,option,tail,give] of [
        ["sealed",0,false,false], ["both",0,false,true], ["air",1,false,false],
        ["overrun",1,true,false], ["edit",2,false,false], ["credits",2,false,true],
      ]) {
        await ev(s => window.media.begin(s), {...save, seen:[...save.seen,"queue"], items: give ? ["page6"] : []});
        if (kind === "credits") {
          for (let i = 0; i < 3; i++) {
            // Stand in each side aisle, clear of both the table and chairs.
            await aim([5.37,8.27,11.17][i],-5.9,Math.PI/2,-.667);
            assert.match(await title(), /file$/);
            await close();
          }
          await aim(8.18,-7.46,0,0);
          await click("Check the radio releases");
          const index = records(c).findIndex(r => r.match);
          const file = n => ev(i => document.querySelectorAll(".transfer")[i].click(), n);
          await file((index+1)%3);
          assert.ok(!(await state()).verified);
          await file(index);
          assert.ok((await state()).verified);
          await close();
        }
        await use("booth-deck");
        if (tail) await click("Listen past the leader");
        await click(Object.values(dispositionNames)[option]);
        await use("note");
        await click("Write your answer");
        await noOverflow();
        await ev(g => {
          const answers = {who:"jess",when:"may",where:"server",plug:"dale",cause:"blink",lift:"theo",k:"varga"};
          for (const [key,value] of Object.entries(answers)) {
            const box = document.querySelector('[data-blank="'+key+'"]');
            box.value = value;
            if (box.value !== value) throw Error("No answer "+value+" for "+key);
            box.dispatchEvent(new Event("change"));
          }
          if (g) document.querySelector("#give").click();
        },give);
        await click("Leave the note");
        assert.equal(await ev(() => window.media.state().over),kind);
      }
      console.log("Side B edition",key.variant,"passed all six outcomes");
    }
    assert.equal(audio.size,7,"all seven local recordings requested");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
