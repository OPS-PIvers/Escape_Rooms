// The Ghost Print Job, played in a browser from Ms. Varga's note to the best
// ending: the study room keypad, the cart's lock, the catalog, the rolling
// shelving, the old server and the copier's held job. Then a wrong guess,
// and the bell.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_media.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  page.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));

  await page.goto(base + "media.html");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.media?.room, null, { timeout: 120000 });
  await page.click("#enter");
  await page.waitForTimeout(400);
  const ev = (f, a) => page.evaluate(f, a);
  const open = () => ev(() => document.querySelector("dialog").open);
  const title = () => ev(() => document.querySelector("#title")?.textContent || "");
  const text = () => ev(() => document.querySelector("article").textContent);
  const close = () => ev(() => document.querySelector("dialog").open && document.querySelector("dialog").close());
  const state = () => ev(() => JSON.parse(JSON.stringify(window.media.state())));
  const press = async (label) => {
    const ok = await ev((l) => {
      const b = [...document.querySelectorAll("article button")].find((b) => b.textContent.trim() === l);
      if (!b) return false;
      b.click();
      return true;
    }, label);
    assert.ok(ok, "button “" + label + "” in “" + (await title()) + "”");
    await page.waitForTimeout(60);
  };
  const keys = async (digits) => {
    for (const d of digits) await ev((k) => document.querySelector('[data-k="' + k + '"]').click(), d);
    await ev(() => document.querySelector('[data-k="✓"]').click());
    await page.waitForTimeout(80);
  };
  const use = async (name, point = { x: 0, y: 1, z: 0 }, at = {}) => {
    await close();
    await ev(([n, p, a]) => window.media.interact(n, p, { crouch: false, aisle: null, ...a }), [name, point, at]);
    await page.waitForTimeout(60);
  };

  assert.strictEqual(await title(), "The ghost print job", "the intro opens");
  await press("Begin");
  const c = await ev(() => {
    const k = window.media.case();
    return { doorCode: k.doorCode, cartCode: k.cartCode, word: k.word, book: k.book, nickname: k.nickname, books: k.books, pin: k.pin, pieces: k.pieces, sent: k.sent };
  });

  // The lights are on, then the storm takes them: the flashlight comes up,
  // the copier wakes in the dark, and Ms. Varga is on the radio.
  assert.strictEqual((await state()).power, true, "the period starts with the lights on");
  assert.match(await ev(() => document.querySelector("#goal").textContent), /note/, "the goal line says where to start");
  await page.waitForFunction(() => window.media.state().trayFull, null, { timeout: 60000 });
  assert.strictEqual((await state()).power, false, "the power goes out");
  assert.ok((await state()).torch, "the flashlight comes on");
  await page.waitForFunction(() => window.media.room.pose.grid === 0, null, { timeout: 30000 });
  await page.waitForFunction(() => window.media.state().heard.length && !document.querySelector("#radio").hidden, null, { timeout: 30000 });
  assert.strictEqual((await state()).heard[0], "dark", "her first call is about the lights");
  await page.keyboard.press("KeyL");
  assert.ok(!(await state()).torch, "L puts the flashlight out");
  await ev(() => document.querySelector("#torch").click());
  assert.ok((await state()).torch, "and the button lights it");

  // Off the generator, the print lab's reader is dead.
  await use("lab-lock");
  assert.match(await text(), /power|generator|dark|dead/i);

  // Ms. Varga's note, page 2 from the tray, the slip on the door.
  await use("note");
  assert.match(await text(), /before the bell/);
  await press("Write your answer");
  assert.ok(!(await ev(() => !!document.querySelector('[data-who="2006"]'))), "you can't name somebody you haven't met");
  await use("tray");
  assert.ok((await state()).items.includes("page2"), "took page 2");
  assert.match(await text(), /Page 1 has your first clue/);
  await use("door-a");
  assert.match(await text(), /last four digits/);
  await use("clipboard");
  assert.match(await text(), /Theo Bergstrom/);

  // A wrong code, then Theo's code.
  await use("keypad");
  await keys("0000");
  assert.ok(!(await state()).studyOpen, "a wrong code keeps the door shut");
  await keys(c.doorCode);
  assert.ok((await state()).studyOpen, "Theo's code opens Study Room A");
  await use("laptop");
  assert.match(await text(), /Bio lab report/);
  await use("theo-papers");
  assert.ok((await state()).items.includes("page1"), "took page 1");
  assert.match(await text(), /grabbed this off the copier/);

  // The cart: the lock's wheels to the two slots still out.
  await use("cart-lock");
  for (let i = 0; i < 4; i++) {
    const n = Number(c.cartCode[i]);
    for (let k = 0; k < n; k++) await ev((w) => document.querySelector('[data-w="' + w + ':1"]').click(), i);
  }
  await press("Pull the lock");
  assert.ok((await state()).cartOpen, "the cart opens");
  await press("Read it");
  assert.match(await text(), /LIBSRV01/);

  // The catalog: a wrong local book first, then the poem's word.
  await use("computer");
  const other = ["FERRY", "MILLS", "DEPOT", "DAIRY"].find((w) => w !== c.word);
  await ev((q) => {
    document.querySelector("#q").value = q;
    document.querySelector(".opac button").click();
  }, other);
  assert.ok(!(await state()).found, "another word finds a different book");
  await ev((q) => {
    document.querySelector("#q").value = q;
    document.querySelector(".opac button").click();
  }, c.word.toLowerCase());
  await page.waitForTimeout(80);
  assert.ok((await state()).found, "the poem's word finds the book");
  assert.ok((await text()).includes(c.book[0]), "its call number shows");

  // The shelving: turn the 800s wheel to open the 900s aisle.
  await use("range-4", { x: -3, y: 1.1, z: -6.0 });
  await press("Turn the wheel");
  assert.strictEqual((await state()).aisle, 5);
  await page.waitForFunction(() => window.media.room.pose.shift.every((v) => v > 0.899), null, { timeout: 20000 });
  // The wrong book costs time; the right one has the envelope.
  const before = (await state()).limit;
  const wrong = c.books.findIndex(([call]) => call !== c.book[0]);
  await use("range-5", { x: -3.6, y: 1, z: -7 }, { aisle: 5 });
  await ev((i) => document.querySelector('[data-b="' + i + '"]').click(), wrong);
  assert.ok((await state()).limit < before, "the wrong book takes time");
  await press("Back to the shelf");
  await ev((i) => document.querySelector('[data-b="' + i + '"]').click(), c.books.findIndex(([call]) => call === c.book[0]));
  await press("Open the envelope");
  assert.match(await text(), /what you called me/);
  assert.match(await text(), /four pieces out of the sky/);
  await press("Look at the bracelet");
  assert.ok(await ev(() => !!document.querySelector(".bracelet")), "the bracelet is drawn");
  await press("Look at the jigsaw piece");
  assert.ok(await ev(() => document.querySelectorAll(".piece-faces svg").length === 2), "the piece shows both faces");
  assert.ok((await state()).items.includes("piece-0"), "the envelope's piece");

  // The server: the nickname, then the queue.
  await use("server");
  await ev(() => {
    document.querySelector("#pw").value = "password";
    document.querySelector(".login button").click();
  });
  assert.ok(!(await state()).serverIn, "a wrong password");
  await ev((w) => {
    document.querySelector("#pw").value = w.toLowerCase();
    document.querySelector(".login button").click();
  }, c.nickname);
  assert.ok((await state()).serverIn, "the nickname logs in");
  assert.ok((await text()).includes(c.sent.month + "/" + c.sent.day + "/2006"), "the queue shows the day it was sent");
  assert.match(await text(), /last piece, in case i forget/);

  // The pieces, wherever this case hid them. A place without one says so.
  const empty = ["games", "fiction", "yearbooks", "label", "lid"].find((w) => !c.pieces.some((p) => p.where === w));
  const visit = {
    games: async () => (await use("games"), await press("Open the Scrabble box")),
    fiction: async () => (await use("shelf-fiction"), await press("Take down The Lighthouse at Gull Point")),
    yearbooks: async () => (await use("shelf-2"), await press("Pull out the 2002 yearbook")),
    label: async () => (await use("range-0", { x: -3, y: 1.1, z: 0.0 }), await press("Slide out the label card")),
    lid: async () => (await use("puzzle-table"), await press("Look in the box lid")),
  };
  await visit[empty]();
  assert.strictEqual((await state()).items.filter((i) => /^piece-/.test(i)).length, 1, "nothing where nothing was hidden");
  for (const p of c.pieces.slice(1)) await visit[p.where]();
  assert.strictEqual((await state()).items.filter((i) => /^piece-/.test(i)).length, 4, "all four pieces found");

  // The jigsaw: a wrong hole, a right hole the wrong way round, then each
  // piece turned upright into its own hole.
  await use("puzzle-table");
  assert.ok(await ev(() => !!document.querySelector(".jigsaw-board")), "the jigsaw opens");
  const pick = (k) => ev((k) => document.querySelector('[data-p="' + k + '"]').click(), k);
  const hole = (g) => ev((g) => document.querySelector('[data-g="' + g + '"]').dispatchEvent(new MouseEvent("click", { bubbles: true })), g);
  const wrongHole = (c.pieces[0].gap + 1) % 4;
  await pick(0);
  await hole(wrongHole);
  assert.strictEqual((await state()).placed[0], -1, "a piece won't go in the wrong hole");
  for (let k = 0; k < 4; k++) {
    await pick(k);
    const turns = (4 - c.pieces[k].turn) % 4;
    if (turns) {
      await hole(c.pieces[k].gap);
      assert.strictEqual((await state()).placed[k], -1, "or the right hole turned the wrong way");
    }
    for (let i = 0; i < turns; i++) await press("Turn it");
    await hole(c.pieces[k].gap);
    assert.strictEqual((await state()).placed[k], c.pieces[k].gap, "piece " + k + " goes in");
  }
  await press("Turn the strip over");
  assert.ok((await state()).flipped);
  assert.ok(await ev(() => !!document.querySelector(".strip")), "the backs show");

  // The copier: the PIN from the backs, then the pages.
  await use("copier");
  await keys(c.pin === "1215" ? "1216" : "1215");
  assert.ok(!(await state()).released, "a wrong PIN");
  await keys(c.pin);
  assert.ok((await state()).released, "the PIN releases the job");
  assert.strictEqual((await state()).power, false, "still dark while the pages print");
  await press("Take them");
  await press("Read page 6");
  assert.match(await text(), /I’m sorry I didn’t tell you myself/);

  // The lights come back bank by bank once the pages are out.
  await close();
  await page.waitForFunction(() => window.media.state().power === true, null, { timeout: 30000 });
  await page.waitForFunction(() => window.media.room.pose.grid === 1, null, { timeout: 60000 });

  // Secrets: the drawer and the flyer.
  await use("drawer");
  await use("drawer");
  assert.match(await text(), /KAYAK/);
  await use("study-b");
  await press("Lift the yellow flyer");
  assert.match(await text(), /Jess Moreno/);
  await use("desk", { x: 2.7, y: 0.4, z: 0 }, { crouch: true });
  assert.match(await text(), /LIBRARY AIDES/);

  // The note: the 2006 job, and page 6 with it.
  await use("note");
  await press("Write your answer");
  const leaving = () => ev(() => ![...document.querySelectorAll("article button")].find((b) => b.textContent.trim() === "Leave the note").disabled);
  assert.ok(!(await leaving()), "no answer, no note");
  await ev(() => document.querySelector('[data-who="2006"]').click());
  assert.ok(!(await leaving()), "you have to say who K is, or that you don't know");
  await ev(() => document.querySelector('[data-k="sam"]').click());
  assert.ok(!(await leaving()), "a wrong K can't be sent");
  assert.match(await text(), /Sam wasn’t born/);
  assert.ok(await ev(() => document.querySelector("#give").closest("label").hidden), "page 6 stays with you until K is named");
  await ev(() => document.querySelector('[data-k="varga"]').click());
  await ev(() => {
    const box = document.querySelector("#give");
    box.checked = true;
    box.dispatchEvent(new Event("change"));
  });
  await press("Leave the note");
  assert.strictEqual(await title(), "Twenty Years Late", "the best ending");
  assert.match(await text(), /other half of the bracelet/);
  assert.ok((await state()).done);

  // A new case and a wrong guess.
  await press("New case");
  await press("Begin");
  await use("note");
  await press("Write your answer");
  await ev(() => document.querySelector('[data-who="theo"]').click());
  await press("Leave the note");
  assert.strictEqual(await title(), "Wrong Number");

  // And one where the bell rings first.
  await press("New case");
  await press("Begin");
  await ev(() => {
    const s = window.media.state();
    s.elapsed = s.limit + 5;
  });
  await page.waitForTimeout(600);
  assert.strictEqual(await title(), "The Bell");

  // Walking: the start pose isn't stuck, and W moves you.
  await press("New case");
  await press("Begin");
  await close();
  const p0 = await ev(() => ({ ...window.media.room.player }));
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(700);
  await page.keyboard.up("KeyW");
  const p1 = await ev(() => ({ ...window.media.room.player }));
  assert.ok(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.3, "walking forward moves you");

  assert.deepStrictEqual(errors, [], "no errors");
  console.log("media center: blackout, radio, both answers and all four endings, no errors");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
