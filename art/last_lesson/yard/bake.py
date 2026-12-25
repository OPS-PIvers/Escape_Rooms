"""Build the outside of the school, light it, and write what the game loads.

    node art/last_lesson/yard/ground.cjs /tmp/yard.json
    /opt/escape-tools/bin/python art/last_lesson/yard/bake.py /tmp/yard.json [--rays 512]

Writes assets/lesson/school/: school.bin (the model), light.webp (its light
chart: sky, bounce and lamplight, without the sun) and ground.jpg (the same
for the snow of the yard).
"""

import argparse
import base64
import ctypes
import gzip
import io
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1] / "kit")]
import joinery as J  # noqa: E402
import school  # noqa: E402

OUT = HERE.parents[2] / "assets/lesson/school"
WIDE = 2048  # the light chart
SPAN, YARD = 17.0, 1024  # the ground's own chart: metres across, texels
FULL = 1.7  # the brightest light the charts can hold, over pi

# Clear lengths of board in each scan, in metres up from its bottom edge.
STRIPS = {
    "paint": [(0.09, 0.365), (0.40, 0.67), (0.71, 0.985), (1.02, 1.25), (1.285, 1.49)],
    "green": [(0.71, 0.985), (1.02, 1.25), (1.285, 1.49)],
    "deck": [(0.015, 0.285), (0.315, 0.585), (0.615, 0.885), (0.915, 1.185), (1.215, 1.485)],
}
STRIPS["rail"] = STRIPS["shingle"] = STRIPS["slat"] = STRIPS["deck"]
STRIPS["coach"] = STRIPS["green"]
STRIPS["lap"] = STRIPS["paint"]

# What each finish sends back of the light that falls on it.
SENDS = dict(
    paint=(0.70, 0.68, 0.63), green=(0.045, 0.085, 0.06), stone=(0.2, 0.18, 0.16), glass=(0.02, 0.02, 0.02), snow=(0.86, 0.87, 0.89),
    deck=(0.19, 0.18, 0.16), iron=(0.04, 0.04, 0.04), knob=(0.3, 0.12, 0.08), dark=(0.01, 0.01, 0.01), shingle=(0.13, 0.12, 0.11), sign=(0.08, 0.1, 0.08),
    enamel=(0.05, 0.12, 0.08), china=(0.75, 0.74, 0.7), bulb=(0.6, 0.5, 0.4), brick=(0.27, 0.13, 0.08), bead=(0.62, 0.64, 0.62), ice=(0.3, 0.35, 0.4),
    globe=(0.7, 0.66, 0.6), tin=(0.32, 0.33, 0.35), bell=(0.2, 0.14, 0.07), mortar=(0.35, 0.33, 0.3), clay=(0.35, 0.16, 0.09), rail=(0.15, 0.13, 0.11),
    coach=(0.13, 0.03, 0.025), slat=(0.24, 0.17, 0.11),
)
SENDS["lap"] = SENDS["paint"]
GLOWS = dict(globe=(5.2, 3.1, 1.35), bulb=(26.0, 16.0, 7.5), china=(1.6, 1.0, 0.5))
WARM = np.array((0.95, 0.52, 0.2))  # lamplight coming out through the panes


def linear(c):
    c = np.asarray(c, float)
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def unpacked(text, kind, shape):
    return np.frombuffer(base64.b64decode(text), kind).reshape(shape)


