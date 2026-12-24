// Short verbs for the centre dot, never markers through walls. A desk's
// plaque is public, but its occupant and hidden contents aren't.
import { deskLabel } from "./case.js";

const labels = {
  trophy: "Turn the cup over",
  viewer: "Use slide viewer",
  projection: "Advance the slide",
  papers: "Read the supper notes",
  "roll-book": "Read register",
  bell: "Ring hand bell",
  coathooks: "Inspect coat hooks",
  scarf: "Look at the scarf",
  door: "Try the door",
  piano: "Play piano",
  bench: "Open piano bench",
  board: "Read board",
  chalkboard: "Read board",
  bookcase: "Inspect shelves",
  catalogue: "Search catalogue",
  diary: "Read diary",
  map: "Read map",
  clock: "Inspect clock",
  "photo-secret": "Inspect clock",
  "globe-card": "Read card",
  bulletin: "Read notices",
  photo: "Study photograph",
  window: "Look outside",
  books: "Inspect books",
  "teacher-drawer": "Check drawer",
  "teacher-desk": "Check drawer",
  key: "Pick up key",
  floorboard: "Inspect floorboard",
  records: "Search records",
  gramophone: "Play record",
  boiler: "Inspect boiler",
  flag: "Inspect flag",
  pole: "Take window pole",
  tackle: "Inspect tackle",
  capsule: "Inspect capsule",
  padlock: "Inspect padlock",
  "chimney-attic": "Inspect chimney",
  "bricks-loose": "Examine bricks",
  "attic-ladder": "Inspect ladder",
  ladder: "Inspect ladder",
  initials: "Read carving",
};

export function verb(name, s) {
  if (/^(lid|desk)-\d+$/.test(name)) {
    const k = Number(name.split("-")[1]);
    return (s.lids.includes(k) ? "Search desk " : "Lift lid ") + deskLabel(k);
  }
  if (name.startsWith("shade-")) return s.shades[Number(name.slice(6))] ? "Raise the shade" : "Draw the shade";
  if (name.startsWith("painting-")) return "Study drawing";
  if (name.startsWith("drawer-")) return "Check index drawer";
  if (name.startsWith("radiator-")) return s.items.includes("lemon") && !s.inked ? "Warm blank sheet" : "Inspect radiator";
  switch (name) {
    case "trunk":
    case "trunk-lid":
      return s.trunkOpen ? (s.items.includes("diary") ? "Inspect trunk" : "Read Ruth’s diary") :
        s.items.includes("key") ? "Unlock Ruth’s trunk" : "Inspect trunk";
    case "coat":
      return s.items.includes("torch") ? "Check the pockets" : "Search coat";
    case "satchel":
      return s.bagOpen ? "Read the carbon copy" : "Unbuckle satchel";
    case "map-case":
      return s.map ? "Read map" : "Pull map down";
    case "globe":
    case "globe-top":
      return s.globeOpen ? "Inspect globe" : "Turn globe rings";
    case "bulb":
      return s.bulb ? "Pull the chain (light off)" : "Pull the light chain";
    case "lamp":
      return s.lamp ? "Switch lamp off" : "Switch lamp on";
    case "cart":
      return s.bookcaseOpen && !s.cartMoved ? "Move returns cart" : "Check returns";
    case "hatch":
      return s.pole === "held" && !s.hatchOpen ? "Hook hatch ring" : "Inspect hatch";
    case "trapdoor":
      return s.trapOpen ? "Inspect trapdoor" : "Check lock";
    default:
      return labels[name] || "";
  }
}
