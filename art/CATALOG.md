# 3D catalog

Everything built for Night Shift that a new room can reuse: props, materials, modelling tools and the browser-side pieces. **Read this file before opening the source.** Pick from the contact sheet, then open only the function named in the table.

**Starting a new room?** Copy `art/starter/` (about 100 lines that place 15 of these props into a study), `starter.html` and `assets/js/starter.js`. Then follow [kit/README.md](kit/README.md) to export it.

![Contact sheet](catalog/contact_sheet.webp)

Thumbnails and the sheet come from `art/kit/contact_sheet.py`, which reads the props listed in `art/night_shift/catalog.py`. Re-run it from the repository root after adding or changing a prop (about 20 s):

```sh
/opt/escape-tools/bin/python art/kit/contact_sheet.py --room art/night_shift --out art/catalog
```

Setup, export and the per-room rules are in [kit/README.md](kit/README.md).

The Last Lesson's classroom pieces (school desks with lids, a swinging bookcase, a globe, a pull-down map, a ladder and loft, a trapdoor, a ceiling hatch with a folding ladder, a coal boiler, records shelving, a gramophone, an attic roof with brick chimney and a block and tackle) are in `art/last_lesson/`. Its README lists which file holds what. The shared pieces made for it are in the table below; see them with `contact_sheet.py --room art/last_lesson --out <folder>`.

Afterlight's small station props (lab stool, oilskin on a peg, boots, rope coil, tea things, desk telephone and microphone, key press, storm lantern, strain viewer) are in `art/afterlight/fittings.py`, also not on the contact sheet. Its larger pieces are reusable too: a steel storm door with porthole, clips and handwheel (`doors.py::hatch`), a binocular microscope (`scope.py`), laboratory flasks, beakers and bottles with real wall thickness (`glass.py`, `stores.py::reagent`), and swept, lathed and smoothed shapes to build others from (`workshop.py`).

For the period schoolroom, use these shared builders in `art/kit/props/`.

| Piece | Builder | Dimensions or fitting |
|---|---|---|
| Glazed oak door or braced plank door | `doors.hang` with `builder=` wrapping `doors.panelled` (pass the glass as `pane`), or `builder=doors.braced` | Room face toward +Y. Pair with `doors.frame` |
| Moulded architrave (door or bookcase casing) | `doors.casing(x0, x1, head, m, accent, w, stop, plinth, cap)` | Same frame as `doors.frame`. Stop bead, face, quirk, back-band and plinth blocks; `cap` adds a frieze and cap for a picture rail to die into. The Last Lesson's bookcase uses it |
| Built-in bookcase | `shelving.carcass(..., flush=True)` and `shelving.shelf` | Side panels reach the lintel without an overhang |
| Card catalogue | `shelving.card_catalogue(labels, wood, ink)` | Four drawers per column, clear travel 0.26 m toward −Y |
| Racked Chromebook | `electronics.charging_device()` | Closed laptop on edge with charging lead and status lamp. Base at shelf height, front to −Y |
| Corner couch | `seating.sectional()` | One connected piece: leaning backs that meet in the corner, vinyl seats, tapered feet. The room registers the back fabric (see `art/media_center/shared.py`) |
| Low face-out display | `shelving.face_out_shelf(w, h, keys=…)` | Books face −Y and each title in `keys` is on show once, up to three to a compartment on small easels. `rows=[[3,1,2],…]` sets how many covers stand in each compartment (spines fill the rest) and `boards={key: colour}` matches the cloth to the jacket. Put its back to the couch or wall: `layout_check.py` fails (`display`) if the books don't open onto clear floor |
| Board game shelf, paper shelf | `shelving.game_shelf`, `shelving.ream_shelf` | Printed boxes and reams when the room registers `game.<n>.<colour>` and `ream` pictures; plain ones otherwise |
| Floor copier | `copier.copier(rng)` | Four paper drawers, duplex original feeder, bypass tray and tilted .25 × .15 m touch display. Front to −Y. Supply a random generator for the stack, or hide the tray and mount `kit/paperFeed.js` at (−.09, .024, .8522) in Blender coordinates |
| Four-wheel combination padlock | `workspace.combination_lock()` | 106 mm body centred at the origin, front to −Y. Moving number barrels in `assets/js/kit/combination.js` |
| Reading table | `tables.reading_table(w, d, wood)` | 0.76 m high, turned legs |
| Cast-iron radiator | `schoolroom.column_radiator(sections, h, m, pipe)` | Stands along X, front to −Y. Valve and riser at the `pipe` end |
| Knitted scarf on a peg | `schoolroom.knit_scarf(front, back, width)` | Peg at the origin, wall behind +Y |
| Silver prize cup | `schoolroom.loving_cup(words, h)` | Two handles, engraved words, on a turned black base. Front to −Y |
| Inside of an opening globe | `schoolroom.globe_bowl(r, up, floor)` | One call for each half. `floor` adds a felt shelf below the equator |
| Teacher's desk things | `schoolroom.pencil_jar(count)`, `apple(r)` | Stoneware jar of sharpened pencils, and an apple. Base at z = 0 |
| Framed school slate | `schoolroom.school_slate(w, h, sums)` | Lies flat. `sums` are `(x, y, words, size)` in chalk |
| Boiler and its fittings | `boiler_room.sectional_boiler`, `steam_gauge`, `stovepipe`, `ash_can`, `coal_heap` | Front to −Y |
| Workshop | `boiler_room.carpenters_bench`, `tool_board` and the hand tools it hangs | Painted outline round every tool |
| Rubble stone wall | `boiler_room.rubble_wall(w, z0, z1, holes, seed, dress)` | Face at y = 0 toward −Y. Holes for doors and windows. Stones stand up to 3 cm proud and the raked mortar lies 1 cm behind, coming flush at the ends and openings. Each stone has a light chart of its own; The Last Lesson's `light.js::schoolDetail` draws the worn limewash, pits and raking light (families 21 and 22) |
| Snow drifted under a door | `boiler_room.drifted_snow(w, reach, height)` | Door at y = 0, drift toward +Y |
| Wind-up gramophone | `boiler_room.gramophone()` | 78 on the turntable, ribbed horn |
| Tailor's dummy, stage star, costume trunk | `theatre.dress_form`, `dress_seams`, `play_star`, `steamer_trunk` | Origin on the floor. In a baked room give the seams a piece of their own that casts no shadow |
| Enamel pendant, barn lantern | `reading.enamel_pendant(drop, r, rod)`, `reading.barn_lantern(drop, paint)` | Hang from the origin. Add the light yourself. Use a dark `paint` when the light is inside the globe |
| Shelf of books with no title twice | `books.books(..., once=True)` | `book(variant=n)` picks one title. Pass one list to every shelf of a case, or `once=[]` to `shelving.bookcase`, to keep copies apart from shelf to shelf too |
| Pile of big books lying flat | `books.flat(x, count, depth, rng, titles)` | `titles` letters them in gilt from the bottom up on rounded spines, and tools the top cover |
| Wall flag | `decor.flag(..., stars=50, strands=0)` | `stars=48` for 1912 to 1959; `strands=150` cuts the fringe into hanging threads |
| Open book, cushion, blanket, rolled map, tied magazines, carton | `reading.*` | Origin on the surface they lie on. `page_height(t, thick)` gives the curve of the page for live print |
| Wooden chair | `seating.school_chair(seat=0.45, wood="honey")` | Set the seat height to suit the work surface |

