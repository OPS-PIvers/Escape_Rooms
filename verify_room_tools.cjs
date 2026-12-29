// What every baked room shares: the pause menu's score code matches the
// lesson and what was answered, Read aloud reads the open page and stops with
// it, a slow graphics card gets fewer pixels, and Sharp gives them all back.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_room_tools.cjs [http://127.0.0.1:8081/] [room ...]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";
const { archive, lesson, media, second_copy, afterlight } = require("./tools/shots.json");
const rooms = { archive, lesson, media, second_copy, afterlight };
const only = process.argv.slice(3);
const questions = Array.from({ length: 12 }, (_, i) => ({ t: "T", q: "Question " + i + "?", o: ["a", "b", "c", "d"], c: i % 4 }));
const data = encodeURIComponent(Buffer.from(JSON.stringify({ config: { mode: "layered", minutes: 45, title: "T" }, questions })).toString("base64"));

// A slow graphics card: each frame's fence signals only after its pixels'
// time is up. And a voice that notes what it was asked to say.
function pretend(ns) {
  const G = WebGL2RenderingContext.prototype;
  // A browser that paints in software gets the plain picture, so name a card,
  // and leave out the painting itself.
  const ask = G.getParameter;
  G.getParameter = function (q) {
    return q === 0x9246 ? "ANGLE (Pretend GPU, OpenGL)" : ask.call(this, q);
  };
  for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) G[k] = function () {};
  let free = 0;
  const due = new WeakMap();
  const fence = G.fenceSync;
  G.fenceSync = function (...a) {
    const sync = fence.apply(this, a);
    free = Math.max(free, performance.now()) + (this.drawingBufferWidth * this.drawingBufferHeight * ns) / 1e6;
    due.set(sync, free);
    return sync;
  };
  G.clientWaitSync = function (sync) {
    return performance.now() >= (due.get(sync) || 0) ? this.ALREADY_SIGNALED : this.TIMEOUT_EXPIRED;
  };
  const get = G.getSyncParameter;
  G.getSyncParameter = function (sync, q) {
    if (q !== this.SYNC_STATUS) return get.call(this, sync, q);
    return performance.now() >= (due.get(sync) || 0) ? this.SIGNALED : this.UNSIGNALED;
  };
  window.said = [];
  window.hushed = 0;
  Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => [], speak: (u) => said.push(u.text), cancel: () => hushed++ } });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
  for (const [room, r] of Object.entries(rooms)) {
    if (only.length && !only.includes(room)) continue;
    const page = await browser.newPage({ viewport: { width: 1366, height: 657 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(pretend, 60);
    await page.goto(base + r.page + "?data=" + data);
    await page.click("#enter:enabled, #start:enabled", { timeout: 90000 });
    await page.waitForTimeout(500);
    const press = (label) => page.evaluate((l) => [...document.querySelectorAll("dialog button")].find((b) => b.textContent.trim() === l && b.offsetParent)?.click(), label);
    const shut = async () => {
      for (const l of r.dismiss || []) await press(l), await page.waitForTimeout(250);
      await page.evaluate(() => document.querySelector("dialog[open]")?.close());
      await page.waitForTimeout(150);
    };
    await shut();

    // Turn the view until the picture has settled on fewer pixels.
    const pixels = () => page.evaluate(() => ((c) => c.width * c.height)(document.querySelector("canvas#room, canvas#view") || document.querySelector("canvas")));
    const turn = async (enough) => {
      let x = 600;
      let step = 9;
      await page.mouse.move(x, 300);
      await page.mouse.down();
      for (const end = Date.now() + 20000; Date.now() < end && !enough(await pixels()); ) {
        x += step;
        if (x > 900 || x < 300) step = -step;
        await page.mouse.move(x, 300);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
      await page.waitForTimeout(150);
      if (await page.evaluate(() => document.querySelector("dialog").open)) await shut();
      return pixels();
    };
    const pause = () => page.evaluate(() => document.querySelector('#pause, [data-act="pause"]').click());
    const full = await pixels();
    const low = await turn((n) => n < full * 0.6);
    assert.ok(low < full * 0.6, room + ": a slow card draws fewer pixels: " + low + " of " + full);
    await pause();
    await page.waitForTimeout(250);
    await press("Sharp");
    await shut();
    assert.equal(await turn((n) => n === full), full, room + ": Sharp draws them all again");

    // The score code, from the pause menu.
    await pause();
    await page.waitForTimeout(250);
    await press("Smooth");
    await press("Score code");
    await page.waitForTimeout(250);
    const read = await page.evaluate(
      async ([payload, name]) => {
        const { readScoreCode, setMark } = await import("./assets/js/kit/scoreCode.js");
        const { readLesson } = await import("./assets/js/archiveQuiz.js");
        const { page, set, answers, room, finished } = readScoreCode(document.querySelector(".finish-code .code").textContent);
        return { room, finished, count: answers.length, ours: set === setMark(readLesson(payload).questions), name };
      },
      [{ questions }, room],
    );
    assert.deepEqual(read, { room: r.page, finished: false, count: 12, ours: true, name: room });

    // Read aloud.
    await page.click("#read-aloud");
    await page.waitForFunction(() => said.length > 0);
    assert.equal(await page.locator("#read-aloud").textContent(), "Stop");
    const before = await page.evaluate(() => hushed);
    await page.evaluate(() => document.querySelector("dialog").close());
    await page.waitForFunction((n) => hushed > n, before);
    // A room's own recording cuts the reading voice off.
    await page.evaluate(() => document.querySelector('#pause, [data-act="pause"]').click());
    await page.click("#read-aloud");
    await page.evaluate(async () => (await import("./assets/js/kit/readAloud.js")).quiet());
    assert.equal(await page.locator("#read-aloud").textContent(), "Read aloud");
    assert.deepEqual(errors, [], room + ": no page errors");
    console.log("ok " + room + ": " + full + " pixels, " + low + " on a slow card");
    await page.close();
  }
  await browser.close();
  console.log("Room tools OK");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
