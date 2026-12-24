// Handling evidence and hardware. The player marks the register in their
// own order. No sorting, auto-entry or implicit check against the solution.
import { loanAt } from "./loans.js";

export function loanNotes(c,s) {
  const entries = s.loans.map(i => c.rows[i]).filter(Boolean);
  if (!entries.length) return "";
  const lines = entries.map(row => row.name + " · slot " + String(row.slot).padStart(2,"0") + " · " + (row.smudged ? row.tag.slice(0,6) + "(smeared)" : row.tag));
  return '<div class="loan-memo"><strong>Circled on the sheet</strong><br>' + lines.join("<br>") + '</div>';
}

export function markRows(s,c,{article,room,inspect,workArea,sound,save}) {
  inspect("loans");
  const list = [...article.querySelectorAll(".signout tr")].slice(1);
  const status = document.createElement("p");
  status.className = "loan-message";
  status.setAttribute("role","status");
  article.querySelector(".twin").after(status);
  const paint = () => {
    list.forEach((tr,i) => {
      const on = s.loans.includes(i);
      tr.classList.toggle("circled",on);
      tr.querySelector("button").setAttribute("aria-pressed",String(on));
    });
    room.mark();
  };
  const mark = i => {
    const row = c.rows[i];
    if (!row) return;
    if (s.loans.includes(i)) {
      s.loans = s.loans.filter(j => j !== i);
      status.textContent = "Erased the circle around "+row.name+".";
    } else {
      const replaced = s.loans.length === 2 ? c.rows[s.loans.shift()].name : "";
      s.loans.push(i);
      status.textContent = "Circled " + row.name + (replaced ? " in place of " + replaced : "") + ".";
    }
    sound("paper");
    paint();
    save();
  };
  list.forEach((tr,i) => {
    const b = document.createElement("button");
    b.textContent = c.rows[i].name;
    b.setAttribute("aria-label","Circle "+b.textContent+", period "+c.rows[i].period+", slot "+c.rows[i].slot);
    tr.cells[0].replaceChildren(b);
    tr.onclick = () => mark(i);
  });
  paint();
  workArea().onclick = e => mark(loanAt(room.pagePoint(e)));
}

export function dialLock(s,{article,dialog,room,inspect,workArea,sound,save,pull}) {
  inspect("dials");
  const dials = [...article.querySelectorAll(".dials .ring")];
  const feedback = article.querySelector(".lock-message");
  const paint = () => {
    dials.forEach((el,i) => {
      el.querySelector("b").textContent = s.lock[i];
      el.querySelectorAll("button").forEach(b => b.setAttribute("aria-description","Now "+s.lock[i]));
    });
    room.mark();
  };
  function set(i,value) {
    const digit = ((value%10)+10)%10;
    if (digit === s.lock[i]) return;
    s.lock[i] = digit;
    feedback.textContent = "";
    sound("click");
    paint();
    save();
  }
  let current = 0;
  for (const b of article.querySelectorAll("[data-w]")) {
    b.onclick = () => {
      const [i,by] = b.dataset.w.split(":").map(Number);
      current = i;
      set(i,s.lock[i]+by);
    };
  }
  const focus = i => {
    current = (i+4)%4;
    // On a big screen the wheels themselves show the number, so take the
    // focus to the heading instead: on the close button, Enter would close
    // the lock rather than try it.
    const seen = dials[current].offsetParent && dials[current].closest(".twin").offsetWidth > 9;
    const number = seen ? dials[current].querySelector("b") : dialog.querySelector("#title");
    number.tabIndex = -1;
    number.focus({preventScroll:true});
  };
  dialog.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const i = e.target.dataset.w?.split(":")[0];
    if (i != null) current = Number(i);
    if (/^[0-9]$/.test(e.key)) {
      set(current,Number(e.key));
      focus(current+1);
    } else if (e.key === "ArrowRight") focus(current+1);
    else if (e.key === "ArrowLeft" || e.key === "Backspace") focus(current-1);
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      set(current,s.lock[current]+(e.key === "ArrowUp" ? 1 : -1));
      focus(current);
    } else if (e.key === "Enter" && e.target.tagName !== "BUTTON") pull();
    else return;
    e.preventDefault();
  };
  // The lock face is in metres. One drag detent is a little more
  // than a printed numeral. Drag the boot separately to try the code.
  const area = workArea();
  const point = e => {
    const p = room.workPoint(e,"lock");
    if (p) return {x:p.z+5.48,y:p.y-.623};
  };
  const wheelAt = p => p && Math.abs(p.y) < .017 && Math.abs(p.x) < .038
    ? Math.floor(p.x/.019+2) : -1;
  let grip;
  function move(e) {
    if (grip?.pointer !== e.pointerId) return;
    const p = point(e);
    if (!p) return;
    const dy = p.y - grip.y;
    if (grip.wheel === -1) {
      grip.tension = Math.max(0,Math.min(1,-dy/.018));
      room.pullLock(grip.tension);
    } else {
      const clicks = Math.round(dy/.0115);
      if (clicks || Math.abs(p.x-grip.x) > .009) grip.moved = true;
      set(grip.wheel,grip.base+clicks);
    }
  }
  area.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || grip) return;
    const p = point(e), wheel = wheelAt(p);
    if (wheel < 0 && (!p || Math.abs(p.x) > .054 || p.y < -.05 || p.y > -.017)) return;
    e.preventDefault();
    area.setPointerCapture(e.pointerId);
    if (wheel >= 0) current = wheel;
    grip = {...p,pointer:e.pointerId,wheel,base:s.lock[wheel],tension:0,moved:false};
  };
  area.onpointermove = move;
  area.onpointerup = e => {
    if (grip?.pointer !== e.pointerId) return;
    move(e);
    const {wheel,tension,moved,y} = grip;
    grip = null;
    room.pullLock(0);
    if (wheel < 0) {
      if (tension > .68) pull();
      else feedback.textContent = "Pull the black edge down to try the lock.";
    } else if (!moved) set(wheel,s.lock[wheel]+(y<-.002 ? -1 : 1));
  };
  area.onpointercancel = area.onlostpointercapture = e => {
    if (grip?.pointer !== e.pointerId) return;
    grip = null;
    room.pullLock(0);
  };
  area.addEventListener("wheel",e => {
    if (grip || e.ctrlKey || !e.deltaY) return;
    const i = wheelAt(point(e));
    if (i < 0) return;
    e.preventDefault();
    set(i,s.lock[i]-Math.sign(e.deltaY));
  }, {passive:false});
  paint();
}
