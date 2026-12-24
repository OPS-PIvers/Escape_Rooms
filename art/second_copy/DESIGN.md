# The Second Copy: design

**Status:** the whole wing is built: all six galleries, the finale, eight endings, read-aloud, completion codes, the teacher builder and the offline file. **It isn't released.** The 6th grade team and the district's American Indian education staff still have to read every label, letter, account and question before students see it (section 9), so the menu card stays marked *In progress*. Sections 1 to 11 are the design as agreed; section 14 lists what was built and where it differs.

**What it is:** a baked escape room for the end-of-year review in 6th grade Minnesota Studies. A student on a field trip is left behind in an unnamed state history museum. Six galleries cover the whole year, following the order of *Northern Lights*. Each gallery has a puzzle built from that unit's history, followed by a review question.

**Question bank:** [question_bank.csv](question_bank.csv) holds 48 questions, 8 per gallery, each tagged to a 2021 Minnesota grade 6 social studies standard. Teachers can load it as it is in `builder.html` (Import CSV), or edit it first.

---

## 1. Decisions

| Area | Decision |
|---|---|
| Premise | A field trip to an unnamed state history museum. The student falls behind their group and the gallery wing locks. |
| Coverage | The whole year, in the order of *Northern Lights*, tagged to the 2021 MN grade 6 standards |
| Players | One student or a pair on one Chromebook, single player in the browser |
| Length | One class period (45-minute clock, Gallery III and two others) or the whole wing (75-minute clock, all six) |
| Default setup | Layered mode (puzzle, then question card). Teachers can choose Quick mode, the galleries and the time. |
| Hook | One of Minnesota's two original constitutions is missing from its case. The student finds it, puts it back and makes the bus. |
| Culprit | Nobody. The curator's cart was moved during an exhibit change. |
| Building | An old stone-and-oak museum hall from the 1900s, with a rotunda |
| Layout | Six period-room galleries off a central hall, which can be played in any order |
| Puzzles | History puzzles first, then a question card |
| Finale | Each gallery gives one of the curator's object tags. Hanging them on the rotunda timeline in order gives the storage code. |
| Endings | Eight, turning on which copy goes in the case, whether the note tells the true story, asking for help, and the clock (section 14). |
| Guide | The curator's handwritten notes. No live helper. |
| Questions | A built-in bank of 48. Teachers can replace it or add their own in `builder.html`. |
| Hard history | Told plainly, with Dakota and Anishinaabe sources in their own words and no sacred objects or violence as puzzle toys. Reviewed by the team and the American Indian education staff. |
| Images | Public-domain archival images. Prompts for Paul where nothing archival fits. Nothing drawn with code. |
| Read-aloud | On every label, document and card. It goes in the shared kit so every room can use it. |
| Results | The end-screen report plus a completion code that teachers check in `builder.html`. Nothing is sent anywhere. |
| Look | Built from scratch at true scale, with Night Shift as the minimum bar |
| Phasing | This design doc first. Then a vertical slice: rotunda, Gallery 3 and storage. Then the other galleries. Then endings, read-aloud and codes. |

## 2. Classroom use

- **When:** the last week or two of the year, as a final review. Statehood Day (May 11) usually falls a few weeks before that, so the museum's anniversary display fits the season.
- **How:** each student or pair plays on one Chromebook, using an assignment link or the offline file. Teachers who change nothing get the built-in bank, in Layered mode, on a 45-minute clock.
- **Afterwards:** the end screen shows the lesson report (questions right first time, missed questions with their answers, and hints used) and a completion code. Teachers collect the codes however they like, for example in a Google Form, then paste them into **Check codes** in the builder to see each result.
- **Saving:** progress saves on the device, so a student who runs out of period can continue the next day.

## 3. Story

### The day

Your class is on a field trip to the state history museum. At 2:00 the historic wing closes early: staff are changing the statehood display for the anniversary. The bus leaves from the front steps at 2:45.

You fall behind your group to look at something. When you turn around, the wing's fire doors have closed and the gallery lights have dropped to their after-hours level. Your phone is in your backpack on the bus, because of the class's field-trip rule. The guard's desk is at the far end of the main building, through doors that open only with a staff badge.