class World:
    def __init__(self, shop, yard):
        self.yard = yard
        sky = Image.open(io.BytesIO(base64.b64decode(yard["sky"].split(",")[1]))).convert("RGB")
        self.sky = linear(np.asarray(sky.resize((512, 256), Image.Resampling.BOX)) / 255).astype("f4")
        verts, tris, sends, glows, n = [], [], [], [], 0

        def put(p, t, a, g):
            nonlocal n
            verts.append(p.reshape(-1, 3))
            tris.append(t + n)
            sends.append(np.broadcast_to(a, (len(t), 3)))
            glows.append(np.broadcast_to(g, (len(t), 3)))
            n += len(verts[-1])

        for finish, parts in shop.parts.items():
            for part in parts:
                tint = part["c"].reshape(-1, 4)[part["tri"][:, 0], :3]
                glow = np.zeros(3) + GLOWS.get(finish, 0)
                a = np.array(SENDS[finish])
                if finish == "glass":
                    glow = WARM * tint[:, :1] * np.minimum(1, 0.35 + tint[:, 1:2])
                else:
                    a = a * tint
                put(part["p"], part["tri"], a, glow)
        for m in yard["meshes"]:
            p = unpacked(m["at"], "f4", (-1, 3))
            t = unpacked(m["index"], "u4", (-1, 3)).astype(int)
            put(p, t, (0.86, 0.87, 0.89) if m["name"] != "sleigh" else np.minimum(0.6, m["colour"]), (0, 0, 0))
        # Each spruce stands in as a dark cone.
        for x, z, h in yard["trees"]:
            a = np.linspace(0, J.TURN, 13)
            r = 0.2 * h
            p = np.concatenate([np.stack([x + r * np.cos(a), 0 * a + 0.1 * h, z + r * np.sin(a)], 1), [[x, h, z]]])
            put(p, np.array([[i + 1, i, 13] for i in range(12)]), (0.12, 0.14, 0.15), (0, 0, 0))
        f4 = lambda l: np.ascontiguousarray(np.concatenate(l), "f4")
        self.verts, self.sends, self.glows = f4(verts), f4(sends), f4(glows)
        self.tris = np.ascontiguousarray(np.concatenate(tris), "u4")
        self.lib = ctypes.CDLL("/opt/escape-tools/daylight.so")

    def gather(self, points, rays, bounces=4):
        ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
        points = np.ascontiguousarray(points, "f4")
        sun, light = (np.array(self.yard["sun"][k], "f4") for k in ("from", "light"))
        out = np.zeros((len(points), 4), "f4")
        t = time.time()
        err = self.lib.daylight(
            ptr(self.verts), len(self.verts), ptr(self.tris), len(self.tris), ptr(self.sends), ptr(self.glows), ptr(points), len(points),
            ptr(self.sky), self.sky.shape[1], self.sky.shape[0], ptr(sun), ptr(light), rays, bounces, ptr(out))
        assert not err, err
        print(f"  {len(points):,} points, {rays} rays: {time.time() - t:.0f} s", flush=True)
        return out[:, :3].astype(float), out[:, 3] > 0.3


def stored(light):
    """Light as a byte: the square root keeps steps even in the shade."""
    return np.clip(np.sqrt(np.maximum(0, light) / np.pi / FULL) * 255 + 0.5, 0, 255).astype(np.uint8)


def light_school(world, parts, rays):
    charts, high = J.lay_out(parts, WIDE)
    high = (high + 7) & ~7
    print(f"  {len(charts)} charts, {WIDE} x {high}")
    light, bad = world.gather(J.chart_points(charts), rays)
    image = np.zeros((high, WIDE, 3), np.uint8)
    start = 0
    for c in charts:
        n = c["w"] * c["h"]
        l = J.calmed(J.mend(light[start : start + n].reshape(c["w"], c["h"], 3), bad[start : start + n].reshape(c["w"], c["h"])), 2)
        start += n
        # Rows of the picture run down, and each patch keeps a margin.
        l = stored(l if c["flip"] else l.transpose(1, 0, 2))
        x, y = c["at"]
        image[y - 1 : y + l.shape[0] + 1, x - 1 : x + l.shape[1] + 1] = np.pad(l, ((1, 1), (1, 1), (0, 0)), "edge")
    rest = [p for p in parts if p["lm"] is None]
    light, bad = world.gather(np.concatenate([J.corner_points(p) for p in rest]), rays)
    start = 0
    for p in rest:
        a, b = p["p"].shape[:2]
        l, hid = (v[start : start + a * b].reshape(a, b, *v.shape[1:]) for v in (light, bad))
        p["glow"] = stored(J.mend(l, hid))
        start += a * b
    return image


def light_ground(world, rays):
    """The snow of the yard, looked straight down on."""
    m = next(m for m in world.yard["meshes"] if m["name"] == "yard")
    p, n = unpacked(m["at"], "f4", (-1, 3)), unpacked(m["faces"], "f4", (-1, 3))
    # The snow's own lattice is even in x and crowded in z: read it by rows.
    wide = int(np.argmax(np.diff(p[:, 0]) < 0)) + 1
    p, n = p.reshape(-1, wide, 3), n.reshape(-1, wide, 3)
    c = (np.arange(YARD) + 0.5) / YARD * SPAN - SPAN / 2
    xs = p[0, :, 0]
    high, face = np.zeros((YARD, YARD)), np.zeros((YARD, YARD, 3))
    i = np.clip(np.searchsorted(xs, c) - 1, 0, wide - 2)
    f = (c - xs[i]) / (xs[i + 1] - xs[i])
    for k in range(YARD):
        z = p[:, i[k], 2] * (1 - f[k]) + p[:, i[k] + 1, 2] * f[k]
        y = p[:, i[k], 1] * (1 - f[k]) + p[:, i[k] + 1, 1] * f[k]
        high[:, k] = np.interp(c, z, y)
        for a in range(3):
            face[:, k, a] = np.interp(c, z, n[:, i[k], a] * (1 - f[k]) + n[:, i[k] + 1, a] * f[k])
    X, Z = np.meshgrid(c, c)
    at = np.concatenate([np.stack([X, high, Z], -1) + 0.003 * J.unit(face), J.unit(face)], -1)
    light, bad = world.gather(at.reshape(-1, 6), rays)
    light = J.calmed(J.mend(light.reshape(YARD, YARD, 3), bad.reshape(YARD, YARD)), 2)
    # Past the chart the game carries on with the light of the open field.
    rim = np.abs(np.stack(np.meshgrid(c, c), -1)).max(-1)
    return stored(light), np.median(light[(rim > 6.4) & (Z < 0)], axis=0)


