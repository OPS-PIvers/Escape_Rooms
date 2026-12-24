import { speechNotes, blackboard } from "./supper.js";
import { plateCase, plateEnding } from "./plates.js";
// The Last Lesson: everything the player reads.
//
// Each document is [title, html, style, eyebrow]. They take the seeded case
// so names, seats, places, books and words change from game to game.
import { dictionary, pupils, keepsakes, deskLabel, ROWS, roman, wrongLetter, DROP, HOLD } from "./case.js";

export const esc = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
const HERE = "Pine Hollow, Minnesota &nbsp;•&nbsp; 1957";
const first = (i) => pupils[i].split(" ")[0];

// The two misspellings that matter: the word, and how Ruth spelled it.
export const slips = {
  SEPARATE: "SEPERATE",
  OCCASION: "OCCASSION",
  RHYTHM: "RHYTHYM",
  CEMETERY: "CEMETARY",
  BOUNDARY: "BOUNDERY",
  CALENDAR: "CALENDER",
};

export const itemNames = {
  torch: "Flashlight",
  pole: "Window pole",
  postcard: "Ruth’s postcard",
  lemon: "Blank notepaper",
  card: "Walter’s library card",
  books: "Walter’s four books",
  key: "Small brass key",
  diary: "Ruth’s diary",
  photo: "Photograph of Ruth and Walter",
  list: "Walter’s spelling list",
  trophy: "The 1947 county trophy",
  scorecard: "The 1947 scorecard",
  clue: "Ruth’s letter to Walter",
  hook: "Mr Olsen’s flue hook",
};

// Mr Olsen's whistle on a treble staff: lines E G B D F, spaces F A C E.
const STAFF_Y = { E: 100, F: 95, G: 90, A: 85, B: 80, C: 75, D: 70 };
export function staffPosition(ch) {
  const i = (100 - STAFF_Y[ch]) / 5;
  return ["first", "second", "third", "fourth"][Math.floor(i / 2)] + (i % 2 ? " space" : " line") + " from the bottom";
}
export function staff(word) {
  const lines = [60, 70, 80, 90, 100].map((y) => '<line x1="8" x2="352" y1="' + y + '" y2="' + y + '" />').join("");
  const notes = word
    .split("")
    .map((ch, i) => {
      const x = 130 + i * 58,
        y = STAFF_Y[ch];
      const up = y >= 80;
      return (
        '<ellipse cx="' + x + '" cy="' + y + '" rx="7.2" ry="5" transform="rotate(-22 ' + x + " " + y + ')" />' +
        '<line class="stem" x1="' + (up ? x + 6.4 : x - 6.4) + '" x2="' + (up ? x + 6.4 : x - 6.4) + '" y1="' + y + '" y2="' + (up ? y - 34 : y + 34) + '" />'
      );
    })
    .join("");
  return (
    '<svg class="staff" viewBox="0 0 360 140" role="img" aria-label="Treble staff. Notes on the ' +
    word.split("").map(staffPosition).join(", ") + '.">' +
    lines +
    '<text class="clef" x="14" y="104">𝄞</text><line class="bar" x1="352" x2="352" y1="60" y2="100" />' +
    notes +
    "</svg>"
  );
}

// The key to Mr Olsen's box labels. It isn't printed beside the boxes: it
// hangs under the times tables in Room 4, on the chart the class learned from.
export const numerals =
  '<p class="numerals"><b>I</b> 1 &nbsp; <b>V</b> 5 &nbsp; <b>X</b> 10 &nbsp; <b>L</b> 50 &nbsp; <b>C</b> 100 &nbsp; <b>D</b> 500 &nbsp; <b>M</b> 1000</p>' +
  '<p class="aside">A smaller numeral in front of a bigger one is taken away: IX is 9, XL is 40, CM is 900.</p>';

