# Plan 002: Teacher links work however many questions they hold

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- builder.html assets/js/archiveQuiz.js assets/js/second_copy/main.js tools/check.mjs`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/001-check-every-pull-request.md
- **Category**: bug
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

The builder puts a whole lesson in the link after `?data=`. GitHub Pages refuses any address past about 8,190 characters with a "414" error page. This was measured on the live site: 8,150 characters after `?data=` opened and 8,200 didn't. A lesson of about 30 ordinary questions crosses that line, so the class sees an error page, and the builder gives no warning. Browsers never send the part of an address after `#` to the server, so a long lesson can travel there with no such limit.

## Current state

- `builder.html`, `generateLink()`: builds `baseUrl + "?data=" + encoded`.
- `assets/js/archiveQuiz.js`, `findLesson()`: reads the lesson for all five main rooms.
- `assets/js/second_copy/main.js`, `lessonData()`: The Second Copy reads the raw data a second time for its gallery choices. It needs the same change, or the galleries would be ignored on long links.
- `classroom.html` redirects old links and already keeps the part after `#`. It needs no change.
- `isArchive` in `builder.html` is true for the five main rooms, despite its name.
- Short links stay as `?data=`, so existing links and the five `verify_*_builder.cjs` scripts, which check for `?data=`, keep working.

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
| Link logic | `node verify_lesson_links.mjs` | `# pass 3`, `# fail 0` |
| Builder walk | `node verify_lesson_builder.cjs` | `Builder OK`, then `Offline file OK` |
| Museum builder walk | `node verify_second_copy_builder.cjs` | exit 0 |
| All quick checks | `node tools/check.mjs` | exit 0 |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `builder.html` (only `generateLink()` and the share-link markup)
- `assets/js/archiveQuiz.js`
- `assets/js/second_copy/main.js` (the import line and `lessonData()`)
- `verify_lesson_links.mjs` (create)
- `tools/check.mjs` (one line)