## Two layers

| Layer | Where | Use it for | Cost |
|---|---|---|---|
| **Baked set** | Blender Python: the tools are in `art/kit/`, each room is in `art/<room>/`, exported to one `.bin` with light baked in | Rooms, furniture, anything that sits still or moves on a hinge or slide | Rebuild and re-export (about 45 s) after every change |
| **Live props** | Three.js in `assets/js/archive*.js` | Things that change during play: dials, printed text that depends on the case, water, steam, halos | Plain JS, no export step |

The baked layer looks far better: Cycles-quality bounce light, the custom surface shader, and wood, leather and paper detail up close. Default to it. Use live props only for what must change at runtime.

## Baked props

Sizes are measured bounds (width × depth × height, metres, Z up). **Placement** describes where the function puts the prop today:
- `origin`: builds at the origin. Place it with `with group(pos, rot=(0, 0, yaw)):`. Night Shift's own pose for it is in the wall function named in brackets.
- `x, y` or similar: the position comes from the arguments.
- `wall`: the origin is the foot of the +Y wall behind the prop's centre, and the prop stands toward −Y. Place it with `with group((x, wall_y, 0), rot=(0, 0, yaw)):`. Night Shift's wall is at `room.WALL` = 3.2.
- `x, z` (+Y wall): wall props that take their position along the wall and assume that wall is at y = 3.2.
- `fixed`: the position is written inside the function. To reuse it, copy the body.

**Text** shows each label as a keyword argument with its Night Shift value as the default, for example `office_door(sign="STUDY")`. Labels without an argument are fixed.

**Moving parts** are the `item()` names the game animates or lets the player examine.

