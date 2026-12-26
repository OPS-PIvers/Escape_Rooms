# Plan 003: The CSV import never guesses the right answer

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- builder.html tools/check.mjs`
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

When the "Correct Answer" column holds anything but 1 to 4, the import silently marks option 1 as correct and shows a green success message. A teacher who types "B" gets a quiz that grades students wrongly. Rows with a missing column vanish without a word, a stray comma shifts every option along, a line break inside a quoted cell splits a question in two, and cells copied straight from a spreadsheet (tab separated) import nothing. After this plan the import accepts 1 to 4, A to D or the answer's own words, and lists every row it couldn't add.

## Current state

- `builder.html`, `importCSV()`: splits on line breaks, parses by hand and defaults to option 1 (`c = 0; // Default to A if invalid`).
- `builder.html` uses ordinary (non-module) scripts with inline `onclick` handlers, so `importCSV` has to stay a global function. It also has to stay synchronous: the `verify_*_builder.cjs` scripts read the question count straight after the click.
- Questions are `{ t, q, o, c }`: topic, question, four options, and the right option counted from 0. Rooms drop questions with an empty option later (`cleanQuestion` in `assets/js/archiveQuiz.js`), which is why the import now refuses them up front.
- Test style: `node:test` with plain sentences as names, as in `verify_archive_quiz.mjs`.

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
| Import logic | `node verify_builder_csv.mjs` | `# pass 6`, `# fail 0` |
| Builder walk | `node verify_lesson_builder.cjs` | `Builder OK`, then `Offline file OK` |
| All quick checks | `node tools/check.mjs` | exit 0 |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `assets/js/builder/csv.js` (create)
- `verify_builder_csv.mjs` (create)
- `builder.html` (only `importCSV()` and one script tag)
- `tools/check.mjs` (one line)

