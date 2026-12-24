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
| `wooden.py` | timber that keeps its grain along a curve, the herringbone floor, and the lettering fonts |
| `playable.py` | everything a puzzle hides, and `build()` |

A brick is lit only at its corners, so one corner tucked behind a plate or a crate would turn the whole brick black. `on_the_wall()` in `stage.py` reads the yard's light on a flat plane just before each wall instead. If a new prop bakes with black smears, look for corners buried in its neighbour, or faces wound inside out.

`fonts/` holds outline copies of Goudy Bookletter 1911 and Special Elite, simplified so that a typed notice stays cheap, with their licences.

`LAYOUT` in `stage.py` describes the room to `art/kit/layout_check.py`, which must print `layout OK`.

## Night, dawn and the live shading

`assets/js/archiveShade.js` holds everything Night Shift adds to the shared shader in `archiveModel.js`: the lamps, the three sets of reflections, wet boards, glass, embers and the sky. One number, `day`, runs from 0 to 1 over the last half hour of the clock and is 1 when a case has no clock. It drives the office window, the light that falls through it, the quay screen, the sky over Stage 4, the river and the thin rain on the quay (`archiveRiver.js`), and the rain on the window (`archiveAtmosphere.js`). A second number, `gate`, is how far the quay door has swung: the set is baked with it shut, so its shadow on the deck and its reflection in the wet are worked out in the shader. Every soft glow round a lamp goes through `hover()` in `archiveAtmosphere.js`, which keeps it in the air before the lamp so that the metal never cuts it in a line. `window.archive.state().elapsed` can be set in the console to look at any moment of it.

**Placeholder pictures.** The office window still uses the first `thames.webp`. The shader veils its moon behind the rain cloud that hangs over the quay, takes the right bank from the quay's `dawn.webp` so that Tower Bridge doesn't show, and relights the same picture for the morning. The bricks and deck boards are flat colours with grain from the wood swatch. The night glow of the far bank's lamps, and their columns of light on the water, stand where `bankLamp()` in `archiveShade.js` says the lamps are in `dawn.webp`, so a new picture of that bank needs a new list there. Prompts for the five pictures that would replace them are in the [audit](https://claude.ai/artifact/73aGb7YWCNMAc9Eztoi79S), on the Image prompts tab:

| File | Goes in | Until then |
|---|---|---|
| `assets/archive/thames_wide.webp` | office window by night | `thames.webp`, with the quay's picture for its right bank |
| `assets/archive/thames_dawn_wide.webp` | office window at dawn | `thames.webp`, relit in the shader |
| `assets/archive/quay_brick.webp` | brick yard | modelled bricks in flat colours |
| `assets/archive/quay_planks.webp` | deck of Stage 4 | the shared wood swatch, greyed |
| `assets/archive/argosy_portrait.webp` | a portrait of the steamer | the tea clipper, captioned as the first Argosy |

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

The web font licenses are beside the fonts in `assets/archive/fonts/`. The Three.js r160 license is in `assets/vendor/three-LICENSE`.

## Veneer detail

`assets/archive/wood_detail.webp` adds fine grain to every wood surface up close. It is the colour map of [ambientCG Wood051](https://ambientcg.com/view?id=Wood051) (CC0), converted to linear luminance and divided by its own tileable Gaussian blur (sigma 20 px), so it holds only fibre and pore contrast around 1.0. It is stored as greyscale scaled by 127.5, at WebP quality 80. The shader tiles it four times denser than the walnut swatch in `materials.png`.
