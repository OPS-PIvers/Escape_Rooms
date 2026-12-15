// The Last Lesson, played in a browser: Part One from the letter to the diary,
// plus the movement that gets you there (bookcase, ladder, crawl, desk).
//
//   node server.js &   # serves the repository on port 8081
//   node verify_lesson.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  page.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));

  await page.goto(base + "lesson.html");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.lesson, null, { timeout: 120000 });
  await page.click("#enter");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");

  const ev = (f, a) => page.evaluate(f, a);
  const dialog = () => ev(() => document.querySelector("dialog")?.open || false);
  const close = () => ev(() => document.querySelector("dialog")?.open && document.querySelector("dialog").close());
  const player = () => ev(() => ({ ...window.lesson.room.player }));
  const hold = async (key, ms) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  };
  const use = (name, at = { eye: 1.6 }) => ev(([n, a]) => window.lesson.interact(n, {}, a), [name, at]);
  const c = await ev(() => {
    const k = window.lesson.case();
    return { ruth: k.deskOf(0), other: k.deskOf(k.absent[1]), place: k.place, walter: k.walter };
  });

  // The flashlight is hidden until it is found.
  assert.ok(await ev(() => document.querySelector("#torch").hidden), "no flashlight at the start");

  // The letter, the register and the postcard in Ruth's desk.
  await use("papers");
  assert.ok(await dialog(), "the letter opens");
  await close();
  await use("roll-book");
  await close();
  await use("lid-" + c.ruth);
  await use("lid-" + c.ruth);
  await close();
  assert.ok((await ev(() => window.lesson.state().items)).includes("postcard"), "took the postcard");

  // The map, then the globe.
  await use("map-case");
  await use("globe");
  await ev((p) => (window.lesson.state().globe = [p[2], p[3]]), c.place);
  await page.click("text=Press the catch");
  await page.click("text=Take the card");
  await close();
  assert.ok((await ev(() => window.lesson.state().items)).includes("card"), "the globe gave up the card");

  // Shelve Walter's four books and the bookcase swings open.
  await use("cart");
  for (let g = 0; g < 4; g++) {
    await page.click(`[data-book="${c.walter[g]}"]`);
    await page.click(`[data-gap="${g}"]`);
  }
  await close();
  assert.ok(await ev(() => window.lesson.state().bookcaseOpen), "the bookcase opens");

  // The flashlight in the coat, then the lemon-juice note at the radiator.
  await use("coat");
  await page.click("text=Take the flashlight");
  await close();
  assert.ok(!(await ev(() => document.querySelector("#torch").hidden)), "flashlight button shows once found");
  await use("lid-" + c.other);
  await use("lid-" + c.other);
  await close();
  await use("radiator-1");
  await page.click("text=Read it");
  await close();
  assert.ok(await ev(() => window.lesson.state().inked), "the heat shows the writing");

  // Walk through the bookcase into the nook.
  // The case only swings while no dialog is open; let it finish first.
  await page.waitForFunction(() => window.lesson.room.pose.bookcase === 1);
  await ev(() => window.lesson.room.teleport(-3.0, -1.6, 0, -Math.PI / 2, 0));
  await hold("KeyW", 2500);
  assert.ok((await player()).x < -4.4, "walked into the nook");

  // Up the ladder to the loft and back down.
  await ev(() => window.lesson.room.teleport(-5.975, -1.1, 0, 0, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await hold("KeyW", 3500);
  assert.ok(Math.abs((await player()).feet - 1.72) < 0.01, "up on the loft");
  await ev(() => window.lesson.room.teleport(-5.975, -2.3, 1.72, Math.PI, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await hold("KeyS", 3500);
  assert.strictEqual((await player()).feet, 0, "back down");

  // Crawl under the loft deck, lift the board, take the key, open the trunk.
  await ev(() => window.lesson.room.teleport(-6.4, -2.3, 0, 0, 0));
  await hold("KeyW", 2500);
  assert.ok((await player()).height < 0.7, "crawling under the deck");
  await ev(() => window.lesson.room.setTorch(true));
  await use("floorboard", { eye: 0.4, torch: true });
  await page.click("text=Take the key");
  await use("trunk", { eye: 3 });
  await page.click("text=Read the diary");
  await page.click("text=Close the diary");
  assert.ok(await ev(() => document.body.textContent.includes("End of Part One")), "Part One ends");
  await page.click("text=Keep exploring");

  // Climb onto a desk and step off it.
  await ev(() => window.lesson.room.teleport(0.8, -1.05, 0, Math.PI, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await page.waitForTimeout(800);
  assert.ok((await player()).feet > 0.6, "up on a desk");
  await hold("KeyW", 1500);
  assert.ok((await player()).feet < 0.3, "stepped down");

  assert.deepStrictEqual(errors, [], "no console errors");
  console.log("The Last Lesson: Part One plays through");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
