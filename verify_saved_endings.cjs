// A finished game can be read again after a reload: same words, same report,
// same completion code. Then a new game starts from the menu.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_saved_endings.cjs [http://127.0.0.1:8081/] [room ...]
//
// Rooms: archive, lesson, media, second_copy. All of them by default.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const base = args.find((a) => /^http/.test(a)) || "http://127.0.0.1:8081/";
const wanted = args.filter((a) => !/^http/.test(a));
const ROOMS = { archive: "archive", lesson: "lesson", media: "media", second_copy: "secondCopy" };
const questions = Array.from({ length: 12 }, (_, i) => ({ t: "Unit", q: "Question " + i + "?", o: ["a", "b", "c", "d"], c: 0 }));
const query = "?data=" + encodeURIComponent(Buffer.from(JSON.stringify({ config: { mode: "layered", minutes: 60 }, questions })).toString("base64"));

async function check(browser, file, name) {
  const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const ready = () => page.waitForFunction((n) => window[n] && !document.querySelector("#brief-go").disabled, name);
  const over = () => page.waitForFunction(() => document.querySelector("dialog.ending")?.open);
  const words = () => page.evaluate(() => document.querySelector("article").innerText);
  await page.goto(base + file + ".html" + query);
  await ready();
  assert.equal(await page.locator("#fresh").count(), 0, "one button for a first visit");
  await page.click("#enter");
  await page.waitForFunction((n) => window[n].state(), name);
  // Close the opening page, then run the clock out.
  await page.evaluate((n) => {
    const dialog = document.querySelector("dialog");
    if (dialog.open) dialog.close();
    const s = window[n].state();
    s.elapsed = s.limit + 1;
  }, name);
  await over();
  const before = await words();
  assert.match(before, /report/i);
  assert.match(before, /0 of 12 assigned questions tried/);
  assert.doesNotMatch(before, /0 of those 0|No mistakes|No questions missed/);
  await page.reload();
  await ready();
  assert.equal(await page.textContent("#enter"), "Read the ending");
  // All three buttons fit on a phone.
  await page.setViewportSize({ width: 390, height: 844 });
  const wide = await page.$$eval(".start-actions button", (all) => all.filter((b) => b.getBoundingClientRect().right > innerWidth).map((b) => b.textContent));
  assert.deepEqual(wide, [], "a menu button runs off a phone's screen");
  await page.setViewportSize({ width: 900, height: 620 });
  await page.click("#enter");
  await over();
  assert.equal(await words(), before, "the ending reads the same after a reload");
  if (file === "lesson") {
    // The yard outside still opens, and you can still walk in it.
    const at = () => page.evaluate(() => { const { x, z } = window.lesson.room.player; return [x, z]; });
    await page.click("text=Step into the snow");
    await page.locator("body.outside #yard-back").waitFor();
    const from = await at();
    await page.keyboard.down("KeyW");
    await page.waitForFunction(([x, z]) => Math.hypot(window.lesson.room.player.x - x, window.lesson.room.player.z - z) > 0.3, from);
    await page.keyboard.up("KeyW");
  }
  await page.reload();
  await ready();
  await page.click("#fresh");
  await page.waitForFunction((n) => {
    const s = window[n].state();
    return s && !s.done && !s.escaped;
  }, name);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(file + ": the ending survives a reload, and a new game starts");
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const [file, name] of Object.entries(ROOMS)) if (!wanted.length || wanted.includes(file)) await check(browser, file, name);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
