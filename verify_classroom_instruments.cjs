// Actual pointer and keyboard manipulations in close view and on the east
// wall. Start with the postcard in hand, then solve the rings via controls.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport: { width: 1140, height: 736 }, reducedMotion: "reduce", hasTouch: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 1200));
    });
    const choose = (name) => p.getByRole("button", { name, exact: true }).click();
    const shot = async (name) => {
      if (process.env.SHOTS) {
        await p.waitForTimeout(900);
        await p.screenshot({ path: process.env.SHOTS + name + ".jpg", quality: 90 });
      }
    };
    const use = (name) => p.evaluate((k) => lesson.interact(k, {}, { eye: 2.5, torch: true }), name);
    const state = () => p.evaluate(() => lesson.state());
    await p.goto(base + "classroom.html");
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await p.click("#enter");
    await choose("Begin");
    const place = await p.evaluate(() => {
      lesson.state().items.push("postcard");
      lesson.state().seen.push("map");
      return lesson.case().place;
    });
    await use("globe");
    const canvas = p.locator(".globe-turn canvas");
    await canvas.waitFor({ timeout: 8000 });
    await choose("Press the catch");
    assert.match(await p.locator("article output").textContent(), /catch holds/);
    await canvas.focus();
    await p.keyboard.press("ArrowUp");
    assert.deepEqual((await state()).globe, [10, 0]);
    const { x, y, width, height } = await canvas.boundingBox();
    await p.mouse.move(x + width * 0.65, y + height * 0.46);
    await p.mouse.down();
    await p.mouse.move(x + width * 0.44, y + height * 0.58, { steps: 4 });
    await p.mouse.up();
    assert.deepEqual((await state()).globe, [30, 30]);
    await shot("globe");
    await choose("Check the map");
    await p.locator(".map-view img").waitFor();
    await choose("Back to the globe");
    await p.setViewportSize({ width: 390, height: 795 });
    await shot("globe-touch");
    for (const [axis, i] of [
      ["lat", 0],
      ["lon", 1],
    ]) {
      let steps = (place[2 + i] - (await state()).globe[i]) / 10;
      if (i === 1 && Math.abs(steps) > 18) steps -= Math.sign(steps) * 36;
      for (let j = 0; j < Math.abs(steps); j++)
        await p.locator('[data-d="' + axis + ":" + Math.sign(steps) * 10 + '"]').tap();
    }
    assert.deepEqual((await state()).globe, place.slice(2));
    await shot("globe-destination");
    await choose("Press the catch");
    await choose("Take the card");
    await p.click("#close");
    assert((await state()).items.includes("card"));

    // Use the same detail renderer for the trophy, then use a projected
    // photograph at room scale. The fifth slide must survive a reload.
    await use("records");
    await choose("MCMXLVII");
    await choose("Turn the cup over");
    await choose("See underside");
    await choose("Put down");
    await p.click("#close");
    await use("clock");
    await choose("Take the photograph");
    await p.locator(".snapshot img").waitFor();
    await p.click("#close");
    await p.evaluate(() => {
      lesson.state().frames = [0, 1, 2, 3];
      lesson.state().seen.push("developed");
      lesson.room.teleport(2.1, 2.3, 0, Math.PI / 2, 0.277);
    });
    await use("viewer");
    await choose("Project on the back shade");
    await p.waitForFunction(() => document.querySelector("#focus").textContent.includes("Advance the slide"));
    assert.equal((await state()).projection, 4);
    await shot("screen-touch");
    await p.keyboard.press("e");
    assert.equal((await state()).projection, 0);
    await use("shade-2");
    assert.equal((await state()).projection, null);
    await use("shade-2");
    await p.reload();
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await p.click("#enter");
    assert.equal((await state()).projection, 4);
    assert.deepEqual((await state()).shades, [false, false, true]);
    await p.setViewportSize({ width: 1080, height: 730 });
    await p.evaluate(() => {
      Object.assign(lesson.state(), { bricksOut: true, hatchOpen: true });
    });
    const [weight, length] = await p.evaluate(() => lesson.case().load);
    const strands = Math.ceil(weight / 15);
    await use("tackle");
    for (let i = 1; i <= 4; i++) {
      if (i === strands) continue;
      await p
        .locator(".strands button")
        .nth(i - 1)
        .click();
      await choose("Test the rig");
      assert.match(await p.locator("#pulley-note").textContent(), i * 12 > length ? /runs out/ : /rope slips/);
      assert.equal((await state()).capsuleDown, false);
    }
    await shot("wrong-rig");
    await p
      .locator(".strands button")
      .nth(strands - 1)
      .click();
    await choose("Test the rig");
    await shot("rig");
    await p.locator("#line").focus();
    await p.keyboard.press("PageUp");
    const partial = (await state()).rig.drop;
    assert(partial > 0 && partial < 12);
    await choose("Set the brake and leave");
    await p.setViewportSize({ width: 375, height: 700 });
    await use("tackle");
    assert.equal(Number(await p.locator("#line").inputValue()), partial);
    await shot("rig-touch");
    await choose("Lower steadily");
    assert.equal((await state()).capsuleDown, true);
    assert.equal((await state()).rig.drop, 12);
    assert.deepEqual(errors, []);
    console.log("Touch and keyboard globe, shared cup inspection, screen, extra frame, reload and hoist passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
