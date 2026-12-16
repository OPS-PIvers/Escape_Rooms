import { plateEnding } from "./plates.js";
// The Last Lesson: everything the player reads.
//
// Each document is [title, html, style, eyebrow]. They take the seeded case
// so names, seats, places, books and words change from game to game.
import { pupils, keepsakes, deskLabel, ROWS, roman, wrongLetter, DROP, HOLD } from "./case.js";

export const esc = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
const HERE = "Pine Hollow School &nbsp;•&nbsp; 1957";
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
  clue: "Ruth’s clue",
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
    letter: [
      "A letter on the teacher’s desk",
      '<div class="letter"><p>My dear,</p><p>Thank you for staying. Ten years ago, my class of 1947 hid a time capsule somewhere in this building. They were to open it together this June. At dawn the wreckers come, and the capsule will go with the walls unless somebody finds it tonight.</p><p>The class kept the hiding place secret, even from me. But one of them chose it, and she left a trail. I have spent ten years of evenings in this room, and I believe I know where that trail begins.</p><p>My knees no longer climb ladders. Yours do. So while I fetch Mr Olsen and his sleigh, I have written it out for you the only way I know how: as a lesson. Take it in order. The board will start you off, and my register is here on the desk.</p><p>Two of my pupils from that year have carried something heavy for ten years. I believe this old building can set it down for them, if you let it tell you how.</p><p>We will be back within the hour. Keep warm by the radiators.</p><p class="sign">E. Avery</p><p class="ps">P.S. My flashlight is in my coat by the door. The library is dark. P.P.S. The slide viewer on the piano still works. If you find the newspaper clipping, look at the date.</p></div>',
      "paper",
      "Thursday &nbsp;•&nbsp; 14 February 1957",
    ],
    board: [
      "The blackboard",
      '<div class="chalk"><p class="board-title">The Last Lesson &nbsp;·&nbsp; Feb. 14, 1957</p><p><b>1. Roll call.</b> Who sat where in 1947? Who missed the last day of school? <i>(My register.)</i></p><p><b>2. Geography.</b> An old friend wrote from far away. Find her on the map. The globe will want to know where.</p><p><b>3.</b> <span class="smudge">' +
        (s.seen.includes("ghost")
          ? "Stand tall. Time keeps a secret over my head."
          : "Rubbed out. Only a grey smear of chalk is left.") +
        '</span></p><p><b>Homework.</b> Return what is overdue.</p></div>',
      "board",
      "Room 4",
    ],
    register: [
      "Miss Avery’s register, 1946–47",
      '<p>A green cloth register, older than the others on the desk. Most pages are ticks in neat columns. A ribbon marks the last page.</p>' +
        chart() +
        '<p class="register-day"><b>Friday, 6 June 1947.</b> Last day of school. Absent: ' +
        esc(pupils[c.absent[0]]) +
        " (packing, family moving away) and " +
        esc(pupils[other]) +
        " (measles).</p>" +
        '<p class="pencil">In pencil, newer: “I’ve left something in each of their desks. E.A.”</p>',
      "paper wide",
      "Grade 7 &nbsp;•&nbsp; Pine Hollow School",
    ],
    postcard: [
      "A postcard in " + esc(first(0)) + "’s old desk",
      '<div class="postcard"><div class="postmark">' +
        esc(city.toUpperCase()) +
        "<br>12 JAN 1957</div><p>Dear Miss Avery,</p><p>I’m in " +
        esc(country) +
        " now with my own two children. Father’s work took us everywhere after Pine Hollow, and I never came back. When I heard the school is coming down, I knew I had to write.</p><p>I never told the truth about June 1947. Not to you, not to anyone. I wrote it down instead, and the diary is still in the school, where we kept our secrets. Please let a pupil find it. I’d be too ashamed for you to read it first.</p><p>Tell Walter I’m sorry, if you ever see him.</p><p class=\"sign\">Ruth (Lindqvist)</p></div>" +
        '<p class="pencil">Underneath, in Miss Avery’s pencil: “Find her on my map. Set my globe to her, to the nearest ten degrees. E.A.”</p>',
      "paper",
      "Postmarked " + esc(city),
    ],
    map: [
      "The world, School Edition 1946",
      '<p>Lines of latitude run east and west, every ten degrees north or south of the Equator. Lines of longitude run north to south, every ten degrees east or west of Greenwich. Pinch or zoom to read the small print.</p><div class="map-view"><img src="assets/lesson/map.webp" alt="A world map with latitude and longitude lines every ten degrees and eighteen cities marked with red dots." /></div>',
      "map",
      "Pulled down over the board",
    ],
    card: [
      "Walter’s library card",
      '<div class="index-card"><p class="card-head">PINE HOLLOW SCHOOL LIBRARY<br><b>Borrower: Walter Pruitt</b>, Grade 7</p><table class="loans"><tr><th>Title</th><th>Due</th></tr>' +
        c.walter.map((i) => "<tr><td>" + esc(shelfOf(i)[1]) + "</td><td>13 June 1947</td></tr>").join("") +
        '</table><p class="stamp">PRIVILEGES WITHDRAWN 9 JUNE 1947</p></div>' +
        '<p class="pencil">Clipped to it, a note from Miss Avery: “Walter was blamed for something I never believed he did, and he never came back to the library. His four books are on the RETURNS cart, ten years late. Shelve them where they belong. Every book has a number, and the numbers go in order. E.A.”</p>',
      "paper",
      "Inside the globe",
    ],
    lemon: [
      "A sheet of blank notepaper",
      s.inked
        ? '<div class="letter lemon"><p>Brown letters have come up on the warm paper, in a careful school hand:</p><p class="ink">The library has more than books. Ask the card catalogue for the girl who won in 1947. It remembers what the honour roll has forgotten.</p></div>'
        : '<div class="letter blank"><p>Nothing is written on it. It smells faintly of lemons. In the corner, in Miss Avery’s pencil: “A lesson for a cold night.”</p></div>',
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
        '<p class="day">Thursday, 12 June</p><p>We hid the time capsule today. I chose the place, high up where nobody goes, and I put a clue to it with the trophy, so whoever is brave enough to go down there will be the one who opens it. Father says we leave for good on Saturday.</p><p>Whoever reads this: the way down is under Miss Avery’s platform. I’m sorry, Walter.</p><p class="sign">R. L.</p></div>',
      "paper diary-page",
      "From the trunk in the loft",
    ],
    photo: [
      "A photograph behind the clock",
      '<div class="snapshot"><div class="print"><img src="assets/lesson/friends.webp" alt="Ruth points to Walter’s ribbon. The two of them are laughing on the school steps."></div><p>A transparency is tucked behind the print. It will fit the slide viewer on the piano.</p><p class="pencil">On the back: “R. L. and W. P., Pine Hollow’s best spellers, spring 1947. Friends whatever happens.” And newer, in pencil: “Time kept this for me. E.A.”</p></div>',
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
        '<p class="pencil">In Miss Avery’s pencil, under the staff: “Mr Olsen whistles this all day long, and he set his lock by it. The lines, bottom to top, are <b>E G B D F</b> (Every Good Boy Does Fine). The spaces spell <b>F A C E</b>.”</p></div>',
      "paper",
      "In the piano bench",
    ],
    tag: [
      "A tag on the padlock",
      '<div class="index-card"><p>A brass padlock with four letter wheels, each stamped A to G. A luggage tag is tied to the shackle:</p><p class="pencil">“For Mr Olsen, who forgets numbers but never a tune. It’s in the bench. E.A.”</p></div>',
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
      "An envelope: “For whoever is brave enough”",
      '<div class="letter"><p>If you’ve come this far, you’re braver than I was.</p><p>We put the time capsule up where the smoke goes out, and bricked it in. It’s behind the brick with the letter the judge should have caught. You’ll know the word if you’ve read my diary.</p><p>Bring a light, and Miss Avery’s window pole. The hatch is in the ceiling over by the windows.</p><p class="sign">R. L., 12 June 1947</p></div>',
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
      '<div class="cards"><p class="index-card">LANTERNS. 621.32 Lan.</p><p class="index-card found"><b>LINDQVIST, Ruth.</b> Library monitor, 1946–47.<br>Diary, 1947. Private. Not for loan.<br>Kept: <b>the loft, in the trunk marked R. L.</b></p><p class="index-card found">Trunk key: under the loose board below the reading deck. <i>Bring a light.</i> E.A.</p><p class="index-card">LITTLE WOMEN. Fic Alc.</p></div>',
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
  const winner = s.seen.includes("diary") ? "Ruth Lindqvist" : "a name scraped away";
  return {
    honour: [
      "Spelling champions",
      "<p>A varnished board with a gold-leaf name for every year: 1938 Agnes Moe, 1939 Carl Haugen, 1940 Lillian Strand, up to 1956 Peter Novak.</p><p>The space for <b>1947</b> has been scraped down to bare wood with a penknife. Only the tail of a capital L is left.</p>" +
        (s.seen.includes("diary") ? "<p>Now you know the name was " + winner + ", and why she scraped it off.</p>" : ""),
    ],
    bulletin: [
      "The notice board",
      '<ul class="notices"><li><b>NOTICE.</b> This building will be demolished at dawn on 15 February 1957 by the Hollow County Wrecking Co. (foreman W. Pruitt). Pupils report to the new consolidated school on Monday.</li><li><b>LOST &amp; FOUND.</b> One red mitten (left). One harmonica. Added in Miss Avery’s hand: <span class=\"pencil\">“MISSING: my window pole, from its hooks by the windows. Did someone borrow it for the flag again? E.A.”</span></li><li><b>COUNTY SPELLING BEE</b>, Saturday 7 June 1947. Good luck, Ruth &amp; Walter!</li><li><b>CLASS OF ’47 TIME CAPSULE.</b> To be opened June 1957. Location: TOP SECRET! (Don’t bother asking.)</li><li><b>BOOK FAIR</b> in the gymnasium, Friday.</li><li><b>BELL DRILL.</b> When you hear the hand bell, line up at the door.</li></ul><p>The spelling bee notice is ten years old. Somebody never took it down. And the foreman’s name on the demolition notice is one you’ve heard before.</p>',
    ],
    photo: [
      "Class of 1947",
      '<figure class="class-photo"><img src="assets/lesson/class1947.webp" alt="Thirteen children in winter coats and sweaters on the snowy steps of a white clapboard schoolhouse, with their teacher standing at the end of the front row." /></figure><p>The class on the school steps in the snow, Miss Avery at the end of the row. A few of the sixteen are missing: a sick day, maybe. The names were typed underneath, but damp has blurred them. You can make out the first, <b>Ruth Lindqvist</b>, and one near the end, <b>Walter Pruitt</b>.</p>',
    ],
    calendar: [
      "February 1957",
      "<p>A grocer’s calendar. Every school day is crossed off up to the 14th. Friday the 15th has a red ring around it and one word: <b>DAWN</b>.</p>",
    ],
    rules: ["Our rules", "<p>1. Listen. 2. Be kind. 3. Hands to yourself. 4. Return what you borrow. 5. Tell the truth, even when it’s hard.</p><p>Number 5 has been underlined so many times the paper is thin.</p>"],
    times: ["Times tables", "<p>A printed chart from 1 × 1 to 12 × 12. Someone has pencilled a tiny star next to 7 × 8 = 56.</p>"],
    alphabet: ["The alphabet", "<p>Copperplate capitals and small letters run along the top of the board, from Aa to Zz. Miss Avery’s pupils traced them for forty years.</p>"],
    clockLow: ["The wall clock", "<p>A plain school clock high over the board, ticking loudly. It hangs out of reach from the floor. You’d need to stand on something.</p>"],
    clock: ["Behind the clock", "<p>Standing on the desk, you lift the clock off its nail. Tucked into a hollow in the plaster behind it is a photograph.</p>"],
    window: ["The windows", s.elapsed > (s.limit || 2400) * .923
      ? "<p>Beyond the split-rail fence, a strip of apricot light is rising over the field. You listen for the sleigh. The sashes are still frozen shut.</p>"
      : "<p>Snow is banked halfway up the glass. Above it, the schoolyard is blue under a full moon, and the split-rail fence runs off past the pines. The sashes are frozen shut.</p>"],
    door: ["The door", "<p>The drift outside has packed against the door. It gives an inch, then stops. Nobody will dig through that before first light, when Miss Avery and Mr Olsen bring the sleigh ahead of the wreckers.</p>"],
    radiator: ["A radiator", "<p>Hot cast iron, knocking now and then as the steam comes up. It’s the warmest thing in the room.</p>"],
    piano: ["The piano", "<p>An upright walnut piano with yellowed keys. The school song, “Pine Hollow, Fair and Free”, is propped on the music desk.</p>"],
    cart: ["The RETURNS cart", "<p>The library cart, empty now, pushed along the platform out of the way.</p>"],
    apple: ["An apple", "<p>A polished red apple, a gift from somebody this morning. It still smells sweet.</p>"],
    pencils: ["A jar of pencils", "<p>Red and blue pencils, every one sharpened to a needle point.</p>"],
    sharpener: ["The pencil sharpener", "<p>A crank sharpener screwed to the wall, its drawer full of shavings. It smells of cedar.</p>"],
    basket: ["The wastepaper basket", "<p>Crumpled spelling tests and an orange peel. One test has a gold star on it.</p>"],
    chalk: ["The chalk ledge", "<p>Stubs of white chalk and a felt eraser, grey with dust.</p>"],
    platform: ["The teacher’s platform", "<p>A low wooden platform runs the width of the room so the teacher can see every desk.</p>"],
    trapdoor: [
      "A trapdoor",
      s.trapOpen
        ? "<p>The trapdoor stands open against the wall. Iron rungs go down into the warm dark of the boiler room.</p>"
        : s.seen.includes("diary")
          ? "<p>The trapdoor in the platform, held shut with a padlock stamped OLSEN. Ruth’s trophy, and the clue to the capsule, are down there in the boiler room.</p>"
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
      "<p>A cast-iron boiler the size of a wardrobe, painted green, warm as a stove. Fire glows through the slots in the firebox door. The gauge reads a steady five pounds of steam. Somebody has kept it fed all night.</p>" +
        (s.burned ? "<p>A curl of grey ash is all that’s left of the scorecard.</p>" : ""),
    ],
    coal: ["The coal bin", "<p>A plank bin heaped with coal, a shovel leaning on it. Mr Olsen filled it for one last night.</p>"],
    chute: ["The coal chute", "<p>A little window high in the wall where the coal comes down the chute. It’s packed with snow, glowing faintly blue with moonlight.</p>"],
    pipes: ["Steam pipes", "<p>Pipes wrapped in white lagging run along the ceiling to the radiators upstairs. One hand wheel is painted red.</p>"],
    bulb: ["A light bulb", "<p>A bare bulb on a cord. The filament is broken. That explains why Mr Olsen keeps a lantern.</p>"],
    ashcan: ["The ash can", "<p>A galvanised can full of cold grey ash, with a scoop hanging on the rim.</p>"],
    "cellar-door": ["The coal-yard door", "<p>A plank door to the coal yard, drifted shut from outside. Snow has blown in under it in a thin white line.</p>"],
    "bench-olsen": ["Mr Olsen’s workbench", "<p>A pine bench with a vice and a pegboard of tools: a hammer, a saw, a spanner. His tin mug is still half full of cold coffee.</p>"],
    scale: ["A balance scale", "<p>A brass scale with two pans. A card propped against it in Mr Olsen’s square capitals: “ONE STRAND, YOU HOLD IT ALL. TWO STRANDS, HALF. THREE, A THIRD. BUT EVERY STRAND NEEDS ITS OWN LENGTH OF ROPE.”</p>"],
    "olsen-chair": ["Mr Olsen’s chair", "<p>A kitchen chair, turned to face the boiler. The seat is polished by forty winters.</p>"],
    "cellar-calendar": ["A coal merchant’s calendar", "<p>“Hollow County Coal, February 1957.” Each day has a tally of buckets in pencil. Friday the 15th just says: <b>LAST FIRE.</b></p>"],
    chimney: ["The chimney", "<p>Bare brick, warm from the boiler below. The chimney runs straight up through the ceiling.</p>"],
    "chimney-cellar": ["The chimney", "<p>The boiler’s flue goes into the bottom of the chimney here. It runs straight up through the school.</p>"],
    "vent-east": ["A round vent", "<p>A louvred vent in the gable. Moonlight comes through it in stripes.</p>"],
    "vent-west": ["A round vent", "<p>A louvred vent in the gable. Moonlight comes through it in stripes.</p>"],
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
    attic: ["The attic", "<p>Bare rafters and roof boards, frost on the nail points. The planks down the middle are safe to walk on; everywhere else is joists and lath.</p>"],
    cellar: ["The boiler room", "<p>Whitewashed stone walls, warm and dry. It smells of coal smoke and oil.</p>"],
    pole: ["The window pole", "<p>A long oak pole with a brass hook on the end, for the high windows and the hatches nobody can reach. It lies where you set it down.</p>"],
    hooks: ["The pole hooks", "<p>Two brass hooks on the pier by the windows, worn bright where a long pole has rested on them for years. They’re empty.</p>"],
    flagstand: ["The flag stand", "<p>An iron stand with an empty socket. The school flag lies folded beside it, with its brass eagle.</p>"],
    coathooks: ["The coat hooks", "<p>A row of brass hooks on an oak rail by the door. Miss Avery’s winter coat and red scarf hang next to a school satchel. The leather is worn through at both corners.</p>"],
    "teacher-chair": ["Miss Avery’s chair", "<p>A wooden swivel chair with a flat cushion. It creaks when you turn it.</p>"],
    "map-case": ["The map case", "<p>A long wooden roller case above the board. A ring hangs down from it for pulling the map.</p>"],
    lamp: ["The desk lamp", "<p>A brass lamp with a green glass shade.</p>"],
    bench: ["The piano bench", "<p>The lid lifts, but there’s only sheet music inside: marches, hymns and “Turkey in the Straw”.</p>"],
    shelves: ["The library shelves", "<p>Shelves of cloth-bound books from floor to ceiling, every spine labelled with a call number. They run in order: numbers first, smallest to largest, then the stories, by author.</p>"],
    table: ["The reading table", "<p>A dictionary lies open on the table, at the S page. A pencil line runs under <i>separate (adj.)</i>.</p>"],
    "table-chairs": ["A reading chair", "<p>A small chair, sized for a ten-year-old.</p>"],
    oculus: ["The round window", "<p>A round window high in the end wall. Moonlight falls through it onto the reading table.</p>"],
    loft: ["The loft", "<p>A gallery runs over the back of the library, reached by the ladder.</p>"],
    deck: ["The reading deck", "<p>A low platform under the loft, with crates of old magazines on it. There’s a dark space underneath, just high enough to crawl into.</p>"],
    "loft-clutter": ["Loft clutter", "<p>Old slates, a broken globe stand and bundles of National Geographic tied with string.</p>"],
    "nook-lamp": ["A hanging lantern", "<p>An iron lantern on a chain, glowing warm.</p>"],
    pendant: ["A ceiling light", "<p>A white glass globe on a long cord.</p>"],
    ladder: ["The ladder", "<p>A library ladder hooked over the loft rail. Face it and press Space, or tap Climb, to go up.</p>"],
    "back-seats": ["A loose seat", "<p>A folding seat for the back row, its hinges stiff.</p>"],
  };
}

