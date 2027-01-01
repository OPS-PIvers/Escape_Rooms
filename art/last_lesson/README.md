# The Last Lesson art sources

The set in Pine Hollow includes Room 4, the library nook behind the bookcase, the loft above it, the boiler room under the trapdoor and the attic over the ceiling hatch. The game reads the checked-in files under `assets/lesson/`. You only need these tools to change the set. Setup and the shared tools are in [../kit/README.md](../kit/README.md), and the props and materials this room borrows are in [../CATALOG.md](../CATALOG.md).

| File | What it holds |
|---|---|
| `shared.py` | Room size, the timbers (maple, floor maple, beadboard, oak, pine, rafter), brickwork (`brickwork(headers=True)` laps whole brick ends round a corner), `straight()` for the grain of a long beam and shared materials |
| `classroom.py` | Walls, windows, platform, trapdoor and padlock, ceiling hatch and folding ladder, chimney breast, blackboard, desks, swinging bookcase, piano, globe, map case, clock, pendants |
| `nook.py` | The card catalogue, shelves, reading table, ladder, loft, trunk and the loose floorboard |
| `cellar.py` | The boiler room: rubble walls, boiler, pipes, coal bin and chute, ladder, Mr Olsen's bench, tool board, scale and pull-chain bulb, records shelving, gramophone |
| `attic.py` | The attic: roof boards, lath, gables and vents, the chimney with its three loose bricks and cavity, block and tackle, stored desks, star, dress form, initials on the collar tie |
| `catalog.py` | The shared props made for this room, for `art/kit/contact_sheet.py --room art/last_lesson` |
| `voices.py` | Makes the class's gramophone record (`assets/lesson/record.mp3`) from Kokoro voices |
| `layout.py` | Where each picture sits in the art atlas |
| `paint.py` | Draws the art atlas and the pull-down map, and crops the views out of the building from `views/` |
| `views/` | Paintings of the night outside (`schoolyard`, `treetops`, `drifts`, `moonrise`) and the Class of 1947 photograph |
| `stage.py` | Builds the whole set and holds the export rules |
| `flag_cloth.mjs` | Hangs the school flag: a small cloth simulation that writes its drape to `assets/js/lesson/flagCloth.js` (`node art/last_lesson/flag_cloth.mjs`, about a minute) |
| `land.png` | The coastlines for the map (see below) |

## Rebuild

Run from the repository root. `paint.py` needs Pillow and NumPy. The export needs the kit's Blender Python and the light baker.

```sh
python3 art/last_lesson/paint.py
/opt/escape-tools/bin/python art/kit/export.py --room art/last_lesson --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/lesson/room.bin
/opt/escape-tools/bin/python art/kit/compact.py assets/lesson/room.bin
```

