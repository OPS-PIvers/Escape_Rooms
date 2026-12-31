# The Ghost Print Job art sources

A high school media center, from a teacher's photos: drop ceiling with LED panels, dark faceted carpet tiles, white tile walls, a column of five glass-fronted study rooms and offices down the west side with book posters over them, grey compact shelving on rails with three-spoke wheels against the north wall, the circulation desk with its photo wall just south of it, a half wall running from the north wall to the desk's east end (the clock and the Chromebook cart on it), the classroom beyond (sixteen training tables facing a big display and the winter windows on the north wall), the pillar and the copier south of the desk, three red high-top tables and cafe tables on the open floor. No real school, staff or students are shown or named. The game reads the checked-in files under `assets/media/`. You only need these tools to change the set. Setup and the shared tools are in [../kit/README.md](../kit/README.md).

| File | What it holds |
|---|---|
| `shared.py` | Room size and the places everything is measured from (study rooms, doors, the circulation desk, the shelving's rails and aisle), materials and timbers, and the tile and wall helpers |
| `shell.py` | Floors, the ceiling tiles and their LED panels (the metal grid between the tiles is drawn by `daylight.js`, being narrower than a light sample; each panel is a light for the baker, in every third tile both ways; `view.js`, `props.js` and `daylight.js` mirror them on the same 1.83 m grid), walls with their windows and doors, the study room storefronts, the main doors and corridor, exit signs, the column |
| `furniture.py` | Training tables and chairs, the display and lectern, flag, fiction bookcase, low shelving, café tables, puzzle table and stools, game shelf, clock, posters, and both study rooms (Theo's backpack and Chromebook in A) |
| `office.py` | The staff office you can walk into, from the teacher's photos of his own: U-shaped desk and hutch, monitors, chairs, the Don Quixote boards, the signed banner, roller shades and the jacket on the door |
| `circulation.py` | The circulation desk and staff side (computer, phone, drawer), the copier, the Chromebook cart, the returns cart, the book bin, the compact shelving and the old print server |
| `storm.py` | The power cut: emergency lights, green exit light, red generator outlets and the glow of the screens that stay on |
| `lived_in.py` | What people left behind: the classroom's bags, Chromebooks and papers, the lounge's bottles and books, the study rooms' boards and tables, and the Half Caf's wall and counter |
| `radio_calls.py` | Records Ms. Varga’s radio calls from the captions in `assets/js/media/radio.js` |
| `page_six.py` | Records her reading page 6 aloud for the ending |
| `layout.py` | Where each picture sits in the art atlas |
| `paint.py` | Lays the teacher's pictures (`photos/`) into the art atlas and sets the type on signs and labels. `paint.py fabric papers` redoes only those cells; `paint.py surfaces` writes the repeating carpet, chair cloth, smudge and wall pictures to `assets/media/`; `paint.py covers` cuts the sixteen book covers out of the two sheets, sets their titles and writes `assets/media/covers.webp` |
| `stage.py` | Builds the whole set and holds the export rules |

## Two frames

The layout follows a teacher's top-down floor plan (north up). Most of the set is placed in that **plan frame**. The study rooms, offices, circulation desk, shelving, copier, cart and pillar were first modelled along another axis, so `stage.py` builds them inside `studio.group(rot=(0, 0, pi/2))`: the **turned frame**. Turned Blender (x, y) is plan (-y, x); in Three, turned (X, Z) is plan (Z, -X). `shared.py` says which constants belong to which frame. In the game, `walk.js` exports `turned()` for the same change, and `view.js` and `props.js` put the turned-frame pivots and props in a group turned by π/2.

## Rebuild

Run from the repository root. `paint.py` needs Pillow and NumPy. The export needs the kit's Blender Python and the light baker.

```sh
python3 art/media_center/paint.py
/opt/escape-tools/bin/python art/kit/export.py --room art/media_center --quality 64 --lib /opt/escape-tools/nightlight.so --out /tmp/room.bin
/opt/escape-tools/bin/python art/kit/grounds.py --room art/media_center /tmp/room.bin
python3 art/media_center/compact.py /tmp/room.bin assets/media/room.bin
```

`grounds.py` finds where every glide, wheel, laptop and cup touches the floor or a table (`STANDS` in `stage.py` names the floor pieces) and writes the footprints into the file; `contacts()` in `daylight.js` draws a thin dark line round each. It takes ten seconds, so it can be run again without a new bake. Shade on something that moves goes on with the part itself: `shadesOn()` and `cordShade()` draw it on a drawer's floor or a cabinet door (`props.js`, `loans.js`).

The export takes about 40 minutes at quality 64 on four cores (use 6 to 10 while you work). `compact.py` packs the result to about 15 MB: it splits the numbers into byte planes, stores differences and squeezes them, and `assets/js/media/unpack.js` puts them back. Only this room's page reads the packed form, so anything else that opens a set (`coplanar.py`, for one) wants the raw export. Keep the light charts under 4096 texels tall (the export prints the size; see the export log for the current size) so older GPUs can load them, and the art atlas is drawn at 4096 px (`paint.py` K = 2). The room lights itself with daylight-white panels, so `stage.py` sets `Rules.fill`: the baker's ambient bounce is a cool neutral here instead of Night Shift's warm lamplight.

Things that move have their own named group (`item()`) and are animated in `assets/js/media/view.js`: Study Room A's door, the staff office door (unlocked; a click opens and shuts it), the Chromebook cart's doors (modelled open so the inside gets light, and turned shut in the game), the desk drawer, the copier's output tray and the five rolling ranges. Collision is kept by hand in `assets/js/media/walk.js`, including the ranges at every point of their roll. If you move furniture, a door or the shelving, update the boxes there and the props in `assets/js/media/props.js` (they are placed in the turned frame, in Three coordinates), then run:

```sh
node verify_media_logic.mjs
node verify_media_draw.mjs
node verify_media_proof.mjs
node server.js &
node verify_media.cjs           # the whole mission, start to finish
node verify_media_hands.cjs     # every hiding place and mechanism, with a real mouse on the models
node verify_media_builder.cjs   # teacher lessons and the offline file
```

`verify_media_cart`, `_side_b`, `_postcard`, `_lounge`, `_mechanics` and `_menu` (`.cjs`) each cover one part.

## The power cut

The set is baked twice in one export: with the ceiling panels on, and with only what a power cut leaves (`Rules.switched`, and `sky.switched` for the panels). The game mixes the two with the `grid` uniform, bank by bank from west to east (`assets/js/media/daylight.js`). In a finish's emission, kind 6 surfaces glow with the banks and kind 6.4 surfaces (emergency lamps, ready lights) glow while they are out. Anything still lit in the dark has to be on the red-outlet generator circuit or a battery: the copier, the catalog computer, the Chromebook cart and the old server. `tools/room_shots.cjs media out --state '{"power":false,"torch":true}'` renders the dark; for the lit room use `--state '{"power":true,"seen":["began","dark"]}'`, because a new game loses its power on its own.

The dark half needs finer steps than the lit half, so this room stores its light maps as fourth roots (`FINE_LIGHT` in `archiveModel.js`, on through `fineLight` in `view.js`) and adds a step of noise under the last bit. The snow keeps falling while you stand still: `snowfall()` in `view.js` redraws only the windows over the finished frame. Flakes are laid out in metres on sheets at real distances outside the glass, so near ones are larger, fall faster and shift as you walk.

`daylight.js` also holds the flashlight beam (`TORCH_BEAM`), the contrast curve used while the power is out (`STANDING`) and the soft halos round the emergency heads (`standbyGlow()`).

Light bounces for real (`bounced` in `stage.py`): the baker follows it through four passes between the walls, tables, books and carpet, so there is no made-up fill.

`carpet.webp` (4 × 4 tiles of 60 cm; each tile on the floor is one of the sixteen, turned or mirrored at random, and `daylight.js` brings it down to the brightness of the real floor), `chair-cloth.webp` (44 × 50 cm, on the high-back chairs by the coordinates `seating._lay_cloth` gives their cushions), `smudges.webp`, `wall.webp` and `covers.webp` (sixteen book covers in a 4 × 4 grid, keyed in `layout.py` `COVERS`) are the teacher's pictures, drawn by `albedo` and `detail` in `daylight.js`. Smudges and wall are each laid twice, at sizes that don't divide, so no repeat shows. `grain()` and `detail` also give this room's laminate, moulded plastic, wall paint, dark plastic, woven seat cloth and seat vinyl their own close-up wear (cloth arcs, fingerprints, pebble, roller stipple, yarn, leather grain), and `roomLights` in `view.js` traces reflections up to the real ceiling panels. `photo-3308` in `tools/shots.json` stands where the teacher took that photo, for side-by-side checks. `school_day()` and `PUSHED` in `furniture.py` hold what the last class left lying about; `walk.js` mirrors `PUSHED`.

`studio.soft_edges` in `stage.py` gives every small bevel one facet, shaded round from the faces beside it. That takes a quarter of the points off the room (a keycap needs 24 in place of 216) and leaves no sliver to bake black. `books.page_tops_only` does the same for shelved books, and `unbury` lights the ends of tubes that sit inside a foot or a joint.

Six export rules in `stage.py` keep the light clean on large plain pieces: `table_top()` gives a round or oval top one chart over its whole face (without it the top is lit only at its rim and centre, and a book on it leaves a black smear), `density()` gives them finer charts, `softness()` blurs the chart on their upright faces, `softness_below()` the ceiling, `thin()` keeps the counter stools' wire frames from smudging the floor, and `moved_charts` lights the cart doors where they hang when closed. Painted steel is never given a metal value: even a little makes a full shelf mirror the room. The blur leaves out samples hidden under frames and base boards, so nothing wears a dark halo, and fades out at a chart's rim, so two pieces of wall meet without a step.

`small_print()` in `stage.py` runs last in `build()`. It turns every word whose letters are under 3.1 cm into a mesh in one of seven inks, and notes the colour of the card behind it and the letters' height in its texture coordinates. `daylight.js` then pales each word into its card once a stroke is thinner than a pixel, so spine titles and shelf cards no longer break into dots across the room. New lettering needs nothing extra, but an ink that isn't in `INK` prints white.

The glass in the office front is drawn live (`glazing()` in `props.js`). It traces the ceiling panels, the two banks of windows and your own flashlight where they really hang, and takes everything else from the blurred probe. The winter view behind the outside windows zooms out as you step back, so trees and cars stay readable from across the room.

The set uses 245 of the 256 materials the format can index. Reuse a finish before adding one.

## Walls

Two faces built in the same plane flicker against each other, and a wall corner resting on the middle of a neighbour's edge leaves pinholes. `shell.py::wall()` cuts every section at the same heights, side walls stop behind the front wall's end, door frames sit 1.5 mm inside their openings, and `Rules.welded` snaps all of the building's corners to one grid. After changing walls, list any faces that share a plane:

```sh
/opt/escape-tools/bin/python art/kit/coplanar.py /tmp/room.bin --piece building
```

After writing a mesh by hand, also run `art/kit/inside_out.py --room art/media_center` (about 5 minutes). A solid wound the wrong way looks right in Blender and is missing in the game.

A dotted line along a wall has two usual causes. One face's corner lands in the middle of its neighbour's edge: `shell.py` gives neighbours the same points (`PINS`, `panel_face`, and `across` and `pins` on `wall_face`). Or an unlit closing face lies edge-on in the seam, so close a piece of wall only at sills and heads, and give a wall that stops against another `ends=False`. SwiftShader's multisampling adds a few dots of its own. Take pictures for people with `tools/room_shots.cjs ... --scale 4 --supersample` and shrink them to half size or less: it draws without multisampling at the exact size asked for (`room.resolution()`), past the pixel budget that play keeps to.

## The jigsaw

The puzzle table's lighthouse jigsaw is part of the mission. The set bakes only its board, a low-resolution print of the picture and its box (`furniture.py`, the kit's `props/decor.py` `jigsaw()` and `jigsaw_box()`). The face you see is drawn live in `assets/js/media/props.js` from `assets/media/jigsaw-face.webp`, with its cut lines and this game's four holes, cut from the same seeded shapes as the game's close-up (`assets/js/media/jigsaw.js`, picture `assets/media/jigsaw.webp`). Pieces fill in as the player puts them back. Both pictures are crops of Paul's `poster-1.jpg`, made by `paint.py` `jigsaw_pictures()`. If you move the puzzle table, update the frame at the top of that part of `props.js`.

## Reflections

`assets/media/env/` is the room's own reflection probe: six 192 px faces rendered from the middle of the main floor with a cube camera in the game page. It replaces Night Shift's warm office probe, and `view.js` passes its own `roomLights()` so highlights come from the ceiling panels and the classroom windows. Re-render it after changing the layout, the doors or the windows: with `node server.js` running, `node art/media_center/probe.cjs /tmp/probe`, then `python3 art/media_center/probe.py /tmp/probe`.

## The cover

`assets/media/cover.webp` is a game screenshot at 2304 × 1440 (a 1152 × 720 view at device scale 2) with the interface hidden: `media.room.teleport(3.9, 1.2, -0.75, -0.1)`.

## Ms. Varga on the radio

`assets/js/media/radio.js` holds her twelve calls and when each one plays. The clips in `assets/media/radio/` are made from the same words, in the voice Kay has on the Side B tape, pitched down for twenty more years and put through a handheld radio. After changing a line, record it again with the models and Python described below: `python art/media_center/radio_calls.py /path/to/models [call ...]`.

## Page 6

She reads the last page aloud at the counter. `page_six.py` records it in three parts, with one middle part for each of the four meeting places a game can pick, and `main.js` plays them back to back: `python art/media_center/page_six.py /path/to/models [clip ...]`.

## The mission

`case.js` seeds the case (hiding places, dates, numbers, the meeting place) and `story.js` writes every paper, screen and hint from it, so a clue and the thing it points to can't disagree. If a paper names something you can see, take the words from the seeded case or check them against the set. The order of play:

1. Ms. Varga's note at the counter. The lights go out when it is put down, never before.
2. The copier's tray (page 2) and Theo's Study Room A (page 1), then the catalog and the back range for the envelope and the old server.
3. The print lab and the sound booth: the four films, the crank and the rolling bookcase, the spliced tape.
4. The lighthouse jigsaw's four missing pieces, found by hand in two seeded hiding places, turned over for the PIN.
5. The report: who sent the job, who K is, and what shows it. Theo, Dale and a senior prank each have a paper that clears them.

Hiding places, the puzzle table, the bracelet and the crank are worked on the models themselves (`puzzleTable.js`, `loans.js`, `props.js`). Every one also has plain buttons ("Use buttons instead") for keyboards and screen readers.

## Side B sound sources

The seven short MP3 files under `assets/media/tape` ship with the room
and the teacher's offline file. They use two synthetic English voices
(Kokoro af_heart and af_bella) and original sound effects. No microphone,
network speech service, real student recordings or runtime TTS are used.
Every cut also has a transcript and a description of its sounds.

To rebuild, install ffmpeg and a Python 3.12 environment with kokoro-onnx
0.6.1, onnxruntime, numpy and scipy. Put `kokoro-v1.0.int8.onnx` and
`voices-v1.0.bin` from the [Kokoro ONNX v1.0 release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)
in a folder outside the repo and run
`python art/media_center/recordings.py /path/to/models`. The
[Kokoro model](https://huggingface.co/hexgrad/Kokoro-82M) is Apache 2.0.
Only the generated speech and sound effects ship.
