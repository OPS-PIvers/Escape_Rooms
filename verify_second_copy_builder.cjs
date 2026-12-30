// The teacher's path for The Second Copy: choose galleries in the builder,
// add the museum's questions and a CSV of their own, open the share link,
// read score codes, refresh the builder, download the offline file, then play that file
// from disk with the network blocked.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_second_copy_builder.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const root = process.argv[2] || "http://127.0.0.1:8081/";
const csv = ["Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)", "Review,Which flower is the state flower?,Lady’s slipper,Rose,Tulip,Daisy,1", '"Review","Which bird, by law, is the state bird?",Crow,Loon,Robin,Owl,2'].join("\n");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const context = await browser.newContext({ acceptDownloads: true });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  p.on("dialog", (d) => {
    errors.push("Unexpected alert: " + d.message());
    d.dismiss();
  });
  await p.goto(root + "builder.html?room=second_copy.html");
  assert.equal(await p.locator("h1").textContent(), "Mission Builder: The Second Copy");
  await p.locator("#galleryChoices").waitFor();
  assert.match(await p.locator("#modeHelp").textContent(), /two question cards.*the bus/);
  const ticked = () => p.evaluate(() => [...document.querySelectorAll("#galleryChoices input:checked")].map((i) => i.value));
  assert.deepEqual(await ticked(), ["g1", "g2", "g3"]);
  assert.equal(await p.locator("#minutesSelect").inputValue(), "45");
  assert.ok(await p.locator('#galleryChoices input[value="g3"]').isDisabled(), "Gallery III always stays open");
  await p.uncheck('#galleryChoices input[value="g1"]');
  await p.uncheck('#galleryChoices input[value="g2"]');
  await p.check('#galleryChoices input[value="g5"]');
  assert.match(await p.locator("#galleryNote").textContent(), /2 galleries are open/);
  await p.click("#museumQuestions");
  assert.equal(await p.locator("#qCount").textContent(), "16", "eight for each gallery");
  await p.click("#museumQuestions");
  assert.equal(await p.locator("#qCount").textContent(), "16", "and never twice");
  await p.fill("#csvInput", csv);
  await p.click("#importButton");
  assert.equal(await p.locator("#qCount").textContent(), "18");
  assert.match(await p.locator("#poolNote").textContent(), /Enough for all 2 locks/);
  await p.fill("#lessonTitle", "Railroads review");

  // The share link opens the lesson with its settings on the start screen.
  await p.click("#copyLink");
  const link = await p.locator("#outputLink").textContent();
  // Long lessons travel after a #, which has no length limit.
  assert.match(link.replace(root, ""), /^second_copy\.html[?#]data=/);
  const sent = JSON.parse(Buffer.from(decodeURIComponent(link.split(/[?#]data=/)[1]), "base64").toString("utf8"));
  assert.deepEqual(sent.config, { mode: "layered", minutes: 45, title: "Railroads review", galleries: ["g3", "g5"] });
  assert.equal(sent.questions.length, 18);

  // Score codes: one from this lesson, one from a game with no teacher.
  const codes = await p.evaluate(async (sent) => {
    const { scoreCode } = await import("./assets/js/kit/scoreCode.js");
    const { readLesson } = await import("./assets/js/archiveQuiz.js");
    const { BANK } = await import("./assets/js/second_copy/bank.js");
    const quiz = { flags: 0, results: { 0: { first: true, right: true }, 2: { first: false, right: true } } };
    const code = (lesson, ending) => scoreCode({ room: "second_copy.html", lesson, quiz, ending, hints: 1, seconds: 1300 });
    return [code(readLesson(sent), "The Second Copy"), code(readLesson({ questions: BANK }), "The Alarm")];
  }, sent);
  await p.fill("#codeList", "Seat 14, " + codes[0].toLowerCase() + "\n" + codes[1]);
  await p.click("#codeRead");
  const tables = await p.evaluate(() => [...document.querySelectorAll("#codeOut section")].map((s) => [s.querySelector("h3").textContent, [...s.querySelectorAll("table:last-of-type tbody tr:last-child td")].map((c) => c.textContent)]));
  assert.deepEqual(tables[0], ["The Second Copy", ["Seat 14", "1 of 2", "1", "0", "The Second Copy", "20", "1"]]);
  assert.deepEqual(tables[1], ["The Second Copy: The museum’s questions", ["No name", "1 of 2", "1", "0", "The Alarm", "20", "1"]]);

  // A refresh brings the mission back, galleries and all.
  await p.reload();
  await p.locator("#classResults").waitFor();
  assert.deepEqual(await ticked(), ["g3", "g5"]);
  assert.equal(await p.locator("#qCount").textContent(), "18");
  assert.equal(await p.locator("#lessonTitle").inputValue(), "Railroads review");
  assert.equal(await p.locator("#minutesSelect").inputValue(), "45");

  // The offline download.
  const [download] = await Promise.all([p.waitForEvent("download", { timeout: 180000 }), p.evaluate(() => document.getElementById("downloadButton").click())]);
  assert.equal(download.suggestedFilename(), "Railroads-review.html");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "museum-")), "museum.html");
  await download.saveAs(file);
  const size = fs.statSync(file).size;
  assert.ok(size > 15e6, "Unexpected size " + size);
  const html = fs.readFileSync(file, "utf8");
  assert.equal((html.match(/--cover:\s*url\("data:image\/webp/g) || []).length, 1, "one cover, no other room's title art");
  assert.ok(!/(src|href)="assets\//.test(html), "Relative asset left in the file");
  assert.match(await p.locator("#packStatus").textContent(), /works offline/);
  assert.deepEqual(errors, []);
  console.log("Builder OK (" + (size / 1048576).toFixed(1) + " MB)");

  // Play the file from disk with every network request refused.
  const off = await context.newPage();
  const offErrors = [];
  const refused = [];
  off.on("pageerror", (e) => offErrors.push(String(e)));
  off.on("console", (m) => m.type() === "error" && offErrors.push(m.text()));
  await off.route("**/*", (r) => {
    const url = r.request().url();
    if (/^(file|data|blob):/.test(url)) return r.continue();
    refused.push(url);
    return r.abort();
  });
  await off.goto("file://" + file);
  await off.locator("#enter:enabled").waitFor({ timeout: 180000 });
  assert.match(await off.locator(".lesson-note").textContent(), /Railroads review.*18 questions.*Gallery III and one other · 45 minutes/);
  await off.waitForFunction(() => window.secondCopy?.room, null, { timeout: 180000 });
  await off.click("#enter");
  await off.waitForTimeout(400);
  const ev = (f, a) => off.evaluate(f, a);
  assert.deepEqual(await ev(() => window.secondCopy.state().open), ["g3", "g5"]);
  // The fonts and maps a page shows have to be inside the file.
  assert.ok(await ev(() => document.fonts.ready.then(() => [...document.fonts].some((f) => /Ledger/i.test(f.family) && f.status === "loaded"))), "the ledger's hand is packed");
  await ev(() => window.secondCopy.interact("map-table", null));
  await off.waitForFunction(() => document.querySelector(".land-map img")?.naturalWidth > 300, null, { timeout: 5000 });
  for (const y of [1837, 1851, 1854, 1855, 1863]) for (const k of ["p" + y, "r" + y]) await off.click('article [data-key="' + k + '"]');
  await off.locator(".treaties-done").waitFor();
  await ev(() => [...document.querySelectorAll("article button")].find((b) => /Open the drawer/.test(b.textContent)).click());
  for (let i = 0; i < 2; i++) {
    await off.locator(".lesson-card .slip-a:not([hidden])").waitFor({ timeout: 8000 });
    const { figure, question } = await ev(() => {
      const lock = document.querySelector(".lesson-card").dataset.lock;
      const slip = window.secondCopy.state().quiz.cards[lock];
      const q = window.secondCopy.lesson.questions[slip.q];
      return { figure: slip.figures[slip.order.indexOf(q.c)], question: q };
    });
    assert.ok(/Statehood|Review/.test(question.t ?? question.topic), "a card from this gallery or the teacher's own: " + JSON.stringify(question));
    await off.click('.lesson-card .slate button[data-figure="' + figure + '"]');
    await off.waitForTimeout(1000);
  }
  assert.ok(await ev(() => window.secondCopy.state().mapOpen), "two cards open the drawer");
  assert.deepEqual(refused, [], "nothing asked for the network");
  assert.deepEqual(offErrors, [], "no errors offline");
  console.log("Offline file OK: the treaty table and its cards work with no network");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
