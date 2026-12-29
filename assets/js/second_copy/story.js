// The Second Copy: everything the player reads that isn't printed on a wall.
// The boards and labels themselves are in words.js, written from
// art/second_copy/words.py, so the walls and the game say the same thing.
// Facts are checked against art/second_copy/DESIGN.md and its sources. The
// treaty plates, the Gallery IV cards and every Dakota or Ojibwe word were
// approved for students on Dec 24, 2026; new ones need the same approval.
import { BAYS, TAGS, PLATES, CAUSES, LETTERS, TOWNS, PROGRAMS, THEORY, TRUTH, trayTags } from "./case.js";
import { BOARDS, LABELS } from "./words.js";

export const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
export const HERE = "The historic wing";
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];

export const itemNames = {
  g1: "Tag from Gallery I",
  g2: "Tag from Gallery II",
  g3: "Tag from Gallery III",
  g4: "Tag from Gallery IV",
  g5: "Tag from Gallery V",
  g6: "Tag from Gallery VI",
};

// ---- Gallery III: the treaty plates -------------------------------------------
// Each plate names the land, never the year. `after` is what the notebook
// adds once the five are in order.
export const plateText = {
  1837: {
    name: "The St. Croix pine country",
    text: "At Fort Snelling, Ojibwe leaders ceded the pine lands between the St. Croix and Mississippi rivers. The same year, in Washington, Dakota leaders ceded their land east of the Mississippi.",
    after: "The Ojibwe kept the right to hunt, fish and gather on the land they ceded. In 1999 the U.S. Supreme Court upheld that right for the Mille Lacs Band.",
  },
  1851: {
    name: "The southern half",
    text: "At Traverse des Sioux and Mendota, Dakota leaders ceded most of southern and western Minnesota, about 24 million acres. They were to keep a strip along the Minnesota River.",
    after: "The U.S. Senate changed the terms after the signing, and much of the money went to traders for debts the traders said they were owed.",
  },
  1854: {
    name: "Lake Superior’s north shore",
    text: "At La Pointe, on Lake Superior, Ojibwe leaders ceded the northeast corner of Minnesota, shaped like an arrowhead.",
    after: "Bands kept reservations, among them Grand Portage and Fond du Lac, and the right to hunt, fish and gather on the land they ceded.",
  },
  1855: {
    name: "The Mississippi headwaters",
    text: "In Washington, Mississippi and Pillager Ojibwe leaders ceded much of north-central Minnesota, the lakes and woods where the great river begins.",
    after: "They kept reservations, among them Mille Lacs and Leech Lake.",
  },
  1863: {
    name: "The Red River Valley",
    text: "At Old Crossing, on the Red Lake River, Red Lake and Pembina Ojibwe leaders ceded the flat, rich land along the Red River. Red Lake kept the land around its lakes.",
    after: "The same year Congress cancelled the Dakota treaties and forced most Dakota people out of Minnesota.",
  },
};
// The colour each plate's land is laid in, on the glass and in the notebook.
export const plateTint = { 1837: "#c8553d", 1851: "#d69a2d", 1854: "#4b7f8c", 1855: "#5f8a4c", 1863: "#8a5a94" };
export const plateTitle = (y, solved) => (solved ? (y === 1837 || y === 1851 ? "Treaties of " : "Treaty of ") + y : plateText[y].name);

// ---- Gallery IV: the eight cards ------------------------------------------------
// Each card is a line from an account on the walls of the gallery.
export const causeText = {
  treaties: { title: "The land is ceded", quote: "“sold all of their lands in Minnesota, except a strip ten miles wide on each side of the Minnesota river”", who: "Big Eagle" },
  smaller: { title: "A smaller home", quote: "“It caused us all to move to the south side of the river, where there was but very little game.”", who: "Big Eagle" },
  late: { title: "The payment is late", quote: "“week after week went by and still he did not come.”", who: "Big Eagle" },
  hunger: { title: "Hunger", quote: "“our children was dieing with hunger”", who: "Little Crow, in his letter" },
  war: { title: "War", quote: "“to see many others wounded and killed was almost too much”", who: "Guri Endreson" },
  trials: { title: "The trials", quote: "“I caused a careful examination of the records of trials to be made.”", who: "President Lincoln" },
  camp: { title: "The camp", quote: "“a fence was built on the south side of the fort”", who: "Gabriel Renville" },
  driven: { title: "Driven out", quote: "“We had no land, no homes, no means of support.”", who: "Gabriel Renville" },
};