export function documents(c, s) {
  const ruth = c.deskOf(0);
  const other = c.absent[1];
  const [city, country] = c.place;
  const shelfOf = (i) => c.library[i];
  const chart = () => {
    // Drawn as you see it from the back of the room, facing the board.
    let rows = "";
    for (let row = 0; row < 4; row++) {
      const back = 3 - row;
      rows += "<tr><th>" + ROWS[row] + "</th>";
      for (let col = 0; col < 4; col++) {
        const k = back * 4 + col;
        const p = c.seats[k];
        rows +=
          "<td>" +
          esc(pupils[p]) +
          (c.absent.includes(p) ? ' <i class="absent" title="Absent">a</i>' : "") +
          "</td>";
      }
      rows += "</tr>";
    }
    return (
      '<table class="seats"><caption>Seating, Grade 7 &nbsp;·&nbsp; desks are bolted to the floor</caption>' +
      '<thead><tr><th></th><th colspan="4" class="board-edge">Blackboard</th></tr></thead><tbody>' +
      rows +
      '</tbody></table><p class="aside">Windows on the right. Row A is nearest the board; seat 1 is by the bookcase wall.</p>'
    );
  };
  const callNo = (i) => '<span class="call">' + esc(c.library[i][0]) + "</span>";
  const docs = {
    // Keep the original document keys so old saves and pinned notes still work.
    letter: [
      "Miss Avery’s supper notes",
      speechNotes(),
      "paper",
      "Room 4 &nbsp; · &nbsp; 14 February 1957",
    ],
    board: [
      "The blackboard",
      blackboard(s.seen.includes("ghost")),
      "board",
      "Room 4",
    ],
    register: [
      "Miss Avery’s register, 1946–47",
      '<p>A green cloth register, older than the others on the desk. Most pages are ticks in neat columns. A ribbon marks the last page.</p>' +
        chart() +
        '<p class="register-day"><b>Friday, 13 June 1947.</b> Last day of school. Absent: ' +
        esc(pupils[c.absent[0]]) +
        " (packing, family moving away) and " +
        esc(pupils[other]) +
        " (measles).</p>" +
        '<p class="pencil">Tucked under the ribbon is a little exhibit label. “Class of ’47. Fourteen keepsakes and two letters, in the pupils’ own desks.”</p>',
      "paper wide",
      "Grade 7 &nbsp;•&nbsp; District No. 4",
    ],
    postcard: [
      "A postcard in " + esc(first(0)) + "’s old desk",
      '<div class="postcard"><div class="postmark">' +
        esc(city.toUpperCase()) +
        "<br>12 JAN 1957</div><p>Dear Miss Avery,</p><p>We’re back in " + esc(city) + ", " + esc(country) +
        ". It still looks just as it did when Father brought me here that June.</p><p>Remember Mr Olsen’s puzzle globe? On my last afternoon in Room 4 I set the rings to this town. I put something of Walter’s inside. I thought he’d be the first to find it.</p><p>There’s something I should have told him about the spelling bee. I wrote it in my diary instead. I left that behind, too.</p><p class=\"sign\">Ruth (Lindqvist)</p></div>",
      "paper",
      "Postmarked " + esc(city),
    ],
    map: [
      "The world, School Edition 1946",
      '<p>Lines of latitude run east and west, every ten degrees north or south of the Equator. Lines of longitude run north to south, every ten degrees east or west of Greenwich. </p><div class="map-view"><img src="assets/lesson/map.webp" alt="A world map with latitude and longitude lines every ten degrees and eighteen cities marked with red dots." /></div><p class="closer"><button type="button" aria-pressed="false">Look closer</button> Or press the place you want to see.</p>',
      "map",
      "Pulled down over the board",
    ],
    card: [
      "Walter’s library card",
      '<div class="index-card"><p class="card-head">DISTRICT NO. 4 LIBRARY<br><b>Borrower: Walter Pruitt</b>, Grade 7</p><table class="loans"><tr><th>Title</th><th>Due</th></tr>' +
        c.walter.map((i) => "<tr><td>" + esc(shelfOf(i)[1]) + "</td><td>13 June 1947</td></tr>").join("") +
        '</table><p class="stamp">PRIVILEGES WITHDRAWN 9 JUNE 1947</p></div>' +
        '<p class="pencil">On the back, in Ruth’s handwriting. “Walt, I fished this out of the wastebasket. I saw you bring all four back. They were on the returns cart when I left. I’ll tell Mr Olsen if you want me to.”</p>',
      "paper",
      "Inside the globe",
    ],
    lemon: [
      "A sheet of blank notepaper",
      s.inked
        ? '<div class="letter lemon"><p>Brown letters appear in a schoolgirl’s careful hand.</p><p class="ink">Dear ' + esc(first(other)) +
          ',<br>I wish you’d been here on Saturday. They gave me the cup. I don’t want it. I’ve written it all down, but I can’t send my diary through the mail. I’ve filed it under my last name in the library like a proper author.</p><p class="sign">Ruth</p></div>'
        : '<div class="letter blank"><p>A folded sheet from an envelope addressed to ' + esc(pupils[other]) +
          ', postmarked June 1947. It looks blank, but smells faintly of lemons.</p><p>One corner has a brown scorch mark. Three letters show through there, in the shape of the mark.</p></div>',
      "paper",
      "From " + esc(first(other)) + "’s old desk",
    ],
    diary: [
      "Ruth’s diary",
      '<div class="diary"><p class="day">Saturday, 7 June 1947</p><p>I won the county bee. I won it and I shouldn’t have. My last word was <b>' +
        esc(c.word) +
        "</b> and I spelled it " +
        esc(slips[c.word].split("").join("-")) +
        ". I heard myself get it wrong. But old Judge Harlan is deaf in his left ear, and he wrote it down as right. Walter went out the round before on a word nobody could spell, and he shook my hand and said I deserved it.</p>" +
        '<p class="day">Monday, 9 June</p><p>The trophy has gone from the case in the hall and everyone says Walter took it because he lost. The principal took his library card away. He didn’t take it. I did. I couldn’t stand to look at it. I carried it downstairs and hid it in Mr Olsen’s boiler room, behind the old records, with the scorecard that proves what I did.</p>' +
        '<p class="day">Thursday, 12 June</p><p>We sealed our letters today. They picked the county champion to hide the tin. That should have been Walter’s job. Nobody but me knows where it is.</p><p>Father says we leave on Saturday. I wrote Walt a letter telling him where to look. I got as far as his gate. Then I turned round and went back down the trapdoor under Miss Avery’s platform. The letter is with the cup now.</p><p class="sign">R. L.</p></div>',
      "paper diary-page",
      "From the trunk in the loft",
    ],
    photo: [
      "A photograph behind the clock",
      '<div class="snapshot"><div class="print"><img src="assets/lesson/friends.webp" alt="Ruth points to Walter’s ribbon. The two of them are laughing on the school steps."></div><p>A transparency is tucked behind the print. It will fit the slide viewer on the piano.</p><p class="pencil">On the back: “R. L. and W. P., Pine Hollow’s best spellers, spring 1947. Friends whatever happens.” The corners are worn smooth from rubbing against the plaster.</p></div>',
      "paper",
      "A secret",
    ],
    list: [
      "A list under the false bottom",
      '<div class="index-card list"><p class="card-head">WALTER’S PRACTICE WORDS, MAY 1947</p><p class="words">' +
        Object.keys(slips)
          .map((w) => esc(w))
          .join(" &nbsp;·&nbsp; ") +
        '</p><p>Underlined twice: <b>' +
        esc(c.word) +
        '</b>. In the margin: “Ruth always mixes this one up. Help her with it!”</p></div>',
      "paper",
      "A secret",
    ],
    olsen: [
      "Mr Olsen’s whistle",
      '<div class="sheet"><p class="card-head">A sheet of music manuscript paper, folded in four</p>' +
        staff(c.tune) +
        '<p class="pencil">“Mr Olsen’s whistle, taken down by ear. Music, Grade VII.”</p><p>Printed along the bottom of the exercise sheet. Lines from the bottom up are <b>E G B D F</b> (Every Good Boy Does Fine). Spaces spell <b>F A C E</b>.</p></div>',
      "paper",
      "In the piano bench",
    ],
    tag: [
      "A tag on the padlock",
      '<div class="index-card"><p>Four brass wheels, each stamped A to G. A luggage tag in the caretaker’s square capitals hangs from the shackle.</p><p class="pencil">“Same four notes I whistle. Children wrote them down for me. Piano bench.”</p></div>',
      "paper",
      "The trapdoor",
    ],
    scorecard: [
      "The judge’s scorecard",
      '<div class="index-card scorecard"><p class="card-head">HOLLOW COUNTY SPELLING BEE &nbsp;·&nbsp; 7 JUNE 1947<br>Official scorecard. Judge: Hon. A. Harlan</p><table class="loans"><tr><th>Round</th><th>Speller</th><th>Word</th><th>Mark</th></tr><tr><td>9</td><td>Walter Pruitt</td><td>SACCHARINE</td><td>✗ out</td></tr><tr><td>10</td><td>Ruth Lindqvist</td><td>' +
        esc(c.word) +
        "</td><td>✓ champion</td></tr></table>" +
        '<p class="pencil">On the back, in Ruth’s hand: “I said ' +
        esc(slips[c.word].split("").join("-")) +
        ". The judge didn’t hear it. I did. R.L.”</p></div>",
      "paper",
      "From the box marked " + roman(1947),
    ],
    clue: [
      "An envelope addressed to Walter",
      '<div class="letter"><p>Dear Walt,</p><p>You know how we used to get into the attic with Miss Avery’s window pole? I went up through that hatch by the windows today. I put our tin in the old chimney, on the low side where we carved the alphabet.</p><p>I put the bricks back by flashlight and packed the cracks with soot, so tight you won’t shift them with your fingers. Use Mr Olsen’s flue hook. I’ve left it here with the cup. I can still see the letter on the loose one when I close my eyes. It’s the one I said wrong on Saturday. Did you hear me say it?</p><p>I should have told you at the gate.</p><p class="sign">Ruth &nbsp; · &nbsp; 12 June 1947</p></div>',
      "paper",
      "From the box marked " + roman(1947),
    ],
    capsule: [
      "The Class of ’47 time capsule",
      '<div class="letter"><p>Inside the tin, wrapped in oilcloth: sixteen letters addressed “To me in 1957”, a class photograph, a jar of marbles, a county ribbon, a newspaper from June 1947 and a pressed lady’s slipper, the state flower.</p><p>On top is a card in Miss Avery’s hand: “Open together, June 1957. No peeking!” Someone has added underneath: “Sorry, Miss Avery.”</p>' +
        (s.sealed ? "<p>The scorecard is in there now too, folded on top, for the class to read in June.</p>" : "") +
        "</div>",
      "paper",
      "Ten years in the chimney",
    ],
    key: [
      "Under the loose board",
      "<p>Your light finds a small brass key on a loop of red thread, lying in ten years of dust. A paper tag reads <b>R. L.</b> in a child’s hand.</p>",
      "",
      "The crawlspace",
    ],
  };
  return docs;
}

