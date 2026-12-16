// Starter room check: the page loads a baked kit room, and packRoom() turns
// it into one offline file that opens from disk with no network at all.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_starter.cjs [http://127.0.0.1:8081/]
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";

async function open(browser, url, offline) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  if (offline)
    await page.route("**/*", (route) =>
      route.request().url().startsWith("file:") ? route.continue() : route.abort(),
    );
  await page.goto(url);
  await page.waitForSelector("body.ready", { timeout: 120000 });
  // Walk forward and make sure the room is drawn, not just loaded.
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyW");
  const state = await page.evaluate(() => ({
    meshes: window.starter.scene.children.length,
    z: window.starter.player.z,
  }));
  assert.ok(state.meshes > 10, "room meshes are in the scene");
  assert.ok(state.z < 2.5, "the player walked forward");
  assert.deepStrictEqual(errors, [], "no console errors");
  return page;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await open(browser, base + "starter.html", false);
  console.log("Starter page OK");

  const html = await page.evaluate(async () => {
    const { packRoom, sharedAssets } = await import("./assets/js/archivePack.js");
    const blob = await packRoom({
      base: "./",
      page: "starter.html",
      entry: "assets/js/starter.js",
      assets: [["assets/starter/room.bin", "application/octet-stream"], ...sharedAssets],
    });
    return blob.text();
  });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "starter-")), "starter.html");
  fs.writeFileSync(file, html);
  console.log(`Packed ${(html.length / 1e6).toFixed(1)} MB`);
  await open(browser, "file://" + file, true);
  console.log("Offline starter OK");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
