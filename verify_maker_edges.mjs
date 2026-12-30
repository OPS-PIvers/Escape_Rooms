// Odd things students do in a Room Maker mission: closing a torn page half
// done, reloading in the middle of a hunt, switching between a machine and its
// buttons, opening a plain door with tags in hand, asking for every hint.
//   node verify_maker_edges.mjs <url>
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { clean, pack } from "./assets/js/maker/mission.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const URL = (process.argv[2] || "http://localhost:8080").replace(/\/$/, "");
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const p = await b.newPage({ viewport: { width: 1366, height: 680 } });
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
const start = async (m) => {
  await p.goto("about:blank");
  await p.goto(URL + "/play.html#m=" + (await pack(clean(m).mission)));
  await p.waitForFunction(() => /Start|Keep|Continue/.test(document.querySelector("#start .main")?.textContent || ""), null, { timeout: 60000 });
  await p.click("#start .main");
  await p.waitForTimeout(600);
};
const torn = "one two three four five six seven eight nine ten eleven twelve ".repeat(4);
const m = {
  room: "media.html",
  title: "t",
  things: [
    { id: "a", spot: "copier", text: torn, torn: true },
    { id: "b", spot: "holds-truck", lock: { kind: "tags", ask: "x", spots: ["cart", "games", "yearbooks"] }, text: "y" },
    { id: "c", spot: "phone", lock: { kind: "clock", ask: "q", answer: "12:00" }, gate: [{ q: "q1", o: ["a", "b"], c: 0 }], text: "z", end: true },
    { id: "d", spot: "computer", lock: { kind: "code", ask: "q", answer: "00" }, text: "w" },
    { id: "u", spot: "clipboard", text: "light", gives: "UV", uv: true },
    { id: "i", at: { look: "ink", p: [-5.655, 0.62, 1.55], n: [1, 0, 0] }, text: "hello" },
  ],
};
await start(m);
// torn page keeps its pieces
await p.evaluate(() => play.open("a"));
await p.waitForTimeout(400);
for (let i = 0; i < 2; i++) {
  await p.locator(".piece:not(.placed)").first().focus();
  await p.keyboard.press("Enter");
}
assert.equal(await p.locator(".piece.placed").count(), 2);
await p.click("#close");
await p.waitForTimeout(200);
await p.reload();
await p.waitForFunction(() => document.querySelector("#start .main"), null, { timeout: 60000 });
await p.waitForTimeout(2500);
await p.click("#start .main");
await p.waitForTimeout(600);
await p.evaluate(() => play.open("a"));
await p.waitForTimeout(400);
assert.equal(await p.locator(".piece.placed").count(), 2, "torn");
await p.click("#close");
// starts off the answer, gate has the notebook, buttons share
await p.evaluate(() => play.open("d"));
await p.waitForTimeout(500);
assert.notEqual(await p.evaluate(() => document.querySelector(".hands").bench.made.value()), "00");
await p.keyboard.type("42");
await p.getByRole("button", { name: "Use buttons" }).click();
assert.deepEqual(await p.locator(".digit").evaluateAll((a) => a.map((x) => x.value)), ["4", "2"]);
await p.getByRole("button", { name: "Work it by hand" }).click();
await p.waitForTimeout(400);
assert.equal(await p.evaluate(() => document.querySelector(".hands").bench.made.value()), "42");
await p.click("#close");
await p.evaluate(() => play.open("c"));
await p.waitForTimeout(300);
assert.equal(await p.locator(".book").count(), 1, "gate book");
await p.locator(".answer").first().click();
await p.waitForTimeout(1300);
assert.notEqual(await p.evaluate(() => document.querySelector(".hands").bench.made.value()), "12:00");
await p.click("#close");
// hunt: door opens, survives a reload, sure marks
await p.evaluate(() => play.open("b"));
await p.waitForTimeout(300);
await p.getByRole("button", { name: "Start looking" }).click();
const hang = async (id) => {
  await p.evaluate((id) => {
    play.goTo(id);
  }, id);
  await p.waitForTimeout(500);
  await p.keyboard.press("e");
  await p.waitForTimeout(300);
};
await hang("lab-door");
assert.equal(await p.locator("#hunt-tags .hung").count(), 0, "door no tag");
await hang("cart");
await hang("games");
await hang("copier");
await p.click("#hunt-check");
await p.waitForTimeout(200);
await p.click("#hunt-check");
assert.equal(await p.textContent("#hunt-say"), "2 of 3 tags are right.");
assert.equal(await p.locator("#hunt-tags .sure").count(), 2, "right tags are marked");
await p.reload();
await p.waitForFunction(() => document.querySelector("#start .main"), null, { timeout: 60000 });
await p.waitForTimeout(2500);
await p.click("#start .main");
await p.waitForTimeout(600);
assert.ok(await p.locator("#hunt").isVisible(), "hunt back");
await p.click("#hunt-stop");
// ink hints
await p.evaluate(() => {
  for (const i of ["a", "b", "c", "d", "u"].filter((x) => x !== "c")) if (!play.run.open.includes(i)) play.run.open.push(i);
  play.run.open.push("c");
});
for (let i = 0; i < 3; i++) {
  await p.keyboard.press("h");
  await p.waitForTimeout(200);
  if (i === 2) assert.match(await p.locator("dialog article").innerText(), /hello/);
  await p.locator("dialog .main").click();
  await p.waitForTimeout(300);
}
await p.waitForTimeout(900);
assert.ok((await p.evaluate(() => play.run.open)).includes("i"), "given");
assert.deepEqual(errs, []);
console.log("Room Maker: half-done pages, hunts and machines keep their place. OK");
await b.close();