// The catalogue: twelve drawers, a few cards worth reading in each.
export function catalogue(c, i) {
  const fun = [
    ["AVERY, Edith. <i>Arithmetic for Every Child.</i> 1931. Gift of the author.", "ANDERSEN, H. C. <i>Fairy Tales.</i> 398.2 And. Spine mended twice."],
    ["CARROLL, Lewis. <i>Alice’s Adventures in Wonderland.</i> Fic Car.", "DICKENS, Charles. <i>A Christmas Carol.</i> Fic Dic. Read aloud every December."],
    ["ENGEL, Frances. Library monitor, autumn 1946. Card signed in purple ink.", "FARMING IN MINNESOTA. 630 Far. Missing since the 1949 flood."],
    ["GREEK MYTHS. 292 Kin. See also: Heroes.", "HAUNTED HOUSES. 133.1 Whi. “Not suitable for Grade 4.” E.A."],
    ["INSECTS. 595.7 Cla. A pressed moth between the pages.", "JOKES AND RIDDLES. 793.7 Rid. Very popular. Very worn."],
    ["KNIGHTS AND CASTLES. 940.1 Kni. Somebody drew a dragon on this card.", "KOWALSKI, Eddie. Owes two cents in fines. Paid in pennies, 1948."],
    null,
    ["MAGNETS. 538 Mag. See also: Compasses.", "MOON. 523.3 Pal. “The Moon and Her Mysteries.”"],
    ["NORTHERN LIGHTS. 538.7 Nor.", "OJALA, Raymond. Borrowed “Rockets and Space Travel” eleven times."],
    null,
    ["RHYMES. 398.8 Rhy.", "SPELLING BEES, County. Results kept by the county office. 1947 entry torn out."],
    ["TIME CAPSULES. See: Class of ’47. See: Ask Miss Avery.", "WEATHER. 551.5 Lyn. Includes a chapter on blizzards."],
  ];
  if (i === 6)
    return [
      "Drawer L",
      '<div class="cards"><p class="index-card">LANTERNS. 621.32 Lan.</p><p class="index-card"><b>LINDQVIST, Ruth.</b> Library monitor, 1946–47.<br><i>My diary.</i> One copy. Private. Kept in my trunk in the loft. R.L.</p><p class="index-card">A different hand on the reverse. “Ruth, I saw your key drop through that loose board in the reading deck. Too dark to see where it landed. I’ll bring a flashlight tomorrow. W.”</p><p class="index-card">LITTLE WOMEN. Fic Alc.</p></div>',
      "",
      "The card catalogue",
    ];
  if (i === 9)
    return [
      "Drawer P–Q",
      '<div class="cards"><p class="index-card">POETRY. 811 Ste.</p><p class="index-card"><b>PRUITT, Walter.</b> Borrowing privileges withdrawn 9 June 1947, by order of the principal. Four books outstanding. See: RETURNS.</p><p class="index-card">QUIZ BOOKS. 793.73 Qui.</p></div>',
      "",
      "The card catalogue",
    ];
  return [
    "Drawer " + ["A–B", "C–D", "E–F", "G–H", "I–J", "K", "L", "M", "N–O", "P–Q", "R–S", "T–Z"][i],
    '<div class="cards">' + fun[i].map((t) => '<p class="index-card">' + t + "</p>").join("") + "</div>",
    "",
    "The card catalogue",
  ];
}

