// What a player has left out of place, for any room. No page needed, so Node
// can test it and a later update can ask it whether somebody would notice.
//
// Things a player carries are in the save as s.things, only while they are
// away from home:
//   s.things = { mug: "held", key: { x, y, z, yaw, floor }, bar: { in: "pan-left" } }
// A thing that isn't in s.things is where the room keeps it.
//
// A room lists its carried things ({ id, name, home, free }) and its fixtures:
// drawers, doors and lamps the game already remembers in its own way, each
// { id, name, moved(state) }.
export const HELD = "held";

const number = (v) => typeof v === "number" && Number.isFinite(v);
// A saved table of things with anything unknown or broken taken out, so a
// save from another version or an edited one can't lose a thing for good.
export function mend(saved, list, sockets = []) {
  const out = {};
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return out;
  const taken = new Set();
  let held = false;
  for (const { id } of list) {
    const at = saved[id];
    if (at === HELD) {
      if (held) continue;
      held = true;
      out[id] = HELD;
    } else if (at && typeof at === "object") {
      if (typeof at.in === "string") {
        if (taken.has(at.in) || !sockets.some((k) => k.id === at.in)) continue;
        taken.add(at.in);
        out[id] = { in: at.in };
      } else if ([at.x, at.y, at.z, at.yaw].every(number) && Math.abs(at.x) < 200 && Math.abs(at.y) < 40 && Math.abs(at.z) < 200)
        out[id] = { x: at.x, y: at.y, z: at.z, yaw: at.yaw, ...(at.floor ? { floor: true } : {}) };
    }
  }
  return out;
}

// Everything out of place, carried things first. `where` is "hand", "floor",
// "set" (stood in a holder) or "moved"; fixtures are "open".
export function outOfPlace(state, { list = [], sockets = [], fixtures = [] }) {
  const things = state?.things ?? {};
  const out = [];
  for (const thing of list) {
    const at = things[thing.id];
    if (!at) continue;
    const socket = at.in && sockets.find((k) => k.id === at.in);
    // Some places are as good as home: a rock in its own tray.
    if (socket?.right?.(thing.id)) continue;
    out.push({ id: thing.id, name: thing.name, where: at === HELD ? "hand" : at.in ? "set" : at.floor ? "floor" : "moved", place: socket?.name });
  }
  for (const f of fixtures) if (f.moved(state)) out.push({ id: f.id, name: f.name, where: "open" });
  return out;
}

const words = { hand: "in your hand", floor: "on the floor", moved: "not where it was" };
// One line each, for the pause menu.
export function describe(item) {
  const name = item.name.replace(/^the /, "The ").replace(/^a /, "A ");
  if (item.where === "open") return name;
  return name + ", " + (item.where === "set" ? item.place || "in a holder" : words[item.where]);
}