### The missing copy

The constitution case in Gallery 3 is empty. Its card reads:

> **Minnesota has two original constitutions.** In 1857 the Republican and Democratic delegates refused to meet in the same room, so each party wrote and signed its own copy. The Republican copy is on white paper and the Democratic copy on blue-tinted paper. They differ in more than 300 places, but only in small details of wording and punctuation. *To protect them from light, the two copies take turns on display.*

A yellow sticky note on the glass, in the curator's hand, says: *Rotation day. Republican copy back to storage. Democratic (blue) copy goes in for the anniversary. Cart is by the hall doors.* But the cart isn't there. When the wing closed, a maintenance worker moved it into collections storage, behind a keypad door in the rotunda.

The curator, **R. Halvorsen** (a fictional character), left her exhibit-change checklist and handwritten notes around the galleries. These notes guide the player and carry the hints.

### Why there's no villain

The story has to be plausible for a real school day, and a mix-up keeps everyone in it decent. The tension comes from the clock and from doing right by a real treasure.

### What the player does

1. **Explore the galleries.** Each gallery has a puzzle and a question card. Solving them opens a display drawer that holds one of the curator's object tags.
2. **Order the tags.** In the rotunda, the player hangs the six tags on the big timeline in the right order. The order spells out the storage keypad code.
3. **Answer missed questions.** At the storage door, the player must answer any questions they missed earlier (the existing final-gate mechanic).
4. **Find the cart.** It holds both copies in sealed archival folders: the Republican copy (white) waiting to be filed, and the Democratic copy (blue) waiting to go on display.
5. **Choose.** The player decides which copy to put in the case, and whether to leave the curator a note or call the guard on the gallery's staff phone.
6. **Leave.** The staff stair door next to storage opens from the inside, and the player heads for the bus.

### Endings

| Ending | When it happens | Tone |
|---|---|---|
| **The Second Copy** | The blue copy goes in the case, the player leaves a note and makes the bus | Best ending. The next morning the curator finds the case ready and the note. |
| **Escorted** | The blue copy goes in the case and the player calls the guard | Good ending. The guard walks you to the bus and the curator thanks you. |
| **Wrong Copy** | The white copy goes in the case | Gentle. The curator spots the white paper the next day and switches them, and the ending shows how the two copies differ. |
| **Left on the Cart** | The player finds the cart but doesn't use the case, and leaves a note | Fine. The cart is found, but the case stays empty for the anniversary. |
| **Closing Time** | The clock runs out | Gentle. Your teacher and the guard come looking, and the bus waits. No penalty in the report. |

An ending is unlocked only by what the player did. Every ending is recorded in the album, as in the other rooms.

## 4. The building

The whole building is made at true scale and must pass `layout_check.py` (walkways about 1 m, door swings and so on). The sizes below are a starting point, to be fixed in `stage.py`.

```
                 [ Collections storage ]──[ Staff stair / exit ]
                           │ keypad
   ┌───────────────── ROTUNDA (timeline wall) ─────────────────┐
   │                                                            │
 [G1 Land & First Peoples]   CENTRAL HALL   [G4 1862 & Civil War]
 [G2 Fur Trade & Snelling]  (benches, case) [G5 Immigrants & Industry]
 [G3 Treaties & Statehood]                  [G6 20th Century to Today]
   │                                                            │
   └──────────────── Fire doors (locked) → main building ───────┘
```

- **Central hall:** about 8 m × 24 m with a 6 m ceiling. It has a stone floor, oak wainscot, tall windows (dim afternoon light through blinds), benches and a donor plaque wall. Three gallery doorways open on each side. The locked fire doors are at the south end.
- **Rotunda:** about 12 m across, with a domed skylight lantern, the Minnesota timeline wall (eight bays from "Before" to "Today", with six empty tag hooks) and the keypad door to storage.
- **Galleries:** each about 8 m × 9 m with a 4.5 m ceiling, built as walk-in period rooms with vitrines, labels and one hero puzzle object each.
- **Collections storage:** about 6 m × 8 m. It has archive shelving, flat files, crates, the curator's cart and a staff phone.
- **Exit:** a staff stair with a push bar that is closed until the end.
- **Light:** low-angle sun through the hall windows, cool after-hours light in the galleries, warm picture lights on the hero objects and a skylight glow in the rotunda. Baked as in Night Shift, with the room's own reflection probe.