// What a keepsake in an ordinary desk says.
export function keepsake(id, k, falseBottom) {
  const [, title, text] = keepsakes.find(([key]) => key === id);
  return [
    title,
    (id === "drawing" ? '<div class="pupil-sketch"><img src="assets/lesson/avery_sketch.webp" alt="A child’s pencil drawing of a teacher from behind, writing on a blackboard. Over her head is the smudge of a rubbed-out halo."></div>' : "") +
      "<p>" +
      esc(text) +
      "</p>" +
      (falseBottom ? "<p>This desk is shallower than the others. When you knock on its floor, it sounds hollow.</p>" : ""),
    "",
    "Desk " + deskLabel(k),
  ];
}

// Things that are only worth a look. Many are red herrings; some point the way.
export function looks(c, s) {
  const firstLight = s.elapsed > (s.limit || 2400) * 0.9;
  return {
    honour: [
      "Spelling champions",
      "<p>Gold letters on walnut, from Harold Brandt in 1938 to Paul Ferraro in 1956. Between June Halvorsen and Frank Olafsson the gilding stops.</p><p>The space for <b>1947</b> has been scraped down to bare wood with a penknife. You can feel the cuts with your fingertip.</p>" +
        (s.seen.includes("diary") ? "<p>You remember what Ruth Lindqvist wrote in her diary. Now you know whose name was here.</p>" : ""),
    ],
    bulletin: [
      "The notice board",
      '<ul class="notices"><li><b>NOTICE.</b> This building closes Friday, 15 February 1957. Demolition at dawn by O. Pruitt &amp; Nephew, Wreckers.</li>' +
        '<li><b>LOST &amp; FOUND.</b> One red mitten. A harmonica. <span class="pencil">“MISSING: my window pole! Borrowed for the flag again? Back on its hooks, please. E.A.”</span></li>' +
        '<li><b>COUNTY SPELLING BEE.</b> Saturday 7 June 1947. Grange Hall, 2 o’clock. Good luck, Ruth &amp; Walter!</li>' +
        '<li><b>CLASS OF ’47.</b> Time capsule to be opened June 1957. Location: TOP SECRET! (Don’t bother asking.)</li>' +
        '<li><b>BOOK FAIR.</b> Return all library books before the last day!</li>' +
        '<li><b>BELL DRILL.</b> Three rings: line up. Four rings: indoors. Five rings: home time.</li></ul>' +
        '<p>The two notices from 1947 have yellow edges and fresh pinholes. You read the wreckers’ name again. Pruitt &amp; Nephew. Then the one beside it. Good luck, Ruth &amp; Walter.</p>',
    ],
    photo: [
      "Class of 1947",
      '<figure class="class-photo"><img src="assets/lesson/class1947.webp" alt="Thirteen children in winter coats and sweaters on the snowy steps of a white clapboard schoolhouse, with their teacher standing at the end of the front row." /></figure><p>The class on the school steps in the snow, Miss Avery at the end of the row. A few of the sixteen are missing: a sick day, maybe. The names were typed underneath, but damp has blurred them. You can make out the first, <b>Ruth Lindqvist</b>, and one near the end, <b>Walter Pruitt</b>.</p>',
    ],
    calendar: [
      "February 1957",
      "<p>A grocer’s calendar. Someone crossed off the first fourteen days in blue pencil. The red circle around Friday the 15th nearly touches the slash through Valentine’s Day.</p>",
    ],
    rules: ["Our rules", "<p>1. Be on time.<br>2. Raise your hand.<br>3. Ink stays on paper.<br>4. Return every book.<br>5. Leave the room better than you found it.</p>"],
    times: [
      "Times tables",
      "<p>A printed chart from 1 × 1 to 12 × 12. Someone has pencilled a tiny star next to 7 × 8 = 56.</p>" +
        '<p>Along the bottom, in smaller type: <b>Roman numerals.</b></p>' + numerals,
    ],
    alphabet: ["The alphabet", "<p>Copperplate capitals and small letters run along the top of the board, from Aa to Zz. Miss Avery’s pupils traced them for forty years.</p>"],
    clockLow: ["The wall clock", "<p>The clock rattles against the plaster on every tick." + (s.items.includes("photo") ? "" : " A sliver of white paper shows behind the rim.") + " It’s out of reach from the floor.</p>"],
    clock: ["Behind the clock", s.items.includes("photo") ? "<p>The recess behind the clock is empty now.</p>" : "<p>You ease the clock away from the wall. Someone wedged a photograph behind the case to stop it rattling.</p>"],
    window: ["The windows", firstLight
      ? "<p>Beyond the split-rail fence, a strip of apricot light is rising over the field. You listen for the sleigh. The sashes are still frozen shut.</p>"
      : "<p>Snow is heaped against the bottom panes. Past it, the schoolyard is blue under a full moon, and the split-rail fence runs off past the pines. The sashes are frozen shut.</p>"],
    door: [
      "The door",
      "<p>The knob turns freely. The door gives an inch against the drift and stops. A little ridge of snow spills over your shoes.</p>" +
        (firstLight
          ? "<p>You put your ear to the gap. Somewhere below the school an engine is climbing the hill.</p>"
          : "<p>You listen for Mr Olsen’s sleigh bells. All you can hear is the wind whistling through the gap.</p>"),
    ],
    radiator: ["A radiator", "<p>Hot cast iron, knocking now and then as the steam comes up. It’s the warmest thing in the room.</p>"],
    piano: ["The piano", "<p>An upright walnut piano with yellowed keys. The school song, “Pine Hollow, Fair and Free”, is propped on the music desk.</p>"],
    cart: ["The RETURNS cart", "<p>The cart stands clear of the trapdoor. Four books are still waiting for the move to the new school.</p>"],
    apple: ["An apple", "<p>A polished red apple, a gift from somebody this morning. It still smells sweet.</p>"],
    pencils: ["A jar of pencils", "<p>Red and blue pencils, every one sharpened to a needle point.</p>"],
    sharpener: ["The pencil sharpener", "<p>A crank sharpener screwed to the wall, its drawer full of shavings. It smells of cedar.</p>"],
    basket: ["The wastepaper basket", "<p>Crumpled spelling tests and an orange peel. One test has a gold star on it.</p>"],
    drawer: ["Miss Avery’s drawer", "<p>A tin of chalk, three red pencils and a box of gold stars. Under the box is a little slate. The sums have been wiped off, but when you tilt it toward the lamp every figure shows up in the dust.</p>"],
    chalk: ["The chalk ledge", "<p>Stubs of white chalk and a felt eraser, grey with dust.</p>"],
    platform: ["The teacher’s platform", "<p>A low wooden platform runs the width of the room so the teacher can see every desk.</p>"],
    trapdoor: [
      "A trapdoor",
      s.trapOpen
        ? "<p>The trapdoor stands open against the wall. Iron rungs go down into the warm dark of the boiler room.</p>"
        : s.seen.includes("diary")
          ? "<p>The trapdoor in the platform, held shut with a padlock stamped OLSEN. Ruth’s trophy and her letter to Walter are down there in the boiler room.</p>"
          : "<p>A square trapdoor is cut into the platform, held shut with a padlock stamped OLSEN, the caretaker’s name. You hear the boiler humming somewhere far below.</p>",
    ],
    hatch: [
      "A hatch in the ceiling",
      s.hatchOpen
        ? "<p>The hatch is open and the folding ladder is down. Cold air and the smell of old timber come down from the attic.</p>"
        : "<p>A square hatch in the ceiling over by the windows, with an iron ring set in it. It’s far out of reach, even from a desk.</p>",
    ],
    "attic-ladder": ["The attic ladder", "<p>A folding pine ladder, hinged to the hatch. Face it and press Space, or tap Climb, to go up.</p>"],
    "cellar-ladder": ["Iron rungs", "<p>Rungs fixed to the side of the shaft, cold to the touch. Face them and press Space, or tap Climb.</p>"],
    boiler: [
      "The boiler",
      "<p>A cast-iron boiler the size of a wardrobe, painted green, warm as a stove. Fire glows through the slots in the firebox door. The gauge reads a steady five pounds of steam. Mr Olsen banked the fire before supper, enough to last till morning.</p>" +
        (s.burned ? "<p>A curl of grey ash is all that’s left of the scorecard.</p>" : ""),
    ],
    coal: ["The coal bin", "<p>A plank bin heaped with coal, a shovel leaning on it. Mr Olsen filled it for one last night.</p>"],
    chute: ["The coal chute", "<p>A little window high in the wall where the coal comes down the chute. It’s packed with snow, glowing faintly blue with moonlight.</p>"],
    pipes: ["Steam pipes", "<p>Pipes wrapped in white lagging run along the ceiling to the radiators upstairs. One hand wheel is painted red.</p>"],
    bulb: ["A light bulb", "<p>A bare bulb on a cord, with a pull chain.</p>"],
    broom: ["A push broom", "<p>Mr Olsen’s broom, worn to a slant. He has swept Room 4 with it every afternoon since before the war.</p>"],
    ashcan: ["The ash can", "<p>A galvanised can full of cold grey ash, with a scoop hanging on the rim.</p>"],
    "cellar-door": ["The coal-yard door", "<p>A plank door to the coal yard, drifted shut from outside. Snow has blown in under it in a thin white line.</p>"],
    "bench-olsen": ["Mr Olsen’s workbench", "<p>A pine bench with a vice, and a pegboard with a painted outline round every tool. Not one is out of place. His tin mug is still half full of cold coffee.</p>"],
    scale: ["A balance scale", "<p>A brass scale with two pans. A card propped against it in Mr Olsen’s square capitals: “ONE STRAND, YOU HOLD IT ALL. TWO STRANDS, HALF. THREE, A THIRD. BUT EVERY STRAND NEEDS ITS OWN LENGTH OF ROPE.”</p>"],
    "olsen-chair": ["Mr Olsen’s chair", "<p>A high chair pulled up to the bench. Forty winters have polished the seat and worn a hollow in the footrest.</p>"],
    "cellar-calendar": ["A coal merchant’s calendar", "<p>“Hollow County Coal, February 1957.” Each day has a tally of buckets in pencil. Friday the 15th just says: <b>LAST FIRE.</b></p>"],
    chimney: ["The chimney", "<p>Bare brick, warm from the boiler below. The chimney runs straight up through the ceiling.</p>"],
    "chimney-cellar": ["The chimney", "<p>The boiler’s flue goes into the bottom of the chimney here. It runs straight up through the school.</p><p>A poker and an ash rake hang by the little cleanout door. The third nail is empty. " + (s.items.includes("hook") ? "This is where the flue hook belongs." : "FLUE HOOK, says the pencil under it.") + "</p>"],
    "vent-east": ["A round vent", "<p>A louvred vent in the gable. Moonlight comes through it in stripes.</p>"],
    "vent-west": ["A round vent", "<p>A louvred vent in the gable. Moonlight comes through it in stripes.</p>"],
    colors: ["The flag", "<p>Forty-eight stars, six even rows of eight. Every morning in Room 4 begins here, hand on heart, and then arithmetic.</p>"],
    star: ["A cardboard star", "<p>The gold star from every Christmas play, cardboard and glitter on a broom handle. Half the glitter is on the floor.</p>"],
    "dress-form": ["A dress form", "<p>A tailor’s dummy for the costumes. Someone has pinned a paper crown on it.</p>"],
    slates: ["Old slates", "<p>Writing slates tied with string, from before the school had paper to spare.</p>"],
    "attic-desks": ["Old desks", "<p>Desks too broken to mend, stacked under the roof. One lid says “1931” in pen knife.</p>"],
    "attic-trunk": ["A costume trunk", "<p>Shepherds’ robes, angel wings and a donkey’s head made of papier-mâché.</p>"],
    "chimney-attic": [
      "The chimney",
      "<p>The chimney rises through the attic and out of the roof. On the low south side, where you have to crawl, some of the bricks have letters scratched into them.</p>",
    ],
    gramophone: ["A record of Grade 7, June 1947", "<p>Sixteen children singing “Auld Lang Syne”, mostly in tune. At the end a girl says: <i>“This is Ruth. Walter is the best speller in the county, whatever the judge says.”</i></p>"],
    initials: ["Carved in the collar tie", "<p><b>R.L. + W.P. 1947</b>, cut with a pocketknife. Under them, smaller: <i>best spellers in the county</i>.</p>"],
    bricks: [
      "Scratched bricks",
      "<p>Seven bricks on the low side of the chimney have a letter scratched into them: <b>" +
        c.bricks.map((b) => b.letter).sort().join(", ") +
        "</b>. Soot is packed into the joints. " +
        (s.items.includes("hook") ? "The flue hook will go into a crack." : "You’d need something thin with a hook on the end to draw one out.") +
        "</p>",
    ],
    attic: ["The attic", "<p>Bare rafters and roof boards, frost on the nail points. The planks down the middle are safe to walk on; everywhere else is joists and lath.</p>"],
    cellar: ["The boiler room", "<p>Fieldstone walls, their whitewash worn thin. It’s warm and dry. It smells of coal smoke and oil.</p>"],
    pole: ["The window pole", "<p>A long oak pole with a brass hook on the end, for the high windows and the hatches nobody can reach. It lies where you set it down.</p>"],
    hooks: ["The pole hooks", "<p>Two brass hooks on the pier by the windows, worn bright where a long pole has rested on them for years. They’re empty.</p>"],
    flagstand: ["The flag stand", "<p>An iron stand with an empty socket. The school flag lies folded beside it, with its brass eagle.</p>"],
    scarf: ["A red scarf", "<p>Hand-knitted, and long enough to go round twice. A name tape is stitched inside one end in small neat capitals: <b>E. AVERY</b>.</p><p>It smells of chalk and peppermints.</p>"],
    coathooks: ["The coat hooks", "<p>A row of brass hooks on an oak rail by the door. Miss Avery’s spare coat hangs next to a leather satchel, worn through at both corners." + (s.items.includes("torch") ? "" : " The metal rim of a flashlight sticks out of the coat pocket.") + "</p>"],
    "teacher-chair": ["Miss Avery’s chair", "<p>A straight-backed oak chair. The edge of the seat is worn smooth where Miss Avery perches when she reads aloud.</p>"],
    "map-case": ["The map case", "<p>A long wooden roller case above the board. A ring hangs down from it for pulling the map.</p>"],
    lamp: ["The desk lamp", "<p>A brass lamp with a green glass shade.</p>"],
    bench: ["The piano bench", "<p>The lid lifts, but there’s only sheet music inside: marches, hymns and “Turkey in the Straw”.</p>"],
    shelves: ["The library shelves", "<p>Cloth-bound books with little paper labels. The numbers run from smallest to largest, followed by the stories in order by author.</p>"],
    table: [
      "The reading table",
      "<p>The dictionary falls open at a dog-eared page. Someone underlined one entry in pencil.</p>" +
        "<p><b>" + c.word.toLowerCase() + "</b> <i>(" + dictionary[c.word][0] + ")</i> " + dictionary[c.word][1] + "</p>" +
        (s.seen.includes("diary") ? "<p>The same word Ruth spelled at the county bee. You can compare it with her diary.</p>" : ""),
    ],
    "table-chairs": ["A reading chair", "<p>An oak chair drawn up to the dictionary. One rung is worn pale where a reader rested a heel.</p>"],
    oculus: ["The round window", "<p>A round window high in the end wall. Moonlight falls through it onto the reading table.</p>"],
    loft: ["The loft", "<p>A gallery runs over the back of the library, reached by the ladder.</p>"],
    deck: ["The reading deck", "<p>A low platform under the loft, with crates of old magazines on it. There’s a dark space underneath, just high enough to crawl into.</p>"],
    "loft-clutter": ["A place to read", "<p>A cushion gone flat in the middle, a folded blanket and a pile of books, just where the lantern falls. Behind them stand the rolled wall maps, some cartons and bundles of old magazines tied with string.</p>"],
    "nook-sconce": ["The wall lamp", "<p>A brass wall lamp with a ribbed glass chimney, wired up with the rest of the library.</p>"],
    "nook-lamp": ["The reading lamp", "<p>A green enamel shade on a brass rod. It’s wired to the same switch as the lights in Room 4, so it has been burning behind the bookcase since this afternoon.</p>"],
    "loft-lantern": ["The barn lantern", "<p>An old barn lantern, wired for a bulb and hung from the ceiling where a reader would want it.</p>"],
    pendant: ["A ceiling light", "<p>A white glass globe on a long cord.</p>"],
    ladder: ["The ladder", "<p>A library ladder hooked over the loft rail. Face it and press Space, or tap Climb, to go up.</p>"],
    "back-seats": ["A loose seat", "<p>A folding seat for the back row, its hinges stiff.</p>"],
  };
}

