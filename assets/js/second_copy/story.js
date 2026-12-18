// The Second Copy: everything the player reads. Facts here are checked
// against art/second_copy/DESIGN.md and its sources; the treaty plates and
// hard-history panels are to be reviewed by teachers and the district's
// American Indian education staff before release.
import { BAYS, TAGS } from "./case.js";

export const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
export const HERE = "The historic wing";

export const itemNames = {
  g1: "Tag from Gallery I",
  g2: "Tag from Gallery II",
  g3: "Tag from Gallery III",
  g4: "Tag from Gallery IV",
  g5: "Tag from Gallery V",
  g6: "Tag from Gallery VI",
  blue: "The blue folder",
  white: "The white folder",
};

// What each treaty plate says when you pick it up. No quotation yet: the
// Dakota and Anishinaabe speakers' words for each plate are being chosen
// with teachers and American Indian education staff.
export const plateText = {
  1837: [
    "Treaties of 1837",
    "At Fort Snelling, Ojibwe leaders sold the pine lands between the St. Croix and Mississippi rivers. In Washington, Dakota leaders sold their land east of the Mississippi.",
    "The Ojibwe kept the right to hunt, fish and gather on the land they sold. In 1999 the U.S. Supreme Court upheld that right for the Mille Lacs Band.",
  ],
  1851: [
    "Treaties of Traverse des Sioux and Mendota, 1851",
    "Dakota leaders sold most of southern and western Minnesota, about 24 million acres, and were to keep a strip of land along the Minnesota River.",
    "The U.S. Senate changed the terms after the signing, and much of the money went to traders to pay debts the traders said they were owed.",
  ],
  1854: [
    "Treaty of La Pointe, 1854",
    "On Lake Superior, Ojibwe leaders sold the Arrowhead of northeastern Minnesota.",
    "Bands kept reservations, among them Grand Portage and Fond du Lac, and the right to hunt, fish and gather on the land they sold.",
  ],
  1855: [
    "Treaty of Washington, 1855",
    "Mississippi and Pillager Ojibwe leaders sold much of north-central Minnesota.",
    "They kept reservations, among them Mille Lacs and Leech Lake.",
  ],
  1863: [
    "Treaty of Old Crossing, 1863",
    "At Old Crossing on the Red Lake River, Red Lake and Pembina Ojibwe leaders sold the Red River Valley. Red Lake kept the land around its lakes.",
    "The same year, after the war of 1862, Congress cancelled the Dakota treaties and forced most Dakota people out of Minnesota.",
  ],
};

export function documents(c, s) {
  return {
    note: [
      "A sticky note on the glass",
      '<p class="script">Rotation day!<br>Republican copy (white) back to storage.<br>Democratic copy (blue) goes in for the anniversary.<br>Cart is by the hall doors. Load through the drawer at the back.<br>— R.H.</p>',
      "paper",
      "Gallery III · the constitution case",
    ],
    card: [
      "Minnesota has two original constitutions",
      "<p>In 1857 the Republican and Democratic delegates refused to meet in the same room, so each party wrote and signed its own copy. The Republican copy is on white paper and the Democratic copy on blue-tinted paper.</p><p>They differ in more than 300 places, but only in small details of wording and punctuation.</p><p><i>To protect them from light, the two copies take turns on display.</i></p>",
      "paper look",
      "Gallery III · case card",
    ],
    rotation: [
      "Rotation card",
      '<p class="type">DOCUMENT ROTATION — CONSTITUTION OF 1857<br>OUT: Republican copy (white). Return to flat file, drawer 3.<br>IN: Democratic copy (blue). Gallery III case, low light only.<br>Handle by the folder. Do not open the folder in storage.</p><p class="script">Do it before the anniversary opening! — R.H.</p>',
      "paper",
      "Collections storage · clipped to the cart",
    ],
    reliefCard: [
      "The curator’s card",
      '<p class="script">Three Waters — test before we reopen!<br>Send one drop to each sea, starting from the Hill of Three Waters.<br>Set each dial to the sea that river reaches.<br>— R.H.</p>',
      "paper",
      "Gallery I · on the relief table",
    ],
    ledgerCard: [
      "The curator’s card",
      '<p class="script">The Trader’s Ledger — test before we reopen!<br>Settle each open entry at the board’s prices: beaver brought in, less the goods taken home.<br>Balances, in order, open the box.<br>— R.H.</p>',
      "paper",
      "Gallery II · on the counter",
    ],
    ledger: [
      "The trader’s ledger",
      "<p>A big account book lies open on the counter, written in a trader’s hand in brown ink. Three entries have no balance yet.</p>" +
        '<div class="ledger">' +
        "<p><i>May the 1st.</i> The widow at the rice lake, my wife’s aunt, brings 9 beaver. Takes a blanket and a fathom of cloth. <b>Balance 2</b></p>" +
        "<p><i>May the 4th.</i> My wife’s father, from the Pigeon River, brings 14 beaver. Takes a kettle, a blanket and a knife. <b>Balance ___</b></p>" +
        "<p><i>May the 9th.</i> Her brother and his son, back from the winter hunt, bring 15. Take an axe, a steel trap and a fathom of cloth. <b>Balance ___</b></p>" +
        "<p><i>May the 12th.</i> Our partner, who winters with my wife’s people, brings 21. Takes two blankets, a kettle and a string of beads. <b>Balance ___</b></p>" +
        "</div>",
      "paper",
      "Gallery II · on the counter",
    ],
    prices: [
      "Prices in beaver",
      '<p>A blackboard on the wall behind the counter, chalked up by the trader. Each price is in beaver pelts.</p><p class="type">Copper kettle · 6<br>Wool blanket · 4<br>Cloth, one fathom · 3<br>Steel trap · 3<br>Axe · 2<br>Knife · 1<br>Silver brooches, four · 1<br>Beads, one string · 1</p>',
      "paper look",
      "Gallery II · the price board",
    ],
    tray: [
      "Curator’s tray",
      '<p class="script">For rehang — timeline, rotunda.<br>Tags from the closed galleries. Each one goes under its date. Numbers left to right = the storage door, as always.<br>— R.H.</p>',
      "paper",
      "The rotunda",
    ],
  };
}

