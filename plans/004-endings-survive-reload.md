# Plan 004: A finished game can be read again after a reload

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- assets/js/archive.js assets/js/lesson assets/js/media/main.js assets/js/second_copy/main.js media.html`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED: it changes how four rooms start
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

When a game ends, the room saves it as finished and then ignores finished saves. If the student reloads, or a Chromebook drops the tab to free memory, the ending and lesson report are gone, along with the museum's completion code. The menu just offers a new game. That can be the only evidence of 45 minutes' work. The saved game already holds nearly everything needed to show the page again. Afterlight does this already, with a "Read the ending" button, and this plan gives the other four rooms the same.

## Current state

| Room | File | Where the ending is shown | Finished flag |
|---|---|---|---|
| Night Shift | `assets/js/archive.js` | `finishWith()` for launch endings, `dawnBreaks()` when time runs out | `s.escaped` |
| The Last Lesson | `assets/js/lesson/main.js` | `finale(kind)`, or `dawn()` | `s.done`, kind in `s.over` |
| The Ghost Print Job | `assets/js/media/main.js` | `closing(kind, title, html)` | `s.done`, kind in `s.over` |
| The Second Copy | `assets/js/second_copy/main.js` | `ending(kind)` | `s.done`, kind in `s.over` |

- Every room has `const resume = saved && !saved.done` (or `!saved.escaped`) and `startGame()`, which calls `begin(...)`.
- `begin(state)` loads a state into the room. The timers and views already stand still for a finished state.
- The pattern to match is in `assets/js/afterlight/main.js`: `start.textContent=s.ended?"Read the ending":old?"Resume watch":"Enter the laboratory"`.
- Two rooms can't simply rebuild the page from the save, so they keep what was shown in a new field, `s.last`. Night Shift's `complete()` also adds to a running tally (`roll.exposed++`) and must not run twice. The Ghost Print Job's bell ending counts finished steps, and that count changes once the game is marked done.
- All four files already have a function called `reread` for the notebook. Don't reuse that name.

The code in this plan was tried on a throwaway copy of the repo at `bf6d31c`
and passed the checks listed here. In the diffs, line numbers are from that
commit. Find each place by its text, not its number.

## Commands you will need

This is a static site: plain ES modules, no package.json, no build, no install
step. Run everything from the repo root.

| Purpose | Command | Expected |
|---|---|---|
| Serve the site | `node server.js &` | prints `Server running at http://127.0.0.1:8081/` |
| Any browser script | put `NODE_PATH=$(npm root -g)` before it on the same line, for example `NODE_PATH=$(npm root -g) node verify_lesson_builder.cjs`. Commands below leave it out to stay short | no `Cannot find module 'playwright'` |
| Syntax | `for f in archive lesson/main media/main second_copy/main; do cp assets/js/$f.js /tmp/x.mjs && node --check /tmp/x.mjs && echo ok; done` | `ok` four times |
| New browser check | `node verify_saved_endings.cjs [room]` | one line for each room, exit 0 (about a minute for all four) |
| All quick checks | `node tools/check.mjs` (from plan 001, if it has landed) | exit 0 |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `assets/js/archive.js`
- `assets/js/lesson/main.js`
- `assets/js/lesson/view.js` (one line in `showYard()`)
- `assets/js/media/main.js`
- `media.html` (only the `?v=` on its script tag)
- `assets/js/second_copy/main.js`
- `verify_saved_endings.cjs` (create)
- `CLAUDE.md` (one line)

