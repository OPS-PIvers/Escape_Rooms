// Builds missions in the Room Maker the way a teacher would, and opens what
// they share: an empty room filled by clicking, a pasted quiz, an AI answer,
// a ready-made copy, the link, the mission file and the class results.
//
//   node server.js 8080 &
//   node verify_maker.cjs http://localhost:8080/ [shots folder]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const [base = "http://localhost:8080/", shots] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.stack || e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const shot = (name) => shots && page.screenshot({ path: `${shots}/maker_${name}.png`, timeout: 90000 });
  const button = (name, exact = true) => page.getByRole("button", { name, exact });
  const mission = () => page.evaluate(() => JSON.parse(JSON.stringify(maker.mission)));
  const ready = () => page.waitForFunction(() => window.maker.room, null, { timeout: 120000 });
  const stops = () => page.evaluate(() => maker.checked.stops.map((s) => s.say));
  const back = () => button("← All clues and locks").click();
  const frame = () => page.frameLocator("#stage iframe");

  // ---- An empty room, filled by hand
  await page.goto(new URL("maker.html", base).href);
  await page.getByRole("button", { name: /Old schoolroom/ }).click();
  await button("Start empty").click();
  await ready();
  await shot("empty");
  // A white dot in the room.
  await frame().locator(".dot[title='Papers on the desk']").evaluate((el) => el.click());
  await page.getByLabel("Title", { exact: true }).fill("First clue");
  await page.locator("#f-text").fill("The code is the number of days in a leap year.");
  await back();
  // A real click on the globe itself.
  await page.evaluate(() => {
    const spot = maker.room.room.stage().spots.find((s) => s.id === "globe");
    maker.room.lookAt(maker.room.aimAt(spot.stand, spot.look, maker.room.room.live().view.camera.position.y));
  });
  await page.waitForTimeout(700);
  const at = await page.locator("#stage iframe").boundingBox();
  const middle = async () => {
    // Pins sit over the middle of what they mark. Click just beside one.
    await frame().locator("#marks").evaluate((el) => (el.style.visibility = "hidden"));
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await frame().locator("#marks").evaluate((el) => (el.style.visibility = ""));
  };
  await middle();
  await page.waitForFunction(() => maker.mission.things.length === 2);
  assert.equal((await mission()).things[1].spot, "globe");
  await page.locator("#f-lock").selectOption("code");
  assert.match(await page.textContent("#fix"), /Add a code/);
  await page.locator("#f-answer").fill("36 6");
  await page.locator("#f-title").click();
  assert.equal(await page.textContent("#fix"), "");
  assert.equal((await mission()).things[1].lock.answer, "366");
  await page.getByLabel("First clue").check();
  await page.locator("#f-gives").fill("Brass key");
  await shot("form");
  await back();
  assert.deepEqual(await stops(), ["Add a title.", "Select the lock that finishes the mission."]);

  // A lockbox on the teacher's desk, opened by the key.
  await button("Lockbox").click();
  await page.evaluate(() => {
    const spot = maker.room.room.stage().spots.find((s) => s.id === "papers");
    maker.room.lookAt(maker.room.aimAt(spot.stand, spot.look, maker.room.room.live().view.camera.position.y));
  });
  await page.waitForTimeout(700);
  await middle();
  await page.waitForFunction(() => maker.mission.things.length === 3);
  const boxed = (await mission()).things[2];
  assert.equal(boxed.at.look, "box");
  assert.ok(Math.abs(boxed.at.n[1]) > 0.9, "the box stands on the desk");
  assert.equal(boxed.lock.kind, "code", "a lockbox starts locked");
  await page.locator("#f-lock").focus();
  await page.locator("#f-lock").selectOption("item");
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-lock", "a change keeps the keyboard where it was");
  await page.getByLabel(/Brass key/).check();
  await page.locator("#f-end").check();
  await page.locator("#f-text").fill("You did it.");
  await page.waitForTimeout(1200);
  await shot("box");
  await back();

  // Placing is called off by a white dot, and by Escape from the panel.
  await button("Note").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#banner").count(), 0);

  // Undo and redo, one step at a time.
  const full = JSON.stringify(await mission());
  await button("Undo").click();
  assert.equal((await mission()).things[2].text, "");
  await button("Undo").click();
  assert.ok(!(await mission()).things[2].end);
  await button("Redo").click();
  await button("Redo").click();
  assert.equal(JSON.stringify(await mission()), full);

  // A loop is caught and named. Then it is put right.
  await page.locator(".things button", { hasText: "First clue" }).click();
  await page.locator("#f-after").selectOption({ label: "After “Globe” is opened" });
  assert.match((await stops()).join(), /Students can’t open/);
  await page.locator("#f-after").selectOption("");
  await back();

  // The last lock waits for the rest, unless the teacher says not to. Then the
  // check says what can be skipped, and puts it right in one click.
  assert.ok((await mission()).things[2].all);
  await page.locator(".things button", { hasText: "Lockbox" }).click();
  await page.locator("#f-all").uncheck();
  await page.locator("#f-lock").selectOption("word");
  await page.locator("#f-answer").fill("open");
  await back();
  await page.locator("#f-title").fill("Skippable");
  await page.keyboard.press("Tab");
  await page.getByText("Students can finish without opening 2 of the clues and locks.").waitFor();
  await button("Make the last lock wait for everything").click();
  assert.equal(await page.getByText(/Students can finish without/).count(), 0);
  // Deleting a clue leaves a warning on the lock that used it.
  await page.locator(".things button", { hasText: "First clue" }).click();
  await button("Delete").click();
  await page.getByText("A clue for “Globe” was deleted.", { exact: false }).waitFor();
  assert.equal(await page.getByText("Students can finish this mission.").count(), 0);
  await button("Undo").click();
  await page.getByText("Students can finish this mission.").waitFor();
  // What was typed in another kind of lock comes back.
  await page.locator(".things button", { hasText: "Lockbox" }).click();
  await page.locator("#f-lock").selectOption("item");
  assert.ok(await page.getByLabel(/Brass key/).isChecked());
  await back();
  await page.locator("#f-title").fill("");
  await page.keyboard.press("Tab");

  // Share stops while the title is missing.
  await button("Share").click();
  await page.getByText("Not ready to share").waitFor();
  await shot("notready");
  await page.locator("#box").getByRole("button", { name: "Add a title." }).click();
  await page.locator("#f-title").fill("Leap <b>Year</b>");
  await page.keyboard.press("Tab");
  assert.deepEqual(await stops(), []);

  // Try it, open the first clue in the room, and come back.
  await button("Try it").click();
  await page.waitForFunction(() => document.querySelector("#stage iframe").contentWindow.play.mode === "play");
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector("#stage iframe").contentWindow.play.open("a1"));
  await frame().locator("dialog[open]").getByText("leap year").waitFor();
  await shot("trying");
  await button("Back to editing").click();
  assert.equal(await page.evaluate(() => document.querySelector("#stage iframe").contentWindow.play.mode), "edit");

  // The link opens the same mission, with the teacher's words as plain text.
  await button("Share").click();
  const link = await page.inputValue("#shareLink");
  await shot("share");
  const student = await context.newPage();
  student.on("pageerror", (e) => errors.push("student: " + e));
  await student.goto(link);
  assert.equal(await student.textContent("#start h1"), "Leap <b>Year</b>");
  await student.close();
  const [file] = await Promise.all([page.waitForEvent("download"), button("Download mission file").click()]);
  const other = await context.newPage();
  await other.goto(new URL("play.html", base).href);
  await other.setInputFiles("#file", await file.path());
  await other.waitForFunction(() => document.querySelector("#start h1").textContent.startsWith("Leap"));
  await other.close();
  await page.keyboard.press("Escape");

  // Two tabs with one mission: the newest words win in both, whichever closes.
  const twin = await context.newPage();
  await twin.goto(page.url());
  await twin.waitForFunction(() => window.maker?.mission);
  await twin.locator("#f-title").fill("Leap Year Two");
  await page.waitForFunction(() => maker.mission.title === "Leap Year Two");
  await page.locator("#f-title").fill("Leap Year Three");
  await page.waitForTimeout(600);
  await twin.close({ runBeforeUnload: true });
  await page.waitForTimeout(300);
  // The browser's Back button straight after typing loses nothing.
  await page.locator("#f-title").fill("Leap Year Four");
  await page.evaluate(() => history.pushState(null, "", location.pathname));
  await page.evaluate(() => dispatchEvent(new PopStateEvent("popstate")));
  await page.getByRole("button", { name: "Leap Year Four" }).click();
  await ready();

  // Saved without being asked, and still there after a reload.
  await page.waitForTimeout(500);
  await page.reload();
  await ready();
  assert.equal((await mission()).things.length, 3);

  // ---- A quiz
  await page.getByRole("link", { name: "Your missions" }).click();
  await shot("home");
  await page.getByRole("button", { name: /School media center/ }).click();
  await button("Paste a quiz").click();
  const quiz = Array.from({ length: 9 }, (_, i) => `${i + 1}. What is ${i} + 1?\nA) ${i}\nB) ${i + 1}\nC) ${i + 2}\nAnswer: B\nExplanation: Count on from ${i}.`).join("\n\n");
  await page.fill("#quizText", quiz.split("\n\n").slice(0, 2).join("\n\n"));
  await button("Make the mission").click();
  await page.getByText("Add at least 4.").waitFor();
  await page.fill("#quizText", quiz);
  await shot("quiz");
  await button("Make the mission").click();
  await page.waitForFunction(() => maker.mission?.things.length > 5);
  const made = await mission();
  assert.deepEqual(await stops(), []);
  const asked = made.things.flatMap((t) => [...(t.gate || []), ...(t.lock?.kind === "choice" ? t.lock.questions : [])]);
  assert.equal(asked.length, 9);
  assert.ok(made.things.some((t) => t.gate) && made.things.some((t) => t.at?.look === "ink") && made.things.some((t) => t.uv), "a quiz sends students around the room");
  assert.ok(asked.every((q) => /^What is (\d+) \+ 1/.exec(q.q)[1] * 1 + 1 === Number(q.o[q.c]) && q.w), "every right answer is still the right one");
  await ready();
  await shot("quiz_made");

  // ---- Machines, words in the room and questions first, by hand
  await page.getByRole("link", { name: "Your missions" }).click();
  await page.getByRole("button", { name: /School media center/ }).click();
  await button("Start empty").click();
  await page.waitForFunction(() => !maker.mission.things.length);
  await ready();
  await page.locator("#f-title").fill("By hand");
  const dot = (name) => frame().locator(`.dot[title='${name}']`).evaluate((el) => el.click());
  const last = async () => (await mission()).things.at(-1);
  await dot("Copier");
  await page.locator("#f-lock").selectOption("switches");
  for (const [i, text] of ["Ice floats", "The Sun is a planet", "Wood is a metal"].entries()) await page.getByLabel(`Statement ${i + 1}`, { exact: true }).fill(text);
  assert.deepEqual((await last()).lock.rows, [["Ice floats", true], ["The Sun is a planet", false], ["Wood is a metal", false]]);
  await page.locator("#f-gives").fill("Purple lamp");
  await button("Add a question").click();
  await page.getByLabel("Question 1", { exact: true }).locator("textarea").first().fill("Is ice water?");
  await shot("gate");
  const optionBoxes = page.getByLabel("Question 1", { exact: true }).locator('input[type="text"]');
  await optionBoxes.nth(0).fill("Yes");
  await optionBoxes.nth(1).fill("No");
  await page.getByLabel("Question 1", { exact: true }).locator('input[type="radio"]').first().check();
  assert.equal((await last()).gate[0].c, 0);
  // The questions follow the lock, whatever it turns into.
  await page.locator("#f-lock").selectOption("choice");
  assert.deepEqual([(await last()).lock.questions[0].q, (await last()).gate], ["Is ice water?", undefined]);
  await button("Put a lock behind these questions").click();
  assert.deepEqual([(await last()).lock.kind, (await last()).gate[0].q], ["code", "Is ice water?"]);
  await page.locator("#f-lock").selectOption("");
  assert.deepEqual([(await last()).lock ?? null, (await last()).gate], [null, undefined], "no lock, no hidden questions");
  await page.locator("#f-lock").selectOption("switches");
  assert.deepEqual([(await last()).lock.rows[0][0], (await last()).gate[0].q], ["Ice floats", "Is ice water?"]);
  await back();
  // Something students can read in the room, as a ready question.
  await dot("Lectern");
  await page.locator("#f-lock").selectOption("code");
  await button("Use something in the room").click();
  await page.locator("#box li", { hasText: "start at" }).getByRole("button", { name: "Use" }).click();
  assert.deepEqual([(await last()).lock.answer, (await last()).lock.seen], ["800", "range"]);
  await back();
  await dot("Shelf of printer paper");
  await page.locator("#f-lock").selectOption("scale");
  await page.locator("#f-goal").fill("20");
  await page.locator("#f-weights").fill("3, 5, 9");
  await page.keyboard.press("Tab");
  assert.match(await page.textContent("#fix"), /balance|weights/i, "weights that can't balance are caught");
  await page.locator("#f-weights").fill("3, 5, 9, 12");
  await page.keyboard.press("Tab");
  assert.equal(await page.textContent("#fix"), "");
  await page.locator("#f-lock").selectOption("gauge");
  await page.locator("#f-answer").fill("72");
  await page.keyboard.press("Tab");
  assert.equal(await page.textContent("#fix"), "");
  await page.locator("#f-lock").selectOption("tags");
  await button("Select objects in the room").click();
  // One that holds a clue already has a numbered pin, and the other a dot.
  await frame().locator(".pin[aria-label='Copier']").evaluate((el) => el.click());
  await dot("Wall clock");
  await page.keyboard.press("Escape");
  assert.deepEqual((await last()).lock.spots, ["copier", "clock"]);
  await button("Select objects in the room").click();
  await button("Undo").click();
  assert.equal(await page.locator("#banner").count(), 0, "undo puts the picking away");
  await button("Redo").click();
  assert.deepEqual((await last()).lock.spots, ["copier", "clock"]);
  await page.locator("#f-end").check();
  await back();
  const place = async (name, eye, to) => {
    await button(name).click();
    await page.evaluate(([eye, to]) => maker.room.lookAt(maker.room.aimAt([eye[0], eye[2]], to, eye[1])), [eye, to]);
    await page.waitForTimeout(700);
    const n = (await mission()).things.length;
    await middle();
    await page.waitForFunction((n) => maker.mission.things.length === n + 1, n);
  };
  await place("Hidden writing", [-4, 1.475, 2.2], [-5.655, 0.62, 1.55]);
  await page.locator("#f-text").fill("Two objects share a floor");
  await page.locator("#f-light").selectOption({ label: "Copier" });
  assert.ok((await mission()).things[0].uv, "the lamp is the UV light");
  await back();
  await place("Painted word", [3.33, 1.475, 1.61], [2.52, 0.75, -3.6]);
  await page.locator("#f-text").fill("COPY THAT");
  assert.equal((await last()).at.eye.length, 3);
  await page.waitForTimeout(500);
  await shot("sign");
  await back();
  assert.deepEqual(await stops(), []);
  await button("Answer key").click();
  assert.match(await page.locator("#box").innerText(), /Is ice water\?[\s\S]*COPY THAT|COPY THAT[\s\S]*Is ice water\?/);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Your missions" }).click();
  await page.locator(".mine tbody tr", { hasText: "After the Bell" }).getByRole("button", { name: "After the Bell" }).click();
  await ready();

  // ---- Class results from two codes
  await button("Share").click();
  await page.waitForSelector("#shareLink");
  const codes = await page.evaluate(async () => {
    const { questionsOf, clean } = await import("/assets/js/maker/mission.js".replace(/^\//, new URL("./", location.href).pathname));
    const { scoreCode } = await import(new URL("assets/js/kit/scoreCode.js", location.href).href);
    const questions = questionsOf(clean(maker.mission).mission);
    const code = (right) => scoreCode({ room: "play.html", lesson: { questions }, quiz: { results: questions.map((_, i) => ({ first: i < right, right: true })), flags: 0 }, ending: "Finished", hints: 1, seconds: 900 });
    return [code(3), code(8)];
  });
  await button("Class results").click();
  await page.fill("#codeList", `Lopez, Ana ${codes[0]}\nOkafor, Ben ${codes[1]}`);
  await button("Show results").click();
  assert.match(await page.locator("#codeOut").innerText(), /2 codes · 2 finished/);
  assert.match(await page.locator("#codeOut").innerText(), /What is 0 \+ 1\?/);
  await shot("results");
  await page.keyboard.press("Escape");

  // ---- An AI answer, with the mistakes these tools make
  await page.getByRole("link", { name: "Your missions" }).click();
  await page.getByRole("button", { name: /Coastal laboratory/ }).click();
  await button("Get the prompt").click();
  await button("Copy the prompt").click();
  await page.getByText("Add a topic first.").waitFor();
  await page.fill("#aiTopic", "States of matter");
  await button("Copy the prompt").click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(prompt.includes("States of matter") && prompt.includes("scope (Microscope)"));
  await page.fill("#aiAnswer", "I can't do that.");
  await button("Make the mission").click();
  await page.getByText("We can’t read this answer").waitFor();
  await page.fill("#aiAnswer", 'Here you go!\n```json\n{ "title": "Melt", "intro": "Go.", "things": [ { "id": "a1", "spot": "Microscope", "title": "Ice", "text": "Ice melts at 32 degrees F.", }, { "id": "a2", "spot": "locker", "title": "Locker", "lock": { "kind": "Code", "ask": "?", "answer": "32" }, "clue": "a1" }, { "id": "a3", "spot": "spaceship", "text": "x" } ] }\n```');
  await shot("ai");
  await button("Make the mission").click();
  await page.waitForFunction(() => maker.mission?.title === "Melt");
  assert.deepEqual((await mission()).things.map((t) => [t.spot, !!t.end]), [["scope", false], ["locker", true]]);
  await page.getByText(/Check every clue and answer/).waitFor();
  await page.getByText(/This room has no “spaceship”/).waitFor();
  await ready();

  // Deleting asks first.
  await page.getByRole("link", { name: "Your missions" }).click();
  assert.equal(await page.locator(".mine tbody tr").count(), 4);
  await page.locator(".mine tbody tr").first().getByRole("button", { name: "Delete" }).click();
  await page.locator("#box").getByRole("button", { name: "Delete mission" }).click();
  assert.equal(await page.locator(".mine tbody tr").count(), 3);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Room Maker: built by hand, from a quiz and from an AI answer. Shared, reopened and scored. OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
