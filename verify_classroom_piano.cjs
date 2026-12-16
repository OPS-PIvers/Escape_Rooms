const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 820 }, reducedMotion: "reduce", hasTouch: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (name) => p.getByRole("button", { name, exact: true }).click({ timeout: 14000 });
    const use = (k) => p.evaluate((key) => lesson.interact(key, {}, { torch: true }), k);
    const shot = async (name) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + name + ".jpg" });
    };
    const state = () => p.evaluate(() => lesson.state());
    await p.goto(base + "lesson.html");
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await p.click("#enter");
    await click("Begin");
    await use("piano");
    await p.locator(".keys.model canvas").waitFor({ timeout: 9000 });
    assert.equal(await p.locator(".keys button").count(), 17);
    await p.keyboard.press("w");
    assert.match(await p.locator(".response output").textContent(), /C♯4/);
    await click("Open the bench");
    await click("Play it on the piano");
    await click("Hear the whistle");
    await shot("upright");
    for (let i = 0; i < 4; i++) await p.keyboard.press("a");
    assert.match(await p.locator(".response output").textContent(), /from the bottom/);
    assert(!(await state()).seen.includes("rehearsed"));
    await click("Clear notes");
    const tune = await p.evaluate(() => lesson.case().tune);
    const notes = { A: "A4", B: "B4", C: "C5", D: "D5", E: "E4", F: "F4", G: "G4" };
    const kbd = { A: "h", B: "j", C: "k", D: "l", E: "d", F: "f", G: "g" };
    for (let i = 0; i < 2; i++) await p.keyboard.press(kbd[tune[i]]);
    await p.setViewportSize({ width: 375, height: 705 });
    await shot("upright-touch");
    for (let i = 2; i < 4; i++) {
      const key = p.locator('[data-note="' + notes[tune[i]] + '"]');
      const box = await key.boundingBox();
      await p.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.85);
    }
    assert((await state()).seen.includes("rehearsed"));
    await shot("upright-solved");
    await click("Close the lid");
    await p.evaluate(() => (lesson.state().cartMoved = true));
    await use("padlock");
    await click("Set the tune I played");
    assert.deepEqual(
      (await state()).lock,
      tune.split("").map((ch) => "ABCDEFG".indexOf(ch)),
    );
    assert(!(await state()).trapOpen);
    await click("Pull the shackle");
    assert((await state()).trapOpen);
    assert.deepEqual(errors, []);
    console.log("Whistle, keyboard, touch, wrong notes, rehearsal and padlock passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
