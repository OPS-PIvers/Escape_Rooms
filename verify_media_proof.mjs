import assert from "node:assert/strict";
import { makeCase, newGame } from "./assets/js/media/case.js";
import { proofCase, wind, dispositionEnding, records, timeline, angles, resolution } from "./assets/js/media/proof.js";

const paths = new Set(), outcomes = new Set();
for (let seed = 0; seed < 1024; seed++) {
  const c = makeCase(seed), key = proofCase(c), s = newGame(seed), p = s.proof;
  const files = records(c);
  const real = files.filter(r => r.match);
  assert.equal(real.length, 1);
  assert.equal(files.filter(r => r.access === real[0].access).length,2);
  assert.equal(files.filter(r => r.take === real[0].take).length,2);
  assert.equal(files.filter(r => r.access === real[0].access && r.take === real[0].take).length,1);
  assert.deepEqual([...timeline(key)].sort(), [0,1,2]);
  p.plate = key.offsets.map(offset => 4-offset);
  assert.deepEqual(angles(p,key), [0,0,0]);
  paths.add(key.variant + ":" + key.order.join(""));
  assert.match(key.code, /^1[45][0-5][0-9]$/);
  assert.deepEqual([...key.order].sort(), [0,1,2]);
  assert.ok(key.offsets.every(x => x > 0 && x < 4));
  assert.equal(wind(p, key, key.winds[0]), false);
  p.fitted = true;
  assert.ok(wind(p, key, key.winds[0]));
  assert.equal(wind(p, key, key.winds[0]), false);
  assert.equal(p.winding, 0);
  for (const move of key.winds) {
    for (let j = 0; j < Math.abs(move); j++) assert.ok(wind(p, key, Math.sign(move)));
  }
  assert.ok(p.booth);
  assert.equal(dispositionEnding(s), null);
  p.restored = true;
  for (const action of ["seal","master","cut"]) for (const tail of [false,true]) for (const gave of [true,false]) for (const verified of [false,true]) {
    p.verified = verified;
    p.disposition = action;
    p.tail = tail;
    s.gave = gave;
    const result = dispositionEnding(s);
    assert.ok(resolution(result,key,s).length > 150);
    assert.equal(result === "credits", action === "cut" && gave && !tail && verified);
    outcomes.add(result);
  }
}
assert.equal(paths.size, 12);
assert.deepEqual(outcomes, new Set(["both","sealed","overrun","air","edit","credits"]));
console.log("Print lab: 1,024 cases, both editions, all six tape orders and six additional outcomes OK");
