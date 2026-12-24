// Lunch-league scorebook, separate from the printer's random stream.
// At every saved position X can win, lose, or keep the game a draw.
// Both friends always play to prolong their streak.
import { rng } from "./case.js";

const games = [".OXOXXO..", "X.O.OXXO.", "XXOO...XO", "XXOOX...O"];
const lines = [
  [0,1,2], [3,4,5], [6,7,8], [0,3,6], [1,4,7], [2,5,8], [0,4,8], [2,4,6],
];
export const squares = [
  "Top left", "Top middle", "Top right",
  "Middle left", "Center", "Middle right",
  "Bottom left", "Bottom middle", "Bottom right",
];

export function game436(seed) {
  const random = rng(seed ^ 0xca7c4);
  let grid = games[Math.floor(random() * games.length)];
  const rotate = Math.floor(random() * 4);
  if (random() < .5) grid = [2,1,0,5,4,3,8,7,6].map(i => grid[i]).join("");
  for (let n = 0; n < rotate; n++) grid = [6,3,0,7,4,1,8,5,2].map(i => grid[i]).join("");
  return grid;
}

export function move(grid, i) {
  if (!Number.isInteger(i) || grid[i] !== ".") return "occupied";
  const completes = mark => lines.some(line => line.every(p => p === i || grid[p] === mark));
  return completes("X") ? "win" : completes("O") ? "draw" : "loss";
}

// Return a coordinate in the tabletop's plane. The three sockets are
// actual steel discs. A little more than their radius helps touch input.
export function socket(i) {
  return { x:(i % 3 - 1) * .108, z:(Math.floor(i / 3) - 1) * .108 };
}
export function nearest(x,z) {
  return squares.findIndex((_,i) => {
    const p = socket(i);
    return Math.hypot(x - p.x,z - p.z) <= .048;
  });
}

export function play(s, i) {
  if (s.gameOpen || !s.items.includes("magnet")) return "locked";
  const result = move(game436(s.seed), i);
  if (result === "draw") {
    s.gameOpen = true;
    s.gameMove = i;
  }
  return result;
}

export function canSendGame(s) {
  return s.gameOpen && s.items.includes("challenge") && s.serverIn && !s.proof?.disposition;
}
