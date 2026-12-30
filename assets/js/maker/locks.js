// The kinds of lock, as the student meets them on a card.
//
//   lockBody(thing, { right, wrong, state, has }) returns elements for the card
//     right()        the lock opened
//     wrong(why, given)  it didn't. why: words to show, if there are any
//     state          this lock's own memory: { at, struck, first }
//     answered(i, first)  one question of a multiple choice was settled
import { h, prose } from "./dom.js";
import { bench, fits } from "./bench.js";
import { isRight, nearly, ARROWS } from "./mission.js";
import { shuffled } from "./shuffle.js";

const ARROW_ART = { U: "M12 19V5m-6 6 6-6 6 6", D: "M12 5v14m-6-6 6 6 6-6", L: "M19 12H5m6-6-6 6 6 6", R: "M5 12h14m-6-6 6 6-6 6" };
export function arrowIcon(way) {
  const box = h("span", { class: "arrow", role: "img", "aria-label": ARROWS[way] });
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW_ART[way]}"/></svg>`;
  return box;
}
export function lockBody(thing, tools) {
  // A machine to work by hand, or the same lock with plain buttons.
  const made = tools.hands && fits(thing, tools.width) && bench(thing, tools);
  return made || kinds[thing.lock.kind](thing, thing.lock, { state: {}, ...tools });
}
const unlock = (label = "Unlock") => h("button", { type: "submit", class: "main" }, label);
const form = (submit, ...children) =>
  h(
    "form",
    {
      class: "lock",
      onsubmit: (e) => {
        e.preventDefault();
        submit();
      },
    },
    ...children,
  );