// The rescue in order, with three hints for each step.
export function trail(c, s) {
  const has = (id) => s.items.includes(id);
  const seen = (id) => s.seen.includes(id);
  const ruth = "desk " + deskLabel(c.deskOf(0));
  const other = "desk " + deskLabel(c.deskOf(c.absent[1]));
  const [city, , lat, lon] = c.place;
  const deg = (v, pos, neg) => Math.abs(v) + "° " + (v >= 0 ? pos : neg);
  // Players take the rooms in their own order. A step also counts as done
  // once anything it leads to is behind them, so a hint never points back.
  const through = s.globeOpen || s.bookcaseOpen;
  const found = s.boxOpen || s.bricksOut;
  const past = {
    letter: has("postcard") || through,
    register: has("postcard") || through,
    postcard: through,
    map: through,
    globe: s.bookcaseOpen,
    bookcase: s.cartMoved,
    lemon: seen("drawer-6") || has("key") || seen("diary") || found,
    catalogue: has("key") || seen("diary") || found,
    torch: s.bricksOut,
    key: s.trunkOpen || seen("diary") || found,
    trunk: seen("diary") || found,
    diary: found,
    cart: s.trapOpen,
    olsen: s.trapOpen,
    padlock: found,
    records: s.bricksOut,
    hatch: s.bricksOut,
    bricks: s.capsuleDown,
    pulley: s.capsuleOpen,
  };
  return [
    ["letter", seen("letter"), "What did Miss Avery ask at the farewell supper?", "Her supper notes are on the teacher’s desk, up on the platform.", "Read the packing list with her speech. Two of the desks held mail instead of keepsakes."],
    ["register", seen("register"), "Which two desks held mail for the exhibit?", "The green register on the teacher’s desk shows who was absent on the last day.", "Find Ruth Lindqvist and " + pupils[c.absent[1]] + " on the seating plan for June 13, 1947. Check both desks."],
    ["postcard", has("postcard"), "Two pupils missed the last day in 1947. Look in their old desks.", "Use the seating plan in the register to find " + first(0) + "’s desk. Lift the lid.", "Ruth sat at " + ruth + ". Row A is the front row and seat 1 is by the bookcase wall."],
    ["map", s.map, "The postcard says where Ruth lives now. Find it on a map.", "There’s a world map rolled up above the blackboard. Pull it down.", "Examine the map case above the middle of the board to pull the map down."],
    ["globe", s.globeOpen, "The globe in the corner wants a place: latitude and longitude.", "Find " + city + " on the map. Read its latitude and longitude to the nearest ten degrees, then set the globe’s rings.", "Set the globe to " + deg(lat, "N", "S") + " and " + deg(lon, "E", "W") + "."],
    ["bookcase", s.bookcaseOpen, "Ruth saw Walter’s four books on the returns cart. His card lists the titles.", "Pick out the four books on Walter’s card from the cart, then shelve them on the bookcase in call-number order.", "Match the four titles on Walter’s card. Shelve numbers from low to high, then fiction alphabetically by author."],
    ["lemon", s.inked, "The blank paper from the other absent pupil’s desk is not really blank.", "Lemon juice makes invisible ink. Heat brings it out. What is warm in this room?", "Take the paper from " + other + ", then examine a radiator under the windows while you hold it."],
    ["catalogue", seen("drawer-6"), "Ruth filed her diary like a library book. How are authors listed?", "The catalogue is in the library behind the bookcase. Find the drawer for the sender’s surname.", "The sender was Ruth Lindqvist. Open drawer L."],
    ["torch", has("torch"), "Parts of this school are too dark to search. Look for something with a metal rim near the door.", "Miss Avery’s coat hangs on the hooks by the door.", "Examine the coat on the hooks by the door to find the flashlight, then press F or tap the light to turn it on."],
    ["key", has("key"), "The trunk key is under a loose board below the reading deck in the library.", "Crawl under the low reading deck beneath the loft. You’ll crawl on your own when the ceiling is low.", "Turn on the flashlight, crawl under the deck to the far left corner by the wall, and examine the loose floorboard."],
    ["trunk", s.trunkOpen, "The trunk marked R. L. is up in the loft.", "Climb the library ladder: face it and press Space, or tap Climb.", "Up in the loft, examine the trunk by the back wall while you carry the brass key."],
    ["diary", seen("diary"), "Read what Ruth wrote.", "Ruth’s diary is in the open trunk.", "Examine the diary in the trunk in the loft."],
    ["cart", s.cartMoved, "The way down is under Miss Avery’s platform.", "Check what’s parked on the platform. The cart is lighter once you’ve put Walter’s books back.", "Examine the RETURNS cart on the platform and roll it aside."],
    ["olsen", seen("olsen"), "Under the cart is a trapdoor. Its padlock has a tag.", "The tag says Mr Olsen’s combination is a tune, and it’s in the bench. Which bench is in Room 4?", "Open the piano bench by the piano and read Mr Olsen’s sheet of music."],
    ["padlock", s.trapOpen, "Mr Olsen’s tune spells the padlock’s four letters.", "Name each note by where it sits on the staff. Lines bottom to top are E G B D F; spaces are F A C E.", "Set the padlock to " + c.tune.split("").join(" ") + "."],
    ["records", s.boxOpen, "Ruth hid the trophy behind the old records in the boiler room.", "The school records are in boxes, one per year, labelled in Roman numerals. The chart with the times tables in Room 4 explains them.", "1947 is " + roman(1947) + ": M = 1000, CM = 900, XL = 40, VII = 7. Open that box on the shelving in the boiler room."],
    ["hatch", s.hatchOpen, "Ruth’s letter to Walter mentions a chimney and a hatch by the windows.", "Ruth used Miss Avery’s window pole. Its hooks by the windows are empty. The notice board says where it went.", "The school flag on the platform hangs from the window pole. Untie the flag, take the pole, and examine the hatch while you hold it."],
    ["bricks", s.bricksOut, "The capsule is behind a brick in the chimney, up in the attic.", "Crawl to the low south side of the chimney with your light on and the flue hook in your bag. Which letter did the judge miss in Ruth’s word?", "Ruth spelled " + c.word + " as " + slips[c.word] + ". Draw the brick marked " + wrongLetter[c.word] + "."],
    ["pulley", s.capsuleDown, "The capsule is too heavy to carry down a ladder. There’s a block and tackle over the hatch.", "More strands make it lighter to hold, but each strand needs " + DROP + " ft of rope. You can hold " + HOLD + " lb.", "Divide the capsule’s weight by the strands; keep it at " + HOLD + " lb or less. Multiply the strands by " + DROP + "; keep it within the rope’s length."],
    ["capsule", s.capsuleOpen, "The capsule is in the classroom. Open it.", "Examine the tin box on the classroom floor under the hatch.", "Open the capsule, decide what to do with the scorecard, then wait for first light."],
  ].map(([id, done, ...tiers]) => [id, !!(done || past[id]), ...tiers]);
}

