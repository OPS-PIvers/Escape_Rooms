# Plan 006: Every room's report says how many questions were tried

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- assets/js/archiveQuiz.js assets/js/archive.js assets/js/media/main.js assets/js/second_copy/main.js assets/js/afterlight/lesson.js verify_archive_quiz.mjs verify_saved_endings.cjs media.html`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/001-check-every-pull-request.md and plans/004-endings-survive-reload.md
- **Category**: bug
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

At the end of a teacher's lesson, four rooms show a report such as "3 of 3 questions right first time … No questions missed." The teacher assigned 12, and nothing says that nine were never tried. A student who tried none sees "0 of 0 … No questions missed." The Last Lesson was fixed earlier and reads "3 of 12 assigned questions tried · 2 of those 3 right first time". The other four should say the same.

## Current state

- `assets/js/archiveQuiz.js`, `report(quiz, lesson)`: returns `asked`, `firstTry`, `missed`, `flags` and `struck`, but not how many were assigned.
- Four renderers use the old wording: `lessonReport()` in `assets/js/archive.js`, `assets/js/media/main.js` and `assets/js/second_copy/main.js`, and `reportHTML()` in `assets/js/afterlight/lesson.js`.
- The wording to match is in `lessonReport()` in `assets/js/lesson/main.js`.
- The Last Lesson also lists each untried question, because it offers them at the end. The other rooms deal questions at random from a larger pool, so a long list there would look like a failure. They show the count only.
- The Second Copy asks its own questions when no teacher is involved. `teacher` in that file is null then, and the report leaves out "of N assigned".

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
| Question logic | `node verify_archive_quiz.mjs` | `# fail 0` |
| All quick checks | `node tools/check.mjs` | exit 0 |
| Museum walk | `node verify_second_copy.cjs play` | `second copy OK` |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `assets/js/archiveQuiz.js` (one line in `report()`)
- `assets/js/archive.js`, `assets/js/media/main.js`, `assets/js/second_copy/main.js` (only `lessonReport()`)
- `assets/js/afterlight/lesson.js` (only `reportHTML()`)
- `media.html` (only the `?v=` on its script tag)
- `verify_archive_quiz.mjs`, `verify_saved_endings.cjs`