| Prop | Function | Size m | Placement | Moving parts | Text |
|---|---|---|---|---|---|
| Partner's desk, six drawers | `desk.py::base` (+ `panelling` for the visitor side) | 2.40 × 1.04 × 0.76 | origin, desk centre¹ | `desk-0-0` … `desk-1-2` | — |
| Banker's lamp, green shade | `desk.py::lamp` | 0.46 × 0.34 × 0.47 | origin (`furniture`, desk frame¹) | returns `set_lit(on)` | — |
| Wire spectacles | `desk.py::spectacles` | 0.20 × 0.20 × 0.06 | origin (`stationery`) | `spectacles`, `lenses` | — |
| Desk-top papers, pen, inkwell, stamp | `desk.py::stationery` | 1.10 × 0.75 × 0.29 | origin, desk centre¹ | `ledger`, `letter`, `pen`, `inkwell`, `daybooks`, `stamp` | letterhead, cargo list |
| Tufted leather chair | `desk.py::chair` | 0.75 × 0.70 × 1.27 | origin (`furniture`) | — | — |
| Cup and saucer | `desk.py::cup` | 0.24 × 0.24 × 0.09 | origin (`furniture`, desk frame¹) | `saucer` | — |
| Brass wall sconce (lit) | `room.py::sconce` | 0.21 × 0.29 × 0.55 | `x, z` on the +Y wall | — | — |
| Window with river view and curtains | `room.py::window` | 4.05 × 1.36 × 3.46 | wall | — | — |
| Velvet curtain | `room.py::curtain` | 0.65 × 0.20 × 2.96 | `side` ±1, +Y wall | — | — |
| Ledger stack | `room.py::ledgers` | 0.34 × 0.28 × 0.32 | `x, y, z, n, scale` | — | — |
| Single book / flat ledger | `room.py::volume`, `room.py::ledger_book` | parameters | origin | — | spine title |
| Model sailing ship | `room.py::model_ship` | 0.69 × 0.15 × 0.32 | origin | — | `plate="S.S.    ARGOSY"` |
| Model cargo steamer (Night Shift's own shelf) | `room.py::steamship` | 0.69 × 0.13 × 0.27 | origin | — | `plate="S.S.  ARGOSY"` |
| Tall bookcase, books or logs | `room.py::case` | 1.26 × 0.59 × 3.07 | `x, w`, +Y wall | `books` / `logs`, `ship` | `plaque="VOYAGE LOGS"` |
| Room shell: parquet, carpet, coffered ceiling, chandelier, panelled walls | `room.py::shell` | 6.4 × 6.4 × 3.44 | fixed: Night Shift's room (the starter builds its own shell) | — | — |
| Panelled door, ribbed glass | `hall.py::office_door` | 1.24 × 0.26 × 2.39 | wall | — | `sign="PRIVATE"`; `wired=False` leaves the ribs to the room's shader |
| Exit doorway with pediment | `hall.py::aperture` | 2.0 × 0.5 × 3.1 | wall | — | `sign="EXIT"` |
| Bentwood coat stand, hat, scarf, overcoat, umbrellas | `hall.py::coatstand` | 0.89 × 0.87 × 2.18 | origin (`south`) | — | — |
| Sideboard with lamp and ledgers | `hall.py::console` | 1.20 × 0.60 × 1.71 | origin (`south`) | `sideboard-door-0/1`, `cupboard` | — |
| Card-index cabinet, 25 drawers, chart above | `records.py::catalog` | 2.41 × 0.99 × 2.95 | wall | `file-N`, `cards-N`, `map` | drawer numbers |
| Rolled chart | `records.py::roll` | 0.50 × 0.07 × 0.07 | `x, y, z, w, r` | — | — |
| Archive shelving with boxes and rolls | `records.py::parcels` | 1.31 × 0.62 × 3.03 | origin (`west`) | — | "FILE 01" … |
| Library ladder | `records.py::ladder` | 0.63 × 0.46 × 2.55 | origin (`west`) | — | — |
| Leather dispatch case, open | `records.py::dispatch_case` | 0.81 × 0.65 × 0.42 | origin (`west`) | `lining`, `claim`, `trunk-lid`, `register` | Lloyd's claim, register |
| Framed painting with picture light | `vault.py::painting` | (w+0.13) × 0.28 × (h+0.18) | `x, z, w, h, art`, +Y wall | — | `plate="THE   ARGOSY"` (not on the chart). `art` is a name in `artUV` or a `print_mat` of a picture with a file of its own |
| Crew register and key on hook | `vault.py::register` | 0.74 × 0.34 × 0.53 | inside `safe` | `old-register`, `gate-key` | "CREW REGISTER" |
| Iron wall safe cabinet (door is live²) | `vault.py::safe` | 1.61 × 1.06 × 2.92 | wall | via `register` | — |
| Longcase clock | `vault.py::clock` | 0.97 × 0.83 × 2.81 | origin (`east`) | `clock-hatch`, `pendulum`, `hour`, `minute` | hands set to a puzzle time |
| Potted palm | `vault.py::palm` | 1.56 × 1.50 × 2.38 | `x, y, height` | — | — |
| Bakelite rotary telephone | `telephone.py::telephone` | 0.44 × 0.40 × 0.23 | origin (`furniture`, desk frame¹) | `receiver` | `exchange=("CITY", "2038", "LONDON")`, `plate=(…)` |
| Shipping crate | `quay.py::crate` | 0.87 × 0.87 × 0.77 (w = 0.8) | `x, y, z, w, angle` | — | `stencil="L.M.L."`, `stencil_sub="LONDON"` |
| Harbour lamp post (lit) | `quay.py::pier_lamp` | 0.49 × 0.49 × 3.56 | `x, y` | — | — |
| Signal post with lamp head | `quay.py::signal` | 0.49 × 0.49 × 1.83 | `x, y` | — | — |
| Brick wall segment | `quay.py::masonry` | `w` × 0.4 × `h` | `x, y, w, h` | — | — |
| Bell on wall bracket | `quay.py::bell` | 0.43 × 0.61 × 1.45 | origin (`quay`) | — | `plate="CALL"` |
| Signals notice board | `quay.py::notice` | 0.29 × 1.74 × 1.30 | origin (`quay`) | — | boat names and colour codes (puzzle data) |
| Pilot launch: clinker hull, engine, laced awning | `launch.py::launch` | 5.4 × 1.8 × 2.1 | origin (`landing.quay`) | — | "PORT OF LONDON", "P.L.A. 7" |
| English-bond brick wall with openings, plinth and arch | `landing.py::brickwork` | `x0, x1, top` | wall frame, face at y = 0 | — | each brick shows a pictured one (`pictured.py`) |
| Planked deck, one pictured plank to a board | `landing.py::deck`, `pictured.py::plank` | `x0, x1, y0, y1, top, thick` | +Z up | — | `which` plank, `start`, `flip`, `lean` |
| Pine packing case, battened and strapped | `landing.py::crate` | `w`, 0.95 high | `x, y, z, w, angle` | — | `stencil`, `sub` |
| Coopered cask | `landing.py::barrel` | 0.62 × 0.62 × 0.88 | `x, y, turn` | — | — |
| Watchman's coke brazier (live flames: `archiveRiver.js::fire`) | `landing.py::brazier` | 0.74 × 0.74 × 0.73 | `x, y` | — | — |
| Opal globe pendant in a brass gallery | `passage.py::globe_lamp` | 0.37 × 0.37 × 0.65 | `y`, ceiling at 2.9 | — | — |
| Picture strip lamp on two arms | `passage.py::board_lamp` | `length` × `reach` | wall frame | — | — |
| Glazed notice board with typed sheets | `passage.py::notice_board` | 1.29 × 0.29 × 1.25 | wall frame | — | `name, sheets` |
| Framed pilot chart, compass rose and lights | `passage.py::pilot_chart` | 1.82 × 0.32 × 1.42 | wall frame | — | light names (puzzle data) |
| Gilt honours board | `passage.py::masters_board` | 1.3 × 0.2 × 1.3 | wall frame | — | `MASTERS` list |
| Turned rail or steamed length of timber along a path | `wooden.py::rail` | parameters | points | — | — |
| Survey range board and floor rose | `passage.py::range_board` | 1.7 × 2.1 × 2.5 | wall frame | — | — |
| Brass key | `playable.py::key` | 0.17 × 0.04 × 0.01 | origin | — | — |
| Paper slip with heading | `playable.py::slip` | parameters | origin | — | label argument |

¹ **Desk centre:** `base`, `panelling` and `stationery` build around the desk centre, with the desk top at z = 0.8. Night Shift places them with `group((0, desk.DESK_CENTRE, 0))` inside `desk.py::writers_side()`, which turns the desk to face the writer. The lamp, telephone and cup poses in `desk.py::furniture` are in that same frame. `art/starter/stage.py` shows the whole desk set.
² The safe door, dial and bolts are the live `archiveProps.js::safe(parent, hinge)`.

Whole-wall assemblies, useful as layout examples rather than for reuse: `room.py::architecture`, `desk.py::furniture`, `hall.py::south`, `records.py::west`, `vault.py::east`, `quay.py::quay`, `passage.py::passage` (the cable gallery), `playable.py::build` (the whole set in order).

## Things to hold (`art/kit/props/handheld.py`)

Small props made to be seen from 20 cm. All stand on z = 0 with the front to −Y, and `art/things/stage.py` exports them one by one for the carry kit (see [things/README.md](things/README.md)).

| Prop | Function | Notes |
|---|---|---|
| Reading glass | `magnifying_glass(r)` | The lens is live: `kit/mirror.js::lensGlass` |
| Rocker blotter | `rocker_blotter(lines)` | Prints its lines backwards |
| Shaving mirror | `shaving_mirror(r)` | The glass is live and reflects the room: `kit/mirror.js::looking` |
| Counter balance | `scale_base`, `scale_beam`, `scale_pan` | Swings in `archiveThings.js::balance` |
| Brass weights, stamped bar | `brass_weight(pounds)`, `sample_bar(stamp)` | Weights are true to size |
| Horseshoe magnet, its iron bar, twine | `horseshoe_magnet`, `magnet_keeper`, `magnet_line`, `twine_ball` | |
| Dinner pail, lid, padlock, tagged key | `dinner_pail`, `dinner_pail_lid`, `small_padlock`, `tagged_key` | The lid hinges at the back |
| Camping lantern, door, D battery | `camp_lantern`, `camp_lantern_door`, `battery_d` | The globe is live |
| Stapler, tape, mug, duck, tea tin | `stapler`, `tape_dispenser`, `coffee_mug`, `rubber_duck`, `tea_tin` | |
| Shadow sculpture | `shadow_sculpture()` | Its shadow reads KAY from `SCULPTURE_LAMP` only. If the table's things move, keep that line clear |
| Test lamps, stand, spot board, grating | `gas_lamp(letter)`, `lamp_holder`, `test_board`, `hand_grating` | Tube, spots and film are live |
| Rocks, streak tile, tray, touch table | `hand_rock(kind)`, `streak_plate`, `specimen_tray(names)`, `touch_table` | |

## Power-cut props (`art/kit/props/emergency.py`)

Built for the media center's blackout. Thumbnails are in `art/catalog/media/shots/`. Their lights are baked only into the dark half of a switched set (see `art/media_center/README.md`, The power cut).

| Prop | Function | Placement | Notes |
|---|---|---|---|
| Twin-head emergency light | `emergency_light(power, aim, drop, spread)` | wall, front toward −Y | each head aims at a floor point |
| Red generator outlet | `red_outlet()` | wall | marks what still has power |

## Rebuilt from the media center photos

Thumbnails are in `art/catalog/media/shots/`. The upholstery and jacket colours were measured from the photos, so change them there only on purpose.

| Prop | Function | Placement | Notes |
|---|---|---|---|
| Boxy club armchair | `seating.py::club_chair(m, seat)` | origin, front toward −Y | square arms, taller back, grey vinyl seat over a dark deck; red unless given other cloths |
| Upholstered tub armchair | `seating.py::lounge_chair(m, cushion)` | origin, front toward −Y | piped shell, crowned seat cushion and stuffed back cushion; navy unless given other cloths |
| Faceted wing armchair | `seating.py::wing_chair(m)` | origin, front toward −Y | one cloth to the floor, tapering sides, a back whose corners open into wings; `F.chair_navy`, `F.chair_ash`. Built with `upholstery.stuffed()` |
| High-back privacy chair | `seating.py::high_back_chair` | origin, front toward −Y | navy wrap whose wings fall straight to the arms, an armchair inside in a triangle-line cloth on a taupe base (`chair_lines`: plain grey unless the room draws the cloth from the cushions' UVs, in metres; see `daylight.js` `LINED`), four steel legs |
| Laptop side table | `tables.py::side_table(h, dia, reach)` | origin, foot runs toward +Y | its foot slides under a chair |
| Counter stool on a wire frame | `seating.py::wire_stool(seat, width)` | origin, front toward −Y | low black shell, bent-rod runners |
| Counter to pull stools up to | `tables.py::bar_counter(w, d, h, legs)` | origin, knees go in from −Y | white slab ends, open underneath |
| High-top table | `tables.py::puzzle_table(w, d, h, ends=)` | origin | `ends=F.whitewash` for the photos' pale grain slabs, `top=F.whitewash` for a top in the same grain |
| Coffee table cube | `tables.py::cube_table(s, lid=, wood=, long=)` | origin | `lid` names a hinged games chest lid; `long` makes a plain one deeper; `wood="greige"` as in the photos |
| Hallway lockers | `doors.py::lockers(count)` | origin, doors toward −Y | louvres, latches and number plates |
| Door closer | `doors.py::door_closer(h, open_)` | hinge at x = 0, on the leaf's −Y face | drawn by `door_leaf`; on a leaf standing open its forearm reaches back to a shoe on the frame |
| Heater cover | `decor.py::convector(length, d, h)` | back on the wall at y = 0, front toward −Y | black steel, a bar grille let into the sloping top, folded end caps, a joint every metre or so |
| Ceiling supply diffuser | `decor.py::square_diffuser` | hangs from z = 0 | flanged pan, dark round duct, two thin square cones; for a 2×2 ft tile |
| Book-drop truck | `decor.py::return_truck(w, d, h, platform)` | origin | returns the platform's height |
| Reading-list sign | `decor.py::sign_holder(lines, colour)` | shelf top, front toward −Y | words set in white on `colour` |
| Booth bench | `seating.py::booth_bench(length, d)` | origin, front toward −Y | grey vinyl seat, patterned cloth drawn round a stuffed back; `_wrapped(crown=)` does the same for other blocks and keeps the crown inside `d`, so two backs can stand against each other |
| Hanging puffer jacket | `decor.py::puffer_jacket` | the hook at the origin, front toward −Y | hangs from a cloth simulation; `puffer_sim.py` re-runs it |
| Lunch bag, ring binder lying or standing, ball microphone | `art/media_center/office.py::lunch_bag`, `binder(m)`, `standing_binder(m, thick, label)`, `blue_mic` | origin, on a table or a shelf | |
| Lit exit sign | `art/media_center/shell.py::exit_sign` | middle, face toward −Y | green letters in a white housing |
| School backpack | `decor.py::backpack(colour)` | origin, leaning back | darker reinforced foot, piped seams, two zips with cord pulls, a stretch side pocket, padded straps with buckles and tails, a webbing loop |
| Round waste bin | `decor.py::trash_can(r, h)` | origin | fluted body, two grips, a liner folded over the rim |
| Snake plant in a white pot | `decor.py::snake_plant(h, r, seed)` | table, shelf or floor | folded, twisted leaves with a yellow margin |
| Stretched canvas | `decor.py::canvas(w, h, picture, d)` | **wall** at y = 0 | `picture` is (material, uv); 38 mm deep, bare cloth round the sides |
| Picture ledge | `shelving.py::picture_ledge(w, d)` | **wall** at y = 0, shelf top at z = 0 | books lean on it face out: `shelving.faced_book(key, size, boards)` |
| Recycling bin with crumpled paper | `decor.py::recycling_bin` | origin | flat printed mark; `crumple()` makes the paper balls |
| Counter stool, café shell chair | `seating.py::bar_stool`, `poly_chair` | origin, front toward −Y | one-piece shells with an open gap between the back and the seat (`open_shell()`), bent tube legs; `moulded_shell()` builds closed ones |
| Stuffed covers, loose cushions, piping | `upholstery.py::stuffed(name, verts, faces, m)`, `cushion(x, y, z, w, d, h, m)`, `cord(skin, points, m)` | wherever the outline is | every soft seat in this room is built from these: tight at the seams, pushed out by the foam, creased where people sit. `cord` lies on the finished cover. `cloth=(pic, size, panels)` cuts a cover from a patterned cloth |
| Mesh-back task chair | `seating.py::task_chair` | origin, front toward −Y | mesh in a bent frame, lumbar bar, tilt mechanism and lever, gas lift, sewn seat |
| Square café table | `tables.py::square_table` | origin | edge-banded top on a steel spider, one column, a tapered star foot on levellers |
| Fitted base cabinets | `tables.py::base_cabinets(w, d, h, fitted=True)` | back on the wall, front toward −Y | `fitted=True` adds bar pulls (`bar_pull()`), locks and a splashback; without it the plain ones The Second Copy uses |
| Two-shelf book truck | `workspace.py::book_truck` | origin | end boards with a routed hand hole (`end_board()`, `forms.routed()`), sloped shelves, brass cup screws (`cup_screw()`), plate casters |
| Plastic parts bin | `workspace.py::parts_bin(w, d, h, m, rim)` | origin | tapered wall with both faces, turned-down rim, ribs |
| Barcode scanner on a stand | `electronics.py::barcode_scanner(cable)` | origin | glowing window; `cable` is the path of its lead |
| Desk phone | `electronics.py::desk_phone` | origin, on a desk | handset in its cradle, printed keypad, `note=` up to three lines on the screen, `cord_back=` for a narrow shelf |
| Full-size keyboard | `electronics.py::keyboard(legends=)` | origin, user at −Y | `legends=True` prints the keys, for one the player leans over |
| Closed or open laptop | `electronics.py::laptop(open_, lid, tag=, show=)` | origin | `tag=` puts an asset label on the closed lid; `show(w, d)` draws what is on the screen (see `art/media_center/office.py::lock_screen`) |
| Hand sanitizer dispenser | `decor.py::sanitizer_dispenser` | **wall** | drip tray and a printed card above |
| Framed picture, taped sheet | `decor.py::poster_frame(picture=, mount=)`, `pinned(picture, w, h)` | **wall** | `picture` is (material, uv) |
| Clipboard with a started sheet, tape dispenser, tissue box | `workspace.py::clipboard(title)`, `tape_dispenser()`, `tissue_box()` | desk | small things that make a room look used |
| Foam boards on edge | `workspace.py::foam_boards(w, h)` | **wall**, +Y | nine sheets leaning back, two black and a few cut down, their left edges level; fills the gap beside a cabinet |
| Pencil, pile of loose paper | `workspace.py::pencil(length, m)`, `loose_sheets(count, seed=)` | desk | `spread` sets how untidy the pile is |

Handwriting on boards and signs is set with the open-licence fonts in `art/media_center/fonts/`.

## Museum props (`art/kit/props/museum.py`)

Display cases, labels, a map table with treaty plates, a gallery bench, an archive cart and a timeline, first built for The Second Copy (`art/second_copy/`). Every piece builds at the origin with its front toward −Y; **wall** pieces hang on a +Y wall face at y = 0. Glass the game draws live uses the `Glazing` material, which the exporter skips (it shows white on the sheet). The room's whole layout is in `art/second_copy/furnish.py`.

![Museum props](catalog/museum/contact_sheet.webp)

Re-render with `/opt/escape-tools/bin/python art/kit/contact_sheet.py --room art/second_copy --out art/catalog/museum` (about 10 s).

| Prop | Function | Size m | Placement | Moving parts | Text |
|---|---|---|---|---|---|
| Vitrine, oak plinth, glass hood | `museum.py::vitrine` | 1.63 × 0.83 × 1.28 | origin | — | — |
| Document case, tilted deck, loading drawer, case glow | `museum.py::document_case` | 1.35 × 0.93 × 1.09 | origin | `drawer` argument | — |
| Tall wall case with shelves (`light_power` for its cornice light; `shelf_m` for solid shelves, `bay_power` for a strip light under each) | `museum.py::wall_case` | 1.50 × 0.52 × 2.27 | wall | — | — |
| Brass stanchion, velvet rope | `museum.py::stanchion`, `rope` | 1.50 × 0.30 × 1.00 (pair) | `x, y` / two points | — | — |
| Label stand | `museum.py::label_stand` | 0.45 × 0.26 × 1.07 | origin | — | `lines` |
| Exhibit panel (field is a placeholder colour) | `museum.py::exhibit_panel` | (w+0.05) × 0.05 × (h+0.05) | wall, centre `z` | — | `title`, `lines` |
| Picture frame with mat; picture light (lit) | `museum.py::picture_frame`, `picture_light` | (w+0.24) × 0.06 × (h+0.24) | wall, centre `z` | — | — |
| Map table, glass bed, front drawer | `museum.py::map_table` | 2.00 × 1.25 × 0.90 | origin | `drawer`; `image` lays an atlas picture on the bed | — |
| Treaty plate; plate rack | `museum.py::plate`, `plate_rack` | 0.77 × 0.52 × 0.88 (rack) | origin | one `items` name per plate | `labels` |
| Gallery bench, buttoned leather (free seat) | `museum.py::gallery_bench` | 1.81 × 0.53 × 0.47 | origin | — | — |
| Archive cart, three shelves | `museum.py::archive_cart` | 1.21 × 0.60 × 1.00 | origin | — | — |
| Archival folder | `museum.py::folder` | 0.62 × 0.46 × 0.01 | origin | — | `label` |
| Steel flat file, eight drawers | `museum.py::flat_file` | 1.32 × 0.97 × 0.92 | origin | — | — |
| Notepad and pencil | `museum.py::notepad` | 0.18 × 0.21 × 0.01 | origin | — | — |
| Door keypad (lit) | `museum.py::keypad` | 0.11 × 0.03 × 0.17 | wall | — | `digits=True` prints the keys |
| Steel staff door leaf, push bar | `museum.py::steel_leaf` (+ `push_bar`) | 0.96 × 0.19 × 2.10 | leaf frame, for `doors.hang(build=…)` | — | — |
| Installation hoarding: slate board, oak base and cap, padlocked access door, vinyl banner, notice | `museum.py::partition` | 2.10 × 0.12 × 3.20 | wall (in a doorway) | — | `lines`, `banner` |
| Timeline bay, date plate, hook; object tag | `museum.py::timeline_bay`, `object_tag` | 1.11 × 0.08 × 1.56 | wall, foot `z` | — | `date` (long dates wrap) |
| Pilaster (optional dado-height pedestal: stop wainscot at `pedestal_half(w)`), wainscot, base moulding, cornice, trim | `museum.py::pilaster`, `wainscot`, `base_moulding`, `cornice`, `trim`, `moulding` | parameters | wall | — | — |
| Desk phone (moved from the media center) | `electronics.py::desk_phone` | 0.25 × 0.33 × 0.13 | origin | — | — |
| Wall phone shelf, steel brackets | `museum.py::wall_phone_shelf` (`m=` for an oak shelf) | 0.34 × 0.26 × 0.21 | wall | — | — |
| Fire extinguisher on bracket, sign above | `museum.py::fire_extinguisher` | 0.24 × 0.20 × 1.60 | wall | — | — |
| Steel archival shelving: record cartons, document boxes, map boxes, rolls | `museum.py::archive_shelving` (`both=True` for a free-standing range) | 1.20 × 0.60 × 2.60 (top boxes to 2.85) | origin | — | box numbers from `start` |
| Dehumidifier on castors | `museum.py::dehumidifier` | 0.40 × 0.30 × 0.68 | origin | — | — |
| Rolling step stool (kick stool) | `museum.py::step_stool` | 0.43 × 0.43 × 0.43 | origin | — | — |
| Relief table: oak rim, sunk tray for a relief model, six turned legs, deep apron, shallow drawer | `museum.py::relief_table` | 1.88 × 2.00 × 0.86 | origin | `drawer` argument | — |
| Brass selector plate with a turning needle (three settings) | `museum.py::selector_plate` | 0.32 × 0.01 × 0.12 | wall or apron face | `pointer` (turn by `SELECT_ANGLE`) | `labels` |
| Glass vial on a brass stand | `museum.py::vial_stand` | 0.09 × 0.07 × 0.12 | origin | — | — |
| Birchbark canoe: bark hull, cedar sheathing, ribs, root-lashed gunwales, gum seams, thwarts; padded trestle plinth | `museum.py::birchbark_canoe`, `canoe_stand` | 5.00 × 1.15 × 1.14 (on stand) | origin, keel at z = 0 | — | — |
| Canoe maker's tools: crooked knife, awl, spruce-root coil, birchbark makak (folded and lashed, with `picture=True`), birchbark roll tied with root, spruce-gum cake | `museum.py::crooked_knife`, `awl`, `root_coil`, `makak`, `bark_roll`, `pitch_cake` | 0.63 × 0.37 × 0.15 (set) | origin | — | — |
| Sewn birchbark sample (curling white bark, lenticels) on an oak mount; bent cedar rib bundle; sewn gunwale sample on brackets | `museum.py::bark_panel`, `rib_bundle`, `gunwale_sample` | 0.86 × 0.05 × 0.40; 0.63 × 0.12 × 0.13; 1.00 × 0.07 × 0.15 | wall; origin; wall | — | — |
| Diorama window: oak architrave, label sill, glazing, lined recess, cyclorama backdrop, hidden lights | `museum.py::diorama_window` | 3.98 × 1.76 × 1.97 (3.6 × 1.45 opening) | wall hole | — | `image` for the backdrop |
| Trading post counter: plank top overhanging the customer's side, nailed upright front boards, trader's shelf | `museum.py::trade_counter` | 3.40 × 0.72 × 0.96 | origin | — | — |
| Trade shelving: board back, plank shelves on cleats, crown with pegs | `museum.py::trade_shelves` | 3.60 × 0.42 × 2.30 | wall | — | — |
| Trade goods: bolt of stroud, folded point blanket, copper kettle with bail, trade silver tray, beaver pelt (hooped or packed), steel trap, trade axe, hank of beads, carrot of twist tobacco | `museum.py::cloth_bolt`, `folded_blanket`, `copper_kettle`, `trade_silver`, `beaver_pelt`, `steel_trap`, `trade_axe`, `bead_hank`, `tobacco_carrot` | 0.62 × 0.30 × 0.09 (bolt); 0.30 × 0.26 × 0.26 (kettle); 0.34 × 0.07 × 0.07 (tobacco) | origin | — | — |
| Iron-bound strongbox, boarded, baize-lined, iron and brass lock with three number wheels (`number_drum` builds one wheel for any lock) | `museum.py::strongbox`, `number_drum` | 0.60 × 0.40 × 0.36 | origin | `lid` argument (lid builds alone, hinge at the back top, `STRONGBOX_LID`) | `digits` |
| Open account book: leather boards, wedge page blocks, ruled pages | `museum.py::open_ledger` | 0.64 × 0.44 × 0.05 | origin | — | `left`, `right` lines; `hand` takes a font file path |
| Chalked price board in a plank frame, chalk ledge | `museum.py::chalk_board` | (w+0.1) × 0.07 × (h+0.16) | wall, centre `z` | — | `title`, `rows` of (item, price), `ghosts` (half-erased lines), `hand` font file |
| Canoe trestle with blanket pad; corded canvas fur bale with stencilled mark; canoe paddle | `museum.py::trestle`, `fur_bale`, `paddle` | 0.12 × 0.90 × 0.64 (trestle) | origin | — | `mark_text` |
| Pressed pack of beaver pelts tied with rawhide; soft bulging block for bales and bundles (`pillow`, vertices all over for per-vertex light; `fur=True` gives it `fur_uv` UVs for a tiling fur picture) | `museum.py::pelt_pack`, `pillow` | 0.46 × 0.34 × 0.11 (pack) | origin | — | — |
| Bear-paw snowshoe, ash frame and rawhide web | `museum.py::snowshoe` | 0.30 × 0.03 × 1.05 | wall (centre) | — | — |

### Exhibit props (`art/kit/props/exhibits.py`)

Boards, cases and period objects from The Second Copy's Galleries I to VI. The same rules: front toward −Y, **wall** pieces at y = 0. Lettering takes real strings and fits itself to the board. They are on the museum sheet above.

| Prop | Function | Placement | Moving parts | Text |
|---|---|---|---|---|
| Wall text board (heading, body, optional kicker, credit and colour band; its height follows the words, `measure=True` returns it) | `exhibits.py::board` | wall, `top` | — | `title`, `body`, `kicker`, `note` |
| Small object caption; slanted reading lectern | `exhibits.py::caption`, `lectern` | wall; origin | — | `title`, `body`, `credit` |
| Rope post with weighted foot, velvet rope that sags | `exhibits.py::rope_post`, `velvet_rope` | `x, y` / two points | — | — |
| Listening bench with handsets and a drawer; handset post | `exhibits.py::listening_bench`, `handset_post` | origin | `drawer` item | `label` |
| Field drum, forage cap, canteen, haversack, tin cup, hardtack | `exhibits.py::field_drum`, `forage_cap`, `canteen`, `haversack`, `tin_cup`, `hardtack` | origin | — | — |
| Folded letter in a period hand | `exhibits.py::folded_letter` | origin | — | `lines`, `hand` font file |
| Regimental flag, silk with fringe, hung flat | `exhibits.py::regimental_flag` | wall | — | — |
| Shallow lit wall case; causes and effects card board | `exhibits.py::wall_vitrine`, `cause_board` | wall, centre `z` | — | `titles` |
| Steamer trunk, dome-top trunk, painted emigrant chest, plank box, leather traveling bag | `exhibits.py::steamer_trunk`, `dome_trunk`, `emigrant_chest`, `plank_box`, `gladstone_bag` | origin | — | `name`, `year` on the chest |
| Spoked cart wheel; station baggage wagon | `exhibits.py::cart_wheel`, `baggage_wagon` | origin | — | `name` |
| Rock (rounded, or freshly broken for `rough` ≥ 0.3), heap of ore | `exhibits.py::rock`, `broken_rock`, `ore_heap` | origin | — | — |
| Hand specimen of rock with a photograph laid over it (`rough=0.35` for a river cobble); folded specimen card; dish of ore pellets | `exhibits.py::specimen`, `specimen_card`, `pellet_dish` | origin | — | `title`, `line` |
| Goose quill between two points (nib, tip) | `exhibits.py::quill` | two points | — | — |
| Ore car on a length of track; carbide lamp | `exhibits.py::mine_car`, `carbide_lamp` | origin | — | — |
| Pine log with a stamped end; log rack; two-man crosscut saw | `exhibits.py::pine_log`, `log_rack`, `crosscut_saw` | origin | — | `stamp` |
| Flour barrel; flour sack | `exhibits.py::flour_barrel`, `flour_sack` | origin | — | `brand` |
| Framed wall map with a picture lamp and a pin tray; brass-fronted wall drawer | `exhibits.py::pin_map`, `wall_drawer` | wall | `drawer` item | `image`, `lines`, `title` |
| Newspaper front page set in real columns | `exhibits.py::newspaper` | wall or flat | — | `title`, `motto`, `dateline`, `columns` |
| Cutaway flour mill model, five floors with line shaft, rolls, sifters and chutes | `exhibits.py::mill_model` | origin | — | `picture` (stone photograph for the walls) |
| Model of a domed state capitol with its gilded horses | `exhibits.py::capitol`, `quadriga` | origin | — | — |
| Cabinet radio with a lit dial; console television with rabbit ears | `exhibits.py::cabinet_radio`, `console_television` | origin | `dial`; `screen`, `knob` items | — |
| Bow-backed Windsor side chair; round occasional table on three snake feet | `exhibits.py::windsor_chair`, `tripod_table` | origin; the chair faces -Y | — | table `r`, `h` |
| Swivel captain's chair in oak or walnut, for a desk | `exhibits.py::captains_chair` | origin, faces -Y | — | `wood`, `seat` height |
| Broadcast microphone on a desk stand | `exhibits.py::ribbon_microphone` | origin | — | — |
| Dressed limestone block with a pitched face; mason's trowel | `exhibits.py::ashlar`, `trowel` | origin | — | `w`, `d`, `h` |
| Club chair, beanbag, floor lamp, tension-pole lamp, braided rug, shag rug, starburst clock, V-groove wall panelling | `exhibits.py::club_chair`, `beanbag`, `floor_lamp`, `pole_lamp`, `braided_rug`, `shag_rug`, `starburst_clock`, `vee_panelling` | origin; the clock and panelling on a wall | — | — |
| ON AIR lamp; broadcaster's program log board | `exhibits.py::on_air`, `program_log` | wall | `name` item | — |
| Appliqué cloth banner on a pole | `exhibits.py::cloth_banner` | wall, top `z` | — | `lines` |
| Guest book on a stand | `exhibits.py::guest_book` | origin | — | `entries` written down the pages in `hand` |
| Folding wet-floor sign; clipboard with a filled form; whiteboard with a ruled table in marker hand | `exhibits.py::wet_floor_sign`, `clipboard`, `whiteboard` | origin; origin; wall | — | `title`, `lines` / `rows`, `hand` |
| Convention delegate's desk; plate browser rack for tall glass plates; timeline bay with a date field | `exhibits.py::delegate_desk`, `plate_browser`, `timeline_bay` | origin; origin; wall | — | `date` |
| Scale-model scenery: foam-leaved tree or pine, painted figure standing or seated, rippled resin water. Trees and figures go into a `Casting`, which gathers hundreds of small parts into one mesh a finish (call `emit()` last) | `exhibits.py::Casting`, `model_tree`, `model_figure`, `resin_water` | `x, y, z` in the model | — | — |
| Ground for a painted scale model, cut to a curved shore or path with no jagged steps; a mesh lit by normals you give it | `exhibits.py::cut_sheet`, `shaded` | origin | — | — |
| Soft-edged cushion block; flat strap along a path | `exhibits.py::pillow`, `strap` | origin | — | — |

### A public building's front doors (`art/kit/props/entrance.py`)

On the same sheet. **Wall** pieces hang on a +Y wall face at y = 0. They use only finishes from `props.finishes`.

| Prop | Function | Placement | Moving parts | Text |
|---|---|---|---|---|
| Carved limestone doorway: moulded jambs, fluted pilasters, a lintel deep enough for an exit sign, an inscribed frieze under a dentilled cornice. Returns its half width and the cornice's top | `entrance.py::stone_doorway` | wall, round an opening `w` × `head` | — | `lines` |
| Big clock in a scrolled stone surround, to stand on a cornice. Returns the dial's centre height | `entrance.py::entrance_clock` | wall, ledge at z = 0 | `name`-hour and `name`-minute items, both at twelve; turn them about the dial's centre | — |
| Half-round window with a stone arch, keystone and radiating oak sash, for a hole in the wall | `entrance.py::lunette` | wall, sill at z = 0 | glass is item `sky-glass` | — |
| Bronze wall lantern with six panes and a warm lamp | `entrance.py::wall_lantern` | wall, centre z = 0 | — | — |
| Oak hall bench with panelled back, slatted arms and leather seat | `entrance.py::hall_bench` | origin, front toward −Y | — | — |
| Framed plan of a wing (a hall, six galleries, a round end) with a key; the same frame as a rack of folded guides | `entrance.py::wing_map`, `guide_rack` | wall, centre `z` | — | `galleries`, `title`, `foot` |

## Materials (`art/kit/studio.py`)

Import by name: `from studio import wood, brass, ...`. Make a new one with `material(name, hex, rough, metal, speckle=, micro=, coat=, emit=, velvet=)`; the name decides which close-up detail the game shader adds (see the shader section below).

| Var | Looks like | | Var | Looks like |
|---|---|---|---|---|
| `wood` | walnut, satin | | `ink` | dark ink |
| `ebony` | dark walnut | | `paper` | parchment |
| `oak` | light oak | | `linen` | white stock |
| `flame` | French-polished veneer | | `ivory` | ivory |
| `brass` | polished brass | | `leaf` | gold foil lettering |
| `gold` | gold leaf | | `hide` | oxhide leather |
| `aged` | patinated brass | | `green` | bottle-green leather |
| `bronze` | dark bronze | | `wallpaper` | teal grasscloth |
| `steel` | steel | | `plaster` | aged plaster |
| `iron` | cast iron | | `silk` | green velvet |
| `black` | black lacquer | | `opalescent` | glowing milk glass |
| `dark` | matte black void | | `atlas` | printed art from `materials.png` (`artUV`: carpet, chart, clipper) |

Quay-only materials, defined at the top of `quay.py`: wet boards, slate, dock green paint, hawser rope, ship white, launch blue, awning canvas, rust, lantern glass and six brick colours. Some props create their own: Bakelite, braided cord, emerald opaline, bone china, tortoiseshell, felt, cardboard.

## Modelling tools (`art/kit/studio.py`)

| Call | Makes |
|---|---|
| `box(x, y, z, w, d, h, m, b=bevel)` | bevelled block centred at x, y, z |
| `cyl(x, y, z, r, h, m, rot)` | cylinder along local Z |
| `lathe(x, y, z, [(r, z), …], m)` | turned profile (legs, finials, bases) |
| `ball(x, y, z, w, d, h, m)` | ellipsoid |
| `ring(x, y, z, r, minor, m)` | torus |
| `bar(a, b, r, m)` | rod between two points |
| `tube(points, r, m, bezier=)` | cord, wire or bent handle |
| `text(label, x, y, z, size, m, style)` | Liberation-font lettering, faces −Y |
| `plane(pos, w, h, m, uv)` | printed picture or label |
| `light(pos, power, tint, size, target)` | point or area light, baked into the light atlas |
| `with group(pos, rot, scale):` | moves everything built inside |
| `with item("name"):` | makes one movable or examinable piece the game can find by name |
| `with up_close():` | keeps full detail in the game export (or add the item name to `studio.fine` in the room's `stage.py`) |

Conventions: 1 unit = 1 m, Z up. The viewer side is −Y. Walls are modelled as the +Y wall and then rotated into place. Every `box` using a wood material draws from the shared random generator, so adding a prop changes the wood grain of everything built after it. That's harmless, but expect the export to differ.

## Live props (Three.js)

| Prop | Function | Changes during play |
|---|---|---|
| Cloth-bound volume | `kit/binding.js::boundVolume` | matching dimensions, opening boards, custom endpapers and jacket |
| Stationery envelope | `kit/binding.js::envelope` | separate pocket, backing, seams and hinged flap |
| Braided charm bracelet | `kit/beadwork.js::bracelet` | pickable alphabet beads, spacers, charm and knot with independent rotation |
| Safe door, dial, handle, bolts | `archiveProps.js::safe` | door swings, bolts retract |
| Desk calendar | `archiveCurios.js::calendar` | — |
| Cut-glass ashtray with cigar | `archiveCurios.js::ashtray` | — |
| Matchbook | `archiveCurios.js::matchbook` | — |
| Photo in silver frame | `archiveCurios.js::photo` | — |
| Letter spike with slips | `archiveCurios.js::spike` | — |
| Folded newspaper | `archiveCurios.js::newspaper` | — |
| Pocket watch | `archiveCurios.js::watch` | hands set per case |
| Binoculars | `archiveCurios.js::binoculars` | — |
| Tide table board | `archiveCurios.js::tideTable` | times repainted per case |
| Survey letter grid | `archiveSight.js::rangeBoard` | letters repainted per case |
| River, night and dawn sky, drifting mist, signal lenses, launch motion, the brazier's flames | `archiveRiver.js::riverScene` | signals, launch arrives, dawn breaks |
| Rain on glass, steam, lamp halos, dust | `archiveAtmosphere.js::atmosphere` | lamp on/off |

The nine curios are exported from `archiveCurios.js`. Each builds at the origin, `calendar(parent)` returns `{ group }`, and `watch` and `tideTable` also return `set`. Night Shift's positions are in that file's `PLACES` table. `archiveProps.js::safe(parent, hinge)` and `archiveSight.js::rangeBoard(frame, at, yaw)` take their position, with Night Shift's as the default. The river and atmosphere are written for Night Shift's window and quay.

Shared helpers for new live props are in `assets/js/kit/craft.js`:
- `canvasMap`: supersampled canvas texture;
- `softBox`: rounded box;
- `frameGeometry`;
- `lathe`;
- `contact`: soft contact shadow;
- `paperTooth` and `lines`: paper texture and fake newsprint;
- `seeded`: repeatable random numbers;
- `standard` and `printed`: material shorthands;
- `setAnisotropy`.

`archiveProps.js` keeps its own, different `canvasMap`, `standard` and `brass`, which the safe needs to look the same. Use `kit/craft.js` for new work.

Look controls for every room are in `assets/js/kit/look.js`: `bindLook` (drag, swipe and locked mouse look, where the view follows your hand) and `lookSetting` (the pause menu's Normal / Invert row). `assets/js/starter.js` shows the smallest use.

## Loading and shading (`archiveModel.js`)

`loadSet(scene, software, anisotropy, { set, textures, probe, twoSided })` reads the baked `.bin` and the textures, and returns `{ parts, uniforms, preview, meshes }`. `parts[name]` is the `THREE.Group` for each `item()` name, which is how game code moves drawers and doors.

The surface shader adds detail by material family, chosen from the material's display name: wood, leather (`leather|oxhide`), paper (`parchment|white stock|cardboard|grey board`), woven, pile (`felt|velvet`), metal (metal > 0.5), masonry (`plaster|brick|slate`) and polish (`bakelite|lacquer|china|…`). Name a new material to match a family to get that detail.

Night Shift passes the hooks in `archiveShade.js::shade()`: its zones, lamps, three reflection probes and the change from night to dawn. A new room passes `set: "assets/<room>/room.bin"` and reuses Night Shift's textures and reflection probe. Still written for Night Shift only: the window-view and river constants, and the light positions used for highlights. They do no harm in another room. `archivePack.js::packRoom({ base, page, entry, css, assets, data })` packs any room page into one offline HTML file. `verify_starter.cjs` shows it for the starter: the room's `.bin` plus `sharedAssets`, about 8 MB.

## Print and recording equipment (props/recording.py)

| Piece | Builder | Size in metres |
|---|---|---|
| Illuminated registration board | `proof_box()` | 0.64 × 0.46 × 0.087 |
| Two-track recorder | `recorder(spools=True)` | 0.62 × 0.27 × 0.56 |
| Removable reel | `reel()` | 0.242 across, centred at spindle, faces −Y |
| Studio speaker | `monitor_speaker()` | 0.235 × 0.222 × 0.388 |

The removable square-drive crank for a rolling shelf or a wind-up machine is
`winder(name)` in `assets/js/kit/crank.js`. Origin at the socket, +Z out.
