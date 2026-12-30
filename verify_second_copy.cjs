// The Second Copy, played in a browser: the whole wing from the empty case
// to the bus. Every gallery's puzzle is done by hand, with a wrong try first,
// then the timeline, the keypad, the cart, the case, the note and the stair
// door. Then the other seven endings, the class-period visit, a teacher's
// choice of galleries, the clock, reading aloud, the score code, the
// boards and props, a save that survives a reload, and the rooms the view
// leaves out (what a doorway hides must never be missed).
//
//   node server.js &   # serves the repository on port 8081
//   node verify_second_copy.cjs [http://127.0.0.1:8081/] [part ...]
//
// Parts: play, endings, visits, reads, sight. All of them by default.
const assert = require("node:assert");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const base = args.find((a) => /^http/.test(a)) || "http://127.0.0.1:8081/";
const wanted = args.filter((a) => !/^http/.test(a));
const PARTS = { play, endings, visits, reads, sight };

async function open(browser, query = "", stored = {}) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Shader trouble arrives as a console error too.
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 400)));
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  page.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
  await page.addInitScript((o) => {
    // A stand-in voice that remembers what it was asked to say.
    window.said = [];
    class Utterance {
      constructor(text) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance, configurable: true });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        getVoices: () => [{ name: "Test", lang: "en-US", default: true, localService: true }],
        addEventListener() {},
        removeEventListener() {},
        cancel() {},
        pause() {},
        resume() {},
        speak(u) {
          window.said.push(u.text);
          setTimeout(() => u.onend?.(), 5);
        },
      },
    });
    if (sessionStorage.getItem("ready")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v);
    sessionStorage.setItem("ready", "1");
  }, stored);
  await page.goto(base + "second_copy.html" + query);
  const loaded = () => page.waitForFunction(() => window.secondCopy?.room && !document.querySelector("#enter").disabled, null, { timeout: 120000 });
  await loaded();

  const ev = (f, a) => page.evaluate(f, a);
  const g = {
    page, ev, errors, loaded,
    title: () => ev(() => document.querySelector("#title")?.textContent || ""),
    text: () => ev(() => document.querySelector("article").textContent),
    toast: () => ev(() => document.querySelector("#toast").textContent),
    shut: () => ev(() => !document.querySelector("dialog").open),
    close: () => ev(() => document.querySelector("dialog").open && document.querySelector("dialog").close()),
    state: () => ev(() => JSON.parse(JSON.stringify(window.secondCopy.state()))),
    case: () => ev(() => window.secondCopy.case()),
    // Wait for something the page does in its own time, however slowly this
    // machine draws.
    async until(what, f, a) {
      try {
        await page.waitForFunction(f, a, { timeout: 30000, polling: 50 });
      } catch {
        assert.fail("waited 30 s for " + what + " in “" + (await g.title()) + "”");
      }
    },
    // A button by its words, as a player reads them.
    async press(label) {
      const ok = await ev((l) => {
        const b = [...document.querySelectorAll("article button")].find((b) => b.textContent.trim() === l);
        if (!b || b.disabled) return false;
        b.click();
        return true;
      }, label);
      if (!ok) assert.fail("no button “" + label + "” in “" + (await g.title()) + "”: " + (await ev(() => [...document.querySelectorAll("article button")].map((b) => b.textContent.trim() + (b.disabled ? " (off)" : "")).join(" | "))));
      await page.waitForTimeout(40);
    },
    // A puzzle's own piece, by its key.
    async tap(...keys) {
      for (const k of keys) {
        const ok = await ev((k) => {
          const b = document.querySelector('article [data-key="' + k + '"]');
          if (!b || b.disabled) return false;
          b.click();
          return true;
        }, k);
        assert.ok(ok, "a piece “" + k + "” in “" + (await g.title()) + "”");
        await page.waitForTimeout(25);
      }
    },
    async use(name, at = {}) {
      await g.close();
      await ev(([n, a]) => window.secondCopy.interact(n, null, { crouch: false, x: 0, z: -20, ...a }), [name, at]);
      await page.waitForTimeout(40);
    },
    // Turn number wheels with their arrows until they show `faces`.
    async wheels(faces) {
      for (const [i, face] of faces.entries())
        await ev(([i, face]) => {
          const wheel = document.querySelectorAll("article .wheel")[i];
          for (let n = 0; n < 32 && wheel.querySelector("output b").textContent !== String(face); n++) wheel.querySelector("button").click();
          if (wheel.querySelector("output b").textContent !== String(face)) throw new Error("wheel " + i + " never shows " + face);
        }, [i, face]);
    },
    async keypad(digits) {
      for (const d of digits) await ev((k) => document.querySelector('[data-k="' + k + '"]').click(), d);
      await ev(() => document.querySelector('[data-k="✓"]').click());
      await page.waitForTimeout(80);
    },
    // A question card on screen: wait for its answers, then tap the right
    // figure (or a wrong one).
    async card(right = true) {
      await g.until("a question card with its answers up", () => document.querySelector(".lesson-card:not(.set) .slate button:not(:disabled)"));
      const lock = await ev(() => document.querySelector(".lesson-card").dataset.lock);
      // A wrong answer given in a rush adds a pause; read first.
      if (!right) await page.waitForTimeout(3200);
      const { figure, gallery } = await ev(
        ([lock, right]) => {
          const slip = window.secondCopy.state().quiz.cards[lock];
          const q = window.secondCopy.lesson.questions[slip.q];
          return { figure: slip.figures[slip.order.findIndex((o) => (right ? o === q.c : o !== q.c))], gallery: q.t || q.topic };
        },
        [lock, right],
      );
      await ev((f) => document.querySelector('.lesson-card .slate button[data-figure="' + f + '"]').click(), figure);
      // An answered card stands a moment, then the next one comes, or the
      // lock opens.
      if (right) await g.until("the answered card to go", () => !document.querySelector("article .lesson-card.set"));
      await page.waitForTimeout(right ? 40 : 200);
      // After a miss the explanation stays until the student moves on.
      if (!right) {
        await g.until("the explanation of the missed question", () => document.querySelector(".why-next"));
        await ev(() => document.querySelector(".why-next").click());
      }
      return { lock, gallery };
    },
    // Both cards on a lock, then the tag out of its drawer.
    async take(gallery) {
      const lock = { g1: "relief", g2: "ledger", g3: "map", g4: "causes", g5: "letters", g6: "log" }[gallery];
      for (const n of [1, 2]) assert.strictEqual((await g.card()).lock, lock + ":" + n);
      await g.press("Take the tag");
      assert.ok((await g.state()).held.includes(gallery), "the tag from " + gallery);
    },
    async start(visit, seed = 77) {
      await ev(([seed, visit]) => window.secondCopy.begin(window.secondCopy.newGame(seed, visit)), [seed, visit]);
      assert.strictEqual(await g.title(), "Everybody out");
    },
  };
  return g;
}
const fine = (g) => assert.deepStrictEqual(g.errors, [], "no console errors or failed requests");

