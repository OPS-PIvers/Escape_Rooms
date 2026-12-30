// What a teacher's lesson does around a question, in the three rooms a page can
// drive: a wrong answer shows the teacher's explanation, then a different
// question; a two-answer card works; and Submit score opens the teacher's form
// with the code in it. Night Shift and Afterlight check the same explanation on
// their own walks (verify_archive.cjs, verify_afterlight.mjs).
// Run with a server on the repository root: node verify_lesson_cards.cjs [url]
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const root = process.argv[2] || "http://127.0.0.1:8081/";
const form = "https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.123=CODE";
const questions = Array.from({ length: 12 }, (_, i) => ({ t: "Cells", q: `Is statement ${i + 1} true?`, o: ["True", "False"], c: i % 2, w: `Rule ${i + 1} explains it.` }));
const rooms = [
  { page: "lesson.html", hook: "lesson", open: ["globe", {}, { eye: 1.6 }], done: (s) => s.globeOpen },
  { page: "media.html", hook: "media", open: ["keypad", {}, {}], done: (s) => s.studyOpen },
  { page: "second_copy.html", hook: "secondCopy", config: { galleries: ["g3", "g5"] }, open: ["map-table", null], done: (s) => s.mapOpen },
];

async function walk(browser, room) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, reducedMotion: "reduce" });
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const shot = async (name) => process.env.SHOTS && (await p.screenshot({ path: process.env.SHOTS + room.hook + "-" + name + ".png" }));
  const lesson = { config: { mode: "quick", minutes: 0, title: "Cells", form, ...room.config }, questions };
  await p.goto(root + room.page + "#data=" + encodeURIComponent(Buffer.from(JSON.stringify(lesson)).toString("base64")));
  await p.waitForFunction((hook) => window[hook]?.room && !document.querySelector("#enter").disabled, room.hook, { timeout: 120000 });
  await p.click("#enter");
  if (await p.isVisible("#brief-go")) await p.click("#brief-go");
  await p.waitForTimeout(400);
  if (await p.isVisible("#close")) await p.click("#close");
  const ev = (f, a) => p.evaluate(f, a);
  await ev(([hook, args]) => window[hook].interact(...args), [room.hook, room.open]);
  const answers = p.locator(".lesson-card .slip-a:not([hidden]) li");
  // The number beside the right answer, or beside the wrong one.
  const figure = async (right) => {
    await answers.first().waitFor({ timeout: 8000 });
    assert.equal(await answers.count(), 2);
    const asked = await p.textContent(".lesson-card .slip-q");
    const q = questions.find((x) => x.q === asked);
    assert.ok(q, asked);
    return answers.locator("b").nth((await answers.locator("span").allTextContents()).findIndex((t) => (t === q.o[q.c]) === right)).textContent();
  };
  const press = async (n) => p.click('.lesson-card .slate button[data-figure="' + n + '"]');

  const wrong = await figure(false);
  const missed = await p.textContent(".lesson-card .slip-q");
  assert.equal(await p.locator(".lesson-card .slip-hint").count(), 0, "with two answers, crossing one out would give it away");
  await shot("card");
  await press(wrong);
  const rule = questions.find((x) => x.q === missed).w;
  assert.equal(await p.textContent(".lesson-card .why-text"), rule);
  assert.equal(await p.locator(".lesson-card .slate").count(), 0);
  await shot("why");
  await p.click(".lesson-card .why-next");
  assert.notEqual(await p.textContent(".lesson-card .slip-q"), missed, "a different question comes up");
  for (let i = 0; i < 4 && !(await ev((hook) => { const s = window[hook].state(); return !!(s.globeOpen || s.studyOpen || s.mapOpen); }, room.hook)); i++) {
    // A rushed miss locks the numbers for ten seconds.
    await p.waitForFunction(() => { const b = document.querySelector(".lesson-card .slate button"); return b && !b.disabled; }, null, { timeout: 16000 });
    await press(await figure(true));
    await p.waitForTimeout(1100);
  }
  const s = await ev((hook) => window[hook].state(), room.hook);
  assert.ok(room.done(s), "right answers open it");

  // Pause, Score code, Submit score.
  await p.keyboard.press("Escape");
  await p.waitForTimeout(300);
  if (!(await p.getByRole("button", { name: "Score code" }).count())) await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Score code" }).click();
  const code = await p.textContent(".finish-code .code");
  const link = new URL(await p.getAttribute(".submit-score", "href"));
  assert.equal(link.host + link.pathname, "docs.google.com/forms/d/e/abc/viewform");
  assert.equal(link.searchParams.get("entry.123"), code);
  await shot("score");
  assert.deepEqual(errors, []);
  await context.close();
  console.log(room.page + " OK");
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await Promise.all(rooms.filter((r) => !process.env.ROOM || r.hook === process.env.ROOM).map((room) => walk(browser, room)));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
