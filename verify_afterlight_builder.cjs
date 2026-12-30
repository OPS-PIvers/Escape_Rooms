// The teacher's path for Afterlight: paste a CSV into the builder, check the
// share link, download the offline file, then open that file from disk with
// the network blocked and read the first document in the laboratory.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_afterlight_builder.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const root = process.argv[2] || "http://127.0.0.1:8081/";
const csv = [
  "Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)",
  "Light,Speed of light (km/s)?,300 000,3 000,30,3,1",
  "Light,A prism splits white light into a…,shadow,spectrum,hologram,mirage,2",
  "Light,Light bending as it enters glass is…,reflection,diffraction,refraction,absorption,3",
  "Light,Colour with the longest wavelength?,Violet,Blue,Green,Red,4",
  "Light,Angle of incidence equals angle of…,reflection,refraction,deviation,polarisation,1",
  "Light,A convex lens is also called…,diverging,converging,flat,opaque,2",
  "Light,Unit of frequency?,Watt,Volt,Hertz,Newton,3",
  "Light,Light from the Sun reaches Earth in about…,8 seconds,8 hours,8 days,8 minutes,4",
  "Light,Total internal reflection carries light in…,optical fibres,copper wire,radio,sound,1",
  "Light,Lighthouse lenses designed by…,Newton,Fresnel,Edison,Bell,2",
  "Light,Which is not electromagnetic?,X-rays,Radio,Sound,Gamma,3",
  "Light,Mixing red and green light gives…,blue,brown,cyan,yellow,4",
].join("\n");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ acceptDownloads: true });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => {
    errors.push("Unexpected alert: " + d.message());
    d.dismiss();
  });
  await p.goto(root + "builder.html?room=science_lab.html");
  assert.equal(await p.locator("h1").textContent(), "Mission Builder: Afterlight");
  assert.equal(await p.locator("#modeSelect").inputValue(), "layered");
  assert.match(await p.locator("#modeHelp").textContent(), /station check cards at six instruments/);
  assert.match(await p.locator('label[for="minutesSelect"]').textContent(), /reef/);
  await p.fill("#csvInput", csv);
  await p.click("#importButton");
  assert.equal(await p.locator("#qCount").textContent(), "12");
  await p.selectOption("#modeSelect", "quick");
  assert.equal(await p.locator("#minutesSelect").inputValue(), "45");
  await p.fill("#lessonTitle", "Optics review");

  // The share link opens the lesson with its settings on the start screen.
  await p.click("#copyLink");
  const link = await p.locator("#outputLink").textContent();
  assert.ok(link.startsWith(root + "science_lab.html?data="), link);
  const game = await context.newPage();
  await game.goto(link);
  await game.locator("#start:enabled").waitFor({ timeout: 120000 });
  const note = await game.locator(".lesson-note").textContent();
  assert.match(note, /Optics review/);
  assert.match(note, /12 questions/);
  assert.match(note, /Quick/);
  assert.match(note, /45 minutes before Moth reaches the reef/);
  await game.close();

  // The offline download.
  const [download] = await Promise.all([p.waitForEvent("download", { timeout: 180000 }), p.evaluate(() => document.getElementById("downloadButton").click())]);
  assert.equal(download.suggestedFilename(), "Optics-review.html");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "afterlight-")), "afterlight.html");
  await download.saveAs(file);
  const size = fs.statSync(file).size;
  // Too small means an asset is missing. Large files only warn: the size
  // is a target, not a gate.
  assert.ok(size > 8e6, "Unexpected size " + size);
  if (size >= 15e6) console.warn("Warning: offline file is " + (size / 1e6).toFixed(1) + " MB, over the 15 MB target");
  const html = fs.readFileSync(file, "utf8");
  assert.ok(!/(src|href)="assets\//.test(html), "Relative asset left in the file");
  assert.ok(html.includes('"afterlight/assets/js/archiveQuiz.js"'));
  assert.match(await p.locator("#packStatus").textContent(), /works offline/);
  assert.deepEqual(errors, []);
  console.log("Builder OK (" + (size / 1048576).toFixed(1) + " MB)");

  // Play the file from disk with every network request refused.
  const off = await context.newPage();
  const offErrors = [];
  off.on("pageerror", (e) => offErrors.push(String(e)));
  off.on("console", (m) => m.type() === "error" && offErrors.push(m.text()));
  await off.route("**/*", (r) => (/^(file|data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  await off.goto("file://" + file);
  await off.locator("#start:enabled").waitFor({ timeout: 180000 });
  assert.match(await off.locator(".lesson-note").textContent(), /Optics review/);
  await off.click("#start");
  await off.waitForTimeout(800);
  assert.match(await off.locator("#watch").textContent(), /Reef in\s*45 min/);
  await off.keyboard.press("e");
  await off.waitForTimeout(500);
  assert.equal(await off.locator("#title").textContent(), "For Kit Ross");
  assert.deepEqual(offErrors, [], "no errors offline");
  console.log("Offline file OK: the laboratory loaded and the reef countdown runs with no network");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
