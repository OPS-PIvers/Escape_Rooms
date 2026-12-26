# Plan 005: A solved museum puzzle always offers its drawer

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- assets/js/second_copy/puzzles.js verify_second_copy.cjs`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

In The Second Copy, three puzzles show their "Open the drawer" button only at the moment the last piece goes in. The button leads to the question cards. If the student steps back from a card, presses Esc or reloads, they return to a finished board with the original instructions and no way forward. They have to take out a right piece and put it back, and the hints only repeat what they've already done. The treaty map is in every game, so any class can hit this.

## Current state

`assets/js/second_copy/puzzles.js` holds all three:

| Puzzle | Function | Page with the button | Solved when |
|---|---|---|---|
| Treaty map (Gallery III) | `mapTable()` | `placed()` | `PLATES.every((r) => s.order[r] === r)` |
| Railroad map (Gallery V) | `railMap()` | `lampsLit()` | every `lampLit(i)` |
| Program log (Gallery VI) | `programLog()` | `onAir()` | `s.log` equals `PROGRAMS` |

- `shut("g3")` is misleadingly named: it is true once the drawer has been *opened*.
- In Quick mode the card alone opens the lock. That line stays above the new one.
- The cause board in Gallery IV already handles this, through `causesRight()`.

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
| Museum walk | `node verify_second_copy.cjs play` | `second copy OK`, exit 0 (about 90 seconds) |
| Museum logic | `node verify_second_copy_logic.mjs` | `second copy logic OK` |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `assets/js/second_copy/puzzles.js`
- `verify_second_copy.cjs`

**Out of scope** (don't touch, even though they look related):
- `assets/js/second_copy/main.js`: the question cards work as intended.
- Story and museum text. New lines need the owner's approval, and this fix needs none.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/museum-solved-drawers` from up-to-date `main`.
- Commit messages name the area, then the change, like `git log` does. Example: `The Second Copy: a solved puzzle still offers its drawer after you step away`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Add the checks first

In `verify_second_copy.cjs`, function `play`. `title()` reads the page even when the dialog is closed, which is why each check also asks that the dialog is open.

```diff
--- a/verify_second_copy.cjs
+++ b/verify_second_copy.cjs
@@ -196,6 +196,10 @@
   assert.ok(!(await state()).mapOpen);
   await tap("p1837", "r1837");
   assert.strictEqual(await title(), "Five treaties, twenty-six years", "hanging a plate on a taken year swaps the two");
+  // Leaving a solved puzzle before its question cards doesn't undo it.
+  await use("map-table");
+  assert.strictEqual(await title(), "Five treaties, twenty-six years", "the solved puzzle still offers its drawer");
+  assert.ok(!(await g.shut()));
   await press("Open the drawer");
   // One wrong answer on the last card: it changes, and the question missed
   // comes back at the storage door.
@@ -290,6 +294,10 @@
   assert.ok(!/Northern lines, lit/.test(await text()), "a letter in the wrong town leaves its lamp dark");
   await tap("tduluth", "thinckley", "l2", "tnewulm", "l5", "tstpaul");
   assert.strictEqual(await title(), "Three lamps");
+  // Leaving a solved puzzle before its question cards doesn't undo it.
+  await use("rail-map");
+  assert.strictEqual(await title(), "Three lamps", "the solved puzzle still offers its drawer");
+  assert.ok(!(await g.shut()));
   await press("Open the drawer");
   await g.take("g5");
 
@@ -310,6 +318,10 @@
   await tap("hcitizens", "g0");
   assert.deepStrictEqual((await state()).log, PROGRAMS);
   assert.strictEqual(await title(), "On the air");
+  // Leaving a solved puzzle before its question cards doesn't undo it.
+  await use("log-board");
+  assert.strictEqual(await title(), "On the air", "the solved puzzle still offers its drawer");
+  assert.ok(!(await g.shut()));
   await press("Try the desk drawer");
   await g.take("g6");
 
```

Browser scripts launch `$CHROMIUM_PATH`, or Playwright's own Chromium when it is unset. 3D rooms draw slowly without a graphics card, so allow each script a few minutes.

**Verify**: `node verify_second_copy.cjs play` → fails with `the solved puzzle still offers its drawer`. That is the bug.

### Step 2: Go straight to the solved page

```diff
--- a/assets/js/second_copy/puzzles.js
+++ b/assets/js/second_copy/puzzles.js
@@ -253,6 +253,7 @@
     const { s, c } = app;
     if (shut("g3")) return inside("g3");
     if (app.quick()) return unlock("g3");
+    if (PLATES.every((r) => s.order[r] === r)) return placed();
     learn("map");
     if (typeof picked === "number") plateInHand = picked;
     show("Lay the land back down", "<p>Five glass plates, each etched with the land in one treaty. Lay a plate on the map, then hang its name beside the year it was signed.</p>", "puzzle wide treaties", "Gallery III · the map table");
@@ -544,6 +545,7 @@
     const { s } = app;
     if (shut("g5") && !s.open.includes("g5")) return inside("g5");
     if (!shut("g5") && app.quick()) return unlock("g5");
+    if (!shut("g5") && LINES.every((_, i) => lampLit(i))) return lampsLit();
     learn("railMap");
     if (typeof n === "number") letterInHand = n;
     const done = shut("g5");
@@ -670,6 +672,7 @@
   function programLog() {
     const { s } = app;
     if (!shut("g6") && app.quick()) return unlock("g6");
+    if (!shut("g6") && s.log.every((id, i) => id === PROGRAMS[i])) return onAir();
     learn("log");
     const done = shut("g6");
     show(
```

**Verify**: `node verify_second_copy.cjs play` → `second copy OK`, and `node verify_second_copy_logic.mjs` → `second copy logic OK`

## Test plan

Three checks inside the existing museum walk, one for each puzzle: solve it, leave, come back, and the drawer button is there. They failed on the old code and pass on the new.

## Done criteria

All must hold:

- [ ] `node verify_second_copy.cjs play` exits 0
- [ ] `node verify_second_copy_logic.mjs` exits 0
- [ ] `grep -c "still offers its drawer" verify_second_copy.cjs` prints `3`
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- A solved puzzle's state turns out to change when its page is opened again.

## Maintenance notes

- A new museum puzzle with a "solved" page should test its saved state on entry, as these now do.
- The solved page has no "Step back" button. The dialog's own close button still works.
