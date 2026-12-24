# Night Shift art sources

The game reads the checked-in files under `assets/archive/`. These tools are only needed when changing the set. For a list of every prop, material and tool, see [../CATALOG.md](../CATALOG.md).

## Scene and lighting

The Python modules build the office, cable gallery, landing and launch. One Blender unit is one metre. The `item` context in `art/kit/studio.py` assigns a named group to each object that moves or responds to input. Changes to walls, furniture or handles should also be checked against `archiveWalk.js`, `archiveView.js` and the browser walkthrough.

Setup and the shared tools are described in [../kit/README.md](../kit/README.md). `stage.py` assembles the set and holds Night Shift's export rules. `catalog.py` lists the props for the contact sheet. Run from the repository root:

```sh
/opt/escape-tools/bin/python art/kit/export.py --room art/night_shift --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/archive/office.bin
```

The game export trims detail to keep the download small: boxes lose small bevels and round parts get fewer sides. Pieces in the `fine` set in `stage.py` keep full detail, as does anything modelled inside `with up_close():`. Add an object there if players can walk up to it or examine it.

The offline C++ pass traces direct light, contact shading and several bounces (`bounced = True` in `stage.py`). The result has two channels: colour for the light that always stands, and alpha for the light the game turns up and down on its own. `SWITCHED` in `stage.py` lists the pieces whose lamps go into alpha:

| Place | Always standing | Switched |
|---|---|---|
| Office | sconces, chandelier, window | the desk lamp |
| Corridor | globes and board lamps | dawn through the quay screen (`daybreak`) |
| Stage 4 | the sky, printed down until morning | lanterns (`pier`) and the watchman's fire (`brazier`) |

The gzip stream holds a little-endian JSON header length, the padded header, typed vertex and index arrays, and an RGBA lighting atlas. Serve `office.bin` as a binary file. Leave its internal gzip stream intact for the game loader.

| Module | What it builds |
|---|---|
| `room.py`, `desk.py`, `hall.py`, `records.py`, `vault.py`, `telephone.py` | the office, wall by wall |
| `passage.py` | the corridor, its boards and the quay screen |
| `landing.py`, `quay.py`, `launch.py` | Stage 4: brick yard, deck, freight, brazier, signals, bell and the launch |
| `pictured.py` | cuts the brick and plank pictures up, one to each brick and board |
| `wooden.py` | timber that keeps its grain along a curve, the herringbone floor, and the lettering fonts |
| `playable.py` | everything a puzzle hides, and `build()` |

A brick is lit only at its corners, so one corner tucked behind a plate or a crate would turn the whole brick black. `on_the_wall()` in `stage.py` reads the yard's light on a flat plane just before each wall instead. If a new prop bakes with black smears, look for corners buried in its neighbour, or faces wound inside out. The mortar behind them has a corner at every joint and reads its light on that same plane, so the two always match.

`fonts/` holds outline copies of Goudy Bookletter 1911 and Special Elite, simplified so that a typed notice stays cheap, with their licences.

`LAYOUT` in `stage.py` describes the room to `art/kit/layout_check.py`, which must print `layout OK`.

## Night, dawn and the live shading

`assets/js/archiveShade.js` holds everything Night Shift adds to the shared shader in `archiveModel.js`: the lamps, the three sets of reflections, wet boards, glass, embers and the sky. One number, `day`, runs from 0 to 1 over the last half hour of the clock and is 1 when a case has no clock. It drives the office window, the light that falls through it, the quay screen, the sky over Stage 4, the river and the thin rain on the quay (`archiveRiver.js`), and the rain on the window (`archiveAtmosphere.js`). A second number, `gate`, is how far the quay door has swung: the set is baked with it shut, so its shadow on the deck and its reflection in the wet are worked out in the shader. Every soft glow round a lamp goes through `hover()` in `archiveAtmosphere.js`, which keeps it in the air before the lamp so that the metal never cuts it in a line. `window.archive.state().elapsed` can be set in the console to look at any moment of it.

