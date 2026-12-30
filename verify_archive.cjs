// Run against the served game or the packed HTML. Both walks use the public
// controls. The clock advances in small increments to keep stride lengths
// repeatable on machines using software WebGL. No camera or game hooks.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { existsSync } = require("node:fs");
const path = require("node:path");
// ARCHIVE_LESSON=layered or quick plays with a teacher's question set.
const lessonMode = process.env.ARCHIVE_LESSON;
const lesson = lessonMode && {
  config: { mode: lessonMode, title: "Test lesson" },
  questions: [
    ["Capital of France?", ["Paris", "Lyon", "Nice", "Lille"], 0],
    ["2 + 2 × 3?", ["12", "8", "10", "6"], 1],
    ["Largest planet?", ["Mars", "Venus", "Jupiter", "Earth"], 2],
    ["H₂O is…", ["salt", "air", "sand", "water"], 3],
    ["Author of Hamlet?", ["Shakespeare", "Dickens", "Austen", "Byron"], 0],
    ["Square root of 81?", ["7", "9", "8", "6"], 1],
    ["Freezing point of water (°C)?", ["10", "32", "0", "-10"], 2],
    ["Opposite of ‘ancient’?", ["old", "aged", "past", "modern"], 3],
    ["Fastest land animal?", ["Cheetah", "Lion", "Horse", "Hare"], 0],
    ["Sides on a hexagon?", ["5", "6", "7", "8"], 1],
    ["Gas plants absorb?", ["Oxygen", "Helium", "Carbon dioxide", "Neon"], 2],
    ["Year has how many months?", ["10", "11", "13", "12"], 3],
  ].map(([q, o, c]) => ({ t: "General", q, o, c, w: "Remember this one." })),
};
let storageKey = "night-shift-walk-v1";
const url = process.env.ARCHIVE_URL || "http://127.0.0.1:3000/archive.html";
const packed = process.env.ARCHIVE_HTML;
const saveShots = process.env.ARCHIVE_SHOTS;
const wide = { width: 960, height: 600 };
const phone = { width: 390, height: 844 };
const wrap = (value) => Math.atan2(Math.sin(value), Math.cos(value));

