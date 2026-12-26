# Plan 007: The menu offers only rooms students can finish

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything under "STOP conditions" happens, stop and report; don't improvise.
> When done, update this plan's row in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat bf6d31c..HEAD -- index.html builder.html server.js README.md CLASSROOM.md CLAUDE.md`
> Changes made by an earlier plan in this folder are expected (see
> `plans/README.md`). For any other change, compare the diffs below with the
> live code first. If the lines being replaced no longer match, STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/002-long-lesson-links.md and plans/003-csv-import-honest.md, because all three edit `builder.html`
- **Category**: bug
- **Planned at**: commit `bf6d31c`, 2026-12-26

## Why this matters

The menu still offers a classic office and a classic lab, described in the code as "rooms that still work". They don't. In a browser test, only the door could be clicked in the lab. In the office, about 1 game in 100 started with all four clues on objects that can be used, so nearly every class mission built for it is unwinnable. The owner, Paul, chose on 2026-12-26 to take both off the menu rather than repair them.

## Current state

- `index.html`: a "Show classic rooms" button opens a grid filled from a `CLASSIC` array. It has its own CSS, HTML and script blocks.
- `server.js`: opens the classic office at the bare address `/`.
- `builder.html`: opens for the classic office when the address has no `?room=`.
- Causes, for the record: `assets/js/roomEngine.js` and `assets/js/touchControls.js` test clicks with `intersectObjects(this.interactables, false)`, which never hits grouped objects, and `LOCATIONS` in `assets/js/constants.js` names objects that no longer exist.
- The classic pages stay in the repo. Old teacher links still reach them through `classroom.html`, and `verify_classroom_offline.cjs` checks those redirects and that the builder still titles itself "Classic classroom" for that room.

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
| Redirects and builder titles | `node verify_classroom_offline.cjs` | exit 0 |
| All quick checks | `node tools/check.mjs` | exit 0 |

## Scope