export function tagHtml(c, id) {
  const t = TAGS[id];
  return '<p class="tag-card"><small>Gallery ' + t.gallery + " · object tag</small><b>" + esc(t.event) + "</b><span>Object No. " + c.number[id] + "</span></p>";
}

// Things you look at: [title, html].
export function looks(c, s) {
  const panel = (title, text) => [title, "<p>" + text + "</p>"];
  return {
    "panel-hall--1-9": panel("The historic wing", "Built of Kasota limestone and oak, this wing opened to the public with six galleries round a domed rotunda."),
    "panel-hall--1-14": panel("Collecting a state", "Letters, maps, tools and clothing given by families across Minnesota fill these rooms. Most of the collection is in storage."),
    "panel-hall-1-9": panel("Whose history?", "Dakota and Anishinaabe people, fur traders, farmers, workers and new arrivals all made Minnesota. Every gallery asks whose voices we hear."),
    "panel-hall-1-14": panel("Handle with care", "Paper, cloth and leather fade in light. Cases are kept dim, and documents are rotated between display and storage."),
    "panel-rotunda-3": panel("Minnesota through time", "This timeline runs from the first people on this land to today. Each bay marks a turning point. Objects from every gallery stand for its moment."),
    "panel-rotunda-9": panel("Reading the timeline", "Oldest on the left, newest on the right. Each object tag names an event and an object number. The dates are on the bays, not on the tags."),
    "panel-rotunda-11": panel("Today in the historic wing", "The historic wing closes at 2:00 today while staff change the displays for the museum’s anniversary. Thank you for visiting."),
    "panel-rotunda-1": [
      "Gallery guide",
      "<p>I · Land &amp; First Peoples<br>II · Fur Trade &amp; Fort Snelling<br>III · Treaties, Territory &amp; Statehood<br>IV · 1862 &amp; the Civil War<br>V · Railroads, Immigrants &amp; Industry<br>VI · 20th Century to Today</p><p>Today Galleries I, II and III are open. The others are being changed for the anniversary.</p>",
    ],
    "panel-g3-north-20": panel("Two conventions, two copies", "Republicans and Democrats would not sit together in 1857. They met in separate rooms, agreed on one text, and then each side signed its own copy."),
    "panel-g3-south-32": panel("What the treaties said", "The plates show five treaties: 1837, 1851, 1854, 1855 and 1863. There were others too, in 1847, 1858, 1864, 1866 and 1867. Promised payments often came late or not at all."),
    "panel-g3-west-17": panel("Treaty rights today", "Tribal Nations are sovereign. Treaty rights to hunt, fish and gather still hold: in 1999 the U.S. Supreme Court upheld the Mille Lacs Band’s rights under the treaty of 1837."),
    "panel-g3-west-60": panel("Eleven Tribal Nations", "Seven Anishinaabe and four Dakota nations share geography with Minnesota today, each with its own government."),
    "panel-g3-east-13": panel("Gallery III", "Treaties, Territory &amp; Statehood, 1837–1858. In twenty years, treaties opened the land to settlers, Minnesota became a territory in 1849 and a state in 1858."),
    "panel-g1-south-70": panel("Bdote", "In Dakota, <i>bdote</i> means a place where two waters come together. Where the Minnesota River meets the Mississippi is, for many Dakota people, the place of their beginning."),
    "panel-g1-south-51": panel("Mni Sóta Makoce", "The Dakota homeland: the land where the waters reflect the skies. Dakota people have lived here for thousands of years, and live here today."),
    "panel-g1-south-31": panel("The great migration", "Anishinaabe teachings tell of a journey west from the Atlantic shore, over many generations, to the place where food grows on the water: <i>manoomin</i>, wild rice."),
    "panel-g1-south-12": panel("The seasonal round", "Anishinaabe families moved with the year. Spring: the sugar bush, tapping maples. Summer: fishing, gardens and gathering birchbark. Late summer: ricing on the lakes. Winter: hunting, trapping and telling stories."),
    "panel-g1-north-6": panel("Three Waters", "Rain that falls on Minnesota leaves for three seas: Hudson Bay, the Gulf of Mexico and the Atlantic Ocean. Near Hibbing, one hill sheds water to all three."),
    "panel-g1-east-62": panel("Gallery I", "Land &amp; First Peoples: from the last ice to today. How the land was made, and the Dakota and Anishinaabe peoples who have lived on it."),
    "panel-g1-words": [
      "Words for the land",
      "<p><b>Dakota</b><br><i>Mni Sóta Makoce</i>: land where the waters reflect the skies<br><i>Bdote</i>: where two waters come together<br><i>wétu</i>, spring · <i>bdokétu</i>, summer · <i>ptaŋyétu</i>, fall · <i>waníyetu</i>, winter</p><p><b>Ojibwe</b><br><i>Gichigami</i>: Lake Superior, the great sea<br><i>Misi-ziibi</i>: the Mississippi, the great river<br><i>ziigwan</i>, spring · <i>niibin</i>, summer · <i>dagwaagin</i>, fall · <i>biboon</i>, winter</p>",
    ],
    "frame-g1-15": panel("Tallgrass prairie", "Grasses taller than a person once covered the south and west of Minnesota, on deep, rich soil. Fire and bison kept the trees back."),
    "frame-g1-38": panel("Deciduous forest", "The Big Woods: maple, basswood, elm and oak, in a band from the southeast to the northwest, between the prairie and the pines."),
    "frame-g1-60": panel("Coniferous forest", "Pine, spruce, fir and birch across the north, on thin soil over some of the oldest rock in North America."),
    "panel-g2-south-14": panel("Kinship and trade", "Trade ran on relationships. Traders married into Dakota and Ojibwe families, and goods passed between relatives and partners as gifts and as credit until the next season’s furs. A trader who broke faith soon had no one to trade with."),
    "panel-g2-west-13": panel("The voyageurs", "Paddlers from Montreal carried trade goods west and furs east, singing to keep the stroke. Where rapids or land blocked the way, they carried every load on their backs, in packs of about 90 pounds."),
    "panel-g2-east-13": panel("Gallery II", "Fur Trade &amp; Fort Snelling, from the 1700s to the 1840s: the traders, the families they traded with and married into, and the fort the United States built at Bdote."),
    "frame-g2-voyageurs": panel("Voyageurs", "A painting of voyageurs in a big freight canoe on Lake Superior."),
    "frame-g2-portage": panel("Grand Portage", "A map of the Grand Portage: nine miles of trail round the falls of the Pigeon River, from Lake Superior to the canoe routes west. Each summer the North West Company’s partners met their wintering traders here to swap the year’s furs for new goods."),
    "frame-g2-scott": panel("Dred and Harriet Scott", "In the 1830s Dred Scott and Harriet Robinson were enslaved at Fort Snelling, though federal law banned slavery there. They married at the fort. Years later they sued for their freedom. In 1857 the U.S. Supreme Court ruled against them and said Black Americans could not be citizens. The decision helped bring on the Civil War. <i>Engravings from Frank Leslie’s Illustrated Newspaper, June 27, 1857. Library of Congress.</i>"),
    "frame-g2-fort": panel("The fort at Bdote", "Soldiers began the stone fort in 1820, on the bluff above the meeting of the Minnesota and Mississippi rivers: Bdote, a sacred place for Dakota people. The fort guarded the fur trade and the United States’ claim to the land. <i>Photograph, about 1870. Library of Congress.</i>"),
    "fort-model": panel("Fort Snelling at Bdote, about 1825", "A model of the stone fort on the point of the bluff, the half-moon battery facing the meeting of the rivers. Soldiers laid its cornerstone in 1820. Below the bluff lies Pike Island, where the Minnesota River joins the Mississippi."),
    "label-fort": panel("Fort Snelling at Bdote, about 1825", "A model of the stone fort on its bluff above the meeting of the Minnesota and Mississippi rivers. Soldiers laid its cornerstone in 1820."),
    "voyageur-canoe": panel("North canoe", "A north canoe on trestles, loaded as it would leave Grand Portage: bales of goods wrapped in canvas, a kettle, a blanket and paddles. Smaller than the great Montreal canoes, north canoes worked the rivers west of Lake Superior."),
    "label-voyageur": panel("North canoe", "Smaller than the great Montreal canoes, north canoes carried trade goods and furs on the rivers west of Grand Portage."),
    "label-counter": panel("A trading post", "Cloth, blankets, kettles, tools and silver came by canoe from Montreal. Families brought furs, and the trader kept each account in his ledger."),
    counter: panel("The counter", "Rough pine planks, worn pale along the front edge where arms and goods slid across."),
    "counter-goods": panel("On the counter", "Bolts of red and blue wool cloth, a stack of dried beaver pelts, a tray of trade silver brooches and arm bands, a copper kettle, and an inkwell and quill by the ledger."),
    "trade-shelves": panel("The trader’s shelves", "Point blankets with their coloured stripes, bolts of wool cloth, nested copper kettles, axes, steel traps, hanks of glass beads and a bale still in its canvas."),
    snowshoes: panel("Snowshoes", "A pair of bent-ash snowshoes laced with rawhide, the kind traders and hunters wore to travel and run traplines in deep winter snow."),
    pelts: panel("Beaver pelts", "Pelts stretched on willow hoops to dry. Beaver fur was felted into hats in Europe, and a prime winter pelt was the trade’s unit of value."),
    diorama: panel("The ice melts", "A model of the last glacier’s edge, about 12,000 years ago. As the ice melted back it left meltwater lakes, ridges of gravel, boulders carried from far to the north, and hollows where buried ice melted out. Many of Minnesota’s lakes began this way."),
    canoe: panel("Birchbark canoe", "Anishinaabe canoe makers sewed sheets of birch bark with split spruce root over a frame of white cedar, then sealed the seams with spruce gum. Light enough for one person to carry between lakes."),
    "label-canoe": panel("Birchbark canoe", "Bark sewn with spruce root over cedar, the seams sealed with spruce gum."),
    "tools-case": panel("The canoe maker’s tools", "A crooked knife for shaping cedar, an awl for piercing bark, a coil of split spruce root for sewing, spruce gum for the seams, and birchbark makak, containers for rice and maple sugar."),
    "convention-model": panel("The 1857 convention", "A model of the old capitol’s two chambers. Republicans met in one, Democrats in the other. A committee from both sides agreed on the final text."),
    "hall-case": panel("Coming soon", "Photographs for the anniversary display, half installed. A slip on an empty mount says INSTALL MONDAY."),
    partition: panel("Gallery closed", "A temporary wall fills the doorway. The sign says the anniversary displays are being installed."),
    "fire-doors": panel("Fire doors", "Closed and locked for the change-over. A sign beside them says the wing’s staff exit is through collections storage, by Stair B."),
    frame: panel("A photograph", "An archival photograph, framed."),
    bench: panel("A bench", "Polished oak and leather. Your class sat here an hour ago."),
    shelving: panel("Archive shelving", "Grey boxes, rolled maps and ledgers, each with a catalogue number."),
    "flat-file": panel("Flat file", "Shallow steel drawers for maps and big documents. Drawer 3 is labelled CONSTITUTION, 1857 · REPUBLICAN COPY. It’s empty."),
    crates: panel("Crates", "Packing crates stencilled COLLECTIONS and FRAGILE, waiting for the anniversary loans."),
    worktop: panel("A worktop", "Gloves, a roll of acid-free tissue and a pencil cup."),
    stanchions: panel("A velvet rope", "It keeps visitors a step back from the case."),
    "map-table": panel("The map table", "An old map of Minnesota under glass, with a shallow drawer in the front."),
    "plate-rack": panel("The plate rack", "Glass plates on slatted shelves, each etched with a treaty."),
    "timeline-title": panel("Minnesota through time", "Eight dated bays round the north half of the rotunda."),
    keypad: panel("Keypad", "A steel keypad with a red light."),
  };
}

