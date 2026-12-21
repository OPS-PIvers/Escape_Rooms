// Re-render the room's reflection probe (assets/media/env) from the game.
//
//   node server.js &
//   node art/media_center/probe.cjs <outdir> [base url]      then art/media_center/probe.py <outdir>
//
// Six 90 degree views from the middle of the main floor, power on. The faces
// are mirrored left to right, the way a cube texture is read from inside.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const [out = "/tmp/probe", base = "http://127.0.0.1:8081/"] = process.argv.slice(2);
// name: [look, up]
const FACES = {
  records: [[1, 0, 0], [0, 1, 0]], safe: [[-1, 0, 0], [0, 1, 0]],
  ceiling: [[0, 1, 0], [0, 0, 1]], floor: [[0, -1, 0], [0, 0, -1]],
  exit: [[0, 0, 1], [0, 1, 0]], desk: [[0, 0, -1], [0, 1, 0]],
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 768, height: 768 }, reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (p) {
      return p === 0x9246 ? "ANGLE (Shots, Review GPU, OpenGL)" : get.call(this, p);
    };
  });
  // The page keeps its renderer to itself; hand it over for this run.
  await page.route("**/assets/js/media/view.js*", async (route) => {
    const body = (await (await route.fetch()).text()).replace("renderer.compile(scene, camera);", "renderer.compile(scene, camera); window.probe = { renderer, scene, camera };");
    await route.fulfill({ contentType: "text/javascript", body });
  });
  await page.goto(base + "media.html");
  await page.waitForFunction(() => window.media?.room && window.probe, null, { timeout: 180000 });
  await page.click("#enter");
  await page.waitForTimeout(500);
  const faces = await page.evaluate(async (list) => {
    document.querySelector("dialog[open]")?.close();
    Object.assign(media.state(), { power: true, torch: false, seen: ["began", "dark"] });
    media.room.refresh();
    media.room.quality("sharp");
    media.room.teleport(4, 3, 0, 0);
    media.room.mark?.();
    await new Promise((r) => setTimeout(r, 2500));
    const { renderer, scene, camera } = window.probe;
    const eye = camera.clone();
    eye.fov = 90;
    eye.aspect = 1;
    eye.updateProjectionMatrix();
    eye.position.set(4, 1.6, 3);
    const shots = {};
    for (const [name, [look, up]] of Object.entries(list)) {
      eye.up.set(...up);
      eye.lookAt(4 + look[0], 1.6 + look[1], 3 + look[2]);
      eye.updateMatrixWorld(true);
      renderer.render(scene, eye);
      shots[name] = renderer.domElement.toDataURL("image/png");
    }
    return shots;
  }, FACES);
  for (const [name, url] of Object.entries(faces)) fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(url.split(",")[1], "base64"));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
