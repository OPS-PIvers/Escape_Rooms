// The browser test walks two cases. These cheaper checks cover the rest
// of the puzzle space and verify that long strides cannot cross barriers.
import assert from "node:assert/strict";
import test from "node:test";
import {
  apertures,
  branches,
  diagram,
  lights,
  makeCase,
  newGame,
  onStation,
  rotate,
  tenders,
  trace,
  spots,
  staff,
  traits,
  crewSize,
  talliesPerCase,
  deskDrawers,
  currentEdition,
} from "./assets/js/archiveCase.js";
import { existsSync } from "node:fs";
import { clipPath, clips, lines, said } from "./assets/js/archiveVoice.js";
import { startPose, walk } from "./assets/js/archiveWalk.js";

test("10,000 seeded investigations have consistent, solvable evidence", () => {
  const boards = new Set();
  const routes = new Set();
  const boats = new Set();
  const rotations = new Set();
  for (let i = 0; i < 10000; i++) {
    const seed = Math.imul(i, 2654435761) >>> 0;
    const c = makeCase(seed);
    const forms = Array.from({ length: 4 }, (_, side) =>
      Number(
        apertures(side)
          .map((j) => c.figures[j])
          .join(""),
      ),
    );
    assert.equal(new Set(forms).size, 4);
    assert.equal(c.file, forms[(c.start + c.turn + 2) % 4]);
    assert.equal(
      c.solution,
      (c.hamburg - c.city.ahead + c.interval + 720) % 720,
    );
    assert.equal(c.solution % 5, 0);
    assert.ok(
      c.extension >= 100 &&
        c.extension < 1000 &&
        ![100, 261, 313, 647].includes(c.extension),
    );
    assert.deepEqual(c.wheels, [c.scale[8], c.scale[24], c.scale[19]]);
    assert.ok(c.wheels.some((n) => n !== 0));
    assert.equal(c.bearings.length, 3);
    for (const [leg, hour] of c.bearings.entries()) {
      const [, x, y] = lights[c.route[leg]];
      const [, u, v] = lights[c.route[leg + 1]];
      const angle = (hour * Math.PI) / 6;
      const dot =
        (Math.sin(angle) * (u - x) + Math.cos(angle) * (y - v)) /
        Math.hypot(u - x, v - y);
      assert.ok(
        dot > 0.99999,
        "The chart should point unambiguously to one engraving",
      );
    }
    const code = c.signal
      .map((n) => " RGW"[n])
      .reverse()
      .join("");
    assert.deepEqual(
      tenders.filter((row) => row[1] === code),
      [[c.boat, code]],
    );
    assert.equal(trace(c.patch).online, false);
    assert.ok(trace(c.wiring).online);
    c.patch.forEach((mask, j) =>
      assert.ok(
        [0, 1, 2, 3].some((turns) => rotate(mask, turns) === c.wiring[j]),
      ),
    );
    boards.add(diagram(c.wiring));
    boats.add(c.boat);
    routes.add(c.route.join("-"));
    rotations.add(c.heading);
  }
  assert.equal(boards.size, 26);
  assert.equal(routes.size, 10);
  assert.equal(boats.size, 4);
  assert.equal(rotations.size, 4);
});

test("an automatic save reproduces the case without sharing mutable inventory or relays", () => {
  const a = newGame(0xffffffff);
  const b = newGame(a.seed);
  assert.deepEqual(a, b);
  a.patch[0] = rotate(a.patch[0]);
  a.items.push("winder");
  a.signals[0] = 1;
  assert.deepEqual(newGame(b.seed), b);
  assert.notDeepEqual(a, b);
});

test("closed doors stop long strides, open doors allow travel both ways", () => {
  const p = startPose();
  const pose = { office: 0, gate: 0, safe: 0 };
  walk(p, 0, 13, pose, []);
  assert.ok(p.z > 2.8 && p.z < 3);
  pose.office = 1;
  walk(p, 0, 13, pose, []);
  assert.ok(p.z > 9.9 && p.z < 10);
  pose.gate = 1;
  walk(p, 0, 13, pose, []);
  assert.ok(p.z > 14 && p.z < 14.5);
  walk(p, 0, -16, pose, []);
  assert.ok(p.z > -0.17 && p.z < -0.16);
});