// ---- Gallery V: six letters ----------------------------------------------------
// Reading copies written for the exhibit (and marked so on the wall) from
// published letters and town histories. None of them names its town.
export const letterText = {
  1: {
    from: "Anna Larsdotter",
    trunk: "A painted Swedish chest, A. LARSDOTTER 1869 on its front.",
    body: "Dear Mother,|The rails came here only last summer, and we came with them. There is not one tree. We cut the prairie into blocks and built our house of the grass and earth, and it is warm.|The little Chippewa River runs past our field on its way south. The wheat already stands higher than Johan’s knee. When the train leaves, it goes back to Minneapolis, a whole day to the southeast.|Your Anna",
  },
  2: {
    from: "Karl Brandt",
    trunk: "A round-topped German trunk with tin over its ribs.",
    body: "Dear Brother,|Our town sits on steps of land above the Minnesota River, just where the Cottonwood joins it. Every second shop sign is in German, and so is the newspaper. On Sundays there is singing and gymnastics at the Turner Hall.|Much of the town burned in the war of 1862. It has been built again, in brick this time. There is even a brewery.|Karl",
  },
  3: {
    from: "Matti Saari",
    trunk: "A plain plank box, nailed shut for the voyage from Finland.",
    body: "Dear Aino,|I dig iron. The ore is red and as soft as garden earth, and the steam shovel loads a car before I have filled my pipe. Everything here is red: my boots, the snow, the bread.|We are on the Mesabi Range, sixty miles north of Duluth. Our town is so new that the railroad’s map doesn’t show it. The ore trains run down to the big lake all night. We have built a sauna.|Matti",
  },
  4: {
    from: "Michael Dolan",
    trunk: "A worn leather traveling bag, the straps mended with cord.",
    body: "Dear Nora,|The railroad has stopped for the winter, and so have we. We laid track from Lake Superior right across the state till we came to a river with no bridge over it. The far bank is Dakota Territory.|You never saw such a river. It runs north, all the way to Canada, and the land beside it is as flat as a table to the edge of the sky. We sleep in tents, in December.|Michael",
  },
  5: {
    from: "Ella Freeman",
    trunk: "A black steamer trunk with brass corners and a railroad baggage check.",
    body: "Dear Sister,|James has steady work as a porter on the sleeping cars, and I sew. We have rooms near Rondo Avenue, two streets from our church, with neighbors from Kentucky and Missouri.|From the hill I can see the steamboats at the landing and the dome where the lawmakers sit. They have passed a law that every hotel here must serve us. James says the hotels haven’t all heard of it yet.|Ella",
  },
  6: {
    from: "Knut Haugen",
    trunk: "A red-painted Norwegian chest, K. O. HAUGEN 1881.",
    body: "Dear Father,|You will have read about the fire. No rain fell all summer, and the branches the loggers left lay dry as paper. On the first of September the sky went black at noon.|Our town stood in the pines halfway between St. Paul and Duluth. By evening it was gone. The train ran backward through the flames to a shallow lake, and we lay down in the water until it passed. Kari and the children are safe. We will build again.|Knut",
  },
};

// Where each set's three programs are on the dial.
export const STATIONS = { radio: [58, 83, 125], tv: [2, 5, 11] };

// ---- Gallery VI: six broadcasts --------------------------------------------------
// Scripts written for the exhibit from the public record. No year is said
// aloud, but each one can be placed from the walls and from the others.
export const programText = {
  citizens: {
    title: "The citizenship bill",
    set: "radio",
    label: "News bulletin",
    body: "Good evening from the studio in Minneapolis. President Coolidge has signed a bill making every Native person born in the United States a citizen. It comes four years after women won the vote. Many Native people here did not ask for it, and some are already asking whether their states will let them vote.",
    why: "Women won the vote in 1920, so this is 1924.",
  },
  strike: {
    title: "The truck drivers’ strike",
    set: "radio",
    label: "Special report",
    body: "The streets of the Minneapolis market are quiet tonight. No truck moves without the union’s word. It is nearly five years since the stock market crash. Governor Olson has called out the National Guard, and still the drivers say they won’t go back until the companies will talk to their union.",
    why: "The market crashed in 1929, so this is 1934.",
  },
  ration: {
    title: "Ration book four",
    set: "radio",
    label: "Home front hour",
    body: "Friends, it will soon be two years since the attack on Pearl Harbor. Have you signed for ration book four? Sugar, meat and butter all need stamps. The ordnance plant at New Brighton needs workers on every shift, and that means women too. Save your tin, save your fat, and save a letter for someone overseas.",
    why: "Pearl Harbor was attacked in December 1941, so this is the fall of 1943.",
  },
  speech: {
    title: "The mayor’s speech",
    set: "tv",
    label: "Convention film",
    body: "Our television station has been on the air less than three months, and here is history already. In Philadelphia the young mayor of Minneapolis, Hubert Humphrey, told his party it is time to get out of the shadow of states’ rights and walk forthrightly into the bright sunshine of human rights.",
    why: "The timeline puts Humphrey’s speech in 1948.",
  },
  patrol: {
    title: "The street patrol",
    set: "tv",
    label: "Ten o’clock news",
    body: "On Franklin Avenue tonight, volunteers in red jackets are watching the police. They belong to a group founded in Minneapolis this summer, the American Indian Movement. The city’s former mayor, Mr. Humphrey, is now vice president and wants the top job. These patrols say they will not wait for Washington.",
    why: "AIM was founded in 1968, the year Humphrey ran for president.",
  },
  families: {
    title: "The first families",
    set: "tv",
    label: "Evening magazine",
    body: "It is their first Minnesota winter. The war in Laos ended last year, and Hmong families who had helped the Americans had to run for their lives. A few have now reached St. Paul. A church lent coats. A neighbor explained snow. In the kitchen, a grandmother sings a song she carried across the Mekong River.",
    why: "Hmong families began to arrive late in 1975.",
  },
};

