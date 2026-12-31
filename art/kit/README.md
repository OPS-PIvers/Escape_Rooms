# Baked-room kit

These are the shared tools behind Night Shift's set, and any later room built the same way. A room is modelled in Blender Python, the lighting is baked offline, and the result is exported to one binary that `assets/js/archiveModel.js::loadSet` draws with the game's surface shader.

| File | What it does |
|---|---|
| `studio.py` | Modelling tools (`box`, `cyl`, `lathe`, `text`, `light`, `group`, `item`, …) and the shared materials |
| `materials.png` | Wood swatch and printed art used by the materials. The game loads the WebP copy, `assets/archive/materials.webp` |
| `rules.py` | Default export rules. A room overrides them in its `stage.py` |
| `export.py` | Builds a room, bakes its light and writes the `.bin` |
| `irradiance.cpp` | The Embree light baker that `export.py` calls |
| `joinery.py`, `daylight.cpp` | Modelling tools and light baker for a building seen from outside in daylight, without Blender. The Last Lesson's school uses them ([its notes](../last_lesson/README.md#the-outside-of-the-school)) |
| `compact.py` | Optional last step: stores a finished `.bin` in under half the bytes. `loadSet` gives back the same arrays. (The media center packs with its own, `art/media_center/compact.py`) |
| `grounds.py` | Optional, between `export.py` and `compact.py`: finds the footprint of everything that stands on the floor or lies on a table, for a room that draws a fine contact line under each (the media center does) |
| `coplanar.py` | Lists faces of an exported room that share a plane and overlap (they flicker in the game) |
| `inside_out.py` | Lists solids whose faces point inward: the game doesn't draw them, though Blender's previews do |
| `contact_sheet.py` | Renders a thumbnail of each prop in a room's `catalog.py` |

[../CATALOG.md](../CATALOG.md) lists every prop and material. Start there.

## Setup

These tools run on Linux with Python 3.13, bpy 5.2.5, NumPy 2.5.5, Pillow, GCC with OpenMP, Embree 4 (development headers and library) and the Liberation TrueType fonts under `/usr/share/fonts/truetype/liberation`. Run every command from the repository root.

```sh
bash tools/setup_tools.sh
```

It checks the venv in `/opt/escape-tools` (or `$ESCAPE_TOOLS`), installs anything missing and builds the light bakers `/opt/escape-tools/nightlight.so` and `daylight.so`, rebuilding either whenever its source is newer. `export.py` uses that baker by default.

**Cloud sessions.** The project's cloud environment pre-installs the venv and Embree with this setup script, so a session only needs the few-second baker build:

```sh
#!/bin/bash
apt-get update -qq && apt-get install -y -qq libembree-dev || true &
( uv python install 3.13 && uv venv --python 3.13 /opt/escape-tools \
  && uv pip install --python /opt/escape-tools/bin/python bpy==5.2.5 numpy==2.5.5 pillow ) || true &
wait
exit 0
```

with the environment variables `CHROMIUM_PATH=/usr/bin/google-chrome`, `BASH_DEFAULT_TIMEOUT_MS=600000` and `BASH_MAX_TIMEOUT_MS=1800000`. The browser checks and `tools/room_shots.cjs` launch `$CHROMIUM_PATH`, or Playwright's own Chromium when it is unset.

## A room folder

`art/starter/` is a complete small example to copy: a study built only from catalog props, about 100 lines. It is exported to `assets/starter/room.bin` and shown by `starter.html`.

Each room has its own folder under `art/` with:

- **`stage.py`**: must define `build(portable=True)`, which models the whole room. It should start with `sys.path.insert(0, str(HERE.parent / "kit"))`, and add its own folder to `studio.FOLDERS` if it has textures. It may also:
  - add item names to `studio.fine` to keep full detail on things the player can examine;
  - set `RULES` to a subclass of `rules.Rules`.
- **`catalog.py`** (optional): `PROPS = [(label, builder[, view])]` for the contact sheet.

Export and contact sheet:

```sh
/opt/escape-tools/bin/python art/kit/export.py --room art/<room> --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/<room>/room.bin
/opt/escape-tools/bin/python art/kit/contact_sheet.py --room art/<room> --out art/catalog
```

`--quality` sets the baking samples, from 1 to 64 (with `bounced`, lights over 1.8 m across, such as windows, get four times as many). Use 8 while working and 24 for the final export. A room with bounced light takes several minutes at 24, so run it in the background.

