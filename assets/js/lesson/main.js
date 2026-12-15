// The Last Lesson: game state, puzzles and the page around the room.
import { createView } from "./view.js";
import { makeCase, newGame, readGame, saveGame, deskLabel } from "./case.js";
import { documents, catalogue, keepsake, looks, trail, secretsList, itemNames, esc } from "./story.js";
import { sound, toggleSound, startSound, NOTES } from "./sound.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
const HERE = "Pine Hollow School &nbsp;•&nbsp; 1957";
let room,
  s,
  c,
  docs,
  timer,
  basicsTimer,
  finish = false;
const saved = readGame();

function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), 3800);
}
function action(text, fn) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  article.append(b);
  return b;
}
function show(title, html = "", style = "", eyebrow = HERE) {
  room?.settle();
  dialog.className = style;
  dialog.onkeydown = null;
  article.innerHTML = "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
  $("#close").hidden = finish;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dismiss() {
  if (!finish) dialog.close();
}
$("#close").onclick = dismiss;
dialog.addEventListener("cancel", (e) => {
  if (finish) e.preventDefault();
});
dialog.addEventListener("close", () => {
  save();
  room?.mark();
});
function learn(id) {
  if (!s.seen.includes(id)) s.seen.push(id);
  save();
}
function take(id, quiet = false) {
  if (s.items.includes(id)) return;
  s.items.push(id);
  sound("take");
  save();
  if (!quiet) toast(itemNames[id] + " added to your bag.");
}
function secret(id) {
  if (s.seen.includes("secret:" + id)) return;
  learn("secret:" + id);
  sound("chime");
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  toast("Secret found · " + found + " of " + secretsList.length);
}

// ---- The notebook --------------------------------------------------------
function entry(key) {
  if (docs[key]) return docs[key];
  if (key.startsWith("drawer-")) return catalogue(c, Number(key.slice(7)));
  if (key.startsWith("desk-")) {
    const k = Number(key.slice(5));
    return keepsake(c.contents[k], k, false);
  }
  if (key.startsWith("look:")) {
    const v = looks(c, s)[key.slice(5)];
    return v && [v[0], v[1], "paper look", HERE];
  }
  return null;
}
function pin(key) {
  const noted = () => s.notebook.includes(key);
  const label = () => (noted() ? "In notebook ✓" : "Add to notebook");
  const b = action(label(), () => {
    if (noted()) s.notebook = s.notebook.filter((k) => k !== key);
    else {
      s.notebook.push(key);
      sound("paper");
    }
    save();
    b.textContent = label();
    b.setAttribute("aria-pressed", String(noted()));
  });
  b.className = "pin";
  b.setAttribute("aria-pressed", String(noted()));
  return b;
}
function refresh() {
  docs = documents(c, s);
}
function read(id, after) {
  refresh();
  learn(id);
  sound("paper");
  show(...docs[id]);
  pin(id);
  action(after ? after[0] : "Put away", after ? after[1] : dismiss);
}
function look(id) {
  const v = looks(c, s)[id];
  if (!v) return;
  show(v[0], v[1], "paper look");
  pin("look:" + id);
  action("Done", dismiss);
}

// ---- Puzzles -------------------------------------------------------------
// The globe's two brass rings set latitude and longitude in tens of degrees.
const latText = (v) => (v === 0 ? "0° (Equator)" : Math.abs(v) + "° " + (v > 0 ? "N" : "S"));
const lonText = (v) => (v === 0 || v === 180 ? v + "°" : Math.abs(v) + "° " + (v > 0 ? "E" : "W"));
function globe() {
  if (s.globeOpen) {
    if (!s.items.includes("card")) {
      take("card", true);
      return read("card");
    }
    show("The globe", "<p>The top half of the globe stands open on its hinge. It’s empty now.</p>", "paper look");
    return action("Done", dismiss);
  }
  if (!s.globe) s.globe = [0, 0];
  const paint = () => {
    $("#lat").textContent = latText(s.globe[0]);
    $("#lon").textContent = lonText(s.globe[1]);
  };
  show(
    "The old globe",
    '<p>A schoolroom globe on an oak stand. Two brass rings circle it, each stamped in tens of degrees, and a small catch sits on the Equator. Something rattles inside when you nudge it.</p><div class="dials"><div class="dial"><span>Latitude ring</span><div class="turn"><button data-d="lat:-10" aria-label="Turn south">◀</button><b id="lat" aria-live="polite"></b><button data-d="lat:10" aria-label="Turn north">▶</button></div></div><div class="dial"><span>Longitude ring</span><div class="turn"><button data-d="lon:-10" aria-label="Turn west">◀</button><b id="lon" aria-live="polite"></b><button data-d="lon:10" aria-label="Turn east">▶</button></div></div></div>',
    "puzzle globe-dialog",
    "Room 4",
  );
  for (const b of article.querySelectorAll("[data-d]"))
    b.onclick = () => {
      const [which, by] = b.dataset.d.split(":");
      const n = Number(by);
      if (which === "lat") s.globe[0] = Math.max(-80, Math.min(80, s.globe[0] + n));
      else {
        let v = s.globe[1] + n;
        if (v > 180) v = -170;
        if (v < -170) v = 180;
        s.globe[1] = v;
      }
      sound("globe");
      paint();
      save();
    };
  paint();
  action("Press the catch", () => {
    const [, , lat, lon] = c.place;
    if (s.globe[0] === lat && s.globe[1] === lon) {
      s.globeOpen = true;
      sound("open");
      save();
      show("Click.", "<p>The catch gives. The top half of the globe swings back on a hidden hinge, like a lid. Inside, in the hollow of the world, lies a stiff paper card.</p>", "paper look", "Room 4");
      action("Take the card", () => {
        take("card", true);
        read("card");
      });
    } else {
      sound("locked");
      toast("The catch won’t give.");
    }
  });
  action("Leave it", dismiss);
}

// Shelving: the RETURNS cart and the gap shelf on the bookcase.
function shelving(from) {
  if (s.bookcaseOpen) return look("shelves");
  let picked = null;
  const paint = () => {
    const shelf = c.shelf
      .map((e) => {
        if (e.book !== undefined) {
          const [call, title] = c.library[e.book];
          return '<li class="spine" title="' + esc(title) + '"><span class="call">' + esc(call) + "</span><i>" + esc(title) + "</i></li>";
        }
        const has = s.shelved[e.gap];
        return (
          '<li class="gap' +
          (has !== null && has !== undefined ? " filled" : "") +
          '"><button data-gap="' +
          e.gap +
          '" aria-label="Gap ' +
          (e.gap + 1) +
          (has !== null && has !== undefined ? ", holding " + esc(c.library[has][1]) : ", empty") +
          '">' +
          (has !== null && has !== undefined ? '<span class="call">' + esc(c.library[has][0]) + "</span><i>" + esc(c.library[has][1]) + "</i>" : "<span>gap</span>") +
          "</button></li>"
        );
      })
      .join("");
    const cart = c.cart
      .filter((i) => !s.shelved.includes(i))
      .map(
        (i) =>
          '<li><button data-book="' +
          i +
          '" aria-pressed="' +
          (picked === i) +
          '"><span class="call">' +
          esc(c.library[i][0]) +
          "</span><i>" +
          esc(c.library[i][1]) +
          "</i></button></li>",
      )
      .join("");
    $("#shelf").innerHTML = shelf;
    $("#cart").innerHTML = cart || "<li class=\"empty\">The cart is empty.</li>";
    for (const b of article.querySelectorAll("[data-book]"))
      b.onclick = () => {
        picked = picked === Number(b.dataset.book) ? null : Number(b.dataset.book);
        sound("card");
        paint();
      };
    for (const b of article.querySelectorAll("[data-gap]"))
      b.onclick = () => {
        const g = Number(b.dataset.gap);
        if (s.shelved[g] !== null && s.shelved[g] !== undefined) {
          s.shelved[g] = null;
          sound("card");
        } else if (picked !== null) {
          s.shelved[g] = picked;
          picked = null;
          sound("slam");
        } else {
          toast("Pick a book from the cart first.");
          return;
        }
        room.books(c);
        save();
        paint();
        check();
      };
  };
  const check = () => {
    if (s.shelved.filter((v) => v !== null && v !== undefined).length < 4) return;
    if (c.walter.every((i, g) => s.shelved[g] === i)) {
      s.bookcaseOpen = true;
      save();
      sound("bookcase");
      finishShelving();
    } else {
      sound("locked");
      $("#shelf-note").textContent = "Every gap is full, but nothing happens. Either a book is in the wrong place, or it isn’t one of Walter’s.";
    }
  };
  while (s.shelved.length < 4) s.shelved.push(null);
  show(
    "Shelving",
    "<p>The middle shelf of the bookcase has four gaps, each just one book wide. The RETURNS cart beside it holds eight books, all ten years overdue. Pick a book, then pick a gap. Pick a filled gap to take its book back.</p>" +
      '<p class="label">The shelf, left to right</p><ol id="shelf" class="shelf"></ol><p class="label">On the cart</p><ul id="cart" class="cart-books"></ul><p id="shelf-note" class="aside" aria-live="polite"></p>',
    "puzzle shelving",
    from === "cart" ? "The RETURNS cart" : "The bookcase",
  );
  paint();
  action("Step back", dismiss);
}
function finishShelving() {
  show(
    "The bookcase moves",
    "<p>As the last book slides home there’s a click deep inside the bookcase. The whole case swings out from the wall on hidden hinges. Behind it, a narrow opening leads into a little library lit by a single lantern.</p><p>Walter’s books are back where they belong.</p>",
    "paper look",
    "Room 4",
  );
  action("Go through", dismiss);
}

// The card catalogue: twelve drawers.
const drawerLabels = ["A–B", "C–D", "E–F", "G–H", "I–J", "K", "L", "M", "N–O", "P–Q", "R–S", "T–Z"];
function catalogueDialog() {
  show(
    "The card catalogue",
    "<p>An oak cabinet of little drawers, each with a brass label holder. Every book in the library has a card in here, filed by author and by subject. Some cards are about people.</p>",
    "puzzle catalogue",
    "The library",
  );
  const box = document.createElement("div");
  box.className = "drawers";
  drawerLabels.forEach((label, i) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => drawer(i);
    box.append(b);
  });
  article.append(box);
  action("Step back", dismiss);
}
function drawer(i) {
  if (!s.drawers.includes(i)) s.drawers.push(i);
  sound("drawer");
  learn("drawer-" + i);
  show(...catalogue(c, i));
  pin("drawer-" + i);
  action("Other drawers", catalogueDialog);
  action("Done", () => {
    s.drawers = s.drawers.filter((d) => d !== i);
    save();
    dismiss();
  });
}

