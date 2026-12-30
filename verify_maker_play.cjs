// Plays the ready-made mission of one room from its link, the way a student
// would: stand by each object, click it, answer the questions in front, work
// the machine on its card with the mouse, read what is inside, and finish.
// Hidden writing is found with the UV light, painted words from their one
// place, tags are hung on the room's own objects and torn pages are put
// together. Wrong answers, hints, the notebook, a reload half way through,
// the plain buttons and the team screen are checked on the way.
//
//   node server.js 8080 &
//   node verify_maker_play.cjs http://localhost:8080/ [archive|lesson|media|science_lab|second_copy] [shots folder] [--quiz]
// --quiz plays the mission made from a pasted quiz of 16 questions instead.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const [base = "http://localhost:8080/", room = "media", shots] = process.argv.slice(2).filter((a) => a !== "--quiz");
const quiz = process.argv.includes("--quiz");

(async () => {
  const { SAMPLES } = await import("./assets/js/maker/samples.js");
  const { clean, pack, solve, isPaint, DEVICES } = await import("./assets/js/maker/mission.js");
  const { fromQuiz } = await import("./assets/js/maker/draft.js");
  const sixteen = Array.from({ length: 16 }, (_, i) => ({ q: `What is ${i} + ${i}?`, o: [`${i * 2 + 1}`, `${i * 2}`, `${i * 2 + 2}`], c: 1, w: `Two ${i}s are ${i * 2}.` }));
  const mission = quiz ? fromQuiz(room + ".html", { questions: sixteen }) : clean(SAMPLES.find((s) => s.mission.room === room + ".html").mission).mission;
  const order = solve(mission).order;
  const link = new URL("play.html#m=" + (await pack(mission)), base).href;

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 680 } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.stack || e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const shot = (name) => shots && page.screenshot({ path: `${shots}/${room}_${name}.png`, timeout: 90000 });
  const begin = async (label) => {
    await page.waitForFunction((l) => document.querySelector("#start .main")?.textContent === l, label, { timeout: 120000 });
    await page.click("#start .main");
    await page.waitForFunction(() => play.mode === "play");
  };
  await page.goto(link);
  assert.equal(await page.textContent("#start h1"), mission.title);
  await begin("Start");

  const card = () => page.locator("dialog[open]");
  const run = () => page.evaluate(() => JSON.parse(JSON.stringify(play.run)));
  // Stands by it and clicks it, as often as it takes: it may still be moving.
  async function press(id, done) {
    assert.ok(await page.evaluate((id) => play.goTo(id), id), id + " has a place to stand");
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(150 + Math.min(i, 4) * 250);
      if (await done()) return true;
      // Again: a step up to a platform lifts the eye.
      await page.evaluate((id) => play.goTo(id), id);
      await page.waitForTimeout(60);
      // Rings are where students aim. The object is behind its ring.
      const ring = i % 2 && (await page.evaluate((id) => {
        const el = play.marks.find((m) => m.thing.id === id)?.el;
        const r = el?.classList.contains("on") && el.getBoundingClientRect();
        return r && [r.x + r.width / 2, r.y + r.height / 2];
      }, id));
      const [x, y] = ring || [683, 340];
      await page.mouse.move(x, y);
      await page.waitForTimeout(80);
      await page.mouse.click(x, y);
      await page.waitForTimeout(250);
      if (await done()) return true;
    }
    return false;
  }
  async function reach(thing) {
    await press(thing.id, () => page.evaluate((id) => document.querySelector("dialog").open || play.run.open.includes(id), thing.id));
    await card().waitFor({ timeout: 9000 }).catch(() => {});
    assert.ok(await card().count(), "clicking " + (thing.spot || thing.id) + " opens its card");
  }
  // ---- A machine, worked with the mouse
  const where = (tip, dx = 0, dy = 0) =>
    page.evaluate(
      ([tip, dx, dy]) => {
        const { bench } = document.querySelector(".hands");
        const tipOf = (o) => (o.traverse((c) => (tip === (c.userData.part?.tip ?? null) ? (o.found = true) : 0)), o.found);
        const i = bench.made.parts.findIndex((o) => ((o.found = false), tipOf(o)));
        return bench.where(i, dx, dy);
      },
      [String(tip), dx, dy],
    );
  const value = () => page.evaluate(() => document.querySelector(".hands").bench.made.value());
  const spin = (x, y) => page.evaluate(([x, y]) => document.querySelector(".hands").bench.point(x, y), [x, y]);
  async function drag(from, ...to) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const p of to) await page.mouse.move(p.x, p.y, { steps: 6 });
    await page.mouse.up();
  }
  const click = async (p) => (await page.mouse.move(p.x, p.y), page.mouse.click(p.x, p.y));
  async function work(lock, good) {
    await page.locator(".hands canvas").waitFor();
    await page.waitForTimeout(350);
    await card().getByRole("button", { name: "Clear" }).click();
    await page.waitForTimeout(350);
    if (lock.kind === "code") {
      const code = good ? lock.answer : lock.answer.replace(/./g, (d) => (d + 1) % 10);
      // The first wheel is turned by pressing above or below, the rest typed.
      const n = (Number(code[0]) - Number((await value())[0]) + 10) % 10;
      for (let i = 0; i < Math.min(n, 10 - n); i++) await click(await where("Wheel 1", 0, n <= 5 ? -0.45 : 0.45));
      await page.keyboard.press("ArrowRight");
      await page.keyboard.type(code.slice(1));
      assert.equal(await value(), code, "the wheels show the code");
    } else if (lock.kind === "arrows") {
      const go = good ? lock.answer : "U".repeat(lock.answer.length);
      const [dx, dy] = { U: [0, 0.6], D: [0, -0.6], L: [-0.6, 0], R: [0.6, 0] }[go[0]];
      const stick = await where("Control stick");
      const mid = await where("Control stick", dx, dy);
      await drag(stick, mid);
      for (const way of go.slice(1)) await click(await where({ U: "Up", D: "Down", L: "Left", R: "Right" }[way]));
      assert.equal(await value(), go, "the stick and the arrows are taken");
    } else if (lock.kind === "switches") {
      for (const [i, [text, on]] of lock.rows.entries()) if (good ? on : i === lock.rows.findIndex((r) => !r[1])) await click(await where(text));
    } else if (lock.kind === "scale") {
      const { balance } = await import("./assets/js/maker/mission.js");
      for (const w of good ? balance(lock) : [Math.min(...lock.weights)]) await click(await where(w));
    } else if (lock.kind === "match") {
      const order = await page.evaluate(() => {
        const { made } = document.querySelector(".hands").bench;
        return made.sockets();
      });
      const goal = lock.pairs.map((p) => p[1]);
      for (const [i, text] of (good ? goal : [...goal.slice(1), goal[0]]).entries()) {
        const [x, y] = order[text];
        const from = await page.evaluate((i) => document.querySelector(".hands").bench.where(1 + i), i);
        await drag(from, await spin(x, y));
      }
    } else if (lock.kind === "clock") {
      const [h, m] = lock.answer.split(":").map(Number);
      const goal = (h % 12) * 60 + (good ? m : (m + 30) % 60);
      // Round and round with the minute hand would take a while.
      await page.locator(".hands canvas").focus();
      // It was left at another time. Bring it to twelve first.
      const [h0, m0] = (await value()).split(":").map(Number);
      for (let i = 0; i < m0 / 5; i++) await page.keyboard.press("ArrowLeft");
      for (let i = 0; i < h0 % 12; i++) await page.keyboard.press("ArrowDown");
      assert.equal(await value(), "12:00");
      for (let i = 0; i < Math.floor(goal / 60); i++) await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(700);
      const t = ((goal % 60) / 60) * Math.PI * 2;
      const at = await page.evaluate(() => document.querySelector(".hands").bench.made.middle);
      const path = [0.34, 0.67, 1].map((k) => [at[0] + Math.sin(t * k) * 0.9, at[1] + Math.cos(t * k) * 0.9]);
      await drag(await spin(at[0], at[1] + 0.9), ...(await Promise.all(path.map((p) => spin(...p)))));
      if (good) assert.equal(await value(), lock.answer);
    } else if (lock.kind === "gauge") {
      const goal = good ? lock.answer : lock.min + lock.step;
      const steps = Math.round((goal - lock.min) / lock.step);
      await page.locator(".hands canvas").focus();
      const before = await value();
      await drag(await where("Needle"), await where("Needle", before > (lock.min + lock.max) / 2 ? -0.9 : 0.9, 0.9));
      assert.notEqual(await value(), before, "the needle follows the hand");
      for (let i = 0, from = Math.round(((await value()) - lock.min) / lock.step); i < Math.abs(steps - from); i++) await page.keyboard.press(steps > from ? "ArrowRight" : "ArrowLeft");
      assert.equal(await value(), goal);
    }
    // The lever itself, or its button.
    if (good) await drag(await where("Pull the lever"), await where("Pull the lever", 0, -0.7));
    else await card().getByRole("button", { name: "Pull the lever" }).click();
  }
  // ---- The same locks with plain buttons
  async function answer(lock, good = true) {
    const pick = (text) => card().locator(".answer").filter({ has: page.getByText(text, { exact: true }) }).first().click();
    if (lock.kind === "code") {
      await card().locator(".digit").first().click();
      await page.keyboard.type(good ? lock.answer : lock.answer.replace(/./g, (d) => (d + 1) % 10));
    } else if (lock.kind === "word") await card().locator(".word").fill(good ? " " + lock.answers[0].toUpperCase() + "! " : "banana");
    else if (lock.kind === "arrows") for (const way of good ? lock.answer : "U".repeat(lock.answer.length)) await card().locator(".way-" + way).click();
    else if (lock.kind === "order") for (const item of good ? lock.items : [...lock.items].reverse()) await pick(item);
    else if (lock.kind === "match") {
      const rights = lock.pairs.map((p) => p[1]);
      for (const r of good ? rights : [...rights.slice(1), rights[0]]) await pick(r);
    } else if (lock.kind === "switches") for (const [text, on] of lock.rows) on && (await pick(text));
    else if (lock.kind === "scale") {
      const { balance } = await import("./assets/js/maker/mission.js");
      for (const w of balance(lock)) await pick(String(w));
    } else if (lock.kind === "clock") {
      const [h, m] = lock.answer.split(":");
      await card().getByLabel("Hour").selectOption(h);
      await card().getByLabel("Minutes").selectOption(m);
    } else if (lock.kind === "gauge") await card().locator(".word").fill(String(lock.answer));
    await card().getByRole("button", { name: /^(Unlock|Use )/ }).click();
  }
  // ---- Tags on the room's own objects
  async function hunt(lock) {
    await card().getByRole("button", { name: "Start looking" }).click();
    await page.waitForFunction(() => play.hunting && !document.querySelector("dialog").open);
    const picks = () => page.evaluate(() => play.run.locks[play.hunting].picks.length);
    const put = async (id, n) => assert.ok(await press(id, async () => (await picks()) === n), "a tag hangs on " + id);
    // One wrong object first, then off again.
    const wrong = lock.ordered ? lock.spots[1] : await page.evaluate((spots) => play.stage.spots.find((s) => s.area === "main" && s.stand && !s.door && !spots.includes(s.id)).id, lock.spots);
    await put(wrong, 1);
    for (const [i, id] of lock.spots.slice(1).entries()) if (id !== wrong) await put(id, i + 2 - (lock.ordered ? 1 : 0));
    if (lock.ordered) await put(lock.spots[0], lock.spots.length);
    await shot("tags");
    await page.click("#hunt-check");
    assert.match(await page.textContent("#hunt-say"), /\d of \d|order/, "a wrong set of tags says so");
    for (let n; (n = await picks()); ) {
      await page.locator("#hunt-tags button").first().click();
      assert.equal(await picks(), n - 1);
    }
    for (const [i, id] of lock.spots.entries()) await put(id, i + 1);
    await page.click("#hunt-check");
    await page.waitForFunction(() => !play.hunting);
  }
  async function mend() {
    // The first piece with the mouse, the others with the keyboard.
    const piece = card().locator(".piece:not(.placed)").first();
    const n = await card().locator(".piece").count();
    assert.ok(n >= 4, "the page is in pieces");
    await piece.focus();
    for (let i = 0; i < n; i++) await page.keyboard.press("Enter");
    await page.waitForFunction(() => !document.querySelector("dialog .torn"));
  }
  const kinds = new Set();
  let reloaded = false,
    buttons = false;
  async function questions(list) {
    for (const [i, q] of list.entries()) {
      if (i === 0) {
        const miss = (q.c + 1) % q.o.length;
        await card().locator(".answer").nth(miss).click();
        assert.equal(await card().locator(".say").textContent(), q.w, "the explanation shows after a miss");
        assert.ok(await card().locator(".answer").nth(miss).isDisabled());
        await shot("choice");
      }
      await card().locator(".answer").nth(q.c).click();
    }
  }
  for (const thing of order) {
    if (isPaint(thing)) {
      if (thing.at.look === "ink") {
        assert.ok(await page.evaluate((id) => play.goTo(id), thing.id));
        await page.waitForTimeout(900);
        assert.ok(!(await run()).open.includes(thing.id), "nothing to read without the UV light");
        await page.keyboard.press("u");
        assert.equal(await page.getAttribute("#uv", "aria-pressed"), "true");
      }
      await page.evaluate((id) => play.goTo(id), thing.id);
      await page.waitForFunction((id) => play.run.open.includes(id), thing.id, { timeout: 9000 }).catch(() => assert.fail(thing.id + " can be read"));
      await shot("found_" + thing.id);
      if (thing.at.look === "ink") await page.keyboard.press("u");
      kinds.add(thing.at.look);
      continue;
    }
    await reach(thing);
    const lock = thing.lock;
    if (lock) {
      const before = await run();
      assert.ok(!before.open.includes(thing.id));
      if (thing.gate) {
        assert.equal(await card().locator("canvas").count(), 0, "the questions come first");
        await questions(thing.gate);
        kinds.add("gate");
      }
      const machine = DEVICES.includes(lock.kind) && (await page.waitForTimeout(100), await card().locator("canvas").count()) > 0;
      if (lock.kind === "choice") await questions(lock.questions);
      else if (lock.kind === "tags") await hunt(lock);
      else {
        const first = lock.kind !== "item" && !kinds.has(lock.kind);
        if (machine) {
          if (first) {
            await work(lock, false);
            await page.waitForFunction(() => document.querySelector("dialog .say")?.textContent, null, { timeout: 9000 });
            assert.match(await card().locator(".say").textContent(), /^Not |cables are right|Too (heavy|light)/, "a wrong answer says so");
            await page.waitForFunction(() => !document.querySelector(".hands .main").disabled);
          }
        } else if (first) {
          await answer(lock, false);
          assert.match(await card().locator(".say").textContent(), /^Not |pairs match/, "a wrong answer says so");
        }
        if (first) {
          assert.ok(!(await run()).open.includes(thing.id));
          await card().getByRole("button", { name: /^Hint$|^Show the answer$/ }).click();
          assert.ok((await card().locator(".hints p").count()) === 1);
          await shot(lock.kind);
          for (const clear of await card().getByRole("button", { name: "Clear" }).all()) await clear.click();
        } else if (lock.kind === "item") await shot("item");
        if (machine && kinds.has(lock.kind) && !buttons) {
          // The same lock without the machine, for anyone who can't work it.
          buttons = true;
          await card().getByRole("button", { name: "Use buttons" }).click();
          assert.equal(await card().locator("canvas").count(), 0);
          await answer(lock);
          await page.evaluate(() => localStorage.setItem("maker-buttons", ""));
        } else if (machine) await work(lock, true);
        else await answer(lock);
      }
      kinds.add(lock.kind);
      if (lock.why && lock.kind !== "choice") await card().getByRole("button", { name: "Open", exact: true }).click();
    }
    await page.waitForFunction((id) => play.run.open.includes(id), thing.id, { timeout: 9000 }).catch(async () => assert.fail(`${thing.id} did not open: ` + (await page.evaluate(() => document.querySelector("dialog").innerText))));
    if (thing.text || thing.gives) {
      await page.waitForFunction(() => document.querySelector("dialog").open && !document.querySelector("dialog .lock"), null, { timeout: 8000 });
      if (thing.torn) {
        await shot("torn");
        await mend();
        kinds.add("torn");
      }
      const words = await card().locator("article").innerText();
      assert.ok(!words.includes("[object"), "the page is words");
      const first = thing.text.split("\n")[0];
      if (first) assert.ok(words.includes(first), "the text of " + thing.id + " is on its card");
      if (thing.gives) assert.ok(words.includes(thing.gives));
      await shot("read_" + thing.id);
      await card().getByRole("button", { name: thing.end ? "Finish" : "Close" }).first().click();
    }
    if (!thing.end) await page.waitForFunction(() => !document.querySelector("dialog").open);
    if (!reloaded && lock) {
      // Close the tab and come back: the same place, with the same things open.
      reloaded = true;
      const kept = await run();
      await page.reload();
      await begin("Keep going");
      const back = await run();
      assert.deepEqual(back.open, kept.open);
      assert.equal(await page.textContent("#count"), `${kept.open.length} of ${mission.things.length} found`);
      await page.click("#notes");
      assert.equal(await card().locator(".entry").count(), order.slice(0, kept.open.length).filter((t) => t.text || (t.lock && t.lock.kind !== "item")).length);
      await page.keyboard.press("Escape");
      await page.click("#help");
      assert.match(await card().innerText(), /Hint/);
      await shot("hint");
      await page.keyboard.press("Escape");
      await page.click("#pause");
      await shot("menu");
      await page.keyboard.press("Escape");
    }
  }
  await page.waitForFunction(() => document.querySelector("dialog.done")?.open, null, { timeout: 8000 });
  await shot("end");
  const end = await card().innerText();
  assert.ok(end.includes(mission.ending.split("\n")[0]), "the teacher's ending shows");
  const code = await card().locator(".code").textContent();
  const { readScoreCode } = await import("./assets/js/kit/scoreCode.js");
  const read = readScoreCode(code);
  assert.equal(read.room, "play.html");
  assert.ok(read.finished && read.wrong === 0 && read.fixed > 0 && read.right + read.fixed === read.answers.length, JSON.stringify(read));
  // Nothing but playing again puts the score code away: not Escape, not a reload.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  assert.equal(await card().locator(".code").textContent(), code);
  await page.reload();
  await begin("See my score");
  assert.equal(await card().locator(".code").textContent(), code);
  await card().getByRole("button", { name: "Play again" }).click();
  await card().getByRole("button", { name: "Erase my score" }).click();
  assert.equal((await run()).open.length, 0);

  // A team of two: each clue is one player's to read.
  await page.goto("about:blank");
  await page.goto(link);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: "Player 2" }).click();
  await begin("Start");
  const plainClue = order.find((t) => !t.lock && !isPaint(t));
  if (plainClue) {
    await reach(plainClue);
    assert.match(await card().innerText(), /Only Player 1 can read this one/);
    await shot("team");
  }

  // A damaged link says so.
  await page.goto("about:blank");
  await page.goto(new URL("play.html#m=abc123", base).href);
  await page.waitForFunction(() => /damaged/.test(document.querySelector("#start").innerText));
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`${mission.title}: played through ${order.length} things, ${[...kinds].join(", ")}. OK`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