def packed(array):
    """Store the steps between neighbours, low bytes then high: gzip takes
    that to a fraction of the size."""
    out = []
    for column in array.reshape(len(array), -1).T:
        step = np.diff(column, prepend=column.dtype.type(0)).astype(column.dtype)
        out += [step.view(np.uint8).reshape(-1, column.itemsize)[:, i].tobytes() for i in range(column.itemsize)]
    return b"".join(out)


def write_model(shop, path, high):
    rows, blobs = [], []
    for finish, parts in shop.parts.items():
        flat = lambda k, w: np.concatenate([p[k].reshape(-1, w) for p in parts])
        p, n, uv, c = flat("p", 3), flat("n", 3), flat("uv", 2), flat("c", 4)
        lm = np.concatenate([p["lm"].reshape(-1, 2) if p["lm"] is not None else np.zeros((p["p"].shape[0] * p["p"].shape[1], 2)) for p in parts])
        # What is in the chart has no need of its own light, and may say
        # something else about itself there.
        glow = np.concatenate([p["glow"].reshape(-1, 3) if p["lm"] is None else p.get("mark", np.zeros(p["p"].shape, np.uint8)).reshape(-1, 3) for p in parts])
        starts = np.cumsum([0] + [q["p"].shape[0] * q["p"].shape[1] for q in parts])
        tri = np.concatenate([q["tri"] + s for q, s in zip(parts, starts)])
        used, tri = np.unique(tri, return_inverse=True)
        tri = tri.reshape(-1, 3)
        p, n, uv, c, lm, glow = (a[used] for a in (p, n, uv, c, lm, glow))
        fit = lambda a: (a.min(0), np.maximum(1e-6, np.ptp(a, axis=0)))
        (po, ps), (uo, us) = fit(p), fit(uv)
        sixteen = lambda a, o, s: np.rint((a - o) / s * 65535).astype("<u2")
        blobs += [
            packed(sixteen(p, po, ps)), packed(np.rint(n * 127).astype(np.int8).view(np.uint8)), packed(sixteen(uv, uo, us)),
            packed(np.rint(lm * 16).astype("<u2")), packed(glow), packed(np.rint(np.clip(c, 0, 1) * 255).astype(np.uint8)),
            packed(tri.reshape(-1, 1).astype("<u4")),
        ]
        rows.append([finish, len(p), tri.size, *(np.round(a, 6).tolist() for a in (po, ps, uo, us))])
        print(f"  {finish}: {len(tri):,} triangles")
    head = json.dumps(dict(chart=[WIDE, high], full=FULL, finishes=rows)).encode()
    path.write_bytes(gzip.compress(len(head).to_bytes(4, "little") + head + b"".join(blobs), 9, mtime=0))


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument("yard")
    ask.add_argument("--rays", type=int, default=512)
    ask.add_argument("--out", type=Path, default=OUT)
    a = ask.parse_args()
    shop = school.build(J.Shop(1894, STRIPS))
    world = World(shop, json.loads(Path(a.yard).read_text()))
    parts = [p for group in shop.parts.values() for p in group]
    image = light_school(world, parts, a.rays)
    Image.fromarray(image).save(a.out / "light.webp", quality=92, method=6)
    snow, open_sky = light_ground(world, a.rays)
    Image.fromarray(snow).save(a.out / "ground.jpg", quality=96, subsampling=0)
    (a.out / "ground.json").write_text(json.dumps(dict(full=FULL, open=np.round(open_sky, 4).tolist())) + "\n")
    write_model(shop, a.out / "school.bin", image.shape[0])
    for f in ("school.bin", "light.webp", "ground.jpg"):
        print(f"{f}: {(a.out / f).stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
