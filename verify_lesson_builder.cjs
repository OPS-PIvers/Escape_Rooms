// The teacher's path for The Last Lesson: paste a CSV into the builder, check
// the share link, download the offline file, then open that file from disk
// with the network blocked and answer a question card in it.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_lesson_builder.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const root = process.argv[2] || "http://127.0.0.1:8081/";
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

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const context = await browser.newContext({ acceptDownloads: true });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => {
    errors.push("Unexpected alert: " + d.message());
    d.dismiss();
  });
  await p.goto(root + "builder.html?room=lesson.html");
  assert.equal(await p.locator("h1").textContent(), "Mission Builder: The Last Lesson");
  assert.equal(await p.locator("#modeSelect").inputValue(), "layered");
  assert.match(await p.locator("#modeHelp").textContent(), /assignment cards at six locks/);
  await p.fill("#csvInput", csv);
  await p.click("#importButton");
  assert.equal(await p.locator("#qCount").textContent(), "12");
  await p.selectOption("#modeSelect", "quick");
  assert.equal(await p.locator("#minutesSelect").inputValue(), "45");
  await p.fill("#lessonTitle", "Science review");

  // The share link opens the lesson with its settings on the start screen.
  await p.click("#copyLink");
  const link = await p.locator("#outputLink").textContent();
  assert.ok(link.startsWith(root + "lesson.html?data="), link);
  const game = await context.newPage();
  await game.goto(link);
  await game.locator("#enter:enabled").waitFor({ timeout: 120000 });
  const note = await game.locator(".lesson-note").textContent();
  assert.match(note, /Science review/);
  assert.match(note, /12 questions/);
  assert.match(note, /Quick/);
  assert.match(note, /45 minutes until dawn/);
  assert.ok(await game.locator(".pace").isHidden(), "the lesson sets the length of the night");
  await game.close();

  // The offline download.
  const [download] = await Promise.all([p.waitForEvent("download", { timeout: 180000 }), p.evaluate(() => document.getElementById("downloadButton").click())]);
  assert.equal(download.suggestedFilename(), "Science-review.html");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "lesson-")), "lesson.html");
  await download.saveAs(file);
  const size = fs.statSync(file).size;
  // Too small means an asset is missing. Large files only warn: the size
  // is a target, not a gate.
  assert.ok(size > 8e6, "Unexpected size " + size);
  if (size >= 15.5e6) console.warn("Warning: offline file is " + (size / 1e6).toFixed(1) + " MB, over the 15.5 MB target");
  const html = fs.readFileSync(file, "utf8");
  assert.ok(!/(src|href)="assets\//.test(html), "Relative asset left in the file");
  assert.ok(html.includes('"last-lesson/assets/js/archiveQuiz.js"'));
  assert.match(await p.locator("#packStatus").textContent(), /works offline/);
  assert.deepEqual(errors, []);
  console.log("Builder OK (" + (size / 1048576).toFixed(1) + " MB)");

  // Play the file from disk with every network request refused.
  const offErrors = [];
  async function offlinePage() {
    const page = await context.newPage();
    page.on("pageerror", (e) => offErrors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && offErrors.push(m.text()));
    await page.route("**/*", (r) => (/^(file|data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
    return page;
  }
  let off = await offlinePage();
  try {
    await off.goto("file://" + file);
  } catch (error) {
    // Managed Chrome can disable file: navigation. Supply the exact
    // downloaded bytes as the only document and refuse every dependency.
    if (!String(error).includes("ERR_BLOCKED_BY_ADMINISTRATOR")) throw error;
    console.log("file: disabled in this browser, testing intercepted HTML with network blocked");
    await off.close();
    off = await offlinePage();
    const url = root + "offline-check.html";
    await off.route(url, route => route.fulfill({ path: file, contentType: "text/html; charset=utf-8" }));
    await off.goto(url);
  }
  await off.locator("#enter:enabled").waitFor({ timeout: 180000 });
  assert.match(await off.locator(".lesson-note").textContent(), /Science review/);
  await off.click("#enter");
  await off.waitForTimeout(500);
  await off.keyboard.press("Escape");
  // Quick: the globe's card alone opens it.
  await off.evaluate(() => window.lesson.interact("globe", {}, { eye: 1.6 }));
  await off.locator(".lesson-card .slip-a:not([hidden])").waitFor({ timeout: 8000 });
  // The CSV's answers run 1, 2, 3, 4 and round again.
  const right = await off.evaluate(() => {
    const slip = window.lesson.state().quiz.cards.globe;
    return slip.figures[slip.order.indexOf(slip.q % 4)];
  });
  await off.click('.lesson-card .slate button[data-figure="' + right + '"]');
  await off.waitForFunction(() => window.lesson.state().globeOpen, null, { timeout: 5000 });
  assert.match(await off.locator("#title").textContent(), /Click/);
  await off.evaluate(() => window.lesson.interact("viewer"));
  await off.waitForFunction(() => {
    const images = [...document.querySelectorAll(".mounts img")];
    return images.length === 4 && images.every(img => img.src.startsWith("data:") && img.naturalWidth > 0);
  });
  assert.deepEqual(offErrors, [], "no errors offline");
  console.log("Offline file OK: the card opened the globe with no network");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
