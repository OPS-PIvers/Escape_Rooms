// Screenshots of a baked room from fixed camera poses, for visual review.
//
//   node server.js &
//   node tools/room_shots.cjs <room> [outdir] [--base http://127.0.0.1:8081/] [--only name,name] [--scale 2] [--supersample]
//       [--state '{"power":false}'] [--jobs 3]
//
// <room> is a key of tools/shots.json (media, archive, lesson, ...). Each
// pose is { name, x, z, yaw, pitch[, crouch, feet, outside][, state] } in the room's own Three
// coordinates (yaw: positive turns right, i.e. atan2(dx, -dz)). The page is
// told it runs on a hardware GPU so it renders at full quality and full
// resolution even on a software-only test machine; everything but the 3D
// canvas is hidden. Shots are 1366 x 768 at device scale 1 (a school
// Chromebook's screen), saved as PNG.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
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
const asked = flag("--jobs", "");
const always = JSON.parse(flag("--state", "{}"));
const [room, outdir = path.join("/tmp/shots", args[0] || "")] = args;
const rooms = JSON.parse(fs.readFileSync(path.join(__dirname, "shots.json"), "utf8"));
const spec = rooms[room];
if (!spec) {
  console.error("Unknown room. Pick one of: " + Object.keys(rooms).join(", "));
  process.exit(2);
}
fs.mkdirSync(outdir, { recursive: true });

// Several browsers share the poses, because most of a picture's time is spent
// waiting for the room to settle.
const poses = spec.poses.filter((p) => !only || only.split(",").includes(p.name));
if (!poses.length) {
  console.error("No pose called " + only + " in " + room);
  process.exit(2);
}
const jobs = Math.min(poses.length, Number(asked) || Math.max(1, Math.min(3, os.availableParallelism() - 1, Math.floor(os.freemem() / 2.5e9))));
if (jobs > 1) {
  const extra = ["--base", base, "--scale", String(scale), "--state", JSON.stringify(always), "--jobs", "1", ...(supersample ? ["--supersample"] : [])];
  const running = Array.from({ length: jobs }, (_, k) => {
    const share = poses.filter((_, i) => i % jobs === k).map((p) => p.name).join(",");
    return new Promise((ok) => spawn(process.execPath, [__filename, room, outdir, "--only", share, ...extra], { stdio: "inherit" }).on("close", ok));
  });
  Promise.all(running).then((codes) => process.exit(codes.some(Boolean) ? 1 : 0));
  return;
}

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
      // It also works out a depth of nothing for a face seen almost edge on,
      // so single pixels of a shelf 9 m off show through the wall in front.
      // Real cards don't: take each pixel's depth from its place instead.
      const source = WebGL2RenderingContext.prototype.shaderSource;
      WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
        const main = /\bvoid\s+main\s*\(\s*(void)?\s*\)/, vertex = this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER;
        if (/^\s*#version 300 es/.test(text) && main.test(text) && !/gl_FragDepth(EXT)?\s*=/.test(text))
          text = text.replace(main, (vertex ? "out" : "in") + " highp vec2 shotDepth;\nvoid shotMain()") +
            "\nvoid main() { shotMain(); " + (vertex ? "shotDepth = gl_Position.zw;" : "gl_FragDepth = shotDepth.x / shotDepth.y * .5 + .5;") + " }\n";
        return source.call(this, shader, text);
      };
    });
  // The same pose has to give the same picture every time, so that
  // tools/shots_diff.mjs can tell what changed. Chance is dealt from one seed,
  // and once the poses start the room's clock moves 125 ms a frame, however
  // long the frame took: a flashing lamp is caught at the same moment.
  await page.addInitScript(() => {
    let seed = 1;
    const next = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    Math.random = next;
    crypto.getRandomValues = (a) => {
      for (let i = 0; i < a.length; i++) a[i] = Math.floor(next() * 4294967296);
      return a;
    };
    const real = performance.now.bind(performance);
    const frame = requestAnimationFrame.bind(window);
    const epoch = Date.now() - real();
    let held = null;
    performance.now = () => held ?? real();
    Date.now = () => epoch + performance.now();
    window.requestAnimationFrame = (f) => frame(() => f(performance.now()));
    // Start the clock at the next multiple of 20 s, run `n` frames, stop.
    window.shotFrames = (n) =>
      new Promise((done) => {
        seed = 1;
        held = Math.ceil((held ?? real()) / 20000 + 0.01) * 20000;
        const gl = document.getElementById("room").getContext("webgl2");
        const step = () => {
          gl?.finish();
          if (!n--) return done();
          held += 125;
          frame(step);
        };
        frame(step);
      });
  });
  await page.goto(base + spec.page);
  await page.waitForFunction((hook) => window[hook]?.room, spec.hook, { timeout: 180000 });
  // Afterlight calls its button #start.
  await page.click("#enter:enabled, #start:enabled", { timeout: 180000 });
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
  for (const pose of poses) {
    await page.evaluate(
      async ([hook, p]) => {
        const r = window[hook].room;
        // A pose may set game state first (a door open, tags hung).
        // With `"reset": true` in shots.json that state is put back before
        // the next pose, so no picture shows what an earlier one set up.
        const undo = window.shotUndo;
        if (undo) Object.assign(window[hook].state(), undo);
        window.shotUndo = null;
        if (p.reset) window.shotUndo = Object.fromEntries(Object.keys(p.state).map((k) => [k, structuredClone(window[hook].state()[k])]));
        if (p.state) Object.assign(window[hook].state(), p.state);
        // Clocks on the wall show the same time in every run.
        const now = window[hook].state();
        if (now && "elapsed" in now && !("elapsed" in p.state)) now.elapsed = 60;
        if (p.state || undo) r.refresh?.();
        // Room 4's yard opens once a game is over, and stays open: keep its
        // poses last.
        if (p.outside) {
          Object.assign(now, { done: true, over: now.over || "dawn" });
          await r.stepOutside(() => {});
        }
        // Room 4 has several floors. Its third argument is the height of
        // the player's feet, while the other rooms take yaw here.
        if (hook === "lesson") r.teleport(p.x, p.z, p.feet ?? 0, p.yaw, p.pitch || 0);
        else r.teleport(p.x, p.z, p.yaw, p.pitch || 0, !!p.crouch);
        r.mark?.();
      },
      [spec.hook, { ...pose, reset: !!spec.reset && !!pose.state, state: { ...spec.state, ...always, ...pose.state } }],
    );
    // Let the room settle, in frames that have really been drawn however long
    // each takes at a big size, then hold it still for the picture.
    await page.evaluate((n) => window.shotFrames(n), Math.ceil((pose.wait || 1500) / 125));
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