**Out of scope** (don't touch, even though they look related):
- `assets/js/gameLogic.js` and the classic rooms. They read only `?data=` and are leaving the menu (plan 007), so the builder keeps giving them `?data=` links.
- `classroom.html`.
- Shortening links through an outside service: lesson text must stay in the link itself.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/long-lesson-links` from up-to-date `main`. Plan 001 must already be in it: `ls tools/check.mjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first.
- Commit messages name the area, then the change, like `git log` does. Example: `Mission builder: lessons with many questions no longer make links that fail`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Read lessons from either place

```diff
--- a/assets/js/archiveQuiz.js
+++ b/assets/js/archiveQuiz.js
@@ -249,11 +250,23 @@
     struck: quiz.struck,
   };
 }
+// Short links carry the lesson as ?data=. Long ones carry it as #data=, which
+// the browser never sends to the server, so its length limit doesn't apply.
+export function linkedData(win = globalThis) {
+  const { search = "", hash = "" } = win.location ?? {};
+  return new URLSearchParams(search).get("data") || new URLSearchParams(hash.replace(/^#/, "")).get("data");
+}
+// Pasting another long link into the same tab changes only the hash, and a
+// browser doesn't reload for that.
+globalThis.addEventListener?.("hashchange", (e) => {
+  const data = (url) => linkedData({ location: new URL(url) });
+  if (data(e.oldURL) !== data(e.newURL)) globalThis.location.reload();
+});
 // The lesson can arrive in the page (a downloaded file) or in the link.
 export function findLesson(win = globalThis) {
   try {
     if (win.CUSTOM_GAME_DATA) return readLesson(win.CUSTOM_GAME_DATA);
-    const encoded = new URLSearchParams(win.location?.search || "").get("data");
+    const encoded = linkedData(win);
     if (!encoded) return null;
     const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
     return readLesson(JSON.parse(new TextDecoder().decode(bytes)));
```

The `hashchange` part matters. When someone pastes a second long link into the tab that holds the first, only the `#` part changes and the browser doesn't reload, so the old lesson would stay.

Then in The Second Copy:

```diff
--- a/assets/js/second_copy/main.js
+++ b/assets/js/second_copy/main.js
@@ -6,7 +6,7 @@
 import { readAloud, textOf } from "../kit/readAloud.js";
 import { createView } from "./view.js";
 import { makeCase, newGame, readGame, saveGame, clearGame, useGameKey, GALLERIES, LOCK_OF, VISITS, EVIDENCE } from "./case.js";
-import { findLesson, readLesson, lessonKey, newQuiz, card, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
+import { findLesson, linkedData, readLesson, lessonKey, newQuiz, card, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
 import { documents, looks, trail, itemNames, esc, endings, endingText, plateText, plateTitle, noteRight, theoryLabel, listening, HERE } from "./story.js";
 import { writeCode, setMark } from "./code.js";
 import { puzzles, lockNames } from "./puzzles.js";
@@ -34,7 +34,7 @@
 function lessonData(win) {
   try {
     if (win.CUSTOM_GAME_DATA) return win.CUSTOM_GAME_DATA;
-    const encoded = new URLSearchParams(win.location.search).get("data");
+    const encoded = linkedData(win);
     return encoded && JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0))));
   } catch {
     return null;
```

**Verify**: `node --test-reporter=tap verify_archive_quiz.mjs | grep "^# fail"` → `# fail 0`

### Step 2: Test the reader

Create `verify_lesson_links.mjs`:

```js
// Teacher links, short (?data=) and long (#data=): node --test verify_lesson_links.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { findLesson, linkedData } from "./assets/js/archiveQuiz.js";
const questions = Array.from({ length: 60 }, (_, i) => ({ t: "Unit", q: "Qué es ½ × " + i + "?", o: ["a", "b", "c", "d"], c: i % 4 }));
const data = encodeURIComponent(Buffer.from(JSON.stringify({ config: { mode: "quick", minutes: 45 }, questions })).toString("base64"));
const at = (tail) => ({ location: new URL("https://example.test/lesson.html" + tail) });

test("both kinds of link hold the whole lesson", () => {
  for (const mark of ["?", "#"]) {
    const lesson = findLesson(at(mark + "data=" + data));
    assert.equal(lesson.questions.length, 60);
    assert.equal(lesson.questions[7].q, "Qué es ½ × 7?");
    assert.equal(lesson.mode, "quick");
  }
});
test("no link, an ordinary fragment or damaged data is no lesson", () => {
  for (const tail of ["", "#desk-1", "?period=3#desk-1"]) assert.equal(linkedData(at(tail)), null);
  const { error } = console;
  console.error = () => {};
  assert.equal(findLesson(at("#data=%%%")), null);
  console.error = error;
});
test("a query wins over a fragment, and a page's own lesson over both", () => {
  assert.equal(linkedData(at("?data=x#data=y")), "x");
  assert.equal(findLesson({ CUSTOM_GAME_DATA: { questions: questions.slice(0, 4) }, ...at("#data=" + data) }).questions.length, 4);
});
```

Add `"verify_lesson_links.mjs",` to the `checks` list in `tools/check.mjs`.

**Verify**: `node tools/check.mjs` → exit 0, with an `ok    verify_lesson_links.mjs` line.

### Step 3: Make long links in the builder

```diff
--- a/builder.html
+++ b/builder.html
@@ -147,6 +149,7 @@
             <div id="linkContainer" class="hidden">
                 <p>Copy this link and share it with your students:</p>
                 <div id="outputLink"></div>
+                <p id="longLink" class="note hidden">This lesson makes a long link. Copy all of it, and open it once from where you posted it before class. If it was cut short, use the download below instead.</p>
             </div>
             <hr style="margin: 20px 0; border: 0; border-top: 1px solid #eee;">
         </div>
@@ -530,7 +494,11 @@
             // Construct full URL manually to avoid replacing wrong parts
             const baseUrl = window.location.origin + dir + '/' + targetRoomFile;
             
-            const fullUrl = baseUrl + "?data=" + encoded;
+            // The host refuses an address over about 8,190 characters. What
+            // follows # stays in the browser, so a long lesson goes there.
+            const long = isArchive && (dir + '/' + targetRoomFile + "?data=" + encoded).length > 7000;
+            const fullUrl = baseUrl + (long ? "#data=" : "?data=") + encoded;
+            document.getElementById('longLink').classList.toggle('hidden', !long);
             
             document.getElementById('linkContainer').classList.remove('hidden');
             document.getElementById('outputLink').textContent = fullUrl;
```

**Verify**: `grep -c "longLink" builder.html` → `2`

### Step 4: Try it in a browser

With the server running, save this outside the repo as `/tmp/long-link.cjs` and run `node /tmp/long-link.cjs`:

```js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const p = await browser.newPage();
  await p.goto("http://127.0.0.1:8081/builder.html?room=lesson.html");
  const link = async (n, title) => {
    await p.evaluate(([n, title]) => {
      questions = Array.from({ length: n }, (_, i) => ({ t: "Unit", q: "Which part of the plant cell captures the light energy used in photosynthesis, number " + i + "?", o: ["The chloroplast", "The mitochondrion", "The cell wall", "The nucleus"], c: 0 }));
      document.getElementById("lessonTitle").value = title;
      renderList();
      generateLink();
    }, [n, title]);
    return p.textContent("#outputLink");
  };
  assert.match(await link(12, "Short"), /lesson\.html\?data=/);
  assert.ok(await p.isHidden("#longLink"));
  const a = await link(40, "Unit A"), b = await link(41, "Unit B");
  assert.match(a, /lesson\.html#data=/);
  assert.ok(await p.isVisible("#longLink"));
  const game = await browser.newPage();
  await game.goto(a);
  assert.match(await game.textContent(".lesson-note"), /Unit A.*40 questions/);
  await game.goto(b); // same page, only the part after # differs
  await game.waitForFunction(() => /Unit B.*41 questions/.test(document.querySelector(".lesson-note")?.textContent));
  await browser.close();
  console.log("long links OK");
})().catch((e) => { console.error(e); process.exit(1); });
```

**Verify**: it prints `long links OK`. Then `node verify_lesson_builder.cjs` and `node verify_second_copy_builder.cjs` both exit 0.

## Test plan

- `verify_lesson_links.mjs`: 60 questions with accents through both kinds of link; ordinary `#` fragments and damaged data ignored; which source wins.
- The browser script in step 4 stays out of the repo.

## Done criteria

All must hold:

- [ ] `node tools/check.mjs` exits 0 and includes `verify_lesson_links.mjs`
- [ ] `/tmp/long-link.cjs` prints `long links OK`
- [ ] `node verify_lesson_builder.cjs` and `node verify_second_copy_builder.cjs` exit 0
- [ ] `grep -n "location.search" assets/js/second_copy/main.js` finds nothing
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- Any room already uses `location.hash` for something else (`grep -rn "location.hash" assets/js --include=*.js --exclude-dir=vendor` finds a match). None did at `bf6d31c`.

## Maintenance notes

- Some mail or class tools might cut a very long link short. That couldn't be tested here, so the builder asks the teacher to open it once from where it was posted.
- If the site moves to another host, check that host's address limit against the 7,000 used in `generateLink()`.
- Offline downloads carry the lesson inside the file and aren't affected.