`--draft` is for looking at a change while you work: light charts at about a third of the detail, 4 samples and two short bounces. The media center takes about 3 minutes with it. Shapes, colours and the fall of the light are right; soft shadows are coarse. The file is marked as a draft, and `verify_room_files.mjs` fails while one is in `assets/`. Pack it with the room's usual step (`compact.py`) before opening the page.

## Browser page and offline file

`starter.html` and `assets/js/starter.js` show the minimum: `loadSet(scene, software, anisotropy, { set: "assets/<room>/room.bin" })`, a camera and a render loop. `assets/js/archivePack.js::packRoom` turns such a page into one HTML file that opens from disk with no network. `verify_starter.cjs` checks both for the starter (run `node server.js` first).

## Export rules

`rules.Rules` holds the defaults. Override any of these in `stage.py`:

| Rule | Default | Night Shift uses it for |
|---|---|---|
| `kinds` | `{"Art": 2}` | the river view through the window (kind 3) |
| `emissive` | every glowing material is kind 4 | the lamp shade, bulbs and frosted glass, each with its own kind |
| `switched` | `{"lamp"}` | lights inside the `lamp` item turn off with the desk lamp |
| `skipped` | `{"Glazing"}` | glass the shader draws itself |
| `zoned` | `{"building"}` | large pieces split into 2.5 m blocks so off-screen parts aren't drawn |
| `in_preview` | drop small trim | what stays visible while moving on slow devices |
| `charted`, `density` | chart every large flat face at 61 texels/m | drawers and moving papers get vertex light only |
| `casts_shadow` | everything | letters and lids that move aside don't leave a dark patch |
| `probes` | none | drawers are lit where they open to, not where they sit closed |
| `moved_charts` | none | (media center) lights the charts of the named items at their `probes` position too |
| `merge_finishes` | `False` | (media center) `True` exports finishes that look the same as one, which frees room under the 256-finish limit |
| `finest` | `0.0` | (media center, 0.05 mm) metres. No position is stored finer than this, so a room of many small pieces packs smaller |
| `settle_tint` | `False` | (media center) `True` evens out a tint that wavers by one step in 255 on the light charts, about a seventh of their packed size |
| `stitch` | `0` (off) | (media center) metres over which two light charts that meet on one flat wall are brought to the same light, so no line shows at the join |
| `contact` | 0 | (The Second Copy, with `bounced`) how much a surface darkens within 15 cm of what stands on it |
| `density_on` | `density` | (The Second Copy) gives one finish of a piece more light texels than the rest, such as wainscot rails |
| `smallest_chart()` | 0.018 | (The Last Lesson) square metres. Flat faces smaller than this get light at their corners only |
| `softness` | 0 | (media center, Afterlight) metres of blur for charts on a large plain upright face |
| `soft_overhead` | `False` | (Afterlight) `True` applies `softness` to faces that look down too, such as a ceiling lit from the walls |
| `softness_below` | 0 | the same for faces that look down, such as a ceiling lit from the windows |
| `stands_free` | `False` | (media center) `True` for softened panels that end at their own edges: the light is spread right up to them. A wall that runs on into the next chart keeps its rim as traced |
| `softness_top` | 0 | the same for round and oval table tops (`table_top`) |
| `softness_points` | 0 | (media center) metres of blur for light held at points, so a shadow across a cushion has no teeth |
| `longest_edge` | 0 | (media center) adds light points inside big faces that get no chart, so upholstery isn't lit from its darkest corners alone |
| `thin` | False | (media center) rods finer than a light sample take light but cast none, so a row of wire stools doesn't smudge the floor |
| `dither` | `False` | (Afterlight) `True` scatters the rounding of softened charts, so a slow gradient doesn't step from one 8-bit level to the next |
| `buried` | 0 | (Afterlight) chart samples that see less than this share of open space take their light from beside them, so nothing small wears a ragged dark hem. For rooms without `bounced`. The covering object must be closed, with nothing poking into its inside |
| `unbury` | `False` | lights the corners of a part that sit inside its neighbour from an open spot along the part, so rails and stretchers don't fade to black at their joints. Needs `bounced`. `True` (The Last Lesson) slides along the corner's longest edge; `"every edge"` (The Second Copy) tries all of its edges and takes the nearest open point, for parts sunk along a whole side, such as a pilaster in its pedestal. Slower |
| `touch_up_charts(at, light)` | not defined | (The Last Lesson) Called once after the baking, with every light-chart sample's place and normal (N × 6) and its light (N × 4, 0 to 255). Change `light` in place. The room uses it to even out faint smudges on the attic's end walls |
| `touch_up` | none | brightens papers in the drawer and the telephone dial |
| `touch_up_switched` | none | the same for the lamps the game turns up and down: softens the crates' shadow on the quay |
| `bounced`, `print_image`, `sends_back()`, `haze` | `False` | (media center) `True` traces four real bounces from the room's own colours instead of `fill` and `occlusion`; `print_image` gives the colours of printed surfaces, `sends_back()` corrects a finish the game shader draws lighter or darker, `haze` is the least light anything gets |
| `fill` | Night Shift's warm bounce | the colour light picks up from the room's own walls and floor (the media center uses a cool daylight fill) |

