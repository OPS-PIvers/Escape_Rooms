// The mission builder keeps a teacher's work: questions come back after a
// refresh, an old mission opens again from the link students got, deleting a
// question while editing another keeps both safe, and a pasted list of score
// codes turns into results for the right mission.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_builder_missions.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { chromium } = require("playwright");

const root = process.argv[2] || "http://127.0.0.1:8081/";
const csv = (topic, n) => Array.from({ length: n }, (_, i) => `${topic},"What does ${topic} part ${i + 1} do, and why?",Makes energy,Stores water,Builds protein,Holds DNA,${(i % 4) + 1}`).join("\n");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const context = await browser.newContext({ acceptDownloads: true });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  p.on("dialog", (d) => d.accept());
  const ready = () => p.locator("#classResults").waitFor();
  const count = () => p.locator("#qCount").textContent();

  await p.goto(root + "builder.html?room=media.html");
  await ready();
  await p.fill("#lessonTitle", "Unit 3: Cells");
  await p.fill("#csvInput", csv("Bio", 12));
  await p.click("#importButton");
  assert.equal(await count(), "12");
  assert.match(p.url(), /&mission=/, "the address names the mission");
  const cells = p.url();

  // Editing one question while deleting the one above it.
  const questions = () => p.evaluate(() => questions.map((q) => q.q));
  const before = await questions();
  await p.evaluate(() => editQuestion(4));
  await p.evaluate(() => deleteQuestion(1));
  await p.fill("#qText", "Reworded?");
  await p.click("#addButton");
  const want = before.filter((_, i) => i !== 1);
  want[3] = "Reworded?";
  assert.deepEqual(await questions(), want, "the edit lands on its own question");
  // Deleting the very question being edited leaves a new one behind, not a wrong one.
  await p.evaluate(() => editQuestion(2));
  await p.evaluate(() => deleteQuestion(2));
  want.splice(2, 1);
  assert.deepEqual(await questions(), want);

  await p.reload();
  await ready();
  assert.deepEqual(await questions(), want, "a refresh brings the questions back");
  assert.equal(await p.inputValue("#lessonTitle"), "Unit 3: Cells");
  await p.click("#copyLink");
  const link = await p.locator("#outputLink").textContent();
  const sent = [...want];

  // Codes from this class, in the shapes a teacher is likely to paste.
  const codes = await p.evaluate(async () => {
    const { scoreCode } = await import("./assets/js/kit/scoreCode.js");
    const { readLesson } = await import("./assets/js/archiveQuiz.js");
    const lesson = readLesson({ questions });
    const make = (results, ending) => scoreCode({ room: "media.html", lesson, quiz: { results, flags: 0 }, ending, hints: 1, seconds: 1500 });
    return [make({ 0: { first: true, right: true }, 1: { first: false, right: false } }, null), make({ 0: { first: true, right: true }, 1: { first: false, right: true } }, "The Bell")];
  });
  const list = "Student,Code\nBergstrom, Theo\t" + codes[0] + "\n" + codes[1].toLowerCase().replaceAll("-", " ") + ", Lopez, Ana\nBergstrom, Theo " + codes[0] + "\nSmith, J 7KQ4-0000-1111";
  const showResults = async () => {
    await p.fill("#codeList", list);
    await p.click("#codeRead");
    return p.evaluate(() => ({
      bad: [...document.querySelectorAll("#codeOut .bad li")].map((l) => l.textContent),
      heads: [...document.querySelectorAll("#codeOut h3")].map((h) => h.textContent),
      tables: [...document.querySelectorAll("#codeOut table")].map((t) => [...t.querySelectorAll("tbody tr")].map((r) => [...r.cells].map((c) => c.textContent.trim()))),
    }));
  };
  const seen = await showResults();
  assert.deepEqual(seen.bad, ["Smith, J 7KQ4-0000-1111"]);
  assert.match(seen.tables[0][0].join("|"), /Bio part 3.*0 of 2\|1\|1$/, "the hardest question comes first");
  assert.match(seen.tables[0][1].join("|"), /Bio part 1.*2 of 2\|0\|0$/);
  assert.deepEqual(seen.tables[1].map((r) => r.slice(0, 5)), [["Bergstrom, Theo", "1 of 2", "0", "1", "Not finished"], ["Lopez, Ana", "1 of 2", "1", "0", "The Bell"]]);
  const [file] = await Promise.all([p.waitForEvent("download"), p.click("text=Download as CSV")]);
  const sheet = readFileSync(await file.path(), "utf8");
  assert.match(sheet, /\n"Bergstrom, Theo",1,2,0,1,No,/);

  // Rows out of a form's response sheet read the same way.
  assert.deepEqual(
    await p.evaluate(async (code) => (await import("./assets/js/builder/results.js")).readClass("Timestamp\tEmail Address\tScore code\n12/30/2026 10:14:05\tana@example.com\t" + code).map((r) => [r.name, r.finished]), codes[1]),
    [["ana@example.com", true]],
  );

  // A typo fixed after class changes the questions, but not the results. The
  // old link goes, so nobody shares it by mistake.
  await p.evaluate(() => editQuestion(0));
  await p.fill("#qText", "Fixed a typo?");
  await p.click("#addButton");
  assert.ok(!(await p.isVisible("#linkContainer")), "an edit takes the old link away");
  want[0] = "Fixed a typo?";
  await p.click("#codeRead");
  assert.match(await p.locator("#codeOut table").first().textContent(), /Bio part 1 do/, "results still show the question students saw");
  assert.equal(await p.locator("#codeOut .warn").count(), 0);

  // Two tabs on one mission: the later change wins in both, and nothing is lost.
  const twin = await context.newPage();
  twin.on("pageerror", (e) => errors.push(e.message));
  await twin.goto(cells);
  await twin.locator("#classResults").waitFor();
  await twin.fill("#csvInput", csv("More", 3));
  await twin.click("#importButton");
  await p.waitForFunction((n) => questions.length === n, want.length + 3);
  await p.fill("#lessonTitle", "Unit 3: Cells ");
  await twin.waitForTimeout(150);
  assert.equal(await twin.evaluate(() => missionStore.get(missionId).questions.length), want.length + 3);
  want.push(...(await twin.evaluate(() => questions.slice(-3).map((q) => q.q))));
  await twin.close();

  // A new mission leaves the first alone, and finds it again from its codes.
  await p.click("#missions a:text-is(\"New mission\")");
  await p.waitForURL((u) => !u.searchParams.has("mission"));
  await ready();
  assert.equal(await count(), "0");
  await p.fill("#csvInput", csv("Rocks", 5));
  await p.click("#importButton");
  assert.deepEqual((await showResults()).heads, ["The Ghost Print Job: Unit 3: Cells"]);
  await p.click("text=Open this mission");
  await p.waitForURL(cells);
  await ready();
  assert.equal(await p.inputValue("#codeList"), list, "the pasted codes come along");
  await p.locator("#codeOut table").first().waitFor();
  assert.equal(await count(), String(want.length));

  // On another computer, the students' link is enough, from any room's builder.
  const other = await browser.newContext();
  const q = await other.newPage();
  q.on("pageerror", (e) => errors.push(e.message));
  await q.goto(root + "builder.html?room=lesson.html");
  await q.locator("#classResults").waitFor();
  await q.fill("#missionLink", "https://example.com/hello");
  await q.press("#missionLink", "Enter");
  assert.notEqual((await q.locator("#linkStatus").textContent()).trim(), "", "a link that isn't a mission says so");
  await q.fill("#missionLink", link);
  await q.press("#missionLink", "Enter");
  await q.waitForURL(/room=media\.html&mission=/);
  await q.locator("#classResults").waitFor();
  assert.deepEqual(await q.evaluate(() => questions.map((x) => x.q)), sent);
  await q.fill("#missionLink", link);
  await Promise.all([q.waitForNavigation(), q.press("#missionLink", "Enter")]);
  await q.locator("#classResults").waitFor();
  assert.equal(await q.evaluate(() => missionStore.inRoom("media.html").length), 1, "the same link twice is one mission");
  assert.equal(await q.inputValue("#lessonTitle"), "Unit 3: Cells");

  // A pasted quiz: the answer it can't find is picked in the list, an
  // explanation comes along, and nothing is shared until every question is ready.
  await q.goto(root + "builder.html?room=lesson.html");
  await q.locator("#classResults").waitFor();
  const quiz = [1, 2, 3, 4].map((n) => `${n}. Question ${n}?\nA) One\nB) Two\n${n === 3 ? "" : "Answer: B\nExplanation: Because of " + n + "."}`).join("\n\n");
  await q.fill("#csvInput", quiz);
  await q.click("#importButton");
  assert.match(await q.textContent("#importStatus"), /4 questions added.*right answer for 1 question/);
  await q.click("#copyLink");
  assert.match(await q.textContent("#shareStatus"), /1 question.*needs fixing/);
  assert.ok(!(await q.isVisible("#linkContainer")));
  await q.click("#nextFix");
  await q.check('#question-2 input[type="radio"] >> nth=0');
  assert.ok(!(await q.isVisible("#nextFix")));
  // Deleting can be undone, and pasting the same quiz twice adds nothing.
  await q.click('[aria-label="Delete question 1"]');
  assert.equal(await q.textContent("#qCount"), "3");
  await q.click("#goneNote button");
  await q.fill("#csvInput", quiz);
  await q.click("#importButton");
  assert.match(await q.textContent("#importStatus"), /^4 questions found. 0 added. 4 questions were already/);
  // The teacher's own form goes in the link. Other sites don't.
  await q.click("#formSetup summary");
  for (const wrong of ["https://example.com/forms/d/e/x/viewform?entry.1=CODE", "https://docs.google.com/forms/d/e/abc/viewform", "https://docs.google.com.example.com/forms/d/e/abc/viewform?entry.1=CODE"]) {
    await q.fill("#formInput", wrong);
    assert.ok(await q.isVisible("#formNote.bad"), wrong);
  }
  await q.fill("#formInput", "https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.123=CODE");
  assert.ok(await q.isVisible("#formNote.good"));
  await q.click("#copyLink");
  const sentOut = await q.evaluate(() => missionStore.readLink(document.getElementById("outputLink").textContent));
  assert.match(sentOut.config.form, /entry\.123=CODE/);
  assert.deepEqual(sentOut.questions.map((x) => [x.o.length, x.c, x.w || ""]), [[2, 1, "Because of 1."], [2, 1, "Because of 2."], [2, 0, ""], [2, 1, "Because of 4."]]);

  // The same questions go to another room as a mission of their own.
  await q.selectOption("#copyRoomSelect", "science_lab.html");
  await q.click("#copyRoomButton");
  await q.waitForURL(/room=science_lab\.html&mission=/);
  await q.locator("#classResults").waitFor();
  assert.equal(await q.textContent("#qCount"), "4");
  assert.match(await q.inputValue("#formInput"), /entry\.123=CODE/);

  // Typing isn't lost: opening another question saves this one, a new question
  // comes back after an edit, and a link is never made from old words.
  const words = () => q.evaluate(() => questions.map((x) => x.q));
  await q.click("#tab-write");
  await q.fill("#qText", "Half written");
  await q.click('[data-edit="0"]');
  await q.fill("#qText", "New words?");
  await q.click('[data-edit="1"]');
  assert.equal((await words())[0], "New words?");
  await q.fill("#qText", "");
  await q.click('[data-edit="2"]');
  assert.ok(await q.isVisible("#formStatus.bad"), "an empty question can't be saved");
  assert.equal(await q.textContent("#formTitle"), "Edit question 2");
  await q.click("#copyLink");
  assert.match(await q.textContent("#shareStatus"), /Finish editing question 2 first/);
  await q.fill("#qText", "Second one?");
  await q.click("#copyLink");
  assert.ok(await q.isVisible("#linkContainer"));
  assert.deepEqual((await q.evaluate(() => missionStore.readLink(document.getElementById("outputLink").textContent))).questions.slice(0, 2).map((x) => x.q), ["New words?", "Second one?"]);
  assert.equal(await q.inputValue("#qText"), "Half written", "the new question waits in the form");
  assert.match(await q.textContent("#shareStatus"), /isn’t in your list yet/);
  await q.fill("#qText", "");

  // What a sheet couldn't add stays in the box under its own headings.
  await q.click("#tab-paste");
  await q.fill("#csvInput", "Question,Option 1,Option 2,Answer\nFine?,Yes,No,Yes\nBroken?,Yes,,Yes");
  await q.click("#importButton");
  assert.match(await q.textContent("#importStatus"), /2 questions found. 1 added.*Row 3/);
  await q.fill("#csvInput", (await q.inputValue("#csvInput")).replace("Yes,,", "Yes,No,"));
  await q.click("#importButton");
  assert.match(await q.textContent("#importStatus"), /^1 question added/);
  assert.equal(await q.textContent("#qCount"), "6");

  // Changing rooms says where the questions are, and brings them along.
  await q.selectOption("#roomSelect", "second_copy.html");
  await q.waitForURL(/room=second_copy\.html&from=/);
  await q.locator("#classResults").waitFor();
  assert.match(await q.textContent("#qList"), /6 questions for Afterlight are still saved there/);
  await q.click("text=Copy to this room");
  assert.equal(await q.textContent("#qCount"), "6");

  // Settings survive a day when the scripts that read them don't load.
  await q.uncheck('#galleryChoices input[value="g5"]');
  await q.click("#formSetup summary");
  await q.fill("#formInput", "https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.123=CODE");
  const kept = () => q.evaluate(() => missionStore.get(missionId).config);
  const config = await kept();
  assert.ok(config.form && config.galleries.length && !config.galleries.includes("g5"), JSON.stringify(config));
  const failing = await other.newPage();
  await failing.route(/second_copy\/builder\.js|archiveQuiz\.js/, (route) => route.abort());
  await failing.goto(q.url());
  await failing.waitForFunction(() => questions.length === 6);
  await failing.fill("#lessonTitle", "Renamed");
  await failing.waitForFunction(() => missionStore.get(missionId).title === "Renamed");
  assert.deepEqual(await kept(), { ...config, title: "Renamed" });
  await failing.close();

  // The page still builds a mission where storage is switched off.
  const shut = await browser.newContext();
  const r = await shut.newPage();
  r.on("pageerror", (e) => errors.push(e.message));
  await r.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("off"); } }));
  await r.goto(root + "builder.html?room=archive.html");
  await r.locator("#classResults").waitFor();
  await r.fill("#csvInput", csv("Bio", 6));
  await r.click("#importButton");
  assert.equal(await r.locator("#qCount").textContent(), "6");
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Builder missions and class results OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
