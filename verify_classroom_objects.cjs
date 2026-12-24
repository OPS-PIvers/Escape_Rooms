// Inspect the cup using the keyboard, match a property slip, restore the
// ticket and examine the physical box on the floor under the hatch.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";
(async () => {
  const { loan } = await import("./assets/js/lesson/ledger.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 960, height: 660 }, reducedMotion: "reduce" });
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const choose = (name) => p.getByRole("button", { name, exact: true }).click();
    const shot = async (name) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + name + ".jpg" });
    };
    const use = (key) => p.evaluate((k) => lesson.interact(k, {}, { torch: true }), key);
    await p.goto(base + "lesson.html");
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await p.click("#enter");
    await choose("Begin");
    await p.evaluate(() => lesson.room.teleport(2.56, -1.15, 0, Math.PI / 2, 0.49));
    await p.waitForTimeout(1800);
    await shot("gallery");
    await p.keyboard.press("e");
    await choose("Turn it over");
    await choose("Keep this drawing");
    await use("painting-3");
    await choose("Exchange drawings");
    assert.equal(await p.evaluate(() => lesson.state().picture), 3);
    const { seed, desk } = await p.evaluate(() => ({ seed: lesson.case().seed, desk: lesson.case().deskOf(1) }));
    const file = loan({ seed });
    await use("records");
    await choose("MCMXLVII");
    await choose("Turn the cup over");
    await shot("cup");
    await p.focus(".specimen canvas");
    for (let i = 0; i < 6; i++) await p.keyboard.press("ArrowUp");
    assert((await p.locator("dialog output").textContent()).includes(file.code));
    await choose("See underside");
    await shot("stamp");
    await choose("Put down");
    await p.click("#close");
    await use("drawer-9");
    await choose("Check the property slips");
    await choose(file.cards.find((c) => !c.match).label);
    assert(!(await p.evaluate(() => lesson.state().seen.includes("voucher"))));
    await choose(file.cards.find((c) => c.match).label);
    await choose("Keep the ticket");
    await use("lid-" + desk);
    await use("lid-" + desk);
    await choose("Leave the trophy on Walter’s desk");
    assert(!(await p.evaluate((k) => lesson.state().lids.includes(k), desk)));
    await p.evaluate(() => {
      Object.assign(lesson.state(), { bricksOut: true, capsuleDown: true, hatchOpen: true });
      lesson.room.teleport(3.02, -0.52, 0, 2.98, -0.84);
    });
    await p.waitForTimeout(1800);
    await shot("tin");
    await p.keyboard.press("e");
    await p.locator("#title").filter({ hasText: "time capsule" }).waitFor({ timeout: 9000 });
    await choose("Send Walter his library ticket");
    await p.click("#close");
    await p.waitForTimeout(1500);
    await shot("open");
    await use("capsule");
    await choose("Wait for first light");
    await choose("Wait for first light");
    // The morning comes up in the windows before the last page.
    await p.waitForFunction(() => lesson.state().over, null, { timeout: 15000 });
    assert.equal(await p.evaluate(() => lesson.state().over), "library");
    assert.match(await p.locator(".kept-picture").textContent(), /Elsie/);
    await p.locator(".yearbook > summary").click();
    await p.locator(".outcomes b").first().waitFor();
    assert.equal(await p.locator(".outcomes b").count(), 1);
    await p.locator(".souvenirs img").waitFor();
    await shot("album");
    // Walking out, ringing the hand bell, and taking the mail must not
    // run the indoor clock or move the player below the attic hatch.
    const before = await p.evaluate(() => structuredClone(lesson.state()));
    await choose("Step into the snow");
    await p.locator("body.outside #yard-back").waitFor();
    await shot("school-steps");
    await p.keyboard.down("w");
    await p.waitForFunction(() => lesson.room.player.z < 2.42, null, { timeout: 50000 });
    await p.keyboard.up("w");
    assert.equal(await p.evaluate(() => lesson.room.player.feet), 0);
    await p.evaluate(() => lesson.room.teleport(0.695, 1.58, 0, 0, -0.396));
    await p.locator("#focus").filter({ hasText: "Ring the last bell" }).waitFor();
    await p.keyboard.press("e");
    assert.match(await p.locator("#yard-goal").textContent(), /Class dismissed/);
    await p.evaluate(() => lesson.room.teleport(0.358, 1.29, 0, 0, -0.62));
    await p.keyboard.press("e");
    assert.match(await p.locator("#toast").textContent(), /bookmark/);
    await p.evaluate(() => lesson.room.teleport(-1.45, -3.88, 0, 2.95, 0.23));
    await p.waitForTimeout(1800);
    await shot("school-front");
    await p.evaluate(() => lesson.room.teleport(0, 3.5, 0, Math.PI, -0.08));
    await p.waitForTimeout(1300);
    await shot("school-entrance");
    await p.keyboard.press("e");
    await p.locator("dialog[open].ending").waitFor();
    assert.deepEqual(await p.evaluate(() => lesson.state()), before);
    await choose("Revisit the open capsule");
    await choose("Withdraw the ticket");
    await choose("Wait for first light");
    await choose("Wait for first light");
    // The morning comes up in the windows before the last page.
    await p.waitForFunction(() => lesson.state().over, null, { timeout: 15000 });
    assert.equal(await p.evaluate(() => lesson.state().over), "dark");
    await p.locator(".yearbook > summary").click();
    await p.locator(".outcomes b").first().waitFor();
    assert.equal(await p.locator(".outcomes b").count(), 2);
    assert.deepEqual(errors, []);
    console.log("Inspection, property file, ticket, capsule and library ending passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
