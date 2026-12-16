# Night Shift art sources

The game reads the checked-in files under `assets/archive/`. These tools are only needed when changing the set. For a list of every prop, material and tool, see [../CATALOG.md](../CATALOG.md).

## Scene and lighting

The Python modules build the office, cable gallery, landing and launch. One Blender unit is one metre. The `item` context in `art/kit/studio.py` assigns a named group to each object that moves or responds to input. Changes to walls, furniture or handles should also be checked against `archiveWalk.js`, `archiveView.js` and the browser walkthrough.

Setup and the shared tools are described in [../kit/README.md](../kit/README.md). `stage.py` assembles the set and holds Night Shift's export rules. `catalog.py` lists the props for the contact sheet. Run from the repository root:

```sh
/opt/escape-tools/bin/python art/kit/export.py --room art/night_shift --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/archive/office.bin
```

The game export trims detail to keep the download small: boxes lose small bevels and round parts get fewer sides. Pieces in the `fine` set in `stage.py` keep full detail, as does anything modelled inside `with up_close():`. Add an object there if players can walk up to it or examine it.

The offline C++ pass computes occlusion and direct lighting. The alpha channel stores the desk lamp contribution independently so the lamp can switch off. The gzip stream holds a little-endian JSON header length, the padded header, typed vertex and index arrays, and an RGBA lighting atlas. Serve `office.bin` as a binary file. Leave its internal gzip stream intact for the game loader.

## Cover, reflections and editor file

```sh
/opt/escape-tools/bin/python art/night_shift/render.py --cover --env --save ../Night-Shift.blend
```

Cycles renders the menu background and six small reflection probes. The packed Blender project includes a copy of the Liberation font license from `/usr/share/doc/fonts-liberation/copyright`. The editor uses static stand-ins for some moving parts. Three.js adds the working safe, survey scale, signal lenses, river and other effects at runtime.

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