**Out of scope** (don't touch, even though they look related):
- `assets/js/afterlight/`: it already works.
- `lessonReport()` in any room: plan 006 changes it.
- The `VERSION` numbers in the `case.js` files. Raising one would throw away students' saved games. The new field is optional.
- The CSS files. The new button takes its style from `.start-actions button`.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/endings-survive-reload` from up-to-date `main`.
- Commit messages name the area, then the change, like `git log` does. Example: `Endings: a finished game can be read again after a reload`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Add the browser check first

Create `verify_saved_endings.cjs`:

```js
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
  await page.reload();
  await ready();
  assert.equal(await page.textContent("#enter"), "Read the ending");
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
```

Browser scripts launch `$CHROMIUM_PATH`, or Playwright's own Chromium when it is unset. 3D rooms draw slowly without a graphics card, so allow each script a few minutes.

**Verify**: `node verify_saved_endings.cjs second_copy` → fails, because the button reads `Start` instead of `Read the ending`. That is the bug.

### Step 2: The Second Copy

`ending()` splits in two, so that showing the page no longer depends on the game being unfinished.

```diff
--- a/assets/js/second_copy/main.js
+++ b/assets/js/second_copy/main.js
@@ -875,6 +880,10 @@
   s.done = true;
   s.over = kind;
   save();
+  showEnding(kind);
+}
+// Also how a finished game is read again after a reload.
+function showEnding(kind) {
   finish = true;
   $("#hud").hidden = true;
   if (kind !== "alarm") sound(kind === "closing" ? "horn" : "end");
@@ -949,10 +958,17 @@
   failed = false,
   returnFocus = null;
 const resume = saved && !saved.done;
-const startLabel = resume ? "Continue" : "Start";
+let atEnding = !!saved?.done && endings.some(([k]) => k === saved.over);
+const newLabel = "Start";
+const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
 function startGame() {
   if (!ready) return openBrief();
   closeBrief(false);
+  if (atEnding) {
+    atEnding = false;
+    begin(saved);
+    return showEnding(saved.over);
+  }
   begin(resume ? saved : newGame(undefined, visitNow()));
 }
 function openBrief() {
@@ -992,6 +1008,18 @@
 enter.disabled = false;
 enter.textContent = startLabel;
 enter.onclick = startGame;
+if (atEnding) {
+  const freshButton = document.createElement("button");
+  freshButton.id = "fresh";
+  freshButton.textContent = "New game";
+  freshButton.onclick = () => {
+    atEnding = false;
+    enter.textContent = go.textContent = newLabel;
+    freshButton.remove();
+    startGame();
+  };
+  enter.after(freshButton);
+}
 function menu() {
   const pace = $("#pace");
   const roll = $("#roll");
```

**Verify**: `node verify_saved_endings.cjs second_copy` → `second_copy: the ending survives a reload, and a new game starts`

### Step 3: The Ghost Print Job

```diff
--- a/assets/js/media/main.js
+++ b/assets/js/media/main.js
@@ -2158,6 +2164,7 @@
 function closing(kind, title, html) {
   s.done = true;
   s.over = kind;
+  s.last = [title, html];
   save();
   finish = true;
   hush();
@@ -2458,10 +2465,17 @@
   failed = false,
   returnFocus = null;
 const resume = saved && !saved.done;
-const startLabel = resume ? "Continue" : "Start 4th period";
+let atEnding = !!saved?.done && Array.isArray(saved.last) && endings.some(([k]) => k === saved.over);
+const newLabel = "Start 4th period";
+const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
 function startGame() {
   if (!ready) return openBrief();
   closeBrief(false);
+  if (atEnding) {
+    atEnding = false;
+    begin(saved);
+    return closing(saved.over, ...saved.last);
+  }
   begin(resume ? saved : newGame());
 }
 function openBrief() {
@@ -2511,6 +2525,18 @@
 enter.disabled = false;
 enter.textContent = startLabel;
 enter.onclick = startGame;
+if (atEnding) {
+  const freshButton = document.createElement("button");
+  freshButton.id = "fresh";
+  freshButton.textContent = "New case";
+  freshButton.onclick = () => {
+    atEnding = false;
+    enter.textContent = go.textContent = newLabel;
+    freshButton.remove();
+    startGame();
+  };
+  enter.after(freshButton);
+}
 function menu() {
   const picker = $("#pace");
   for (const m of paces) {
```

`media.html` names a version on its script, so that browsers fetch the new one. Raise it by one:

```diff
--- a/media.html
+++ b/media.html
@@ -311,6 +311,6 @@
         </ul>
       </div>
     </template>
-    <script type="module" src="assets/js/media/main.js?v=side-b-10"></script>
+    <script type="module" src="assets/js/media/main.js?v=side-b-11"></script>
   </body>
 </html>
```

**Verify**: `node verify_saved_endings.cjs media` → `media: the ending survives a reload, and a new game starts`

### Step 4: The Last Lesson

`dawn()` and `finale()` give the same page when run again, so nothing extra is saved.

```diff
--- a/assets/js/lesson/main.js
+++ b/assets/js/lesson/main.js
@@ -1977,10 +1977,17 @@
   failed = false,
   returnFocus = null;
 const resume = saved && !saved.done;
-const startLabel = resume ? "Continue" : lesson ? "Begin the lesson" : "Enter Room 4";
+let atEnding = !!saved?.done && endings.some(([k]) => k === saved.over);
+const newLabel = lesson ? "Begin the lesson" : "Enter Room 4";
+const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
 function startGame() {
   if (!ready) return openBrief();
   closeBrief(false);
+  if (atEnding) {
+    atEnding = false;
+    begin(saved);
+    return saved.over === "dawn" ? dawn() : finale(saved.over);
+  }
   begin(resume ? saved : newGame());
 }
 function openBrief() {
@@ -2022,6 +2029,18 @@
 enter.disabled = false;
 enter.textContent = startLabel;
 enter.onclick = startGame;
+if (atEnding) {
+  const freshButton = document.createElement("button");
+  freshButton.id = "fresh";
+  freshButton.textContent = "New night";
+  freshButton.onclick = () => {
+    atEnding = false;
+    enter.textContent = go.textContent = newLabel;
+    freshButton.remove();
+    startGame();
+  };
+  enter.after(freshButton);
+}
 function menu() {
   const progress = album();
   if (progress.outcomes.size) $("#roll").textContent = progress.outcomes.size + " of " + endings.length + " endings  ·  " + progress.drawings.size + " of " + pictures.length + " drawings saved";
```

The ending also has a "Step into the snow" button. The view switches itself off for a finished game, so after a reload the yard would open frozen. Switch it on:

```diff
--- a/assets/js/lesson/view.js
+++ b/assets/js/lesson/view.js
@@ -792,6 +792,7 @@
   function showYard(on) {
     outside = on;
     if (on) {
+      enabled = true; // off when a finished game was reopened
       beam.intensity = 0;
       inside?.enter();
     }
```

**Verify**: `node verify_saved_endings.cjs lesson` → `lesson: the ending survives a reload, and a new game starts`

### Step 5: Night Shift

```diff
--- a/assets/js/archive.js
+++ b/assets/js/archive.js
@@ -1463,6 +1469,8 @@
   );
 }
 function finishWith(ending, tallies) {
+  s.last = [ending, tallies];
+  save();
   show(
     ending[0],
     "<p>" +
@@ -1942,10 +1950,20 @@
   failed = false,
   returnFocus = null;
 const resume = saved && !saved.escaped;
-const startLabel = resume ? "Continue case" : "Enter office";
+let atEnding = !!saved?.escaped && (saved.over === "dawn" || Array.isArray(saved.last));
+const newLabel = "Enter office";
+const startLabel = resume ? "Continue case" : atEnding ? "Read the ending" : newLabel;
 function startGame() {
   if (!ready) return openBrief();
   closeBrief(false);
+  if (atEnding) {
+    atEnding = false;
+    begin(saved);
+    if (saved.over === "dawn") return dawnBreaks();
+    finish = true;
+    $("#hud").hidden = true;
+    return finishWith(...saved.last);
+  }
   begin(resume ? saved : fresh());
 }
 function openBrief() {
@@ -1993,6 +2011,18 @@
 enter.disabled = false;
 enter.textContent = startLabel;
 enter.onclick = startGame;
+if (atEnding) {
+  const freshButton = document.createElement("button");
+  freshButton.id = "fresh";
+  freshButton.textContent = "New case";
+  freshButton.onclick = () => {
+    atEnding = false;
+    enter.textContent = go.textContent = newLabel;
+    freshButton.remove();
+    startGame();
+  };
+  enter.after(freshButton);
+}
 function menu() {
   if (roll.crew.length || roll.endings.length)
     $("#roll").textContent =
```

**Verify**: `node verify_saved_endings.cjs archive` → `archive: the ending survives a reload, and a new game starts`

### Step 6: Check the other Night Shift endings

The new script only runs out the clock. Night Shift's launch endings take the `finishWith(...saved.last)` route, so play one:

`ARCHIVE_URL=http://127.0.0.1:8081/archive.html ARCHIVE_TEST=desktop node verify_archive.cjs`

In `verify_archive.cjs`, find the first `await shot("end");`. Before running, add these lines straight after it for this run only:

```js
    {
      const words = () => p.evaluate(() => document.querySelector("article").innerText);
      const before = await words();
      const roll = await p.evaluate(() => localStorage.getItem("night-shift-roll-v1"));
      const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", storageState: await p.context().storageState() });
      const again = await ctx.newPage();
      await again.goto(p.url());
      await again.waitForFunction(() => window.archive && !document.querySelector("#brief-go").disabled, null, { timeout: 120000 });
      assert.equal(await again.textContent("#enter"), "Read the ending");
      await again.click("#enter");
      await again.waitForFunction(() => document.querySelector("dialog.ending")?.open);
      assert.equal(await again.evaluate(() => document.querySelector("article").innerText), before);
      assert.equal(await again.evaluate(() => localStorage.getItem("night-shift-roll-v1")), roll);
      await ctx.close();
      console.log("launch ending read again");
    }
```

**Verify**: the output includes `launch ending read again` and the script exits 0. Then `git checkout verify_archive.cjs`.

### Step 7: Run the rooms' own walks and note the new check

In `CLAUDE.md`, under "Start here for new 3D work", find the bullet starting `- **Checks:**` and add to its end: `` `node verify_saved_endings.cjs` checks that a finished game can be read again after a reload in four rooms.``

**Verify**: each of these exits 0: `node verify_second_copy.cjs play`, `node verify_lesson.cjs`, `node verify_media.cjs`, `node verify_afterlight_logic.mjs`.

## Test plan

- `verify_saved_endings.cjs` covers, for each of the four rooms: one button on a first visit, the ending's exact words after a reload (report and completion code included), and a new game from the menu. In The Last Lesson it also walks in the yard after a reload.
- Step 6 covers Night Shift's launch endings and checks that its running tally doesn't count twice.

## Done criteria

All must hold:

- [ ] `node verify_saved_endings.cjs` exits 0 with four lines
- [ ] `node verify_second_copy.cjs play`, `node verify_lesson.cjs` and `node verify_media.cjs` exit 0
- [ ] `git diff --stat -- verify_archive.cjs` is empty
- [ ] `git diff bf6d31c -- assets/js/*/case.js assets/js/archiveCase.js` shows no `VERSION` change
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- A walk in step 7 fails on a clean checkout of the branch's starting commit too. Report it as already broken rather than fixing it here.
- The words before and after the reload differ in a way the diffs above don't explain.

## Maintenance notes

- After a reload the ending has a plain dark background instead of the blurred room, because the views don't draw a finished game. That is expected.
- On a shared Chromebook, the next student with the same link sees "Read the ending" and "New case" side by side. Reviewers should check that both read clearly on a phone.
- Endings saved before this change: Night Shift launch endings and The Ghost Print Job lack `s.last`, so they still open as a new game.
- A new room should follow the same pattern.