const BAYS = { g1: 0, g2: 1, g3: 3, g4: 4, g5: 5, g6: 7 };
const EVENT = {
  g1: "Glaciers melt and leave thousands of lakes.",
  g2: "Soldiers lay the cornerstone of a fort at Bdote.",
  g3: "Minnesota becomes the 32nd state.",
  g4: "War comes to Minnesota, in the state and in the South.",
  g5: "Iron ore is found on the Mesabi Range.",
  g6: "Hmong families begin arriving as refugees.",
};

// ---- The whole wing, start to finish ---------------------------------------------
async function play(browser) {
  const g = await open(browser);
  const { page, ev, press, tap, use, title, text, state } = g;
  // From the menu, by the buttons a student uses.
  await ev(() => [...document.querySelectorAll("#pace button")].find((b) => /whole wing/i.test(b.textContent)).click());
  assert.match(await ev(() => document.querySelector(".lesson-note").textContent), /all six galleries · 75 minutes/);
  await page.click("#enter");
  await page.waitForTimeout(300);
  assert.strictEqual(await title(), "Everybody out", "the story opens");
  await press("Look closer");
  assert.match(await text(), /Rotation day/, "the curator's note is on the glass");
  const c = await g.case();
  assert.match(c.code, /^[1-9]{6}$/, "a six-digit storage code");
  assert.strictEqual((await state()).open.length, 6);
  await use("case", { x: -11 });
  assert.strictEqual(await title(), "The loading drawer", "the case loads from behind");

  // Gallery III: plates to years. Two swapped first.
  await use("map-table");
  for (const [plate, year] of [[1851, 1837], [1837, 1851], [1854, 1854], [1855, 1855], [1863, 1863]]) await tap("p" + plate, "r" + year);
  assert.match(await text(), /3 of 5 are beside the right year/);
  assert.ok(!(await state()).mapOpen);
  await tap("p1837", "r1837");
  assert.strictEqual(await title(), "Five treaties, twenty-six years", "hanging a plate on a taken year swaps the two");
  // Leaving a solved puzzle before its question cards doesn't undo it.
  await use("map-table");
  assert.strictEqual(await title(), "Five treaties, twenty-six years", "the solved puzzle still offers its drawer");
  assert.ok(!(await g.shut()));
  await press("Open the drawer");
  // One wrong answer on the last card: it changes, and the question missed
  // comes back at the storage door.
  assert.strictEqual((await g.card()).lock, "map:1");
  assert.strictEqual((await g.card(false)).lock, "map:2");
  assert.ok(!(await state()).mapOpen, "a wrong answer keeps the drawer shut");
  await g.card();
  await press("Take the tag");
  await use("map-drawer");
  assert.match(await text(), /empty now/);

  // Gallery I: three dials, a wasted pour, then the right seas.
  await use("relief-card");
  assert.match(await text(), /Set the dial there to the sea it reaches/);
  await use("relief-table");
  const setGate = async (k, v) => {
    for (let i = 0; i < 3 && (await state()).gates[k] !== v; i++) await tap(k);
    assert.strictEqual((await state()).gates[k], v, "the " + k + " dial turns");
  };
  await setGate("north", 0);
  await setGate("south", 0);
  await setGate("east", 2);
  const before = (await state()).elapsed;
  await press("Pour a drop on the hill");
  assert.ok(await g.shut(), "you watch the table while the drop runs");
  await g.until("the drop to run out", () => document.querySelector("dialog").open);
  assert.strictEqual(await title(), "The light goes out");
  const spent = await state();
  assert.deepStrictEqual(spent.pour.right, { north: false, south: false, east: false }, "a wrong pour doesn't say which dial is wrong");
  assert.ok(spent.elapsed - before > (spent.limit / 45) * 0.99, "a wrong pour costs a minute on the museum's clock");
  await use("gate-needle-south");
  assert.strictEqual((await state()).gates.south, 1, "the dials turn from the room too");
  assert.match(await g.toast(), /south dial now points to Gulf of Mexico/);
  await use("relief-table");
  await press("Pour a drop on the hill");
  await g.until("the drops to reach the sea", () => document.querySelector("dialog").open);
  assert.strictEqual(await title(), "Three seas");
  await press("Open the drawer");
  await g.take("g1");

  // Gallery II: the ledger, the board and the strongbox.
  await use("ledger");
  for (const a of c.ledger) assert.ok((await text()).includes(a.text), "the ledger shows this game's accounts");
  await press("Read the price board");
  await press("Back to the ledger");
  await press("Try the strongbox");
  await g.wheels([1, 2, 3]);
  await press("Lift the lid");
  assert.match(await text(), /It holds fast/);
  assert.ok(!(await state()).boxOpen);
  await use("strongbox");
  assert.deepStrictEqual((await state()).wheels, [1, 2, 3], "the wheels stay where you set them");
  await g.wheels(c.box.split(""));
  await press("Lift the lid");
  await g.take("g2");
  await g.until("the lid to swing open on its hinges", () => window.secondCopy.room.pose.box > 0.95);

  // Gallery IV: the bench gives nothing away until the cards are in order.
  await use("bench-drawer");
  assert.match(await text(), /Nothing here says which date/);
  await press("Look at the card board");
  const ORDER = ["treaties", "smaller", "late", "hunger", "war", "trials", "camp", "driven"];
  await tap("check");
  assert.match(await text(), /[01] of 8 are where the accounts put them/);
  for (let i = 0; i < 8; i++) {
    const at = (await state()).causes.indexOf(ORDER[i]);
    if (at !== i) await tap("c" + at, "c" + i);
  }
  assert.strictEqual(await title(), "The last card");
  assert.match(await text(), /262 men of the First Minnesota/);
  await press("Go to the bench drawer");
  await g.wheels([1, "Jul", 1863]);
  await press("Pull the drawer");
  assert.ok(!(await state()).benchOpen, "the day before keeps it shut");
  await g.wheels([2, "Jul", 1863]);
  await press("Pull the drawer");
  await g.take("g4");

  // Gallery V: read six letters, pin one wrong, light three lamps.
  await use("rail-map");
  assert.ok(await ev(() => document.querySelector('[data-key="l1"]').disabled), "a letter must be read before it can be pinned");
  const TOWN = { 1: "benson", 2: "newulm", 3: "virginia", 4: "moorhead", 5: "stpaul", 6: "hinckley" };
  for (const n of Object.keys(TOWN)) {
    await use("trunk-" + n);
    assert.strictEqual(await title(), "Letter " + n);
    assert.ok((await text()).length > 250);
  }
  await press("Take it to the railroad map");
  await tap("tduluth", "l1", "tbenson", "l4", "tmoorhead");
  assert.match(await text(), /Prairie lines, lit/);
  await tap("l3", "tvirginia");
  assert.ok(!/Northern lines, lit/.test(await text()), "a letter in the wrong town leaves its lamp dark");
  await tap("tduluth", "thinckley", "l2", "tnewulm", "l5", "tstpaul");
  assert.strictEqual(await title(), "Three lamps");
  // Leaving a solved puzzle before its question cards doesn't undo it.
  await use("rail-map");
  assert.strictEqual(await title(), "Three lamps", "the solved puzzle still offers its drawer");
  assert.ok(!(await g.shut()));
  await press("Open the drawer");
  await g.take("g5");

  // Gallery VI: hear six broadcasts, then log them.
  await use("radio");
  await tap("s0", "s1", "s2");
  await press("Go to the program log");
  assert.strictEqual(await ev(() => document.querySelectorAll("article .chips button").length), 3, "only what you've heard can be logged");
  await use("tv");
  await tap("s0", "s1", "s2");
  await page.waitForTimeout(600);
  assert.ok((await ev(() => window.said.join(" "))).length > 100, "a broadcast is spoken aloud");
  assert.strictEqual((await state()).heard.length, 6);
  await press("Go to the program log");
  const PROGRAMS = ["citizens", "strike", "ration", "speech", "patrol", "families"];
  for (const [i, id] of ["strike", "citizens", "ration", "speech", "patrol", "families"].entries()) await tap("h" + id, "g" + i);
  assert.match(await text(), /4 of 6 are in the right row/);
  await tap("hcitizens", "g0");
  assert.deepStrictEqual((await state()).log, PROGRAMS);
  assert.strictEqual(await title(), "On the air");
  // Leaving a solved puzzle before its question cards doesn't undo it.
  await use("log-board");
  assert.strictEqual(await title(), "On the air", "the solved puzzle still offers its drawer");
  assert.ok(!(await g.shut()));
  await press("Try the desk drawer");
  await g.take("g6");

  // The timeline: a wrong bay, then every tag under its date.
  await use("tray");
  assert.match(await text(), /Every gallery’s tag comes back here/);
  await use("bay-2");
  assert.match(await text(), /stays where it is/, "the 1849 bay is fixed");
  await use("bay-0");
  await press("Hang: " + EVENT.g4);
  await use("bay-4");
  await press("Hang: " + EVENT.g1);
  for (const id of ["g2", "g3", "g5", "g6"]) {
    await use("bay-" + BAYS[id]);
    await press("Hang: " + EVENT[id]);
  }
  assert.match(await g.toast(), /4 of 6 tags/);
  for (const i of [0, 4]) {
    await use("bay-" + i);
    await press("Take it down");
  }
  for (const id of ["g1", "g4"]) {
    await use("bay-" + BAYS[id]);
    await press("Hang: " + EVENT[id]);
  }
  assert.match(await g.toast(), /Every tag hangs/);

  // The evidence in the hall, and what the notebook makes of it.
  for (const [name, id] of Object.entries({ "guard-clipboard": "clipboard", "wet-floor": "floorSlip", "wheel-tracks": "tracks", "cart-board": "cartBoard", "work-order": "workOrder" })) {
    await use(name);
    assert.ok((await state()).seen.includes(id), name + " is evidence");
  }
  await g.close();
  await page.click("#notes");
  await press("What happened to Cart 3?");
  assert.strictEqual(await ev(() => document.querySelectorAll("article .entry").length), 5, "five pieces of evidence");
  const pick = (part, v) =>
    ev(([part, v]) => {
      const e = document.querySelector("#theory-" + part);
      e.value = v;
      e.dispatchEvent(new Event("change"));
    }, [part, v]);
  await pick("who", "floor");
  await pick("why", "tidy");
  assert.deepStrictEqual((await state()).theory, { who: "floor", where: null, why: "tidy" });

  // The keypad: a wrong code, the code, and the card that came back.
  await use("keypad");
  await g.keypad(c.code === "111111" ? "222222" : "111111");
  assert.ok(!(await state()).storeOpen, "a wrong code keeps storage shut");
  await page.waitForTimeout(750);
  await g.keypad(c.code);
  assert.strictEqual(await title(), "One more thing", "the missed card comes back at the door");
  await g.card();
  assert.ok((await state()).storeOpen, "storage opens");
  await press("Go in");

  // The cart: two folders alike but for their slips.
  await use("cart");
  assert.match(await text(), /In the chair: H\. H\. Sibley/);
  assert.match(await text(), /In the chair: St\. A\. D\. Balcombe/);
  assert.ok(!/Democrat|Republican|blue|white/i.test(await text()), "the cart doesn't say whose copy is whose");
  await press("Read the rotation card");
  await press("Back to the cart");
  const takeFolder = (which) => ev((i) => document.querySelectorAll(".folder-slip")[i].querySelector("button").click(), c.folders.indexOf(which));
  await takeFolder("white");
  assert.strictEqual((await state()).carrying, "white");
  await use("cart");
  await takeFolder("blue");
  assert.strictEqual((await state()).carrying, "blue", "taking the other puts the first one back");
  await use("exit-door");
  assert.match(await text(), /can’t leave the building/);
  await use("case", { x: -11 });
  await press("Load the folder");
  assert.strictEqual((await state()).loaded, "blue");
  await press("Look at it from the front");
  assert.match(await text(), /blue-tinted paper/);

  // The note, and out by Stair B.
  await use("notepad");
  await ev(() => {
    const t = document.querySelector("#note-text");
    t.value = "Sorry about the mess. <b>";
    t.dispatchEvent(new Event("input"));
  });
  assert.match(await text(), /Sorry about the mess\. <b>/, "your own words, and never as markup");
  await press("Leave the note on the cart");
  assert.deepStrictEqual([(await state()).note.who, (await state()).note.why], ["floor", "tidy"], "the note starts from what you decided in the notebook");
  await use("exit-door");
  await press("Push the bar and go");
  assert.strictEqual((await state()).over, "second");
  assert.match(await text(), /Question report/);
  const code = await ev(() => document.querySelector(".finish-code .code").textContent);
  const read = await ev(async (code) => (await import("./assets/js/kit/scoreCode.js")).readScoreCode(code), code);
  assert.strictEqual(read.ending, "The Second Copy", "the code names the ending");
  assert.ok(read.asked >= 12 && read.right === read.asked - 1, "and the score: " + JSON.stringify(read));
  assert.strictEqual(await ev(() => document.querySelectorAll(".album .found").length), 1);
  fine(g);
  return "six galleries, timeline, keypad, cart, case, note, score code " + code;
}

