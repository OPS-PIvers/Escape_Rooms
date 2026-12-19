// The Second Copy, played in a browser: the note on the empty case, the
// treaty plates and their card, Gallery I's Three Waters table (its dials,
// the drop of light, its card and drawer), Gallery II's trader's ledger and
// strongbox, the curator's tray, the timeline, the storage
// keypad and the cards that come back there, the cart, the case's loading
// drawer, a note for the curator and the stair door. Then the other four
// endings, the walls and doors the player can't pass, and the art loading.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_second_copy.cjs [http://127.0.0.1:8081/]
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

  await page.goto(base + "second_copy.html");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.secondCopy?.room, null, { timeout: 120000 });
  await page.click("#enter");
  await page.waitForTimeout(400);
  const ev = (f, a) => page.evaluate(f, a);
  const title = () => ev(() => document.querySelector("#title")?.textContent || "");
  const text = () => ev(() => document.querySelector("article").textContent);
  const close = () => ev(() => document.querySelector("dialog").open && document.querySelector("dialog").close());
  const state = () => ev(() => JSON.parse(JSON.stringify(window.secondCopy.state())));
  const buttons = () => ev(() => [...document.querySelectorAll("article button")].map((b) => b.textContent.trim()));
  const press = async (label) => {
    const ok = await ev((l) => {
      const b = [...document.querySelectorAll("article button")].find((b) => b.textContent.trim() === l);
      if (!b) return false;
      b.click();
      return true;
    }, label);
    assert.ok(ok, "button “" + label + "” in “" + (await title()) + "”: " + (await buttons()).join(" | "));
    await page.waitForTimeout(60);
  };
  const keys = async (digits) => {
    for (const d of digits) await ev((k) => document.querySelector('[data-k="' + k + '"]').click(), d);
    await ev(() => document.querySelector('[data-k="✓"]').click());
    await page.waitForTimeout(120);
  };
  const use = async (name, at = {}) => {
    await close();
    await ev(([n, a]) => window.secondCopy.interact(n, { x: 0, y: 1, z: 0 }, { crouch: false, x: 0, z: -20, ...a }), [name, at]);
    await page.waitForTimeout(60);
  };
  // A question card on screen: wait for its answers, then tap the right
  // figure (or a wrong one).
  const card = async (right = true) => {
    const lock = await ev(() => document.querySelector(".lesson-card")?.dataset.lock);
    assert.ok(lock, "a question card is showing in “" + (await title()) + "”");
    await page.waitForFunction(() => !document.querySelector(".lesson-card .slate button")?.disabled, null, { timeout: 8000 });
    // A wrong answer given in a rush adds a pause; read first.
    if (!right) await page.waitForTimeout(3200);
    const figure = await ev(([lock, right]) => {
      const s = window.secondCopy.state();
      const slip = s.quiz.cards[lock];
      const good = window.secondCopy.lesson.questions[slip.q].c;
      const i = slip.order.findIndex((o) => (right ? o === good : o !== good));
      return slip.figures[i];
    }, [lock, right]);
    await ev((f) => document.querySelector('.lesson-card .slate button[data-figure="' + f + '"]').click(), figure);
    await page.waitForTimeout(right ? 1100 : 200);
    return lock;
  };
  const cardShowing = () => ev(() => !!document.querySelector(".lesson-card .slate"));

  assert.strictEqual(await title(), "The second copy", "the intro opens");
  await press("Begin");
  const c = await ev(() => window.secondCopy.case());
  assert.match(c.code, /^[1-9]{6}$/, "a six-digit storage code");

  // The case from the front: the note. From the back: the loading drawer.
  await use("case", { x: -8 });
  assert.match(await text(), /Rotation day/);
  assert.ok((await state()).seen.includes("note"));
  await use("case", { x: -11 });
  assert.strictEqual(await title(), "The loading drawer");
  await use("case-card");
  assert.match(await text(), /300 places/);

  // The plates: a wrong one slides back, then the right order.
  await use("map-table");
  assert.strictEqual(await title(), "Treaties and the land");
  await press("Treaty of 1855");
  await press("Lay it on the map");
  assert.strictEqual(await title(), "It slides back");
  assert.deepStrictEqual((await state()).plates, []);
  await press("Back to the table");
  for (const y of [1837, 1851, 1854, 1855]) {
    await press("Treaty of " + y);
    await press("Lay it on the map");
  }
  assert.deepStrictEqual((await state()).plates, [1837, 1851, 1854, 1855]);
  await press("Treaty of 1863");
  await press("Lay it on the map");
  // The map's card: one wrong answer first, so a card comes back at the door.
  assert.strictEqual(await card(false), "map");
  assert.ok(!(await state()).mapOpen, "a wrong answer keeps the drawer shut");
  await card(true);
  assert.ok((await state()).mapOpen, "the plates and the card open the drawer");
  assert.strictEqual(await title(), "The drawer opens");
  await press("Take the tag");
  assert.deepStrictEqual((await state()).held, ["g3"]);

  // Gallery I: the Three Waters table. Wrong dials first: the drop runs,
  // the wrong channels fade, and the drawer stays shut.
  await use("relief-card");
  assert.match(await text(), /Hill of Three Waters/);
  await use("relief-table");
  assert.strictEqual(await title(), "Three Waters");
  const want = { north: 0, south: 1, east: 2 };
  const turnTo = async (k, v) => {
    for (let i = 0; i < 3 && (await state()).gates[k] !== v; i++) await press("Turn the " + k + " dial");
    assert.strictEqual((await state()).gates[k], v, "the " + k + " dial turns");
  };
  await turnTo("north", 0);
  await turnTo("south", 0);
  await turnTo("east", 2);
  await press("Pour a drop on the Hill of Three Waters");
  assert.ok(!(await ev(() => document.querySelector("dialog").open)), "you watch the table while the drop runs");
  await page.waitForTimeout(3700);
  assert.strictEqual(await title(), "Not yet");
  assert.deepStrictEqual((await state()).pour.right, { north: true, south: false, east: true });
  assert.match(await text(), /Swan River into the Mississippi/);
  assert.ok(!(await state()).reliefOpen, "a wrong dial keeps the drawer shut");
  // The dials turn from the room too, by clicking a plate.
  await use("gate-needle-south");
  assert.strictEqual((await state()).gates.south, 1);
  assert.match(await ev(() => document.querySelector("#toast").textContent), /south dial now points to Gulf of Mexico/);
  await use("relief-table");
  await press("Pour a drop on the Hill of Three Waters");
  await page.waitForTimeout(3700);
  assert.strictEqual(await title(), "Three seas");
  await press("Open it");
  // The card here brings back the one missed at the map table first; miss
  // it again, so it is still owed at the storage door.
  assert.strictEqual(await card(false), "relief");
  assert.ok(!(await state()).reliefOpen, "a wrong answer keeps the drawer shut");
  await card(true);
  assert.ok((await state()).reliefOpen, "the three seas and the card open the drawer");
  assert.strictEqual(await title(), "The drawer opens");
  await press("Take the tag");
  assert.deepStrictEqual((await state()).held, ["g3", "g1"]);
  await use("relief-table");
  assert.match(await text(), /open and empty/);
  for (const name of ["diorama", "canoe", "tools-case", "panel-g1-words", "panel-g1-south-70", "frame-g1-38"]) {
    await use(name);
    assert.ok((await title()).length > 3 && (await text()).length > 40, "Gallery I's " + name + " reads");
  }

  // Gallery II: the trader's ledger, the price board, the curator's card,
  // then the strongbox: a wrong code, then 3 7 6 (the wheels remember).
  await use("ledger");
  assert.strictEqual(await title(), "The trader’s ledger");
  assert.match(await text(), /Balance 2/);
  await press("Read the price board");
  assert.match(await text(), /Copper kettle · 6/);
  await press("Back to the ledger");
  await press("Read the curator’s card");
  assert.match(await text(), /Trader’s Ledger/);
  await use("strongbox");
  assert.strictEqual(await title(), "The strongbox");
  assert.match(await text(), /read 1 4 8/);
  await keys("123");
  assert.ok(!(await state()).boxOpen, "a wrong code keeps the box shut");
  assert.deepStrictEqual((await state()).wheels, [1, 2, 3], "the wheels stay where you set them");
  await keys("376");
  assert.strictEqual(await card(true), "ledger");
  assert.ok((await state()).boxOpen, "the balances and the card open the box");
  assert.strictEqual(await title(), "The lid lifts");
  await ev(() => new Promise((r) => setTimeout(r, 1000)));
  assert.ok((await ev(() => window.secondCopy.room.pose.box)) > 0.95, "the lid swings open on its hinges");
  await press("Take the tag");
  assert.deepStrictEqual((await state()).held, ["g3", "g1", "g2"]);
  await use("strongbox-lid");
  assert.match(await text(), /empty/);
  for (const name of ["price-board", "ledger-card", "fort-model", "voyageur-canoe", "counter-goods", "pelt-hung-0", "panel-g2-south-14", "frame-g2-scott", "frame-g2-fort"]) {
    await use(name);
    assert.ok((await title()).length > 3 && (await text()).length > 40, "Gallery II's " + name + " reads");
  }

  // The tray: the three tags from the closed galleries.
  await use("tray");
  assert.match(await text(), /For rehang/);
  await press("Take the three tags");
  assert.strictEqual((await state()).held.length, 6);

  // The timeline: one tag in the wrong bay, then all in the right ones.
  const bays = { g1: 0, g2: 1, g3: 3, g4: 4, g5: 5, g6: 7 };
  await use("bay-2");
  assert.match(await text(), /stays where it is/, "the 1849 bay is fixed");
  const tagText = {
    g1: "Glaciers melt and leave thousands of lakes.",
    g2: "Soldiers lay the cornerstone of a fort at Bdote.",
    g3: "Minnesota becomes the 32nd state.",
    g4: "War comes to Minnesota, in the state and in the South.",
    g5: "Iron ore is found on the Mesabi Range.",
    g6: "Hmong families begin arriving as refugees.",
  };
  await use("bay-0");
  await press("Hang: " + tagText.g4);
  await use("bay-0");
  await press("Take it down");
  assert.ok((await state()).held.includes("g4"));
  await close();
  for (const [id, i] of Object.entries(bays)) {
    await use("bay-" + i);
    await press("Hang: " + tagText[id]);
  }
  const s1 = await state();
  assert.strictEqual(s1.held.length, 0);
  assert.match(await ev(() => document.querySelector("#toast").textContent), /Every tag hangs/);

  // The storage keypad: a wrong code, then the code and the card that came back.
  await use("keypad");
  await keys("111111" === c.code ? "222222" : "111111");
  assert.ok(!(await state()).storeOpen, "a wrong code keeps storage shut");
  await keys(c.code);
  assert.strictEqual(await title(), "One more thing", "the missed card comes back at the door");
  await card(true);
  assert.ok((await state()).storeOpen, "storage opens");
  await press("Go in");

  // The cart: the rotation card, the blue folder.
  await use("cart");
  assert.match(await text(), /REPUBLICAN COPY/);
  await press("Read the rotation card");
  assert.match(await text(), /Democratic copy \(blue\)/);
  await press("Back to the cart");
  await press("Take the white folder");
  assert.strictEqual((await state()).carrying, "white");
  await use("cart");
  await press("Take the blue folder");
  assert.strictEqual((await state()).carrying, "blue", "swapping folders puts the white one back");
  // You can't leave holding it.
  await use("exit-door");
  assert.match(await text(), /can’t leave the building/);

  // Load it from the back of the case.
  await use("case", { x: -11 });
  await press("Load the blue folder");
  const s2 = await state();
  assert.strictEqual(s2.loaded, "blue");
  assert.strictEqual(s2.carrying, null);
  await use("case", { x: -8 });
  assert.match(await text(), /Democratic copy/);

  // A note, and out by Stair B.
  await use("notepad");
  await ev(() => (document.querySelector("#note-text").value = "Your cart was in storage. The blue copy is in the case."));
  await press("Leave the note on the cart");
  assert.match((await state()).note, /blue copy/);
  await use("exit-door");
  await press("Push the bar and go");
  assert.strictEqual((await state()).over, "second");
  assert.strictEqual(await title(), "The Second Copy");
  assert.match(await text(), /Ending 1 of 5/);
  assert.match(await text(), /Question report/);
  assert.match(await text(), /pins it to the board/);

  // The other endings, each from a fresh game.
  const fresh = async () => {
    await press("New game");
    await press("Begin");
  };
  const toStorage = async () => {
    await ev(() => {
      const s = window.secondCopy.state();
      s.storeOpen = true;
      window.secondCopy.room.refresh();
    });
  };
  await fresh();
  await toStorage();
  await use("phone");
  await press("Dial 0");
  await page.waitForTimeout(1800);
  assert.strictEqual((await state()).over, "escorted");

  await fresh();
  await toStorage();
  await use("cart");
  await press("Take the white folder");
  await use("case", { x: -11 });
  await press("Load the white folder");
  await use("exit-door");
  await press("Push the bar and go");
  assert.strictEqual((await state()).over, "wrong");

  await fresh();
  await toStorage();
  await use("exit-door");
  await press("Push the bar and go");
  assert.strictEqual((await state()).over, "cart");

  await fresh();
  await ev(() => {
    const s = window.secondCopy.state();
    s.elapsed = s.limit;
  });
  await close();
  await page.waitForTimeout(600);
  assert.strictEqual((await state()).over, "closing", "the bus leaves at 2:45");
  assert.match(await text(), /Ending 5 of 5/);
  assert.match(await text(), /5 found so far/);

  // Saves survive a reload; a game in progress continues.
  await press("New game");
  await press("Begin");
  await use("tray");
  await press("Take the three tags");
  await page.reload();
  await page.waitForFunction(() => window.secondCopy?.room, null, { timeout: 120000 });
  assert.strictEqual(await ev(() => document.querySelector("#enter").textContent), "Continue");
  await page.click("#enter");
  assert.strictEqual((await state()).held.length, 3, "the tags are still in hand after a reload");

  assert.deepStrictEqual(errors, [], "no console errors or failed requests");
  console.log("second copy OK: plates, Three Waters, ledger and strongbox, tray, timeline, keypad, cart, case, note and five endings");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