// A playable piano: two rows of keys, mapped to the keyboard.
const pianoKeys = [
  ["C4", "A"], ["C#4", "W"], ["D4", "S"], ["D#4", "E"], ["E4", "D"], ["F4", "F"], ["F#4", "T"], ["G4", "G"],
  ["G#4", "Y"], ["A4", "H"], ["A#4", "U"], ["B4", "J"], ["C5", "K"], ["C#5", "O"], ["D5", "L"], ["D#5", "P"], ["E5", ";"],
];
function piano() {
  show(
    "The piano",
    '<p>An upright piano with yellowed keys, a little out of tune. A hymn book is open on the stand to “In the Bleak Midwinter”. Play with the mouse, a finger, or the keys shown.</p><div class="keys" role="group" aria-label="Piano keys"></div>',
    "puzzle piano",
    "Room 4",
  );
  const box = article.querySelector(".keys");
  const byKey = {};
  for (const [note, k] of pianoKeys) {
    const b = document.createElement("button");
    b.className = note.includes("#") ? "black" : "white";
    b.innerHTML = "<span>" + k + "</span>";
    b.setAttribute("aria-label", note.replace("#", " sharp"));
    const play = () => {
      sound("piano", NOTES[note]);
      b.classList.add("down");
      setTimeout(() => b.classList.remove("down"), 160);
    };
    b.onpointerdown = (e) => {
      e.preventDefault();
      play();
    };
    b.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        play();
      }
    };
    byKey[k] = play;
    box.append(b);
  }
  dialog.onkeydown = (e) => {
    const k = e.key.length === 1 ? e.key.toUpperCase() : "";
    if (byKey[k] && !e.repeat) {
      e.preventDefault();
      byKey[k]();
    }
  };
  learn("piano");
  action("Close the lid", dismiss);
}