// ---- Every other way it can end ---------------------------------------------------
async function endings(browser) {
  const g = await open(browser);
  const { page, ev, press, use, text, state } = g;
  const jump = (o) =>
    ev((o) => {
      Object.assign(window.secondCopy.state(), o);
      window.secondCopy.room.refresh();
    }, o);
  const leave = async (o) => {
    await g.start("whole");
    await jump({ storeOpen: true, ...o });
    await use("exit-door");
    await press("Push the bar and go");
    return (await state()).over;
  };
  const seen = new Set();
  const check = async (kind, over, words) => {
    assert.strictEqual(over, kind);
    assert.match(await text(), words);
    seen.add(kind);
  };
  await check("halfstory", await leave({ loaded: "blue", note: { who: "guard", why: "tidy", text: "" } }), /./);
  await check("mystery", await leave({ loaded: "blue" }), /./);
  await check("wrong", await leave({ loaded: "white", note: { who: "floor", why: "tidy", text: "" } }), /./);
  await check("cart", await leave({}), /./);
  await g.start("whole");
  await jump({ storeOpen: true });
  await use("phone");
  await press("Dial 0");
  await g.until("the guard to answer", () => window.secondCopy.state().over);
  await check("escorted", (await state()).over, /./);
  await g.start("whole");
  await use("fire-doors");
  await press("Push the bar");
  await press("Push it");
  await check("alarm", (await state()).over, /./);
  await g.start("whole");
  await ev(() => {
    const s = window.secondCopy.state();
    s.elapsed = s.limit;
    document.querySelector("dialog").close();
  });
  await g.until("the wing to close", () => window.secondCopy.state().over);
  await check("closing", (await state()).over, /./);
  await check("second", await leave({ loaded: "blue", note: { who: "floor", why: "tidy", text: "" } }), /./);
  assert.strictEqual(seen.size, 8);
  assert.strictEqual(await ev(() => document.querySelectorAll(".album .found").length), 8, "the album has all eight");

  // The clock runs while you read, unless the player asks it to wait; it
  // stops for the notebook, question cards and pause, and in Gallery IV.
  await g.start("whole");
  const runs = () => ev(() => window.secondCopy.clockRuns());
  await use("price-board");
  assert.ok(await runs(), "reading takes time");
  await g.close();
  assert.ok(await runs());
  await page.click("#notes");
  assert.ok(!(await runs()), "the notebook stops the clock");
  await g.close();
  await page.click("#pause");
  assert.ok(!(await runs()), "so does pausing");
  await press("Clock waits");
  await use("price-board");
  assert.ok(!(await runs()), "the clock can wait while you read");
  await g.close();
  await ev(() => window.secondCopy.room.teleport(8, -20, 0));
  await page.waitForTimeout(300);
  assert.ok(!(await runs()), "the clock stops in Gallery IV");
  assert.match(await ev(() => document.querySelector("#held").textContent), /stopped/);
  fine(g);
  return "eight endings, the album and the clock";
}

