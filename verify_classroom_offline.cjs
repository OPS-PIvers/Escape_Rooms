// Pack a free-play copy with the existing teacher export code. Optionally
// keep the HTML via CLASSROOM_HTML=/path/to/The-Last-Lesson.html.
// Serve just those bytes in a fresh context with no allowed dependencies.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const base = process.argv[2] || "http://127.0.0.1:8081/";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    // Old teacher URLs have to retain every byte of the payload and hash.
    // Stop at the redirect target so each check doesn't start another game.
    for (const target of ["classic_classroom.html", "lesson.html"]) {
      await page.route(new URL(target, base).href + "*", (r) =>
        r.fulfill({ status: 200, body: "ok", contentType: "text/html" }),
      );
    }
    for (const [mode, to] of [
      ["code_door", "classic_classroom.html"],
      ["classic", "classic_classroom.html"],
      ["access_cards", "classic_classroom.html"],
      ["hidden_key", "classic_classroom.html"],
      ["trail", "classic_classroom.html"],
      ["layered", "lesson.html"],
      ["quick", "lesson.html"],
      ["story", "lesson.html"],
    ]) {
      const data = Buffer.from(JSON.stringify({ config: { mode, title: "Señora E. · Grade 7" }, questions: [] })).toString("base64");
      const query = "?data=" + encodeURIComponent(data) + "&period=3#desk-1";
      await page.goto(base + "classroom.html" + query, { waitUntil: "commit" });
      await page.waitForURL(base + to + query, { timeout: 9000 });
    }
    console.log("Classic and 3D assignment URLs kept their payloads and fragments");
    await page.unrouteAll();
    await page.goto(base + "builder.html?room=classroom.html");
    assert.match(await page.locator("h1").innerText(), /The Last Lesson/);
    await page.goto(base + "builder.html?room=classic_classroom.html");
    assert.match(await page.locator("h1").innerText(), /Classic classroom/);
    await page.goto(base + "index.html");
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 150000 }),
      page.evaluate(async () => {
        const { packLesson } = await import("./assets/js/archivePack.js");
        const blob = await packLesson({ base: new URL(".", location.href).href, lesson: null });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "The-Last-Lesson.html";
        document.body.append(link);
        link.click();
      }),
    ]);
    const bytes = await fs.readFile(await download.path());
    // Too small means an asset is missing. Large files only warn: the size
    // is a target, not a gate.
    assert(bytes.length > 8e6, "Unexpected size " + bytes.length);
    if (bytes.length >= 15.5e6) console.warn("Warning: offline file is " + (bytes.length / 1e6).toFixed(1) + " MB, over the 15.5 MB target");
    assert(!bytes.includes("window.CUSTOM_GAME_DATA ="));
    if (process.env.CLASSROOM_HTML) await download.saveAs(process.env.CLASSROOM_HTML);
    await page.close();
    const offline = await browser.newPage({
      viewport: { width: 940, height: 660 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    const problems = [];
    offline.on("pageerror", (e) => problems.push(String(e)));
    offline.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text().slice(0, 450));
    });
    const url = base + "offline-classroom.html";
    await offline.route("**/*", (r) => {
      const path = r.request().url();
      if (path === url && r.request().isNavigationRequest())
        return r.fulfill({ body: bytes, contentType: "text/html; charset=utf-8" });
      if (/^(data|blob):/.test(path)) return r.continue();
      problems.push("External dependency: " + path.slice(0, 130));
      return r.abort();
    });
    await offline.goto(url);
    await offline.waitForFunction(() => window.lesson, null, { timeout: 135000 });
    const click = (name) => offline.getByRole("button", { name, exact: true }).click();
    await offline.click("#enter");
    await click("Begin");
    await offline.evaluate(() => lesson.interact("viewer"));
    await offline
      .locator(".mounts img")
      .first()
      .evaluate((img) => img.decode());
    await offline.click("#close");
    await offline.evaluate(() => {
      // The full path to this proof is covered in verify_classroom.cjs.
      Object.assign(lesson.state(), { proved: true, bagOpen: true });
      lesson.interact("satchel");
    });
    await click("Ask Miss Avery to sign");
    await click("Wait by the door");
    await click("Wait for first light");
    await offline.waitForFunction(() => lesson.state().over, null, { timeout: 15000 });
    assert.equal(await offline.evaluate(() => lesson.state().over), "carbon");
    await click("Step into the snow");
    await offline.locator("body.outside #yard-back").waitFor();
    await offline.click("#yard-back");
    await click("Return to the satchel");
    assert(!(await offline.evaluate(() => lesson.state().done)));
    assert.deepEqual(problems, []);
    console.log(
      "Offline story OK, " + bytes.length + " bytes. Viewer, early ending, yard and replay work with no other requests.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
