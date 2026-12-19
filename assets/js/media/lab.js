// Side B. These interactions share the room dialog, clock, save and audio
// paths, but have no access to the teacher's final-question gate.
import { audition } from "./sound.js";
import { records, bundles, proofCase, angles, drawProof, instructions, inks, colors, wind, cuts, timeline, cue, restoredText, tailText, dispositionNames } from "./proof.js";

export function lab(s, c, { show, action, dismiss, save, sound, toast, secret, keypad, room, article }) {
  const p = s.proof, key = proofCase(c);
  const set = (title, body, tag = "Print lab  /  Yearbook staff") => show(title, body, "side-b", tag);
  function inspect(id) {
    const d = article.closest("dialog");
    d.classList.add("inspection");
    d.dataset.insert = id;
    room.mark();
  }
  const close = () => action("Step back", dismiss);
  const update = () => { save(); room.mark(); };
  function door() {
    if (p.open) return toast("The PRINT LAB door is unlocked. The light box is on the back counter.");
    if (!s.serverIn) {
      set("Print lab", "<p>The access pad is asleep. Someone has clipped a transfer request over the reader.</p><blockquote>Reunion radio special • Find the master for SIDE B. Two students made it here in 2006. Can we use it?</blockquote><p>Wake the old library server and open the print queue to activate the pad.</p>");
      close();
      return;
    }
    keypad({
      title: "Print lab", eyebrow: "Reunion project  /  Transfer request",
      intro: "<p>Use the <b>submitted time</b> on Jess’s job. The lab runs on a 24-hour clock. Ignore the jam and the restart.</p><p>Queue copy &nbsp;·&nbsp; " + c.sent.time + "</p>",
      check: code => {
        if (code !== key.code) return false;
        p.open = true;
        sound("open");
        update();
        dismiss();
        toast("The latch releases. A light box is glowing under the cabinets.");
        return true;
      },
    });
  }
  function takeHandle() {
    if (p.handle) return;
    set("A removable crank", "<p>Beside the chargers, a heavy little crank with a square drive. There’s printer’s ink in the knurling.</p><blockquote>AV • RETURN TO MIDDLE DRAWER<br>For the rolling case in the print lab.</blockquote>", "Staff office  /  Equipment loan");
    inspect("drawer");
    action("Borrow the crank", () => {
      p.handle = true;
      update();
      dismiss();
      sound("take");
      toast("Crank in your folder. Look for a square socket beside the books.");
    });
    close();
  }
  function proof() {
    if (!p.open) return door();
    set("The last proof", '<p>Rotate each film until all three dots meet the black square. The top edge stays fixed.</p>' +
      '<canvas width="720" height="720" role="img" aria-label="Three overprinted films with a target at top left"></canvas>' +
      '<div class="films"></div><output aria-live="polite"></output>', "Light box  /  Spring 2006");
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
      output.innerHTML = "<strong>BACK VIEW &nbsp;·&nbsp; " + instructions(key,true) + "</strong><br>These marks show the back of the mechanism. You’ll be facing its front. Borrow the AV crank from the middle drawer under the staff office’s back counter, past Study B. Fit it beside the books here.";
    }
    paint();
    close();
  }
  function socket() {
    if (!p.open) return door();
    if (p.booth) return toast("The case is against its stop. Walk through the opening beside the light box.");
    if (!p.registered || !p.handle) {
      set("A square socket", "<p>The bookcase sits on two narrow tracks that end at the wall. The brass fitting beside the books has a square hole in it.</p>" +
        (p.registered ? "<p>You need the AV crank. Try the middle drawer under the back counter of the staff office, just beyond Study B.</p>"
          : "<p>A label on the stile reads <b>Set from the colour proof</b>. There are three films on the light box.</p>"));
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
    set("The rolling case", '<p>Each click is a quarter turn. The proof shows the shaft from behind. You’re facing the front. Keep the order and mirror each turn.</p><div class="drive"><span></span></div><strong>' +
      "BACK VIEW · " + instructions(key,true) + '</strong><output aria-live="polite"></output>', "Case drive  /  Manual release");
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
      const rect = dial.getBoundingClientRect();
      return Math.atan2(event.clientY-rect.top-rect.height/2,event.clientX-rect.left-rect.width/2);
    };
    let previous, arc = 0;
    dial.onpointerdown = event => {
      dial.setPointerCapture(event.pointerId);
      previous = angle(event);
      arc = 0;
    };
    dial.onpointermove = event => {
      if (!dial.hasPointerCapture(event.pointerId) || p.booth) return;
      const next = angle(event), delta = next-previous;
      previous = next;
      arc += Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(arc) >= Math.PI*.45) {
        turn(Math.sign(arc));
        arc = 0;
      }
    };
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
    const buttons = [];
    for (const [i,id] of key.order.entries()) {
      const letter = "ABC"[i];
      const play = action("▷ " + letter, () => {
        audition("clip" + id, room.playTape);
        article.querySelector(".caption").textContent = letter + " · " + cuts[id][1];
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
        sound("locked");
        const missed = timeline(key).findIndex((id,i) => p.splice[i] !== id);
        article.querySelector(".caption").textContent = "Check cut " + (missed+1) + ". You hear " + cuts[p.splice[missed]][0].toLowerCase() + " where Kay marked " + cuts[timeline(key)[missed]][0].toLowerCase() + ".";
        return;
      }
      p.restored = true;
      update();
      audition("master" + key.variant, room.playTape);
      transfer();
    });
    function paint() {
      buttons.forEach((b,i) => b.disabled = p.splice.includes(key.order[i]));
      undo.disabled = !p.splice.length;
      run.disabled = p.splice.length !== 3;
      article.querySelector("output").textContent = [0,1,2].map(i =>
        i < p.splice.length ? "ABC"[key.order.indexOf(p.splice[i])] : "–").join("   /   ");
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
      "</b><br>Reunion use permitted through the red leader only.<br><i>K. Varga &nbsp; / &nbsp; J. Moreno</i></blockquote>" +
      (p.restored ? "<p>Compare the accession and take with the tape box in your notebook. File the matching release at the classroom display.</p>"
        : "<p>One of these releases belongs to the recording the radio club is looking for. You copy its details into your notebook.</p>"), "Research day  /  Source file");
    close();
  }
  function research() {
    const correct = records(c).find(r => r.match);
    set("Which release applies?", "<p>Three coloured files are laid out on the classroom tables. Read the copies. A title alone can’t tell you which take was cleared.</p>" +
      (!p.restored ? "<p>Find the Side B master to compare the reel label. Start at the old server by the 900s.</p>" :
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
  function transfer() {
    set("Side B", "<blockquote>" + restoredText(key) + "</blockquote>" +
      '<p class="leader">RED LEADER &nbsp; / &nbsp; END OF PROGRAM</p>' +
      (p.tail ? "<p>After the leader, a voice much closer to the mic.</p><blockquote>" + tailText(key) + "</blockquote>" : "<p>Another few feet of tape remain. In pencil on the hub, <i>Just between us.</i></p>") +
      (p.verified ? "<p>Release attached for the broadcast section only.</p>" :
        "<p>For a signed release, match the tape box in your notebook with a coloured file at the classroom display.</p>") +
      "<p>The reunion editor wants the recording. Mark a transfer slip or leave the reel here. Only your final note sends instructions to Ms. Varga.</p>", "Sound booth  /  Playback transcript");
    inspect("deck");
    action("▷ Replay program", () => audition("master" + key.variant, room.playTape));
    action(p.tail ? "▷ Replay private tail" : "Listen past the leader", () => {
      p.tail = true;
      audition("tail" + key.variant, room.playTape);
      update();
      transfer();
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
    if (p.disposition) action("Cancel transfer slip", () => { p.disposition = null; update(); transfer(); });
    close();
  }
  return { door, proof, socket, deck, takeHandle, folder, research };
}