**The set's own pictures.** Five pictures belong to this room alone. `PHOTOGRAPHS` in `archiveShade.js` loads four of them and `loadSet`'s `thames` slot the fifth, and `archivePack.js` puts all five in the offline file.

| File | Where it shows | How it is used |
|---|---|---|
| `thames_wide.webp`, `thames_dawn_wide.webp` | the office window, by night and at dawn | `harbourView()` lays them out flat, 80 degrees wide, and fades from one to the other by `day` |
| `quay_brick.webp` | brick yard | every modelled brick shows one pictured brick, picked in `pictured.py` |
| `quay_planks.webp` | deck of Stage 4 | every board shows one pictured plank from end to end, nails and all |
| `argosy_portrait.webp` | the painting over the safe | whole |

- The two window pictures line up to the pixel. A new one must too, or the ship will slide as the hour turns. `harbourPicture()` in `archiveShade.js` knows where things stand in them, so a new pair needs new numbers there:
  - Two blocks are too modern for 1936. The one behind the left-hand shed gives way to the sky on either side of it, down to the line of the roof. The one at the end of the warehouses is lost in the mist.
  - The frame cuts through a shed at each edge. The picture turns back at the ridge to finish the gable, and past that the river runs on into mist: `skyOn()` keeps the colours of that end of the sky and takes its clouds from the quiet upper left, and `carriedOn()` does the water.
  - `unfilm()` runs the tone curve backward, so the pictures look as they do in a viewer.
- `pictured.py` holds the plan of the brick and plank sheets: where each brick and plank lies, and which bricks are red, dark, pale or bloomed. A new sheet needs a new plan. The picture nearly repeats after every six courses, so two bricks count as twins if their places match that way. Twins lie as far apart as the load allows, never side by side, half the bricks are mirrored, and the finishes in `landing.py` tone them (sooty, tarred, pale).
- The night glow of the far bank's lamps seen from Stage 4, and their columns of light on the water, stand where `bankLamp()` in `archiveShade.js` says the lamps are in `dawn.webp`. A new picture of that bank needs a new list there.
- `thames.webp`, the first view from the window, is now used only by rooms that have no view of their own, such as the starter.

## Cover, reflections and editor file

```sh
/opt/escape-tools/bin/python art/night_shift/render.py --cover --env --save ../Night-Shift.blend
```

Cycles renders the menu background and eighteen small reflection pictures: six each from the middle of the office, the corridor (`hall-`) and Stage 4 (`quay-`, with a clear sky so the live one shows). They are taken by night. Run it again after moving anything large. The packed Blender project includes a copy of the Liberation font license from `/usr/share/doc/fonts-liberation/copyright`. The editor uses static stand-ins for some moving parts. Three.js adds the working safe, survey scale, signal lenses, river and other effects at runtime.

The original generated artwork is stored as PNG (`materials.png` is in `art/kit/`). ImageMagick converts it into smaller WebP textures for the game.

```sh
magick art/kit/materials.png -quality 96 assets/archive/materials.webp
for name in thames dawn
do
  magick "art/night_shift/$name.png" -quality 96 "assets/archive/$name.webp"
done
```

The five pictures above came as full-size JPEGs and are kept only as WebP: resized to 2048 pixels wide (the planks to 1536), and the brick sheet cropped to its left-hand 1096 pixels, because its right half repeats the left.

The web font licenses are beside the fonts in `assets/archive/fonts/`. The Three.js r160 license is in `assets/vendor/three-LICENSE`.

## Veneer detail

`assets/archive/wood_detail.webp` adds fine grain to every wood surface up close. It is the colour map of [ambientCG Wood051](https://ambientcg.com/view?id=Wood051) (CC0), converted to linear luminance and divided by its own tileable Gaussian blur (sigma 20 px), so it holds only fibre and pore contrast around 1.0. It is stored as greyscale scaled by 127.5, at WebP quality 80. The shader tiles it four times denser than the walnut swatch in `materials.png`.
