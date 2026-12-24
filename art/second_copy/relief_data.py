"""Gathers the measurements the Three Waters table is modelled from into
data/minnesota.json.gz, which relief.py reads. Run it only to change what the
model covers; it downloads about 60 MB, all in the public domain:

- heights: ETOPO 2022, 30 arc-seconds, NOAA National Centers for
  Environmental Information, https://doi.org/10.25921/fd45-gt74 (from the
  ERDDAP server at NOAA's Pacific Islands Fisheries Science Center);
- lakes, rivers and the state's border: Natural Earth, 1:10 million,
  https://www.naturalearthdata.com.

    python3 art/second_copy/relief_data.py [folder for the downloads]
"""

import gzip
import json
import struct
import sys
import urllib.request
from math import hypot
from pathlib import Path

OUT = Path(__file__).resolve().parent / "data" / "minnesota.json.gz"
# The bed, and a little past it.
WEST, EAST, SOUTH, NORTH = -98.0, -88.8, 43.15, 49.65
ETOPO = f"https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_30s.nc?z[({SOUTH}):1:({NORTH})][({WEST + 360}):1:({EAST + 360})]"
EARTH = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/%s.geojson"

LAKES = {
    "ne_10m_lakes": ["Lake of the Woods", "Rainy Lake", "Leech Lake", "Mille Lacs Lake", "Lower Red Lake", "Upper Red Lake", "Cass Lake", "Lake Winnibigoshish", "Lake Traverse", "Lake Superior", "Lac des Mille Lacs"],
    "ne_10m_lakes_north_america": ["Otter Tail Lake", "Pokegama Lake", "Lower Whitefish Lake", "Pelican Lake", "Gull Lake", "Basswood Lake", "Vermilion Lake", "Lac la Croix", "Lake Chippewa", "Eagle Lake", "Dog Lake"],
}
RIVERS = {
    "ne_10m_rivers_lake_centerlines": ["Mississippi", "Rainy", "Red", "Minnesota", "St. Croix", "Des Moines", "James", "Cedar", "Wisconsin", "Namekagon"],
    "ne_10m_rivers_north_america": ["Little Fork", "Sturgeon", "Vermilion", "North Fork Crow", "Crow", "Zumbro", "Middle Fork Zumbro", "Saint Louis", "Otter Tail", "Red Lake", "Roseau", "Big Sioux", "Chippewa", "Red Cedar", "Flambeau", "Black", "Sheyenne", "Pigeon"],
}


def fetch(folder, name, url):
    path = folder / name
    if not path.exists():
        with urllib.request.urlopen(url) as r:
            path.write_bytes(r.read())
    return path


def heights(path):
    """The one float variable of a classic netCDF file, south to north."""
    b = path.read_bytes()
    p = 4

    def num():
        nonlocal p
        p += 4
        return struct.unpack(">i", b[p - 4 : p])[0]

    def name():
        nonlocal p
        n = num()
        p += (n + 3) // 4 * 4
        return b[p - (n + 3) // 4 * 4 :][:n].decode("latin-1")

    def notes():
        nonlocal p
        num()
        for _ in range(num()):
            name()
            kind, n = num(), num()
            p += ({1: 1, 2: 1, 3: 2, 4: 4, 5: 4, 6: 8}[kind] * n + 3) // 4 * 4

    num(), num()
    dims = [(name(), num()) for _ in range(num())]
    notes()
    num()
    at = {}
    for _ in range(num()):
        key = name()
        for _ in range(num()):
            num()
        notes()
        num(), num()
        at[key] = num()
    ny, nx = dims[0][1], dims[1][1]
    lat = struct.unpack(f">{ny}d", b[at["latitude"] :][: 8 * ny])
    lon = struct.unpack(f">{nx}d", b[at["longitude"] :][: 8 * nx])
    z = struct.unpack(f">{nx * ny}f", b[at["z"] :][: 4 * nx * ny])
    return lat, lon, [z[i * nx : i * nx + nx] for i in range(ny)]


def lines(c):
    """Every line in a geometry's coordinates, however deep they nest."""
    if isinstance(c[0][0], (int, float)):
        return [c]
    return [line for part in c if part for line in lines(part)]


def thinned(pts, step=0.008):
    out = [pts[0]]
    for q in pts[1:-1]:
        if hypot((q[0] - out[-1][0]) * 0.69, q[1] - out[-1][1]) >= step:
            out.append(q)
    return [[round(q[0], 4), round(q[1], 4)] for q in (*out, pts[-1])]


def near(pts, pad=0.4):
    return any(WEST - pad < x < EAST + pad and SOUTH - pad < y < NORTH + pad for x, y in pts)


def main():
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/geo")
    folder.mkdir(parents=True, exist_ok=True)
    lat, lon, z = heights(fetch(folder, "etopo30.nc", ETOPO))
    # Every second sample, about 1.5 km: 4 mm on the model.
    keep_y, keep_x = range(0, len(lat) - 1, 2), range(0, len(lon) - 1, 2)
    grid = [[round((z[j][i] + z[j][i + 1] + z[j + 1][i] + z[j + 1][i + 1]) / 4) for i in keep_x] for j in keep_y]
    data = dict(
        note="Written by art/second_copy/relief_data.py. ETOPO 2022 (NOAA) and Natural Earth, public domain.",
        south=(lat[0] + lat[1]) / 2, west=(lon[0] + lon[1]) / 2 - 360, step=lat[2] - lat[0], heights=grid, lakes={}, rivers={},
    )
    for kind, sets in (("lakes", LAKES), ("rivers", RIVERS)):
        for file, names in sets.items():
            for f in json.loads(fetch(folder, file + ".geojson", EARTH % file).read_text())["features"]:
                name = f["properties"].get("name")
                if name not in names or not f["geometry"]["coordinates"]:
                    continue
                g = f["geometry"]
                parts = lines(g["coordinates"])
                if kind == "lakes":
                    # Shores only: the islands are too small to model.
                    parts = [p[0] for p in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]])]
                for part in parts:
                    if near(part):
                        data[kind].setdefault(name, []).append(thinned([p[:2] for p in part]))
    file = "ne_10m_admin_1_states_provinces_lakes"
    for f in json.loads(fetch(folder, file + ".geojson", EARTH % file).read_text())["features"]:
        if f["properties"].get("name") == "Minnesota":
            g = f["geometry"]
            polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
            data["border"] = [thinned([p[:2] for p in poly[0]]) for poly in polys if len(poly[0]) > 12]
    OUT.parent.mkdir(exist_ok=True)
    with gzip.GzipFile(OUT, "wb", mtime=0) as f:
        f.write(json.dumps(data, separators=(",", ":")).encode())
    print(OUT, OUT.stat().st_size, {k: [(n, [len(p) for p in v]) for n, v in data[k].items()] for k in ("lakes", "rivers")}, [len(p) for p in data["border"]])


if __name__ == "__main__":
    main()