// The camera club's four photographs are a mystery of their own, so they get
// their own hints.
export function photoTrail(c, s) {
  const seen = (id) => s.seen.includes(id);
  const f = plateCase(c);
  const inFrame = ["the cup alone", "the cup beside the bag", "the cup inside the bag", "the empty counter"];
  return [
    ["frames", seen("developed"), "Four slides are waiting at the viewer on the piano. They tell a story.", "Put the slides in the order things happened. When does the satchel come into the picture?", "Load them in this order: " + inFrame.join(", ") + "."],
    ["lining", seen("logbook"), "The marks along the edge of the strip say who took the pictures.", "The first two marks are the photographer’s seat. A is nearest the board and 1 nearest the bookcase.", "Lift the lid of desk " + deskLabel(f.desk) + " and look under the lining."],
    ["slip", seen("receipt"), "The photographer hid a dated slip. The note from the desk says where.", "Search " + f.witness.place + ".", "Search " + f.witness.place + " again and choose “Examine the folded slip”."],
    ["crop", s.printMatched, "The Gazette printed only part of one slide. Which one?", "Look at the counter and the handles in the clipping, then compare each slide.", "The newspaper cropped the slide that shows " + inFrame[f.print] + ". Slide the clipping until the edges line up."],
    ["verdict", s.proved, "The paper says the picture was taken on June 9. Do the edge marks agree?", "The last two marks are the day in June.", "The pictures are from June " + f.day + ", after the cup went missing. The club staged them."],
    ["deliver", !!s.delivery, "You can prove the caption wrong. Who should hear it first?", "The satchel on the hooks by the door can carry the proof. So can the open time capsule.", "Open Miss Avery’s satchel and ask her to sign, or address the correction at the capsule."],
  ];
}