`paint.py` writes `materials.png` here, and `materials.webp`, `map.webp`, the views (`yard.webp` for the east windows, `oculus.webp`, `vent-east.webp`, `vent-west.webp`, `chute.webp`) and `class1947.webp` (the photograph's close-up) in `assets/lesson/`. The game projects the schoolyard through frosted glazing in `assets/js/lesson/props.js`. The three panes share a distant field and sunrise, so the sky stays continuous as you move. The class photograph also goes into the atlas for the frame on the west wall. The kit's walnut swatch is copied into the same corner of the atlas, so `timber()` works unchanged. The export takes about five minutes at quality 24 and makes a file of about 18 MB, which `compact.py` packs to about 10 MB.

## Light

The set is baked with bounced light (`Rules.bounced`, as in the media center), so `assets/js/lesson/light.js` no longer darkens corners or adds a fill. Things to know when you change it:

- A lamp whose glass encloses its own light must be a piece of its own, listed in `casts_shadow` in `stage.py`, or it shades itself and the room goes dark.
- `switched` holds the two lights the game turns on and off: Miss Avery's desk lamp and the bulb in the boiler room. They share one channel. The shader reads it as the bulb below the floor and as the lamp above it.
- Give anything thin in front of a wall (mortar joints, piping) its own strip of geometry with its face in the open. A slab that runs on behind other pieces is lit through its hidden parts and bakes black.
- Ends let into a neighbour (chair rails, boiler hinges) are fine: `unbury` lights them from the open part of the same piece.
- `light.js::schoolDetail` draws this room's close-up surfaces: distempered plaster (family 20), field stone with worn limewash (21), lime mortar (22), glitter card (23), the boiler room's concrete floor (24), sawn pine with its own figure and knots (25), galvanised steel (26), common brick (27), broken coal (28) and ribbed knitting (29). `raking` lights the relief of stone and mortar from the bulb and the open hatch, because the renderer's bump only tilts highlights. `schoolGrain` picks the family by the material's name. The concrete's joints, cracks, coal dust, damp and patch are placed by position, so move them there if the bin, drain or ash can moves.
- In the yard (`winter.js`) the shadow map ends just past the fence. Beyond it every tree in `stand` heaps the snow round its own trunk (`drifts`) and lays its own shadow (`sunlit`), so add trees to that list and not only to the scene.

Things that move in the game have their own named group (`item()`) and are animated in `assets/js/lesson/view.js`: desk lids, the bookcase, the globe's top, the map, the catalogue drawers, the teacher's drawer, the trunk lid, the floorboard, the clock, the trapdoor and padlock, the hatch and its ladder, and the loose bricks. Collision is kept by hand in `assets/js/lesson/walk.js`. If you move furniture, wall openings, a ladder, the loft, the trapdoor, the hatch or anything in the boiler room or attic, update the boxes there too, then run both checks:

```sh
node verify_lesson_logic.mjs
node server.js &
node verify_lesson.cjs
```

## The cover

`assets/lesson/cover.webp` is a game screenshot reduced to 2016 × 1261. Take it again after a change to the set. Enter Room 4 at night, hide the HUD for the capture and use `lesson.room.teleport(-3.31, 3.21, 0, .715, -.08)`. The original capture used an 1180 × 738 viewport at device scale 2.

## The outside of the school

The school, its porch and the sleigh are one model, built in `yard/` with plain Python (no Blender) and lit with Embree. It is at true scale, in the game's own coordinates (x east, y up, z south).

| File | What it does |
|---|---|
| `yard/school.py` | The building: siding, windows, porch, belfry, wings, chimney, icicles and the snow lying on it |
| `yard/sleigh.py` | Mr Olsen's cutter |
| `yard/bake.py` | Builds both, lights them and writes `assets/lesson/school/` |
| `yard/ground.cjs` | Fetches the yard's snow, fence, trees, sky and sun from the game, so the baker can light the school with them |
| `yard/surfaces.py` | Fits the photographed surfaces to the game |
| `../kit/joinery.py` | Modelling tools: boards with eased edges, mouldings, mitres, turned posts, lying snow |
| `../kit/daylight.cpp` | The light baker for outdoors: sky, light thrown back by snow and walls, and lamplight |

After a change to the model, or to the ground, the fence or the trees in `winter.js`:

```sh
node server.js &
node art/last_lesson/yard/ground.cjs /tmp/yard.json
/opt/escape-tools/bin/python art/last_lesson/yard/bake.py /tmp/yard.json --rays 48   # a look, about 80 seconds
/opt/escape-tools/bin/python art/last_lesson/yard/bake.py /tmp/yard.json             # the real one, about 8 minutes
```

- The chart holds only indirect light. The sun is live (`outdoors.js::softened`): its shadows are crisp near the thing that casts them and soften with distance. Its direction is `SUN` in `outdoors.js`, and it has to match the bright part of the sky picture.
- Keep the wall at z = 6, the porch posts, the steps, the windows and the fence where they are: `walk.js`, the picking and the picture behind the glass all depend on them.
- The shadow map leans (`outdoors.js::frameSun`) so that level lines on the school's front run along its rows. Without that the porch beam casts a saw's edge.
- Through the front windows you see Room 4 itself: `indoors.js` draws the real room over the part of the screen the glass fills, and the panes show that picture. It is drawn again only when the eye moves. The wings, and slow computers, use the stills in `panes.webp` instead: five square views of Room 4 at night from (3.45, 1.35, 0), 90 degrees each. West fills the left half, north and south are at the top right, up and down below them. Take them again after a change to the room.
- Two pieces must never have faces in the same plane where both can be seen, or they shimmer as the player walks: use one `timber` for a post or a beam, stop a board at the next one, or mitre them.
- Every surface of the school is drawn with a polygon offset that grows with its slope (`schoolhouse.js`). Without it the sides of deck boards and shingles, seen edge on, show as hairlines through the snow lying on them.
- The lapped siding is a finish of its own (`lap`), and casts no live shadow. The line under each board is finer than the shadow map and, from the yard, finer than a pixel, so the shader works out how much of it each pixel holds (`LAPPED` in `schoolhouse.js`). `clapboard()` in `school.py` tells it how far up its board each point is.
- `ground.jpg`, the light on the yard's snow, is kept as a JPEG at high quality. Packed harder, its squares show as smears beside the sleigh's runners. The grain of the snow at your feet comes from the same photographed crust as the snow on the roofs (`CRUST` in `outdoors.js`).
- The window glass has its own small shader, which reads the sun's shadow map to light the roller shades behind it (`sunned` in `windows.js`).
- The photograph of old paint is a pace and a half wide. `strewn` in `schoolhouse.js` starts it from a new place every couple of feet and turns every other stretch end for end, so that you never see the same flake twice.
- The lantern has no shadow map either: `LANTERN` in `outdoors.js` keeps its light off whatever is under the sleigh's floor. Move the sleigh or the lantern and its numbers change too.
- The paint, wood, stone, brick, beadboard and snow are photographs of real surfaces from [Poly Haven](https://polyhaven.com), all CC0 (public domain): `green_rough_planks`, `wood_planks_grey`, `red_brick`, `white_planks_clean` and `snow_02` by Rob Tuytel, and `stone_wall_04` by Amal Kumar. To fit them again, download each one's Diffuse, nor_gl and Rough maps at 2K into a folder and run `python3 art/last_lesson/yard/surfaces.py <folder>`. It also lays each relief level: the paint and snow scans were taken at a tilt of 8 degrees, which turned a door rail cream in the sun beside a green stile.

## Live art

The classroom uses the repository’s shared Three.js kit. New geometry, lighting and canvas artwork are built in `assets/js/lesson/`. Rebuilding the Blender scene leaves those files in place.

- `supper.js` holds the farewell program and the teacher’s remarks. `chalk.js` paints the board, including the child’s question that appears by flashlight. `schoolwork.js` prints the remarks on the desk.
- `light.js`, `schoolwork.js`, `atmosphere.js` and `shades.js` provide school-specific reflections, moving shade shadows, maple lids, writing surfaces, suspended chalk and a projection screen.
- `relics.js`, `viewer.js`, `satchel.js`, `cloakroom.js`, `trunk.js`, `globe.js`, `keyboard.js` and `rig.js` provide the objects used by the investigations and their close-ups. The inspection views share one renderer.
- `winter.js`, `windows.js`, `indoors.js`, `schoolhouse.js`, `sleigh.js` and `yard.js` put the snowy exterior together when a player goes outside, and `outdoors.js` lights it. Room 4 and the front hall are in the gable, and a wing of classrooms runs out on either side.
- `joinery.js` makes varnished wood for live props (the sleigh's bell and lamp): cut a piece with `sawn`, `steamed` or `spindle` so the grain runs along it at true size, then give it a `joinery(grain, tint)` material. `grains.js` is the shader noise that the yard, the wood and the tin share.
- The yard's trees are flat pictures, 792 pixels tall in `spruce.webp` and 576 in `spruce_2.webp`. They stay sharp while the nearest place a player can stand is at least 0.72 of the tree's height away (1.02 for the second sheet), which `winter.js` sees to for all but the five placed by hand.
- `morning.jpg` covers half of the horizon. `winter.js` (`lay`) fills the rest with parts of it turned back to front and at the same scale, with soft joins, so that there is one sunrise and one farm. Where a part meets the picture's dark left edge it is shaded to match (`dim`), and its trees are laid across the join whole (`trees`). The sky is joined by itself (`sky` is how far down it reaches), so that no cloud is seen twice.
- `tracks.js` holds the way in through the snow: the line of the runners, the pony's hoofprints between them, and where Mr Olsen led her out again. Each print is a point in a list; the ground takes its hollow from there and the shader its outline.
- Those tree pictures were taken under an even sky. `winter.js` lights them where they stand: each counts as a cone in the low sun, gold on the side that faces it and blue in its own shade. The shadows of the nearest five are worked out for each pixel (`OUTLINES`), those of the rest at the corners of the ground's triangles.
- Shaders that read `family` or `footprint` need `#ifndef LOW_POWER` round them. Computers without a graphics chip run without both, and only the `verify_*` scripts show the mistake.
- The additional image assets `proofs.webp`, `friends.webp`, `farewell.webp`, `maple.webp`, `morning.jpg`, `spruce.webp`, `spruce_2.webp` and `sky/back.jpg` were generated for this mission. The first WebP of `morning` had squares of slightly different blue all over its sky, so its sky was smoothed where it differed by less than two levels in 255 and it is kept as a JPEG, which holds a plain sky better. The photography strip and drawings are 2 × 2 sheets. Keep the frame order in sync across the viewer, notebook and projection.
- [IMAGES.md](IMAGES.md) keeps the prompts of the pictures made for this room. None is needed. `sky/` joins the horizon and prepares the second sheet of trees.

See [the classroom guide](../../CLASSROOM.md) for browser, assignment and offline checks.

## Map data

`land.png` is the GLOBE 1 km land mask, reduced to 4096 × 2048: equirectangular, north up, 180° W on the left. GLOBE is from NOAA's National Centers for Environmental Information and is in the public domain. The mask was read through the `global-land-mask` Python package (MIT licence). The map's lettering, grid and colours are drawn by `paint.py`.