// ---- Interactions --------------------------------------------------------
function region(p) {
  // The baked building has a few things painted onto its walls.
  if (p.x > 3.82 && Math.abs(p.z + 1.12) < 0.14 && p.y > 0.3 && p.y < 2.4) return "pole";
  if (p.x > 3.9 && p.y > 0.95 && p.y < 3.0 && [-2.3, 0, 2.3].some((z) => Math.abs(p.z - z) < 0.6)) return "window";
  if (p.x > 3.9 && Math.abs(p.z - 1.15) < 0.3 && Math.abs(p.y - 1.75) < 0.35) return "rules";
  if (p.x > 3.9 && Math.abs(p.z + 1.15) < 0.27 && Math.abs(p.y - 2.25) < 0.27) return "times";
  if (p.z < -3.4 && p.y > 2.45 && p.y < 2.75 && Math.abs(p.x) < 2.7) return "alphabet";
  if (p.z > 3.4 && p.x > 2.2 && p.x < 3.4 && p.y < 2.3) return "door";
  return null;
}
function desk(k) {
  const id = c.contents[k];
  if (!s.lids.includes(k)) {
    s.lids.push(k);
    sound("lid");
    save();
    toast("Desk " + deskLabel(k) + " · the lid creaks up.");
    return;
  }
  const closeLid = () => {
    s.lids = s.lids.filter((d) => d !== k);
    sound("slam");
    save();
    dismiss();
  };
  if (id === "postcard") {
    if (!s.items.includes("postcard")) {
      take("postcard", true);
      toast("You take the postcard.");
    }
    return read("postcard", ["Close the lid", closeLid]);
  }
  if (id === "lemon") {
    if (!s.items.includes("lemon")) {
      take("lemon", true);
      toast("You take the blank sheet.");
    }
    refresh();
    learn("lemon");
    show(...docs.lemon);
    pin("lemon");
    return action("Close the lid", closeLid);
  }
  const hollow = k === c.falseBottom && !s.items.includes("list");
  learn("desk-" + k);
  show(...keepsake(id, k, hollow));
  pin("desk-" + k);
  if (hollow)
    action("Pry up the floor of the desk", () => {
      take("list", true);
      sound("board");
      secret("list");
      read("list");
    });
  action("Close the lid", closeLid);
  action("Leave it open", dismiss);
}
function interact(name, p, at) {
  if (name.startsWith("lid-") || name.startsWith("desk-")) return desk(Number(name.split("-")[1]));
  if (name.startsWith("radiator-")) {
    if (s.items.includes("lemon") && !s.inked) {
      s.inked = true;
      sound("warm");
      save();
      show(
        "Warming the paper",
        "<p>You hold the blank sheet against the hot iron. A smell of toasted lemon rises, and faint brown letters begin to appear, as if somebody were writing them while you watch.</p>",
        "paper look",
        "Room 4",
      );
      return action("Read it", () => read("lemon"));
    }
    return look("radiator");
  }
  if (name.startsWith("drawer-")) return drawer(Number(name.slice(7)));
  switch (name) {
    case "papers":
      return read("letter");
    case "roll-book":
      return read("register");
    case "chalkboard":
      if (at.torch && at.z < 1.2) {
        const first = !s.seen.includes("ghost");
        learn("ghost");
        if (first) secret("ghost");
      }
      sound("chalk");
      return read("board");
    case "map-case":
      if (!s.map) {
        s.map = true;
        sound("drawer");
        save();
        toast("You pull the ring. The map rolls down over the board.");
        return;
      }
      return read("map");
    case "map":
      return read("map");
    case "globe":
    case "globe-top":
    case "globe-card":
      return globe();
    case "cart":
      return shelving("cart");
    case "bookcase":
      if (s.bookcaseOpen) {
        show("The bookcase door", "<p>The bookcase stands open on its hinges, a doorway into a little library.</p>", "paper look");
        return action("Done", dismiss);
      }
      return shelving("bookcase");
    case "coat":
      if (!s.items.includes("torch")) {
        take("torch", true);
        room.hasTorch(true);
        show(
          "Miss Avery’s coat",
          "<p>A heavy wool coat that smells of chalk and peppermints. In the right pocket is her flashlight, a stubby black one with a good bright bulb.</p><p class=\"aside\">Turn it on and off with <kbd>F</kbd> or the light button.</p>",
          "paper look",
          "By the door",
        );
        return action("Take the flashlight", () => {
          dismiss();
          room.setTorch(true);
          toast("Flashlight on. Press F or tap the light to switch it off.");
        });
      }
      show("Miss Avery’s coat", "<p>The pockets are empty now, apart from a peppermint wrapped in waxed paper.</p>", "paper look", "By the door");
      return action("Done", dismiss);
    case "teacher-desk":
    case "teacher-drawer":
      if (!s.drawerOpen) {
        s.drawerOpen = true;
        sound("drawer");
        save();
      }
      learn("teacher-drawer");
      show(
        "Miss Avery’s drawer",
        "<p>A tin of chalk, three red pencils, a box of gold stars and a folded note in her hand:</p><p class=\"pencil\">“When the board is blank, try a different light.”</p>",
        "paper look",
        "The teacher’s desk",
      );
      pin("look:drawer");
      return action("Close the drawer", () => {
        s.drawerOpen = false;
        sound("slam");
        save();
        dismiss();
      });
    case "lamp":
      s.lamp = s.lamp ? 0 : 1;
      sound("click");
      save();
      return;
    case "bell":
      sound("bell", 3);
      if (!s.seen.includes("bell")) {
        learn("bell");
        toast("The hand bell rings through the empty school.");
      }
      return;
    case "pole":
      if (!s.items.includes("pole")) {
        take("pole");
        return;
      }
      return look("pole");
    case "piano":
      return piano();
    case "clock":
    case "photo-secret":
      if (at.eye < 2.2) return look("clockLow");
      if (!s.clockOpen) {
        s.clockOpen = true;
        sound("lid");
        save();
      }
      show(...[looks(c, s).clock[0], looks(c, s).clock[1], "paper look", "Over the board"]);
      if (!s.items.includes("photo"))
        action("Take the photograph", () => {
          take("photo", true);
          secret("photo");
          read("photo");
        });
      return action("Done", dismiss);
    case "platform":
      if (p.x > -2.66 && p.x < -1.84 && p.z > -3.49 && p.z < -2.67) return interact("trapdoor", p, at);
      return look("platform");
    case "trapdoor":
      sound("locked");
      return look("trapdoor");
    case "catalogue":
      return catalogueDialog();
    case "floorboard":
    case "key":
      if (!at.torch) {
        toast("It’s pitch dark under here. You need a light.");
        return;
      }
      if (!s.boardUp) {
        s.boardUp = true;
        sound("board");
        save();
      }
      if (s.items.includes("key")) {
        show("The loose board", "<p>Just dust under the board now.</p>", "paper look", "The crawlspace");
        return action("Done", dismiss);
      }
      refresh();
      show(...docs.key);
      return action("Take the key", () => {
        take("key");
        dismiss();
      });
    case "trunk":
    case "trunk-lid":
    case "diary":
      if (!s.trunkOpen) {
        if (!s.items.includes("key")) {
          sound("locked");
          show("A trunk marked R. L.", "<p>A small tin trunk with the initials <b>R. L.</b> stencilled on the lid. It’s locked, with a keyhole no bigger than your little fingernail.</p>", "paper look", "The loft");
          return action("Done", dismiss);
        }
        s.trunkOpen = true;
        sound("open");
        save();
        show("A trunk marked R. L.", "<p>The little brass key turns stiffly. Inside, on top of a folded scarf, is a diary with a cracked red cover.</p>", "paper look", "The loft");
        return action("Read the diary", diary);
      }
      return diary();
    default: {
      const r = name === "building" || name === "nook" ? region(p) : null;
      if (r === "pole") return interact("pole", p, at);
      if (r) return look(r);
      if (looks(c, s)[name]) return look(name);
      if (name.startsWith("radiator")) return look("radiator");
      if (name === "window") return look("window");
    }
  }
}
function diary() {
  const first = !s.seen.includes("diary");
  take("diary", true);
  read("diary", [first ? "Close the diary" : "Put away", first ? partOne : dismiss]);
}

