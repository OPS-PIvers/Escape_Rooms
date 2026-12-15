// The Last Lesson, played in a browser from the letter to an ending, plus the
// movement that gets you there: bookcase, ladders, crawling, desks, the
// trapdoor into the boiler room and the hatch into the attic.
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
    return { ruth: k.deskOf(0), other: k.deskOf(k.absent[1]), place: k.place, walter: k.walter, tune: k.tune, boxes: k.boxes, bricks: k.bricks, load: k.load, walterDesk: k.deskOf(1) };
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
  const lat = await ev(() => document.querySelector("#lat").textContent);
  await page.click('[data-d="lat:10"]', { timeout: 3000 });
  assert.notStrictEqual(await ev(() => document.querySelector("#lat").textContent), lat, "the globe's rings turn");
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
  assert.ok(!(await dialog()), "the diary closes and the night goes on");
  const state = () => ev(() => window.lesson.state());

  // Part Two. Mr Olsen's sheet in the piano bench, then his padlock.
  await use("bench");
  assert.ok(await ev(() => !!document.querySelector("svg.staff")), "the bench holds the sheet music");
  await close();
  await use("padlock");
  await page.click("text=Pull the shackle");
  assert.ok(!(await state()).trapOpen, "the padlock stays shut on the wrong letters");
  for (let i = 0; i < 4; i++) {
    const want = "ABCDEFG".indexOf(c.tune[i]);
    for (let k = 0; k < want; k++) await page.click(`[data-w="${i}:1"]`);
  }
  await page.click("text=Pull the shackle");
  assert.ok((await state()).trapOpen, "the tune opens the padlock");
  await close();
  await page.waitForFunction(() => window.lesson.room.pose.trapdoor === 1);

  // Down the rungs into the boiler room.
  await ev(() => window.lesson.room.teleport(-2.2, -2.5, 0.2, 0, 0));
  await page.waitForTimeout(300);
  assert.ok(await ev(() => !document.querySelector("#prompt").hidden), "a climb prompt at the trapdoor");
  await page.keyboard.press("Space");
  await hold("KeyS", 5500);
  assert.strictEqual((await player()).feet, -2.6, "down in the boiler room");
  // The records, by flashlight: box 1947.
  await use("records", { eye: -1.1, torch: true });
  await page.click(".boxes button >> nth=" + c.boxes.indexOf(1947));
  await page.click("text=Read the scorecard");
  await page.click("text=Keep the scorecard");
  await close();
  const items = (await state()).items;
  for (const id of ["trophy", "scorecard", "clue"]) assert.ok(items.includes(id), "took the " + id);
  await use("gramophone");
  await close();
  // And back up the rungs.
  await ev(() => window.lesson.room.teleport(-2.2, -2.75, -2.6, 0, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await page.keyboard.down("KeyW");
  await page.waitForFunction(() => !window.lesson.room.player.ladder, null, { timeout: 15000 });
  await page.keyboard.up("KeyW");
  await page.waitForTimeout(300);
  assert.strictEqual((await player()).feet, 0.2, "back up on the platform");

  // The window pole opens the hatch; up the folding ladder.
  await use("hatch");
  assert.ok(!(await state()).hatchOpen, "the hatch needs the pole");
  await close();
  await use("pole");
  await use("hatch");
  assert.ok((await state()).hatchOpen, "the pole opens the hatch");
  await page.waitForFunction(() => window.lesson.room.pose.hatch === 1);
  await ev(() => window.lesson.room.teleport(3.025, 2.3, 0, 0, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await hold("KeyW", 6500);
  assert.strictEqual((await player()).feet, 3.86, "up in the attic");
  // Crawl to the chimney and pull the brick the judge missed.
  await ev(() => window.lesson.room.teleport(-3.71, -0.3, 3.86, 0, 0));
  await hold("KeyW", 5000);
  const crawler = await player();
  assert.ok(Math.abs(crawler.z + 2.51) < 0.05, "crawled up to the chimney");
  await use("bricks-loose", { eye: 4.26, torch: true, posture: "crawl" });
  const wrong = c.bricks.find((b) => !b.loose).letter;
  await page.click(`[aria-label="Brick marked ${wrong}"]`);
  assert.ok(!(await state()).bricksOut, "a wrong brick won't budge");
  const right = c.bricks.find((b) => b.loose).letter;
  await page.click(`[aria-label="Brick marked ${right}"]`);
  assert.ok((await state()).bricksOut, "the right brick comes out");
  await page.click("text=Look at the box");
  await page.click("text=Rig the block and tackle");
  const strands = [1, 2, 3, 4].find((n) => c.load[0] / n <= 15 && n * 12 <= c.load[1]);
  await page.click(".strands button >> nth=" + (strands === 1 ? 1 : 0));
  assert.ok(!(await state()).capsuleDown, "the wrong rigging doesn't lower it");
  await page.click(".strands button >> nth=" + (strands - 1));
  assert.ok((await state()).capsuleDown, "the capsule comes down to the classroom");
  await close();

  // The trophy on Walter's desk, the scorecard sealed in the capsule.
  await use("lid-" + c.walterDesk);
  await use("lid-" + c.walterDesk);
  await page.click("text=Leave the trophy on Walter’s desk");
  assert.ok((await state()).trophyLeft, "the trophy is on Walter's desk");
  await use("capsule");
  await page.click("text=Seal the scorecard inside");
  assert.ok((await state()).sealed, "the scorecard is sealed in the capsule");
  await close();

  // Climb onto a desk and step off it.
  await ev(() => window.lesson.room.teleport(0.8, -1.05, 0, Math.PI, 0));
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await page.waitForTimeout(800);
  assert.ok((await player()).feet > 0.6, "up on a desk");
  await hold("KeyW", 1500);
  assert.ok((await player()).feet < 0.3, "stepped down");

  // Wait for first light: the scorecard is sealed, the trophy left, but no
  // photograph, so this night ends "Sealed for June".
  await use("capsule");
  await page.click("text=Wait for first light");
  await page.click("dialog button:has-text('Wait for first light')");
  assert.strictEqual((await state()).over, "sealed", "the ending follows the choices");
  assert.ok(await ev(() => document.body.textContent.includes("Sealed for June")), "the ending is shown");

  assert.deepStrictEqual(errors, [], "no console errors");
  console.log("The Last Lesson: plays through from the letter to an ending");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