// The main thread of PR 1 in order, with three hints for each step.
export function trail(c, s) {
  const has = (id) => s.items.includes(id);
  const seen = (id) => s.seen.includes(id);
  const ruth = "desk " + deskLabel(c.deskOf(0));
  const other = "desk " + deskLabel(c.deskOf(c.absent[1]));
  const [city, , lat, lon] = c.place;
  const deg = (v, pos, neg) => Math.abs(v) + "° " + (v >= 0 ? pos : neg);
  return [
    ["letter", seen("letter"), "Miss Avery left something for you on her desk.", "Read the letter on the teacher’s desk, on the platform at the front.", "Walk up to the teacher’s desk and examine the papers beside the register."],
    ["register", seen("register"), "The board says to take the roll. Miss Avery’s register will help.", "Read the register on the teacher’s desk. Look for who was absent on the last day.", "The register shows the seating plan and two absences on 6 June 1947. Their desks hold what Miss Avery left."],
    ["postcard", has("postcard"), "Two pupils missed the last day in 1947. Look in their old desks.", "Use the seating plan in the register to find " + first(0) + "’s desk. Lift the lid.", "Ruth sat at " + ruth + ". Row A is the front row and seat 1 is by the bookcase wall."],
    ["map", s.map, "The postcard says where Ruth lives now. Find it on a map.", "There’s a world map rolled up above the blackboard. Pull it down.", "Examine the map case above the middle of the board to pull the map down."],
    ["globe", s.globeOpen, "The globe in the corner wants a place: latitude and longitude.", "Find " + city + " on the map. Read its latitude and longitude to the nearest ten degrees, then set the globe’s rings.", "Set the globe to " + deg(lat, "N", "S") + " and " + deg(lon, "E", "W") + "."],
    ["bookcase", s.bookcaseOpen, "Walter never returned his books. The RETURNS cart is on the platform.", "Pick out the four books on Walter’s card from the cart, then shelve them on the bookcase in call-number order.", "Each gap on the shelf sits between two numbers. Put each of Walter’s books in the gap where its number fits, smallest numbers on the left."],
    ["lemon", s.inked, "The blank paper from the other absent pupil’s desk is not really blank.", "Lemon juice makes invisible ink. Heat brings it out. What is warm in this room?", "Take the paper from " + other + ", then examine a radiator under the windows while you hold it."],
    ["catalogue", seen("drawer-6"), "The message says to ask the card catalogue about the girl who won in 1947.", "The catalogue is in the library behind the bookcase. Find the drawer for the winner’s surname.", "The winner was Ruth Lindqvist. Open drawer L."],
    ["torch", has("torch"), "The crawlspace is too dark to search. Miss Avery’s letter mentions a flashlight.", "Miss Avery’s coat hangs on the hooks by the door.", "Examine the coat on the hooks by the door to find the flashlight, then press F or tap the light to turn it on."],
    ["key", has("key"), "The trunk key is under a loose board below the reading deck in the library.", "Crawl under the low reading deck beneath the loft. You’ll crawl on your own when the ceiling is low.", "Turn on the flashlight, crawl under the deck to the far left corner by the wall, and examine the loose floorboard."],
    ["trunk", s.trunkOpen, "The trunk marked R. L. is up in the loft.", "Climb the library ladder: face it and press Space, or tap Climb.", "Up in the loft, examine the trunk by the back wall while you carry the brass key."],
    ["diary", seen("diary"), "Read what Ruth wrote.", "Ruth’s diary is in the open trunk.", "Examine the diary in the trunk in the loft."],
    ["cart", s.cartMoved, "Ruth wrote that the way down is under Miss Avery’s platform.", "Something on the platform is parked exactly where it shouldn’t be. Now that it’s empty, it will move.", "Examine the empty RETURNS cart on the platform and roll it aside."],
    ["olsen", seen("olsen"), "Under the cart is a trapdoor. Its padlock has a tag.", "The tag says Mr Olsen’s combination is a tune, and it’s in the bench. Which bench is in Room 4?", "Open the piano bench by the piano and read Mr Olsen’s sheet of music."],
    ["padlock", s.trapOpen, "Mr Olsen’s tune spells the padlock’s four letters.", "Name each note by where it sits on the staff. Lines bottom to top are E G B D F; spaces are F A C E.", "Set the padlock to " + c.tune.split("").join(" ") + "."],
    ["records", s.boxOpen, "Ruth hid the trophy behind the old records in the boiler room.", "The school records are in boxes, one per year, labelled in Roman numerals. You need a light to read them.", "1947 is " + roman(1947) + ": M = 1000, CM = 900, XL = 40, VII = 7. Open that box on the shelving in the boiler room."],
    ["hatch", s.hatchOpen, "Ruth’s clue says the capsule is up where the smoke goes out. The way up is a hatch.", "Ruth says to bring Miss Avery’s window pole. Its hooks by the windows are empty. The notice board says where it went.", "The school flag on the platform hangs from the window pole. Untie the flag, take the pole, and examine the hatch while you hold it."],
    ["bricks", s.bricksOut, "The capsule is behind a brick in the chimney, up in the attic.", "Crawl to the low south side of the chimney with your light on. Which letter did the judge miss in Ruth’s word?", "Ruth spelled " + c.word + " as " + slips[c.word] + ". Pull the brick marked " + wrongLetter[c.word] + "."],
    ["pulley", s.capsuleDown, "The capsule is too heavy to carry down a ladder. There’s a block and tackle over the hatch.", "More strands make it lighter to hold, but each strand needs " + DROP + " ft of rope. You can hold " + HOLD + " lb.", "Divide the capsule’s weight by the strands; keep it at " + HOLD + " lb or less. Multiply the strands by " + DROP + "; keep it within the rope’s length."],
    ["capsule", s.capsuleOpen, "The capsule is in the classroom. Open it.", "Examine the tin box on the classroom floor under the hatch.", "Open the capsule, decide what to do with the scorecard, then wait for first light."],
  ];
}

export const secretsList = [
  ["photo", "The photograph behind the clock"],
  ["list", "The false bottom in a desk"],
  ["ghost", "The lesson that was rubbed out"],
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