// ---- Journal, hints, pause ----------------------------------------------
const hintBudget = 3;
function hints() {
  const steps = trail(c, s);
  const [step, , ...tiers] = steps.find(([, done]) => !done) || steps.at(-1);
  const left = hintBudget - s.hintLog.length;
  const used = s.hintLog.filter((id) => id === step).length;
  show(
    "Hints",
    '<p class="mission">' +
      (left ? left + " of " + hintBudget + " hints left" : "No hints left") +
      "</p><p>A hint points you at your next step. Use more than one on the same step and each is more specific. You can’t get them back.</p>" +
      (s.hintLog.length
        ? "<h3>Hints you’ve used</h3>" +
          s.hintLog
            .map((id, i) => {
              const row = steps.find(([key]) => key === id);
              if (!row) return "";
              const tier = s.hintLog.slice(0, i).filter((k) => k === id).length;
              return '<p class="used">' + row[2 + Math.min(tier, 2)] + "</p>";
            })
            .join("")
        : ""),
    "journal",
    "Optional help",
  );
  const use = action(left ? "Use a hint (" + left + " left)" : "No hints left", () => {
    s.hintLog.push(step);
    s.hints = s.hintLog.length;
    save();
    show("Hint " + s.hintLog.length + " of " + hintBudget, "<p>" + tiers[Math.min(used, 2)] + "</p>", "journal", "Optional help");
    action("Back to journal", journal);
    action("Close", dismiss);
  });
  use.disabled = !left;
  action("Back", journal);
}
function reread(key) {
  show(...entry(key));
  pin(key);
  action("Back to journal", journal);
}
function journal() {
  refresh();
  show(
    "Notebook",
    '<p class="mission">Find the Class of ’47’s time capsule before the wreckers come at dawn.</p><h3>In your bag</h3><p class="items">' +
      (s.items.map((id) => itemNames[id]).join(" · ") || "Empty") +
      "</p><h3>Notes</h3>",
    "journal notes",
    "Thursday &nbsp;•&nbsp; 14 February 1957",
  );
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length) article.insertAdjacentHTML("beforeend", "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>");
  for (const key of kept) action(entry(key)[0], () => reread(key)).className = "entry";
  article.insertAdjacentHTML(
    "beforeend",
    '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="5" placeholder="Seats, numbers, hunches…"></textarea>',
  );
  const jot = $("#jot");
  jot.value = s.jotted;
  jot.oninput = () => {
    s.jotted = jot.value.slice(0, 4000);
    save();
  };
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key));
  article.insertAdjacentHTML(
    "beforeend",
    "<h3>Secrets</h3><p>" +
      found.length +
      " of " +
      secretsList.length +
      " found" +
      (found.length ? ": " + found.map(([, label]) => label.toLowerCase()).join(", ") + "." : ". The school hides more than the lesson needs.") +
      "</p>",
  );
  article.append(document.createElement("hr"));
  action("Hints · " + (hintBudget - s.hintLog.length) + " left", hints);
  action("Controls", () => controls(journal));
  action("Close notebook", dismiss);
}
function howto() {
  return $("#howto").content.firstElementChild.cloneNode(true);
}
function controls(back) {
  show("How to play", "", "howto", "The Last Lesson");
  article.append(howto());
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
function pause() {
  show(
    "Paused",
    "<p>The clock stops while you’re here. It is " + timeText(minutes()) + (s.limit ? ", and dawn comes at 7:00." : ". There’s no deadline tonight.") + " Progress is saved on this device.</p>",
    "journal paused",
    "The Last Lesson",
  );
  const picture = document.createElement("div");
  picture.className = "picture";
  picture.setAttribute("role", "group");
  picture.setAttribute("aria-labelledby", "picture-label");
  picture.innerHTML = '<span id="picture-label">Picture</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const notes = {
    smooth: "Smooth: on a slower computer the picture gets a little softer so walking stays fluid.",
    sharp: "Sharp: full resolution on any computer. Walking may be choppy on a slow one.",
  };
  const choice = picture.querySelector(".picture-choice");
  const paint = () => {
    const now = room.quality();
    for (const b of choice.children) b.setAttribute("aria-pressed", String(b.dataset.mode === now));
    picture.querySelector(".picture-note").textContent = notes[now];
  };
  for (const [m, label] of [
    ["smooth", "Smooth"],
    ["sharp", "Sharp"],
  ]) {
    const b = document.createElement("button");
    b.dataset.mode = m;
    b.textContent = label;
    b.onclick = () => {
      room.quality(m);
      sound("click");
      paint();
    };
    choice.append(b);
  }
  article.append(picture);
  paint();
  action("Resume", dismiss);
  action("Controls", () => controls(pause));
  action("Restart", () => {
    show("Start a new night?", "<p>This starts again with a different seating plan, a different postcard and different books.</p>", "journal paused");
    action("Start over", () => begin(newGame()));
    action("Cancel", pause);
  });
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}

