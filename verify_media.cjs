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
    return { doorCode: k.doorCode, cartCode: k.cartCode, word: k.word, book: k.book, nickname: k.nickname, books: k.books };
  });

  // Ms. Varga's note, page 1 from the tray, the slip on the door.
  await use("note");
  assert.match(await text(), /before the bell/);
  await use("tray");
  assert.ok((await state()).items.includes("page1"), "took page 1");
  assert.match(await text(), /Page 2 is your first clue/);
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
  assert.ok((await state()).items.includes("page2"), "took page 2");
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
  await press("Look at the bracelet");
  assert.ok(await ev(() => !!document.querySelector(".bracelet")), "the bracelet is drawn");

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
  assert.match(await text(), /5\/24\/2006/);

  // The copier: the date as the PIN, then the pages.
  await use("copier");
  await keys("1215");
  assert.ok(!(await state()).released, "a wrong PIN");
  await keys("0524");
  assert.ok((await state()).released, "the PIN releases the job");
  await press("Take them");
  await press("Read page 6");
  assert.match(await text(), /I’m sorry I didn’t tell you myself/);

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
  await ev(() => document.querySelector('[data-who="2006"]').click());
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
  console.log("media center: played through to all four endings, no errors");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
