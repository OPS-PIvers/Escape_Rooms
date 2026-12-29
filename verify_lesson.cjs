// The Last Lesson, played in a browser from the supper notes to an ending, plus the
// movement that gets you there: bookcase, ladders, crawling, desks, the
// trapdoor into the boiler room and the hatch into the attic.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_lesson.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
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
  // Hold a key until the player gets there. A busy machine walks slower, so
  // a fixed time isn't enough. The assertion after it says what went wrong.
  const walk = async (key, there, arg) => {
    await page.keyboard.down(key);
    await page.waitForFunction(there, arg, { timeout: 30000 }).catch(() => {});
    await page.keyboard.up(key);
  };
  const climbed = (feet) => {
    const p = window.lesson.room.player;
    return !p.ladder && Math.abs(p.feet - feet) < 0.001;
  };
  const prompted = async () => {
    await page.waitForTimeout(300);
    await page.waitForFunction(() => !document.querySelector("#prompt").hidden);
  };
  const use = (name, at = { eye: 1.6 }) => ev(([n, a]) => window.lesson.interact(n, {}, a), [name, at]);
  const c = await ev(() => {
    const k = window.lesson.case();
    return { ruth: k.deskOf(0), other: k.deskOf(k.absent[1]), place: k.place, walter: k.walter, tune: k.tune, boxes: k.boxes, bricks: k.bricks, load: k.load, walterDesk: k.deskOf(1) };
  });

  // The flashlight is hidden until it is found.
  assert.ok(await ev(() => document.querySelector("#torch").hidden), "no flashlight at the start");

  // The supper notes, the register and the postcard in Ruth's desk.
  await use("papers");
  assert.ok(await dialog(), "the supper notes open");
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
  await walk("KeyW", () => window.lesson.room.player.x < -4.4);
  assert.ok((await player()).x < -4.4, "walked into the nook");

  // Up the ladder to the loft and back down.
  await ev(() => window.lesson.room.teleport(-5.975, -1.1, 0, 0, 0));
  await prompted();
  await page.keyboard.press("Space");
  await walk("KeyW", climbed, 1.72);
  assert.ok(Math.abs((await player()).feet - 1.72) < 0.01, "up on the loft");
  await ev(() => window.lesson.room.teleport(-5.975, -2.3, 1.72, Math.PI, 0));
  await prompted();
  await page.keyboard.press("Space");
  await walk("KeyS", climbed, 0);
  assert.strictEqual((await player()).feet, 0, "back down");

  // Crawl under the loft deck, lift the board, take the key, open the trunk.
  await ev(() => window.lesson.room.teleport(-6.4, -2.3, 0, 0, 0));
  await walk("KeyW", () => window.lesson.room.player.height < 0.7);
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
  // The trapdoor is hidden under the RETURNS cart: roll it aside first.
  await use("padlock");
  assert.ok(await ev(() => /RETURNS cart/.test(document.querySelector("#dialog h2, dialog h2, .modal h2")?.textContent || document.body.innerText)), "the cart stands over the trapdoor");
  await page.click("text=Roll it aside");
  assert.ok((await state()).cartMoved, "the lighter cart rolls aside");
  await close();
  await page.waitForFunction(() => window.lesson.room.pose.cart === 1);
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
  await prompted();
  assert.ok(await ev(() => !document.querySelector("#prompt").hidden), "a climb prompt at the trapdoor");
  await page.keyboard.press("Space");
  await walk("KeyS", climbed, -2.6);
  assert.strictEqual((await player()).feet, -2.6, "down in the boiler room");
  // Up in the attic, nothing shifts a brick without the hook from Ruth's box.
  await use("bricks-loose", { eye: 4.26, torch: true, posture: "crawl" });
  assert.strictEqual(await page.locator(".brick-wall button").count(), 0, "no brick to pull before the clue is found");
  assert.match(await page.locator("article").innerText(), /something thin with a hook/);
  await close();
  // The records. The firelight is enough to read by, and a wrong box takes
  // a quarter of an hour, once.
  await use("records", { eye: -1.1, torch: false });
  const wrongBox = c.boxes.findIndex((y) => y !== 1947);
  const clock = (await state()).elapsed;
  await page.click(".boxes button >> nth=" + wrongBox);
  const later = (await state()).elapsed;
  assert.ok(later - clock >= 50, "a wrong box costs time: " + (later - clock));
  assert.match(await page.locator("article").innerText(), /Fifteen minutes gone/);
  await page.click("text=Other boxes");
  await page.click(".boxes button >> nth=" + wrongBox);
  assert.ok((await state()).elapsed - later < 5, "searching the same box again is free");
  await page.click("text=Other boxes");
  await page.click(".boxes button >> nth=" + c.boxes.indexOf(1947));
  await page.click("text=Read the scorecard");
  await page.click("text=Keep the scorecard");
  await close();
  const items = (await state()).items;
  for (const id of ["trophy", "scorecard", "clue", "hook"]) assert.ok(items.includes(id), "took the " + id);
  await use("gramophone");
  await close();
  // And back up the rungs.
  await ev(() => window.lesson.room.teleport(-2.2, -2.75, -2.6, 0, 0));
  await prompted();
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
  // The window pole is the school flag's staff: untie the flag, carry it.
  assert.ok(await ev(() => !document.querySelector("#setdown") || document.querySelector("#setdown").hidden), "hands empty at first");
  await use("flag");
  await page.click("text=Untie the flag");
  await page.click("text=Take the pole");
  assert.strictEqual((await state()).pole, "held", "the pole is in your hands, not your bag");
  assert.ok(!(await state()).items.includes("pole"), "nothing added to the bag");
  await page.waitForTimeout(200);
  assert.ok(await ev(() => !document.querySelector("#setdown").hidden), "a Set down button while holding it");
  // Set it down and pick it up again.
  await page.keyboard.press("KeyG");
  assert.strictEqual(typeof (await state()).pole, "object", "G sets the pole down");
  await use("pole");
  assert.strictEqual((await state()).pole, "held", "picked up again");
  await use("hatch");
  assert.ok((await state()).hatchOpen, "the pole opens the hatch");
  assert.strictEqual(typeof (await state()).pole, "object", "the pole is laid aside under the hatch");
  await page.waitForFunction(() => window.lesson.room.pose.hatch === 1);
  await ev(() => window.lesson.room.teleport(3.025, 2.3, 0, 0, 0));
  await prompted();
  await page.keyboard.press("Space");
  await walk("KeyW", climbed, 3.86);
  assert.strictEqual((await player()).feet, 3.86, "up in the attic");
  // Crawl to the chimney and pull the brick the judge missed.
  await ev(() => window.lesson.room.teleport(-3.71, -0.3, 3.86, 0, 0));
  await walk("KeyW", () => Math.abs(window.lesson.room.player.z + 2.51) < 0.05);
  const crawler = await player();
  assert.ok(Math.abs(crawler.z + 2.51) < 0.05, "crawled up to the chimney");
  await use("bricks-loose", { eye: 4.26, torch: true, posture: "crawl" });
  const wrong = c.bricks.find((b) => !b.loose).letter;
  await page.click(`[aria-label="Brick marked ${wrong}"]`);
  assert.ok(!(await state()).bricksOut, "a wrong brick won't budge");
  assert.match(await page.locator(".bricks output").innerText(), /mortared solid. Twenty minutes gone/);
  assert.strictEqual((await state()).misses, 2, "wrong guesses are counted");
  const right = c.bricks.find((b) => b.loose).letter;
  await page.click(`[aria-label="Brick marked ${right}"]`);
  assert.ok((await state()).bricksOut, "the right brick comes out");
  await page.click("text=Look at the box");
  await page.click("text=Rig the block and tackle");
  const strands = [1, 2, 3, 4].find((n) => c.load[0] / n <= 15 && n * 12 <= c.load[1]);
  await page.click(".strands button >> nth=" + (strands === 1 ? 1 : 0));
  await page.click(".test-rig");
  assert.ok(!(await state()).capsuleDown, "the wrong rigging doesn't lower it");
  assert.match(await page.locator("#pulley-note").textContent(), /slips|runs out/);
  await page.click(".strands button >> nth=" + (strands - 1));
  await page.click(".test-rig");
  await page.locator("#line").focus();
  await page.keyboard.press("ArrowRight");
  assert.strictEqual((await state()).rig.drop, .25, "a little line out");
  await page.click("text=Set the brake and leave");
  await use("tackle");
  assert.strictEqual(await page.locator("#line").inputValue(), "0.25", "brake held");
  await page.click(".lower");
  await page.waitForFunction(() => window.lesson.state().capsuleDown);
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
  await prompted();
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.lesson.room.player.feet > 0.6);
  assert.ok((await player()).feet > 0.6, "up on a desk");
  await walk("KeyW", () => window.lesson.room.player.feet < 0.3);
  assert.ok((await player()).feet < 0.3, "stepped down");

  // Wait for first light: the scorecard is sealed, the trophy left, but no
  // photograph, so this night ends "Sealed for June".
  await use("capsule");
  await page.click("text=Wait for first light");
  await page.click("dialog button:has-text('Wait for first light')");
  // The morning plays in the windows first. Skip goes to the last page.
  assert.ok(await ev(() => !document.querySelector("#vigil").hidden && !document.querySelector("dialog").open), "first light before the ending");
  await page.waitForTimeout(1200);
  await page.click("#skip");
  await page.waitForFunction(() => window.lesson.state().over, null, { timeout: 15000 });
  assert.strictEqual((await state()).over, "sealed", "the ending follows the choices");
  assert.ok(await ev(() => document.body.textContent.includes("Sealed for June")), "the ending is shown");

  assert.deepStrictEqual(errors, [], "no console errors");
  console.log("The Last Lesson: plays through from the supper notes to an ending");

  // A teacher's lesson, Layered: assignment cards on the locks and on
  // ordinary things, a wrong answer that comes back before dawn, and the
  // lesson report on the ending.
  const questions = Array.from({ length: 12 }, (_, i) => ({
    t: "Sums",
    q: "What is " + i + " + " + i + "?",
    o: [String(2 * i), String(2 * i + 1), String(2 * i + 2), String(2 * i + 3)],
    c: 0,
  }));
  const data = Buffer.from(JSON.stringify({ config: { mode: "layered", minutes: 60, title: "Doubles" }, questions })).toString("base64");
  await page.goto(base + "lesson.html?data=" + encodeURIComponent(data));
  await page.waitForFunction(() => window.lesson, null, { timeout: 120000 });
  assert.match(await page.locator(".lesson-note").textContent(), /Doubles · 12 questions · Layered · 60 minutes until dawn/);
  await page.click("#enter");
  await page.waitForTimeout(500);
  // Always the same night: which things carry a card is drawn from its seed.
  await ev(async () => {
    const { newGame } = await import("./assets/js/lesson/case.js");
    window.lesson.begin(newGame(7));
  });
  await page.keyboard.press("Escape");
  assert.strictEqual((await state()).limit, 3600, "the lesson sets the length of the night");
  // The answer for whichever question is on a card (every right answer is option 1).
  const figure = (lock, right) =>
    ev(
      ([l, r]) => {
        const slip = window.lesson.state().quiz.cards[l];
        const i = slip.order.indexOf(0);
        return r ? slip.figures[i] : slip.figures[(i + 1) % 4];
      },
      [lock, right],
    );
  const chalk = async (lock, right) => {
    await page.locator(".lesson-card .slip-a:not([hidden])").waitFor({ timeout: 15000 });
    await page.click('.lesson-card .slate button[data-figure="' + (await figure(lock, right)) + '"]');
  };
  // Solve the globe; its card comes next. Answer wrong once, then right.
  const k = await ev(() => window.lesson.case().place);
  await ev((p) => (window.lesson.state().globe = [p[2], p[3]]), k);
  await use("globe");
  await page.click("text=Press the catch");
  assert.ok(!(await state()).globeOpen, "the card comes before the catch gives");
  const before = (await state()).limit;
  await page.waitForTimeout(3200);
  await chalk("globe", false);
  assert.ok((await state()).limit < before, "a wrong answer brings dawn closer");
  await page.waitForFunction(() => Date.now() >= window.lesson.state().quiz.until, null, { timeout: 40000 });
  await chalk("globe", true);
  await page.waitForFunction(() => window.lesson.state().globeOpen, null, { timeout: 5000 });
  await close();
  // About half the ordinary things carry a card too.
  const names = ["boiler", "coal", "pipes", "bulb", "ashcan", "scale", "star", "slates", "honour", "bulletin", "calendar", "rules"];
  let screened = 0;
  for (const name of names) {
    await use(name);
    if (await ev(() => !!document.querySelector(".lesson-card"))) screened++;
    await close();
  }
  assert.ok(screened >= 2 && screened <= 10, "some ordinary things carry cards: " + screened);
  // Skip to the end: the capsule is down. The missed question comes back first.
  await ev(() => Object.assign(window.lesson.state(), { bricksOut: true, capsuleDown: true }));
  assert.ok(await ev(() => window.lesson.state().quiz.missed.length === 1));
  await use("capsule");
  await page.click("text=Wait for first light");
  await page.click("dialog button:has-text('Wait for first light')");
  assert.match(await page.locator("#title").textContent(), /One more thing/);
  await chalk("capsule", true);
  // Two questions answered out of twelve: the rest are offered, not hidden.
  await page.waitForFunction(() => /Finish your assignment/.test(document.querySelector("#title").textContent), null, { timeout: 5000 });
  assert.match(await page.locator("article").innerText(), /answered 2 of 12 questions/);
  await page.click("text=Answer the last 10");
  assert.match(await page.locator("#title").textContent(), /Question 3 of 12/);
  await chalk("capsule", true);
  await page.waitForFunction(() => /Question 4 of 12/.test(document.querySelector("#title").textContent), null, { timeout: 5000 });
  await page.click("text=Stop here");
  await page.click("text=Wait without them");
  await page.click("#skip");
  await page.waitForFunction(() => window.lesson.state().over, null, { timeout: 15000 });
  assert.strictEqual((await state()).over, "dark");
  const report = await page.locator(".lesson-report").textContent();
  assert.match(report, /3 of 12 assigned questions tried/);
  assert.match(report, /2 of those 3 right first time/);
  assert.match(report, /Not tried tonight/);
  assert.strictEqual(await page.locator(".lesson-report ul li").count(), 9, "every unseen question is listed");
  assert.match(report, /What is \d+ \+ \d+\?/, "the missed question is in the report");
  assert.deepStrictEqual(errors, [], "no console errors in the lesson");
  console.log("The Last Lesson: a Layered lesson's cards, misses and report work");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