**Out of scope** (don't touch, even though they look related):
- The other builder functions, including a separate known bug: deleting one question while editing another. It's listed in `plans/README.md`.
- `assets/js/second_copy/builder.js`, which adds the museum's own questions another way.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/csv-import-honest` from up-to-date `main`. Plan 001 must already be in it: `ls tools/check.mjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first.
- Commit messages name the area, then the change, like `git log` does. Example: `Mission builder: the CSV import reports rows it can't read and never guesses the answer`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Add the reader

Create `assets/js/builder/csv.js`:

```js
// Reads the questions a teacher pastes or uploads in the mission builder:
// CSV, or cells copied straight out of a spreadsheet (tab separated). A plain
// script, not a module, so it also loads when the builder is opened from a
// folder. Nothing here touches the page, so Node can test it.
globalThis.readQuestions = (() => {

// Rows of cells. Quoted cells may hold commas, quotes ("") and line breaks.
function rows(text) {
  text = String(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const comma = text.split("\n", 1)[0].includes("\t") ? "\t" : ",";
  const out = [];
  let cells = [], cell = "", quoted = false, start = 0;
  const endRow = (end) => {
    cells.push(cell.trim());
    if (cells.some(Boolean)) out.push({ cells, raw: text.slice(start, end) });
    cells = [];
    cell = "";
    start = end + 1;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (ch === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (ch === comma) {
      cells.push(cell.trim());
      cell = "";
    } else if (ch === "\n") endRow(i);
    else cell += ch;
  }
  endRow(text.length);
  return out;
}

// 1 to 4, A to D, or the right option typed out. Returns 0 to 3, or -1.
function rightOption(cell, options) {
  if (/^[1-4]$/.test(cell)) return Number(cell) - 1;
  if (!cell || /^\d+$/.test(cell)) return -1;
  const same = options.flatMap((o, i) => (o.toLowerCase() === cell.toLowerCase() ? [i] : []));
  const letter = "abcd".indexOf(cell.toLowerCase());
  // "C" is unclear when one of the options is itself the letter C.
  if (cell.length === 1 && letter >= 0) return same.every((i) => i === letter) ? letter : -1;
  return same.length === 1 ? same[0] : -1;
}

// { questions: [{t,q,o,c}], skipped: [{ row, why, raw }] }. Rows count from 1,
// heading included, blank rows left out.
function readQuestions(text) {
  const questions = [], skipped = [];
  rows(text).forEach(({ cells, raw }, i) => {
    if (i === 0 && /^topic/i.test(cells[0]) && /^question/i.test(cells[1] ?? "")) return;
    const [t, q, ...rest] = cells;
    const o = rest.slice(0, 4);
    const c = rightOption(rest[4] ?? "", o);
    const why =
      cells.length < 7 ? "needs 7 columns, has " + cells.length
      : cells.slice(7).some(Boolean) ? "has too many columns (put quotes around text with a comma in it)"
      : !q ? "has no question"
      : o.some((x) => !x) ? "has an empty option"
      : c < 0 ? "needs a correct answer of 1 to 4, A to D, or one option's exact words"
      : "";
    if (why) skipped.push({ row: i + 1, why, raw });
    else questions.push({ t, q, o, c });
  });
  return { questions, skipped };
}
return readQuestions;
})();
```

**Verify**: `node -e "require('./assets/js/builder/csv.js'); console.log(readQuestions('T,Q?,w,x,y,z,B').questions[0].c)"` → `1`

### Step 2: Test it

Create `verify_builder_csv.mjs`:

```js
// The builder's question import: node --test verify_builder_csv.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "./assets/js/builder/csv.js";
const { readQuestions } = globalThis;
const head = "Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)\n";

test("the template imports whole", () => {
  const { questions, skipped } = readQuestions(head + "Math,What is 2+2?,3,4,5,6,2\nHistory,First President?,Washington,Lincoln,Jefferson,Adams,1");
  assert.deepEqual(questions, [
    { t: "Math", q: "What is 2+2?", o: ["3", "4", "5", "6"], c: 1 },
    { t: "History", q: "First President?", o: ["Washington", "Lincoln", "Jefferson", "Adams"], c: 0 },
  ]);
  assert.deepEqual(skipped, []);
});
test("a letter or the option's own words mark the right answer", () => {
  const { questions } = readQuestions("T,Q?,w,x,y,z,B\nT,Q?,w,x,y,z,d\nT,Q?,Red,Blue,Green,Pink,green");
  assert.deepEqual(questions.map((q) => q.c), [1, 3, 2]);
});
test("a row it can't mark is reported, never guessed", () => {
  const { questions, skipped } = readQuestions(head + "T,Q?,w,x,y,z,7\nT,Q?,w,x,y,z,\nT,Q?,w,x,,z,1\nT,,w,x,y,z,1\nT,Q?,w,x\nT,Q?,same,same,y,z,same\nT,Q?,w,x,y,z,4");
  assert.equal(questions.length, 1);
  assert.deepEqual(skipped.map((s) => s.row), [2, 3, 4, 5, 6, 7]);
  assert.equal(skipped[0].raw, "T,Q?,w,x,y,z,7");
});
test("quoted cells keep commas, quotes and line breaks", () => {
  const { questions } = readQuestions('T,"Which, of\nthese ""two""?",w,"x, y",y,z,2\r\nT,Next?,w,x,y,z,1');
  assert.equal(questions.length, 2);
  assert.equal(questions[0].q, 'Which, of\nthese "two"?');
  assert.equal(questions[0].o[1], "x, y");
});
test("a byte order mark and cells copied from a spreadsheet are fine", () => {
  const { questions } = readQuestions("\uFEFF" + (head + "T,Q?,w,x,y,z,3").replaceAll(",", "\t"));
  assert.deepEqual(questions, [{ t: "T", q: "Q?", o: ["w", "x", "y", "z"], c: 2 }]);
});
test("a stray comma or an unclear letter is reported", () => {
  const { questions, skipped } = readQuestions("Math,If x=1, what is x+1?,4,3,1,2,4\nMusic,Which note?,C,D,E,F,C\nMusic,Which note?,A,B,C,D,C\nT,Q?,w,x,y,z,1,,");
  assert.deepEqual(questions.map((q) => q.c), [2, 0]);
  assert.match(skipped[0].why, /too many columns/);
  assert.deepEqual(skipped.map((s) => s.row), [1, 2]);
});
```

Add `"verify_builder_csv.mjs",` to the `checks` list in `tools/check.mjs`.

**Verify**: `node tools/check.mjs` → exit 0, with an `ok    verify_builder_csv.mjs` line.

### Step 3: Use it in the builder

`csv.js` is a plain script, not a module, on purpose: browsers block modules when a teacher opens `builder.html` from a folder.

```diff
--- a/builder.html
+++ b/builder.html
@@ -163,6 +166,7 @@
         <div id="packStatus" class="hidden" aria-live="polite"><progress max="1" value="0"></progress><br><span></span></div>
     </div>
 
+    <script src="assets/js/builder/csv.js"></script>
     <script>
         // --- BULK IMPORT FUNCTIONS ---
         function downloadTemplate() {
@@ -197,64 +201,22 @@
                 return;
             }
             
-            const lines = text.split(/\r?\n/);
-            let addedCount = 0;
-            
-            lines.forEach((line, index) => {
-                // Skip empty lines or header (heuristic: header usually has 'Topic' or 'Question')
-                if (!line.trim()) return;
-                if (index === 0 && line.toLowerCase().startsWith("topic")) return;
-
-                // Parse CSV line (respecting quotes)
-                const parts = [];
-                let current = '';
-                let inQuote = false;
-                for (let i = 0; i < line.length; i++) {
-                    const char = line[i];
-                    if (char === '"') {
-                        inQuote = !inQuote;
-                        current += char; // Keep the quote for accurate parsing/unescaping
-                    } else if (char === ',' && !inQuote) {
-                        parts.push(current.trim());
-                        current = '';
-                    } else {
-                        current += char;
-                    }
-                }
-                parts.push(current.trim());
-
-                // Cleanup quotes
-                const cleanParts = parts.map(p => {
-                    // Remove surrounding quotes if they exist
-                    if (p.startsWith('"') && p.endsWith('"')) {
-                        p = p.substring(1, p.length - 1);
-                    }
-                    // Unescape double quotes (Excel CSV style: "" -> ")
-                    return p.replace(/""/g, '"');
-                });
-
-                if (cleanParts.length >= 7) {
-                    const t = cleanParts[0];
-                    const q = cleanParts[1];
-                    const o = [cleanParts[2], cleanParts[3], cleanParts[4], cleanParts[5]];
-                    let c = parseInt(cleanParts[6]);
-                    
-                    // Handle 1-based index from user input
-                    if (!isNaN(c) && c >= 1 && c <= 4) {
-                        c = c - 1; 
-                    } else {
-                        c = 0; // Default to A if invalid
-                    }
-                    
-                    questions.push({ t, q, o, c });
-                    addedCount++;
-                }
-            });
-            
+            const { questions: added, skipped } = readQuestions(text);
+            questions.push(...added);
             renderList();
-            document.getElementById('importStatus').textContent = `Successfully imported ${addedCount} questions!`;
-            document.getElementById('importStatus').style.color = "green";
-            document.getElementById('csvInput').value = ""; // Clear input
+            const status = document.getElementById('importStatus');
+            const total = `Imported ${added.length} question${added.length === 1 ? '' : 's'}.`;
+            if (skipped.length) {
+                // Only the rows that need fixing stay in the box.
+                status.style.color = "#b71c1c";
+                status.textContent = `${total} ${skipped.length} not added: ` +
+                    skipped.map(s => `row ${s.row} ${s.why}`).join('; ') + '. Fix them in the box and import again.';
+                document.getElementById('csvInput').value = skipped.map(s => s.raw).join("\n");
+            } else {
+                status.style.color = "green";
+                status.textContent = total;
+                document.getElementById('csvInput').value = "";
+            }
         }
 
         // --- EXISTING LOGIC ---
```

**Verify**: `grep -c "Default to A" builder.html` → `0`

### Step 4: Try it in a browser

With the server running, save this outside the repo as `/tmp/csv.cjs` and run `node /tmp/csv.cjs`:

```js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const p = await browser.newPage();
  await p.goto("http://127.0.0.1:8081/builder.html?room=lesson.html");
  await p.fill("#csvInput", "Topic,Question,1,2,3,4,Correct\nBio,Good?,w,x,y,z,B\nBio,Bad?,w,x,y,z,9");
  await p.click("text=Import Questions");
  assert.equal(await p.textContent("#qCount"), "1");
  assert.match(await p.textContent("#importStatus"), /Imported 1 question\. 1 not added: row 3/);
  assert.equal(await p.inputValue("#csvInput"), "Bio,Bad?,w,x,y,z,9");
  assert.equal(await p.evaluate(() => questions[0].c), 1);
  await browser.close();
  console.log("import OK");
})().catch((e) => { console.error(e); process.exit(1); });
```

**Verify**: it prints `import OK`. Then `node verify_lesson_builder.cjs` exits 0.

## Test plan

- `verify_builder_csv.mjs`: the downloadable template, letters and typed-out answers, rows that can't be marked, stray commas, unclear letters, quoted cells with line breaks, and spreadsheet cells.
- `verify_lesson_builder.cjs` still covers the normal path in a browser.

## Done criteria

All must hold:

- [ ] `node tools/check.mjs` exits 0 and includes `verify_builder_csv.mjs`
- [ ] `/tmp/csv.cjs` prints `import OK`
- [ ] `node verify_lesson_builder.cjs` exits 0
- [ ] `grep -c "Default to A" builder.html` prints `0`
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- A `verify_*_builder.cjs` script depends on the words "Successfully imported". None did at `bf6d31c`.

## Maintenance notes

- A number always means the option's position, as the template says. With options 3, 4, 5, 6, an answer of "4" means the fourth option.
- A letter means the position too, unless one of the options is itself that letter in another place. Such a row is reported, because "C" could mean either.
- Typed-out answers must match one option exactly, ignoring capitals. A row with two identical options and a typed answer is refused.
- Left out on purpose: exporting questions back to CSV.