test("drawer collision follows the extended furniture", () => {
  const pose = { office: 0, gate: 0, safe: 0 };
  const desk = { x: -0.82, z: -2.4 };
  walk(desk, 0, 1.5, pose, [["desk-1-0", 1]]);
  assert.ok(desk.z < -1.92);
  walk(desk, 0, 1, pose, []);
  assert.ok(desk.z > -1.6);
  const file = { x: -1.4, z: 0 };
  walk(file, -2, 0, pose, [["file-100", 1]]);
  assert.ok(file.x > -1.7);
  walk(file, -2, 0, pose, []);
  assert.ok(file.x < -2);
});

test("the chair and extended drawers leave a continuous window aisle", () => {
  const pose = { office: 0, gate: 0, safe: 0 };
  const drawers = [
    ["desk-0-2", 1],
    ["desk-1-0", 1],
  ];
  const p = { x: -1.49, z: 0.26 };
  walk(p, 0, -2.66, pose, drawers);
  walk(p, 2.98, 0, pose, drawers);
  assert.ok(Math.abs(p.x - 1.49) < 1e-5 && Math.abs(p.z + 2.4) < 1e-5);
  walk(p, 0, 2.66, pose, drawers);
  assert.ok(Math.abs(p.z - 0.26) < 1e-5);
});

test("the survey station requires both alignment and a low viewpoint", () => {
  const p = { x: -0.49, z: 6.91, crouch: false };
  assert.ok(!onStation(p));
  p.crouch = true;
  assert.ok(onStation(p));
  p.z += 0.26;
  assert.ok(!onStation(p));
});

test("cases vary the route but keep every variant solvable", () => {
  const seen = { source: new Set(), city: new Set(), telegram: new Set() };
  for (let i = 0; i < 5000; i++) {
    const seed = Math.imul(i, 2654435761) >>> 0;
    const c = makeCase(seed);
    seen.source.add(c.source);
    seen.city.add(c.city.city);
    assert.deepEqual(Object.keys(c.drawers), deskDrawers);
    assert.deepEqual(
      Object.values(c.drawers).sort(),
      ["passes", "receipt", "repair", "spools", "telegram", "winder"],
    );
    seen.telegram.add(c.drawers["desk-0-2"]);
    // Ward's line on the ribbon is the only one that names her file.
    const ward = c.ribbon.filter(([name]) => name === "WARD A");
    assert.deepEqual(ward, [["WARD A", c.file]]);
    assert.equal(new Set(c.ribbon.map(([, n]) => n)).size, 5);
    // Old saves keep the original evidence route.
    const old = makeCase(seed, 1);
    assert.equal(old.source, "grille");
    assert.equal(old.city.city, "Hamburg");
    assert.equal(old.drawers["desk-1-0"], "winder");
    assert.equal(old.file, c.file);
    assert.equal(old.extension, c.extension);
    // Edition 2 saves could be wired from Lisbon, in step with London.
    const second = makeCase(seed, 2);
    seen.second ??= new Set();
    seen.second.add(second.city.city);
    assert.deepEqual(second.drawers, c.drawers);
    assert.ok(c.city.ahead > 0, "Every new case needs the sum");
    assert.ok(branches.includes(c.branch));
    seen.branch ??= new Set();
    seen.branch.add(c.branch);
  }
  assert.deepEqual([...seen.second].sort(), ["Hamburg", "Lisbon", "Port Said"]);
  assert.equal(seen.branch.size, branches.length);
  assert.equal(seen.source.size, 2);
  assert.equal(seen.city.size, 3);
  assert.equal(seen.telegram.size, 6);
});