// ---- Shorter visits, lessons and saves ----------------------------------------------
async function visits(browser) {
  const g = await open(browser);
  const { page, ev, press, tap, use, text, state } = g;
  assert.match(await ev(() => document.querySelector(".lesson-note").textContent), /Gallery III and two others · 45 minutes/, "a class period is the default");
  await page.click("#enter");
  await page.waitForTimeout(200);
  const s = await state();
  assert.ok(s.open.length === 3 && s.open.includes("g3"), "three galleries: " + s.open);
  assert.strictEqual(s.limit, 45 * 60);
  const shut = Object.keys(BAYS).filter((k) => !s.open.includes(k));
  const flag = { g1: "relief-drawer", g2: "strongbox", g4: "bench-drawer", g5: "mail-drawer", g6: "log-drawer" };
  for (const k of shut) {
    await use(flag[k]);
    assert.match(await text(), /Tag’s on the rotunda tray/, k + " is already tested");
  }
  await use("tray");
  await press("Take the tags");
  assert.deepStrictEqual((await state()).held.sort(), shut, "the others' tags wait on the tray");
  // A game in progress is there after a reload.
  await page.reload();
  await g.loaded();
  assert.strictEqual(await ev(() => document.querySelector("#enter").textContent), "Continue");
  await page.click("#enter");
  assert.deepStrictEqual((await state()).held.sort(), shut);
  fine(g);
  await page.close();

  // A teacher's lesson: their questions, their galleries, their minutes.
  const encode = (data) => "?data=" + encodeURIComponent(Buffer.from(JSON.stringify(data)).toString("base64"));
  const questions = Array.from({ length: 4 }, (_, i) => ({ q: "Teacher’s question " + (i + 1) + "?", o: ["Right", "Wrong " + i, "Also wrong " + i, "Not this " + i], c: 0 }));
  const t = await open(browser, encode({ questions, config: { mode: "quick", minutes: 60, title: "Unit 4 review", galleries: ["g5"] } }));
  assert.match(await t.ev(() => document.querySelector(".lesson-note").textContent), /Unit 4 review.*Gallery III and one other · 60 minutes until the bus · Quick/);
  await t.page.click("#enter");
  await t.page.waitForTimeout(200);
  assert.deepStrictEqual((await t.state()).open, ["g3", "g5"]);
  await t.use("map-table");
  assert.match(await t.text(), /Teacher’s question/, "in Quick mode the card alone opens the lock");
  await t.card();
  assert.ok((await t.state()).mapOpen);
  fine(t);
  await t.page.close();

  // Story only: no questions anywhere.
  const story = await open(browser, encode({ questions: [], config: { mode: "story", minutes: 45, galleries: ["g6"] } }));
  assert.match(await story.ev(() => document.querySelector(".lesson-note").textContent), /Story only/);
  await story.page.click("#enter");
  await story.page.waitForTimeout(200);
  await story.use("map-table");
  for (const y of [1837, 1851, 1854, 1855, 1863]) await story.tap("p" + y, "r" + y);
  await story.press("Open the drawer");
  await story.press("Take the tag");
  assert.deepStrictEqual((await story.state()).held, ["g3"]);
  fine(story);
  await story.page.close();
  return "a class period, a saved game, a teacher's lesson and story only";
}

