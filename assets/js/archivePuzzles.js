import {
  apertures,
  compass,
  hourText,
  lights,
  rotate,
  trace,
  turns,
  wrap,
  branches,
  cities,
  aheadText,
} from "./archiveCase.js";
import { lines } from "./archiveVoice.js";
const $ = (selector) => document.querySelector(selector);
const repeat = (count, fn) =>
  Array.from({ length: count }, (_, i) => fn(i)).join("");
const numeral = [
  "XII",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
];
const cardNo = (n) => String(n).padStart(3, "0");
const output = (value) => {
  $("article output").textContent = value;
};

export function mechanisms({
  state: s,
  puzzle: c,
  show,
  action,
  dismiss,
  learn,
  note,
  sound,
  toast,
  save,
  ward,
  speak,
}) {
  function ledger() {
    learn("ledger");
    show(
      "Inward cargo",
      '<p class="byline">Argosy · 14 November &nbsp; / &nbsp; Form 25</p><div class="manifest"></div>',
      "paper manifest-note",
      "Port of London &nbsp; • &nbsp; N ↑",
    );
    let plate = false;
    const draw = () => {
      const positions = apertures(s.sheet);
      $(".manifest").classList.toggle("covered", plate);
      $(".manifest").innerHTML = c.figures
        .map((number, i) => {
          const hole = positions.indexOf(i);
          return plate && hole < 0
            ? '<span aria-hidden="true"></span>'
            : '<span class="hole">' +
                (plate
                  ? "<small>" + ["I", "II", "III"][hole] + "</small>"
                  : "") +
                number +
                "</span>";
        })
        .join("");
      if (plate) {
        const compassPoint = ["↑", "→", "↓", "←"][s.sheet];
        output("Bow  " + compassPoint + "  " + compass[s.sheet].toUpperCase());
      }
    };
    draw();
    if (s.items.includes("grille")) {
      const lay = action("Lay brass grille", () => {
        plate = true;
        lay.hidden = true;
        sound("take");
        $("article").insertAdjacentHTML(
          "beforeend",
          '<output aria-live="polite"></output>',
        );
        for (const [text, step] of [
          ["↶ Turn left", -1],
          ["Turn right ↷", 1],
        ])
          action(text, () => {
            s.sheet = wrap(s.sheet + step, 4);
            sound("switch");
            draw();
            save();
          });
        draw();
      });
    }
  }
  function cards(first, offset = 0) {
    const lo = first + offset;
    show(
      "Crew index",
      '<div class="file-tabs">' +
        repeat(
          5,
          (i) =>
            '<button data-page="' +
            i +
            '" aria-pressed="' +
            (i * 10 === offset) +
            '">' +
            cardNo(first + i * 10) +
            "</button>",
        ) +
        '</div><div class="card-list">' +
        repeat(
          10,
          (i) =>
            '<button data-card="' + i + '">' + cardNo(lo + i) + "</button>",
        ) +
        "</div>",
      "folder browse",
      "Drawer " + cardNo(first) + " – " + cardNo(first + 49),
    );
    for (const b of document.querySelectorAll("[data-page]"))
      b.onclick = () => {
        sound("paper");
        cards(first, Number(b.dataset.page) * 10);
      };
    for (const b of document.querySelectorAll("[data-card]"))
      b.onclick = () => {
        const id = lo + Number(b.dataset.card);
        sound("paper");
        if (id === c.file) {
          if (s.seen.includes("carbon")) note("carbon");
          else carbon();
          return;
        }
        const struck = c.ribbon.find(([, n]) => n === id);
        if (struck) {
          const [last, initial] = struck[0].split(" ");
          show(
            "File " + cardNo(id),
            '<p class="file-note">' +
              last[0] +
              last.slice(1).toLowerCase() +
              ", " +
              initial +
              '.<br>Night crew · SS Argosy<br>Lost at sea, 17 November 1936</p><p class="stamped">Struck off</p>',
            "folder",
            "Personnel",
          );
          action("Back to drawer", () => cards(first, offset));
          return;
        }
        const surname = [
          "Keating",
          "Vance",
          "Arlen",
          "Price",
          "Crowley",
          "Simmonds",
          "Shaw",
          "Barry",
          "Nash",
          "Harper",
          "Cain",
          "Brooks",
          "Hobbs",
          "Bell",
          "Kemp",
        ];
        const role = [
          "Steward",
          "Porter",
          "Stock clerk",
          "Sailmaker",
          "Winch driver",
          "Boatswain",
          "Rigger",
        ];
        show(
          "File " + cardNo(id),
          '<p class="file-note">' +
            surname[id % surname.length] +
            ", " +
            String.fromCharCode(65 + (id % 26)) +
            ".<br>" +
            role[id % role.length] +
            '<br>Wages settled, 1935</p><p class="stamped">Closed</p>',
          "folder",
          "Personnel",
        );
        action("Back to drawer", () => cards(first, offset));
      };
  }
  function carbon() {
    show(
      "A. Ward",
      '<p>Signal clerk · SS Argosy<br>The top sheet is gone. Shallow grooves cross the carbon paper.</p><div class="sheet"><div>PRIVATE EXCHANGE<br>Extension ' +
        c.extension +
        '</div><canvas width="360" height="132" aria-label="Carbon impression"></canvas></div><output aria-live="polite">Soft graphite</output>',
      "folder rubbing",
      "Crew file &nbsp; • &nbsp; " + c.file,
    );
    const page = $(".sheet canvas"),
      ctx = page.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#e5c99c";
    ctx.fillRect(0, 0, 360, 132);
    ctx.fillStyle = "#422c1515";
    for (let i = 0; i < 11500; i++)
      ctx.fillRect(Math.random() * 360, Math.random() * 132, 2, 1);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = 52;
    let previous,
      strip = 0,
      finished = false;
    function mark(a, b) {
      if (finished) return;
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.stroke();
      const pixels = ctx.getImageData(0, 0, 360, 132).data;
      let count = 0;
      for (let i = 3; i < pixels.length; i += 32) if (pixels[i] < 40) count++;
      if (count > 4120) {
        finished = true;
        ctx.clearRect(0, 0, 360, 132);
        learn("carbon");
        sound("paper");
        output("Copied to the journal.");
        shade.hidden = true;
        action("Put away", dismiss).focus();
      }
    }
    const draw = (e) => {
      const r = page.getBoundingClientRect();
      const pos = [
        (360 * (e.clientX - r.x)) / r.width,
        (132 * (e.clientY - r.y)) / r.height,
      ];
      mark(previous || pos, pos);
      previous = pos;
    };
    page.onpointerdown = (e) => {
      previous = undefined;
      page.setPointerCapture(e.pointerId);
      draw(e);
    };
    page.onpointermove = (e) => {
      if (page.hasPointerCapture(e.pointerId)) draw(e);
    };
    const shade = action("Shade with pencil", () => {
      sound("paper");
      const x = 22 + 48 * strip++;
      mark([x, 0], [x, 132]);
    });
  }
  function phone() {
    let digits = "";
    const positions = Array.from({ length: 10 }, (_, i) => {
      const angle = 0.23 + 0.522 * i;
      return (
        "left:" +
        (50 + 37 * Math.cos(angle)) +
        "%;top:" +
        (50 - 37 * Math.sin(angle)) +
        "%"
      );
    });
    show(
      "Private exchange",
      '<div class="rotary"><div class="number-ring">' +
        repeat(
          10,
          (i) =>
            '<button aria-label="' +
            ((i + 1) % 10) +
            '" style="' +
            positions[i] +
            '">' +
            ((i + 1) % 10) +
            "</button>",
        ) +
        '</div><div class="rotor" aria-hidden="true">' +
        positions.map((at) => '<i style="' + at + '"></i>').join("") +
        '</div><b>LON<br>2038</b><span aria-hidden="true"></span></div><output aria-live="polite">Dial tone</output>',
      "phone",
      "London Mercantile Line",
    );
    const rotor = $(".rotor");
    const turn = (n) => 0.61 + 0.522 * ((Number(n) || 10) - 1);
    let spinning;
    function spin(angle, manual) {
      spinning?.cancel();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const home = { transform: "rotate(0rad)" },
        end = { transform: "rotate(" + angle + "rad)" };
      spinning = rotor.animate(manual ? [end, home] : [home, end, home], {
        duration: manual ? Math.max(135, angle * 110) : 320,
        easing: manual ? "ease-out" : "ease-in-out",
      });
    }
    function enter(n, dragged = false) {
      if (digits.length === 4) digits = "";
      digits += n;
      sound("dial", n);
      output(digits.split("").join(" · "));
      spin(turn(n), dragged);
    }
    // The brass finger stop is fixed. The ten holes rotate above the number
    // card and spring back as pulses sound. Keys and short taps work too.
    let hold;
    for (const b of document.querySelectorAll(".number-ring button")) {
      const n = b.textContent;
      b.onclick = (e) => {
        if (!e.detail) enter(n);
      };
      b.onpointerdown = (e) => {
        if (hold || e.button !== 0) return;
        spinning?.cancel();
        const r = rotor.getBoundingClientRect();
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        const angle = Math.atan2(e.clientY - y, e.clientX - x);
        hold = { id: e.pointerId, x, y, angle, amount: 0 };
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove = (e) => {
        if (hold?.id !== e.pointerId) return;
        const angle = Math.atan2(e.clientY - hold.y, e.clientX - hold.x);
        const delta = angle - hold.angle;
        hold.angle = angle;
        hold.amount = Math.min(
          turn(n),
          Math.max(
            0,
            hold.amount + Math.atan2(Math.sin(delta), Math.cos(delta)),
          ),
        );
        rotor.style.transform = "rotate(" + hold.amount + "rad)";
      };
      b.onpointerup = (e) => {
        if (hold?.id !== e.pointerId) return;
        const { amount } = hold;
        hold = null;
        rotor.style.transform = "";
        if (amount < 0.14) enter(n);
        else if (amount > turn(n) - 0.21) enter(n, true);
        else {
          spin(amount, true);
          sound("tick");
          output("The dial sprang back short of the stop.");
        }
      };
      b.onpointercancel = b.onlostpointercapture = (e) => {
        if (hold?.id !== e.pointerId) return;
        hold = null;
        rotor.style.transform = "";
      };
    }
    const call = action("Connect", () => {
      const line = digits;
      digits = "";
      sound(
        [String(c.extension), "100", "261", "313", "647"].includes(line)
          ? "phone"
          : "busy",
      );
      if (line === String(c.extension)) return note("call");
      output(
        {
          100: lines["line-100"].text,
          261:
            "Greenwich time signal. " +
            c.city.city +
            " is " +
            aheadText(c.city) +
            " London tonight.",
          313: lines["line-313"].text,
          647: lines["line-647"].text,
          2038: "Your own receiver is off the hook.",
        }[line] || "No reply.",
      );
      const clip = line === "261" ? "261-" + cities.indexOf(c.city) : line;
      if (lines["line-" + clip]) speak(["line-" + clip], 1);
    });
    action("Clear", () => {
      digits = "";
      output("Dial tone");
    });
    $("dialog").onkeydown = (e) => {
      if (/^[0-9]$/.test(e.key)) enter(e.key);
      if (e.key === "Enter" && digits.length >= 3) {
        e.preventDefault();
        call.click();
      }
    };
  }
  function openClock() {
    s.clockOpen = true;
    sound("clock");
    save();
    dismiss();
    toast("Something clicks below the pendulum.");
  }
  function clock() {
    if (s.clockOpen) {
      toast("The escapement is running again.");
      return;
    }
    // Quick lessons: the slip alone sets the clock going, once it can be wound.
    if (ward.quick) {
      if (!s.items.includes("winder")) {
        toast("An empty square winding socket. You need something to wind it.");
        return;
      }
      return ward.only(
        "clock",
        "The longcase clock",
        "timepiece",
        "Greenwich &nbsp; • &nbsp; London",
        openClock,
      );
    }
    show(
      "The longcase clock",
      '<div class="clock-dial">' +
        repeat(
          12,
          (i) =>
            '<span style="transform:rotate(' +
            30 * i +
            "deg) translateY(-93px) rotate(" +
            -30 * i +
            'deg)">' +
            numeral[i] +
            "</span>",
        ) +
        '<div class="hour"></div><div class="minute"></div></div><output aria-live="polite"></output><div class="gear-row"></div>',
      "timepiece",
      "Greenwich &nbsp; • &nbsp; London",
    );
    let held = false;
    ward.slip("clock", () => held && setTimeout(openClock, 900));
    function adjust(delta) {
      if (delta) {
        sound("tick");
        held = false;
      }
      s.clock = wrap(s.clock + delta, 720);
      $(".hour").style.transform = "rotate(" + s.clock / 2 + "deg)";
      $(".minute").style.transform = "rotate(" + s.clock * 6 + "deg)";
      output(
        (s.clock < 60 ? "12" : hourText(s.clock).slice(0, 2)) +
          hourText(s.clock).slice(2),
      );
      save();
    }
    adjust(0);
    for (const [label, value] of [
      ["− hour", -60],
      ["+ hour", 60],
      ["− 5 min", -5],
      ["+ 5 min", 5],
    ]) {
      const b = action(label, () => adjust(value));
      $(".gear-row").append(b);
    }
    const dial = $(".clock-dial");
    let hand;
    function setTime(e) {
      const rect = dial.getBoundingClientRect(),
        x = e.clientX - (rect.x + rect.width / 2),
        y = e.clientY - (rect.y + rect.height / 2);
      if (e.type === "pointerdown")
        hand = Math.hypot(x, y) < rect.width * 0.28 ? "hour" : "minute";
      if (Math.hypot(x, y) < 15) return;
      const stop = wrap(Math.round((Math.atan2(x, -y) * 6) / Math.PI), 12);
      const delta =
        hand === "minute"
          ? stop * 5 - (s.clock % 60)
          : 60 * (stop - Math.floor(s.clock / 60));
      if (delta) adjust(delta);
    }
    dial.onpointerdown = (e) => {
      dial.setPointerCapture(e.pointerId);
      setTime(e);
    };
    dial.onpointermove = (e) => {
      if (dial.hasPointerCapture(e.pointerId)) setTime(e);
    };
    action("Wind", () => {
      if (!s.items.includes("winder")) {
        output("An empty square winding socket.");
        return;
      }
      if (s.clock !== c.solution) {
        sound("busy");
        output("The spring slips back.");
        return;
      }
      if (!ward.ready("clock")) {
        held = true;
        sound("busy");
        output("Ada’s ward still holds. Set it below.");
        return;
      }
      openClock();
    });
  }
  function openSafe() {
    s.safeOpen = true;
    save();
    dismiss();
    sound("unlock");
  }
  function combination() {
    if (ward.quick)
      return ward.only(
        "safe",
        "Sterling",
        "lock",
        "Safe &amp; Lock Co. &nbsp; • &nbsp; London",
        openSafe,
      );
    show(
      "Sterling",
      '<p class="engraved">COURSES &nbsp; / &nbsp; N = XII</p><div class="dial" role="slider" aria-label="Combination dial" tabindex="0" aria-valuemin="1" aria-valuemax="12" aria-valuenow="12"><div class="hand"></div><b>12</b>' +
        repeat(
          12,
          (i) =>
            '<span style="transform:rotate(' +
            i * 30 +
            "deg) translateY(-77px) rotate(" +
            -i * 30 +
            'deg)">' +
            (i || 12) +
            "</span>",
        ) +
        '</div><output aria-live="polite"></output>',
      "lock",
      "Safe &amp; Lock Co. &nbsp; • &nbsp; London",
    );
    let held = false;
    ward.slip("safe", () => held && setTimeout(openSafe, 900));
    const dial = $(".dial");
    let ticks = 0,
      last = 0,
      stops = [];
    const draw = () =>
      output(
        turns
          .map((dir, i) => (dir === 1 ? "↻ " : "↺ ") + (stops[i]?.place || "—"))
          .join("    "),
      );
    draw();
    function step(n) {
      if (n) last = Math.sign(n);
      ticks += n;
      $(".hand").style.transform = "rotate(" + ticks * 30 + "deg)";
      $(".dial b").textContent = wrap(ticks, 12) || 12;
      dial.setAttribute("aria-valuenow", $(".dial b").textContent);
      if (n) sound("tick");
    }
    function point(e) {
      const r = dial.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * 0.13) return;
      const target = Math.round((Math.atan2(x, -y) * 6) / Math.PI);
      let diff = wrap(target - ticks, 12);
      if (e.type === "pointerdown") {
        if (diff === 0 && !last) diff = 12 * turns[stops.length];
        else if (diff > 0 && turns[stops.length] === -1) diff -= 12;
      } else if (diff > 6) diff -= 12;
      if (diff) step(diff);
    }
    dial.onpointerdown = (e) => {
      dial.setPointerCapture(e.pointerId);
      point(e);
    };
    dial.onpointermove = (e) => {
      if (dial.hasPointerCapture(e.pointerId)) point(e);
    };
    dial.onkeydown = (e) => {
      if (
        [
          "ArrowRight",
          "ArrowUp",
          "ArrowLeft",
          "ArrowDown",
          "Enter",
          " ",
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (e.key === "Enter" || e.key === " ") stop.click();
        else step(e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : -1);
      }
    };
    function reset() {
      held = false;
      last = ticks = 0;
      stops = [];
      step(0);
      draw();
    }
    action("↶ Left", () => step(-1));
    const stop = action("Set", () => {
      if (!last) {
        output("Turn the dial first.");
        return;
      }
      stops.push({ place: wrap(ticks, 12) || 12, dir: last });
      last = 0;
      sound("tick");
      draw();
      if (stops.length < 3) return;
      if (
        stops.every(
          ({ place, dir }, i) => place === c.bearings[i] && dir === turns[i],
        )
      ) {
        if (ward.ready("safe")) return openSafe();
        // The code stays dialled. Setting the ward now draws the bolt.
        held = true;
        sound("busy");
        output("Ada’s ward still holds. Set it below.");
      } else {
        reset();
        sound("busy");
        output("The tumblers fall back.");
      }
    });
    action("Right ↷", () => step(1));
    $("article").append(document.createElement("br"));
    action("Reset dial", reset);
  }
  function chart() {
    learn("chart");
    show(
      "Lower estuary",
      '<div class="pilot-chart"><svg viewBox="0 0 576 475" aria-label="Pilotage chart"><defs><pattern id="grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M0 27V0H27" stroke="#4a573c" opacity=".24"/></pattern></defs><path d="M0 0h103q30 40-39 91t-13 81Q19 162 0 202ZM461 0l5 41q-46 26 19 36t91 80V0ZM0 326q67-24 67 28t85 73q24 2 36 48H0ZM576 285q-85 46-57 68t-12 48q-62-17-76 74h145Z" fill="#84734f52"/><rect width="576" height="475" fill="url(#grid)"/>' +
        lights
          .map(
            ([name, x, y]) =>
              '<g><circle cx="' +
              x +
              '" cy="' +
              y +
              '" r="11"/><path d="M' +
              (x - 6) +
              " " +
              y +
              'h12m-6 -6v12"/></g>',
          )
          .join("") +
        '<g id="ruler"></g></svg>' +
        lights
          .map(
            ([name, x, y], i) =>
              '<button data-buoy="' +
              i +
              '" style="left:' +
              x / 5.76 +
              "%;top:" +
              y / 4.75 +
              '%">' +
              name +
              "</button>",
          )
          .join("") +
        '</div><output aria-live="polite">Select two lights to lay the plotter.</output><p class="legend">True north ↑ &nbsp; / &nbsp; One division = 30°</p>',
      "paper chart",
      "London Pilotage Office",
    );
    let from = null;
    const ruler = $("#ruler");
    document.querySelectorAll("[data-buoy]").forEach(
      (b, i) =>
        (b.onclick = () => {
          sound("paper");
          if (from === null || from === i) {
            from = i;
            output(lights[i][0] + " →");
            ruler.innerHTML =
              '<circle cx="' +
              lights[i][1] +
              '" cy="' +
              lights[i][2] +
              '" r="19"/>';
            return;
          }
          const [a, x, y] = lights[from],
            [z, u, v] = lights[i];
          const ticks = repeat(
            12,
            (k) =>
              '<path transform="rotate(' +
              k * 30 +
              ')" d="M0 -55v' +
              (k % 3 ? 10 : 16) +
              '"/>',
          );
          ruler.innerHTML =
            '<g transform="translate(' +
            x +
            " " +
            y +
            ')"><circle r="54"/>' +
            ticks +
            '<path d="M-6 -40 0 -56 6 -40Z"/></g><path stroke-dasharray="9 4" d="M' +
            x +
            " " +
            y +
            "L" +
            u +
            " " +
            v +
            '"/>';
          output(a + " → " + z);
          from = null;
        }),
    );
    action("Clear plotter", () => {
      from = null;
      ruler.innerHTML = "";
      output("Select two lights to lay the plotter.");
    });
  }
  function switchboard() {
    if (s.sent) {
      toast("Both copies have gone through.");
      return;
    }
    show(
      "Cable relay",
      '<div class="relay"><span class="source">In</span><span class="press">Press</span><span class="union">Union</span><div class="switches"></div></div><output aria-live="polite">Line isolated</output><p>All sixteen contacts must carry the signal. No open ends.</p>',
      "board",
      "London &nbsp; / &nbsp; Transmission",
    );
    const buttons = s.patch.map((mask, i) => {
      const b = action("", () => {
        s.patch[i] = rotate(s.patch[i]);
        save();
        sound("switch");
        draw(false);
      });
      $(".switches").append(b);
      return b;
    });
    function draw(test) {
      const wired = trace(s.patch);
      buttons.forEach((b, i) => {
        const mask = s.patch[i];
        const directions = ["north", "east", "south", "west"].filter(
          (_, d) => mask & (1 << d),
        );
        b.setAttribute(
          "aria-label",
          "Relay " + (i + 1) + ", " + directions.join(" "),
        );
        b.className = test && wired.power.has(i) ? "on" : "";
        if (test && wired.leaks.has(i)) b.classList.add("break");
        b.innerHTML =
          '<svg viewBox="0 0 40 40">' +
          repeat(4, (d) =>
            mask & (1 << d)
              ? '<path d="M20 20V0" transform="rotate(' + d * 90 + ' 20 20)"/>'
              : "",
          ) +
          '<circle cx="20" cy="20" r="3"/></svg>';
      });
      output(
        !test
          ? "Line isolated"
          : wired.online
            ? "Line clear. Both receivers live."
            : wired.power.size + " / 16 contacts live",
      );
      send.hidden = route.hidden = !test || !wired.online;
    }
    action("Test line", () => {
      sound("switch");
      draw(true);
    });
    // The press wire needs no address. The union one goes to the branch the
    // crew pay their dues to, which is written beside every signature.
    let branch = null;
    const route = document.createElement("div");
    route.className = "branches";
    route.setAttribute("role", "group");
    route.setAttribute("aria-label", "Union branch");
    route.innerHTML =
      "<span>Union branch</span>" +
      branches.map((name) => "<button>" + name + "</button>").join("");
    const offices = [...route.querySelectorAll("button")];
    offices.forEach((b, i) => {
      b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        branch = i;
        sound("switch");
        offices.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        output("Union line set to " + branches[i] + ".");
      };
    });
    $("article").append(route);
    const send = action("Transmit", () => {
      if (!s.items.includes("register")) {
        output("There’s no register to transmit.");
        return;
      }
      if (branch === null) {
        output("Which union branch? Set the line first.");
        return;
      }
      if (branches[branch] !== c.branch) {
        sound("busy");
        output(branches[branch] + " replies: “No such members here. Try their own branch.”");
        return;
      }
      s.sent = true;
      save();
      sound("cable");
      dismiss();
      toast("Union and evening press both acknowledge receipt.");
    });
    draw(trace(s.patch).online);
  }
  function openTrunk() {
    s.trunkOpen = true;
    sound("unlock");
    save();
    dismiss();
  }
  function trunk() {
    if (ward.quick)
      return ward.only(
        "trunk",
        "Dispatch case",
        "baggage",
        "London &nbsp; • &nbsp; Luggage",
        openTrunk,
      );
    show(
      "Dispatch case",
      '<p class="tag">H. Hale &nbsp; / &nbsp; Calais &nbsp; · &nbsp; 08.00</p><div class="wheels">' +
        repeat(
          3,
          (i) =>
            '<div><button aria-label="Advance wheel ' +
            (i + 1) +
            '">▴</button><b></b><button aria-label="Reverse wheel ' +
            (i + 1) +
            '">▾</button></div>',
        ) +
        '</div><output aria-live="polite"></output>',
      "baggage",
      "London &nbsp; • &nbsp; Luggage",
    );
    let held = false;
    ward.slip("trunk", () => held && setTimeout(openTrunk, 900));
    const wheels = document.querySelectorAll(".wheels div");
    wheels.forEach((wheel, i) => {
      const digit = wheel.querySelector("b");
      function adjust(amount) {
        if (amount) {
          sound("tick");
          held = false;
        }
        s.wheels[i] = wrap(s.wheels[i] + amount, 10);
        digit.textContent = s.wheels[i];
        output("");
        save();
      }
      adjust(0);
      wheel.firstChild.onclick = () => adjust(1);
      wheel.lastChild.onclick = () => adjust(-1);
      let y;
      digit.onpointerdown = (e) => {
        digit.setPointerCapture(e.pointerId);
        y = e.clientY;
      };
      digit.onpointermove = (e) => {
        if (!digit.hasPointerCapture(e.pointerId)) return;
        const ticks = Math.trunc((y - e.clientY) / 19);
        if (ticks) {
          adjust(ticks);
          y -= ticks * 19;
        }
      };
    });
    action("Release catches", () => {
      if (!s.wheels.every((value, i) => value === c.wheels[i])) {
        sound("busy");
        output("The catches hold.");
        return;
      }
      if (!ward.ready("trunk")) {
        held = true;
        sound("busy");
        output("Ada’s ward still holds. Set it below.");
        return;
      }
      openTrunk();
    });
  }
  return {
    ledger,
    cards,
    phone,
    clock,
    combination,
    chart,
    switchboard,
    trunk,
  };
}
