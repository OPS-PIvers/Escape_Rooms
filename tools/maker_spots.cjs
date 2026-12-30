// Measures where to stand for every spot in the Room Maker's rooms, and
// writes assets/js/maker/spots.js. Run it after a room's furniture moves or
// a spot is added in stages.js:
//
//   node server.js 8080 &
//   node tools/maker_spots.cjs http://localhost:8080/ [room ...]
//
// With --check it changes nothing, and fails if a spot can't be reached.
const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path");
const args = process.argv.slice(2);
const checking = args.includes("--check");
const [base = "http://localhost:8080/", ...rooms] = args.filter((a) => !a.startsWith("--"));
const file = path.join(__dirname, "../assets/js/maker/spots.js");
const flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
(async () => {
  const { SEATS } = await import(file);
  const pages = rooms.length ? rooms.map((r) => r.replace(/(\.html)?$/, ".html")) : ["archive.html", "lesson.html", "media.html", "science_lab.html", "second_copy.html"];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: flags });
  let missing = 0;
  await Promise.all([0, 1].map(async (lane) => {
    for (const room of pages.filter((_, i) => i % 2 === lane)) {
      const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
      page.on("pageerror", (e) => console.log(room, e.message));
      await page.goto(new URL("play.html?edit", base).href);
      await page.waitForFunction(() => window.stageEditor);
      const found = await page.evaluate(async (room) => {
        await stageEditor.open(room, () => {});
        const pose = () => JSON.stringify(stageEditor.room.live().view.pose);
        return stageEditor.measure(async () => {
          // Still for 2.5 seconds and for 30 frames. On a slow machine a door may
          // not have begun to swing when the clock alone says it is done.
          for (let was = ""; was !== pose(); ) {
            was = pose();
            await new Promise((done) => setTimeout(done, 2500));
            for (let i = 0; i < 30; i++) await new Promise((done) => requestAnimationFrame(done));
          }
        });
      }, room);
      const none = Object.entries(found.seats).filter(([, s]) => !s).map(([id]) => id);
      missing += none.length;
      console.log(`${room}: ${Object.keys(found.seats).length} spots, ${found.cells} places to stand` + (none.length ? `. NOT REACHED: ${none.join(", ")}` : ""));
      SEATS[room] = Object.fromEntries(Object.entries(found.seats).filter(([, s]) => s));
      await page.close();
    }
  }));
  await browser.close();
  if (!checking) {
    const rows = Object.keys(SEATS).sort().map((room) => `  "${room}": {\n` + Object.entries(SEATS[room]).map(([id, s]) => `    "${id}": ${JSON.stringify(s).replace(/"(\w+)":/g, "$1: ").replace(/,(?=[\w-])/g, ", ")},`).join("\n") + "\n  },");
    fs.writeFileSync(file, "// Where to stand for each spot, and the point to look at.\n// Written by tools/maker_spots.cjs. Don't edit it by hand.\nexport const SEATS = {\n" + rows.join("\n") + "\n};\n");
  }
  process.exit(missing ? 1 : 0);
})();