// ---- The night -----------------------------------------------------------
// 5:00 in the evening until 7:00 at dawn: 840 minutes of school time.
const NIGHT = 840;
const paces = [30, 40, 60, 0];
let pace = 40;
try {
  const v = localStorage.getItem("last-lesson-pace");
  if (v !== null && paces.includes(Number(v))) pace = Number(v);
} catch {}
function minutes() {
  if (!s) return 0;
  const span = (s.limit || 2400) / NIGHT;
  return Math.min(s.limit ? NIGHT : NIGHT - 1, s.elapsed / span);
}
function timeText(m) {
  const total = 17 * 60 + Math.floor(m);
  const h = Math.floor(total / 60) % 24,
    mm = total % 60;
  return (h % 12 || 12) + ":" + String(mm).padStart(2, "0") + (h >= 12 ? " pm" : " am");
}
const warnings = [
  [420, "Midnight. The radiators knock and settle."],
  [720, "Five o’clock. Two hours until first light."],
  [780, "Six o’clock. Far off, an engine labours up the hill road."],
  [825, "Headlights sweep across the ceiling. Someone is coming."],
];
let lastHour = -1;
function tick() {
  if (!s || finish || s.done) return;
  const m = minutes();
  $("#dawn b").textContent = timeText(m);
  $("#dawn span").textContent = s.limit ? "Dawn 7:00 ·" : "No clock ·";
  $("#dawn").classList.toggle("late", !!s.limit && m >= 720);
  $("#dawn").classList.toggle("last", !!s.limit && m >= 810);
  const hour = Math.floor((17 * 60 + m) / 60);
  if (lastHour >= 0 && hour > lastHour && !dialog.open) sound("hour", Math.min(3, (hour % 12) || 12));
  lastHour = hour;
  if (!s.limit) return;
  for (const [at, text] of warnings)
    if (m >= at && m < at + 15 && !s.warned.includes(at)) {
      s.warned.push(at);
      toast(text);
      save();
    }
  if (m >= NIGHT && !dialog.open) dawn();
}
setInterval(tick, 250);
function summary() {
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  return (
    '<p class="summary">' +
    timeText(minutes()) +
    " &nbsp;·&nbsp; " +
    s.hints +
    (s.hints === 1 ? " hint" : " hints") +
    " &nbsp;·&nbsp; " +
    found +
    " of " +
    secretsList.length +
    " secrets &nbsp;·&nbsp; " +
    s.notebook.length +
    (s.notebook.length === 1 ? " note kept" : " notes kept") +
    "</p>"
  );
}
function dawn() {
  s.done = true;
  s.over = "dawn";
  save();
  finish = true;
  $("#hud").hidden = true;
  sound("end");
  const steps = trail(c, s);
  const done = steps.filter(([, ok]) => ok).length;
  show(
    "First light",
    "<p>Sleigh bells in the yard. Miss Avery comes in stamping snow off her boots, Mr Olsen behind her with a shovel. Behind them, on the hill road, the wreckers’ lorries are grinding up through the drifts.</p><p>“Well,” she says, looking round at the open desks. “You got further than I ever could.”</p><p>You got through " +
      done +
      " of " +
      steps.length +
      " steps of the lesson. The capsule is still somewhere in the walls.</p>" +
      summary(),
    "journal ending",
    "Friday &nbsp;•&nbsp; 15 February 1957",
  );
  const seed = s.seed;
  action("Try this night again", () => begin(newGame(seed)));
  action("New night", () => begin(newGame()));
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function partOne() {
  s.partOne = true;
  save();
  sound("end");
  show(
    "End of Part One",
    "<p>Ruth won the county bee by a judge’s mistake, hid the trophy rather than look at it, and let Walter take the blame. Ten years later she still couldn’t say it out loud. Now you know.</p><p>The trophy, the scorecard and the clue to the time capsule are somewhere below the platform, in Mr Olsen’s boiler room. The trapdoor is padlocked.</p><p class=\"next\"><b>Coming in Part Two:</b> the basement, the attic, and the time capsule itself.</p>" +
      summary(),
    "journal ending",
    "The Last Lesson",
  );
  action("Keep exploring", dismiss);
  action("New night", () => begin(newGame()));
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function begin(state) {
  finish = false;
  if (dialog.open) dialog.close();
  toast("");
  s = state;
  c = makeCase(s.seed);
  refresh();
  if (!s.elapsed && !s.seen.length) s.limit = pace * 60;
  lastHour = -1;
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  tick();
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
  if (!s.seen.includes("intro")) {
    learn("intro");
    show(
      "The last lesson",
      "<p>The farewell supper is over and everyone has gone home. Miss Avery asked you to stay behind, and then the snow came down so hard the road closed and the door drifted shut.</p><p>Pine Hollow School comes down at dawn. Somewhere in it is a time capsule nobody has seen for ten years.</p><p>Miss Avery has left you a letter on her desk.</p>",
      "paper look",
      "5:00 pm &nbsp;•&nbsp; Thursday 14 February 1957",
    );
    action("Begin", dismiss);
  }
}
$("#notes").onclick = () => journal();
$("#pause").onclick = () => pause();
$("#audio").onclick = (e) => e.currentTarget.setAttribute("aria-pressed", String(toggleSound()));
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", save);

// ---- Menu and loading -----------------------------------------------------
const brief = $("#brief");
const go = $("#brief-go");
const meter = brief.querySelector(".meter");
const status = $("#brief-status");
let ready = false,
  failed = false,
  returnFocus = null;
const resume = saved && !saved.done;
const startLabel = resume ? "Continue" : "Begin the lesson";
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  begin(resume ? saved : newGame());
}
function openBrief() {
  if (!brief.hidden) return;
  returnFocus = document.activeElement;
  brief.hidden = false;
  (ready || failed ? go : $("#brief-close")).focus({ preventScroll: true });
}
function closeBrief(restore = true) {
  if (brief.hidden) return;
  brief.hidden = true;
  if (restore) returnFocus?.focus?.({ preventScroll: true });
}
function progress(loaded, total) {
  if (!total) {
    meter.classList.add("busy");
    status.textContent = "Unlocking the school… " + (loaded / 1048576).toFixed(1) + " MB";
    return;
  }
  const done = Math.round((loaded / total) * 90);
  meter.style.setProperty("--done", done + "%");
  meter.setAttribute("aria-valuenow", String(done));
  status.textContent =
    loaded < total
      ? "Unlocking the school… " + (loaded / 1048576).toFixed(1) + " of " + (total / 1048576).toFixed(1) + " MB"
      : "Setting out the desks…";
}
brief.querySelector(".howto-slot").replaceWith(howto());
go.textContent = startLabel;
go.onclick = startGame;
$("#brief-close").onclick = () => closeBrief();
brief.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    closeBrief();
  }
});
$("#guide").onclick = openBrief;
enter.disabled = false;
enter.textContent = startLabel;
enter.onclick = startGame;
function menu() {
  const picker = $("#pace");
  for (const m of paces) {
    const b = document.createElement("button");
    b.textContent = m ? m + " min" : "No clock";
    b.setAttribute("aria-pressed", String(m === pace));
    b.onclick = () => {
      pace = m;
      try {
        localStorage.setItem("last-lesson-pace", String(pace));
      } catch {}
      for (const other of picker.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === b));
    };
    picker.append(b);
  }
  picker.parentElement.hidden = !!resume;
}
async function load() {
  try {
    room = await createView({
      progress,
      interact,
      sound,
      toast,
      pause,
      journal,
      save,
      minutes,
      onClimbChange: (words) => {
        $("#prompt").textContent = words ? words : "";
        $("#prompt").hidden = !words;
        $("#climb").hidden = !words;
        $("#climb").setAttribute("aria-label", words || "Climb");
      },
    });
    window.lesson = { room, state: () => s, case: () => c, interact, begin };
    ready = true;
    meter.classList.remove("busy");
    meter.style.setProperty("--done", "100%");
    meter.setAttribute("aria-valuenow", "100");
    status.textContent = "The school is ready.";
    go.disabled = false;
    if (!brief.hidden) go.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    failed = true;
    const message = "The school couldn’t load. Use a browser with WebGL and make sure all the game files are available.";
    $("#load").textContent = message;
    status.textContent = message;
    meter.classList.remove("busy");
    for (const b of [enter, go]) {
      b.textContent = "Try again";
      b.disabled = false;
      b.onclick = () => location.reload();
    }
  }
}
menu();
load();
