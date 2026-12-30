// The five baked rooms as empty stages for missions made in the Room Maker.
// Each room keeps its own view, light, sound and moving parts. Only its story
// is left out: the letters and keys of the built-in mission are put away.
//
//   spots    the objects a teacher can hide something in
//     hit      the meshes that count as this object, by name
//     where    narrows a hit on a merged mesh, from the point that was hit
//     open     moves the object: a drawer slides, a lid lifts, a door swings
//     area     the part of the room it stands in
//   areas    the parts of the room, and the door that closes each one off
//   chain    the objects a mission made from a quiz fills, round by round
//   paint    the colour of painted words, where the walls are too pale for red
//   facts, walls   what students can read there, and where words can be painted
//              (sights.js)
//
// Where to stand for each spot, and where to look, is in spots.js. It is
// measured from the rooms themselves by tools/maker_spots.cjs.
import { SEATS } from "./spots.js";
import { SIGHTS } from "./sights.js";

const toggle = (list, id, on) => {
  const i = list.indexOf(id);
  if (on && i < 0) list.push(id);
  if (!on && i >= 0) list.splice(i, 1);
};
const flag = (key) => (s, on) => (s[key] = on);
const within = (x0, x1, z0, z1) => (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;

export const STAGES = {
  "archive.html": {
    name: "Shipping office",
    place: "A 1930s office, its corridor and a quay by the water",
    picture: "assets/archive/desk.webp",
    accent: "#e2b562",
    page: "archive.html",
    cues: { unlock: "unlock", wrong: "dial", click: "dial", open: "drawer" },
    areas: {
      main: { name: "Office" },
      hall: { name: "Corridor", door: "office-door" },
      quay: { name: "Quay", door: "gate" },
    },
    area: (p) => (p.z > 10.2 ? "quay" : p.z > 3.15 ? "hall" : "main"),
    spots: [
      { id: "phone", name: "Telephone", hit: /^(phone|receiver)$/ },
      { id: "ledger", name: "Desk ledger", hit: /^ledger$/ },
      { id: "daybooks", name: "Stack of books", hit: /^(daybooks|stamp)$/ },
      { id: "calendar", name: "Desk calendar", hit: /^calendar$/ },
      { id: "newspaper", name: "Newspaper", hit: /^newspaper$/ },
      { id: "cup", name: "Teacup", hit: /^(cup|saucer)$/ },
      { id: "photo", name: "Framed photograph", hit: /^photo$/ },
      { id: "lamp", name: "Desk lamp", hit: /^lamp$/, open: flag("lamp"), on: true },
      ...[
        ["desk-1-0", "Top drawer, telephone side"],
        ["desk-1-1", "Middle drawer, telephone side"],
        ["desk-1-2", "Bottom drawer, telephone side"],
        ["desk-0-0", "Top drawer, lamp side"],
        ["desk-0-1", "Middle drawer, lamp side"],
        ["desk-0-2", "Bottom drawer, lamp side"],
      ].map(([id, name]) => ({ id, name, hit: new RegExp("^" + id + "$"), open: (s, on) => toggle(s.drawers, id, on), one: "desk" })),
      { id: "safe", name: "Safe", hit: /^(safe|lock|safe-door|old-register|gate-key)$/, open: flag("safeOpen"), lock: true },
      { id: "painting", name: "Painting of the ship", hit: /^painting$/ },
      { id: "clock", name: "Longcase clock", hit: /^(clock|hour|minute|pendulum|clock-hatch|office-key)$/, open: flag("clockOpen") },
      { id: "sideboard", name: "Sideboard cupboard", hit: /^(sideboard|sideboard-door-\d|cupboard|times|watch)$/, open: flag("cupboardOpen") },
      { id: "directory", name: "Notice by the door", hit: /^directory$/ },
      { id: "coat", name: "Coat stand", hit: /^coat$/ },
      { id: "parcels", name: "File boxes", hit: /^parcels$/ },
      { id: "trunk", name: "Travelling case", hit: /^(trunk|trunk-lid|lining|register|claim)$/, open: flag("trunkOpen"), lock: true },
      { id: "cabinet", name: "Card cabinet", hit: /^(cabinet|file-\d+|cards-\d+)$/, open: (s, on) => toggle(s.drawers, "file-600", on) },
      { id: "map", name: "Wall map", hit: /^map$/ },
      { id: "logs", name: "Bookcase by the ladder", hit: /^(west-case|ladder|logs|binoculars)$/ },
      { id: "ship", name: "Model ship", hit: /^ship$/ },
      { id: "palm", name: "Potted palm", hit: /^palm$/ },
      { id: "office-door", name: "Office door", hit: /^(office-door|exit-frame)$/, open: flag("officeOpen"), door: "hall" },
      { id: "gallery", name: "Printed notices", hit: /^gallery$/, area: "hall" },
      { id: "orders", name: "Ship board", hit: /^orders$/, area: "hall" },
      { id: "chart", name: "Sea chart", hit: /^chart$/, area: "hall" },
      { id: "sight", name: "Brass sight", hit: /^sight$/, area: "hall" },
      { id: "switchboard", name: "Switchboard", hit: /^switchboard$/, area: "hall" },
      { id: "dispatch", name: "Dispatch papers", hit: /^dispatch$/, area: "hall" },
      { id: "gate", name: "Quay door", hit: /^gate$/, open: flag("gateOpen"), area: "hall", door: "quay" },
      { id: "freight", name: "Crates", hit: /^freight$/, area: "quay" },
      { id: "brazier", name: "Brazier", hit: /^brazier$/, area: "quay" },
      { id: "tide", name: "Tide board", hit: /^(tide|berths)$/, area: "quay" },
      { id: "bell", name: "Signal bell", hit: /^bell$/, area: "quay" },
    ],
    chain: [
      { places: ["newspaper", "phone", "calendar", "ledger", "map"], lock: "office-door" },
      { places: ["orders", "chart", "gallery", "switchboard", "sight"], lock: "gate" },
      { places: ["freight", "brazier", "tide"], lock: "bell" },
    ],
    async load(hooks) {
      const [{ createView }, story, sound] = await Promise.all([import("../archiveView.js"), import("../archiveCase.js"), import("../archiveSound.js")]);
      const view = await createView(hooks);
      const c = story.makeCase(7);
      const walk = await import("../archiveWalk.js");
      return {
        view,
        sound,
        step: (p, dx, dz) => walk.walk(p, dx, dz, view.pose, new Map()),
        fresh() {
          const s = story.newGame(7);
          s.seen = ["letter"];
          s.items = ["receipt", "passes", "telegram", "winder", "spools", "repair", "office-key", "register", "gate-key"];
          return [s, c];
        },
      };
    },
  },

  "lesson.html": {
    name: "Old schoolroom",
    place: "A one-room school in the 1950s with a hidden library",
    picture: "assets/lesson/cover.webp",
    accent: "#e6b566",
    page: "lesson.html",
    cues: { unlock: "open", wrong: "locked", click: "click", open: "lid" },
    areas: {
      main: { name: "Classroom" },
      library: { name: "Library", door: "bookcase" },
    },
    area: (p) => (p.x < -3.85 ? "library" : "main"),
    spots: [
      { id: "chalkboard", name: "Chalkboard", hit: /^(chalkboard|chalk|map-case)$/ },
      { id: "teacher-drawer", name: "Teacher’s desk drawer", hit: /^teacher-d/, open: flag("drawerOpen") },
      { id: "roll-book", name: "Roll book", hit: /^roll-book$/ },
      { id: "papers", name: "Papers on the desk", hit: /^papers$/ },
      { id: "apple", name: "Apple", hit: /^apple$/ },
      { id: "pencils", name: "Pot of pencils", hit: /^pencils$/ },
      { id: "bell", name: "Hand bell", hit: /^bell$/ },
      { id: "basket", name: "Wastebasket", hit: /^basket$/ },
      { id: "globe", name: "Globe", hit: /^globe/, open: flag("globeOpen") },
      { id: "cart", name: "Book cart", hit: /^(cart|padlock)$/ },
      ...[
        [0, "Back desk, piano side"],
        [3, "Back desk, window side"],
        [5, "Third-row desk, piano side"],
        [6, "Third-row desk, window side"],
        [8, "Second-row desk by the aisle"],
        [12, "Front desk, piano side"],
        [15, "Front desk, window side"],
      ].map(([k, name]) => ({ id: "desk-" + k, name, hit: new RegExp("^(desk|lid)-" + k + "$"), open: (s, on) => toggle(s.lids, k, on) })),
      { id: "rules", name: "Class rules", hit: /^rules$/ },
      { id: "times", name: "Times tables", hit: /^times$/ },
      { id: "satchel", name: "Leather satchel", hit: /^satchel$/, open: flag("bagOpen") },
      { id: "coat", name: "Winter coat", hit: /^(coat|scarf)$/ },
      { id: "bulletin", name: "Bulletin board", hit: /^bulletin$/ },
      { id: "calendar", name: "Wall calendar", hit: /^calendar$/ },
      { id: "sharpener", name: "Pencil sharpener", hit: /^sharpener$/ },
      { id: "piano", name: "Piano", hit: /^(piano|bench|viewer)$/ },
      { id: "photo", name: "Class photograph", hit: /^photo$/ },
      { id: "honour", name: "Spelling champions board", hit: /^honour$/ },
      { id: "door", name: "Classroom door", hit: /^door$/ },
      { id: "bookcase", name: "Bookcase", hit: /^bookcase/, open: flag("bookcaseOpen"), door: "library", lock: true },
      { id: "catalogue", name: "Card catalog", hit: /^(catalogue|drawer-\d+)$/, open: (s, on) => toggle(s.drawers, 5, on), area: "library" },
      { id: "table", name: "Reading table", hit: /^(table|table-chairs)$/, area: "library" },
      { id: "shelves", name: "Library shelves", hit: /^shelves$/, area: "library" },
      { id: "ladder", name: "Library ladder", hit: /^ladder$/, area: "library" },
    ],
    chain: [
      { places: ["roll-book", "globe", "piano", "bulletin", "satchel"], lock: "bookcase" },
      { places: ["catalogue", "table", "shelves", "ladder"], lock: "teacher-drawer" },
      { places: ["desk-8", "honour", "calendar", "coat", "photo"], lock: "door" },
    ],
    async load(hooks) {
      const [{ createView }, story, sound, walk] = await Promise.all([import("../lesson/view.js"), import("../lesson/case.js"), import("../lesson/sound.js"), import("../lesson/walk.js")]);
      const view = await createView(hooks);
      const c = story.makeCase(7);
      return {
        view,
        sound,
        step: (p, dx, dz) => walk.walk(p, dx, dz, view.pose),
        fresh: () => [story.newGame(7), c],
      };
    },
  },

  "media.html": {
    name: "School media center",
    place: "A modern library with a staff office, a print lab and a study room",
    picture: "assets/media/cover.webp",
    accent: "#ffd079",
    paint: 0x0e6b55,
    page: "media.html",
    cues: { unlock: "open", wrong: "locked", click: "click", open: "drawer" },
    areas: {
      main: { name: "Main floor" },
      office: { name: "Staff office", door: "door-office" },
      lab: { name: "Print lab", door: "lab-door" },
      study: { name: "Study Room A", door: "door-a" },
    },
    area: (p) => (p.x > -5.7 ? "main" : p.z > -5.72 && p.z < -1.3 ? "office" : p.z > 1.95 && p.z < 5.75 ? "lab" : p.z > 8.65 && p.z < 11.2 ? "study" : "main"),
    spots: [
      { id: "copier", name: "Copier", hit: /^(copier|copier-screen|copier:.*|tray)$/ },
      { id: "reams", name: "Shelf of printer paper", hit: /^reams$/ },
      { id: "bin", name: "Trash can", hit: /^bin$/ },
      { id: "computer", name: "Catalog computer", hit: /^computer$/ },
      { id: "drawer", name: "Front desk drawer", hit: /^(drawer|tin-lid)$/, open: flag("drawerOpen") },
      { id: "phone", name: "Front desk phone", hit: /^phone$/ },
      { id: "book-tub", name: "Tub of books", hit: /^book-tub$/ },
      { id: "holds-truck", name: "Wooden book truck", hit: /^holds-truck$/ },
      { id: "book-bin", name: "Book return bin", hit: /^(book-bin|returns)$/ },
      { id: "range", name: "Rolling shelves", hit: /^(range-\d|history-\d+)$/ },
      { id: "cart", name: "Laptop cart", hit: /^(chromebooks|cart-lock|cart-door-[lr])$/, open: flag("cartOpen"), lock: true },
      { id: "clipboard", name: "Clipboard on the cart", hit: /^clipboard$/ },
      { id: "clock", name: "Wall clock", hit: /^clock$/ },
      { id: "display", name: "Classroom screen", hit: /^display$/ },
      { id: "lectern", name: "Lectern", hit: /^lectern$/ },
      { id: "shelf-fiction", name: "Fiction shelf", hit: /^(shelf-fiction|novel-lighthouse)$/ },
      { id: "puzzle-table", name: "Jigsaw table", hit: /^(puzzle-table|jigsaw-lid|jigsaw-liner|jigsaw.*)$/ },
      { id: "games", name: "Board game shelf", hit: /^(games|wordsmith|wordsmith-lid)$/ },
      { id: "game-chest", name: "Storage ottoman", hit: /^(game-chest|game-lid|game-pieces|game-pad)$/, open: flag("gameOpen") },
      { id: "sofa", name: "Blue sofa", hit: /^sofa$/ },
      { id: "lounge", name: "Lounge table", hit: /^lounge-table-1$/ },
      { id: "yearbooks", name: "Yearbook shelf", hit: /^(yearbook-\d+|shelf-[0-3])$/, where: (p) => p.z > 9 },
      { id: "exit-door", name: "Emergency exit", hit: /^exit-door$/ },
      { id: "door-l", name: "Main doors", hit: /^door-[lr]$/ },
      { id: "door-office", name: "Staff office door", hit: /^door-office$/, open: flag("officeOpen"), door: "office" },
      { id: "lab-door", name: "Print lab door", hit: /^(lab-door|lab-lock)$/, open: (s, on) => (s.proof.open = on), door: "lab" },
      { id: "door-a", name: "Study room door", hit: /^(door-a|keypad.*)$/, open: flag("studyOpen"), door: "study" },
      { id: "office-desk", name: "Office desk", hit: /^(office-desk|office-monitors|office-papers|office-phone)$/, area: "office" },
      { id: "office-notes", name: "Office pinboard", hit: /^(office-notes|office-quixote)$/, area: "office" },
      { id: "office-drawer", name: "Office drawer", hit: /^office-drawer-\d$/, open: (s, on) => (s.office.drawers[0] = on), area: "office" },
      { id: "lab-bench", name: "Workbench", hit: /^(lab-bench|lab-proof)$/, area: "lab" },
      { id: "lab-files", name: "Flat file drawers", hit: /^(lab-file-\d|lab-flat-file|lab-trimmer|lab-arm)$/, where: (p) => p.x < -5.5, open: (s, on) => (s.proof.file = on ? 3 : 0), area: "lab" },
      { id: "study-table", name: "Study room table", hit: /^(study-a|laptop|theo-papers)$/, area: "study" },
    ],
    chain: [
      { places: ["copier", "holds-truck", "puzzle-table", "clipboard", "lectern"], lock: "lab-door" },
      { places: ["lab-bench", "lab-files", "display", "games"], lock: "door-office" },
      { places: ["office-desk", "office-notes", "office-drawer", "shelf-fiction", "phone"], lock: "exit-door" },
    ],
    async load(hooks) {
      const [{ createView }, story, sound, walk] = await Promise.all([import("../media/view.js"), import("../media/case.js"), import("../media/sound.js"), import("../media/walk.js")]);
      const view = await createView(hooks);
      const c = story.makeCase(7);
      return {
        view,
        sound,
        step: (p, dx, dz) => walk.walk(p, dx, dz, view.pose),
        fresh: () => [story.newGame(7), c],
      };
    },
  },

  "science_lab.html": {
    name: "Coastal laboratory",
    place: "A 1970s research station in a storm, with a lamp room",
    picture: "assets/afterlight/bench.webp",
    accent: "#7fd8cf",
    page: "science_lab.html",
    cues: { unlock: "drop", wrong: "error", click: "click", open: "drawer", end: "success", foot: "step" },
    areas: {
      main: { name: "Laboratory" },
      lamp: { name: "Lamp room", door: "door" },
      deck: { name: "Outer deck", door: "exit" },
    },
    area: (p) => (p.z > 7.55 ? "deck" : p.z > 3.48 ? "lamp" : "main"),
    spots: [
      { id: "brief", name: "Clipboard", hit: /^(brief|pencil)$/ },
      { id: "scope", name: "Microscope", hit: /^(scope|mov-focus|mov-slide)$/ },
      { id: "rack", name: "Test tube rack", hit: /^(rack|glassware|filter\d)$/ },
      { id: "bath", name: "Glass bath", hit: /^(bath|feed\d)$/ },
      { id: "tasklight", name: "Angle lamp", hit: /^tasklight$/ },
      { id: "tray", name: "Bench drawer", hit: /^(mov-tray|mov-film)$/, open: flag("tray") },
      { id: "telescope", name: "Telescope", hit: /^(telescope|mov-shades)$/ },
      { id: "tide", name: "Tide recorder", hit: /^(tide|tidebase|rolls)$/ },
      { id: "radio", name: "Radio", hit: /^(radio|mov-tune)$/ },
      { id: "tape", name: "Tape recorder", hit: /^tape$/ },
      { id: "schedule", name: "Radio chart", hit: /^schedule$/ },
      { id: "clock", name: "Station clock", hit: /^clock$/ },
      { id: "telephone", name: "Telephone", hit: /^(telephone|receiver)$/ },
      { id: "headset", name: "Headphones", hit: /^headset$/ },
      { id: "chart", name: "Sea chart", hit: /^chart$/ },
      { id: "locker", name: "Locker", hit: /^(lockers|mov-locker|mov-photo|mov-reel|wheel\d)$/, open: flag("locker"), lock: true },
      { id: "oilskins", name: "Yellow raincoat", hit: /^oilskins$/ },
      { id: "keypress", name: "Key cabinet", hit: /^(keypress|mov-crank|mov-trialkey|mov-seal.*|register)$/ },
      { id: "notice", name: "Notice board", hit: /^notice$/ },
      { id: "lifering", name: "Life ring", hit: /^lifering$/ },
      { id: "polar", name: "Lens viewer", hit: /^(polar|polarlamp|mov-ring|mov-held)$/ },
      { id: "optics", name: "Control panel", hit: /^(optics|mirror\d|insert)$/ },
      ...[..."ABCDEF"].map((k, i) => ({ id: "drawer-" + k, name: "Drawer " + k, hit: new RegExp("^mov-(glass)?" + k + "$"), open: (s, on) => (s.drawer = on ? i : s.drawer === i ? -1 : s.drawer), one: "cabinet" })),
      { id: "index", name: "Drawer index", hit: /^index$/ },
      { id: "wash", name: "Sink", hit: /^wash$/ },
      { id: "door", name: "Lamp room door", hit: /^(door|mov-door.*)$/, open: flag("aligned"), door: "lamp" },
      { id: "viewer", name: "Light table", hit: /^(viewer|gel\d|frame\d)$/, area: "lamp" },
      { id: "signal", name: "Signal lamp", hit: /^(signal|fresnel)$/, area: "lamp" },
      { id: "report", name: "Wire machine", hit: /^(report|wirebase)$/, area: "lamp" },
      { id: "bell", name: "Fog bell", hit: /^bell$/, area: "lamp" },
      { id: "exit", name: "Outer door", hit: /^(exit|mov-exit.*)$/, open: (s, on) => (s.signal = on ? "beam" : null), area: "lamp", door: "deck" },
    ],
    chain: [
      { places: ["brief", "scope", "radio", "chart", "tide"], lock: "locker" },
      { places: ["telescope", "rack", "oilskins", "notice", "optics"], lock: "door" },
      { places: ["viewer", "report", "signal", "bell"], lock: "exit" },
    ],
    load: async (hooks) => (await import("./lab.js")).load(hooks),
  },

  "second_copy.html": {
    // The map is where the story starts. The room itself opens on the empty case.
    start: "wing-map",
    name: "History museum",
    place: "A museum hall with galleries, a rotunda and a storage room",
    picture: "assets/second_copy/cover.webp",
    accent: "#efc56f",
    page: "second_copy.html",
    paint: 0x1a52b4,
    cues: { unlock: "open", wrong: "locked", click: "click", open: "drawer" },
    areas: {
      main: { name: "Museum" },
      storage: { name: "Storage room", door: "store-door" },
    },
    area: (p) => (p.z < -37.5 ? "storage" : "main"),
    // Gallery IV, on the U.S.–Dakota War, takes no puzzles.
    spots: [
      { id: "case", name: "Glass document case", hit: /^(case|case-drawer|case-note|stanchions)$/, open: flag("caseOpen") },
      { id: "case-card", name: "Card by the document case", hit: /^case-card$/ },
      { id: "map-table", name: "Map table", hit: /^(map-table|map-drawer)$/, open: flag("mapOpen") },
      { id: "plate-rack", name: "Rack of map plates", hit: /^plate-rack$/ },
      { id: "convention-model", name: "Model building", hit: /^convention-model$/ },
      { id: "delegate-desk", name: "Writing desk", hit: /^(delegate-desk|delegate-chair)$/ },
      { id: "wing-map", name: "Museum map", hit: /^wing-map$/ },
      { id: "guide-rack", name: "Rack of leaflets", hit: /^guide-rack$/ },
      { id: "fire-doors", name: "Front doors", hit: /^fire-doors$/ },
      { id: "wet-floor", name: "Wet floor sign", hit: /^(wet-floor|floor-slip)$/ },
      { id: "hall-bench", name: "Hall bench", hit: /^hall-bench-7$/ },
      { id: "hall-case", name: "Hall display case", hit: /^(hall-case|work-order)$/ },
      { id: "strongbox", name: "Strongbox", hit: /^strongbox/, open: flag("boxOpen"), lock: true },
      { id: "counter", name: "Trading post counter", hit: /^(counter|counter-goods|ledger|ledger-card)$/ },
      { id: "fort-model", name: "Model fort", hit: /^fort-model$/ },
      { id: "guest-book", name: "Guest book", hit: /^guest-book$/ },
      { id: "capitol", name: "Model capitol", hit: /^capitol-case$/ },
      { id: "log-desk", name: "Radio station desk", hit: /^(log-desk|log-drawer|log-chair)$/, open: flag("logOpen") },
      { id: "radio", name: "Old radio", hit: /^(radio|radio-dial)$/ },
      { id: "tv", name: "Old television", hit: /^(tv|tv-screen|tv-knob)$/ },
      { id: "beanbag", name: "Beanbag", hit: /^den-beanbag$/ },
      { id: "trunks", name: "Travel trunks", hit: /^trunk-\d$/ },
      { id: "mail", name: "Mail drawer", hit: /^(rail-map|mail-drawer|map-lamp)$/, open: flag("mailOpen") },
      { id: "mill", name: "Flour mill model", hit: /^mill-case$/ },
      { id: "mine-car", name: "Mine cart", hit: /^mine-car$/ },
      { id: "ore", name: "Iron ore case", hit: /^ore-case$/ },
      { id: "log-pile", name: "Pile of logs", hit: /^(log-pile|crosscut-saw)$/ },
      { id: "rotunda-bench", name: "Rotunda bench", hit: /^(rotunda-bench|tray)$/ },
      { id: "store-door", name: "Storage room door", hit: /^(store-door|keypad)$/, open: flag("storeOpen"), door: "storage" },
      { id: "cart", name: "Museum cart", hit: /^(cart|folder-left|folder-right|rotation-card)$/, area: "storage" },
      { id: "crates", name: "Wooden crates", hit: /^crates$/, area: "storage" },
      { id: "worktop", name: "Storage worktop", hit: /^(worktop|notepad)$/, area: "storage" },
      { id: "flat-file", name: "Flat file cabinet", hit: /^flat-file$/, area: "storage" },
      { id: "wall-phone", name: "Wall phone", hit: /^(phone|phone-shelf)$/, area: "storage" },
      { id: "stair-door", name: "Exit door", hit: /^exit-door$/, area: "storage" },
    ],
    chain: [
      { places: ["case-card", "map-table", "delegate-desk", "convention-model", "guest-book"], lock: "strongbox" },
      { places: ["counter", "radio", "log-desk", "trunks", "mill"], lock: "store-door" },
      { places: ["cart", "crates", "worktop", "flat-file"], lock: "stair-door" },
    ],
    async load(hooks) {
      const [{ createView }, story, sound, walk] = await Promise.all([import("../second_copy/view.js"), import("../second_copy/case.js"), import("../second_copy/sound.js"), import("../second_copy/walk.js")]);
      const view = await createView(hooks);
      const c = story.makeCase(7);
      return {
        view,
        sound,
        step: (p, dx, dz) => walk.walk(p, dx, dz, view.pose),
        fresh: () => [story.newGame(7, "whole"), c],
      };
    },
  },
};

for (const [page, stage] of Object.entries(STAGES)) {
  Object.assign(stage, SIGHTS[page]);
  for (const spot of stage.spots) {
    spot.area ??= "main";
    Object.assign(spot, SEATS[page]?.[spot.id]);
  }
}
export const spotOf = (stage, id) => stage.spots.find((spot) => spot.id === id);
// Which object a mesh belongs to, or nothing for walls and furniture.
export const spotAt = (stage, name, point) => stage.spots.find((spot) => spot.hit.test(name) && (!spot.where || spot.where(point)));
// The doors between the start and an area, first to last.
export function doorsTo(stage, area) {
  const list = [];
  for (let a = area; stage.areas[a]?.door; ) {
    const door = spotOf(stage, stage.areas[a].door);
    list.unshift(door);
    a = door.area;
  }
  return list;
}
