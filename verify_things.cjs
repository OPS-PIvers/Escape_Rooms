// Things to carry, played by hand in each room: every one can be reached and
// picked up, stays where it is left through a reload, goes back home, and each
// room's puzzle can be done with the keys a student has.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_things.cjs [http://127.0.0.1:8081/] [room ...]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const base = /^http/.test(args[0]) ? args.shift() : "http://127.0.0.1:8081/";

// `from` holds places to start walking from: [x, z] or [x, z, feet]. Behind a
// door that opens during the game there is one on each side.
const rooms = {
  archive: {
    page: "archive.html", hook: "archive", walk: "archiveWalk.js", from: [[0, 1.6]], count: 10,
    async puzzle({ take, put, use, state, hands }) {
      await take("blotter");
      await use("mirror", null);
      await page.waitForSelector("dialog[open]");
      await closeDialog();
      await put([0.64, 0.8, -1.3]);
      const bar = await hands(() => archive.state().seed % 3);
      const pans = await hands(() => archive.scales.sockets.map((k) => [k.id, k.at()]));
      const at = (id) => pans.find(([k]) => k === id)[1];
      await take("bar");
      await put(at("pan-left"));
      let k = 0;
      for (const [id, n] of [["pound1", 1], ["pound2", 2], ["pound4", 4]])
        if ([[1, 2], [1, 4], [2, 4]][bar].includes(n)) {
          await take(id);
          // The pan has moved with the weight already on it.
          const now = await hands((h, id) => archive.scales.sockets.find((s) => s.id === id).at(), "pan-right-" + k++);
          await put(now);
        }
      assert.ok(await hands(() => archive.scales.weighed(archive.state())), "the scales are level");
    },
  },
  lesson: {
    page: "lesson.html", hook: "lesson", walk: "lesson/walk.js", from: [[1.5, 0], [-4.4, -1.6], [-1.3, -2, -2.6]], count: 10,
    // Not there yet when the game begins.
    later: ["key"],
    async puzzle({ take, put, use, state }) {
      await take("twine");
      await use("magnet");
      assert.equal((await state()).tied, true);
      await take("magnet");
      await use(null, [-2.02, -2.6, -1.62]);
      assert.equal((await state()).keyOut, true);
      await put([-1.4, -2.6, -2]);
      await take("key");
      await use("pail");
      assert.equal((await state()).pailOpen, true);
      await page.waitForSelector("dialog[open]", { timeout: 15000 });
      assert.match(await page.textContent("dialog[open]"), /spelling|Ruth/i);
      await closeDialog();
    },
  },
  media: {
    page: "media.html", hook: "media", walk: "media/walk.js", from: [[0, 0], [-7.4, -3.2], [-7, 0.6], [-1, 4]], count: 8,
    async puzzle({ take, put, use, state }) {
      await take("cell1");
      await use("lantern");
      await take("cell2");
      await use("lantern");
      assert.equal((await state()).cells.length, 2);
      await take("lantern");
      await put([-7.42, 0.74, 0.5]);
      const s = await state();
      assert.deepEqual(s.things.lantern, { in: "spot" });
      assert.equal(s.shadowRead, true);
    },
  },
  science_lab: {
    page: "science_lab.html", hook: "afterlight", walk: "afterlight/walk.js", from: [[0, 1.5]], count: 8,
    async puzzle({ take, put, use, state }) {
      const stand = [-3.04, 1.12, -3.03];
      await take("lampA");
      await put(stand);
      assert.ok(!(await state()).boardRead, "lamp A shows nothing");
      await take("lampA");
      await put([-3.425, 0.9, -1.55]);
      await take("lampB");
      await put(stand);
      assert.equal((await state()).boardRead, true);
    },
  },
  second_copy: {
    page: "second_copy.html", hook: "secondCopy", walk: "second_copy/walk.js", from: [[1.9, -16.2]], count: 7,
    async puzzle({ take, put, use, state }) {
      await take("magnet");
      await use("taconite", null);
      await put([2.08, 0.8, -17.12]);
      await take("hematite");
      await use("tile", null);
      await put([1.8, 0.8, -17.11]);
      assert.deepEqual((await state()).streaks, ["hematite"]);
      for (const [k, id] of ["hematite", "taconite", "agate", "limestone"].entries()) {
        await take(id);
        await put([1.9 + ((k - 1.5) * 0.62) / 4, 0.81, -17.352]);
      }
      assert.equal((await state()).rocksSorted, true);
      assert.equal(await page.evaluate(() => secondCopy.hands.outOfPlace().filter((t) => t.where === "set").length), 0, "sorted rocks are in place");
    },
  },
};

