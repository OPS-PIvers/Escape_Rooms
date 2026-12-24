import { alignPrint, cropOrigin } from "./registerPrint.js";
// Photography club. Only the viewer can sort the plates. The notebook
// carries the resulting contact strip and evidence away from the piano.
import { asset } from "../archiveModel.js";
import { plateCase, canSign } from "./plates.js";
import { deskLabel } from "./case.js";

const descriptions = ["Cup alone", "Cup beside bag", "Cup inside bag", "Empty counter"];
const captions = [
  "The silver cup stands on the oak counter.",
  "An open satchel sits beside the cup.",
  "Two handles protrude from the satchel.",
  "Just a pale ring in the dust.",
];
const image = (i) =>
  '<span class="exposure frame-' +
  i +
  '" role="img" aria-label="' +
  captions[i] +
  '"><img alt="" src="' +
  asset("assets/lesson/proofs.webp") +
  '"></span>';
const stamp = (n) => String.fromCharCode(65 + n);

export function investigation(s, c, { show, action, dismiss, save, sound, learn, article, toast, lose }) {
  const f = plateCase(c);
  const seen = (key) => s.seen.includes(key);
  const add = (html) => article.insertAdjacentHTML("beforeend", html);
  const sorted = () => s.frames.length === 4 && s.frames.every((x, i) => x === i);
  function next() {
    if (!seen("developed")) return "On the piano by the back wall, put four slides in the order the cup disappeared.";
    if (!seen("logbook"))
      return "The first two marks give a desk. A is nearest the board, 1 nearest the bookcase. Look under the lining.";
    if (!seen("receipt")) return f.witness.clue;
    if (!s.proved) return "Compare the clipping with the slides and the dated slip.";
    if (s.delivery === "carbon")
      return "The slides are in Miss Avery’s satchel. You can still change the delivery before dawn.";
    if (!s.capsuleOpen) return "Find Miss Avery’s satchel on the hooks by the door, or take the proof to the time capsule.";
    return s.delivery
      ? "Your instructions are in the capsule. You can change them until dawn."
      : "Address your correction at the open capsule.";
  }
  function viewer() {
    learn("viewer");
    if (seen("developed")) return file();
    show(
      "The missing frames",
      '<p>The cup vanished. Load the slides from the first moment to the last. Tap a loaded slide to lift it out.</p><div class="mounts"></div><output aria-live="polite"></output>',
      "lightbox",
      "Pine Hollow   ·   Camera club",
    );
    const row = article.querySelector(".mounts");
    const out = article.querySelector("output");
    for (const [n, id] of f.order.entries()) {
      const b = document.createElement("button");
      b.innerHTML = image(id) + "<span>" + descriptions[id] + "</span><b></b>";
      b.onclick = () => {
        sound("click");
        const i = s.frames.indexOf(id);
        if (i < 0) s.frames.push(id);
        else s.frames.splice(i, 1);
        update();
      };
      row.append(b);
    }
    const check = action("Switch on the viewer", () => {
      if (!sorted()) {
        sound("locked");
        out.textContent =
          (s.frames[0] !== 0
            ? "The story doesn’t run. Begin before the satchel arrives. "
            : "The story doesn’t run. Follow the handles. ") + lose(10);
        return;
      }
      sound("chime");
      learn("developed");
      file();
    });
    action("Clear tray", () => {
      s.frames = [];
      update();
    });
    action("Step away", dismiss);
    function update() {
      for (const [n, b] of Array.from(row.children).entries()) {
        const index = s.frames.indexOf(f.order[n]);
        b.setAttribute("aria-pressed", index >= 0);
        b.querySelector("b").textContent = index < 0 ? "＋" : index + 1;
      }
      check.disabled = s.frames.length < 4;
      out.textContent = s.frames.length + " of 4 loaded";
      // A filled tray isn't confirmed until the lever is pressed.
      save();
    }
    update();
  }
  function desk(k) {
    if (!seen("developed") || k !== f.desk) return;
    action("Lift the camera club lining", () => {
      sound("paper");
      learn("logbook");
      file();
    });
  }
  function slip(key) {
    if (key !== f.witness.key || !seen("logbook")) return;
    action("Examine the folded slip", () => {
      sound("paper");
      learn("receipt");
      file();
    });
  }
  function file() {
    if (!seen("developed"))
      return show("The missing frames", "<p>" + next() + "</p>", "paper look", "Notebook  ·  Optional investigation");
    show(
      "The missing frames",
      '<div class="contact">' +
        s.frames
          .map(
            (id, n) =>
              '<button aria-label="Enlarge ' + descriptions[id] + '">' + image(id) + "<b>" + f.marks[n] + "</b></button>",
          )
          .join("") +
        '</div><p class="plate-key">PHOTOGRAPHER’S SEAT &nbsp; / &nbsp; DAY IN JUNE &nbsp; · &nbsp; 1947</p>',
      "lightbox",
      "Negative envelope  ·  Tap a slide to enlarge",
    );
    article.querySelectorAll(".contact button").forEach(
      (b, i) =>
        (b.onclick = () => {
          show("Frame " + (i + 1), image(i) + "<p>" + captions[i] + "</p>", "lightbox", "Edge mark   ·   " + f.marks[i]);
          action("Back to strip", file);
        }),
    );
    if (seen("logbook"))
      add(
        '<div class="club-log"><b>' +
          f.name +
          " &nbsp; / &nbsp; " +
          deskLabel(f.desk) +
          "</b><p>We set up the camera for a lesson in telling a story without words. I sent the prints to the Gazette with a caption on the back. They cut the back right off.</p><i>" +
          f.witness.clue +
          "</i></div>",
      );
    if (seen("receipt")) add('<div class="club-log"><b>June ' + f.day + ", 1947</b> &nbsp; " + f.witness.note + "</div>");
    if (s.proved) add("<p>The Gazette used a staged picture. The photograph places nobody at the theft.</p>");
    add('<p class="lead">' + next() + "</p>");
    if (seen("logbook") && !seen("receipt"))
      action("Where to look", () => {
        article.querySelector(".lead").textContent = "Search " + f.witness.place + ".";
      });
    action(s.proved ? "Review the clipping" : "Inspect the clipping", clipping);
    action(s.projection === null ? "Project on the back shade" : "Switch off the projector", () => {
      if (s.projection === null) {
        s.shades[2] = true;
        s.projection = s.items.includes("photo") ? 4 : 0;
      } else s.projection = null;
      save();
      sound("project");
      dismiss();
      if (s.projection !== null) toast("Look at the window opposite the piano. Select the image to change slides.");
    });
    action("Back to the room", dismiss);
  }
  function clipping() {
    show(
      "Hollow County Gazette",
      '<div class="news"><div class="crop">' +
        image(f.print) +
        "</div><b>June 14, 1947 &nbsp; / &nbsp; School notes</b><p>“Caught on film, June 9. The school cup disappears on Monday morning. W. Pruitt has lost his library privileges.”</p></div>" +
        '<p>Which slide did they crop?</p><div class="contact"></div><output aria-live="polite"></output>',
      "lightbox",
      "A clipping tucked in the box",
    );
    article.querySelector(".crop .exposure").style.transformOrigin = cropOrigin(f.crop);
    const strip = article.querySelector(".contact");
    f.order.forEach((id, n) => {
      const b = document.createElement("button");
      b.innerHTML = image(id) + "<b>" + stamp(n) + "</b>";
      b.onclick = () => {
        if (id !== f.print) {
          sound("click");
          b.disabled = true;
          article.querySelector("output").textContent = "Not this one. Compare the counter and the handles. " + lose(10);
          return;
        }
        const match = () => {
          s.printMatched = true;
          save();
          sound("paper");
          if (seen("receipt")) return verdict();
          show(
            "A match",
            "<p>The cut edges line up. To challenge the caption, find a second dated source.</p><p>" + next() + "</p>",
            "paper look",
            "Camera club",
          );
          action("Back to strip", file);
        };
        if (s.printMatched) return match();
        alignPrint(f, s, image, { article, show, action, sound, save }, match, clipping);
      };
      strip.append(b);
    });
    if (s.printMatched && seen("receipt")) action("Test the caption", verdict);
    action("Back to strip", file);
  }
  function verdict() {
    show(
      "What can you print?",
      "<p>The paper claims the photograph shows the theft on <b>June 9</b>. The edge marks read <b>" +
        f.marks +
        "</b>. The slip dated June " +
        f.day +
        " reads:</p><div class='club-log'>" +
        f.witness.note +
        "</div><output aria-live='polite'></output>",
      "lightbox",
      "Check the caption   ·   June 1947",
    );
    const wrong = (label, text) =>
      action(label, (e) => {
        sound("locked");
        e.currentTarget.disabled = true;
        article.querySelector("output").textContent = text + " " + lose(10);
      });
    wrong("The satchel belonged to Ruth", "No initials. Nothing in the frame identifies its owner.");
    action("The club staged this later", () => {
      s.proved = true;
      sound("chime");
      save();
      file();
    });
    wrong("Walter was away on June 9", "The register’s last page is June 13. It can’t tell you where Walter was on the ninth.");
    action("Review the strip", file);
  }
  function address(back) {
    show(
      "Who reads it first?",
      "<p>The photographs discredit the caption. Ruth’s diary concerns a different cup. Choose what travels with the capsule at dawn.</p><p>You can change this before you wait.</p>",
      "paper look",
      "Correction   ·   For the morning sleigh",
    );
    const choose = (key, title, detail) => {
      add("<p>" + detail + "</p>");
      action((s.delivery === key ? "✓ " : "") + title, () => {
        s.delivery = key;
        save();
        sound("paper");
        back();
      });
    };
    choose("private", "For Walter only", "Give him the strip. Let him decide whether to go public.");
    choose("press", "Send to the Gazette", "Demand a public correction. Keep Ruth’s diary out of print.");
    if (canSign(s))
      choose(
        "signed",
        "Ask them both to sign",
        "Enclose the scorecard and the class recording. Ask permission to publish their own words.",
      );
    else add("<p>For a joint account, read the diary, play the cellar record and keep the scorecard loose and intact.</p>");
    if (seen("carbon"))
      choose("carbon", "Ask Miss Avery to sign", "Put the proof in her satchel with the letter she never sent.");
    else add("<p>A teacher’s satchel still hangs on the coat hooks by the door.</p>");
    if (s.delivery)
      choose(
        null,
        s.delivery === "library" ? "Withdraw the ticket" : "Withdraw the correction",
        "Let the cup and card speak for themselves.",
      );
    action("Back to the capsule", back);
  }
  return { viewer, file, desk, slip, address, next };
}
