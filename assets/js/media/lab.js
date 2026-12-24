// Side B. These interactions share the room dialog, clock, save and audio
// paths, but have no access to the teacher's final-question gate.
import { audition, audible, stopTape } from "./sound.js";
import { cardKey, cutCopy, grille, dairySlip, emblems, signs, windowWords } from "./postcard.js";
import { records, bundles, proofCase, angles, drawProof, instructions, inks, colors, wind, cuts, timeline, cue, restoredText, tailText, dispositionNames } from "./proof.js";

export function lab(s, c, { show, action, dismiss, save, sound, toast, secret, keypad, room, article, inspect, workArea, read, learn, pocket }) {
  const p = s.proof, key = proofCase(c), card = cardKey(c.seed);
  const set = (title, body, tag = "Print lab  /  Yearbook staff") => show(title, body, "side-b", tag);
  const close = () => action("Step back", dismiss);
  const update = () => { save(); room.mark(); };
  function transport() {
    const bar = document.createElement("div");
    bar.className = "transport";
    bar.innerHTML = '<div class="tape-run" aria-hidden="true"><i></i></div><small role="status"></small>';
    const stop = action("■ Stop", () => { stopTape(); play(0); });
    bar.append(stop);
    article.append(bar);
    const status = bar.querySelector("small");
    const head = bar.querySelector("i");
    function play(seconds) {
      room.playTape(seconds);
      stop.disabled = !seconds;
      head.style.animation = "none";
      if (seconds && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void head.offsetWidth;
        head.style.animation = "media-run " + seconds + "s linear forwards";
      }
      status.textContent = !audible() ? "Muted · captions on" : seconds ? "Playing · " + Math.ceil(seconds) + " s" : "Stopped";
    }
    play(0);
    return async track => {
      if (!await audition(track,play) && audible() && bar.isConnected && stop.disabled) {
        status.textContent = "Transcript available";
      }
    };
  }
  function door() {
    if (p.open) return toast("The PRINT LAB door is unlocked. The light box is on the back counter.");
    keypad({
      title: "Print lab", eyebrow: "The door beside Study A",
      intro: "<p>A four-digit keypad, yellow with age, lit red. The label on it says <b>YEARBOOK STAFF 05–06</b>.</p><p>" +
        (s.serverIn ? "From the server: <i>print lab door = the minute i hit print on this. 24 hour, like the clock in there.</i>"
          : "Nobody has written the code anywhere on the door.") + "</p>",
      check: code => {
        if (code !== key.code) return false;
        p.open = true;
        sound("open");
        update();
        dismiss();
        toast("The latch releases. A light box is glowing on the back counter.");
        return true;
      },
    });
    if (s.serverIn) action("Check the print queue", () => read("queue", ["Back to the door", door]));
    close();
  }
  // Ms. Varga keeps the crank locked up with the chargers.
  function takeHandle(before = "") {
    if (p.handle) return;
    set("Inside the cart", before + "<p>Rows of Chromebooks, charging. On a hook over the top rack hangs a heavy little crank with a square end. There’s printer’s ink in the grip.</p><blockquote>AV — PRINT LAB<br>For the rolling bookcase. Ask first! — V.</blockquote>", "Chromebook cart");
    inspect("cart");
    const take = action("Take the crank", () => {
      p.handle = true;
      update();
      dismiss();
      sound("take");
      toast(p.registered ? "Crank in your folder. It fits beside the books in the print lab." : "Crank in your folder. Something in the print lab must take it.");
    });
    workArea().onpointerdown = e => {
      if (e.isPrimary && e.button === 0 && room.inspectHit(e) === "lab-crank") take.click();
    };
    close();
  }
  function proof(filmsOnly = false) {
    if (!p.open) return door();
    if (p.cuts === 2 && !filmsOnly) return windowCard();
    set("The last proof", '<p>Rotate each film until all three dots meet the black square. The top edge stays fixed.</p>' +
      '<canvas class="twin" width="720" height="720" role="img" aria-label="Three overprinted films with a target at top left"></canvas>' +
      '<div class="films"></div><output aria-live="polite"></output>', "Light box  /  Spring 2006");
    inspect("proof");
    const ctx = article.querySelector("canvas").getContext("2d");
    ctx.scale(2,2);
    const output = article.querySelector("output");
    const buttons = inks.map((ink,i) => {
      const b = action("↻ " + ink, () => {
        p.plate[i] = (p.plate[i]+1)%4;
        sound("paper");
        paint();
        update();
      });
      b.style.setProperty("--ink-color", colors[i]);
      article.querySelector(".films").append(b);
      return b;
    });
    function paint() {
      drawProof(ctx,p,key);
      const offsets = angles(p,key);
      const positions = ["aligned","upper right","lower right","lower left"];
      buttons.forEach((b,i) => {
        b.setAttribute("aria-label", "Turn " + inks[i] + " clockwise, " + positions[offsets[i]]);
        b.disabled = !offsets[i];
      });
      if (offsets.some(Boolean)) {
        output.textContent = offsets.filter(x => !x).length + " of 3 films aligned";
        return;
      }
      if (!p.registered) sound("chime");
      p.registered = true;
      output.innerHTML = "<strong>SEEN FROM THE BACK &nbsp;·&nbsp; " + instructions(key,true) + "</strong>" +
        (p.booth ? "The passage behind the books is open." :
        "You’ll be facing the front of it. " + (p.handle ? "Fit the crank beside the books." :
          "It needs a square crank. There’s a socket for one beside the books.")) +
        "<strong>WINDOW CARDS &nbsp;·&nbsp; FLAT FILE 0" + key.drawer + "</strong>" +
        (p.cuts === 2 ? "A strip of type is tucked under the films." : "The last line is in Kay’s handwriting. There’s a steel cabinet under the paper cutter.");
    }
    paint();
    if (p.cuts === 2) action("Read the window card", windowCard);
    close();
  }

  // Each metal pull selects the actual drawer. The index also lets keyboard
  // and touch players land on a particular pull without pixel hunting.
  function file(number = 0) {
    if (!p.open) return door();
    p.file = number;
    set("Flat file", '<div class="file-index twin" role="group" aria-label="Flat file drawers, top to bottom"></div>' +
      '<div class="contents" aria-live="polite"></div>', "Print lab  /  Student projects");
    inspect("file");
    const contents = article.querySelector(".contents");
    const folders = [
      "A charcoal skyline on thin tracing paper. The old water tower is still there.",
      "Ticket stubs for a spring concert. Each one says ADMIT TWO.",
      "An uncut sheet of bookplates. A tiny owl on the last one is fast asleep.",
      "Bus routes, drawn in bright ink. Someone marked a pothole with a skull.",
      "A stencil of a paper airplane. The wing tips are still blue with ink.",
      "Tiny strips of sunset for the yearbook endpapers. No two the same color.",
      "The rejected covers for the radio club. Every single one has a pun on it.",
    ];
    const drawers = folders.map((_, i) => {
      const b = action("0" + (i+1), () => select(p.file === i+1 ? 0 : i+1));
      b.setAttribute("aria-label", "Drawer " + (i+1));
      article.querySelector(".file-index").append(b);
      return b;
    });
    const take = action("Take a practice copy", () => {
      if (!p.registered || p.file !== card.drawer || p.stock) return;
      p.stock = true;
      p.file = 0;
      sound("paper");
      update();
      dismiss();
      toast("Practice copy in your folder. The trimmer is on top of the cabinet.");
    });
    function select(n) {
      p.file = n;
      drawers.forEach((b,i) => b.setAttribute("aria-pressed", String(n === i+1)));
      const match = n && p.registered && n === card.drawer;
      const line = !n ? "Seven shallow drawers. Each one holds a different project."
        : !p.registered ? "The sheets are unlabeled. The registration films on the light box are the index."
        : !match ? folders[n-1]
        : p.stock ? "The original window card stays in its folder. You have a copy."
        : "Under a stack of spare copies, a thin card with seven perforated tabs. Two edge bands hold them in place.";
      contents.innerHTML = "<p>" + line + "</p>" + (match ?
        "<blockquote>WINDOW CARDS &nbsp; / &nbsp; 06<br>Trim the two bands at our marks to free the windows. Jess drew them on page five. Keep the original safe. &nbsp; — K</blockquote>" :
        p.registered ? "<small>WINDOW CARDS &nbsp; / &nbsp; 0" + card.drawer + "</small>" : "");
      take.hidden = !match || p.stock;
      if (n) sound("drawer");
      update();
    }
    select(number);
    workArea().onpointerdown = e => {
      const name = room.inspectHit(e);
      if (name === "practice-copy" && !take.hidden) return take.click();
      if (name && /^lab-file-[1-7]$/.test(name)) drawers[Number(name.slice(-1))-1].click();
    };
    close();
  }
  function trim() {
    if (!p.open) return door();
    const hasMarks = s.items.includes("pages");
    const ready = p.stock && hasMarks && p.cuts < 2;
    const clue = !p.stock ? "A metal guide rides along the ruler. It takes a window card from the cabinet below. Check the films on the light box for the drawer number."
      : p.cuts === 2 ? "Seven little tabs have fallen out. Slip the card over the type on the light box."
      : !hasMarks ? "Two bands are marked HAT and BELL. Jess drew the two stops on page five. The copier still has it."
      : "Set the guide at the matching stamp, then lower the arm. The first edge is marked HAT. The second is BELL.";
    set("Paper trimmer", "<p>" + clue + "</p>" + (ready ?
      '<details class="reference"><summary>Unfold page five</summary>' + dairySlip(c.seed) + '</details>' +
      '<div class="rule twin"><div class="marks"></div><input type="range" min="0" max="4" step="1" value="2" aria-label="Paper guide"></div>' +
      '<output aria-live="polite"></output>' : ""), "Print lab  /  Window cards");
    inspect("trim");
    if (ready) {
      const slider = article.querySelector("input");
      const output = article.querySelector("output");
      const marks = signs.map((sign, i) => {
        const b = action(sign, () => align(i));
        b.setAttribute("aria-label","Set guide to " + emblems[i]);
        article.querySelector(".marks").append(b);
        return b;
      });
      function align(i) {
        slider.value = i;
        slider.setAttribute("aria-valuetext", emblems[i]);
        marks.forEach((b,j) => b.setAttribute("aria-pressed", String(i === j)));
        output.textContent = (p.cuts ? "2 / BELL" : "1 / HAT") + "   ·   " + emblems[i].toUpperCase();
        room.setGuide(i);
      }
      slider.oninput = () => align(+slider.value);
      align(2);
      const lower = action("Lower the arm", () => {
        if (!room.cutPaper()) return;
        const good = cutCopy(p,card,+slider.value);
        sound("cut");
        update();
        if (!good) {
          output.textContent = "The blade nicked a window. Fresh copy, back to the hat. Check both stamps on page five.";
        } else if (p.cuts === 1) {
          output.textContent = "Hat edge clean. Now set the guide for the bell.";
        } else {
          output.textContent = "Seven tabs drop free. Lay your window card on the light box.";
          lower.disabled = slider.disabled = true;
          marks.forEach(b => b.disabled = true);
        }
      });
      const board = workArea();
      const slide = point => {
        if (point && p.cuts < 2) align(Math.max(0, Math.min(4, Math.round((-6.469-point.x)/.042))));
      };
      board.onpointerdown = e => {
        if (p.cuts === 2 || !e.isPrimary || e.button !== 0) return;
        const part = room.inspectHit(e);
        if (part === "lab-arm") return lower.click();
        if (part !== "lab-trimmer") return;
        const point = room.workPoint(e);
        if (!point || Math.abs(point.x+6.469+.042*slider.value) > .045) return;
        board.setPointerCapture(e.pointerId);
      };
      board.onpointermove = e => {
        if (board.hasPointerCapture(e.pointerId)) slide(room.workPoint(e));
      };
    }
    close();
  }
  function windowCard() {
    set("The window trick", '<div class="strip"></div><output aria-live="polite"></output>' +
      (p.reply ? "<p>Jess was waiting with two root beers. Kay had arranged to meet her somewhere else. The two slips fit inside the same fold.</p>" :
        "<p>There are four notes on the same strip. Find the one Kay wrote to Jess.</p>"), "Light box  /  A private message");
    inspect("strip");
    const output = article.querySelector("output");
    const paint = () => {
      article.querySelector(".strip").innerHTML = grille(c.seed,key.variant,p.strip);
      output.textContent = p.strip == null ? "A strip of type under the films." : windowWords(c.seed,key.variant,p.strip).join(" · ");
    };
    function shift(to) {
      p.strip = to;
      sound("paper");
      update();
      paint();
    }
    paint();
    if (p.strip == null) action("Lay the card over the type", () => {
      shift((card.position + 1 + (c.seed % 3)) % 4);
      windowCard();
    });
    else if (!p.reply) {
      const left = action("← Back", () => move(-1));
      const right = action("Next →", () => move(1));
      function move(dir) {
        shift(p.strip + dir);
        limits();
      }
      function limits() {
        left.disabled = p.strip === 0;
        right.disabled = p.strip === 3;
      }
      limits();
      action("Trace this message", () => {
        if (p.strip !== card.position) {
          sound("locked");
          output.textContent = "That one is signed by somebody else. Check the top and bottom windows.";
          return;
        }
        p.reply = true;
        secret("reply");
        update();
        windowCard();
      });
    }
    action("Check the films", () => proof(true));
    close();
  }
  function socket() {
    if (!p.open) return door();
    if (p.booth) return toast("The case is against its stop. Walk through the opening beside the light box.");
    if (!p.registered || !p.handle) {
      set("A square socket", "<p>The bookcase sits on two narrow tracks that end at the wall. The brass fitting beside the books has a square hole in it.</p>" +
        "<blockquote>The crank lives in the Chromebook cart now, with the chargers. Ask first. — Ms. V</blockquote>" +
        (p.registered ? "" : "<p>Under that, an older label: <b>Set from the color proof</b>. There are three films on the light box.</p>"));
      inspect("drive");
      learn("socket");
      close();
      return;
    }
    if (!p.fitted) {
      set("A perfect fit", "<p>The crank’s square end matches the socket. A ratchet under the shelf clicks when you press against the books.</p>");
      inspect("drive");
      action("Fit the crank", () => { p.fitted = true; sound("latch"); update(); socket(); });
      close();
      return;
    }
    set("The rolling case", '<p>Drag the handle or use the buttons. Each click is a quarter turn. The films show the shaft from the back, and you’re at the front.</p><div class="drive"><span></span></div><strong>' +
      "SEEN FROM THE BACK · " + instructions(key,true) + '</strong><output aria-live="polite"></output>', "Case drive  /  Manual release");
    inspect("drive");
    const display = (reset = false) => {
      const steps = [0,1,0,-1,0];
      article.querySelector(".drive span").style.transform = "rotate(" + steps[p.winding]*key.winds[0]*90 + "deg)";
      article.querySelector("output").textContent = reset ? "Spring released. Back at zero." : p.winding + " of 4 clicks";
    };
    function turn(dir) {
      const ok = wind(p,key,dir);
      sound(ok ? "latch" : "locked");
      update();
      display(!ok);
      if (!ok && p.resets >= 2) article.querySelector("output").textContent += " From this side try " + instructions(key) + ".";
      if (p.booth) {
        dismiss();
        sound("crank");
        secret("studio");
        toast("The case rolls along the wall. Behind it, a pair of meters glow.");
      }
    }
    const dial = article.querySelector(".drive");
    const angle = event => {
      if (event.currentTarget !== dial) {
        const point = room.workPoint(event,"drive");
        if (!point) return null;
        const x = -8.56-point.x, y = 1.21-point.y;
        const r = Math.hypot(x,y);
        return r < .025 || (event.type === "pointerdown" && r > .185) ? null : Math.atan2(y,x);
      }
      const rect = dial.getBoundingClientRect();
      return Math.atan2(event.clientY-rect.top-rect.height/2,event.clientX-rect.left-rect.width/2);
    };
    let previous, arc = 0;
    const panel = workArea();
    panel.onpointerdown = dial.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      previous = angle(event);
      if (previous == null) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      arc = 0;
    };
    panel.onpointermove = dial.onpointermove = event => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId) || p.booth) return;
      const next = angle(event);
      if (next == null) return;
      const delta = next-previous;
      previous = next;
      arc += Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(arc) >= Math.PI*.45) {
        room.previewTurn(0);
        turn(Math.sign(arc));
        arc = 0;
      } else room.previewTurn(arc);
    };
    panel.onlostpointercapture = dial.onlostpointercapture = () => room.previewTurn(0);
    action("↶ Left", () => turn(-1));
    action("Right ↷", () => turn(1));
    display();
    close();
  }
  function deck() {
    if (!p.booth) return;
    if (p.restored) return transfer();
    set("Three loose cuts", "<blockquote>" + cue(key) + "</blockquote><p>Audition the clips. Splice them into the journey on Kay’s cue card. Each sound has a written caption.</p>" +
      '<div class="cuts"></div><p class="caption" aria-live="polite">Press ▷ on any cut to listen.</p><output aria-live="polite"></output>', "Sound booth  /  Quarter-inch tape");
    inspect("deck");
    const listen = transport();
    const buttons = [];
    const heard = new Set();
    for (const [i,id] of key.order.entries()) {
      const letter = "ABC"[i];
      const play = action("▷ " + letter, () => {
        heard.add(id);
        listen("clip" + id);
        article.querySelector(".caption").textContent = letter + " · " + cuts[id][1];
        paint();
      });
      play.setAttribute("aria-label", "Audition cut " + letter);
      const add = action("Splice " + letter, () => {
        p.splice.push(id);
        sound("click");
        update();
        paint();
      });
      buttons.push(add);
      article.querySelector(".cuts").append(play,add);
    }
    const undo = action("Undo splice", () => { p.splice.pop(); update(); paint(); });
    const run = action("Play assembly", () => {
      if (!timeline(key).every((id,i) => p.splice[i] === id)) {
        listen(p.splice.map(id => "clip"+id));
        sound("locked");
        const missed = timeline(key).findIndex((id,i) => p.splice[i] !== id);
        article.querySelector(".caption").textContent = "Check cut " + (missed+1) + ". You hear " + cuts[p.splice[missed]][0].toLowerCase() + " where Kay marked " + cuts[timeline(key)[missed]][0].toLowerCase() + ".";
        return;
      }
      p.restored = true;
      learn("tape");
      update();
      transfer(true);
    });
    function paint() {
      buttons.forEach((b,i) => b.disabled = p.splice.includes(key.order[i]));
      undo.disabled = !p.splice.length;
      run.disabled = p.splice.length !== 3;
      const reel = article.querySelector("output");
      reel.className = "splices";
      reel.setAttribute("aria-label","Tape sequence");
      reel.innerHTML = [0,1,2].map(i => {
        const id = p.splice[i];
        if (id == null) return "<b>–</b>";
        return "<b>" + "ABC"[key.order.indexOf(id)] + (heard.has(id) ? " · " + cuts[id][0].slice(4) : "") + "</b>";
      }).join("");
    }
    paint();
    close();
  }
  function folder(i) {
    const record = records(c)[i];
    if (!p.checked.includes(i)) p.checked.push(i);
    update();
    sound("paper");
    set(bundles[i] + " file", "<blockquote>STUDENT RADIO &nbsp; / &nbsp; MAY 2006<br>" +
      record.access + " &nbsp; • &nbsp; Take " + record.take + "<br><b>" + record.title +
      "</b><br>Reunion use permitted through the red leader only.<br><i>Producers: K.V. &nbsp; / &nbsp; J.M.</i></blockquote>" +
      (p.restored ? "<p>Compare the accession and take with the tape box in your notebook. File the matching release at the classroom display.</p>"
        : "<p>One of these releases belongs to the recording the radio club is looking for. You copy its details into your notebook.</p>"), "Research day  /  Source file");
    inspect("release-"+i);
    close();
  }
  function research() {
    const correct = records(c).find(r => r.match);
    set("Which release applies?", "<p>Three colored files are laid out on the classroom tables. Read the copies. A title alone can’t tell you which take was cleared.</p>" +
      (!p.restored ? "<p>You’d need the tape itself to compare its label. It’s in the sound booth, behind the books in the print lab.</p>" :
      "<blockquote>TAPE BOX &nbsp; / &nbsp; " + correct.access + " &nbsp; / &nbsp; Take " + correct.take + "</blockquote>") +
      (p.verified ? "<p>Release attached. Only the broadcast section has clearance.</p>" : '<output aria-live="polite"></output>'), "Research day  /  Source check");
    if (p.restored && !p.verified) records(c).forEach((record,i) => {
      const b = action(bundles[i] + " · " + (p.checked.includes(i) ? record.access + " / " + record.take : "unread"), () => {
        if (!record.match) {
          sound("locked");
          article.querySelector("output").textContent = record.take !== correct.take ? "Same collection, different take." : "Right take number, different collection.";
          return;
        }
        p.verified = true;
        sound("chime");
        update();
        research();
      });
      b.disabled = !p.checked.includes(i);
      b.className = "transfer";
    });
    close();
  }
  function transfer(auto = false) {
    // Played through to the red leader, the left-hand reel is nearly bare.
    const k = c.pieces.findIndex(piece => piece.where === "reel");
    const waiting = k >= 0 && !s.items.includes("piece-" + k);
    set("Side B", (waiting ? "<p>The tape runs through to the red leader and stops. There are only a few turns left on the left-hand reel, and something small and flat is taped to its hub.</p>" : "") + "<blockquote>" + restoredText(key) + "</blockquote>" +
      '<p class="leader">RED LEADER &nbsp; / &nbsp; END OF PROGRAM</p>' +
      (p.tail ? "<p>After the leader, a voice much closer to the mic.</p><blockquote>" + tailText(key) + "</blockquote>" : "<p>Another few feet of tape remain. In pencil on the hub, <i>Just between us.</i></p>") +
      (p.verified ? "<p>Release attached for the broadcast section only.</p>" :
        "<p>For a signed release, match the tape box in your notebook with a colored file at the classroom display.</p>") +
      (s.seen.includes("look:office-monitors") || p.disposition ? "<p>The radio club has asked for this recording for the reunion special.</p>"
        : "<p>The radio club wants this recording for the reunion special. Their request is on the staff office screen.</p>") +
      "<p>You can mark a transfer slip for Ms. Varga to send with your note, or leave the reel where it is.</p>", "Sound booth  /  Playback transcript");
    inspect(waiting ? "reel" : "deck");
    if (waiting) {
      const peel = action("Peel off the jigsaw piece", () => { stopTape(); pocket(k, "The left-hand reel"); });
      peel.className = "transfer first";
      workArea().onpointerdown = e => {
        if (e.isPrimary && e.button === 0 && room.inspectHit(e) === "sky-piece") peel.click();
      };
    }
    const listen = transport();
    const assembly = [...p.splice.map(id => "clip"+id), "master"+key.variant];
    if (auto) listen(auto === "tail" ? "tail"+key.variant : assembly);
    action("▷ Replay program", () => listen(assembly));
    action(p.tail ? "▷ Replay private tail" : "Listen past the leader", () => {
      p.tail = true;
      update();
      transfer("tail");
    });
    for (const [id, label] of Object.entries(dispositionNames)) {
      const b = action(label, () => {
        p.disposition = id;
        update();
        sound("paper");
        dismiss();
        toast("Transfer slip saved. Take your answer to the circulation counter.");
      });
      b.setAttribute("aria-pressed", String(p.disposition === id));
      b.className = "transfer";
    }
    if (p.disposition) action("Cancel transfer slip", () => { p.disposition = null; stopTape(); update(); transfer(); });
    close();
  }
  return { door, proof, file, trim, socket, deck, takeHandle, folder, research };
}