// ---- Everything that can be examined says something ------------------------------------
async function reads(browser) {
  const g = await open(browser);
  const { page, ev } = g;
  await g.start("whole");
  // The names the view would offer, from every moving and fixed piece.
  const names = await ev(async () => {
    const { BOARDS } = await import("./assets/js/second_copy/words.js");
    const parts = Object.keys(window.secondCopy.room.parts);
    return { parts, boards: Object.keys(BOARDS) };
  });
  assert.ok(names.boards.length >= 50, "every board");
  const silent = [];
  for (const name of names.boards.map((b) => "panel-" + b).concat(names.parts.filter((n) => /^(frame|hall-frame|hall-photo|rotunda-frame|listen|trunk|bay)-/.test(n)))) {
    await g.use(name);
    const said = await g.text();
    if (await g.shut() || said.length < 60) silent.push(name);
  }
  assert.deepStrictEqual(silent, [], "these say nothing");
  // The clock over the old front doors tells the game's own time, 2:00 on.
  await g.use("hall-clock");
  const clock = await g.text();
  assert.ok(/It says 2:0\d\./.test(clock), "the clock: " + clock);
  const hands = await ev(() => ["hour", "minute"].map((n) => window.secondCopy.room.parts["hall-clock-" + n].getWorldQuaternion(new window.secondCopy.room.camera.quaternion.constructor()).z));
  assert.ok(Math.abs(Math.asin(hands[0])) > 0.4, "the hour hand stands at two");
  await g.close();
  // Reading aloud: the button speaks the page's words, without its buttons.
  await g.use("panel-" + names.boards[0]);
  await ev(() => (window.said.length = 0));
  await page.click("#read-aloud");
  await page.waitForTimeout(200);
  const said = await ev(() => window.said.join(" "));
  assert.ok(said.length > 60 && !/Add to notebook/.test(said), "read aloud: " + said.slice(0, 80));
  // Hints: three for a step, in your own gallery first.
  await g.close();
  await ev(() => window.secondCopy.room.teleport(-8, -13.5, 0));
  await page.waitForTimeout(200);
  await page.click("#notes");
  await ev(() => [...document.querySelectorAll("article button")].find((b) => /^Hints/.test(b.textContent)).click());
  await g.press("Use a hint (5 left)");
  assert.match(await g.text(), /ledger|account|beaver|price/i, "a hint for the gallery you're in");
  fine(g);
  return names.boards.length + " boards, pictures, letters, reading aloud and hints";
}

