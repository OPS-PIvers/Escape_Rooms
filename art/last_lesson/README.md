# The Last Lesson art sources

Pine Hollow School: the classroom, the library nook behind the bookcase, the loft above it, the boiler room under the trapdoor and the attic over the ceiling hatch. The game reads the checked-in files under `assets/lesson/`. You only need these tools to change the set. Setup and the shared tools are in [../kit/README.md](../kit/README.md), and the props and materials this room borrows are in [../CATALOG.md](../CATALOG.md).

| File | What it holds |
|---|---|
| `shared.py` | Room size, the timbers (maple, floor maple, beadboard, oak, pine, rafter), brickwork and shared materials |
| `classroom.py` | Walls, windows, platform, trapdoor and padlock, ceiling hatch and folding ladder, chimney breast, blackboard, desks, piano, globe, map case, clock, pendants |
| `nook.py` | The swinging bookcase, catalogue, reading table, ladder, loft, trunk and the loose floorboard |
| `cellar.py` | The boiler room: boiler, pipes, coal bin and chute, iron ladder, Mr Olsen's bench and scale, records shelving, gramophone |
| `attic.py` | The attic: roof, gables and vents, the chimney with its loose bricks and cavity, block and tackle, stored desks, star, dress form, initials on the collar tie |
| `layout.py` | Where each picture sits in the art atlas |
| `paint.py` | Draws the art atlas and the pull-down map, and crops the views out of the building from `views/` |
| `views/` | Paintings of the night outside (`schoolyard`, `treetops`, `drifts`, `moonrise`) and the Class of 1947 photograph |
| `stage.py` | Builds the whole set and holds the export rules |
| `land.png` | The coastlines for the map (see below) |

## Rebuild

Run from the repository root. `paint.py` needs Pillow and NumPy. The export needs the kit's Blender Python and the light baker.

```sh
python3 art/last_lesson/paint.py
/tmp/night-shift-tools/bin/python art/kit/export.py --room art/last_lesson --quality 24 --lib /tmp/nightlight.so --out assets/lesson/room.bin
```

`paint.py` writes `materials.png` here, and `materials.webp`, `map.webp`, the views (`yard.webp` for the east windows, `oculus.webp`, `vent-east.webp`, `vent-west.webp`, `chute.webp`) and `class1947.webp` (the photograph's close-up) in `assets/lesson/`. The game draws each view on a flat pane just behind its window, in `assets/js/lesson/props.js`. The class photograph also goes into the atlas for the frame on the west wall. The kit's walnut swatch is copied into the same corner of the atlas, so `timber()` works unchanged. The export takes a few minutes at quality 24 and makes a file of about 4–5 MB.

Things that move in the game have their own named group (`item()`) and are animated in `assets/js/lesson/view.js`: desk lids, the bookcase, the globe's top, the map, the catalogue drawers, the teacher's drawer, the trunk lid, the floorboard, the clock, the trapdoor and padlock, the hatch and its ladder, and the loose bricks. Collision is kept by hand in `assets/js/lesson/walk.js`. If you move furniture, wall openings, a ladder, the loft, the trapdoor, the hatch or anything in the boiler room or attic, update the boxes there too, then run both checks:

```sh
node verify_lesson_logic.mjs
node server.js &
node verify_lesson.cjs
```

## The cover

`assets/lesson/cover.webp` is a game screenshot at 2304 × 1440 (a 1152 × 720 view at device scale 2), taken from the south-west corner: `lesson.room.teleport(-3.6, 3.2, 0, 0.62, -0.02)` with the interface hidden.

## Map data

`land.png` is the GLOBE 1 km land mask, reduced to 4096 × 2048: equirectangular, north up, 180° W on the left. GLOBE is from NOAA's National Centers for Environmental Information and is in the public domain. The mask was read through the `global-land-mask` Python package (MIT licence). The map's lettering, grid and colours are drawn by `paint.py`.