Large flat faces get a light chart by themselves. A curved or rough surface built as a lattice of quads (a field stone, a saw blade) can have one too: name its first `nx * ny` faces row by row and set `obj["gridded"] = (nx, ny, texels per metre)` on the object. A fourth number spreads its light over that many metres, as `softness` does for the large faces; a fifth takes the light at its edges from that many metres inside them, for a wall that runs a few millimetres into the next one. Shadows then keep their edges across it instead of smearing from vertex to vertex. `boiler_room._stone` is the example.

Two switches in the modelling code cut an export's size. A room's `stage.py` sets them after importing the kit: `studio.soft_edges = 0.0031` gives bevels up to 3 mm one facet, shaded round from the faces beside it (24 points a box in place of 216), and `props.books.page_tops_only = True` leaves the four slivers round each shelved book's page edges out.

## Shared props and layout checks

`art/kit/props/` is the shared prop library every room builds from: `books`, `shelving`, `seating`, `tables`, `electronics`, `decor`, `doors` and `finishes` (materials, made on first use so a room only pays for what it uses). Pictures a room paints itself (book spines, fabric prints, posters) are registered with `props/art.py`. Soft furniture is built with `upholstery` (stuffed covers, cushions and sewn cords). Reuse or upgrade a piece here before modelling one in a room folder.

Each piece calls `studio.mark()` to say what it is: `seat`, `table`, `screen`, `door`, `furniture`. `art/kit/layout_check.py --room art/<room> [--map plan.png]` reads those marks and fails on overlaps, things through walls, floors or ceilings, seats that don't face a table or screen, book displays (`display`) whose fronts don't open onto clear floor, doors that don't fit or swing wrong, and walkways under 0.9 m. Rooms on several levels list them, and the stairs, ladders and hatches between them, as `levels` and `links` (see the script's docstring and `art/last_lesson/stage.py`). Configure it with `LAYOUT` in the room's `stage.py` (see `art/media_center/stage.py`).

`tools/room_shots.cjs` renders a room from the fixed poses in `tools/shots.json` for visual review. It draws every pose at the same moment of a fixed clock, so the same room gives the same pictures. `node tools/shots_diff.mjs <room>` takes them before and after your branch's changes and lists the ones that differ, side by side. The whole loop is in `.claude/skills/verify-room/SKILL.md`.

## Checking a refactor

Start with the quick proof. It models every room from the old and the new sources and compares all the parts, with no bake:

```sh
/opt/escape-tools/bin/python art/kit/fingerprint.py
```

It can't see the export rules or the light baker. For changes to those, bake Night Shift twice on the same machine, from the commit you started at (`git worktree add /tmp/base origin/main`) and with your change, and compare the files:

```sh
/opt/escape-tools/bin/python art/kit/export.py --room art/night_shift --quality 24 --lib /opt/escape-tools/nightlight.so --out /tmp/new.bin
cmp /tmp/old.bin /tmp/new.bin && echo identical
```

Don't compare with the committed `assets/archive/office.bin`. On Dec 29, 2026 unchanged code no longer reproduced it in the cloud environment: same shapes and size, slightly different light. Two bakes on one machine do match to the byte.

All wood boxes draw from one shared random generator, so adding, removing or reordering any `box` changes the wood grain of everything built after it. Keep call order unchanged when moving code.
