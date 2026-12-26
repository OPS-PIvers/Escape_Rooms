# Plan 001: GitHub runs the quick checks on every pull request

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- verify_archive_quiz.mjs tools`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: tests
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

Merging to `main` publishes the site to students through GitHub Pages, and nothing runs first. Ten existing checks need only Node: no browser, server or install. Together they take about 20 seconds. One of them, `verify_archive_quiz.mjs`, already fails on `main` because the test is out of date, and nobody noticed. The later plans add their tests to the runner made here.

## Current state

- `verify_archive_quiz.mjs`, line 195: the test "the offline packer lists every room asset" expects every `assets/archive/*.webp` except `desk.webp` to be in Night Shift's offline file.
- `assets/js/archivePack.js`, line 50, leaves `thames.webp` out on purpose, because Night Shift now has window pictures of its own (`thames_wide.webp`, `thames_dawn_wide.webp`). The test was never told, so 11 of its 12 tests pass.
- There is no `.github/` folder.

The code in this plan was tried on a throwaway copy of the repo at `bf6d31c`
and passed the checks listed here. In the diffs, line numbers are from that
commit. Find each place by its text, not its number.

## Commands you will need

This is a static site: plain ES modules, no package.json, no build, no install
step. Run everything from the repo root.

| Purpose | Command | Expected |
|---|---|---|
| All quick checks | `node tools/check.mjs` (made in step 2) | ten `ok` lines, exit 0 |
| The failing test | `node verify_archive_quiz.mjs` | `# fail 1` before step 1, `# fail 0` after |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `verify_archive_quiz.mjs`
- `tools/check.mjs` (create)
- `.github/workflows/checks.yml` (create)
- `README.md`, `CLAUDE.md` (one line each)

**Out of scope** (don't touch, even though they look related):
- `assets/js/archivePack.js`: the pack list is right and the test is wrong. Adding `thames.webp` would make every download bigger for nothing.
- The browser scripts (`verify_*.cjs`, `verify_afterlight.mjs`): too slow and too machine-dependent for this gate.
- The old Python scripts (`verify_*.py`, `test_*.py`).
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/check-every-pull-request` from up-to-date `main`.
- Commit messages name the area, then the change, like `git log` does. Example: `Checks: run the browserless tests on every pull request`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Bring the stale test up to date

```diff
--- a/verify_archive_quiz.mjs
+++ b/verify_archive_quiz.mjs
@@ -200,7 +200,7 @@
     "assets/archive/office.bin",
     ...readdirSync("assets/archive/voice").map((f) => "assets/archive/voice/" + f),
     ...readdirSync("assets/archive")
-      .filter((f) => f.endsWith(".webp") && f !== "desk.webp")
+      .filter((f) => f.endsWith(".webp") && f !== "desk.webp" && f !== "thames.webp")
       .map((f) => "assets/archive/" + f),
     ...readdirSync("assets/archive/env")
       .filter((f) => f.endsWith(".webp"))
```

**Verify**: `node --test-reporter=tap verify_archive_quiz.mjs | grep "^# fail"` → `# fail 0`

### Step 2: Add the runner

Create `tools/check.mjs`:

```js
// The checks that need no browser, no server and no install, all at once:
//   node tools/check.mjs
// Exits 1 if any fails. GitHub runs this on every pull request.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const checks = [
  "verify_archive_logic.mjs",
  "verify_archive_mesh.mjs",
  "verify_archive_quiz.mjs",
  "verify_lesson_logic.mjs",
  "verify_afterlight_logic.mjs",
  "verify_afterlight_mesh.mjs",
  "verify_media_logic.mjs",
  "verify_media_draw.mjs",
  "verify_media_proof.mjs",
  "verify_second_copy_logic.mjs",
];

const run = (file) =>
  new Promise((done) => {
    const from = Date.now();
    let out = "";
    const child = spawn(process.execPath, [file], { cwd: root });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => done({ file, code, out, seconds: ((Date.now() - from) / 1000).toFixed(1) }));
  });

const results = await Promise.all(checks.map(run));
for (const r of results) console.log((r.code === 0 ? "ok    " : "FAIL  ") + r.file + "  " + r.seconds + " s");
const failed = results.filter((r) => r.code !== 0);
for (const r of failed) console.log("\n--- " + r.file + " ---\n" + r.out.slice(-4000));
process.exit(failed.length ? 1 : 0);
```

**Verify**: `node tools/check.mjs; echo "exit $?"` → ten lines starting `ok`, then `exit 0`.

### Step 3: Prove that the runner can fail

Temporarily change `f !== "thames.webp"` to `f !== "nothing.webp"` in `verify_archive_quiz.mjs`.

**Verify**: `node tools/check.mjs; echo "exit $?"` → `FAIL  verify_archive_quiz.mjs` and `exit 1`. Put the line back and run it again → `exit 0`.

### Step 4: Add the workflow

Create `.github/workflows/checks.yml`:

```yaml
name: Checks

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  quick:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - run: node tools/check.mjs
```

Version 6 of both actions was current in mid-2026. If the first run warns that a version is out of date, use the one it names.

**Verify**: `grep -c "node tools/check.mjs" .github/workflows/checks.yml` → `1`. The workflow itself only runs once the branch is pushed, so the operator confirms it on the pull request.

### Step 5: Tell people about it

In `README.md`, under the heading `### Verify the game`, add this as the first paragraph:

> `node tools/check.mjs` runs every check that needs no browser, in about 20 seconds. GitHub runs it on each pull request.

(Without the leading `>`.)

In `CLAUDE.md`, under "Start here for new 3D work", find the bullet starting `- **Checks:**` and put this straight after the bold label: `` `node tools/check.mjs` runs every check that needs no browser; run it before any commit.``

**Verify**: `grep -c "tools/check.mjs" README.md CLAUDE.md` → `README.md:1` and `CLAUDE.md:1`

## Test plan

No new test file. Step 3 proves that a broken check turns the runner red.

## Done criteria

All must hold:

- [ ] `node tools/check.mjs` exits 0 and prints ten `ok` lines
- [ ] `node verify_archive_quiz.mjs` exits 0
- [ ] `.github/workflows/checks.yml` exists
- [ ] `git diff bf6d31c -- assets/js/archivePack.js` is empty, unless another plan changed it
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- Any check other than `verify_archive_quiz.mjs` fails in step 2.
- A push is refused because the token may not change workflows. Report it: the owner has to push that file or grant the permission.

## Maintenance notes

- A new check that needs no browser belongs in the `checks` list in `tools/check.mjs`.
- The gate reports; it doesn't block. To make it block merges, the owner has to require the `quick` check under the repository's branch rules.
- Left out on purpose: a nightly run of the browser walkthroughs.
