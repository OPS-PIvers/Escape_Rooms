// A legal draw is the only move that opens the table. Derive that move
// independently by playing both friends' best replies to the end.
import assert from "node:assert/strict";
import { game436, move, play, socket, nearest, canSendGame } from "./assets/js/media/draw.js";
import { newGame, makeCase } from "./assets/js/media/case.js";
import { endingOf, documents, secretsList } from "./assets/js/media/story.js";

const lines = ["012","345","678","036","147","258","048","246"];
const win = (b,mark) => lines.some(line => [...line].every(p => b[p] === mark));
function minimax(b, player) {
  if (win(b,"X")) return 1;
  if (win(b,"O")) return -1;
  if (!b.includes(".")) return 0;
  const trials = b.flatMap((mark,i) => mark === "." ? [minimax(b.with(i,player),player==="X"?"O":"X")] : []);
  return (player==="X"?Math.max:Math.min)(...trials);
}

const boards = new Set(), moves = new Set();
for (let seed=0; seed<2048; seed++) {
  const grid = game436(seed);
  assert.equal(grid,game436(seed));
  const marks = [...grid];
  assert.equal(marks.filter(m=>m==="X").length,3);
  assert.equal(marks.filter(m=>m==="O").length,3);
  assert.ok(!win(grid,"X") && !win(grid,"O"));
  const cells = marks.flatMap((m,i) => m === "." ? [i] : []);
  assert.equal(cells.length,3);
  const byResult = cells.map(i => minimax(marks.with(i,"X"),"O"));
  assert.deepEqual([...byResult].sort(),[-1,0,1]);
  const [loss,draw,take] = [-1,0,1].map(score => cells[byResult.indexOf(score)]);
  assert.ok(win(marks.with(draw,"O"),"O"));
  assert.ok(win(marks.with(take,"X"),"X"));
  boards.add(grid);
  moves.add(draw);
  const s = newGame(seed);
  assert.equal(play(s,draw),"locked");
  s.items.push("magnet");
  assert.equal(play(s,loss),"loss");
  assert.equal(play(s,take),"win");
  for (const bad of [9,null,"4",-1,NaN,Infinity,.8,grid.indexOf("X")]) {
    assert.equal(move(grid,bad),"occupied");
    assert.equal(play(s,bad),"occupied");
  }
  assert.ok(!s.gameOpen && s.gameMove===-1);
  assert.equal(play(s,draw),"draw");
  assert.ok(s.gameOpen && s.gameMove===draw);
  assert.equal(play(s,draw),"locked");
  s.blamed = "2006";
  s.forK = "varga";
  s.leftGame = true;
  assert.equal(endingOf(s),"closed");
  s.items.push("challenge");
  assert.equal(endingOf(s),"closed");
  s.serverIn = true;
  assert.ok(canSendGame(s));
  assert.equal(endingOf(s),"draw");
  assert.equal(endingOf({...s,blamed:"theo"}),"wrong");
  assert.equal(endingOf({...s,gave:true}),"twenty");
  s.proof.disposition = "seal";
  s.proof.restored = true;
  assert.equal(endingOf(s),"sealed");
  assert.ok(!canSendGame(s));
  const docs = documents(makeCase(seed),s);
  assert.ok(docs.challenge && docs.magnet);
}
assert.equal(boards.size,32);
assert.deepEqual([...moves].sort(),[0,1,2,3,5,6,7,8]);
for (let i=0; i<9; i++) {
  const {x,z} = socket(i);
  assert.equal(nearest(x+.032,z),i);
  assert.equal(nearest(x,z-.03),i);
  assert.equal(nearest(x+.054,z),-1);
}
assert.equal(nearest(-.222,.108),-1);
assert.equal(secretsList.filter(([k]) => k==="game").length,1);
console.log("Game 436:",boards.size,"legal positions, all eight blocking squares, signed report and recording choices OK");
