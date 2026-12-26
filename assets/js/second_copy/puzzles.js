// The Second Copy: everything a player does with their hands. Each gallery's
// puzzle, the timeline, the storage room and the cart. main.js owns the
// page (dialogs, clock, notebook, question cards) and passes it in as `app`:
//
//   app.s, app.c        the game's state and this seed's case
//   show, action, read, pin, dismiss, toast, learn, changed, note, warded,
//   quick, spend, ending, lastCards, article, dialog, voice
//
// The words are in story.js and words.js; props.js draws what changes.
import {
  BAYS, TAGS, PLATES, CHANNELS, SEAS, SEA_OF, BOX_START, CAUSES, MONTHS, CHARGE, CHARGE_START,
  TOWNS, LETTERS, LINES, PROGRAMS, ON_RADIO, THEORY, LOCK_OF, trayTags,
} from "./case.js";
import { esc, plateText, plateTint, plateTitle, STATIONS, causeText, letterText, programText, slipText, folderName, tagHtml, theoryLabel, noteText } from "./story.js";
import { sound } from "./sound.js";
import { asset } from "../archiveModel.js";

export const lockNames = {
  relief: "The relief table’s drawer",
  ledger: "The trader’s strongbox",
  map: "The map table’s drawer",
  causes: "The bench drawer",
  letters: "The mail drawer",
  log: "The announcer’s desk",
  store: "The storage door",
};
// The drawer, box or desk that holds each gallery's tag.
const HOLDERS = {
  g1: { flag: "reliefOpen", sound: "drawer", place: "Gallery I · the relief table", title: "The relief table’s drawer", opens: "All three channels stay lit, and the shallow drawer in the table’s south side slides open." },
  g2: { flag: "boxOpen", sound: "open", place: "Gallery II · the strongbox", title: "The strongbox", opens: "The hasp swings free and the heavy lid lifts on its strap hinges." },
  g3: { flag: "mapOpen", sound: "drawer", place: "Gallery III · the map table", title: "The map table’s drawer", opens: "A catch lets go under the table, and the shallow drawer in its side slides open." },
  g4: { flag: "benchOpen", sound: "drawer", place: "Gallery IV · the listening bench", title: "The bench drawer", opens: "The three wheels settle, and the drawer comes forward." },
  g5: { flag: "mailOpen", sound: "drawer", place: "Gallery V · the railroad map", title: "The mail drawer", opens: "All three lamps burn steadily, and the brass mail drawer under the map slides out." },
  g6: { flag: "logOpen", sound: "drawer", place: "Gallery VI · the announcer’s desk", title: "The desk drawer", opens: "The ON AIR light comes on, and the drawer in the announcer’s desk rolls open." },
};
const ROUTES = {
  north: "north, down the Little Fork to the Rainy River and off the top of the map",
  south: "south, down the Swan River into the Mississippi and off the bottom of the map",
  east: "east, down the St. Louis River into Lake Superior and off the map’s east edge",
};
const seaName = (i) => SEAS[i].replace(/^the /, "");

