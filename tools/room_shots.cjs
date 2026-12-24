// Screenshots of a baked room from fixed camera poses, for visual review.
//
//   node server.js &
//   node tools/room_shots.cjs <room> [outdir] [--base http://127.0.0.1:8081/] [--only name,name] [--scale 2] [--supersample]
//       [--state '{"power":false}']
//
// <room> is a key of tools/shots.json (media, archive, lesson, ...). Each
// pose is { name, x, z, yaw, pitch[, crouch, feet][, state] } in the room's own Three
// coordinates (yaw: positive turns right, i.e. atan2(dx, -dz)). The page is
// told it runs on a hardware GPU so it renders at full quality and full
// resolution even on a software-only test machine; everything but the 3D
// canvas is hidden. Shots are 1366 x 768 at device scale 1 (a school
// Chromebook's screen), saved as PNG.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const at = args.indexOf("--supersample");
const supersample = at >= 0 && !!args.splice(at, 1);
const flag = (k, d) => {
  const i = args.indexOf(k);
  if (i < 0) return d;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const base = flag("--base", "http://127.0.0.1:8081/");
const only = flag("--only", "");
// --scale 2 for pictures a person will look at (the default 1 is for checks).
const scale = Number(flag("--scale", "1")) || 1;
// Game state set before every pose (a pose's own state still wins). A room's
// entry in shots.json can hold a "state" for all its poses too, so pictures
// don't depend on which game a random seed dealt.
const always = JSON.parse(flag("--state", "{}"));
const [room, outdir = path.join("/tmp/shots", args[0] || "")] = args;
const rooms = JSON.parse(fs.readFileSync(path.join(__dirname, "shots.json"), "utf8"));
const spec = rooms[room];
if (!spec) {
  console.error("Unknown room. Pick one of: " + Object.keys(rooms).join(", "));
  process.exit(2);
}
fs.mkdirSync(outdir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Report a hardware renderer so the room keeps antialiasing and its full
  // pixel budget. Only the name changes; drawing is still SwiftShader.
  await page.addInitScript(() => {
    for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const get = C.prototype.getParameter;
      C.prototype.getParameter = function (p) {
        if (p === 0x9246) return "ANGLE (Shots, Review GPU, OpenGL)";
        return get.call(this, p);
      };
    }
  });
  // SwiftShader's multisampling leaves pinholes along edges that two
  // triangles share, which real cards don't. --supersample draws without it,
  // at twice the size or more, and the shrunk picture is smoothed instead.
  if (supersample)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return get.call(this, type, { ...options, antialias: false });
      };
    });
  await page.goto(base + spec.page);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction((hook) => window[hook]?.room, spec.hook, { timeout: 180000 });
  await page.waitForSelector("#enter:enabled", { timeout: 180000 }).catch(() => {});
  await page.click("#enter").catch(() => {});
  await page.waitForTimeout(600);
  for (const label of spec.dismiss || []) {
    await page.evaluate((l) => {
      const b = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === l && b.offsetParent);
      b?.click();
    }, label);
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => document.querySelector("dialog[open]")?.close());
  await page.evaluate(async hook => {
    await document.fonts.ready;
    window[hook].room.quality?.("sharp");
  }, spec.hook);
  // The room's own pixel budget would otherwise stop short of the asked size
  // and the browser would stretch the picture, stair steps and all.
  if (supersample) await page.evaluate(([hook, n]) => window[hook].room.resolution?.(n), [spec.hook, scale]);
  await page.addStyleTag({
    content: "body *{visibility:hidden!important} #room{visibility:visible!important}",
  });
  for (const pose of spec.poses) {
    if (only && !only.split(",").includes(pose.name)) continue;
    await page.evaluate(
      ([hook, p]) => {
        const r = window[hook].room;
        // A pose may set game state first (a door open, tags hung).
        // With `"reset": true` in shots.json that state is put back before
        // the next pose, so no picture shows what an earlier one set up.
        const undo = window.shotUndo;
        if (undo) Object.assign(window[hook].state(), undo);
        window.shotUndo = null;
        if (p.reset) window.shotUndo = Object.fromEntries(Object.keys(p.state).map((k) => [k, structuredClone(window[hook].state()[k])]));
        if (p.state) Object.assign(window[hook].state(), p.state);
        if (p.state || undo) r.refresh?.();
        // Room 4 has several floors. Its third argument is the height of
        // the player's feet, while the other rooms take yaw here.
        if (hook === "lesson") r.teleport(p.x, p.z, p.feet ?? 0, p.yaw, p.pitch || 0);
        else r.teleport(p.x, p.z, p.yaw, p.pitch || 0, !!p.crouch);
        r.mark?.();
      },
      [spec.hook, { ...pose, reset: !!spec.reset && !!pose.state, state: { ...spec.state, ...always, ...pose.state } }],
    );
    // Let the loop draw a few settled frames.
    await page.waitForTimeout(pose.wait || 1500);
    // However long that takes at a big size, the picture must be of this pose
    // and whole: wait for frames that have really been drawn.
    await page.evaluate(
      () =>
        new Promise((done) => {
          const gl = document.getElementById("room").getContext("webgl2");
          let n = 0;
          const next = () => {
            gl?.finish();
            ++n < 4 ? requestAnimationFrame(next) : done();
          };
          requestAnimationFrame(next);
        }),
    );
    const file = path.join(outdir, room + "-" + pose.name + ".png");
    await page.screenshot({ path: file, timeout: 90000 });
    console.log(file);
  }
  await browser.close();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
