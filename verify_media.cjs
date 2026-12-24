// The Ghost Print Job, played in a browser from Ms. Varga's note to the best
// ending: the study room keypad, the catalog, the rolling shelving, the old
// server, the print lab, the cart's lock, the sound booth, the jigsaw and the
// copier's held job. Then a wrong guess, the wrong reader, and the bell.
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
    return { doorCode: k.doorCode, cartCode: k.cartCode, word: k.word, book: k.book, nickname: k.nickname, books: k.books, pin: k.pin, pieces: k.pieces, sent: k.sent, code24: k.sent.code };
  });

  const lab = await ev(async () => {
    const { proofCase } = await import("./assets/js/media/proof.js");
    const k = proofCase(window.media.case());
    return { code: k.code, winds: k.winds, order: k.order, timeline: k.timeline };
  });

  // The lights stay on until she's told you why you're here.
  assert.strictEqual((await state()).power, true, "the period starts with the lights on");
  assert.match(await ev(() => document.querySelector("#goal").textContent), /Ms\. Varga/, "the goal line says where to start");
  await page.waitForTimeout(3500);
  assert.strictEqual((await state()).power, true, "nothing happens before you read her note");
  await use("note");
  assert.match(await text(), /before the bell/);
  assert.strictEqual((await state()).power, true, "or while you're reading it");
  await close();

  // Then the storm takes them: the flashlight comes up, the copier wakes in
  // the dark, and Ms. Varga is on the radio.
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

  // The print lab's keypad is on the generator, and tells you nothing.
  await use("lab-lock");
  assert.match(await text(), /Nobody has written the code/);
  assert.ok(!(await text()).includes(lab.code), "the lab door doesn't give its code away");

  // You can't name somebody you haven't met.
  await use("note");
  await press("Write your answer");
  const choices = (key) => ev((k) => [...document.querySelector('[data-blank="' + k + '"]').options].map((o) => o.value), key);
  assert.ok(!(await choices("who")).includes("jess"), "you can't name somebody you haven't met");
  assert.ok(!(await choices("when")).includes("may"), "or a day you haven't read");
  await use("tray");
  assert.ok((await state()).items.includes("page2"), "took page 2");
  assert.match(await text(), /Page 1 has your first clue/);
  await use("door-a");
  assert.match(await text(), /last four digits/);
  await use("clipboard");
  assert.match(await text(), /Theo Bergstrom/);
  assert.ok(!(await text()).includes("-" + c.doorCode + "Theo") && await ev((code) => {
    const row = [...document.querySelectorAll(".signout tr")].find((tr) => /Theo/.test(tr.textContent));
    return !row.textContent.includes(code) && !!row.querySelector(".smudge");
  }, c.doorCode), "Theo's own tag is smeared");
  assert.ok(await ev((code) => [...document.querySelectorAll(".signout tr")].some((tr) => !/Theo/.test(tr.textContent) && tr.textContent.includes(code)), c.doorCode),
    "but whoever had it before him signed clearly");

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

  // The catalog: a wrong local book first, then the poem's word.
  await use("computer");
  const other = ["FERRY", "MILLS", "DEPOT", "DAIRY"].find((w) => w !== c.word);
  const look = (q) => ev((q) => {
    document.querySelector("#q").value = q;
    document.querySelector(".opac button").click();
  }, q);
  await look(other);
  assert.ok(!(await state()).found, "another word finds a different book");
  await look(c.word.toLowerCase());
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
  await press("Look at the bracelet");
  assert.ok(await ev(() => !!document.querySelector(".bracelet")), "the bracelet is drawn");
  assert.ok(!(await text()).toUpperCase().includes(c.nickname), "and doesn't spell the nickname out");
  await press("Turn it over");
  assert.ok((await state()).bracelet.over, "it turns over in your hand");
  await press("Look at the jigsaw piece");
  assert.ok(await ev(() => document.querySelectorAll(".piece-faces svg").length === 2), "the piece shows both faces");
  assert.ok((await state()).items.includes("piece-0"), "the envelope's piece");

  // The server: Mr. Dale's work order, the nickname, then the queue.
  await use("server", undefined, { aisle: 5 });
  await press("Read the work order");
  assert.match(await text(), /LIBSRV01/);
  await press("Back to the server");
  const login = (word) => ev((w) => {
    document.querySelector("#pw").value = w;
    document.querySelector(".login button").click();
  }, word);
  await login("password");
  assert.ok(!(await state()).serverIn, "a wrong password");
  await login(c.nickname.toLowerCase());
  assert.ok((await state()).serverIn, "the nickname logs in");
  assert.ok((await text()).includes(c.sent.month + "/" + c.sent.day + "/2006"), "the queue shows the day it was sent");

  // The print lab: the minute Jess hit Print, on a 24-hour clock.
  await use("lab-lock");
  await keys(lab.code === "1102" ? "1103" : "1102");
  assert.ok(!(await state()).proof.open, "this morning's time doesn't open it");
  await keys(lab.code);
  assert.ok((await state()).proof.open, "her time does");
  await use("lab-proof");
  for (const ink of [0, 1, 2])
    for (let i = 0; i < 4 && await ev((k) => !document.querySelectorAll(".films button")[k].disabled, ink); i++)
      await ev((k) => document.querySelectorAll(".films button")[k].click(), ink);
  assert.ok((await state()).proof.registered, "the three films line up");
  assert.match(await text(), /SEEN FROM THE BACK/);
  await use("lab-track");
  assert.match(await text(), /Chromebook cart/, "the socket says where the crank is");

  // The cart: the lock's wheels to the two slots still out.
  await use("cart-lock");
  for (let i = 0; i < 4; i++) {
    const n = Number(c.cartCode[i]);
    for (let k = 0; k < n; k++) await ev((w) => document.querySelector('[data-w="' + w + ':1"]').click(), i);
  }
  await press("Pull the lock");
  assert.ok((await state()).cartOpen, "the cart opens");
  await press("Take the crank");
  assert.ok((await state()).proof.handle, "took the crank");

  // The rolling bookcase: every turn is the mirror of the films'.
  await use("lab-track");
  await press("Fit the crank");
  await press(lab.winds[0] > 0 ? "↶ Left" : "Right ↷");
  assert.strictEqual((await state()).proof.winding, 0, "the films' own direction slips");
  for (const n of lab.winds) for (let i = 0; i < Math.abs(n); i++) await press(n > 0 ? "Right ↷" : "↶ Left");
  assert.ok((await state()).proof.booth, "the case rolls back");

  // The tape: three cuts, in the order on Kay's cue card.
  await use("booth-deck");
  const letter = (id) => "ABC"[lab.order.indexOf(id)];
  for (const id of [...lab.timeline].reverse()) await press("Splice " + letter(id));
  await press("Play assembly");
  assert.ok(!(await state()).proof.restored, "the wrong order doesn't play");
  for (let i = 0; i < 3; i++) await press("Undo splice");
  for (const id of lab.timeline) await press("Splice " + letter(id));
  await press("Play assembly");
  assert.ok((await state()).proof.restored, "the right one does");
  await press("Peel off the jigsaw piece");

  // The pieces, wherever this case hid them. A place without one says so.
  const found = async () => (await state()).items.filter((i) => /^piece-/.test(i)).length;
  assert.strictEqual(await found(), 2, "the envelope's piece and the reel's");
  const visit = {
    games: async () => (await use("wordsmith-lid"), await press("Lift the lid")),
    fiction: async () => (await use("novel-lighthouse"), await press("Take it off the shelf")),
    yearbooks: async () => (await use("yearbook-2002"), await press("Pull it out")),
    label: async () => (await use("range-0", { x: -3, y: 1.1, z: 0.0 }), await press("Slide out the label card")),
    lid: async () => (await use("jigsaw-lid"), await press("Turn it over"), await press("Peel up the liner")),
  };
  const empty = Object.keys(visit).find((w) => !c.pieces.some((p) => p.where === w));
  await visit[empty]();
  assert.ok(!(await ev(() => [...document.querySelectorAll("article button")].some((b) => !b.hidden && b.textContent === "Take the piece"))), "nothing where nothing was hidden");
  for (const p of c.pieces.slice(1)) if (visit[p.where]) {
    await visit[p.where]();
    await press("Take the piece");
  }
  assert.strictEqual(await found(), 4, "all four pieces found");

  // The jigsaw: a wrong hole, a right hole the wrong way round, then each
  // piece turned upright into its own hole.
  await use("puzzle-table");
  assert.ok(await ev(() => !!document.querySelector(".jigsaw-board")), "the jigsaw opens");
  const pick = (k) => ev((k) => document.querySelector('[data-p="' + k + '"]').click(), k);
  const hole = (g) => ev((g) => document.querySelector('[data-g="' + g + '"]').dispatchEvent(new MouseEvent("click", { bubbles: true })), g);
  await pick(0);
  await hole((c.pieces[0].gap + 1) % 4);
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

  // Secrets: the drawer, the flyer and the initials. Then who K is.
  await use("drawer");
  await use("drawer");
  assert.match(await text(), /KAYAK/);
  await use("study-b");
  await press("Lift the yellow flyer");
  assert.match(await text(), /Jess Moreno/);
  await use("desk", { x: 2.7, y: 0.4, z: 0 }, { crouch: true });
  assert.match(await text(), /LIBRARY AIDES/);
  await use("yearbook-2006");
  assert.match(await text(), /Kay Varga and Jess Moreno/);

  // The note: a sentence with blanks. A wrong one is only counted at first.
  await use("note");
  await press("Write your answer");
  const fill = (key, value) => ev(([k, v]) => {
    const box = document.querySelector('[data-blank="' + k + '"]');
    box.value = v;
    if (box.value !== v) throw new Error(k + " has no " + v);
    box.dispatchEvent(new Event("change"));
  }, [key, value]);
  const leaving = () => ev(() => ![...document.querySelectorAll("article button")].find((b) => /^Leave (the note|it anyway)$/.test(b.textContent.trim())).disabled);
  const truth = { who: "jess", when: "may", where: "server", plug: "dale", cause: "blink", lift: "theo", k: "varga" };
  assert.ok(!(await leaving()), "no answer, no note");
  for (const [key, value] of Object.entries({ ...truth, plug: "seniors" })) await fill(key, value);
  assert.ok(await leaving());
  const limit = (await state()).limit;
  await press("Leave the note");
  assert.ok(!(await state()).done, "she doesn't get a note that doesn't add up");
  assert.match(await text(), /One part doesn’t match/);
  assert.ok((await state()).limit < limit, "and checking it takes a minute");
  await fill("plug", "dale");
  await ev(() => {
    const box = document.querySelector("#give");
    box.checked = true;
    box.dispatchEvent(new Event("change"));
  });
  await press("Leave the note");
  assert.strictEqual(await title(), "Twenty Years Late", "the best ending");
  assert.match(await text(), /other half of the bracelet/);
  assert.match(await text(), /Ms\. Varga reads page 6/, "and she reads it out");
  assert.ok((await state()).done);

  // A new case and a wrong guess, left anyway.
  await press("New case");
  await press("Begin");
  const guess = async (answers) => {
    await use("note");
    await press("Write your answer");
    for (const [key, value] of Object.entries(answers)) await fill(key, value);
    await press("Leave the note");
    await press("Leave it anyway");
  };
  await guess({ who: "theo", when: "1102", where: "copier", plug: "dale", cause: "blink", lift: "theo", k: "unsure" });
  assert.strictEqual(await title(), "Wrong Number");

  // The right sender, and the wrong reader.
  await press("New case");
  await press("Begin");
  await ev(() => window.media.state().seen.push("queue"));
  await guess({ ...truth, k: "dale" });
  assert.strictEqual(await title(), "Return to Sender");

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
  console.log("media center: blackout, radio, print lab, sound booth, the note's blanks and five endings, no errors");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