export function puzzles(app) {
  const { show, action, read, pin, dismiss, toast, learn, changed, note, article, dialog } = app;
  const have = (g) => app.s.held.includes(g) || Object.values(app.s.hung).includes(g);
  const el = (tag, attrs = {}, html = "") => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) k === "class" ? (e.className = v) : e.setAttribute(k, v);
    e.innerHTML = html;
    return e;
  };
  // Draw a puzzle's working parts again after every move, keeping the
  // keyboard where it was.
  function bench(style, paint) {
    const box = el("div", { class: style });
    article.append(box);
    const redraw = () => {
      const at = box.contains(document.activeElement) && document.activeElement.dataset.key;
      box.innerHTML = "";
      paint(box, redraw);
      if (at) box.querySelector('[data-key="' + at + '"]')?.focus({ preventScroll: true });
    };
    redraw();
    return redraw;
  }
  function key(parent, id, html, pressed, fn, style = "") {
    const b = el("button", { type: "button", "data-key": id, class: style }, html);
    if (pressed !== undefined && pressed !== null) b.setAttribute("aria-pressed", String(pressed));
    b.onclick = fn;
    parent.append(b);
    return b;
  }

  // ---- The six holders -------------------------------------------------------
  function open(g) {
    const h = HOLDERS[g];
    app.s[h.flag] = true;
    sound(h.sound);
    changed();
    show(h.title, "<p>" + h.opens + " On the felt inside lies one of the curator’s buff object tags.</p>" + tagHtml(app.c, g), "paper look", h.place);
    action("Take the tag", () => take(g));
    action("Leave it for now", dismiss);
  }
  function inside(g) {
    const h = HOLDERS[g];
    if (!app.s.open.includes(g)) {
      show(h.title, '<p>It stands open, and the felt inside is bare except for a sticky note.</p><p class="script">Tested. Tag’s on the rotunda tray. — R.H.</p>', "paper look", h.place);
      return action("Done", dismiss);
    }
    if (have(g)) {
      show(h.title, "<p>Open, and empty now.</p>", "paper look", h.place);
      return action("Done", dismiss);
    }
    show(h.title, "<p>An object tag lies on the felt inside.</p>" + tagHtml(app.c, g), "paper look", h.place);
    action("Take the tag", () => take(g));
    action("Step back", dismiss);
  }
  function take(g) {
    app.s.held.push(g);
    sound("take");
    changed();
    dismiss();
    toast("You take the tag from Gallery " + TAGS[g].gallery + ".");
  }
  const unlock = (g) => app.warded(LOCK_OF[g], lockNames[LOCK_OF[g]], HOLDERS[g].place, () => open(g));
  const shut = (g) => app.s[HOLDERS[g].flag];

  // ---- Number wheels -----------------------------------------------------------
  // Brass wheels turned one at a time, as on the strongbox and the bench.
  // wheels: [{ name, values, at }]. `lift` tries the lock with their places.
  function wheels(style, list, turned, lift, label) {
    const box = el("div", { class: "wheels " + style, role: "group", "aria-label": "Number wheels" });
    article.append(box);
    list.forEach((w, i) => {
      const col = el("div", { class: "wheel" });
      const at = (step) => w.values[(w.at + step + w.values.length) % w.values.length];
      const face = el("output", { "aria-live": "polite", "aria-label": w.name });
      const paint = () => (face.innerHTML = "<i>" + at(-1) + "</i><b>" + at(0) + "</b><i>" + at(1) + "</i>");
      const turn = (step) => {
        w.at = (w.at + step + w.values.length) % w.values.length;
        sound("click");
        paint();
        turned(list.map((x) => x.at));
      };
      const up = el("button", { type: "button", "aria-label": w.name + " up" }, "▲"),
        down = el("button", { type: "button", "aria-label": w.name + " down" }, "▼");
      up.onclick = () => turn(1);
      down.onclick = () => turn(-1);
      const cap = el("small", {}, esc(w.name));
      face.tabIndex = 0;
      face.onkeydown = (e) => {
        const step = { ArrowUp: 1, ArrowDown: -1 }[e.key];
        if (step) turn(step);
        else if (/^\d$/.test(e.key) && w.values.length === 10) {
          w.at = w.values.indexOf(Number(e.key));
          sound("click");
          paint();
          turned(list.map((x) => x.at));
          (box.querySelectorAll("output")[i + 1] || go).focus();
        } else return;
        e.preventDefault();
      };
      col.append(up, face, down, cap);
      box.append(col);
      paint();
    });
    const go = action(label, () => {
      const ok = lift(list.map((x) => x.at));
      if (ok) return;
      sound("locked");
      box.classList.remove("held");
      void box.offsetWidth;
      box.classList.add("held");
      out.textContent = "It holds fast.";
    });
    const out = el("output", { class: "wheel-out", "aria-live": "polite" });
    box.after(out);
  }

  // ---- Gallery III: the case ------------------------------------------------------
  function caseFront() {
    const { s } = app;
    if (s.loaded) {
      show(
        "The constitution case",
        s.loaded === "blue"
          ? "<p>Under the glass, on the felt: a page of the constitution on blue-tinted paper, soft in the low light. It looks as if it has always been there.</p>"
          : "<p>Under the glass, on the felt: a page of the constitution. The paper is white.</p>",
        "paper look",
        "Gallery III",
      );
      action("Read the case card", () => read("card", ["Back", caseFront]));
      return action("Step back", dismiss);
    }
    learn("note");
    sound("paper");
    show(
      "The constitution case",
      "<p>Navy felt, four brass corner mounts, a darker patch where a sheet of paper used to lie. Nothing in it. Someone has stuck a yellow note to the glass.</p>" + app.docs.note[1],
      "paper",
      "Gallery III",
    );
    pin("note");
    action("Read the case card", () => read("card", ["Back", caseFront]));
    action("Step back", dismiss);
  }
  function caseBack() {
    const { s, c } = app;
    show(
      "The loading drawer",
      "<p>At the back of the case, a shallow oak drawer with brass pulls: the way documents go in without lifting the glass.</p>" +
        (s.loaded ? "<p>There’s a folder in it now, open, its page face up under the glass.</p>" : "") +
        (s.carrying ? "<p>You’re holding " + folderName(c, s.carrying) + " from the cart.</p>" : ""),
      "paper look",
      "Gallery III · the constitution case",
    );
    if (s.carrying && !s.loaded)
      action("Load the folder", () => {
        s.loaded = s.carrying;
        s.carrying = null;
        s.caseOpen = true;
        sound("drawer");
        changed();
        setTimeout(() => {
          s.caseOpen = false;
          sound("drawer");
          changed();
        }, 1400);
        show(
          "Loaded",
          "<p>You slide the drawer out, lay the folder in its tray, fold back the cover the way the arrows show, and slide the drawer home. Through the glass, a page settles on the felt.</p>",
          "paper look",
          "Gallery III",
        );
        action("Look at it from the front", caseFront);
        action("Done", dismiss);
      });
    if (s.loaded && !s.carrying)
      action("Take it back out", () => {
        s.carrying = s.loaded;
        s.loaded = null;
        sound("drawer");
        changed();
        dismiss();
        toast("You close the folder and take it back out of the case.");
      });
    action("Step back", dismiss);
  }

  // ---- Gallery III: five treaties, five pieces of land -------------------------------
  let lands = null;
  fetch(asset("assets/second_copy/cessions.json"))
    .then((r) => r.json())
    .then((d) => (lands = d))
    .catch(() => {});
  function landMap(shown, picked) {
    const [w, h] = lands?.page ?? [1370, 1620];
    const shapes = shown
      .map((y) =>
        (lands?.treaties[y] ?? [])
          .map((p) => '<path d="M' + p.ring.map(([x, z]) => (x * w).toFixed(0) + " " + (z * h).toFixed(0)).join("L") + 'Z" fill="' + plateTint[y] + '" class="' + (y === picked ? "picked" : "") + '"/>')
          .join(""),
      )
      .join("");
    return (
      '<div class="land-map" role="img" aria-label="' +
      esc(shown.length ? "Minnesota, with land shaded: " + shown.map((y) => plateText[y].name).join(", ") : "An old map of Minnesota") +
      '"><img src="' + asset("assets/second_copy/treaty_map.jpg") + '" alt=""><svg viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' + shapes + "</svg></div>"
    );
  }
  let plateInHand = null;
  function mapTable(picked) {
    const { s, c } = app;
    if (shut("g3")) return inside("g3");
    if (app.quick()) return unlock("g3");
    if (PLATES.every((r) => s.order[r] === r)) return placed();
    learn("map");
    if (typeof picked === "number") plateInHand = picked;
    show("Lay the land back down", "<p>Five glass plates, each etched with the land in one treaty. Lay a plate on the map, then hang its name beside the year it was signed.</p>", "puzzle wide treaties", "Gallery III · the map table");
    let said = "";
    bench("treaty-table", (box, redraw) => {
      const hung = (y) => PLATES.find((r) => s.order[r] === y);
      const down = PLATES.filter((r) => s.order[r]).map((r) => s.order[r]);
      const shown = plateInHand && !down.includes(plateInHand) ? [...down, plateInHand] : down;
      box.insertAdjacentHTML("beforeend", landMap(shown, plateInHand));
      const side = el("div", { class: "treaty-side" });
      box.append(side);
      side.append(el("h3", {}, "Plates"));
      const rack = el("div", { class: "chips", role: "group", "aria-label": "Glass plates" });
      side.append(rack);
      for (const y of c.rack)
        key(rack, "p" + y, '<i style="background:' + plateTint[y] + '"></i>' + esc(plateText[y].name) + (hung(y) ? " <em>on the map</em>" : ""), plateInHand === y, () => {
          plateInHand = plateInHand === y ? null : y;
          if (plateInHand) learn("plate:" + y);
          said = "";
          sound("glass");
          redraw();
        });
      if (plateInHand) side.append(el("p", { class: "plate-words" }, esc(plateText[plateInHand].text)));
      side.append(el("h3", {}, "Signed in"));
      const rows = el("div", { class: "rows" });
      side.append(rows);
      for (const year of PLATES)
        key(rows, "r" + year, "<b>" + year + "</b><span>" + (s.order[year] ? esc(plateText[s.order[year]].name) : plateInHand ? "Hang it here" : "") + "</span>", null, () => {
          if (plateInHand) {
            const from = hung(plateInHand),
              out = s.order[year];
            if (from) delete s.order[from];
            s.order[year] = plateInHand;
            if (out && out !== plateInHand && from) s.order[from] = out;
            plateInHand = null;
            sound("glass");
          } else if (s.order[year]) {
            plateInHand = s.order[year];
            delete s.order[year];
            sound("glass");
          } else return toast("Choose a plate first.");
          changed();
          const right = PLATES.filter((r) => s.order[r] === r).length;
          said = "";
          if (PLATES.every((r) => s.order[r])) {
            if (right === PLATES.length) return placed();
            said = right + " of 5 are beside the right year.";
          }
          redraw();
        });
      side.append(el("output", { class: "bench-out", "aria-live": "polite" }, said));
    });
    action("Step back", () => {
      plateInHand = null;
      dismiss();
    });
  }
  function placed() {
    note("plates");
    show(
      "Five treaties, twenty-six years",
      landMap(PLATES) + "<p>All five plates lie flat. Between them they cover nearly the whole map. Under the table, a catch clicks.</p>",
      "paper look treaties-done",
      "Gallery III · the map table",
    );
    action("Open the drawer", () => unlock("g3"));
  }

  // ---- Gallery I: the Three Waters table ------------------------------------------------
  // A dial where each channel leaves the map is set to a sea; a drop poured
  // on the Hill of Three Waters runs down all three, and stays lit only if
  // every dial is right (props.js draws the light).
  const gates = () => (app.s.gates ||= { ...app.c.gates });
  function reliefTable() {
    if (shut("g1")) return inside("g1");
    if (app.quick()) return unlock("g1");
    learn("relief");
    show(
      "Three Waters",
      "<p>A plaster relief of Minnesota, its lakes glazed blue. Three channels run from a brass pin near Hibbing to the edges of the map, and a brass dial marks where each one leaves.</p>" + app.docs.reliefCard[1],
      "puzzle relief",
      "Gallery I · the relief table",
    );
    bench("rows dials", (box, redraw) => {
      for (const k of CHANNELS)
        key(box, k, "<b>" + k[0].toUpperCase() + k.slice(1) + " edge</b><span>" + seaName(gates()[k]) + "</span>", null, () => {
          turnGate(k, false);
          redraw();
        });
    });
    action("Pour a drop on the hill", pour);
    pin("reliefCard");
    action("Step back", dismiss);
  }
  function turnGate(k, say = true) {
    const g = gates();
    g[k] = (g[k] + 1) % 3;
    sound("click");
    changed();
    if (say) toast("The " + k + " dial now points to " + seaName(g[k]) + ".");
  }
  let pourTimer;
  function pour() {
    const { s } = app;
    const all = CHANNELS.every((k) => gates()[k] === SEA_OF[k]);
    s.pour = { n: (s.pour?.n || 0) + 1, right: Object.fromEntries(CHANNELS.map((k) => [k, all])) };
    learn("poured");
    sound("glass");
    // The table takes a minute to drain before the vial fills again.
    if (!all) app.spend(1);
    changed();
    dismiss();
    toast("You tip the vial over the brass pin. A bead of light runs down three ways at once.");
    clearTimeout(pourTimer);
    pourTimer = setTimeout(() => pourResult(all), 3400);
  }
  function pourResult(all) {
    if (app.s.done || dialog.open) return;
    if (all) {
      show("Three seas", CHANNELS.map((k) => "<p>One drop runs " + ROUTES[k] + ", bound for <b>" + seaName(SEA_OF[k]) + "</b>.</p>").join("") + "<p>All three channels stay lit. Somewhere under the table, a catch clicks.</p>", "paper look", "Gallery I · the relief table");
      return action("Open the drawer", () => unlock("g1"));
    }
    show(
      "The light goes out",
      "<p>The three beads of light reach the edges of the map together, flicker, and go dark. At least one dial names the wrong sea.</p><p>It takes a full minute for the channels to drain so you can try again.</p>",
      "paper look",
      "Gallery I · the relief table",
    );
    action("Back to the table", reliefTable);
    action("Step back", dismiss);
  }

  // ---- Gallery II: the trading post -----------------------------------------------------
  function ledger() {
    learn("ledger");
    read("ledger", ["Put away", dismiss], () => {
      action("Read the price board", () => read("prices", ["Back to the ledger", ledger]));
      action("Try the strongbox", strongbox);
    });
  }
  function strongbox() {
    const { s, c } = app;
    if (shut("g2")) return inside("g2");
    if (app.quick()) return unlock("g2");
    learn("strongbox");
    show(
      "The strongbox",
      "<p>An iron-bound oak box on the floor at the end of the counter. Its hasp drops over a brass lock with three number wheels.</p>",
      "puzzle",
      "Gallery II · the trading post",
    );
    const at = s.wheels || BOX_START;
    wheels(
      "",
      ["First", "Second", "Third"].map((name, i) => ({ name, values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], at: at[i] })),
      (now) => {
        s.wheels = now;
        changed();
      },
      (now) => {
        if (now.join("") !== c.box) return false;
        sound("latch");
        unlock("g2");
        return true;
      },
      "Lift the lid",
    );
    action("Read the ledger", ledger);
    action("Step back", dismiss);
  }

  // ---- Gallery IV: how it came to war ------------------------------------------------------
  let cardInHand = null;
  const causes = () => (app.s.causes ||= app.c.causes.slice());
  const causesRight = () => causes().every((k, i) => k === CAUSES[i]);
  function causeBoard(picked) {
    const { s } = app;
    if (!shut("g4") && app.quick()) return unlock("g4");
    learn("causes");
    if (typeof picked === "number") cardInHand = picked;
    const done = causesRight();
    show(
      "How did it come to war?",
      done
        ? "<p>Eight cards, from the first cause to the last effect. Each is a line from one of the accounts on these walls.</p>"
        : "<p>Eight cards, each a line from one of the accounts on these walls. Put them in order, from the first cause to the last effect. Choose two cards to trade their places.</p>",
      "puzzle wide causes",
      "Gallery IV · the card board",
    );
    let said = "";
    bench("cause-cards", (box, redraw) => {
      const list = causes();
      list.forEach((k, i) => {
        const t = causeText[k];
        const b = key(box, "c" + i, "<small>" + (i + 1) + "</small><b>" + esc(t.title) + "</b><span>" + t.quote + "</span><i>" + esc(t.who) + "</i>", cardInHand === i, () => {
          if (done) return;
          if (cardInHand === null) cardInHand = i;
          else {
            if (cardInHand !== i) {
              [list[i], list[cardInHand]] = [list[cardInHand], list[i]];
              sound("card");
              changed();
            }
            cardInHand = null;
          }
          said = "";
          if (causesRight()) {
            note("causes");
            return benchNote();
          }
          redraw();
        });
        b.disabled = done;
      });
      const foot = el("div", { class: "cause-foot" });
      box.append(foot);
      if (!done) {
        key(foot, "check", "Read them through in order", null, () => {
          const right = list.filter((k, i) => k === CAUSES[i]).length;
          said = right + " of 8 are where the accounts put them.";
          redraw();
        });
        foot.append(el("output", { class: "bench-out", "aria-live": "polite" }, said));
      }
    });
    if (done && s.open.includes("g4")) action("Read the note behind the last card", benchNote);
    action("Step back", () => {
      cardInHand = null;
      dismiss();
    });
  }
  function benchNote() {
    learn("benchNote");
    changed();
    read("benchNote", ["Step back", dismiss], () => action("Go to the bench drawer", benchDrawer));
  }
  function benchDrawer() {
    const { s } = app;
    if (shut("g4")) return inside("g4");
    if (app.quick()) return unlock("g4");
    if (!causesRight()) {
      show(
        "The bench drawer",
        "<p>A shallow drawer in the front of the listening bench, with three brass wheels beside it: a day, a month and a year. Nothing here says which date.</p>",
        "paper look",
        "Gallery IV · the listening bench",
      );
      action("Look at the card board", () => causeBoard());
      return action("Step back", dismiss);
    }
    const at = s.charge || CHARGE_START;
    const years = [1860, 1861, 1862, 1863, 1864, 1865];
    show("The bench drawer", "<p>Three brass wheels: a day, a month and a year.</p>" + app.docs.benchNote[1].replace(/^<p>.*?<\/p>/, ""), "puzzle", "Gallery IV · the listening bench");
    wheels(
      "dates",
      [
        { name: "Day", values: Array.from({ length: 31 }, (_, i) => i + 1), at: at.day - 1 },
        { name: "Month", values: MONTHS.map((m) => m.slice(0, 3)), at: at.month },
        { name: "Year", values: years, at: years.indexOf(at.year) },
      ],
      ([d, m, y]) => {
        s.charge = { day: d + 1, month: m, year: years[y] };
        changed();
      },
      ([d, m, y]) => {
        if (d + 1 !== CHARGE.day || m !== CHARGE.month || years[y] !== CHARGE.year) return false;
        sound("latch");
        unlock("g4");
        return true;
      },
      "Pull the drawer",
    );
    action("Step back", dismiss);
  }

  // ---- Gallery V: six letters, nine towns ---------------------------------------------------
  let letterInHand = null;
  const lampLit = (i) => LINES[i].letters.every((n) => app.s.pins[n] === LETTERS[n]);
  function trunk(n) {
    const l = letterText[n];
    learn("letter" + n);
    read("letter" + n, ["Close the lid", dismiss], () => {
      const p = el("p", { class: "aside" }, esc(l.trunk));
      article.querySelector(".letter-page").before(p);
      if (!app.quick() || shut("g5")) action("Take it to the railroad map", () => railMap(Number(n)));
    });
  }
  function railMap(n) {
    const { s } = app;
    if (shut("g5") && !s.open.includes("g5")) return inside("g5");
    if (!shut("g5") && app.quick()) return unlock("g5");
    if (!shut("g5") && LINES.every((_, i) => lampLit(i))) return lampsLit();
    learn("railMap");
    if (typeof n === "number") letterInHand = n;
    const done = shut("g5");
    show(
      "Where was each letter written?",
      done ? "<p>Six letters, six towns, and all three lamps lit.</p>" : "<p>A railroad map of 1891, with a brass socket at nine towns. Choose a letter, then the town it was written from.</p>",
      "puzzle wide rail",
      "Gallery V · the railroad map",
    );
    bench("rail-table", (box, redraw) => {
      const map = el("div", { class: "rail-map" }, '<img src="' + asset("assets/second_copy/rail_map.jpg") + '" alt="A railroad map of Minnesota printed in 1891">');
      box.append(map);
      for (const [id, t] of Object.entries(TOWNS)) {
        const here = Object.keys(LETTERS).filter((k) => s.pins[k] === id);
        const b = key(map, "t" + id, "<i>" + (here.join(" ") || "") + "</i><span>" + t.name + "</span>", null, () => {
          if (done) return;
          if (!letterInHand) {
            if (here.length) letterInHand = Number(here[0]);
            else return toast("Choose a letter first.");
            return redraw();
          }
          const was = LINES.map((_, i) => lampLit(i));
          s.pins[letterInHand] = id;
          letterInHand = null;
          sound("card");
          changed();
          const lit = LINES.map((_, i) => lampLit(i));
          if (lit.some((v, i) => v && !was[i])) sound("chime");
          if (lit.every(Boolean)) {
            note("letters");
            return lampsLit();
          }
          redraw();
        }, "town" + (here.length ? " pinned" : "") + (t.x > 0.72 || /^(minneapolis|newulm)$/.test(id) ? " left" : ""));
        b.style.left = t.x * 100 + "%";
        b.style.top = t.y * 100 + "%";
        b.setAttribute("aria-label", t.name + (here.length ? ", letter " + here.join(" and ") : ""));
      }
      const side = el("div", { class: "rail-side" });
      box.append(side);
      side.append(el("h3", {}, "Letters"));
      const chips = el("div", { class: "chips letters", role: "group", "aria-label": "Letters" });
      side.append(chips);
      for (const k of Object.keys(LETTERS)) {
        const known = s.seen.includes("letter" + k);
        const b = key(chips, "l" + k, "<b>" + k + "</b> " + (known ? esc(letterText[k].from.split(" ")[0]) : "unread"), letterInHand === Number(k), () => {
          letterInHand = letterInHand === Number(k) ? null : Number(k);
          sound("paper");
          redraw();
        });
        b.disabled = !known;
      }
      if (letterInHand)
        side.append(el("div", { class: "letter-page small" }, letterText[letterInHand].body.split("|").map((p) => "<p>" + esc(p) + "</p>").join("")));
      else if (!done && Object.keys(LETTERS).some((k) => !s.seen.includes("letter" + k))) side.append(el("p", { class: "aside" }, "The letters are on the lids of the trunks and bags on the platform. Read one there and it joins this list."));
      const lamps = el("div", { class: "lamps" });
      side.append(lamps);
      LINES.forEach((l, i) => lamps.append(el("p", { class: lampLit(i) ? "lit" : "" }, "<i></i>" + l.name + (lampLit(i) ? ", lit" : ""))));
    });
    if (done && !have("g5")) action("Open the mail drawer", () => inside("g5"));
    action("Step back", () => {
      letterInHand = null;
      dismiss();
    });
  }
  function lampsLit() {
    show("Three lamps", "<p>The last lamp warms from red to gold. Prairie, north woods, river towns: six people who never met, all on one map.</p><p>Below it a brass drawer marked MAIL clicks.</p>", "paper look", "Gallery V · the railroad map");
    action("Open the drawer", () => unlock("g5"));
  }

  // ---- Gallery VI: tune the decades --------------------------------------------------------
  const stations = (set) => (set === "tv" ? app.c.tv : app.c.radio);
  function tune(set) {
    const { s } = app;
    const dial = set === "tv" ? "channel" : "station";
    learn(set);
    show(
      set === "tv" ? "A console television" : "A cabinet radio",
      set === "tv"
        ? "<p>A walnut console from the 1970s. The channel knob turns with a clunk.</p>"
        : "<p>A floor radio from the 1930s. The dial glows, and three stations come in clearly.</p>",
      "puzzle set " + set,
      "Gallery VI · " + (set === "tv" ? "the family room" : "the parlor"),
    );
    bench("tuner", (box, redraw) => {
      const list = stations(set);
      const at = Math.min(s[dial], list.length - 1);
      const id = list[at];
      const p = programText[id];
      const knob = el("div", { class: "knob", role: "group", "aria-label": set === "tv" ? "Channel" : "Station" });
      box.append(knob);
      list.forEach((_, i) =>
        key(knob, "s" + i, STATIONS[set][i] + "", i === at && s.on === set, () => {
          s[dial] = i;
          s.on = set;
          sound(set === "tv" ? "clunk" : "static");
          hear(list[i]);
          redraw();
        }),
      );
      if (s.on === set) {
        box.append(el("p", { class: "caption" }, "<small>" + esc(p.label) + "</small>" + esc(p.body)));
        box.append(app.voice.button(() => p.body, "Play it again"));
      } else box.append(el("p", { class: "caption off" }, set === "tv" ? "The screen is dark. Turn the knob." : "Only a hum. Turn the dial."));
      const left = stations(set).filter((k) => !s.heard.includes(k)).length;
      box.append(el("p", { class: "aside" }, left ? left + (left === 1 ? " program" : " programs") + " here you haven’t heard yet." : "You’ve heard all three."));
    });
    action("Go to the program log", () => programLog());
    action("Switch it off", () => {
      s.on = null;
      app.voice.stop();
      changed();
      dismiss();
    });
  }
  function hear(id) {
    const { s } = app;
    if (!s.heard.includes(id)) s.heard.push(id);
    note("program:" + id);
    changed();
    setTimeout(() => app.voice.speak(programText[id].body, { pitch: programText[id].set === "tv" ? 1 : 0.9 }), 450);
  }
  let programInHand = null;
  function programLog() {
    const { s } = app;
    if (!shut("g6") && app.quick()) return unlock("g6");
    if (!shut("g6") && s.log.every((id, i) => id === PROGRAMS[i])) return onAir();
    learn("log");
    const done = shut("g6");
    show(
      "The program log",
      done ? "<p>Six broadcasts, oldest first.</p>" : "<p>Six rows, oldest at the top. Choose a broadcast you’ve heard, then its row.</p>",
      "puzzle wide log",
      "Gallery VI · the announcer’s desk",
    );
    let said = "";
    bench("log-table", (box, redraw) => {
      const rows = el("div", { class: "rows" });
      box.append(rows);
      s.log.forEach((id, i) => {
        const b = key(rows, "g" + i, "<b>" + (i + 1) + "</b><span>" + (id ? esc(programText[id].title) : programInHand ? "Write it here" : "") + "</span>" + (done ? "<em>" + esc(programText[id].why) + "</em>" : ""), null, () => {
          if (programInHand) {
            const from = s.log.indexOf(programInHand);
            if (from >= 0) s.log[from] = from === i ? null : s.log[i];
            s.log[i] = programInHand;
            programInHand = null;
            sound("chalk");
          } else if (id) {
            programInHand = id;
          } else return toast("Choose a broadcast first.");
          changed();
          said = "";
          if (!programInHand && s.log.every(Boolean)) {
            const right = s.log.filter((k, j) => k === PROGRAMS[j]).length;
            if (right === PROGRAMS.length) {
              note("log");
              return onAir();
            }
            said = right + " of 6 are in the right row.";
          }
          redraw();
        });
        b.disabled = done;
      });
      if (done) return;
      const side = el("div", { class: "log-side" });
      box.append(side);
      side.append(el("h3", {}, "Heard so far"));
      const chips = el("div", { class: "chips", role: "group", "aria-label": "Broadcasts" });
      side.append(chips);
      for (const id of s.heard)
        key(chips, "h" + id, esc(programText[id].title) + (s.log.includes(id) ? " <em>row " + (s.log.indexOf(id) + 1) + "</em>" : ""), programInHand === id, () => {
          programInHand = programInHand === id ? null : id;
          sound("paper");
          redraw();
        });
      if (!s.heard.length) side.append(el("p", { class: "aside" }, "Nothing yet. The radio is in the parlor corner and the television is in the family room."));
      if (programInHand) side.append(el("p", { class: "caption" }, esc(programText[programInHand].body)));
      side.append(el("output", { class: "bench-out", "aria-live": "polite" }, said));
    });
    if (done && !have("g6")) action("Open the desk drawer", () => inside("g6"));
    action("Step back", () => {
      programInHand = null;
      dismiss();
    });
  }
  function onAir() {
    show(
      "On the air",
      '<p>The log is right. Each broadcast gave itself away by what it already knew.</p><ul class="whys">' + PROGRAMS.map((k) => "<li><b>" + esc(programText[k].title) + ".</b> " + esc(programText[k].why) + "</li>").join("") + "</ul>",
      "paper look",
      "Gallery VI · the announcer’s desk",
    );
    action("Try the desk drawer", () => unlock("g6"));
  }

  // ---- The rotunda -----------------------------------------------------------------------------
  function tray() {
    const { s, c } = app;
    const waiting = trayTags(s);
    const taken = s.seen.includes("tray") || !waiting.length;
    learn(waiting.length ? "trayNote" : "tray");
    sound("paper");
    show(
      "The curator’s tray",
      "<p>A felt tray on the bench under the dome" + (taken ? ", with a note in it." : " holds " + (waiting.length === 1 ? "an object tag" : waiting.length + " object tags") + " and a note.") + "</p>" + app.docs.tray[1] + (taken ? "" : waiting.map((id) => tagHtml(c, id)).join("")),
      "paper",
      "The rotunda",
    );
    pin("tray");
    if (taken) return action("Done", dismiss);
    action(waiting.length === 1 ? "Take the tag" : "Take the tags", () => {
      learn("tray");
      for (const id of waiting) if (!have(id)) s.held.push(id);
      sound("take");
      changed();
      dismiss();
      toast("Tags from Gallery " + waiting.map((g) => TAGS[g].gallery).join(", ") + ".");
    });
    action("Leave them", dismiss);
  }
  function timelineCheck() {
    const { s } = app;
    const slots = BAYS.map((b, i) => [b, i]).filter(([b]) => !b.fixed);
    if (slots.some(([, i]) => !s.hung[i])) return;
    const right = slots.filter(([b, i]) => s.hung[i] === b.tag).length;
    if (right === slots.length) {
      sound("chime");
      note("timeline");
      toast("Every tag hangs under its date. Read the numbers left to right.");
    } else toast(right + " of 6 tags hang under the right date.");
  }
  function bay(i) {
    const { s, c } = app;
    const b = BAYS[i];
    if (b.fixed) {
      show(b.date, "<p>A framed picture and a printed label: <i>" + esc(b.fixed) + "</i> This one stays where it is.</p>", "paper look", "The rotunda · timeline");
      return action("Done", dismiss);
    }
    const hung = s.hung[i];
    show(
      b.date,
      hung ? "<p>A tag hangs on the brass hook:</p>" + tagHtml(c, hung) : "<p>An empty brass hook under the date.</p>" + (s.held.length ? "<p>Which tag goes here?</p>" : "<p>You have no tags in hand.</p>"),
      "paper look timeline",
      "The rotunda · timeline",
    );
    if (hung && !s.storeOpen)
      action("Take it down", () => {
        delete s.hung[i];
        s.held.push(hung);
        sound("hang");
        changed();
        bay(i);
      });
    else if (!hung)
      for (const id of s.held)
        action("Hang: " + TAGS[id].event, () => {
          s.held = s.held.filter((h) => h !== id);
          s.hung[i] = id;
          sound("hang");
          changed();
          dismiss();
          timelineCheck();
        }).className = "choice";
    action("Step back", dismiss);
  }
  // The keypad by the storage door.
  function storeDoor() {
    const { s, c } = app;
    if (s.storeOpen) {
      show("Collections storage", "<p>The heavy oak door stands open.</p>", "paper look", "The rotunda");
      return action("Done", dismiss);
    }
    learn("keypad");
    const length = 6;
    let typed = "";
    show(
      "Collections · staff only",
      '<p>A steel keypad beside the oak door, its light red. Six digits.</p><div class="keypad"><output class="keypad-read" aria-live="polite"></output><div class="keypad-keys" role="group" aria-label="Keys">' +
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((k) => '<button data-k="' + k + '" aria-label="' + (k === "⌫" ? "Delete" : k === "✓" ? "Enter" : k) + '">' + k + "</button>").join("") +
        "</div></div>",
      "puzzle keypad-dialog",
      "The rotunda",
    );
    const face = article.querySelector(".keypad-read");
    const paint = (text) => (face.textContent = text || typed.padEnd(length, "·").split("").join(" "));
    const press = (k) => {
      if (k === "⌫") typed = typed.slice(0, -1);
      else if (k === "✓") {
        if (typed.length < length) return paint();
        if (typed === c.code) return app.lastCards(openStore);
        sound("locked");
        typed = "";
        paint("ERROR");
        setTimeout(() => dialog.open && paint(), 700);
        return;
      } else if (typed.length < length) typed += k;
      sound("key");
      paint();
    };
    for (const b of article.querySelectorAll("[data-k]")) b.onclick = () => press(b.dataset.k);
    dialog.onkeydown = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
      else if (e.key === "Enter" && e.target.tagName !== "BUTTON") press("✓");
      else return;
      e.preventDefault();
    };
    paint();
    action("Step back", dismiss);
  }
  function openStore() {
    const { s } = app;
    s.storeOpen = true;
    s.theory.where = "storage";
    sound("open");
    setTimeout(() => sound("door"), 300);
    changed();
    show("The light turns green", "<p>The lock clunks back and the door swings in on cold, still air. Under the first light stands a grey steel cart with a 3 stencilled on its side.</p>", "paper look", "The rotunda");
    action("Go in", dismiss);
  }

  // ---- Collections storage ------------------------------------------------------------------------
  function cart(which) {
    const { s, c } = app;
    learn("cart");
    const onCart = c.folders.filter((f) => s.carrying !== f && s.loaded !== f);
    show(
      "Cart 3",
      "<p>" +
        (onCart.length === 2
          ? "Two archival folders lie on the top shelf, the same buff board, both shut. A condition slip is pasted to each cover."
          : onCart.length
            ? "One buff folder lies on the top shelf."
            : "The top shelf is empty now.") +
        " A rotation card is clipped to the handle.</p>",
      "paper look cart",
      "Collections storage",
    );
    const slips = el("div", { class: "slips" });
    article.append(slips);
    const name = { left: "Left", right: "Right" };
    c.folders.forEach((f, i) => {
      const side = i ? "right" : "left";
      const here = onCart.includes(f);
      const d = el(
        "div",
        { class: "folder-slip" + (here ? "" : " gone") + (which === f ? " near" : "") },
        "<small>" + name[side] + "-hand folder</small>" + (here ? slipText[f].map((t) => "<span>" + esc(t) + "</span>").join("") : "<span>" + (s.carrying === f ? "In your hands" : "In the case") + "</span>"),
      );
      slips.append(d);
      if (here) {
        const b = el("button", { type: "button" }, "Take this one");
        b.onclick = () => {
          const was = s.carrying;
          s.carrying = f;
          sound("take");
          changed();
          dismiss();
          toast(was ? "You put one folder back and take the other." : "You carry the folder flat, in both hands.");
        };
        d.append(b);
      }
    });
    learn("slips");
    action("Read the rotation card", () => read("rotation", ["Back to the cart", cart]));
    if (s.carrying)
      action("Put the folder back", () => {
        s.carrying = null;
        sound("paper");
        changed();
        cart();
      });
    action("Step back", dismiss);
  }
  function phone() {
    show("Staff phone", "<p>A grey desk phone on a shelf. The card above it says GUARD DESK · DIAL 0.</p><p>If you call, a guard will come for you, and that will be the end of it.</p>", "paper look", "Collections storage");
    action("Dial 0", () => {
      sound("ring");
      setTimeout(() => app.ending("escorted"), 1500);
      show("Ringing…", "<p>Two rings, and a calm voice: “Guard desk.”</p>", "paper look", "Collections storage");
    });
    action("Not now", dismiss);
  }
  // Pickers for what happened to the cart, shared by the notebook and the note.
  function pickers(parts, from, picked) {
    const box = el("div", { class: "theory" });
    article.append(box);
    const ask = { who: "Who moved the cart?", where: "Where is it now?", why: "Why?" };
    for (const part of parts) {
      const id = "theory-" + part;
      const label = el("label", { for: id }, ask[part]);
      const select = el("select", { id }, '<option value="">Not sure yet</option>' + THEORY[part].map(([k, t]) => '<option value="' + k + '">' + esc(t) + "</option>").join(""));
      select.value = from[part] || "";
      select.disabled = part === "where" && app.s.storeOpen;
      select.onchange = () => picked(part, select.value || null);
      box.append(label, select);
    }
  }
  function notepad() {
    const { s } = app;
    show("A notepad", "<p>A notepad and a pencil on the worktop. Ms. Halvorsen will want to know how her cart got in here.</p>", "paper note-page", "Collections storage");
    const draft = { who: s.note?.who || s.theory.who, why: s.note?.why || s.theory.why };
    pickers(["who", "why"], draft, (part, v) => {
      draft[part] = v;
      s.theory[part] = v;
      paint();
    });
    article.insertAdjacentHTML("beforeend", '<label class="note-label" for="note-text">Anything else, in your own words</label><textarea id="note-text" rows="2" maxlength="240"></textarea><p class="script note-draft"></p>');
    const words = article.querySelector("#note-text");
    words.value = s.note?.text || "";
    words.oninput = () => paint();
    const say = () => words.value.replace(/\s+/g, " ").trim().slice(0, 240);
    const leave = action(s.note ? "Change the note" : "Leave the note on the cart", () => {
      s.note = { ...draft, text: say() };
      sound("chalk");
      changed();
      dismiss();
      toast("You tuck the note under the cart’s rotation card.");
    });
    const paint = () => {
      const ready = draft.who && draft.why;
      leave.disabled = !ready;
      article.querySelector(".note-draft").textContent = ready ? noteText({ ...draft, text: say() }) : "";
    };
    paint();
    action("Not now", dismiss);
  }
  function stairDoor() {
    const { s } = app;
    if (s.carrying) {
      show("The stair door", "<p>You’re still holding a folder with one of the state’s two constitutions in it. It can’t leave the building.</p>", "paper look", "Collections storage");
      return action("Step back", dismiss);
    }
    show(
      "Stair B",
      "<p>A steel door with a push bar: the staff exit, down to the street where the buses wait.</p>" + (s.loaded ? "" : "<p>The case in Gallery III is still empty.</p>") + (s.note ? "" : "<p>You haven’t left a note.</p>"),
      "paper look",
      "Collections storage",
    );
    action("Push the bar and go", () => {
      sound("latch");
      if (s.loaded === "white") app.ending("wrong");
      else if (s.loaded === "blue") app.ending(!s.note ? "mystery" : app.noteRight() ? "second" : "halfstory");
      else app.ending("cart");
    });
    action("Not yet", dismiss);
  }
  function fireDoors() {
    learn("doors");
    show(
      "The fire doors",
      "<p>Steel doors, shut and latched. The red signs say <b>EMERGENCY EXIT ONLY</b>, <b>PUSH BAR TO OPEN</b> and <b>ALARM WILL SOUND</b>.</p><p>Your class is on the other side. So is everyone else in the museum.</p>",
      "paper look",
      "The hall",
    );
    action("Push the bar", () => {
      show("Really?", "<p>Your hand is on the bar. This isn’t an emergency, and it will be the loudest thing you’ve ever done.</p>", "paper look", "The hall");
      action("Push it", () => {
        sound("alarm");
        app.ending("alarm");
      });
      action("Take your hand away", dismiss);
    });
    action("Step back", dismiss);
  }

  return {
    open, inside, shut, have, pickers, theoryLabel,
    caseFront, caseBack, mapTable, reliefTable, turnGate, ledger, strongbox,
    causeBoard, benchDrawer, trunk, railMap, tune, programLog,
    tray, bay, storeDoor, cart, phone, notepad, stairDoor, fireDoors,
    plateTitle, onRadio: (id) => ON_RADIO.includes(id),
  };
}