async function play(browser, touch, seed) {
  const { makeCase, newGame } = await import("./assets/js/archiveCase.js");
  const quick = lessonMode === "quick";
  if (lesson) {
    const { readLesson, lessonKey } = await import("./assets/js/archiveQuiz.js");
    storageKey = lessonKey(readLesson(lesson));
  }
  const viewport = touch ? phone : wide;
  const p = await browser.newPage({
    viewport,
    reducedMotion: "reduce",
    hasTouch: touch,
    isMobile: touch,
  });
  const cdp = touch ? await p.context().newCDPSession(p) : null;
  const platform = touch ? "touch" : "desktop";
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  // Seed only a blank profile so failures can be reproduced with the same
  // documents. Reloading uses the actual automatic save from the walk.
  if (seed != null) {
    await p.addInitScript(
      ([key, profile]) => {
        // Seed once per tab. On file:// pages storage can read as empty this
        // early during a reload, which would replace the real save.
        if (sessionStorage.getItem("seeded")) return;
        sessionStorage.setItem("seeded", "1");
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(profile));
      },
      [storageKey, newGame(seed)],
    );
  }
  // A downloaded lesson carries its own questions.
  if (lesson && !packed)
    await p.addInitScript((data) => (window.CUSTOM_GAME_DATA = data), lesson);
  const state = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), storageKey);
  const clock = (ms) => p.clock.fastForward(Math.max(1, Math.round(ms)));
  async function advance(ms) {
    for (let t = Math.round(ms); t > 0; t -= 112) await clock(Math.min(t, 112));
  }
  async function hit(locator) {
    if (touch) await locator.tap();
    else await locator.click();
  }
  const button = (name) => hit(p.getByRole("button", { name, exact: true }));
  // Enter works while the office is still downloading. It opens the
  // briefing, whose own button unlocks once the office is ready.
  async function enterOffice(name) {
    await hit(p.locator("#enter"));
    await clock(30);
    if (await p.locator("#brief").isVisible()) {
      assert.equal(await p.locator("#brief-go").textContent(), name);
      await p.locator("#brief-go:enabled").waitFor({ timeout: 120000 });
      await hit(p.locator("#brief-go"));
      await clock(30);
    }
    assert.ok(await p.locator("#welcome").isHidden(), "The office opened");
  }
  async function close(name = "Put away") {
    await button(name);
    await clock(35);
  }
  async function expectPanel(title) {
    // In a lesson, about half the ordinary objects and papers carry a slip
    // that must be answered before they open.
    if (
      lesson &&
      (await p
        .locator("dialog")
        .evaluate((d) => d.open && d.classList.contains("screened")))
    )
      await answerSlip();
    assert.equal(
      await p.locator("dialog").evaluate((d) => d.open),
      true,
      "Expected " + title,
    );
    assert.equal(await p.locator("#title").textContent(), title);
    assert.ok(
      await p
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth + 3),
      "Horizontal overflow on " + title,
    );
  }
  // Answer Ada's slip in the open dialog. A miss is made at once, so it also
  // counts as a rushed guess and the ink must dry before the next try.
  async function answerSlip({ miss = false, strike = false, photo } = {}) {
    await p.locator(".slip .ward").waitFor();
    if (miss)
      assert.ok(await p.locator(".ward button").first().isDisabled(), "Read first");
    await advance(3200);
    await p.locator(".slip-a:not([hidden])").waitFor();
    if (photo) await shot(photo);
    if (strike) {
      // Crossing out has its own budget. It never costs a story hint.
      const before = await state();
      await hit(p.locator(".slip-hint"));
      await clock(30);
      assert.equal((await state()).struck.length, before.struck.length + 1);
      assert.equal((await state()).hintLog.length, before.hintLog.length);
      assert.ok((await p.locator(".slip-a li.struck").count()) >= 1);
    }
    const figureFor = async (right) => {
      const asked = await p.locator(".slip-q").textContent();
      const q = lesson.questions.find((x) => x.q === asked);
      assert.ok(q, "Unknown question " + asked);
      const rows = await p
        .locator(".slip-a li")
        .evaluateAll((li) =>
          li.map((x) => [x.querySelector("b").textContent, x.querySelector("span").textContent]),
        );
      return rows.find(([, text]) => (text === q.o[q.c]) === right)[0];
    };
    if (miss) {
      const limit = (await state()).limit;
      await button(await figureFor(false));
      await clock(30);
      const after = await state();
      assert.equal(after.limit, limit - 60, "A miss brings dawn a minute closer");
      assert.ok(after.quiz.flags >= 1, "An instant miss is flagged");
      // The teacher's explanation comes first, then a different question.
      assert.match(await p.locator(".why-text").textContent(), /^Remember/);
      assert.equal(await p.locator(".ward").count(), 0, "No answering past the explanation");
      if (photo) await shot(photo + "-why");
      await button("Next question");
      await clock(30);
      assert.ok(await p.locator(".ward button").first().isDisabled());
      await advance(10500 + 3200);
      await p.locator(".slip-a:not([hidden])").waitFor();
    }
    await button(await figureFor(true));
    await clock(30);
    assert.ok(await p.locator(".slip.set").isVisible());
    await advance(1000);
  }
  async function shot(name) {
    if (!saveShots) return;
    await clock(228);
    await p.evaluate(() =>
      document.getElementById("room").getContext("webgl2")?.finish(),
    );
    await clock(49);
    // A screenshot waits for a frame even when the renderer has a
    // pending fence on a software-only test machine.
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: path.join(saveShots, platform + "-" + name + ".png"),
    });
  }
  // Use real pointer capture and a touch contact on the thumb pad.
  async function pointer(phase, x, y) {
    if (cdp) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touch" + phase,
        touchPoints: phase === "End" ? [] : [{ x, y, id: 7 }],
      });
    } else if (phase === "Start") {
      await p.mouse.move(x, y);
      await p.mouse.down();
    } else if (phase === "End") await p.mouse.up();
    else await p.mouse.move(x, y);
  }
  async function look(yaw, pitch = 0) {
    const a = (await state()).player;
    const dyaw = wrap(yaw - a.yaw),
      dpitch = pitch - a.pitch;
    const gain =
      (touch ? 2.46 : 2.18) /
      Math.max(355, Math.min(viewport.width, viewport.height));
    // The view follows the hand (assets/js/kit/look.js): drag right turns
    // right, drag down looks down.
    const dx = dyaw / gain,
      dy = -dpitch / gain;
    const pieces = Math.ceil(
      Math.max(
        Math.abs(dx) / (0.4 * viewport.width),
        Math.abs(dy) / (0.35 * viewport.height),
      ),
    );
    if (Math.hypot(dx, dy) < 0.5) return;
    for (let i = 0; i < pieces; i++) {
      const x = viewport.width / 2,
        y = viewport.height / 2;
      await pointer("Start", x, y);
      if (Math.hypot(dx, dy) / pieces < 12) await pointer("Move", x + 18, y);
      await pointer("Move", x + dx / pieces, y + dy / pieces);
      await pointer("End");
    }
    const v = (await state()).player;
    assert.ok(
      Math.abs(wrap(yaw - v.yaw)) < 0.023,
      "Turn did not follow the pointer",
    );
    assert.ok(
      Math.abs(pitch - v.pitch) < 0.023,
      "Tilt did not follow the pointer",
    );
  }
  async function stance(crouch) {
    if ((await state()).player.crouch === crouch) return;
    if (touch) await button("Crouch");
    else await p.keyboard.press("c");
    await clock(41);
    assert.equal((await state()).player.crouch, crouch);
  }
  let distance = 0;
  async function forward(length) {
    if (touch) {
      const r = await p.locator("#pad").boundingBox();
      await pointer("Start", r.x + r.width * 0.5, r.y + r.height * 0.1);
    } else {
      await p.keyboard.down("Shift");
      await p.keyboard.down("w");
    }
    await advance((length * 1000) / (touch ? 1.565 : 2.665));
    if (touch) await pointer("End");
    else {
      await p.keyboard.up("w");
      await p.keyboard.up("Shift");
    }
    await clock(28);
  }
  async function walk(x, z) {
    await stance(false);
    let gap;
    for (let i = 0; i < 3; i++) {
      const start = (await state()).player;
      const dx = x - start.x,
        dz = z - start.z;
      gap = Math.hypot(dx, dz);
      if (gap < 0.037) return;
      await look(Math.atan2(dx, -dz), -0.095);
      await forward(gap);
      const end = (await state()).player;
      distance += Math.hypot(end.x - start.x, end.z - start.z);
      gap = Math.hypot(end.x - x, end.z - z);
      if (gap < 0.055) return;
    }
    assert.fail(
      "Could not walk to " + [x, z] + " (gap " + gap.toFixed(3) + ")",
    );
  }
  const use = async () => {
    if (touch) await button("Examine");
    else await p.keyboard.press("e");
    await clock(40);
  };
  async function inspect(x, y, z, { crouch = false, photo } = {}) {
    await stance(crouch);
    const a = (await state()).player;
    await look(
      Math.atan2(x - a.x, a.z - z),
      Math.atan2(y - (crouch ? 0.776 : 1.475), Math.hypot(x - a.x, z - a.z)),
    );
    await clock(49);
    if (photo) await shot(photo);
    await use();
  }
  async function tapDial(selector, stop, radius) {
    const item = p.locator(selector);
    await item.scrollIntoViewIfNeeded();
    const r = await item.boundingBox();
    const a = (stop * Math.PI) / 6;
    const x = r.x + r.width * (0.5 + radius * Math.sin(a)),
      y = r.y + r.height * (0.5 - radius * Math.cos(a));
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
  }
  const milestone = (label) =>
    console.log(
      "[" + platform + "] " + label + " (" + Math.round(distance) + " m)",
    );
  try {
    if (packed) {
      await p.route("**/*", (r) => {
        if (r.request().url() === url)
          return r.fulfill({ path: packed, contentType: "text/html" });
        errors.push(
          "External asset in offline build " + r.request().url().slice(0, 80),
        );
        return r.abort();
      });
    }
    const epoch = new Date("2026-01-01T00:00:00Z");
    await p.clock.install({ time: epoch });
    await p.clock.pauseAt(new Date(epoch.getTime() + 1000));
    await p.goto(url);
    await p.locator("#enter:enabled").waitFor();
    await enterOffice(seed == null ? "Enter office" : "Continue case");
    await clock(64);
    const profile = await state();
    const c = makeCase(profile.seed, profile.edition);
    // Desk props move between cases. Each tray has the same layout.
    const tray = (item) => {
      const name = Object.keys(c.drawers).find((d) => c.drawers[d] === item);
      const [, side, level] = name.split("-").map(Number);
      return {
        name,
        x: side ? -0.806 : 0.82,
        y: [0.225, 0.395, 0.555][level],
        tray: [0.17, 0.34, 0.5][level],
      };
    };
    async function rummage(item) {
      const t = tray(item);
      await walk(t.x, -2.371);
      // An open tray juts out over the fronts below it. Push it back first.
      const open = (await state()).drawers.find((d) => d.startsWith("desk-"));
      if (open) {
        const o = tray(c.drawers[open]);
        await walk(o.x, -2.371);
        await inspect(o.x, o.y, -1.72, { crouch: true });
        assert.deepEqual((await state()).drawers, []);
        await walk(t.x, -2.371);
      }
      await inspect(t.x, t.y, -1.32, { crouch: true });
      assert.deepEqual((await state()).drawers, [t.name]);
      // The pulled tray sticks out past the pedestal. Searching it reaches
      // whatever lies inside, even far under the desk top.
      await inspect(t.x, t.tray, -1.5);
    }
    const initial = profile.player;
    assert.deepEqual([initial.x, initial.z], [0, 1.13]);
    milestone("Case " + profile.seed);
    await shot("office");
    await button("Flashlight");
    await clock(35);
    assert.equal(
      await p.locator("#torch").getAttribute("aria-pressed"),
      "true",
    );
    await button("Flashlight");
    await button("Pause");
    const paused = (await state()).elapsed;
    await clock(4300);
    await close("Resume");
    assert.equal((await state()).elapsed, paused);
    // A very short input after the dialog closes can fit entirely
    // between animation frames. It must still move the player once.
    await forward(0.009);
    const stride = initial.z - (await state()).player.z;
    assert.ok(stride > 0.005 && stride < 0.014, "Lost or doubled short stride");
    await walk(0, 0.38);
    await inspect(0.016, 0.814, -1.084);
    await expectPanel("London Mercantile Line");
    // Nothing is written down unless the player keeps it.
    assert.deepEqual((await state()).notebook, []);
    await button("Add to notebook");
    assert.deepEqual((await state()).notebook, ["letter"]);
    await clock(4400);
    await close();
    assert.ok((await state()).elapsed >= 4, "Time reading clues counts");
    await inspect(0.016, 0.814, -1.084);
    await expectPanel("Inward cargo");
    await close("Close");
    // A hidden tally: the first search of its hiding place turns it up.
    const cupSecret = c.secrets.saucer;
    await inspect(0.865, 0.87, -1.17);
    if (cupSecret) assert.equal((await state()).found.includes("saucer"), true);
    else await expectPanel("Coffee cup");
    await close();
    // The kneespace and all six working drawers face the chair.
    await walk(1.51, 0.32);
    await walk(1.51, -2.371);
    await rummage("telegram");
    await expectPanel(c.city.office);
    await close();
    await rummage("winder");
    assert.ok((await state()).items.includes("winder"));
    milestone("Searched both sides of the desk");
    await walk(-1.483, -2.36);
    await walk(-1.483, 0.263);
    await walk(1.26, 0.846);
    await inspect(2.343, 2.26, 1.848);
    await expectPanel("The longcase clock");
    if (quick) {
      await answerSlip({ miss: true, photo: "slip-clock" });
    } else {
      if (lesson) {
        await answerSlip({ miss: true, photo: "slip-clock" });
        await tapDial(".clock-dial", Math.floor(c.solution / 60), 0.21);
        await tapDial(".clock-dial", (c.solution % 60) / 5, 0.38);
        assert.equal((await state()).clock, c.solution);
      } else if (c.solution !== profile.clock) {
        await button("Wind");
        assert.equal((await state()).clockOpen, false);
      }
      await tapDial(".clock-dial", Math.floor(c.solution / 60), 0.21);
      await tapDial(".clock-dial", (c.solution % 60) / 5, 0.38);
      assert.equal((await state()).clock, c.solution);
      await close("Wind");
    }
    assert.equal((await state()).clockOpen, true);
    await walk(1.484, 1.437);
    await inspect(2.483, 0.417, 1.915, { crouch: true });
    assert.ok((await state()).items.includes("office-key"));
    // The sideboard cupboard opens on its own hinges.
    await inspect(1.76, 0.5, 2.37);
    assert.equal((await state()).cupboardOpen, true);
    await inspect(2.2, 0.22, 2.64, { crouch: true, photo: "cupboard" });
    if (c.secrets.cupboard)
      assert.ok((await state()).found.includes("cupboard"));
    else {
      await expectPanel("Sideboard cupboard");
      assert.match(await p.locator("article").textContent(), /petty cash/);
    }
    await close();
    await walk(0, 1.697);
    await inspect(-0.37, 1.024, 3.041);
    if (lesson) {
      await expectPanel("The office door");
      // The question missed at the clock comes back at a later lock.
      await answerSlip();
    }
    assert.equal((await state()).officeOpen, true);
    milestone("Opened the office");
    const beforeReload = await state();
    await p.reload();
    await p.locator("#enter:enabled").waitFor();
    await enterOffice("Continue case");
    await clock(50);
    assert.deepEqual((await state()).player, beforeReload.player);
    assert.ok((await state()).officeOpen);
    await walk(1.638, 0.28);
    await walk(1.64, -1.651);
    await inspect(2.287, 1.536, -2.825, { photo: "ship" });
    if (c.source === "grille") {
      await expectPanel("A brass grille");
      await close();
      await walk(1.64, 0.261);
      await walk(-1.51, 0.257);
      await walk(-1.509, -1.89);
      await inspect(-2.496, 1.63, -2.756);
      await expectPanel("Deck log, SS Argosy");
      await close();
      await walk(-1.51, 0.27);
      await walk(0, 0.3);
      await inspect(0.016, 0.814, -1.084);
      await button("Lay brass grille");
      for (let i = 0; i < c.heading; i++) await button("Turn right ↷");
      const readout = await p
        .locator(".manifest .hole")
        .evaluateAll((nodes) =>
          Object.fromEntries(
            nodes.map((node) => [
              node.querySelector("small").textContent,
              node.lastChild.textContent,
            ]),
          ),
        );
      assert.equal(Number(readout.I + readout.II + readout.III), c.file);
      await close("Close");
      milestone("Decoded cargo sheet");
    } else {
      // The plate is gone. The typist's ribbon carries the number instead.
      await expectPanel("Ship model");
      await close();
      assert.ok(!(await state()).items.includes("grille"));
      await walk(1.64, 0.261);
      await walk(1.51, 0.32);
      await walk(1.51, -2.371);
      await rummage("spools");
      await expectPanel("A spent ribbon");
      // Five names, then their five numbers with the last name first.
      const tape = (await p.locator(".tape").textContent()).split(/\s+·\s+/);
      const names = tape.indexOf("FILE NUMBERS, LAST NAME FIRST") - 5;
      const nth = tape.slice(names, names + 5).indexOf("WARD A");
      assert.ok(nth >= 0);
      assert.equal(Number(tape[names + 10 - nth]), c.file);
      await close();
      await walk(-1.483, -2.36);
      await walk(-1.483, 0.263);
      milestone("Read the ribbon");
    }
    const first = Math.floor(c.file / 50) * 50;
    const z = (2 - ((first / 50) % 5)) * 0.431;
    const y = 1.303 - Math.floor(first / 250) * 0.231;
    await walk(-1.473, 0.241);
    await walk(-1.473, z);
    await inspect(-2.274, y, z);
    assert.ok((await state()).drawers.includes("file-" + first));
    await inspect(-2.116, y + 0.072, z, { photo: "files" });
    await expectPanel("Crew index");
    await hit(
      p.locator('[data-page="' + Math.floor((c.file - first) / 10) + '"]'),
    );
    await hit(p.locator('[data-card="' + (c.file % 10) + '"]'));
    await expectPanel("A. Ward");
    if (touch) {
      for (let i = 0; i < 6; i++) await button("Shade with pencil");
    } else {
      const r = await p.locator(".sheet canvas").boundingBox();
      await pointer("Start", r.x + 2, r.y + 8);
      for (let i = 0; i < 4; i++) {
        const ty = r.y + r.height * (0.1 + i * 0.265);
        await pointer("Move", r.x + (i % 2 ? r.width - 2 : 2), ty);
        await pointer("Move", r.x + (i % 2 ? 2 : r.width - 2), ty);
      }
      await pointer("End");
    }
    assert.ok((await state()).seen.includes("carbon"));
    await close();
    await walk(-1.477, 0.245);
    await walk(-0.547, 0.231);
    await inspect(-0.791, 0.95, -0.982);
    await expectPanel("Private exchange");
    await button("0");
    await button("Connect");
    assert.equal(await p.locator("article output").textContent(), "No reply.");
    for (const digit of String(c.extension)) await button(digit);
    await button("Connect");
    await expectPanel("The private line");
    await close();
    milestone("Reached Ada");
    // The staff particulars sit above the file drawers. Name the informant.
    await walk(-1.473, 0.241);
    await walk(-1.473, 0);
    await inspect(-2.33, 1.44, 0);
    await expectPanel("Staff particulars");
    await close();
    await button("Field journal");
    assert.ok(
      (await p.locator("article").textContent()).includes(
        "London Mercantile Line",
      ),
      "The kept letter is in the notebook",
    );
    // A hint points at the next step on the trail: the Sterling safe.
    await button("Hints");
    await button("Show a hint");
    await expectPanel("Hint 1 of 3");
    assert.match(await p.locator("article").textContent(), /Sterling/);
    assert.deepEqual((await state()).hintLog, ["safe"]);
    await button("Back to journal");
    // The next one on the same step waits a minute, then can be read.
    await button("Hints");
    const next = p.locator("article button").filter({ hasText: /hint/i }).first();
    assert.match(await next.textContent(), /^Next hint in/);
    assert.ok(await next.isDisabled());
    await advance(61000);
    await button("Show the next hint (2 of 3)");
    await expectPanel("Hint 2 of 3");
    assert.deepEqual((await state()).hintLog, ["safe", "safe"]);
    await button("Back to journal");
    await button("Name the informant");
    const { staff } = await import("./assets/js/archiveCase.js");
    const [who, job] = staff[c.suspects[c.culprit]];
    await button(who + " · " + job);
    await button("Name them");
    assert.equal((await state()).accused, c.culprit);
    await expectPanel(who + " answers");
    await button("Back to journal");
    await close("Close journal");
    await walk(0, 0.271);
    await walk(0, 6.892);
    await inspect(-1.377, 1.684, 6.91);
    await expectPanel("Lower estuary");
    for (let i = 0; i < 3; i++) {
      for (const id of c.route.slice(i, i + 2))
        await hit(p.locator('[data-buoy="' + id + '"]'));
      assert.equal(await p.locator("#ruler > path").count(), 1);
    }
    await close("Close");
    await walk(0, 0.48);
    await walk(0.917, 0.179);
    await inspect(2.157, 0.858, 0.05, { photo: "safe" });
    await expectPanel("Sterling");
    if (lesson && !quick) {
      // The right code alone is not enough while Ada's ward holds.
      for (const stop of c.bearings) {
        await tapDial(".dial", stop, 0.35);
        await button("Set");
      }
      assert.equal((await state()).safeOpen, false);
      assert.match(await p.locator("article").textContent(), /ward still holds/);
    }
    if (lesson) await answerSlip({ photo: "slip-safe" });
    // With the code still dialled, setting the ward draws the bolt.
    if (!lesson) for (const stop of [4, 1, 7]) {
      await tapDial(".dial", stop, 0.35);
      await button("Set");
    }
    if (!lesson) assert.equal((await state()).safeOpen, false);
    if (!lesson) for (const stop of c.bearings) {
      await tapDial(".dial", stop, 0.35);
      await button("Set");
    }
    await clock(57);
    assert.equal((await state()).safeOpen, true);
    await walk(1.124, 0.166);
    await inspect(2.466, 1.115, -0.105);
    await expectPanel("Crew register, 1914–22");
    await close();
    assert.ok(!(await state()).items.includes("register"));
    await inspect(2.354, 1.14, 0.313);
    assert.ok((await state()).items.includes("gate-key"));
    milestone("Opened the safe");
    await walk(0, 0.464);
    await walk(0, 6.91);
    await walk(-0.49, 6.91);
    await inspect(1.338, 1.699, 6.91);
    assert.ok(!(await state()).seen.includes("sight"));
    await inspect(1.338, 1.699, 6.91, { crouch: true, photo: "sight" });
    await expectPanel("Survey sketch");
    assert.equal(
      await p.locator(".survey-rings").textContent(),
      c.wheels.join(""),
    );
    await close();
    await walk(0, 6.91);
    await walk(0, 1.56);
    await walk(-0.889, 1.583);
    await inspect(-1.99, 0.423, 1.576, { crouch: true });
    await expectPanel("Dispatch case");
    if (lesson) await answerSlip({ strike: true });
    if (!quick) {
      await button("Release catches");
      assert.equal((await state()).trunkOpen, false);
      for (const [i, n] of c.wheels.entries()) {
        for (let k = 0; k < Math.min(n, 10 - n); k++)
          await button((n > 5 ? "Reverse" : "Advance") + " wheel " + (i + 1));
      }
      await close("Release catches");
    }
    assert.equal((await state()).trunkOpen, true);
    await inspect(-2.016, 0.27, 1.569, { crouch: true });
    await expectPanel("Crew register, 1936");
    await close();
    // With the register out, the baize lifts on a false bottom.
    await inspect(-2.12, 0.18, 1.55, { crouch: true });
    assert.equal((await state()).liningOpen, true);
    await inspect(-2.055, 0.05, 1.476, { photo: "false-bottom" });
    await expectPanel("Lloyd’s of London");
    await close();
    milestone("Recovered the register");
    await walk(0, 1.88);
    await walk(0, 9.04);
    await inspect(1.188, 1.555, 9.016);
    await expectPanel("Cable relay");
    await button("Test line");
    assert.equal(
      await p.getByRole("button", { name: "Transmit" }).isVisible(),
      false,
    );
    const solution = c.wiring;
    for (let [i, mask] of c.patch.entries()) {
      for (let j = 0; j < 4 && mask !== solution[i]; j++) {
        await hit(p.locator(".switches button").nth(i));
        mask = ((mask << 1) & 15) | (mask >> 3);
      }
    }
    await button("Test line");
    // The union copy only goes to the branch named in the register.
    await button(c.branch === "Poplar" ? "Wapping" : "Poplar");
    await button("Transmit");
    assert.ok(!(await state()).sent);
    assert.match(await p.locator("article output").textContent(), /No such members/);
    await button(c.branch);
    await close("Transmit");
    assert.ok((await state()).sent);
    await inspect(0.1, 1.07, 10.111);
    if (lesson) {
      await expectPanel("The quay door");
      await answerSlip();
    }
    assert.ok((await state()).gateOpen);
    await walk(0, 10.92);
    await look(Math.PI, -0.046);
    await shot("quay");
    milestone("Crossed the quay door");
    await walk(0, 12.23);
    await walk(-2.421, 12.22);
    await inspect(-3.87, 1.68, 12.44);
    // A hiding place gives up its secret first and its usual reading after.
    if (c.secrets.berths) {
      assert.ok((await state()).found.includes("berths"));
      await close();
      await inspect(-3.87, 1.68, 12.44);
    }
    await expectPanel("Tender signals");
    await close();
    await walk(0, 13.547);
    await inspect(0, 1.127, 14.607);
    if (lesson) {
      // Miss once more so a question is still owed at the launch.
      await expectPanel("The signal bell");
      await answerSlip({ miss: true });
    }
    assert.equal((await state()).called, quick);
    // In a Quick lesson the slip calls the boat. The lamps are not needed.
    if (!quick) for (let [i, x] of [2.456, 0.866, -0.866, -2.456].entries()) {
      await walk(x, 13.38);
      await inspect(x, 1.307, 14.746);
      for (let k = 1; k < c.signal[i]; k++) await use();
      assert.equal((await state()).signals[i], c.signal[i]);
    }
    if (!quick) {
      await walk(0, 13.577);
      await inspect(0, 1.127, 14.607);
    }
    assert.equal((await state()).called, true);
    await walk(-0.444, 14.236);
    await inspect(-0.172, 0.27, 16.452, { photo: "launch" });
    if (lesson) {
      await expectPanel("Before you board");
      await answerSlip({ photo: "last-slip" });
      await expectPanel("The " + c.boat);
    }
    await close("Board and leave");
    await expectPanel("On the record");
    assert.ok(
      (await p.locator("article").textContent()).includes(
        "explaining a sealed letter",
      ),
    );
    assert.ok((await state()).escaped);
    assert.equal((await state()).hints, 2);
    if (lesson) {
      const report = await p.locator(".lesson-report").textContent();
      assert.match(report, /Lesson report/);
      assert.match(report, /2 rushed or repeated guesses/);
      assert.match(report, /1 answer crossed out/);
      assert.equal(await p.locator(".lesson-report li").count(), 2);
    }
    assert.ok(distance > 50);
    await shot("end");
    if (lesson) {
      await p.locator(".lesson-report").scrollIntoViewIfNeeded();
      await shot("report");
    }
    await close("New case");
    const fresh = await state();
    assert.ok(
      !fresh.safeOpen &&
        !fresh.escaped &&
        !fresh.trunkOpen &&
        !fresh.officeOpen,
    );
    assert.deepEqual(fresh.items, []);
    assert.deepEqual(fresh.player, initial);
    assert.notEqual(fresh.seed, profile.seed);
    assert.deepEqual(errors, []);
    milestone("Escaped and restarted");
  } catch (e) {
    console.error(
      "Last state",
      await state().catch(() => null),
      await p
        .locator("article")
        .innerText({ timeout: 500 })
        .catch(() => ""),
    );
    if (errors.length) console.error(errors);
    if (saveShots)
      await p.screenshot({
        path: path.join(saveShots, platform + "-fail.png"),
      });
    throw e;
  } finally {
    await p.close();
  }
}

async function run() {
  const executablePath =
    process.env.CHROMIUM_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
  const browser = await chromium.launch({
    executablePath,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const mode = process.env.ARCHIVE_TEST;
    if (mode !== "touch")
      await play(
        browser,
        false,
        process.env.CASE_SEED == null ? 3 : Number(process.env.CASE_SEED),
      );
    if (mode !== "desktop")
      await play(
        browser,
        true,
        process.env.CASE_SEED == null ? 2 : Number(process.env.CASE_SEED),
      );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