// ---- Rooms left out of the picture -------------------------------------------------------
// The view draws only the rooms a doorway lets you see. Drawing everything
// must give the same picture from anywhere.
async function sight(browser) {
  const g = await open(browser, "", { "second-copy-quality": "sharp" });
  const { ev } = g;
  await g.page.setViewportSize({ width: 640, height: 360 });
  await g.start("whole");
  await g.close();
  const spots = [
    [0, -2, 0], [0, -12, 3.1], [-3, -4, 1.2], [3.4, -12, -1.4], [-8, -4, -1.5], [-11, -4, 1.6], [-7, -12, -1.5], [-9, -20, -0.8], [8, -4, 1.5], [7, -12, 1.2],
    [9, -20, 1.9], [0, -26.5, 0], [0, -31, 3.1], [-4, -31, 2.2], [3, -34, 2.6], [0, -36.5, 3.1], [0, -36, 0], [-1, -42, 3.1], [2, -44, 2.4], [-4.6, -12, -1.6],
  ];
  const worst = await ev((spots) => {
    const { room } = window.secondCopy;
    const canvas = document.querySelector("#room");
    const meshes = [];
    let root = Object.values(room.parts)[0];
    while (root.parent) root = root.parent;
    root.traverse((o) => o.isMesh && meshes.push(o));
    const flat = document.createElement("canvas");
    flat.width = 320;
    flat.height = 180;
    const x = flat.getContext("2d", { willReadFrequently: true });
    const grab = () => {
      x.drawImage(canvas, 0, 0, 320, 180);
      return x.getImageData(0, 0, 320, 180).data;
    };
    let worst = { off: 0 };
    let saved = 0;
    for (const [px, pz, yaw] of spots) {
      room.teleport(px, pz, yaw);
      room.draw();
      const a = grab();
      saved += meshes.filter((m) => !m.visible).length / meshes.length;
      room.draw({ all: true });
      const b = grab();
      let off = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) off++;
      if (off > worst.off) worst = { off, at: [px, pz, yaw] };
    }
    return { ...worst, saved: saved / spots.length };
  }, spots);
  assert.ok(worst.off <= 12, "a hidden room was missed: " + JSON.stringify(worst));
  assert.ok(worst.saved > 0.2, "leaving rooms out saves work: " + JSON.stringify(worst));
  fine(g);
  return "20 views match with every room drawn (" + Math.round(worst.saved * 100) + "% of pieces left out)";
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const run = Object.entries(PARTS).filter(([k]) => !wanted.length || wanted.includes(k));
  // Side by side: each part has a page of its own.
  const results = await Promise.allSettled(
    run.map(async ([name, part]) => {
      const context = await browser.newContext();
      const said = await part({ newPage: (o) => browser.newPage(o) });
      await context.close();
      console.log(name + ": " + said);
    }),
  );
  await browser.close();
  const failed = results.map((r, i) => [run[i][0], r]).filter(([, r]) => r.status === "rejected");
  for (const [name, r] of failed) console.error("FAILED " + name + ": " + (r.reason.stack || r.reason));
  if (failed.length) process.exit(1);
  console.log("second copy OK");
})();