export const secretsList = [
  ["photo", "The photograph behind the clock"],
  ["list", "The false bottom in a desk"],
  ["ghost", "The question in the chalk dust"],
  ["record", "A record of the class singing"],
  ["initials", "Initials in the rafters"],
];

// How the night ends. The first that fits is the one you get.
export const endings = [
  ["friends", "Friends Whatever Happens"],
  ["truth", "The Whole Truth"],
  ["sealed", "Sealed for June"],
  ["ashes", "Ashes"],
  ["dark", "Down in the Dark"],
  ["dawn", "First Light"],
  ["private", "The First Reader"],
  ["press", "Page One"],
  ["signed", "In Their Own Voices"],
  ["library", "The First Loan"],
  ["carbon", "The Carbon Copy"],
];
export function endingOf(s) {
  if (plateEnding(s) === "carbon") return "carbon";
  if (!s.bricksOut) return "dawn";
  if (s.capsuleOpen && s.delivery === "library" && s.trophyLeft && s.seen.includes("voucher")) return "library";
  const correction = plateEnding(s);
  if (correction) return correction;
  if (s.trophyLeft && !s.burned && s.items.includes("photo") && (s.sealed || s.items.includes("scorecard"))) return "friends";
  if (s.burned) return "ashes";
  if (s.sealed) return "sealed";
  if (s.items.includes("scorecard")) return "truth";
  return "dark";
}