const kinds = {
  code(thing, lock, { right, wrong, state }) {
    const boxes = [...lock.answer].map((_, i) =>
      h("input", { value: state.set?.[i] ?? "", inputmode: "numeric", autocomplete: "off", maxlength: "1", "aria-label": `Digit ${i + 1} of ${lock.answer.length}`, class: "digit" }),
    );
    const value = () => boxes.map((b) => b.value).join("");
    boxes.forEach((box, i) => {
      box.oninput = () => {
        const digits = box.value.replace(/\D/g, "");
        box.value = digits.slice(-1);
        if (box.value) (boxes[i + 1] || box).focus();
      };
      box.onfocus = () => box.select();
      box.onpaste = (e) => {
        e.preventDefault();
        const digits = e.clipboardData.getData("text").replace(/\D/g, "");
        [...digits].forEach((d, k) => boxes[i + k] && (boxes[i + k].value = d));
        boxes[Math.min(boxes.length - 1, i + digits.length)].focus();
      };
      box.onkeydown = (e) => {
        const go = e.key === "ArrowLeft" || (e.key === "Backspace" && !box.value) ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (!go || !boxes[i + go]) return;
        e.preventDefault();
        boxes[i + go].focus();
        if (e.key === "Backspace") boxes[i + go].value = "";
      };
    });
    return form(
      () => {
        if (value().length < boxes.length) return wrong("Fill in every digit.", null);
        state.set = value();
        if (isRight(lock, value())) return right();
        wrong("Not the right code.", value());
        boxes.forEach((b) => (b.value = ""));
        boxes[0].focus();
      },
      h("div", { class: "digits", role: "group", "aria-label": "Code" }, boxes),
      unlock(),
    );
  },

  word(thing, lock, { right, wrong }) {
    const box = h("input", { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", maxlength: "80", "aria-label": "Your answer", class: "word" });
    return form(
      () => {
        if (!box.value.trim()) return wrong("Type an answer.", null);
        if (isRight(lock, box.value)) return right();
        // A slip of the pen isn't a wrong answer.
        if (nearly(lock, box.value)) wrong("Close. Check your spelling.", null);
        else wrong("Not the right answer.", box.value);
        box.select();
      },
      box,
      unlock(),
    );
  },

  choice(thing, lock, { right, wrong, state, answered }) {
    const body = h("div", { class: "lock choice" });
    const show = (at, note) => {
      const q = lock.questions[at];
      state.struck ||= {};
      const struck = (state.struck[at] ||= []);
      const answers = q.o.map((option, i) =>
        h(
          "button",
          {
            type: "button",
            class: "answer",
            disabled: struck.includes(i),
            onclick: () => {
              if (i === q.c) {
                answered(at, !struck.length);
                state.at = at + 1;
                if (state.at >= lock.questions.length) return right();
                return show(state.at, "Correct.");
              }
              struck.push(i);
              answered(at, false, true);
              wrong(q.w || "Not that one.", option, !!q.w);
              show(at);
            },
          },
          h("b", { "aria-hidden": "true" }, "ABCD"[i]),
          h("span", {}, option),
        ),
      );
      body.replaceChildren(
        ...[
          lock.questions.length > 1 && h("p", { class: "step" }, (note ? note + " " : "") + `Question ${at + 1} of ${lock.questions.length}`),
          h("div", { class: "question" }, prose(q.q)),
          h("div", { class: "answers" }, answers),
        ].filter(Boolean),
      );
      if (note) answers[0].focus();
    };
    show(Math.min(state.at || 0, lock.questions.length - 1));
    return body;
  },

  // Select the items in order. Each takes the next number.
  order(thing, lock, { right, wrong }) {
    const shown = shuffled(lock.items, thing.id + "o");
    let picked = [];
    const rows = shown.map((item) =>
      h(
        "button",
        {
          type: "button",
          class: "answer",
          onclick: () => {
            picked = picked.includes(item) ? picked.filter((p) => p !== item) : [...picked, item];
            paint();
          },
        },
        h("b"),
        h("span", {}, item),
      ),
    );
    const go = unlock();
    const paint = () => {
      rows.forEach((row, i) => {
        const n = picked.indexOf(shown[i]);
        row.firstChild.textContent = n < 0 ? "" : n + 1;
        row.setAttribute("aria-pressed", String(n >= 0));
        row.setAttribute("aria-label", (n < 0 ? "" : n + 1 + ". ") + shown[i]);
      });
    };
    paint();
    return form(
      () => {
        if (picked.length < shown.length) return wrong("Number every item.", null);
        if (isRight(lock, picked)) return right();
        wrong("Not the right order.", picked.join(" > "));
      },
      h("p", { class: "step" }, "Select the items in order, first to last."),
      h("div", { class: "answers" }, rows),
      h("div", { class: "row" }, go, h("button", { type: "button", onclick: () => ((picked = []), paint()) }, "Clear")),
    );
  },

  // Select one from the left, then its partner on the right.
  match(thing, lock, { right, wrong, state }) {
    const lefts = lock.pairs.map((p) => p[0]);
    const rights = shuffled(
      lock.pairs.map((p) => p[1]),
      thing.id + "m",
    );
    const given = lefts.map((_, i) => (rights.includes(state.set?.[i]) ? state.set[i] : null));
    let now = Math.max(0, given.indexOf(null));
    const tag = (i) => String(i + 1);
    const a = lefts.map((t, i) => h("button", { type: "button", class: "answer", onclick: () => ((now = i), paint()) }, h("b", {}, tag(i)), h("span", {}, t)));
    const b = rights.map((t) =>
      h(
        "button",
        {
          type: "button",
          class: "answer",
          onclick: () => {
            const had = given.indexOf(t);
            if (had >= 0) given[had] = null;
            if (had !== now) given[now] = t;
            const next = given.indexOf(null);
            if (next >= 0) now = next;
            paint();
          },
        },
        h("b"),
        h("span", {}, t),
      ),
    );
    const paint = () => {
      if (given.some(Boolean)) state.set = [...given];
      a.forEach((el, i) => {
        el.setAttribute("aria-pressed", String(i === now));
        el.classList.toggle("paired", !!given[i]);
        el.setAttribute("aria-label", `${tag(i)}. ${lefts[i]}` + (given[i] ? `, matched with ${given[i]}` : ""));
      });
      b.forEach((el, i) => {
        const k = given.indexOf(rights[i]);
        el.firstChild.textContent = k < 0 ? "" : tag(k);
        el.classList.toggle("paired", k >= 0);
      });
    };
    paint();
    return form(
      () => {
        if (given.includes(null)) return wrong("Match every pair.", null);
        if (isRight(lock, given)) return right();
        const good = given.filter((g, i) => g === lock.pairs[i][1]).length;
        wrong(`${good} of ${given.length} pairs match.`, given.join(" / "));
      },
      h("p", { class: "step" }, "Select a numbered item, then its match."),
      h("div", { class: "pairs" }, h("div", { class: "answers" }, a), h("div", { class: "answers" }, b)),
      h("div", { class: "row" }, unlock(), h("button", { type: "button", onclick: () => (given.fill(null), (state.set = undefined), (now = 0), paint()) }, "Clear")),
    );
  },

  arrows(thing, lock, { right, wrong, state }) {
    let pressed = String(state.set || "").slice(0, lock.answer.length);
    const track = h("div", { class: "track", role: "status" });
    const paint = () => ((state.set = pressed || undefined), track.replaceChildren(...[...lock.answer].map((_, i) => (pressed[i] ? arrowIcon(pressed[i]) : h("span", { class: "arrow empty" })))));
    const press = (way) => {
      if (pressed.length < lock.answer.length) pressed += way;
      paint();
    };
    const pad = ["U", "L", "R", "D"].map((way) => h("button", { type: "button", class: "way way-" + way, onclick: () => press(way), title: ARROWS[way] }, arrowIcon(way)));
    paint();
    const el = form(
      () => {
        if (pressed.length < lock.answer.length) return wrong("Fill in every arrow.", null);
        if (isRight(lock, pressed)) return right();
        wrong("Not the right arrows.", pressed);
        pressed = "";
        paint();
      },
      track,
      h("div", { class: "ways" }, pad),
      h("div", { class: "row" }, unlock(), h("button", { type: "button", onclick: () => ((pressed = ""), paint()) }, "Clear")),
    );
    el.onkeydown = (e) => {
      const way = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key];
      if (way) {
        e.preventDefault();
        press(way);
      } else if (e.key === "Backspace") {
        pressed = pressed.slice(0, -1);
        paint();
      }
    };
    return el;
  },

  switches(thing, lock, { right, wrong, state }) {
    const on = lock.rows.map((_, i) => !!state.set?.[i]);
    const rows = lock.rows.map(([text], i) => h("button", { type: "button", class: "answer", "aria-pressed": "false", onclick: () => ((on[i] = !on[i]), (state.set = [...on]), paint()) }, h("b"), h("span", {}, text)));
    const paint = () => rows.forEach((r, i) => (r.setAttribute("aria-pressed", String(on[i])), (r.firstChild.textContent = on[i] ? "✓" : "")));
    paint();
    return form(
      () => {
        if (!on.includes(true)) return wrong("Select every true statement.", null);
        if (isRight(lock, on)) return right();
        wrong("Not yet. At least one is wrong.", on.join());
      },
      h("p", { class: "step" }, "Select every true statement."),
      h("div", { class: "answers" }, rows),
      unlock(),
    );
  },

  scale(thing, lock, { right, wrong, state }) {
    const left = [...(state.set || [])];
    const on = lock.weights.map((w) => left.includes(w) && !!left.splice(left.indexOf(w), 1));
    const rows = lock.weights.map((w, i) => h("button", { type: "button", class: "answer weight", "aria-pressed": String(on[i]), onclick: () => ((on[i] = !on[i]), (state.set = lock.weights.filter((_, k) => on[k])), rows[i].setAttribute("aria-pressed", String(on[i]))) }, h("span", {}, String(w))));
    return form(
      () => {
        const pick = lock.weights.filter((_, i) => on[i]);
        if (!pick.length) return wrong("Select weights first.", null);
        if (isRight(lock, pick)) return right();
        wrong(pick.reduce((a, b) => a + b, 0) > lock.goal ? "Too heavy on your side." : "Too light on your side.", pick.join());
      },
      h("p", { class: "step" }, "Select weights that balance this: ", h("b", {}, lock.load || String(lock.goal))),
      h("div", { class: "answers weights" }, rows),
      unlock(),
    );
  },

  clock(thing, lock, { right, wrong, state }) {
    const pick = (label, values) => h("select", { "aria-label": label }, h("option", { value: "" }, "–"), values.map((v) => h("option", { value: v }, v)));
    const hour = pick("Hour", Array.from({ length: 12 }, (_, i) => String(i || 12))),
      minute = pick("Minutes", Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0")));
    [hour.value, minute.value] = String(state.set || ":").split(":");
    return form(
      () => {
        if (!hour.value || !minute.value) return wrong("Set the hour and the minutes.", null);
        const said = (state.set = hour.value + ":" + minute.value);
        if (isRight(lock, said)) return right();
        wrong("Not the right time.", said);
      },
      h("div", { class: "time" }, hour, ":", minute),
      unlock(),
    );
  },

  gauge(thing, lock, { right, wrong, state }) {
    const box = h("input", { type: "number", value: String(state.set ?? ""), min: String(lock.min), max: String(lock.max), step: String(lock.step), class: "word", "aria-label": "Reading" + (lock.unit ? " in " + lock.unit : "") });
    return form(
      () => {
        if (box.value === "") return wrong("Type a reading.", null);
        state.set = Number(box.value);
        if (isRight(lock, box.value)) return right();
        wrong("Not the right reading.", box.value);
      },
      h("p", { class: "step" }, `Type a reading from ${lock.min} to ${lock.max}${lock.unit ? " " + lock.unit : ""}.`),
      box,
      unlock(),
    );
  },

  // Worked in the room itself (play.js). The card only sends them out.
  tags(thing, lock, { hunt, state }) {
    const n = lock.spots.length;
    return h("div", { class: "lock" }, h("p", { class: "step" }, `Hang ${n === 1 ? "a tag on the right object" : n + " tags on the right objects"} in the room${lock.ordered ? ", in order" : ""}. You can put the tags away at any time. Your choices are saved.`), h("button", { type: "button", class: "main", onclick: hunt }, state.picks?.length ? "Keep looking" : "Start looking"));
  },

  item(thing, lock, { right, items }) {
    const missing = items.filter((i) => !i.have);
    return form(
      () => !missing.length && right(),
      h(
        "ul",
        { class: "needs" },
        items.map((i) => h("li", { class: i.have ? "have" : "" }, h("span", {}, i.name), h("small", {}, i.have ? "You have this" : "Not found yet"))),
      ),
      !missing.length && unlock(items.length > 1 ? "Use these items" : "Use this item"),
    );
  },
};
