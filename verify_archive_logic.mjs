// The browser test walks two cases. These cheaper checks cover the rest
// of the puzzle space and verify that long strides cannot cross barriers.
import assert from "node:assert/strict";
import test from "node:test";
import {
  apertures,
  diagram,
  lights,
  makeCase,
  newGame,
  onStation,
  rotate,
  tenders,
  trace,
} from "./assets/js/archiveCase.js";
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
    assert.equal(c.solution, (c.hamburg - 60 + c.interval) % 720);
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
