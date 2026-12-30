// Plays the ready-made mission of one room from its link, the way a student
// would: stand by each object, click it, work the lock on its card, read what
// is inside, and finish. Wrong answers, hints, the notebook, a reload half
// way through and the team screen are checked on the way.
//
//   node server.js 8080 &
//   node verify_maker_play.cjs http://localhost:8080/ [archive|lesson|media|science_lab|second_copy] [shots folder]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const [base = "http://localhost:8080/", room = "media", shots] = process.argv.slice(2);

(async () => {
  const { SAMPLES } = await import("./assets/js/maker/samples.js");
  const { clean, pack, solve } = await import("./assets/js/maker/mission.js");
  const mission = clean(SAMPLES.find((s) => s.mission.room === room + ".html").mission).mission;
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
  async function reach(thing) {
    assert.ok(await page.evaluate((id) => play.goTo(id), thing.id), thing.id + " has a place to stand");
    // The object may still be moving into place, so try more than once.
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(150 + i * 250);
      if (await page.evaluate(() => document.querySelector("dialog").open)) break;
      await page.mouse.click(683, 340);
      await page.waitForTimeout(250);
      const opened = await page.evaluate((id) => document.querySelector("dialog").open || play.run.open.includes(id), thing.id);
      if (opened) break;
    }
    await card().waitFor({ timeout: 9000 }).catch(() => {});
    assert.ok(await card().count(), "clicking " + (thing.spot || thing.id) + " opens its card");
  }
  async function answer(lock, good = true) {
    if (lock.kind === "code") {
      const code = good ? lock.answer : lock.answer.replace(/./g, (d) => (d + 1) % 10);
      await card().locator(".digit").first().click();
      await page.keyboard.type(code);
    } else if (lock.kind === "word") await card().locator(".word").fill(good ? " " + lock.answers[0].toUpperCase() + "! " : "banana");
    else if (lock.kind === "arrows") for (const way of good ? lock.answer : "U".repeat(lock.answer.length)) await card().locator(".way-" + way).click();
    else if (lock.kind === "order") for (const item of good ? lock.items : [...lock.items].reverse()) await card().locator(".answer", { hasText: item }).first().click();
    else if (lock.kind === "match") {
      const rights = lock.pairs.map((p) => p[1]);
      for (const r of good ? rights : [...rights.slice(1), rights[0]]) await card().locator(".pairs .answers:last-child .answer").filter({ has: page.getByText(r, { exact: true }) }).click();
    }
    await card().getByRole("button", { name: /^(Unlock|Use )/ }).click();
  }
  const kinds = new Set();
  let reloaded = false;
  for (const thing of order) {
    await reach(thing);
    const lock = thing.lock;
    if (lock) {
      const before = await run();
      assert.ok(!before.open.includes(thing.id));
      if (lock.kind === "choice") {
        for (const [i, q] of lock.questions.entries()) {
          if (i === 0) {
            await card().locator(".answer").nth((q.c + 1) % q.o.length).click();
            assert.equal(await card().locator(".say").textContent(), q.w, "the explanation shows after a miss");
            assert.ok(await card().locator(".answer").nth((q.c + 1) % q.o.length).isDisabled());
            await shot("choice");
          }
          await card().locator(".answer").nth(q.c).click();
        }
      } else {
        if (lock.kind !== "item" && !kinds.has(lock.kind)) {
          await answer(lock, false);
          assert.match(await card().locator(".say").textContent(), /^Not |pairs match/, "a wrong answer says so");
          assert.ok(!(await run()).open.includes(thing.id));
          await card().getByRole("button", { name: /^Hint$|^Show the answer$/ }).click();
          assert.ok((await card().locator(".hints p").count()) === 1);
          await shot(lock.kind);
          for (const clear of await card().getByRole("button", { name: "Clear" }).all()) await clear.click();
        } else if (lock.kind === "item") await shot("item");
        await answer(lock);
      }
      kinds.add(lock.kind);
      if (lock.why && lock.kind !== "choice") await card().getByRole("button", { name: "Open", exact: true }).click();
    }
    await page.waitForFunction((id) => play.run.open.includes(id), thing.id, { timeout: 5000 }).catch(async () => assert.fail(`${thing.id} did not open: ` + (await page.evaluate(() => document.querySelector("dialog").innerText))));
    if (thing.text || thing.gives) {
      await page.waitForFunction(() => document.querySelector("dialog").open && !document.querySelector("dialog .lock"), null, { timeout: 8000 });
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
  await reach(order.find((t) => !t.lock));
  assert.match(await card().innerText(), /Only Player 1 can read this one/);
  await shot("team");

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
