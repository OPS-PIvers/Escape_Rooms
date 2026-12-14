# Night Shift art sources

The game reads the checked-in files under `assets/archive/`. These tools are only needed when changing the set. For a list of every prop, material and tool, see [../CATALOG.md](../CATALOG.md).

## Scene and lighting

The Python modules build the office, cable gallery, landing and launch. One Blender unit is one metre. The `item` context in `studio.py` assigns a named group to each object that moves or responds to input. Changes to walls, furniture or handles should also be checked against `archiveWalk.js`, `archiveView.js` and the browser walkthrough.

The export was built on Linux with Python 3.13, bpy 5.2.5, NumPy 2.5.5, GCC with OpenMP, Embree 4 and the Liberation TrueType fonts under `/usr/share/fonts/truetype/liberation`. Install the Embree 4 development headers and library before compiling. Run from the repository root.

```sh
python3.13 -m venv /tmp/night-shift-tools
/tmp/night-shift-tools/bin/python -m pip install bpy==5.2.5 numpy==2.5.5
g++ -O3 -std=c++17 -shared -fPIC -fopenmp art/night_shift/irradiance.cpp -lembree4 -o /tmp/nightlight.so
/tmp/night-shift-tools/bin/python art/night_shift/export.py --quality 24 --lib /tmp/nightlight.so --out assets/archive/office.bin
```

The game export trims detail to keep the download small: boxes lose small bevels and round parts get fewer sides. Pieces in the `fine` set in `studio.py` keep full detail, as does anything modelled inside `with up_close():`. Add an object there if players can walk up to it or examine it.

The offline C++ pass computes occlusion and direct lighting. The alpha channel stores the desk lamp contribution independently so the lamp can switch off. The gzip stream holds a little-endian JSON header length, the padded header, typed vertex and index arrays, and an RGBA lighting atlas. Serve `office.bin` as a binary file. Leave its internal gzip stream intact for the game loader.

## Cover, reflections and editor file

```sh
/tmp/night-shift-tools/bin/python art/night_shift/render.py --cover --env --save ../Night-Shift.blend
```

Cycles renders the menu background and six small reflection probes. The packed Blender project includes a copy of the Liberation font license from `/usr/share/doc/fonts-liberation/copyright`. The editor uses static stand-ins for some moving parts. Three.js adds the working safe, survey scale, signal lenses, river and other effects at runtime.

The original generated artwork is stored as PNG. ImageMagick converts it into smaller WebP textures for the game.

```sh
for name in materials thames dawn
do
  magick "art/night_shift/$name.png" -quality 96 "assets/archive/$name.webp"
done
```

The web font licenses are beside the fonts in `assets/archive/fonts/`. The Three.js r160 license is in `assets/vendor/three-LICENSE`.

## Veneer detail

`assets/archive/wood_detail.webp` adds fine grain to every wood surface up close. It is the colour map of [ambientCG Wood051](https://ambientcg.com/view?id=Wood051) (CC0), converted to linear luminance and divided by its own tileable Gaussian blur (sigma 20 px), so it holds only fibre and pore contrast around 1.0. It is stored as greyscale scaled by 127.5, at WebP quality 80. The shader tiles it four times denser than the walnut swatch in `materials.png`.