**In scope** (the only files you should change, plus this plan's row in `plans/README.md`):
- `index.html`
- `builder.html`
- `server.js` (one line)
- `README.md`, `CLASSROOM.md`, `CLAUDE.md` (the lines named in step 3)

**Out of scope** (don't touch, even though they look related):
- `office.html`, `classic_lab.html`, `classic_classroom.html`, `classroom.html` and their scripts. Don't delete or repair them: teachers may hold old links, and the owner chose hiding.
- The five rooms in the `ROOMS` array and how the carousel moves.
- Anything under `art/` and every `.bin`, image and audio file. No 3D set changes here, so the layout and render gates in `.claude/skills/verify-room/SKILL.md` don't apply.

## Git workflow

- Branch `claude/hide-classic-rooms` from up-to-date `main`. Plan 002 must already be in it: `ls verify_lesson_links.mjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first. Plan 003 must already be in it: `ls verify_builder_csv.mjs` finds the file. If it doesn't, STOP and ask for that plan to be merged first.
- Commit messages name the area, then the change, like `git log` does. Example: `Room menu: take the two classic rooms off the menu`
- Don't push or open a pull request unless the operator asked for it.

## Steps

### Step 1: Take the classic rooms off the menu

Remove four blocks and nothing else:

```diff
--- a/index.html
+++ b/index.html
@@ -160,13 +160,6 @@
         .grid .card { animation: rise 320ms var(--ease-out) both; animation-delay: calc(var(--i, 0) * 50ms); }
         @keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
 
-        /* ---------- Classic rooms ---------- */
-        .classic { max-width: 1200px; margin: 34px auto 0; border-top: 1px solid #30353b; padding-top: 22px; }
-        .classic h3 { margin: 18px 0 4px; font-size: 1.3rem; }
-        .classic .note { color: var(--muted); margin: 0 0 18px; font-size: 0.92rem; }
-        .classic .grid { grid-template-columns: repeat(auto-fit, minmax(290px, 380px)); justify-content: center; }
-        .classic .grid .card { background: #202428; }
-
         @media (max-width: 560px) {
             body { padding-left: 12px; padding-right: 12px; }
             .arrow { width: 42px; height: 42px; }
@@ -217,15 +210,6 @@
         </section>
     </div>
 
-    <section class="classic">
-        <div class="row"><button class="link-btn" id="classicToggle" type="button" aria-expanded="false" aria-controls="classicRooms">Show classic rooms</button></div>
-        <div id="classicRooms" hidden>
-            <h3>Classic rooms</h3>
-            <p class="note">The first versions: find four clues, get four digits, unlock the door.</p>
-            <div class="grid" id="classicGrid"></div>
-        </div>
-    </section>
-
     <script>
     (() => {
         const ROOMS = [
@@ -266,21 +250,6 @@
             },
         ];
 
-        // Version 1 rooms that still work. The classic classroom is left out:
-        // its scene was emptied in Nov 2025 and only the bare shell is left.
-        const CLASSIC = [
-            {
-                title: "The Executive Office", kicker: "Classic office",
-                blurb: "The original office escape: search the desk, shelves and hidden room for four digits.",
-                play: ["office.html", "Play classic office"], build: "builder.html?room=office.html", buildLabel: "Classic mission",
-            },
-            {
-                title: "The Science Lab", kicker: "Classic lab",
-                blurb: "The original science lab escape with its four-digit lock.",
-                play: ["classic_lab.html", "Play classic lab"], build: "builder.html?room=classic_lab.html", buildLabel: "Classic mission",
-            },
-        ];
-
         const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
 
         function cardHTML(r) {
@@ -513,18 +482,6 @@
         document.getElementById("seeAll").addEventListener("click", () => { hold.add("grid"); swap(carouselView, gridView, document.getElementById("backToCarousel")); });
         document.getElementById("backToCarousel").addEventListener("click", () => { swap(gridView, carouselView, document.getElementById("seeAll")); hold.delete("grid"); });
 
-        // ---------- Classic rooms ----------
-        const classicToggle = document.getElementById("classicToggle");
-        const classicRooms = document.getElementById("classicRooms");
-        fillGrid(document.getElementById("classicGrid"), CLASSIC);
-        classicToggle.addEventListener("click", () => {
-            const open = classicRooms.hidden;
-            classicRooms.hidden = !open;
-            classicToggle.setAttribute("aria-expanded", String(open));
-            classicToggle.textContent = open ? "Hide classic rooms" : "Show classic rooms";
-            if (open) classicRooms.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
-        });
-
         // Every card in the ring is the height of the tallest, and the stage fits them.
         function size() {
             cards.forEach((c) => { c.style.minHeight = ""; });
```

**Verify**: `grep -ci "classic" index.html` → `0`

### Step 2: Point the builder at a room that works

The builder opens for Night Shift by default, and says so plainly if someone still opens it for a classic room.

```diff
--- a/builder.html
+++ b/builder.html
@@ -34,6 +34,8 @@
     <h1>Mission Builder</h1>
     <p>Create your own questions for the Escape Room. You need at least 4 questions.</p>
 
+    <p id="classicNote" class="note warn hidden">This is one of the first rooms, and it has left the room menu because students can’t reliably finish it. <a href="index.html">Pick a newer room</a> for a new mission.</p>
+
     <!-- Game Settings -->
     <div class="card">
         <h2>Game Settings</h2>
@@ -266,9 +228,9 @@
             document.getElementById('downloadLabel').textContent = "Step 3: Save & Share"; // Rename "Option 2" to be the primary step
         }
 
-        // Determine which room we are building for (default: office.html)
+        // Determine which room we are building for (default: Night Shift)
         const urlParams = new URLSearchParams(window.location.search);
-        const room = urlParams.get('room') || 'office.html';
+        const room = urlParams.get('room') || 'archive.html';
         const targetRoomFile = room === 'classroom.html' ? 'lesson.html' : room;
         
         // Update Title to reflect the room (Capitalize filename without extension)
@@ -326,6 +288,8 @@
         document.querySelector('h1').textContent = `Mission Builder: ${roomName}`;
         document.title = `Builder - ${roomName}`;
 
+        document.getElementById('classicNote').classList.toggle('hidden', isArchive);
+
         let questions = [];
         let editingIndex = -1;
 
```

**Verify**: `grep -c "classicNote" builder.html` → `2`

The local server opens the menu too:

```diff
--- a/server.js
+++ b/server.js
@@ -7,7 +7,7 @@
     const cleanUrl = req.url.split('?')[0];
     let filePath = '.' + cleanUrl;
     if (filePath === './') {
-        filePath = './office.html';
+        filePath = './index.html';
     }
 
     const extname = String(path.extname(filePath)).toLowerCase();
```

Restart it. **Verify**: `curl -s http://127.0.0.1:8081/ | grep -c "See all rooms"` → `1`

### Step 3: Update the guides

- `README.md`: delete the sentence ``[Classic classroom](http://127.0.0.1:3000/classic_classroom.html) and existing four-digit assignments remain available.`` and the sentence ``[Classic Science Lab](http://127.0.0.1:3000/classic_lab.html) and its classic builder remain available.`` Change ``also links to the classic office and the builder`` to ``also links to the builder``.
- `CLASSROOM.md`: delete `` · [Classic classroom](classic_classroom.html)`` from the line of links near the top.
- `CLAUDE.md`: on the bullet that starts ``- **Office, classic classroom and science lab**``, add to the end: `` They are off the menu because students can't finish them; the pages stay only for old links.``

**Verify**: `grep -c "remain available" README.md` → `0`

### Step 4: Look at it

With the server running, save this outside the repo as `/tmp/menu.cjs` and run `node /tmp/menu.cjs`:

```js
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const [name, viewport] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]]) {
    const p = await browser.newPage({ viewport });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto("http://127.0.0.1:8081/index.html");
    assert.equal(await p.locator("#stage .card").count(), 5);
    assert.equal(await p.locator("text=/classic/i").count(), 0);
    await p.click("#seeAll");
    await p.waitForSelector("#gridView:not([hidden])");
    assert.equal(await p.locator("#grid .card").count(), 5);
    await p.click("#backToCarousel");
    await p.waitForSelector("#carouselView:not([hidden])");
    await p.waitForTimeout(600);
    await p.screenshot({ path: "/tmp/menu-" + name + ".png", fullPage: true });
    assert.deepEqual(errors, []);
    await p.close();
  }
  const b = await browser.newPage();
  await b.goto("http://127.0.0.1:8081/builder.html");
  assert.equal(await b.textContent("h1"), "Mission Builder: Night Shift");
  assert.ok(await b.isHidden("#classicNote"));
  await b.goto("http://127.0.0.1:8081/builder.html?room=office.html");
  assert.ok(await b.isVisible("#classicNote"));
  await browser.close();
  console.log("menu OK");
})().catch((e) => { console.error(e); process.exit(1); });
```

**Verify**: it prints `menu OK`. Open both screenshots: the carousel sits above one "See all rooms" button, with no stray line or gap under it. Then `node verify_classroom_offline.cjs` exits 0.

## Test plan

No permanent test: the page loses features and gains none. The script in step 4 checks the menu at two sizes and the builder's new default.

## Done criteria

All must hold:

- [ ] `grep -ci "classic" index.html` prints `0`
- [ ] `/tmp/menu.cjs` prints `menu OK`
- [ ] `node verify_classroom_offline.cjs` exits 0
- [ ] `curl -s http://127.0.0.1:8081/` returns the room menu
- [ ] `office.html`, `classic_lab.html` and `classic_classroom.html` still exist
- [ ] `git status --short` and `git diff --stat main` list no files outside the in-scope list (`plans/README.md` is fine)
- [ ] This plan's row in `plans/README.md` is updated

## STOP conditions

Stop and report back if:

- The lines a diff removes don't match the live code.
- A step's verification fails twice after a reasonable fix attempt.
- The fix seems to need a file outside the scope list.
- Something else in the repo links to the menu's classic section.

## Maintenance notes

- Links teachers already shared for the classic rooms still open a game that can't be finished.
- If the rooms are ever repaired, fix click picking first (recursive raycast, then walk up to the registered parent). After that, build the clue locations from what the room really registers.