## 5. The galleries

All six galleries follow the same pattern. The puzzle opens a lock, a question card follows (in Layered mode), and the reward is an object tag. Each tag shows an event and an object number but **no date**. The rotunda timeline has dated bays, so putting the tags in order is itself a review.

### Gallery 1: Land & First Peoples (*Northern Lights* ch. 1–2)

- **Exhibits:**
  - A glacier and lake diorama.
  - Biome panels: prairie, deciduous forest and coniferous forest.
  - A Dakota section on Bdote and Mni Sóta Makoce, and an Anishinaabe section on the migration story and the seasonal round, each in its own words from published tribal and community sources.
  - Birchbark and canoe-making tools.
  - Language panels with Dakota and Ojibwe words for places and seasons.
- **Puzzle: Three Waters.** A large relief map table of Minnesota with three marked spring points.
  - The player picks up a glass water vial and pours it at a point. A light-trace runs down the rivers to Hudson Bay, the Gulf of Mexico or Lake Superior and the Atlantic.
  - The curator's card says: *"Send one drop to each sea, starting from the Hill of Three Waters."*
  - The player must route a drop to each sea by turning three small river-gate markers (a three-state choice at each fork).
  - When all three reach the right seas, the table's drawer opens.
- **Tag:** *"Glaciers melt and leave thousands of lakes."* Timeline bay: *About 12,000 years ago.*
- **Standards:** 6.3.13.1, 6.3.14.1, 6.3.15.1, 6.4.18.1, 6.4.19.1
- **Care:** no sacred objects appear in the puzzle. Dakota and Anishinaabe cultural material stays in its own exhibit, in its own words, and is never handled as a puzzle piece.

### Gallery 2: Fur Trade & Fort Snelling (ch. 3–4)

- **Exhibits:**
  - A trading-post counter with a cloth bolt, copper kettle, trade silver and a beaver pelt.
  - A voyageur canoe on trestles.
  - A Grand Portage trail map.
  - A model of Fort Snelling at Bdote.
  - A panel on kinship and trade.
  - A panel on Dred and Harriet Scott.
- **Puzzle: The Trader's Ledger.**
  - A post's price list is chalked on a board, priced in **beaver pelts** (for example, a kettle for 6 pelts or a blanket for 4).
  - An open ledger records four trades, each written as a short entry from a trader's day: who brought what, and what they took home. The first is settled, as a worked example; three have no balance yet.
  - The player settles each entry: the furs brought in minus the goods taken home. The three balances are the three digits on the strongbox under the counter.
  - Reading the entries also teaches that trade happened between relatives and partners, not as one-sided buying.
- **Tag:** *"Soldiers lay the cornerstone of a fort at Bdote."* Timeline bay: *1820.*
- **Standards:** 6.2.11.1, 6.4.18.2, 6.4.18.3
- **Teachers to check:** the unit of value. "Made beaver" was a Hudson's Bay Company unit, while Grand Portage belonged to the North West Company, so the price list counts plain beaver pelts. If *Northern Lights* uses a different term, the ledger will match it.

### Gallery 3: Treaties, Territory & Statehood (ch. 5–6), part of the vertical slice

- **Exhibits:**
  - The **empty constitution case** (story hero), with its card and the curator's note.
  - A map table.
  - Treaty documents and the signers' marks.
  - The territorial seal.
  - A model of the 1857 convention showing the two parties in separate rooms.
  - A panel on treaty rights today, covering sovereignty, the eleven Tribal Nations and the 1999 Supreme Court case on Mille Lacs.
