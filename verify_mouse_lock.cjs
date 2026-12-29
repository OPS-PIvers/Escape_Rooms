// Mouse lock is the player's choice and survives a card. In each baked room:
// off by default; a card opened and closed without M leaves it off; M locks;
// a card frees the cursor and closing it locks again; M unlocks for good;
// and releasing the lock the browser's way (Esc) also turns it off.
//
//   node server.js &   # serves the repository on port 8081
//   node verify_mouse_lock.cjs [http://127.0.0.1:8081/] [room ...]
const assert = require("node:assert");
const { chromium } = require("playwright");

const base = process.argv[2] || "http://127.0.0.1:8081/";
const rooms = {
  archive: { start: "#enter", close: "#close" },
  lesson: { start: "#enter", close: "#close" },
  media: { start: "#enter", close: "#close" },
  science_lab: { start: "#start", close: 'dialog [data-act="close"]' },
  second_copy: { start: "#enter", close: "#close" },
};
const only = process.argv.slice(3);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--enable-unsafe-swiftshader"] });
  for (const [room, sel] of Object.entries(rooms)) {
    if (only.length && !only.includes(room)) continue;
    const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(base + room + ".html");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector(sel.start + ":not([disabled])", { timeout: 180000 });
    await page.click(sel.start);
    await page.waitForTimeout(800);
    const open = () => page.evaluate(() => document.querySelector("dialog").open);
    // Clear any opening story card with its own buttons or the close button.
    for (let i = 0; i < 4 && (await open()); i++) {
      const begun = await page.evaluate(() => {
        const b = [...document.querySelectorAll("dialog button")].find((b) => /^(Begin|Start|Go|Enter)/.test(b.textContent.trim()) && b.offsetParent);
        b?.click();
        return !!b;
      });
      if (!begun) await page.click(sel.close);
      await page.waitForTimeout(400);
    }
    assert.ok(!(await open()), room + ": the room is open to play");
    const locked = () => page.evaluate(() => !!document.pointerLockElement);
    // The browser takes about half a second to lock again on a busy computer.
    const relocked = () => page.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 3000 }).then(() => true, () => false);
    const card = async () => {
      await page.keyboard.press("j"); // the notebook or field book
      await page.waitForTimeout(300);
      assert.ok(await open(), room + ": J opens a card");
      assert.ok(!(await locked()), room + ": a card frees the cursor");
      await page.click(sel.close);
      await page.waitForTimeout(400);
      assert.ok(!(await open()), room + ": the card closes");
    };
    await page.mouse.click(550, 690); // focus the page, like a player would
    await page.waitForTimeout(300);
    if (await open()) await page.click(sel.close), await page.waitForTimeout(300);

    assert.ok(!(await locked()), room + ": unlocked by default");
    await card();
    assert.ok(!(await locked()), room + ": still unlocked after a card");

    await page.keyboard.press("m");
    await page.waitForTimeout(300);
    assert.ok(await locked(), room + ": M locks");
    await card();
    assert.ok(await relocked(), room + ": locked again after a card");
    await card();
    assert.ok(await relocked(), room + ": and after the next one");

    await page.keyboard.press("m");
    await page.waitForTimeout(300);
    assert.ok(!(await locked()), room + ": M unlocks");
    await card();
    assert.ok(!(await locked()), room + ": stays unlocked after a card");

    await page.keyboard.press("m");
    await page.waitForTimeout(1200);
    assert.ok(await locked(), room + ": M locks again");
    await page.evaluate(() => document.exitPointerLock()); // what Esc does
    await page.waitForTimeout(300);
    await card();
    assert.ok(!(await locked()), room + ": Esc turns the lock off for good");

    assert.deepStrictEqual(errors, [], room + ": no page errors");
    console.log("ok", room);
    await page.close();
  }
  await browser.close();
  console.log("mouse lock OK");
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