// ---- Notes and papers -----------------------------------------------------------
const script = (...lines) => '<p class="script">' + lines.join("<br>") + "</p>";
const typed = (...lines) => '<p class="type">' + lines.join("<br>") + "</p>";
const row = (...cells) => "<tr>" + cells.map((t) => "<td>" + t + "</td>").join("") + "</tr>";
export function ledgerRows(c) {
  return c.ledger.map((a) => ({ date: a.date, text: a.text, sum: a.beaver + " − (" + a.costs.join(" + ") + ") = " + a.balance }));
}
export function documents(c, s) {
  const letters = {};
  for (const [n, l] of Object.entries(letterText))
    letters["letter" + n] = [
      "Letter " + n,
      '<div class="letter-page">' + l.body.split("|").map((p) => "<p>" + esc(p) + "</p>").join("") + "</div>",
      "paper",
      "Gallery V · " + esc(l.from),
    ];
  const programs = {};
  for (const [k, p] of Object.entries(programText))
    programs["program:" + k] = ["“" + p.title + "”", '<p class="caption">' + esc(p.body) + "</p>", "paper look", "Gallery VI · " + (p.set === "tv" ? "on television" : "on the radio")];
  const skipped = trayTags(s);
  return {
    ...letters,
    ...programs,
    note: [
      "A sticky note on the glass",
      script("Rotation day!", "Republican copy back to storage.", "Democratic copy goes in for the anniversary.", "Cart 3 is by the hall doors.", "Load through the drawer at the back.", "— R.H."),
      "paper",
      "Gallery III · the constitution case",
    ],
    clipboard: [
      "The guard’s closing checklist",
      typed("1:30 &nbsp;Hall clear. Groups in galleries.", "1:52 &nbsp;Floor crew out, by Stair B.", "2:00 &nbsp;School group out. Fire doors shut.", "2:45 &nbsp;Check every case. Anything missing:", "&nbsp; &nbsp; &nbsp; &nbsp;call the director, hold the building.", "2:46 &nbsp;Lock the wing."),
      "paper",
      "The hall · beside the fire doors",
    ],
    floorSlip: [
      "The wet-floor sign",
      "<p>CAUTION: WET FLOOR. A work slip is clipped to the back.</p>" + typed("FLOOR CARE · HISTORIC HALL", "Today, 1:30", "Clear the floor before you start.", "Anything on wheels goes back to the", "home on its tag. No exceptions."),
      "paper",
      "The hall",
    ],
    tracks: [
      "Wheel tracks",
      "<p>Two thin damp lines run up the middle of the hall, about as far apart as the wheels of a cart. Whoever pushed it came straight off the wet floor.</p><p>They start beside the fire doors. They lead north, toward the rotunda, and they’re drying.</p>",
      "paper look",
      "The hall floor",
    ],
    cartBoard: [
      "Cart sign-out",
      '<table class="sheet">' + row("<b>Cart</b>", "<b>Home</b>", "<b>Out to</b>") + row("1", "Exhibits", "Gallery V") + row("2", "Education", "Classroom") + row("3", "Archives", "<i>Storage</i>") + "</table><p>The word “Storage” is in a different hand from the rest.</p>",
      "paper look",
      "The rotunda · by the storage door",
    ],
    workOrder: [
      "Exhibits work order",
      typed("EXHIBITS · WORK ORDER", "Crew off site from noon to collect", "the anniversary photographs.", "Back at 3:00 to hang this case.", "Please leave everything as it is."),
      "paper",
      "The hall · on the display case",
    ],
    card: [LABELS["case-card"].title, paragraphs(LABELS["case-card"].body), "paper look", "Gallery III · case card"],
    rotation: [
      "Rotation card",
      typed("DOCUMENT ROTATION · CONSTITUTION OF 1857", "OUT: Republican copy, to flat file drawer 3.", "IN: Democratic copy, to the Gallery III case.", "Keep both folders shut in storage. Light fades ink.", "Tell them apart by the slips on the covers.") + script("Check it twice, please! — R.H."),
      "paper",
      "Collections storage · clipped to the cart",
    ],
    reliefCard: [
      "The curator’s card",
      script("Three Waters: test before we reopen!", "Find where each river leaves the map.", "Set the dial there to the sea it reaches.", "Then one drop on the hill.", "— R.H."),
      "paper",
      "Gallery I · on the relief table",
    ],
    ledgerCard: [
      "The curator’s card",
      script("The Trader’s Ledger: test before we reopen!", "Settle each open entry at the board’s prices:", "beaver brought in, less the goods taken home.", "The balances, in order, open the box.", "— R.H."),
      "paper",
      "Gallery II · on the counter",
    ],
    ledger: [
      "The trader’s ledger",
      "<p>A big account book, in a trader’s hand. Three entries have no balance yet.</p>" +
        '<div class="ledger"><p><i>May the 1st.</i> The widow at the rice lake, my wife’s aunt, brings 9 beaver. Takes a blanket and a fathom of cloth. <b>Balance 2</b></p>' +
        c.ledger.map((a) => "<p><i>" + a.date + "</i> " + esc(a.text) + " <b>Balance ___</b></p>").join("") +
        "</div>",
      "paper",
      "Gallery II · on the counter",
    ],
    prices: [
      "Prices in beaver",
      "<p>A blackboard behind the counter, chalked up by the trader. Each price is in beaver pelts.</p>" +
        '<table class="sheet">' +
        [["Copper kettle", 6], ["Wool blanket", 4], ["Cloth, one fathom", 3], ["Steel trap", 3], ["Axe", 2], ["Knife", 1], ["Silver brooches, four", 1], ["Beads, one string", 1]].map(([t, n]) => row(t, n)).join("") +
        "</table>",
      "paper look",
      "Gallery II · the price board",
    ],
    benchNote: [
      "The last card",
      "<p>Behind the last card is one more, in the curator’s hand.</p>" + script("Same years, another war.", "The bench drawer opens to the day", "262 men of the First Minnesota", "were sent forward.", "— R.H."),
      "paper",
      "Gallery IV · the card board",
    ],
    tray: [
      "Curator’s tray",
      script("For rehang: timeline, rotunda.", ...(skipped.length ? ["These galleries are tested. The rest aren’t."] : ["Every gallery’s tag comes back here."]), "Each tag goes under its date.", "Numbers left to right = the storage door,", "as always.", "— R.H."),
      "paper",
      "The rotunda",
    ],
  };
}
// The condition slip on each closed folder (props.js sets the same words).
export const slipText = {
  blue: ["CONSTITUTION, 1857", "Original, one of two", "In the chair: H. H. Sibley", "Signatures: 51", "Condition: good"],
  white: ["CONSTITUTION, 1857", "Original, one of two", "In the chair: St. A. D. Balcombe", "Signatures: 53", "Condition: good"],
};
export const folderSide = (c, f) => (c.folders[0] === f ? "left" : "right");
export const folderName = (c, f) => "the " + folderSide(c, f) + "-hand folder";