- **Puzzle: Treaty Overlays.**
  - Five glass plates in a rack, each etched with one cession: 1837, 1851 (Traverse des Sioux and Mendota), 1854 (La Pointe), 1855 (Washington) and 1863.
  - The player lays them on the map table in date order. Each plate shades its land, and the land shown as Dakota or Anishinaabe shrinks.
  - Beside each plate is a short quotation from a Dakota or Anishinaabe speaker about that treaty, from the historical record, and a plain sentence on what was promised and what happened.
  - The order is checked as the plates go down. A wrong plate slides back out with a hint about its date.
  - When the order is right, the map table's drawer opens.
- **Tag:** *"Minnesota becomes the 32nd state."* Timeline bay: *1858.*
- **Standards:** 6.1.2.1, 6.1.4.1, 6.1.6.1, 6.4.19.2, 6.4.20.1
- **Care:** the overlay shows loss without turning it into a reward. The drawer opens because of the order, not because of the land taken. The closing panel is about treaty rights and sovereignty **today**.
- **Teachers to check:** the treaty set. MNHS lists more Ojibwe treaties (1847, 1863, 1864, 1866, 1867) and the 1858 Dakota treaty. Five plates keep the puzzle short. The panel names the rest.

### Gallery 4: 1862 & the Civil War (ch. 7)

- **The clock pauses inside this gallery.** A small sign says so, and so does the HUD.
- **Exhibits:**
  - Two halves facing each other.
  - **1862:** a quiet room with a listening bench. Five framed accounts are each read aloud on request: a Dakota leader's account, a settler's account, a trader's, a soldier's, and Lincoln's message to the Senate on reviewing the trials. A short panel covers the Fort Snelling camp and the 1863 expulsion.
  - **The Civil War:** the First Minnesota's flag case (replica), a Gettysburg map and a muster roll.
- **Puzzle: Causes and Effects.**
  - A wall board shows a chain of empty frames from cause to effect. Cards, each quoting one of the accounts, go into the frames: loss of land in the treaties → a small reservation → late annuity payments and traders refusing credit → hunger → war in August 1862 → trials and the executions at Mankato → the Fort Snelling camp → expulsion in 1863.
  - The player places each card by reading the accounts.
  - When the chain is right, a drawer in the bench opens.
  - **No combat, no weapons and no images of violence or executions anywhere in the room.**
- **Civil War side:** reading the muster roll and the battle map gives the date (2 July 1863) needed for the tag's cabinet. This is the second half of the lock and takes about a minute.
- **Tag:** *"War comes to Minnesota, in the state and in the South."* Timeline bay: *1862.*
- **Standards:** 6.4.18.3, 6.4.19.3, 6.4.22.1
- **Care:** the gallery takes the most review. Each account is quoted from a published primary source and named. The Myrick quotation is left out because its wording is disputed. The panels say plainly whose voices were missing from early histories.

### Gallery 5: Railroads, Immigrants & Industry (ch. 8–9)

