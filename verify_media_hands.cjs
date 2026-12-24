// Search the room by hand, the way a player with a mouse does: every place a
// jigsaw piece can hide is opened by clicking the thing itself, the bracelet
// is turned by dragging it, and the work order is read off the old server.
// The clicks land wherever the model is drawn, so a prop that has moved out
// of view or behind its card fails here.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_media_hands.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const { newGame, makeCase } = await import("./assets/js/media/case.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 720 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 400)));
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const shot = (name) => process.env.MEDIA_SNAPSHOTS
      ? page.screenshot({ path: process.env.MEDIA_SNAPSHOTS + "/" + name + ".png" }) : Promise.resolve();
    const click = (name) => page.getByRole("button", { name, exact: true }).click();
    const settle = () => ev(() => { const r = window.media.room; for (let i = 0; i < 6; i++) { r.refresh(); r.draw(); } });
    const use = async (name, point = {}, at = {}) => {
      await ev(([n, p, a]) => window.media.interact(n, p, { crouch: false, aisle: null, ...a }), [name, point, at]);
      await settle();
    };
    // A point where one of these things is drawn, clear of the card and of
    // anything in front of it, nearest its middle.
    const spot = (names) => ev(async (names) => {
      const T = await import("./assets/vendor/three.module.min.js");
      const r = window.media.room, hits = [];
      r.camera.parent.updateMatrixWorld(true);
      r.camera.parent.traverseVisible((o) => {
        if (!o.isMesh || !names.includes(o.name)) return;
        const box = new T.Box3().setFromObject(o), v = new T.Vector3();
        let x0 = 9e9, y0 = 9e9, x1 = -9e9, y1 = -9e9;
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(r.camera);
          const x = (1 + v.x) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2;
          [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
        }
        for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
          const x = x0 + (x1 - x0) * i / 8, y = y0 + (y1 - y0) * j / 8;
          if (document.elementFromPoint(x, y)?.matches(".rig-hit-area")) hits.push([x, y, Math.hypot(i - 4, j - 4)]);
        }
      });
      return hits.sort((a, b) => a[2] - b[2]).find(([x, y]) => names.includes(r.inspectHit({ clientX: x, clientY: y })))?.slice(0, 2) ?? null;
    }, names);
    const tap = async (...names) => {
      const at = await spot(names);
      if (!at) await shot("hand-missed");
      assert.ok(at, names.join(" or ") + " can be clicked in “" + await page.locator("#title").innerText() + "”");
      await page.mouse.click(...at);
      await settle();
    };
    const items = () => ev(() => window.media.state().items);

    await page.goto(base + "media.html");
    await page.waitForFunction(() => window.media?.room, null, { timeout: 120000 });
    const start = (seed, more = {}) => ev((s) => window.media.begin(s), { ...newGame(seed), seen: ["intro", "began", "dark"], trayFull: false, elapsed: 60, ...more });

    // Each hiding place, in a case that uses it.
    const open = {
      games: async () => { await use("wordsmith-lid"); await tap("wordsmith-lid", "wordsmith"); },
      fiction: async () => { await use("novel-lighthouse"); await tap("novel-lighthouse"); },
      yearbooks: async () => { await use("yearbook-2002"); await tap("yearbook-2002"); },
      lid: async () => { await use("jigsaw-lid"); await tap("jigsaw-lid", "jigsaw-liner"); await tap("jigsaw-lid", "jigsaw-liner"); },
    };
    for (const [seed, where] of [[2, "lid"], [4, "games"], [6, "fiction"], [1, "yearbooks"]]) {
      const k = makeCase(seed).pieces.findIndex((p) => p.where === where);
      assert.ok(k > 0, "case " + seed + " hides a piece in " + where);
      await start(seed);
      await open[where]();
      await shot("hand-" + where);
      assert.ok(!(await items()).includes("piece-" + k), "seeing it isn't taking it");
      await tap("sky-piece");
      assert.ok((await items()).includes("piece-" + k), "the piece from " + where);
      await click(where === "lid" ? "Back to the puzzle" : "Put it in your folder");
      // It isn't there twice.
      await open[where]();
      assert.equal(await spot(["sky-piece"]), null, "nothing left in " + where);
      await page.keyboard.press("Escape");
      console.log(where + ": opens to a click and gives up its piece once");
    }

    // The reel's piece, off the hub.
    await start(27, { serverIn: true, items: ["envelope", "piece-0"], proof: { ...newGame(27).proof, open: true, registered: true, handle: true, fitted: true, winding: 4, booth: true, splice: [], restored: true } });
    await use("booth-deck");
    await tap("sky-piece");
    assert.ok((await items()).includes("piece-3"), "the reel's piece");
    await click("Put it in your folder");

    // The bracelet turns with the hand and turns over.
    await use("server", {}, { aisle: 5 });
    await start(27, { aisle: 5, items: ["envelope", "bracelet", "piece-0"] });
    await use("server", {}, { aisle: 5 });
    await tap("work-order");
    assert.match(await page.locator("article").innerText(), /LIBSRV01/);
    await click("Back to the server");
    await click("Look at the bracelet");
    const box = await page.locator(".bracelet-hand").boundingBox();
    const [cx, cy, r] = [box.x + box.width / 2, box.y + box.height / 2, Math.min(box.width, box.height) * .36];
    await page.mouse.move(cx + r, cy);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(cx + r * Math.cos(i * Math.PI / 16), cy + r * Math.sin(i * Math.PI / 16));
    await page.mouse.up();
    assert.equal(await ev(() => window.media.state().bracelet.turn), 2, "a quarter turn by hand");
    await click("Turn it over");
    assert.ok(await ev(() => window.media.state().bracelet.over));
    await shot("hand-bracelet");
    await click("Back to the server");
    console.log("The reel's piece peels off, the work order reads, and the bracelet turns with the mouse.");

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
