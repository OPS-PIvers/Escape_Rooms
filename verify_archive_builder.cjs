// The teacher's path for Night Shift: paste a CSV into the builder, check the
// share link and download the offline file. Then play the download with
//   ARCHIVE_HTML=<file> ARCHIVE_LESSON=layered node verify_archive.cjs
// Serve the repository at ARCHIVE_ROOT (default http://127.0.0.1:3000/).
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { existsSync, statSync, readFileSync } = require("node:fs");
const path = require("node:path");

const root = process.env.ARCHIVE_ROOT || "http://127.0.0.1:3000/";
const out = process.env.ARCHIVE_OUT || path.resolve("Night-Shift-lesson.html");
const csv = [
  "Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)",
  "General,Capital of France?,Paris,Lyon,Nice,Lille,1",
  "General,2 + 2 × 3?,12,8,10,6,2",
  "General,Largest planet?,Mars,Venus,Jupiter,Earth,3",
  "General,H₂O is…,salt,air,sand,water,4",
  "General,Author of Hamlet?,Shakespeare,Dickens,Austen,Byron,1",
  "General,Square root of 81?,7,9,8,6,2",
  "General,Freezing point of water (°C)?,10,32,0,-10,3",
  "General,Opposite of ‘ancient’?,old,aged,past,modern,4",
  "General,Fastest land animal?,Cheetah,Lion,Horse,Hare,1",
  "General,Sides on a hexagon?,5,6,7,8,2",
  "General,Gas plants absorb?,Oxygen,Helium,Carbon dioxide,Neon,3",
  "General,Year has how many months?,10,11,13,12,4",
].join("\n");

async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({ acceptDownloads: true });
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => {
      errors.push("Unexpected alert: " + d.message());
      d.dismiss();
    });
    await p.goto(root + "builder.html?room=archive.html");
    assert.equal(await p.locator("h1").textContent(), "Mission Builder: Night Shift");
    assert.equal(await p.locator("#modeSelect").inputValue(), "layered");
    assert.equal(await p.locator("#minutesSelect").inputValue(), "60");
    assert.match(await p.locator("#poolNote").textContent(), /^0 of at least 4/);
    await p.selectOption("#modeSelect", "quick");
    assert.equal(await p.locator("#minutesSelect").inputValue(), "45");
    await p.selectOption("#modeSelect", "layered");
    assert.equal(await p.locator("#minutesSelect").inputValue(), "60");

    // Too few questions: the builder warns but still works.
    await p.fill("#csvInput", csv.split("\n").slice(0, 6).join("\n"));
    await p.click("#importButton");
    assert.match(await p.locator("#poolNote").textContent(), /^5 questions.*Add 7 more/);
    assert.ok(await p.locator("#poolNote.warn").isVisible());
    await p.evaluate(() => {
      questions.length = 0;
      renderList();
    });
    await p.fill("#csvInput", csv);
    await p.click("#importButton");
    assert.equal(await p.locator("#qCount").textContent(), "12");
    assert.match(await p.locator("#poolNote").textContent(), /^12 questions\. Enough/);
    // Question text is shown as text, never as markup.
    assert.match(await p.locator("#qList").textContent(), /H₂O is…/);
    await p.fill("#lessonTitle", "Test lesson");

    // A share link survives non-ASCII text.
    await p.click("#copyLink");
    const link = await p.locator("#outputLink").textContent();
    assert.ok(link.startsWith(root + "archive.html?data="));
    const game = await context.newPage();
    await game.goto(link);
    await game.locator("#enter:enabled").waitFor({ timeout: 60000 });
    const note = await game.locator(".lesson-note").textContent();
    assert.match(note, /Test lesson/);
    assert.match(note, /12 questions/);
    assert.match(note, /Layered/);
    assert.match(note, /60 minutes until dawn/);
    assert.ok(await game.locator(".pace").isHidden());
    await game.close();

    // The offline download.
    const [download] = await Promise.all([
      p.waitForEvent("download", { timeout: 120000 }),
      p.evaluate(() => document.getElementById("downloadButton").click()),
    ]);
    assert.equal(download.suggestedFilename(), "Test-lesson.html");
    await download.saveAs(out);
    const size = statSync(out).size;
    // Too small means an asset is missing. Large files only warn: the size
    // is a target, not a gate.
    assert.ok(size > 15e6, "Unexpected size " + size);
    if (size >= 30e6) console.warn("Warning: offline file is " + (size / 1e6).toFixed(1) + " MB, over the 30 MB target");
    const html = readFileSync(out, "utf8");
    assert.ok(!/(src|href)="assets\//.test(html), "Relative asset left in the file");
    assert.ok(html.includes('id="room-assets"'));
    assert.ok(html.includes('"night-shift/assets/js/archiveQuiz.js"'));
    assert.match(await p.locator("#packStatus").textContent(), /works offline/);

    // Story only needs no questions.
    await p.evaluate(() => {
      questions.length = 0;
      renderList();
    });
    await p.selectOption("#modeSelect", "story");
    assert.match(await p.locator("#poolNote").textContent(), /Story only/);
    assert.deepEqual(errors, []);
    console.log("Builder OK. Wrote " + out + " (" + (size / 1048576).toFixed(1) + " MB)");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