- **Exhibits:**
  - Immigrant trunks.
  - A railroad map with pins.
  - A logging corner (crosscut saw, log brands and a Hinckley Fire panel).
  - An iron range corner (ore sample and miner's lamp).
  - A flour mill model at St. Anthony Falls.
  - A Homestead Act claim.
- **Puzzle: Letters Home.**
  - Six trunks hold letters, each adapted from real published immigrant and migrant letters:
    - a Swedish farm family
    - a German brewer's family
    - a Finnish miner on the Mesabi
    - an Irish rail worker
    - a Black family moving north
    - a Norwegian logger's wife
  - Each letter describes work and place but never names the town.
  - The player pins each letter on the railroad map where it belongs (prairie wheat town, Iron Range, river mill city, pinery and so on). The pins' colors give the lock code.
  - A seventh letter, from an Anishinaabe writer on how settlement changed their lands, is an exhibit, not a puzzle piece.
- **Tag:** *"Iron ore is found on the Mesabi Range."* Timeline bay: *1890.*
- **Standards:** 6.2.11.1, 6.3.15.1, 6.4.21.1, 6.4.22.2
- **Care:** the letters are adapted from real ones, not invented from stereotypes. The sources are listed in the room's credits.

### Gallery 6: 20th Century to Today (ch. 10–11)

- **Exhibits:**
  - A 1930s living-room corner with a cabinet radio.
  - A 1970s TV set.
  - A suffrage banner (replica).
  - A WWII home-front poster wall.
  - A civil rights panel covering Humphrey in 1948 and AIM in 1968.
  - New Minnesotans: Hmong, Somali and Latino communities in their own words.
  - A model of the State Capitol with the three branches.
- **Puzzle: Tune the Decades.**
  - The radio dial and TV channel knob reach six short broadcasts, each about 20 seconds of scripted text read aloud and shown as a caption card:
    - women vote (1920)
    - the Depression (1930s)
    - the home front (1940s)
    - Humphrey's speech (1948)
    - the founding of AIM (1968)
    - Hmong families arriving (late 1970s)
  - A seventh, from today, is the Legislature opening a session.
  - The player enters the broadcasts in decade order on a broadcaster's log sheet, and the log's stamp opens the drawer.
- **Tag:** *"Hmong families begin arriving as refugees."* Timeline bay: *1975 and after.*
- **Standards:** 6.1.3.1, 6.1.4.1, 6.4.18.4, 6.4.18.5, 6.4.21.2, 6.4.22.3
- **Sound:** broadcasts are scripted and read by the read-aloud voice, with a caption card every time. Archival audio is used only if its rights are clear.

### Rotunda finale: the timeline

- The timeline has eight dated bays: *About 12,000 years ago · 1820 · 1849 · 1858 · 1862 · 1890 · 1948 · 1975 and after*. Two bays (1849 and 1948) hold fixed museum objects, so the six tags must go in the other six.
- Each tag carries a one-digit object number (1–9) that changes every game. Read in timeline order, they give the six-digit keypad code.
- A wrong order shows how many tags are in the right bay, with no other hint (hints come from the hint budget).

### Collections storage

- The curator's cart holds both sealed folders: white (Republican, to be filed) and blue (Democratic, for display). The rotation card is clipped to the cart.
- The staff phone (*Guard desk: dial 0*) leads to the Escorted ending. A note written on the worktop notepad changes the ending text.
- Carrying the chosen folder back to Gallery 3 and loading it into the case's drawer completes the return. The stair door (Stair B) is the way out at any time, but not while holding a folder; which folder is in the case decides the ending.

## 6. Question cards

- **Six locks:** one per gallery puzzle (relief table, strongbox, map table, bench drawer, map pins and log sheet), as in the other rooms. The storage keypad is the final gate, where missed questions come back.
- **Decoys:** about half of the ordinary exhibit labels also show a card, as in the other rooms.
- **Built-in bank:** 48 questions, about 8 per gallery. With no teacher payload, the room uses this bank in Layered mode on a 45-minute clock. This is the first room with a default bank. It is loaded from `assets/js/second_copy/bank.js`, generated from `question_bank.csv`, so the CSV stays the source.
- **Teacher questions:** a teacher's own questions in `builder.html?room=second_copy.html` replace the bank. Teachers can also add their questions to it.
- **Hints:** three per game, as in the other rooms. Each is phrased as a line in the curator's notes, getting more specific for each step.

## 7. Read-aloud (shared kit)

- **Where:** `assets/js/kit/readAloud.js`, built on the browser's speech synthesis, so it works offline in the packed file on Chromebooks.
- **What gets a speaker button:** every label, document, letter, card question and answer. Broadcasts and the Gallery 4 accounts are read automatically on request.
- **Controls:** voice speed and an on/off setting in the pause menu, saved on the device for every room like the look setting.
- **Captions:** speech is never the only channel. Text stays on screen.
- **Pronunciation:** Dakota and Ojibwe words get a pronunciation guide in the label and a respelling for the speech voice, written with community sources and checked by the American Indian education staff.

## 8. Completion code

- **Format:** six characters in Crockford base-32, shown as `7KQ-4M2`. That is 30 bits:

  | Field | Bits | Range |
  |---|---|---|
  | Right first time | 6 | 0–63 |
  | Questions asked | 6 | 0–63 |
  | Ending | 3 | 0–7 |
  | Hints used | 2 | 0–3 |
  | Question-set hash | 5 | ties the code to the assignment |
  | Check | 8 | so a code typed at random is caught 255 times in 256 |

- **Check codes** in `builder.html`: teachers paste one code per line, choose (or have just built) the assignment, and see each score, ending and hint count. A code from a different question set is flagged.
- **Scope:** the codes are meant to be hard to guess, not secure. Nothing is sent anywhere. The code shows no name, so teachers match codes to students however they collect them.

## 9. Hard history: rules for this room

1. State what happened plainly, as a good museum does. Use no euphemisms and no graphic detail.
2. Dakota and Anishinaabe history is told in Dakota and Anishinaabe words wherever there is a published source. Quotations are named and cited.
3. No sacred objects, regalia or ceremonies appear as props or puzzle pieces.
4. No puzzle rewards land loss, violence or removal. Puzzles reward reading and putting things in order.
5. Native nations appear in the present, not only the past: sovereignty, treaty rights today and the eleven Tribal Nations.
6. Words: *Dakota*; *Anishinaabe (Ojibwe)*, as in the standards; *U.S.-Dakota War of 1862*. Place names are *Bdote* and *Mni Sóta Makoce*. Spellings are checked by the American Indian education staff.
7. **Sign-off:** the 6th grade team and the district's American Indian education staff approve all gallery text, letters, accounts and the question bank before the room is released.

## 10. Images

Nothing is drawn with code (CLAUDE.md). There are two sources:

- **Archival, public domain**, from the Library of Congress, the National Archives and other public-domain collections. Each source is recorded in `art/second_copy/IMAGES.md` at build time:
  - treaty maps and documents
  - the 1857 constitution signature pages, if public-domain scans exist; otherwise blank paper in white and blue tints, with only the headings set in type
  - the Gettysburg map
  - Hinckley Fire and logging photographs
  - Iron Range and mill photographs
  - suffrage and WWII posters
  - railroad and immigration maps
  - the State Capitol
- **Prompts for Paul.** These are written in the slice PR for the images it needs, with the exact paths:
  - the glacier diorama backdrop
  - prairie, hardwood and pine forest views for the biome panels
  - the sky and street through the hall windows
  - stone and plaster wall textures, if the kit has none suitable
  - canvas backdrops for the period rooms

Photographs of Dakota and Anishinaabe people are used only where the American Indian education staff approve them. No image from the Fort Snelling camp or the executions is used.

## 11. Props

**Reused** (art/CATALOG.md and art/kit/props/):

| Source | Props |
|---|---|
| Night Shift | Partner's desk, banker's lamp, sconces, curtained window, tall bookcase, panelled door, sideboard, card cabinet, archive shelving, safe, telephone, crate, rolled chart, longcase clock, painting with picture light |
| The Last Lesson | Globe, pull-down map, trunk, records shelving, gramophone (as an inspiration for the cabinet radio) |
| Kit | Bookcases, flag, doors, frames |

**New, built for the shared kit:**
- museum vitrine (wall and island)
- document case with a loading drawer
- stanchions and rope
- exhibit label stand
- relief map table
- map table with plate rack
- museum bench
- curator's archive cart
- timeline wall bays
- keypad door
- flat-file cabinet
- cabinet radio
- 1970s TV
- canoe on trestles
- trade counter
- immigrant trunks (variants of the Last Lesson trunk)
- staff push-bar door

Each new prop is modelled at the origin, added to the catalog and contact sheet, and checked by `overlaps.py`.

## 12. Code layout (as planned; section 14 has what was built)

| Path | What |
|---|---|
| `second_copy.html` | The room page |
| `assets/js/second_copy/` | main, story, galleries (one module each), bank.js, code.js |
| `art/second_copy/` | stage.py, catalog.py, env.py (probe), README.md, this design, question_bank.csv, IMAGES.md |
| `assets/second_copy/` | Exported set, probe faces, media |
| `assets/js/kit/readAloud.js` | Shared read-aloud |
| `builder.html` | Room entry, **Check codes** box |
| `archivePack.js::packSecondCopy` | Offline single file |
| `verify_second_copy_logic.mjs` · `verify_second_copy.cjs` · `verify_second_copy_builder.cjs` | Checks |

## 13. Build phases and gates

Every phase goes through `.claude/skills/verify-room/SKILL.md` until all gates pass:
- `layout OK`
- the room's functional checks
- renders from fixed poses, looked at
- an independent review against Night Shift

1. **This PR.** The design doc and the question bank, for teacher review.
2. **Vertical slice.** Hall, rotunda, Gallery 3 and storage, finished and verified, with the timeline, the constitution case and the cart working end to end on stand-in tags.
3. **Galleries 1, 2, 4, 5 and 6.** Each with its puzzle, card lock and tag.
4. **Systems.** Endings, album, read-aloud in the kit, completion codes, builder entry and **Check codes**, offline pack.
5. **Release review.** Sign-off from the teachers and the American Indian education staff, then a classroom pilot with one section.

## 14. What is built

### The set (`art/second_copy/`)

| File | What it makes |
|---|---|
| `shell.py` | Hall, rotunda drum and dome, the six galleries' walls and doorways, storage, doors. Each wall's room face is one watertight skin; the masonry behind it (`Masonry core`) is used only by the layout check and the walk map and is left out of the export. |
| `furnish.py` | Everything in the hall, the rotunda, Galleries I to III and storage |
| `relief.py`, `diorama.py`, `fort.py` | Gallery I's relief model (and `assets/second_copy/relief.json`, the river routes the game traces), the glacier scene, the Fort Snelling model |
| `gallery4.py`, `gallery5.py`, `gallery6.py` | Galleries IV, V and VI |
| `local.py`, `shared.py`, `words.py` | Lettering, finishes and helpers; values the set and the game share; every wall text (written out for the game as `assets/js/second_copy/words.js`) |
| `stage.py` | Rules, light, texel density and the layout check |
| `atlas.py` | Packs `pictures/` onto the sheets the game loads |
| `walkmap.py`, `env.py` | The walkable grid and where furniture feet stand, for their contact shadows (`assets/second_copy/walk.json`), and the reflection probe |
| `catalog.py` | The museum contact sheet |

New props are in the shared kit, `art/kit/props/museum.py` and `art/kit/props/exhibits.py`, and listed in `art/CATALOG.md`. `SECOND_COPY_ONLY=g4,hall` builds only those parts for a quick look.

### The game (`second_copy.html`, `assets/js/second_copy/`)

| File | What it does |
|---|---|
| `main.js` | Page, dialogs, clock, hints, question cards, menu, endings, album |
| `puzzles.js` | Each gallery's puzzle, the timeline, storage and the cart |
| `story.js`, `words.js` | Every document, note, letter, broadcast and ending; the wall texts |
| `case.js` | What changes from game to game, visits, and the save |
| `props.js`, `exhibits.js`, `rig.js` | Props the game moves and draws live |
| `view.js`, `sight.js`, `walk.js`, `sound.js` | Renderer, which rooms are drawn from where, walking, sound |
| `code.js`, `builder.js` | Completion codes; the museum's part of `builder.html` |
| `../kit/readAloud.js`, `../kit/slim.js` | Shared: the read-aloud voice, and a loader step that trims live geometry |

### Where the build differs from the plan above

- **The mystery is a real deduction.** The cart's trail is in five places (the exhibit-change clipboard, the floor crew's slip, wheel tracks on the wet floor, the cart sign-out board and a work order). Before the student leaves, the note to the curator asks who moved Cart 3 and why. The answer decides the ending.
- **Visits.** *One class period* opens Gallery III and two others picked by the game's seed, with the other tags already on the rotunda tray. *The whole wing* opens all six. A teacher picks the exact galleries in the builder.
- **The clock runs while a student reads.** It stops in Gallery IV, in the pause menu and while the notebook is open.
- **Gallery I:** the player turns a dial for each of the three channels and pours. A failed pour costs one minute of game time.
- **Gallery II:** the ledger's accounts, and so the strongbox code, change every game.
- **Gallery III:** the plates are placed by reading which land each treaty names, and the plates carry no dates. The dates appear once the plate is down.
- **Gallery IV:** eight cards, each a quotation from an account on the walls, go on the causes and effects board. The date of the First Minnesota's charge, 2 July 1863, then opens the bench drawer. No weapons, battle scenes or images of the executions or the camp are shown. The tone is quiet: no chime, no praise.
- **Gallery V:** six trunks, six letters. The player pins each on an 1891 railroad map; the mail drawer opens when all six are right. The letters are written for the game from the period's published letters and histories, not quoted, and the gallery says so. The Anishinaabe voice is the first issue of *The Progress* (White Earth, 25 March 1886).
- **Gallery VI:** three broadcasts on the cabinet radio and three on the television, each on its own station. None gives its year, but each names an event that can be dated. The player writes them on the program log, oldest first.
- **Hints:** three in a class period, five in the whole wing.