test("the informant can be deduced only by combining all three clues", () => {
  const culprits = new Set();
  for (let i = 0; i < 5000; i++) {
    const c = makeCase(Math.imul(i, 2246822519) >>> 0);
    assert.equal(new Set(c.suspects).size, 4);
    assert.ok(c.suspects.every((n) => n >= 0 && n < staff.length));
    assert.equal(c.clues.length, 3);
    const fits = (who, clues) =>
      clues.every(([kind, value]) => c.particulars[who][kind] === value);
    const all = [0, 1, 2, 3].filter((who) => fits(who, c.clues));
    assert.deepEqual(all, [c.culprit]);
    for (const clue of c.clues) {
      const n = [0, 1, 2, 3].filter((who) => fits(who, [clue])).length;
      assert.ok(n > 1 && n < 4, "Each clue narrows but never settles it");
      assert.ok(clue[1] < traits[clue[0]].length);
    }
    culprits.add(c.suspects[c.culprit]);
  }
  assert.equal(culprits.size, staff.length);
});

test("secrets sit in distinct hiding places and cover the whole crew", () => {
  const crew = new Set();
  const places = new Set();
  for (let i = 0; i < 2000; i++) {
    const c = makeCase(Math.imul(i, 3266489917) >>> 0);
    const found = Object.entries(c.secrets);
    assert.equal(found.length, talliesPerCase + 3);
    for (const [spot] of found) {
      assert.ok(spots.some(([name]) => name === spot));
      places.add(spot);
    }
    const tallies = found.filter(([, [kind]]) => kind === "tally");
    assert.deepEqual(
      tallies.map(([, [, n]]) => n).sort((a, b) => a - b),
      c.crew.slice().sort((a, b) => a - b),
    );
    assert.equal(new Set(c.crew).size, talliesPerCase);
    c.crew.forEach((n) => crew.add(n));
    const clues = found.filter(([, [kind]]) => kind === "clue");
    assert.deepEqual(
      clues.map(([, [, kind]]) => kind).sort(),
      c.clues.map(([kind]) => kind).sort(),
    );
    // Each tally names the next one's hiding place, right round the five.
    let at = c.crew[0];
    const round = new Set();
    for (let k = 0; k < talliesPerCase; k++) {
      const lead = c.leads[at];
      assert.deepEqual(c.secrets[lead.spot], ["tally", lead.to]);
      round.add(at);
      at = lead.to;
    }
    assert.equal(at, c.crew[0]);
    assert.equal(round.size, talliesPerCase);
  }
  assert.equal(crew.size, crewSize);
  assert.equal(places.size, spots.length);
  assert.equal(new Set(spots.map(([name]) => name)).size, spots.length);
});

test("decoy numbers never match the real answers in their case", async () => {
  const { decoys, sights } = await import("./assets/js/archiveLooks.js");
  for (let seed = 1; seed <= 5000; seed++) {
    const c = makeCase(seed);
    const d = decoys(c, seed);
    assert.notEqual(d.extension, c.extension);
    assert.ok(![100, 261, 313, 647].includes(d.extension));
    assert.ok(d.extension >= 100 && d.extension <= 999);
    assert.ok(Math.abs(d.watch - (c.solution % 720)) >= 20);
    assert.notEqual(d.boat, c.boat);
    assert.notEqual(Math.floor(d.file / 10), Math.floor(c.file / 10));
    const views = sights(c, d);
    for (const [title, html] of Object.values(views)) {
      assert.ok(title && html && !html.includes("undefined"));
    }
  }
});

test("new cases start with an empty notebook, no hints spent and a dawn deadline", () => {
  const game = newGame(9);
  assert.deepEqual(game.notebook, []);
  assert.deepEqual(game.hintLog, []);
  assert.equal(game.jotted, "");
  assert.equal(game.limit, 3600);
  assert.equal(game.edition, currentEdition);
  assert.equal(game.untimed, false);
});

test("every spoken line has a recording, and every case can speak its own", () => {
  assert.equal(clips.length, Object.keys(lines).length);
  for (const id of clips) assert.ok(existsSync(clipPath(id)), "No clip for " + id);
  for (let seed = 1; seed < 400; seed++) {
    const c = makeCase(seed);
    const words = said("ada-route-" + c.leg);
    for (const stop of c.route) assert.ok(words.includes(lights[stop][0]));
  }
  staff.forEach((_, i) => assert.ok(said("staff-" + i)));
});