let page;
const closeDialog = async () => {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  if (await page.locator("dialog[open]").count()) await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
  await page.waitForTimeout(200);
};

// In the page: where a player can stand, and how to face a thing from there.
async function helpers({ hook, walk, from }) {
  const w = await import("/assets/js/" + walk);
  const { flood } = await import("/assets/js/maker/seats.js");
  const { hands, room, world } = window[hook];
  const step = w.walk ? (p, dx, dz) => w.walk(p, dx, dz, room.pose, new Map()) : (p, dx, dz) => w.move(p, world.motion, dx, dz);
  const cells = from.flatMap(([x, z, feet = 0]) => flood({ step }, { x, z, feet, crouch: false, yaw: 0, pitch: 0 }).map((c) => ({ ...c, feet })));
  const lab = hook === "afterlight";
  const eye = lab ? 1.658 : 1.475;
  const go = (c, yaw, pitch) => (hook === "lesson" ? room.teleport(c.x, c.z, c.feet, yaw, pitch) : room.teleport(c.x, c.z, yaw, pitch));
  const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const { camera } = world ?? room;
  window.T = {
    view: () => camera.matrixWorld.elements.slice(8, 11),
    cells: cells.length,
    // Stand where `ok` holds, looking at `point`.
    async face([x, y, z], ok, reach = 1.9) {
      const near = cells
        .map((c) => ({ c, far: Math.hypot(c.x - x, c.z - z), all: Math.hypot(c.x - x, c.z - z, c.feet + eye - y) }))
        .filter((n) => n.all < reach && n.far > 0.12)
        .sort((a, b) => Math.abs(a.far - 0.75) - Math.abs(b.far - 0.75));
      for (const { c, far } of near.slice(0, 60)) {
        go(c, Math.atan2(x - c.x, -(z - c.z)), Math.max(-1.35, Math.atan2(y - c.feet - eye, far)));
        await wait();
        if (ok()) return true;
      }
      return false;
    },
    async thing(id) {
      const t = hands.things.get(id);
      const at = t.box.getCenter(t.group.position.clone()).clone().applyMatrix4(t.group.matrixWorld);
      return T.face(at.toArray(), () => { const h = hands.pointed(); return h?.thing === id && h.distance < 2; });
    },
    point: (p) => T.face(p, () => { const h = hands.pointed(); return h && h.distance < 2 && Math.hypot(h.point.x - p[0], h.point.y - p[1], h.point.z - p[2]) < 0.12; }),
  };
  return cells.length;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
  for (const [name, r] of Object.entries(rooms)) {
    if (args.length && !args.includes(name)) continue;
    const context = await browser.newContext({ viewport: { width: 640, height: 400 }, reducedMotion: "reduce" });
    page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    // Nothing here reads the picture, so leave out the painting.
    await page.addInitScript(() => {
      for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) WebGL2RenderingContext.prototype[k] = function () {};
    });
    const { hook } = r;
    const enter = async () => {
      await page.waitForFunction((h) => window[h]?.hands, hook, { timeout: 120000 });
      await page.click("#enter:enabled, #start:enabled", { timeout: 90000 });
      await page.waitForTimeout(600);
      if (await page.locator("dialog[open]").count()) await closeDialog();
      assert.ok((await page.evaluate(helpers, { hook, walk: r.walk, from: r.from })) > 20, "room to walk");
    };
    await page.goto(base + r.page);
    await enter();
    const hands = (f, a) => page.evaluate(([f, h, a]) => eval("(" + f + ")")(window[h].hands, a), [String(f), hook, a]);
    const state = () => page.evaluate((h) => JSON.parse(JSON.stringify(window[h].state())), hook);
    const face = async (what) => assert.ok(await page.evaluate((w) => (typeof w === "string" ? T.thing(w) : T.point(w)), what), name + ": no place to stand and see " + what);
    const take = async (id) => {
      await face(id);
      await page.keyboard.press("e");
      await page.waitForTimeout(150);
      assert.equal(await hands((h) => h.held), id, name + ": E picks up " + id);
    };
    const put = async (at) => {
      const id = await hands((h) => h.held);
      // Any of the places it can be reached from will do, as it would for a player.
      const ok = await page.evaluate(([p, h, id]) => T.face(p, () => {
        const hit = window[h].hands.aim();
        return hit && Math.hypot(hit.x - p[0], hit.y - p[1], hit.z - p[2]) < 0.13;
      }), [at, hook, id]);
      assert.ok(ok, name + ": " + id + " can be put at " + at);
      await page.keyboard.press("g");
      await page.waitForTimeout(150);
      assert.equal(await hands((h) => h.held), null, name + ": G puts down " + id);
    };
    const use = async (id, point) => {
      await face(id ?? point);
      await page.keyboard.press("e");
      await page.waitForTimeout(250);
    };

    // Dragging turns the view, and turns a thing held up close instead.
    const view = () => page.evaluate(() => T.view());
    const drag = async () => {
      const was = await view();
      await page.mouse.move(320, 200);
      await page.mouse.down();
      await page.mouse.move(380, 230, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(250);
      return (await view()).some((n, i) => Math.abs(n - was[i]) > 0.02);
    };
    assert.ok(await drag(), name + ": a drag turns the view");

    const audit = await hands((h) => h.audit());
    assert.deepEqual(audit.filter((t) => !t.stands || Math.abs(t.gap) > 0.002).map((t) => t.id), [], name + ": every home is level and clear");
    assert.equal(audit.length, r.count, name + ": number of things");
    assert.equal(await hands((h) => h.outOfPlace().filter((t) => t.where !== "open").length), 0);

    // Each in turn: up, a close look, down wherever you stand, up again, and home.
    for (const { id, home } of audit) {
      if (r.later?.includes(id)) continue;
      await take(id);
      await page.keyboard.press("r");
      assert.ok((await page.textContent("#carry-text")).length > 20, id + " has something to say");
      if (id === audit[0].id) {
        assert.equal(await drag(), false, name + ": a drag turns the thing, not the view");
        if (!(await page.locator("#carry-text").isVisible())) await page.keyboard.press("r");
      }
      await page.keyboard.press("r");
      await page.keyboard.press("g");
      await page.waitForTimeout(120);
      assert.equal(await hands((h) => h.held), null, name + ": " + id + " can be put down where you stand");
      await hands((h, id) => h.send(id, null), id);
      await page.waitForTimeout(200);
      await take(id);
      await put(home);
      assert.equal((await state()).things[id], undefined, name + ": " + id + " goes back to its place");
    }

    // One left out, one in the hand, and both still so after a reload.
    const [a, b] = audit.map((t) => t.id).filter((id) => !r.later?.includes(id));
    await take(a);
    await page.keyboard.press("g");
    await page.waitForTimeout(150);
    await take(b);
    const before = (await state()).things;
    assert.equal(before[b], "held");
    await page.waitForTimeout(400);
    await page.reload();
    await enter();
    assert.deepEqual((await state()).things, before, name + ": the same after a reload");
    assert.equal(await hands((h) => h.held), b);
    const list = (await hands((h) => h.outOfPlace())).map((t) => t.id);
    assert.ok(list.includes(a) || !before[a], "the room knows what is out of place");
    await hands((h, ids) => ids.forEach((id) => h.send(id, null)), [a, b]);

    await page.waitForTimeout(600);
    await r.puzzle({ take, put, use, state, hands });
    assert.deepEqual(errors, [], name);
    console.log("PASS", name, audit.length, "things");
    await context.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