### Endings

| Ending | When |
|---|---|
| **The Second Copy** | Blue copy in the case, and the note tells what really happened |
| **Half the Story** | Blue copy in the case, but the note blames the wrong people |
| **It Put Itself Away** | Blue copy in the case and no note |
| **Escorted** | The student calls the guard desk |
| **Wrong Copy** | The white copy goes in the case |
| **Left on the Cart** | The student leaves by the stairs with the case still empty |
| **The Alarm** | The student pushes through the alarmed fire doors |
| **Closing Time** | The clock runs out |

Their order in `story.js` is part of the completion code, so new endings go at the end of the list.

### Checks

`node server.js` has to be running for the browser checks.

```
/opt/escape-tools/bin/python art/kit/layout_check.py --room art/second_copy
node verify_second_copy_logic.mjs
node verify_second_copy.cjs            # or one part: play endings visits reads sight
node verify_second_copy_builder.cjs    # builder, codes and the offline file
node tools/room_shots.cjs second_copy
```

### Still open

- **Staff review** of all text (section 9). Nobody outside this project has read Galleries IV to VI.
- **A classroom pilot.** The 45- and 75-minute clocks are estimates.
- **Optional pictures:** prompts 15 and 16 in [IMAGES.md](IMAGES.md).

## Sources

