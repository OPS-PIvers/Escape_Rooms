// Supper was planned. The snow was not. Follow the desk exhibit before
// examining the optional erased question, then check both notebook and dawn.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const { slate } = await import("./assets/js/lesson/supper.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport: { width: 1060, height: 720 }, reducedMotion: "reduce" });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 300));
    });
    const shot = async (label) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + "supper-" + label + ".jpg", quality: 93 });
    };
    const click = (name) => p.getByRole("button", { name, exact: true }).click({ timeout: 18000 });
    const note = () => p.locator("dialog article").innerText();
    const use = (key) => p.evaluate((k) => lesson.interact(k, {}, { eye: 1.6, z: 0, torch: lesson.room.torch }), key);
    const seen = (id) => p.evaluate((key) => lesson.state().seen.includes(key), id);
    const close = () => p.click("#close");
    const align = async (pos, name) => {
      await p.evaluate((a) => lesson.room.teleport(...a), pos);
      await p.locator("#focus").filter({ hasText: name }).waitFor({ timeout: 17000 });
    };
    const slatePose = [2.25, -1.81, 0.2, -0.16, -0.115];
    await p.goto(base + "classroom.html");
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await click("Enter Room 4");
    assert.match(await note(), /pack up Room 4/);
    assert.match(await note(), /seventeen/);
    assert.match(await note(), /We’ll come for you at first light/);
    await shot("intro");
    await click("Begin");
    await use("door");
    assert.match(await note(), /knob turns freely.*drift/i);
    assert.doesNotMatch(await note(), /will arrive|locked|engine/i);
    await close();
    // Neither the board nor the ghost is required for the main lead.
    await use("papers");
    assert.match(await note(), /14 keepsakes/);
    assert.match(await note(), /2 pieces of mail/);
    await shot("remarks");
    await click("Add to notebook");
    await close();
    await use("roll-book");
    assert.equal(await p.locator("td .absent").count(), 2);
    const desks = await p.evaluate(() => lesson.case().absent.map((id) => lesson.case().deskOf(id)));
    await shot("register");
    await close();
    for (const [i, k] of desks.entries()) {
      await use("lid-" + k);
      await use("lid-" + k);
      assert.match(await note(), i ? /lemons/ : /puzzle globe/);
      await shot(i ? "lemon" : "postcard");
      await click("Close the lid");
    }
    assert(!(await seen("board")));
    await align(slatePose, "Read board");
    await shot("slate");
    await p.keyboard.press("e");
    await p.locator(".chalk").waitFor();
    const text = await note();
    for (const item of [slate.greeting, slate.date, ...slate.bus, ...slate.supper]) assert(text.includes(item), item);
    assert(!text.includes(slate.erased));
    assert(!(await seen("ghost")));
    await shot("board");
    await click("Add to notebook");
    await click("Step back");
    await use("coat");
    await click("Take the flashlight");
    await p.keyboard.press("f");
    assert(!(await p.evaluate(() => lesson.room.torch)));
    await align(slatePose, "Read board");
    await p.keyboard.press("e");
    await click("Angle the flashlight across the slate");
    assert((await note()).includes(slate.erased));
    assert(await seen("secret:ghost"));
    await shot("answer");
    await click("Step back");
    await p.locator("#focus").filter({ hasText: "Read board" }).waitFor();
    await shot("lit");
    await p.keyboard.press("e");
    await p.locator(".rubbed-out").waitFor();
    await click("Step back");
    await p.click("#notes");
    await click("The blackboard");
    assert((await note()).includes(slate.erased));
    await close();
    assert.equal(await p.evaluate(() => lesson.state().seen.filter((id) => id === "secret:ghost").length), 1);
    await p.setViewportSize({ width: 375, height: 730 });
    for (const key of ["chalkboard", "papers", "bulletin", "rules"]) {
      await use(key);
      assert(await p.locator("dialog").evaluate((d) => d.scrollWidth <= d.clientWidth + 1), key);
      await shot("phone-" + key);
      await close();
    }
    await p.evaluate(() => Object.assign(lesson.state(), { limit: 2400, elapsed: 2350 }));
    await use("door");
    assert.match(await note(), /engine is climbing the hill/);
    await close();
    // Run the clock out with the actual discovery still in this save.
    await p.evaluate(() => {
      const s = lesson.state();
      s.limit = 30;
      s.elapsed = 30;
    });
    await p.locator("dialog.ending[open]").waitFor();
    assert.match(await note(), /wrapped in Mr Olsen’s scarf/);
    assert.doesNotMatch(await note(), /steps of the lesson/);
    await shot("dawn");
    assert.deepEqual(errors, []);
    console.log("Supper display, both letters, optional erased question, notebook, narrow layout and Monday payoff OK.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
