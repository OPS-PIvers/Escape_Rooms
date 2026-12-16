// Browser branch matrix. Play the satchel at the wall by hand. For the matrix,
// start each scene from an explicit state just before dawn or the last choice.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const { endings } = await import("./assets/js/lesson/story.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const errors = [];
    const p = await browser.newPage({ viewport: { width: 1024, height: 720 }, reducedMotion: "reduce" });
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click({ timeout: 12000 });
    const shot = async (name) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + name + ".jpg" });
    };
    const use = (key) => p.evaluate((k) => lesson.interact(k, {}, { torch: true }), key);
    const read = () => p.locator("article").innerText();
    const tell = () => p.evaluate(() => lesson.state());
    const start = (override) =>
      p.evaluate(async (patch) => {
        const { newGame } = await import("./assets/js/lesson/case.js");
        lesson.begin({ ...newGame(9141), limit: 2400, seen: ["intro"], ...patch });
      }, override);
    const resolved = async (id) => {
      await p.locator("dialog.ending[open]").waitFor({ timeout: 9000 });
      assert.equal((await tell()).over, id);
      assert.equal((await p.locator("#title").innerText()).toLowerCase(), endings.find(([k]) => k === id)[1].toLowerCase());
      assert.doesNotMatch(await read(), /undefined|NaN/);
    };
    await p.goto(base + "classroom.html");
    await p.waitForFunction(() => window.lesson, null, { timeout: 120000 });
    await p.click("#enter");
    await click("Begin");
    // Aim at the actual pocket. Searching and declining must leave the light there.
    await p.evaluate(() => lesson.room.teleport(1.566, 2.766, 0, Math.PI, -0.53));
    await p.locator("#focus").filter({ hasText: "Search coat" }).waitFor();
    await p.keyboard.press("e");
    await click("Leave it in the pocket");
    assert(!(await tell()).items.includes("torch"));
    assert(await p.locator("#torch").isHidden());
    await p.keyboard.press("e");
    await click("Take the flashlight");
    await p.locator("#focus").filter({ hasText: "Check the pockets" }).waitFor();
    assert((await tell()).items.includes("torch"));
    assert(await p.evaluate(() => lesson.room.torch));
    await p.keyboard.press("f");
    await shot("pocket-empty");
    await p.evaluate(() => lesson.room.teleport(1.14, 2.19, 0, Math.PI, -0.38));
    await p.locator("#focus").filter({ hasText: "Unbuckle satchel" }).waitFor();
    await p.keyboard.press("e");
    await p.locator("#focus").filter({ hasText: "Read the carbon copy" }).waitFor();
    await p.keyboard.press("e");
    await p.locator(".carbon-sheets").waitFor();
    assert.equal(await button("Ask Miss Avery to sign").count(), 0);
    await shot("letter-unsent");
    await click("Buckle the satchel");
    assert.equal((await tell()).bagOpen, false);
    await p.evaluate(() => {
      lesson.state().proved = true;
    });
    await p.keyboard.press("e");
    await p.keyboard.press("e");
    await click("Ask Miss Avery to sign");
    await click("Wait by the door");
    assert.match(await read(), /lose their letters/);
    await click("Not yet");
    assert.equal((await tell()).done, false);
    await use("satchel");
    await click("Wait by the door");
    await click("Wait for first light");
    await resolved("carbon");
    assert.doesNotMatch(await read(), /tin box on the floor/);
    assert.match(await read(), /blank sheets/);
    await shot("carbon");
    await click("Return to the satchel");
    await click("Take the evidence back");
    assert.equal((await tell()).delivery, null);
    await click("Keep looking");
    const night = { seen: ["intro", "carbon"], proved: true, delivery: "carbon", limit: 1, elapsed: 1 };
    await start(night);
    await resolved("carbon");
    assert.equal(await button("Return to the satchel").count(), 0);
    await start({ ...night, bricksOut: true });
    await resolved("carbon");
    assert.match(await read(), /white with plaster/);
    await start({ ...night, delivery: null });
    await resolved("dawn");
    const full = { bricksOut: true, capsuleDown: true, capsuleOpen: true };
    const corrections = { seen: ["intro", "carbon", "diary", "record"], proved: true };
    const variants = {
      friends: { items: ["photo", "scorecard"], trophyLeft: true },
      truth: { items: ["scorecard"] },
      sealed: { sealed: true },
      ashes: { burned: true },
      dark: {},
      private: { ...corrections, delivery: "private", burned: true },
      signed: { ...corrections, delivery: "signed", items: ["scorecard"] },
      press: { ...corrections, delivery: "press", sealed: true },
      library: { seen: ["intro", "voucher"], trophyLeft: true, delivery: "library" },
      carbon: { ...corrections, delivery: "carbon" },
    };
    for (const [id, patch] of Object.entries(variants)) {
      await start({ ...full, ...patch });
      await use("capsule");
      await click("Wait for first light");
      await click("Wait for first light");
      await resolved(id);
      if (id === "private") assert.doesNotMatch(await read(), /unwrap the real cup/);
      if (id === "carbon") assert.match(await read(), /old class/);
    }
    await p.locator(".yearbook summary").first().click();
    await p.locator(".outcomes b").first().waitFor();
    assert.equal(await p.locator(".outcomes b").count(), endings.length);
    await click("Revisit the open capsule");
    await click("Change the address");
    await click("For Walter only");
    assert.equal((await tell()).delivery, "private");
    assert.deepEqual(errors, []);
    console.log("The satchel, lost and recovered letters, dawn, replay and all " + endings.length + " endings passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