export const endings = [
  ["second", "The Second Copy"],
  ["escorted", "Escorted"],
  ["wrong", "Wrong Copy"],
  ["cart", "Left on the Cart"],
  ["closing", "Closing Time"],
];

// Each step: [key, done, hint 1, hint 2, hint 3].
export function trail(c, s) {
  const allHung = BAYS.every((b) => b.fixed || s.hung[BAYS.indexOf(b)] === b.tag);
  return [
    ["note", s.seen.includes("note"), "Halvorsen left notes all over the wing. Start with the empty case in Gallery III.", "The note is stuck to the case’s glass.", "Walk into Gallery III, the open doorway on the left of the hall, and examine the note on the empty case."],
    ["plates", s.mapOpen, "Halvorsen’s checklist: “Gallery III: put the treaty plates back on the map table.”", "The plates go on the map in the order the treaties were signed.", "Oldest first: 1837, 1851, 1854, 1855, 1863."],
    ["drawer", s.items.includes("g3") || s.held.includes("g3") || Object.values(s.hung).includes("g3"), "Something opened in Gallery III.", "The map table’s drawer is open.", "Take the tag from the map table’s drawer."],
    ["relief", s.reliefOpen, "Halvorsen’s card in Gallery I: “Three Waters — test before we reopen!”", "Set each dial on the relief table to the sea its river reaches, then pour a drop on the Hill of Three Waters.", "North edge: Hudson Bay. South edge: the Gulf of Mexico. East edge: the Atlantic Ocean. Then pour."],
    ["g1", s.items.includes("g1") || s.held.includes("g1") || Object.values(s.hung).includes("g1"), "Something opened in Gallery I.", "The relief table’s drawer is open.", "Take the tag from the drawer in the relief table’s south side."],
    ["ledger", s.boxOpen, "Halvorsen’s card on the trading post counter in Gallery II: “The Trader’s Ledger — test before we reopen!”", "Settle each open ledger entry: the beaver brought in, less the board’s prices for the goods taken home. The three balances, in order, set the strongbox’s wheels.", "14 − (6 + 4 + 1) = 3. 15 − (2 + 3 + 3) = 7. 21 − (4 + 4 + 6 + 1) = 6. Set the wheels to 3 7 6."],
    ["g2", s.items.includes("g2") || s.held.includes("g2") || Object.values(s.hung).includes("g2"), "Something opened in Gallery II.", "The strongbox at the end of the counter is open.", "Take the tag from the strongbox in Gallery II."],
    ["tray", s.seen.includes("tray"), "The other galleries’ tags were left out for rehanging.", "Look on the bench under the dome.", "Take the tags from the curator’s tray on the rotunda bench."],
    ["timeline", allHung, "Every tag names an event. The timeline has the dates.", "Hang each tag under the date its event happened.", "Glaciers: about 12,000 years ago. Fort at Bdote: 1820. Statehood: 1858. War: 1862. Iron ore: 1890. Hmong families: 1975 and after."],
    ["keypad", s.storeOpen, "The tags’ numbers, read left to right, open the storage door.", "Read the object numbers along the timeline, oldest first.", "The code is " + c.code + "."],
    ["cart", !!(s.carrying || s.loaded), "The cart is in collections storage.", "The rotation card on the cart says which copy goes on display.", "Take the blue folder: the Democratic copy goes in the case."],
    ["case", s.loaded === "blue", "The case loads from the back.", "Carry the folder to Gallery III and use the drawer at the back of the case.", "Examine the back of the case while you carry the blue folder."],
    ["leave", false, "Halvorsen should know what happened.", "Write a note on the notepad in storage, then leave by the stair door.", "Use the notepad on the storage worktop, then the stair door: the bus is waiting."],
  ];
}