**Out of scope** (don't touch, even though they look related):
- `assets/js/lesson/main.js`: already right.
- `assets/js/second_copy/code.js`: the completion code's format must not change, or codes students have written down stop reading.
- Merging the four renderers into one shared function. That belongs to a larger clean-up.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/honest-lesson-reports` from up-to-date `main`. Plan 001 must already be in it: `ls tools/check.mjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first. Plan 004 must already be in it: `ls verify_saved_endings.cjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first.
- Commit messages name the area, then the change, like `git log` does. Example: `Lesson reports: every room says how many assigned questions were tried`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Count what was assigned

```diff
--- a/assets/js/archiveQuiz.js
+++ b/assets/js/archiveQuiz.js
@@ -235,6 +235,7 @@
 export function report(quiz, lesson) {
   const asked = Object.keys(quiz.results).map(Number);
   return {
+    assigned: lesson.questions.length,
     asked: asked.length,
     firstTry: asked.filter((q) => quiz.results[q].first).length,
     missed: asked
```

In `verify_archive_quiz.mjs`, add this test at the end:

```js
test("the report counts the questions nobody reached", () => {
  const quiz = newQuiz(7, lesson);
  assert.deepEqual([report(quiz, lesson).asked, report(quiz, lesson).assigned], [0, 12]);
  const slip = card(quiz, "door");
  reveal(quiz, "door", 1000);
  answer(quiz, lesson, "door", slip.figures[slip.order.indexOf(lesson.questions[slip.q].c)], 9000);
  const r = report(quiz, lesson);
  assert.deepEqual([r.asked, r.assigned, r.firstTry, r.missed.length], [1, 12, 1, 0]);
});
```

**Verify**: `node --test-reporter=tap verify_archive_quiz.mjs | grep "^# fail"` → `# fail 0`

### Step 2: Night Shift

```diff
--- a/assets/js/archive.js
+++ b/assets/js/archive.js
@@ -380,11 +380,15 @@
   if (!lesson) return "";
   const r = report(s.quiz, lesson);
   return (
-    '<section class="lesson-report"><h3>Lesson report</h3><p>' +
-    r.firstTry +
+    '<section class="lesson-report"><h3>Lesson report</h3><p><b>' +
+    r.asked +
     " of " +
+    r.assigned +
+    " assigned questions tried</b> &nbsp;·&nbsp; " +
+    r.firstTry +
+    " of those " +
     r.asked +
-    " questions right first time &nbsp;·&nbsp; " +
+    " right first time &nbsp;·&nbsp; " +
     r.flags +
     (r.flags === 1 ? " rushed or repeated guess" : " rushed or repeated guesses") +
     " &nbsp;·&nbsp; " +
@@ -408,7 +412,9 @@
           )
           .join("") +
         "</ol>"
-      : "<p>No questions missed.</p>") +
+      : r.asked
+        ? "<p>No mistakes on the questions tried.</p>"
+        : "") +
     "</section>"
   );
 }
```

**Verify**: `grep -c "No questions missed" assets/js/archive.js` → `0`

### Step 3: The Ghost Print Job

```diff
--- a/assets/js/media/main.js
+++ b/assets/js/media/main.js
@@ -344,11 +344,15 @@
   if (!lesson) return "";
   const r = report(s.quiz, lesson);
   return (
-    '<section class="lesson-report"><h3>Lesson report</h3><p>' +
-    r.firstTry +
+    '<section class="lesson-report"><h3>Lesson report</h3><p><b>' +
+    r.asked +
     " of " +
+    r.assigned +
+    " assigned questions tried</b> &nbsp;·&nbsp; " +
+    r.firstTry +
+    " of those " +
     r.asked +
-    " questions right first time &nbsp;·&nbsp; " +
+    " right first time &nbsp;·&nbsp; " +
     r.flags +
     (r.flags === 1 ? " rushed or repeated guess" : " rushed or repeated guesses") +
     " &nbsp;·&nbsp; " +
@@ -372,7 +376,9 @@
           )
           .join("") +
         "</ol>"
-      : "<p>No questions missed.</p>") +
+      : r.asked
+        ? "<p>No mistakes on the questions tried.</p>"
+        : "") +
     "</section>"
   );
 }
```

**Verify**: `grep -c "No questions missed" assets/js/media/main.js` → `0`

Then raise the version on the script tag in `media.html` by one (`main.js?v=side-b-11` becomes `side-b-12`), so that browsers fetch the new script.

### Step 4: The Second Copy

```diff
--- a/assets/js/second_copy/main.js
+++ b/assets/js/second_copy/main.js
@@ -285,11 +285,14 @@
   if (storyOnly) return "";
   const r = report(s.quiz, lesson);
   return (
-    '<section class="lesson-report"><h3>Question report</h3><p>' +
+    '<section class="lesson-report"><h3>Question report</h3><p><b>' +
+    r.asked +
+    (teacher ? " of " + r.assigned + " assigned" : "") +
+    " questions tried</b> &nbsp;·&nbsp; " +
     r.firstTry +
-    " of " +
+    " of those " +
     r.asked +
-    " questions right first time &nbsp;·&nbsp; " +
+    " right first time &nbsp;·&nbsp; " +
     r.flags +
     (r.flags === 1 ? " rushed or repeated guess" : " rushed or repeated guesses") +
     " &nbsp;·&nbsp; " +
@@ -315,7 +318,9 @@
           )
           .join("") +
         "</ol>"
-      : "<p>No questions missed.</p>") +
+      : r.asked
+        ? "<p>No mistakes on the questions tried.</p>"
+        : "") +
     "</section>"
   );
 }
```

**Verify**: `grep -c "No questions missed" assets/js/second_copy/main.js` → `0`

### Step 5: Afterlight

```diff
--- a/assets/js/afterlight/lesson.js
+++ b/assets/js/afterlight/lesson.js
@@ -56,7 +56,7 @@
 }
 export function reportHTML(r){
   return `<section class="lesson-report"><div class="line micro">Lesson report</div>
-    <p>${r.firstTry} of ${r.asked} questions right first time · ${r.flags} ${r.flags===1?"rushed or repeated guess":"rushed or repeated guesses"} · ${r.struck} ${r.struck===1?"answer":"answers"} crossed out</p>
-    ${r.missed.length?`<ol>${r.missed.map(m=>`<li>${esc(m.question)}<span>Answer: ${esc(m.answer)} · ${m.tries} ${m.tries===1?"try":"tries"}${m.right?"":" · not yet answered"}</span></li>`).join("")}</ol>`:"<p>No questions missed.</p>"}
+    <p><b>${r.asked} of ${r.assigned} assigned questions tried</b> · ${r.firstTry} of those ${r.asked} right first time · ${r.flags} ${r.flags===1?"rushed or repeated guess":"rushed or repeated guesses"} · ${r.struck} ${r.struck===1?"answer":"answers"} crossed out</p>
+    ${r.missed.length?`<ol>${r.missed.map(m=>`<li>${esc(m.question)}<span>Answer: ${esc(m.answer)} · ${m.tries} ${m.tries===1?"try":"tries"}${m.right?"":" · not yet answered"}</span></li>`).join("")}</ol>`:r.asked?"<p>No mistakes on the questions tried.</p>":""}
   </section>`;
 }
```

**Verify**: `grep -c "No questions missed" assets/js/afterlight/lesson.js` → `0`

### Step 6: Run the walks that read a report

In `verify_saved_endings.cjs`, straight after `assert.match(before, /report/i);`, add:

```js
  assert.match(before, /0 of 12 assigned questions tried/);
  assert.doesNotMatch(before, /No mistakes|No questions missed/);
```

Browser scripts launch `$CHROMIUM_PATH`, or Playwright's own Chromium when it is unset. 3D rooms draw slowly without a graphics card, so allow each script a few minutes.

**Verify**: each exits 0: `node tools/check.mjs`, `node verify_second_copy.cjs play`, `node verify_saved_endings.cjs`, `ARCHIVE_URL=http://127.0.0.1:8081/archive.html ARCHIVE_TEST=desktop ARCHIVE_LESSON=layered node verify_archive.cjs`, `AFTERLIGHT_URL=http://127.0.0.1:8081/science_lab.html AFTERLIGHT_TEST=lesson node verify_afterlight.mjs`.

## Test plan

One new test in `verify_archive_quiz.mjs`: nothing tried, then one answered right, with the assigned count each time. `verify_saved_endings.cjs` checks the new wording for an untouched lesson in four rooms, and the longer walks check that reports with answers still work.

## Done criteria

All must hold:

- [ ] `node tools/check.mjs` exits 0
- [ ] `grep -rn "No questions missed" assets/js` finds nothing
- [ ] Every walk in step 6 exits 0
- [ ] `git diff bf6d31c -- assets/js/second_copy/code.js` is empty
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- A walk in step 6 fails on a clean checkout of the branch's starting commit too. Report it as already broken.

## Maintenance notes

- The assigned count leaves out questions the room rejected, such as one with an empty option. Plan 003 stops those at the import.
- The museum's completion code still holds "right of asked", not "of assigned". Changing that needs a new code format.
