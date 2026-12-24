import assert from "node:assert/strict";
import { makeCase, newGame } from "./assets/js/media/case.js";
import { proofCase, wind, dispositionEnding, records, timeline, angles, resolution } from "./assets/js/media/proof.js";
import { cardKey, cutCopy, emblems, dairySlip, grille, messageRows, windowWords } from "./assets/js/media/postcard.js";
import { endingOf, endings } from "./assets/js/media/story.js";

const paths = new Set(), outcomes = new Set();
const pairs = new Set(), drawers = new Set(), offsets = new Set();
const stories = new Set();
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
  const card = cardKey(seed);
  const [hat, bell] = card.marks;
  pairs.add(card.marks.join());
  drawers.add(card.drawer);
  offsets.add(card.position);
  assert.equal(key.drawer, card.drawer);
  assert.ok(card.drawer >= 1 && card.drawer <= 7);
  assert.ok(hat !== bell);
  assert.ok(dairySlip(seed).includes(emblems[hat]) && dairySlip(seed).includes(emblems[bell]));
  assert.equal(cutCopy(p,card,hat),false);
  p.stock = true;
  assert.ok(cutCopy(p,card,hat));
  assert.equal(cutCopy(p,card,hat),false);
  assert.equal(p.cuts,0);
  assert.equal(p.scraps,1);
  assert.ok(cutCopy(p,card,hat));
  assert.ok(cutCopy(p,card,bell));
  assert.equal(cutCopy(p,card,bell),false);
  assert.equal(p.cuts,2);
  for (let i=0;i<4;i++) {
    const words = windowWords(seed,key.variant,i);
    const visible = Array.from(grille(seed,key.variant,i).matchAll(/class="window">([^<]+)</g), m=>m[1]);
    assert.deepEqual(visible,words);
    assert.equal(words[0] === "JESS" && words[6] === "— KAY", card.position === i);
    if (i === card.position) assert.deepEqual(words, messageRows(key.variant));
  }
  s.blamed = "2006";
  s.forK = "varga";
  s.gave = s.gaveReply = true;
  assert.equal(endingOf(s),"twenty","an untraced reply cannot be returned");
  p.reply = true;
  assert.equal(endingOf(s),"waiting");
  stories.add(endingOf(s));
  assert.ok(resolution("waiting",key,s).includes("Saturday"));
  p.restored = true;
  for (const action of ["seal","master","cut"]) for (const tail of [false,true]) for (const gave of [true,false]) for (const verified of [false,true]) {
    p.verified = verified;
    p.disposition = action;
    p.tail = tail;
    s.gave = gave;
    const result = dispositionEnding(s);
    assert.ok(resolution(result,key,s).length > 150);
    assert.equal(result === "credits", action === "cut" && gave && !tail && verified);
    for (const pair of [true,false]) {
      s.gaveReply = pair;
      const final = endingOf(s);
      stories.add(final);
      assert.equal(final, pair && result === "credits" ? "live" : pair && result === "both" ? "waiting" : result);
      assert.ok(resolution(final,key,s).length > 150);
      s.blamed = "theo";
      assert.equal(endingOf(s),"wrong","finding a tape or slip cannot bypass the source question");
      s.blamed = "2006";
    }
    outcomes.add(result);
  }
}
assert.equal(paths.size, 12);
assert.deepEqual(outcomes, new Set(["both","sealed","overrun","air","edit","credits"]));
assert.equal(drawers.size, 7);
assert.equal(offsets.size, 4);
assert.equal(pairs.size, 20);
assert.deepEqual(stories, new Set([...outcomes,"waiting","live"]));
assert.deepEqual(new Set(endings.map(([id])=>id)), new Set([...stories,"wrong","sender","closed","twenty","bell","draw"]));
console.log("Print lab: 1,024 cases, two editions, six tape orders, seven drawers, twenty stamp pairs and eight additional outcomes OK");
