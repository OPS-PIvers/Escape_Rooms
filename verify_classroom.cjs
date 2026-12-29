// Play each camera club path. Teleport only between stations. Use the
// real centre ray for the viewer, ordinary dialog controls for each puzzle.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const { makeCase } = await import("./assets/js/lesson/case.js");
  const { plateCase } = await import("./assets/js/lesson/plates.js");
  const routes = new Map();
  for (let seed = 1; routes.size < 3; seed++) {
    const f = plateCase(makeCase(seed));
    routes.set(f.witness.key, { seed, f });
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1040, height: 700 }, hasTouch: true, reducedMotion: "reduce" });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.setDefaultTimeout(12000);
    const ready = () => page.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await page.goto(base + "classroom.html");
    await ready();
    assert(page.url().endsWith("/lesson.html"));
    const tap = async (locator) => locator.tap();
    const choose = (name) => tap(page.getByRole("button", { name, exact: true }));
    const close = () => tap(page.locator("#close"));
    const use = (key) => page.evaluate((key) => lesson.interact(key, {}, { eye: 1.6 }), key);
    const state = () => page.evaluate(() => lesson.state());
    const snap = async (name) => {
      if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + name + ".jpg" });
      assert(await page.locator("dialog").evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name + " overflows");
    };
    let first = true;
    for (const [key, { seed, f }] of routes) {
      console.log("Investigating", key, seed);
      await page.evaluate(async (seed) => {
        const { newGame } = await import("./assets/js/lesson/case.js");
        lesson.begin(newGame(seed));
      }, seed);
      await choose("Begin");
      await page.evaluate(() => lesson.room.teleport(-2.5, 2.33, 0, -Math.PI / 2, -0.08));
      await page.waitForTimeout(700);
      await page.waitForFunction(
        () =>
          document.querySelector("#focus")?.textContent === "Use slide viewer" && !document.querySelector("#focus").hidden,
      );
      await page.keyboard.press("e");
      await page.locator(".mounts").waitFor();
      await snap(first ? "tray" : "mobile");
      // The pictures load after the tray opens.
      await page.waitForFunction(() => [...document.querySelectorAll(".mounts img")].every((i) => i.complete));
      assert(
        await page
          .locator(".mounts img")
          .evaluateAll((imgs) => imgs.length === 4 && imgs.every((i) => i.naturalWidth > 0 && i.clientWidth > 90)),
      );
      const load = (id) => tap(page.locator(".mounts .frame-" + id).locator(".."));
      for (const i of [1, 0, 2, 3]) await load(i);
      await choose("Switch on the viewer");
      assert.match(await page.locator("dialog output").textContent(), /satchel/);
      await choose("Clear tray");
      await load(0);
      if (first) {
        await close();
        await use("coat");
        await choose("Take the flashlight");
        await page.reload();
        await ready();
        await tap(page.locator("#enter"));
        assert(await page.evaluate(() => lesson.room.torch), "flashlight remains on after reload");
        assert.deepEqual((await state()).frames, [0]);
        await use("viewer");
      }
      for (const i of [1, 2, 3]) await load(i);
      await choose("Switch on the viewer");
      assert.equal(await page.locator(".contact").textContent(), f.marks);
      await snap("strip");
      await close();
      await use("lid-" + f.desk);
      await use("lid-" + f.desk);
      await choose("Lift the camera club lining");
      await close();
      await use(key === "record" ? "gramophone" : key);
      await choose("Examine the folded slip");
      await choose("Inspect the clipping");
      await snap("clipping");
      await tap(page.locator(".contact .frame-0").locator(".."));
      assert(!(await state()).printMatched);
      await tap(page.locator(".contact .frame-" + f.print).locator(".."));
      await choose("Check the seam");
      assert(!(await state()).printMatched);
      await snap("align");
      const [x, y] = f.crop;
      for (let k = 0; k < Math.abs(x); k++) await choose(x > 0 ? "Move slide left" : "Move slide right");
      await choose(y > 0 ? "Move slide up" : "Move slide down");
      await snap("match");
      await choose("Check the seam");
      await choose("Walter was away on June 9");
      assert(!(await state()).proved);
      await choose("The club staged this later");
      assert((await state()).proved);
      await close();
      await page.evaluate(() =>
        Object.assign(lesson.state(), { bricksOut: true, capsuleDown: true, items: ["scorecard", "trophy"] }),
      );
      await use("capsule");
      await choose("Address the correction");
      const [button, ending] = {
        "teacher-drawer": ["For Walter only", "private"],
        bench: ["Send to the Gazette", "press"],
        record: ["Ask them both to sign", "signed"],
      }[key];
      if (key === "record") {
        assert.equal(await page.getByText(button).count(), 0);
        await close();
        await page.evaluate(() => {
          lesson.state().trunkOpen = true;
          lesson.interact("diary");
        });
        await close();
        await use("capsule");
        await choose("Address the correction");
      }
      await choose(button);
      await choose("Wait for first light");
      await choose("Wait for first light");
      // The morning comes up in the windows before the last page.
      await page.waitForFunction(() => lesson.state().over, null, { timeout: 15000 });
      assert.equal((await state()).over, ending);
      await snap(ending);
      if (first) await page.setViewportSize({ width: 390, height: 844 });
      first = false;
    }
    assert.deepEqual(errors, []);
    console.log("All three evidence routes, outcomes, wrong answers, reload and touch controls passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