export function tagHtml(c, id) {
  const t = TAGS[id];
  return '<p class="tag-card"><small>Gallery ' + t.gallery + " · object tag</small><b>" + esc(t.event) + "</b><span>Object No. " + c.number[id] + "</span></p>";
}

// ---- Boards, labels and things you look at: [title, html, eyebrow] ----------------
export function paragraphs(body) {
  return body
    .split("\n\n")
    .map((p) => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>")
    .join("");
}
const boardHtml = (b) => paragraphs(b.body) + (b.more ? paragraphs(b.more) : "") + (b.note ? '<p class="source">' + esc(b.note) + "</p>" : "");
const where = (b) => (b.g ? "Gallery " + ROMAN[b.g] : HERE);

// Framed pictures: the caption on the wall under each.
const PICTURES = {
  "hall-frame--1-6": ["Tallgrass prairie", "Southwest Minnesota in late summer, painted for this exhibit."],
  "hall-frame--1-17": ["White pines", "The north woods before the logging years, painted for this exhibit."],
  "hall-frame-1-6": ["The North Shore", "Lake Superior, <i>Gichigami</i> in Ojibwe, painted for this exhibit."],
  "hall-frame-1-17": ["River bluffs", "The Mississippi below the Twin Cities, painted for this exhibit."],
  "hall-photo-west": ["Minneapolis, about 1915", "The mills and the river at St. Anthony Falls, when this wing was new. Part of a panorama. Library of Congress."],
  "hall-photo-east": ["Saint Paul, about 1911", "The capital, seen across the Mississippi. Look for the Capitol’s white dome on the skyline. Part of a panorama. Library of Congress."],
  "rotunda-frame-2": ["The State Capitol, St. Paul", "Photographed about 1908, three years after it opened. Library of Congress."],
  "rotunda-frame-10": ["St. Anthony Falls, Minneapolis", "<i>Owámniyomni</i> in Dakota. Photographed about 1908. Library of Congress."],
  "frame-g1-15": ["Tallgrass prairie", "Grasses taller than a person once covered the south and west of Minnesota, on deep, rich soil. Fire and bison kept the trees back."],
  "frame-g1-38": ["Deciduous forest", "The Big Woods: maple, basswood and oak, in a band from the southeast to the northwest, between the prairie and the pines."],
  "frame-g1-60": ["Coniferous forest", "Pine, spruce and fir across the north, on thin soil over some of the oldest rock in North America."],
  "frame-g2-voyageurs": ["Voyageurs on Lake Superior", "A crew at the paddles of a big freight canoe, painted for this exhibit."],
  "frame-g2-portage": ["Grand Portage", "About 8½ miles of trail round the falls of the Pigeon River, from Lake Superior to the canoe routes west. Each summer the North West Company’s partners met their wintering traders here to swap the year’s furs for new goods."],
  "frame-g2-scott": ["Dred Scott and Harriet Scott, 1857", "Engravings from <i>Frank Leslie’s Illustrated Newspaper</i>, June 27, 1857, a few months after the Supreme Court ruled against them. Library of Congress."],
  "frame-g2-fort": ["Fort Snelling, about 1870", "The fort on its bluff, where the Minnesota River meets the Mississippi. From a stereograph card. Library of Congress."],
  "frame-g3-north": ["The first capitol, St. Paul", "Both conventions met in this building in 1857, in different rooms. Library of Congress."],
  "frame-g3-south": ["Alexander Ramsey", "The territory’s first governor. He signed for the United States at the treaties of 1851 and 1863. Library of Congress."],
  "frame-g3-saint-paul": ["Saint Paul, August 1853", "The territory’s capital, seen from Dayton’s Bluff, on land from the 1837 treaty with the Dakota. The print says that four to five thousand people lived here. Library of Congress."],
  "frame-g3-west": ["Traverse des Sioux, 1851", "Dakota leaders and United States agents at the signing. Library of Congress."],
  "frame-g4-map": ["The field at Gettysburg", "Three days of battle: July 1, 2 and 3, 1863. On the second day the First Minnesota stood on Cemetery Ridge. Map by Theodore Ditterline, 1863. Library of Congress."],
  "frame-g5-flour": ["Packing flour, 1939", "A Minneapolis mill fills and sews its sacks. Farm Security Administration. Library of Congress."],
  "frame-g5-docks": ["The ore docks at Duluth, 1905", "Trains ran out along the top and tipped their ore into the ships. Detroit Publishing Co. Library of Congress."],
  "frame-g5-mahoning": ["The Mahoning pit, Hibbing, 1941", "Steam and electric shovels dug the Mesabi from the top down. Farm Security Administration. Library of Congress."],
  "frame-g5-logs": ["A record load, Pine Island, 1909", "Sprinkled roads froze hard overnight, so one team could pull all this. Library of Congress."],
  "frame-g5-emigrants": ["On the way to America, 1902", "Emigrants crowd the deck of a steamship. Library of Congress."],
  "frame-g5-progress": ["The Progress, issue one", "The first page’s motto and opening words, reset in type. White Earth, March 25, 1886. Original: Library of Congress, Chronicling America."],
  "frame-g6-suffrage": ["“Minnesota Day,” 1917", "The Scandinavian Woman Suffrage Association at the White House gates. Records of the National Woman’s Party, Library of Congress."],
  "frame-g6-vitamins": ["War gardens for victory", "A poster from the Second World War. Library of Congress."],
  "frame-g6-capitol": ["The State Capitol, 1908", "Three years after it opened. Detroit Publishing Co. Library of Congress."],
  "frame-g6-grow": ["Grow it yourself, 1941", "A poster by the Work Projects Administration. Library of Congress."],
};
const THINGS = {
  "fort-model": ["Fort Snelling at Bdote, about 1825", "A model of the stone fort on the point of the bluff, its half-moon battery facing the meeting of the rivers. Below the bluff lies Pike Island, where the Minnesota joins the Mississippi."],
  "voyageur-canoe": ["North canoe", "A north canoe on trestles, loaded as it would leave Grand Portage: bales wrapped in canvas, a kettle, a blanket and paddles."],
  counter: ["The counter", "Rough pine planks, worn pale along the front edge where arms and goods slid across."],
  "counter-goods": ["On the counter", "Bolts of red and blue wool cloth, a stack of beaver pelts, trade silver, a copper kettle, twists of tobacco, and an inkwell and quill by the ledger."],
  "trade-shelves": ["The trader’s shelves", "Striped point blankets, bolts of wool cloth, nested copper kettles, axes, steel traps, hanks of glass beads and a bale still in its canvas."],
  snowshoes: ["Snowshoes", "Bent ash laced with rawhide: how traders and hunters crossed deep snow."],
  pelts: ["Beaver pelts", "Pelts stretched on willow hoops to dry. Hatmakers in Europe felted the fur, and a prime winter pelt was the trade’s unit of value."],
  diorama: ["The ice melts", "The last glacier’s edge, about 12,000 years ago. As the ice melted back it left lakes of meltwater, ridges of gravel, boulders from far to the north, and hollows where buried ice had been. Many of Minnesota’s lakes began this way."],
  canoe: ["Birchbark canoe", "Anishinaabe canoe makers sewed sheets of birch bark with split spruce root over a frame of white cedar, then sealed the seams with spruce gum."],
  "tools-case": ["The canoe maker’s tools", "A crooked knife for shaping cedar, an awl for piercing bark, rolls of bark ready to cut, a coil of split spruce root for sewing, spruce gum for the seams, and <i>makakoon</i>, birchbark containers for rice and maple sugar."],
  "convention-model": ["The 1857 convention", "The old capitol’s two chambers, with their roofs off. Republicans fill one and Democrats the other. Between them, a committee with members from both sides agrees on the final text."],
  "delegate-desk": ["A delegate’s desk", "An inkstand, a quill, a sander for drying the ink and a page of notes. Each side’s clerks copied out the whole constitution by hand, which is how more than 300 small differences crept in."],
  "delegate-chair": ["A delegate’s chair", "A plain bow-backed chair, the kind the delegates sat in all through that hot summer."],
  "kit-case": ["A soldier’s kit", "Drum, forage cap, canteen, haversack, tin cup, a square of hardtack, and a letter that asks for wool socks. Replicas."],
  "flag-case": ["A flag like theirs", "A replica of the flag the First Minnesota carried, in a shallow case on the wall. Thirty-four stars, one for each state in 1862."],
  "listen-bench": ["The listening bench", "Oak, with a leather seat. A shallow drawer is built into the front, with three brass wheels beside it."],
  platform: ["A depot platform", "Worn planks, a baggage wagon and six families’ belongings, set out as if the train has just pulled away."],
  "baggage-wagon": ["The baggage wagon", "An iron-wheeled station wagon. Every depot had a few, and every trunk rode on one."],
  "mill-case": ["Inside a flour mill", "A mill cut open. Water turns the turbines in the cellar, and belts carry the power up five floors."],
  "ore-case": ["Red iron", "Lumps of hematite from the Mesabi, soft enough to crumble, and a miner’s carbide lamp."],
  "mine-car": ["A mine car", "Heaped with red ore. There’s rust-colored dust on the rail, the rivets and the floor."],
  "log-pile": ["White pine", "Three short logs of white pine on a rack. Count the rings: this tree was standing before Minnesota had a name on any map."],
  "crosscut-saw": ["A crosscut saw", "Two people pulled it, one at each end. A good pair could drop a big pine in minutes."],
  "flour-barrels": ["Flour barrels", "Flour went out by rail in barrels until sacks took over. A barrel held 196 pounds."],
  "flour-sacks": ["Flour sacks", "Cotton sacks, sewn shut. Families washed them and made them into shirts and curtains."],
  "capitol-case": ["The State Capitol", "Cass Gilbert’s building in white marble, with its great dome and the golden horses over the door."],
  "suffrage-banner": ["A suffrage banner", "Purple, white and gold silk. A copy: the real ones are too fragile to hang."],
  "guest-book": ["How did you get here?", "The visitors’ book is open. Under today’s date: <i>“By canoe, a long time ago.” “On a school bus.” “Oslo, 1902, says Grandma.” “From Laredo, for the beet harvest, and we stayed.” “From St. Cloud. It took an hour.” “From a camp in Kenya, when I was four.”</i>"],
  "parlor-chair": ["A good chair", "Turned toward the radio, the way people now turn chairs toward a screen."],
  "parlor-table": ["Beside the chair", "A tea cup and a war ration book, number four."],
  "parlor-lamp": ["A floor lamp", "A pleated shade and a warm bulb. It’s the coziest corner in the museum."],
  "parlor-rug": ["A braided rug", "Made from worn-out coats and trousers. Nothing was thrown away."],
  "den-beanbag": ["A beanbag chair", "Orange, and very 1970s."],
  "den-lamp": ["A pole lamp", "Three little shades on one pole, pointing wherever you like."],
  "den-rug": ["A shag rug", "Deep enough to lose a dime in."],
  "den-clock": ["A starburst clock", "Stopped at ten to four."],
  "den-panelling": ["Walnut panelling", "A basement family room, exactly as somebody’s uncle had it."],
  "log-desk": ["The announcer’s desk", "An oak desk with a studio microphone, a tape machine and a script. There’s a drawer in the middle."],
  "log-chair": ["The announcer’s chair", "It squeaks. You can tell just by looking at it."],
  "on-air-box": ["On the air", "A studio’s warning light."],
  "hall-clock": ["The clock over the doors", "It has hung over the old front doors since 1915, and it still keeps time."],
  "wing-map": ["The historic wing", "A map of the wing. The hall runs north from these doors to the rotunda. Galleries I, II and III are on the west side, and IV, V and VI are on the east. A red dot says <b>YOU ARE HERE</b>."],
  "guide-rack": ["Gallery guides", "A folded guide for each of the six galleries, free to take. Some stacks have run low."],
  "door-bench-east": ["A hall bench", "Oak and leather, as old as the building. People used to wait here for their rides home."],
  "door-bench-west": ["A hall bench", "Oak and leather, as old as the building. People used to wait here for their rides home."],
  "door-extinguisher": ["A fire extinguisher", "Checked last month."],
  "hall-case": ["Coming soon", "Photographs for the anniversary, half installed. A slip on the empty mount says the last print arrives today at 3:00. A work order lies on top of the glass."],
  bench: ["A bench", "Polished oak and leather. Your class sat here an hour ago."],
  shelving: ["Archive shelving", "Grey boxes, rolled maps and ledgers, each with its own number."],
  "flat-file": ["Flat file", "Shallow steel drawers for maps and big documents. Drawer 3 is labelled CONSTITUTION, 1857 · REPUBLICAN COPY. It’s empty."],
  crates: ["Crates", "Packing crates stencilled COLLECTIONS and FRAGILE, waiting for the anniversary loans."],
  worktop: ["A worktop", "Gloves, a roll of acid-free tissue and a pencil cup."],
  "step-stool": ["A kick stool", "It rolls until you stand on it."],
  extinguisher: ["A fire extinguisher", "Checked last month."],
  dehumidifier: ["A dehumidifier", "It hums to itself, keeping the air just dry enough for old paper."],
  "storage-sign": ["Collections storage", "Keep at 20 °C, 45 to 55 percent humidity. No food or drink. Log every move on the rotation card."],
  clock: ["The storage clock", "It says 1:52, and the second hand isn’t moving. Somebody ought to change the battery."],
  stanchions: ["A velvet rope", "It keeps visitors a step back."],
  "timeline-title": ["Minnesota through time", "Eight dated bays round the north half of the rotunda."],
};
export function looks(id, c, s) {
  const board = /^panel-(.+)$/.exec(id);
  if (board) {
    const b = BOARDS[board[1]];
    return b && [esc(b.title), boardHtml(b), where(b)];
  }
  if (LABELS[id]) return [esc(LABELS[id].title), boardHtml(LABELS[id]), where(LABELS[id])];
  const v = PICTURES[id] || THINGS[id];
  const g = /-g([1-6])-/.exec(id);
  return v ? [v[0], "<p>" + v[1] + "</p>", g ? "Gallery " + ROMAN[g[1]] : HERE] : null;
}
export const listening = ["g4-bigeagle", "g4-littlecrow", "g4-endreson", "g4-lincoln", "g4-renville"];

// ---- The note to the curator --------------------------------------------------------
export const theoryLabel = (part, id) => THEORY[part].find(([k]) => k === id)?.[1] || "";
const NOTE_WHO = { floor: "The floor crew", exhibits: "The exhibits crew", guard: "The guard", education: "The education staff" };
const NOTE_WHY = {
  tidy: "because the hall floor had to be cleared and everything on wheels was sent home",
  hide: "because someone wanted to keep the second copy off display",
  photos: "because the copies were needed for the new photographs",
  lesson: "because a class was going to look at the copies",
};
export function noteText(note) {
  if (!note) return "";
  return "Ms. Halvorsen: " + NOTE_WHO[note.who] + " moved Cart 3 into storage, " + NOTE_WHY[note.why] + "." + (note.text ? " " + note.text : "");
}
export const noteRight = (note) => !!note && note.who === TRUTH.who && note.why === TRUTH.why;

// ---- Endings ---------------------------------------------------------------------------
// The order is part of the score code (../kit/scoreCode.js): add new ones at the end.
export const endings = [
  ["second", "The Second Copy", "Load the right copy, and tell the curator the true story."],
  ["halfstory", "Half the Story", "Load the right copy, but blame the wrong people."],
  ["mystery", "It Put Itself Away", "Load the right copy and tell no one."],
  ["escorted", "Escorted", "Ask for help."],
  ["wrong", "Wrong Copy", "Load a copy and catch the bus."],
  ["cart", "Left on the Cart", "Catch the bus with the case still empty."],
  ["alarm", "The Alarm", "Take the nearest door."],
  ["closing", "Closing Time", "Run out of time."],
];
export function endingText(kind, s) {
  const noted = s.note ? "<p>On the cart she finds your note: <i>“" + esc(noteText(s.note)) + "”</i></p>" : "";
  const filled = s.loaded === "blue";
  switch (kind) {
    case "second":
      return (
        "<p>You take Stair B two steps at a time and come out into bright winter light just as your teacher reaches your name. At 2:45 the bus pulls out, and in the wing behind you the guard shines a light into the case in Gallery III and ticks a box.</p>" +
        noted +
        "<p>She reads it twice. Nobody had taken anything. Somebody had tidied up, exactly as they’d been told to, and nearly closed the building.</p><p>By the end of the week every cart in the museum has a new tag: <i>IF LOADED, ASK FIRST.</i> Your note is pinned above her desk. The blue copy lies on the felt, square and safe, and next to it a small card: <i>Installed by a visitor.</i></p>"
      );
    case "halfstory":
      return (
        "<p>You make the bus. In Gallery III the guard shines a light on the blue copy and ticks a box.</p>" +
        noted +
        "<p>Ms. Halvorsen is grateful, and then she’s puzzled. She spends the next morning asking " +
        (s.note?.who === "floor" ? "the floor crew what on earth you meant" : (NOTE_WHO[s.note?.who] || "her staff").toLowerCase().replace(/^the /, "the ") + " about something they never did") +
        ". The copy is where it belongs. The story isn’t, yet. That’s how a wrong answer gets into a history book: somebody was nearly right, and nobody checked.</p>"
      );
    case "mystery":
      return "<p>You make the bus with your teacher’s hand still in the air, counting. At 2:45 the guard finds the blue copy in its case and ticks the box.</p><p>Ms. Halvorsen never learns who loaded it, or how her cart got into storage. She asks for weeks. In the end she tells it as a ghost story on the evening tours, and every year the ghost gets a little more helpful.</p><p>You know what happened. You’re the only one who does.</p>";
    case "escorted":
      return (
        "<p>Three minutes later a guard in a navy blazer opens the stair door, listens to the whole thing, and walks you down to the bus. Your teacher gives you a look, then a nod.</p>" +
        (filled
          ? "<p>On the way you tell the guard about the case, and the guard says, quietly, “You did that?” That evening the museum calls the school to say thank you.</p>"
          : "<p>The guard radios the curator about the cart. The case is filled by three o’clock, in the usual way, by the people whose job it is. Asking for help was the right call. It just isn’t your story any more.</p>") +
        noted
      );
    case "wrong":
      return (
        "<p>You make the bus with a minute to spare.</p><p>At 2:45 the guard sees a constitution in the case and ticks the box. Ms. Halvorsen doesn’t. White paper. She stands in front of it for a long moment: the Republican copy, back under the light it was meant to be resting from.</p>" +
        noted +
        "<p>She swaps them before the doors open. The two copies say the same thing in almost the same words. What tells them apart is who sat in the chair and who signed at the end, and that was written on the folders all along.</p>"
      );
    case "cart":
      return (
        "<p>You make the bus.</p><p>At 2:45 the guard shines a light into an empty case, and does what the checklist says: calls the director and holds the building. Three school buses wait at the curb for an hour and ten minutes. Yours is the first of them.</p>" +
        (s.note
          ? noted + "<p>It’s your note that ends it. They find the cart in storage with both folders safe on its top shelf.</p>"
          : "<p>It’s nearly four when someone thinks to look in storage. The cart is there, with both folders safe on its top shelf. Everyone is asked the same question: who was the last person in Gallery III?</p>")
      );
    case "alarm":
      return (
        "<p>The bar gives, and the whole building screams.</p><p>By the time it stops, four hundred visitors are standing in the snow, a fire truck is at the curb, and you’re on the front steps explaining yourself to your teacher, a guard and a firefighter. The sign did say.</p>" +
        (filled ? "<p>Only the next morning does anyone notice that the case in Gallery III is full. By then nobody connects it with you.</p>" : "<p>“And there’s a case empty in Gallery III,” the guard says, looking at you. It’s a very long ride home.</p>")
      );
    case "closing":
      return (
        "<p>2:45. Keys in the fire doors. The guard and your teacher come up the hall together, calling your name.</p>" +
        (filled
          ? "<p>The guard’s light finds you first, and then the case. The blue copy lies on the felt. The guard looks at it, and at you, and ticks the box. “Bus,” says your teacher. You run.</p>"
          : "<p>The guard’s light finds you first, and then the case with nothing in it. For a moment nobody says anything. It takes twenty minutes, a radio call and a walk to storage before anyone believes you, and the bus waits for all of them.</p>")
      );
  }
  return "";
}

// ---- Hints --------------------------------------------------------------------------------
// Each step: { key, at, done, tiers: [nudge, method, answer] }. `at` is the
// gallery it belongs to, so a hint can be about the room you're standing in.
export function trail(c, s) {
  const open = (g) => s.open.includes(g);
  const have = (g) => s.held.includes(g) || Object.values(s.hung).includes(g);
  const seen = (id) => s.seen.includes(id);
  const hungRight = BAYS.every((b, i) => b.fixed || s.hung[i] === b.tag);
  const steps = [
    { key: "note", at: "g3", done: seen("note"), tiers: ["Start with the empty case you’re standing beside.", "There’s a note stuck to the case’s glass.", "Examine the case in Gallery III and read the yellow note."] },
  ];
  const lock = (g, key, done, tiers) => {
    if (!open(g)) return;
    steps.push({ key, at: g, done, tiers });
    steps.push({ key: g, at: g, done: have(g), tiers: ["Something opened in Gallery " + TAGS[g].gallery + ".", "There’s an object tag inside.", "Take the buff object tag."] });
  };
  lock("g3", "plates", s.mapOpen, [
    "The five glass plates belong on the map table, and each has a row on the board beside the map.",
    "The board “Five treaties” on the east wall never gives a date. It counts from two you know: Minnesota became a territory in 1849 and a state in 1858.",
    PLATES.map((y) => y + ": " + plateText[y].name.replace(/^The /, "the ")).join(". ") + ".",
  ]);
  lock("g1", "relief", s.reliefOpen, [
    "Two boards in Gallery I help with the relief table: “Three waters” and “Words for the land”.",
    "On the relief, find the great lake and the great river. Each of them leaves by its own edge of the map.",
    "North edge: Hudson Bay. South edge: the Gulf of Mexico. East edge: the Atlantic Ocean. Then pour.",
  ]);
  lock("g2", "ledger", s.boxOpen, [
    "The strongbox needs three numbers. The trader’s ledger has three empty balances.",
    "Take the price of everything they carried home away from the beaver they brought. The price board is on the wall.",
    ledgerRows(c).map((r) => r.sum).join(". ") + ". Set the wheels to " + c.box.split("").join(" ") + ".",
  ]);
  lock("g4", "causes", s.benchOpen, [
    "Read the two long boards beside the cards, “The summer of 1862” and “After the war”. They tell it in order.",
    "Causes come first: land, then food. Effects come after the war. The curator’s note behind the last card asks for a date, and the battle map has it.",
    CAUSES.map((k) => causeText[k].title).join(", ") + ". Then 2 July 1863.",
  ]);
  lock("g5", "letters", s.mailOpen, [
    "Each letter describes its town: the river, the work, the trains. Find those on the railroad map.",
    "A lamp lights when both of its letters are pinned to the right towns. Try the letter with a river that runs north.",
    Object.entries(LETTERS).map(([n, t]) => n + ": " + TOWNS[t].name).join(". ") + ".",
  ]);
  lock("g6", "log", s.logOpen, [
    "Listen to all six broadcasts, three on each set. Each one mentions something else that has already happened.",
    "Do the sums: “four years after women won the vote”, “nearly five years since the stock market crash”. The boards and the timeline have the other dates.",
    PROGRAMS.map((k) => programText[k].title).join(", ") + ".",
  ]);
  steps.push(
    { key: "tray", done: seen("tray"), tiers: ["There’s a tray under the dome with a note about the tags.", "Look on the bench in the rotunda.", "Read the note on the curator’s tray" + (trayTags(s).length ? ", and take the tags from it." : ".")] },
    { key: "timeline", done: hungRight || s.storeOpen, tiers: ["Every tag names an event. The timeline has the dates.", "Hang each tag under the date its event happened.", "Glaciers: about 12,000 years ago. The fort: 1820. Statehood: 1858. War: 1862. Iron ore: 1890. Hmong families: 1975 and after."] },
    { key: "keypad", done: s.storeOpen, tiers: ["The tags’ numbers open the storage door.", "Read the object numbers along the timeline, left to right.", "The code is " + c.code + "."] },
    { key: "folder", done: s.loaded === "blue" || s.carrying === "blue", tiers: ["The folders on the cart look alike. The slips on their covers don’t.", "The Democratic copy goes on display. The label by the convention model says who sat in each party’s chair.", "The Democrats’ chair was H. H. Sibley: " + folderName(c, "blue") + "."] },
    { key: "case", done: s.loaded === "blue", tiers: ["The case loads from the back.", "Carry the folder to Gallery III and go round behind the case.", "Examine the back of the case while you carry the folder."] },
    { key: "story", done: noteRight(s.note), tiers: ["Ms. Halvorsen should know what happened to her cart.", "Compare the guard’s checklist, the slip on the wet-floor sign and the cart sign-out board. Who was in the hall, and what were they told to do?", "The floor crew, because everything on wheels was sent home. Leave the note on the notepad in storage."] },
    { key: "leave", done: false, tiers: ["You’re done here. Go.", "The stair door is in collections storage.", "Leave by the stair door in storage."] },
  );
  return steps;
}