- Gallery IV: *Chief Big Eagle's Story* (1894), Minnesota Historical Society Collections vol. 6; Little Crow's letter to Henry Sibley, 7 September 1862; Guri Endreson's letter of 2 December 1866, translated by Theodore Blegen, *Minnesota History*, December 1929; Gabriel Renville's narrative, MHS Collections vol. 10 (1905); Lincoln's message to the Senate, 11 December 1862; William Lochren on the First Minnesota, *Minnesota in the Civil and Indian Wars*, vol. 1 (1890), p. 35.
- Gallery V: *The Progress*, White Earth, 25 March 1886 (Library of Congress, Chronicling America); the first Mesabi ore, 16 November 1890, and the Hinckley fire, 1 September 1894 (MNopedia).
- Gallery VI: AIM's founding, 28 July 1968, and its patrol (MNopedia); the Capitol's opening, 2 January 1905 (Minnesota Historical Society).
- Native nations today: the return of about 114 acres to the Lower Sioux Indian Community, 12 February 2021, and of Upper Sioux Agency State Park to the Upper Sioux Community, 15 March 2024.
- Minnesota Historical Society, *Minnesota's Constitutions* and *Spotlight on Minnesota Constitutions*: the two copies, the white and blue paper, the 300+ differences. <https://www3.mnhs.org/minnesota-constitutions>
- Minnesota Secretary of State, *Minnesota Constitution 1858*. <https://www.sos.mn.gov/about-minnesota/minnesota-government/minnesota-constitution-1858/>
- MNHS, *Minnesota Treaties*: treaty dates. <https://mnhs.org/usdakotawar/stories/history/treaties/minnesota-treaties>
- Hill of Three Waters: the triple divide near Hibbing. <https://clui.org/ludb/site/hill-three-waters>
- The Canadian Encyclopedia, *Made Beaver*: an HBC unit of account. <https://www.thecanadianencyclopedia.ca/en/article/made-beaver>
- 2021 Minnesota K-12 Academic Standards in Social Studies, grade 6 benchmarks (via the SpartBoard standards list).
