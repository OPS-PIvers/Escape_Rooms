"""Pack a room's Blender scene into indexed Three.js meshes with baked light.

    python art/kit/export.py --room art/night_shift --out assets/archive/office.bin

The room folder holds stage.py with build(portable) and, optionally, export
rules (see Rules below). The binary contains a JSON header, per-piece vertex
streams, then the diffuse light atlas. A piece has one draw call, even if it
uses dozens of materials. Large flat surfaces use light charts, and so do
curved ones built as a lattice (see Atlas.drape). Small props sample light
per vertex.
"""

import argparse
import re
import ctypes
import gzip
import importlib
import json
import os
import struct
import sys
from collections import defaultdict
from pathlib import Path
from time import monotonic

import bpy
import numpy as np
from rules import Rules
from studio import shader


rules = Rules()


# Light texels per metre are multiplied by this: --draft sets it to 0.35.
coarse = 1.0


class Atlas:
    def __init__(self):
        self.charts = []
        self.insets = {}

    def add(self, p, n, dest, indices, density, soft=0.0, least=0.018):
        density = density * coarse
        b, c = p[1] - p[0], p[3] - p[0]
        w, h = np.linalg.norm(b), np.linalg.norm(c)
        if (
            w * h < least
            or min(w, h) < 0.018
            or abs(np.dot(b, c)) > 0.00003
            or np.linalg.norm(p[2] - p[0] - b - c) > 0.0001
        ):
            return
        if w < h:
            w, h = h, w
            b, c = c, b
            indices = indices[[0, 3, 2, 1]]
        size = (int(w * density) + 2, int(h * density) + 2)
        self.charts.append((size, p[0], b, c, n, dest, indices, None, soft * density))

    def drape(self, p, n, dest, corners, nx, ny, density, soft=0.0, inset=0.0):
        """One chart over a mesh whose first nx * ny faces are a lattice of
        quads, row by row: a rough stone or a saw blade, whose vertices are
        too far apart to hold a shadow's edge. Set obj["gridded"] =
        (nx, ny, texels per metre) on the object, and a fourth number to
        spread its light over that many metres (see Rules.softness). A fifth
        takes the light at its edges from that many metres inside them, for a
        wall let a few millimetres into its neighbour: the buried edge drew a
        dark line down the corner."""
        loops = corners[: nx * ny * 4]
        k = nx + 1
        at = np.zeros((k * (ny + 1), 3), "f4")
        facing = np.zeros_like(at)
        at[loops], facing[loops] = p[: len(loops)], n[: len(loops)]
        at, facing = at.reshape(ny + 1, k, 3), facing.reshape(ny + 1, k, 3)

        def run(axis):
            # The mean length of each step along the lattice, added up.
            step = np.linalg.norm(np.diff(at, axis=axis), axis=2).mean(axis=1 - axis)
            far = np.concatenate([[0], np.cumsum(step)])
            return far[-1], far / far[-1]

        density = density * coarse
        (w, us), (h, vs) = run(1), run(0)
        size = (int(w * density) + 2, int(h * density) + 2)
        place = np.stack((us[loops % k], vs[loops // k]), axis=1)
        self.charts.append((size, at, us, vs, facing, dest, np.arange(len(loops)), place, soft * density))
        if inset:
            self.insets[id(self.charts[-1][1])] = min(0.4, inset / w), min(0.4, inset / h)

    def lay(self, flat, matrix, n, dest, loops, density, soft=0.0):
        """One chart over the whole of a flat face that isn't a rectangle (a
        round or oval table top): the rectangle round it, with every corner
        placed inside. flat: the corners in the object's own space."""
        lo, hi = flat[:, :2].min(0), flat[:, :2].max(0)
        frame = np.array([[lo[0], lo[1]], [hi[0], lo[1]], [lo[0], hi[1]]], "f4")
        a, b, c = np.column_stack((frame, np.full(3, flat[0, 2], "f4"))) @ matrix[:3, :3].T + matrix[:3, 3]
        b, c = b - a, c - a
        density = density * coarse
        size = (int(np.linalg.norm(b) * density) + 2, int(np.linalg.norm(c) * density) + 2)
        self.charts.append((size, a, b, c, n, dest, loops, (flat[:, :2] - lo) / (hi - lo), soft * density))

    def arrange(self):
        self.width = getattr(rules, "atlas_width", 3072)
        cursor = y = row = 0
        self.locations = []
        self.charts.sort(key=lambda item: -item[0][1])
        for (w, h), a, b, c, n, lm, ix, place, _ in self.charts:
            if cursor + w + 2 > self.width:
                cursor = 0
                y += row
                row = 0
            x = cursor + 1
            cursor += w + 2
            row = max(row, h + 2)
            # Half-texel centres. Each chart has its own bleed margin.
            if place is None:
                lm[ix] = np.array([(x, y + 1), (x + w - 1, y + 1), (x + w - 1, y + h), (x, y + h)]) * 2 + 1
            else:
                lm[ix] = np.rint((place * (w - 1, h - 1) + (x, y + 1)) * 2 + 1)
            self.locations.append((x, y + 1))
        self.height = max(1, y + row)
        samples = []
        for (w, h), a, b, c, n, _, _, place, _ in self.charts:
            us = np.linspace(0.001, 0.999, w, dtype="f4")
            vs = np.linspace(0.001, 0.999, h, dtype="f4")
            if id(a) in self.insets:
                iu, iv = self.insets[id(a)]
                us, vs = us.clip(iu, 1 - iu), vs.clip(iv, 1 - iv)
            points = np.empty((h, w, 6), np.float32)
            if a.ndim == 1:
                points[:, :, :3] = a + b * us[None, :, None] + c * vs[:, None, None]
                points[:, :, 3:] = n
            else:
                points[:, :, :3] = laid(a, b, c, us, vs)
                facing = laid(n, b, c, us, vs)
                points[:, :, 3:] = facing / np.maximum(1e-6, np.linalg.norm(facing, axis=2))[..., None]
            samples.append(points.reshape(-1, 6))
        # Things to carry (art/things) have no light charts at all.
        return np.concatenate(samples) if samples else np.zeros((0, 6), "f4")

    def paint(self, illumination):
        lights = []
        start = 0
        for (w, h), *_, soft in self.charts:
            chart = illumination[start : start + w * h].reshape(h, w, 4)
            if soft:
                gone = None if hidden is None else hidden[start : start + w * h].reshape(h, w)
                chart = blurred(chart, abs(soft), gone, free=soft < 0)
            lights.append(chart)
            start += w * h
        if rules.stitch:
            stitch(self.charts, lights, rules.stitch)
        result = np.zeros((self.height, self.width, 4), np.uint8)
        for ((w, h), *_), chart, (x, y) in zip(self.charts, lights, self.locations):
            result[y : y + h, x : x + w] = chart
            result[y - 1, x : x + w] = chart[0]
            result[y + h, x : x + w] = chart[-1]
            result[y - 1 : y + h + 1, x - 1] = result[y - 1 : y + h + 1, x]
            result[y - 1 : y + h + 1, x + w] = result[y - 1 : y + h + 1, x + w - 1]
        return settled(result) if rules.settle_tint else result


def stitch(charts, lights, reach):
    """Charts that meet edge to edge on one flat surface, each a step or two
    brighter or darker than the next (they are traced and smoothed apart),
    brought to one light at the join. What is added fades out over `reach`
    metres, so a long wall shows no line where its pieces meet. A big
    difference is a real one (a partition stands there) and stays."""
    edges, lines, sizes = [], {}, {}
    for i, (_, a, b, c, n, *_) in enumerate(charts):
        if a.ndim > 1:
            # A lattice, if it is flat and square.
            a, b, c, d, flat = a[0, 0], a[0, -1], a[-1, 0], a[-1, -1], n.reshape(-1, 3)
            b, c, n = b - a, c - a, flat[0]
            if (flat @ n).min() < 0.9995 or np.linalg.norm(d - a - b - c) > 0.001:
                continue
        sizes[i] = float(np.linalg.norm(b)), float(np.linalg.norm(c))
        middle = a + (b + c) / 2
        for side, (start, run) in enumerate(((a, b), (a + c, b), (a, c), (a + b, c))):
            long = float(np.linalg.norm(run))
            along = run / long
            back = along[np.argmax(abs(along))] < 0
            if back:
                start, along = start + run, -along
            first = float(start @ along)
            line = start - along * first
            e = len(edges)
            edges.append((i, side, back, first, first + long, middle - line - along * float(middle @ along)))
            for shift in (0.0, 0.5):
                key = (*np.rint(n * 20), *np.rint(along * 20), *np.floor(line / 0.008 + shift), shift)
                lines.setdefault(key, []).append(e)

    def rim(e):
        i, side, back, first, last, _ = edges[e]
        light = lights[i]
        row = (light[0], light[-1], light[:, 0], light[:, -1])[side].astype("f4")
        return np.linspace(first, last, len(row)), row[::-1] if back else row

    pairs = set()
    for group in lines.values():
        group.sort(key=lambda e: edges[e][3])
        for k, e in enumerate(group):
            for f in group[k + 1 :]:
                if edges[f][3] > edges[e][4] - 0.01:
                    break
                if edges[e][0] != edges[f][0] and edges[e][5] @ edges[f][5] < 0:
                    pairs.add((min(e, f), max(e, f)))
    wanted = {}
    for pair in sorted(pairs):
        for e, f in (pair, pair[::-1]):
            at, own = rim(e)
            there, other = rim(f)
            meets = (at > there[0] - 0.002) & (at < there[-1] + 0.002)
            if not meets.any():
                continue
            gap = np.stack([np.interp(at[meets], there, other[:, k]) for k in range(4)], axis=1) - own[meets]
            i, side, back, *_ = edges[e]
            add, share = wanted.setdefault(i, {}).setdefault(side, (np.zeros_like(own), np.zeros(len(own), "f4")))
            where = np.flatnonzero(meets)
            where = len(own) - 1 - where if back else where
            trust = np.clip((14 - abs(gap).max(axis=1)) / 6, 0, 1)
            add[where], share[where] = gap / 2 * trust[:, None], trust
    even = lambda line: np.convolve(np.pad(line, 3, mode="edge"), np.full(7, 1 / 7, "f4"), "valid")
    for i, sides in wanted.items():
        h, w = lights[i].shape[:2]
        total, weight = np.zeros((h, w, 4), "f4"), np.zeros((h, w), "f4")
        for side, (add, share) in sides.items():
            # Evened out along the join, which has an end of its own.
            add, share = np.apply_along_axis(even, 0, add), even(share)
            deep = sizes[i][side < 2]
            far = np.linspace(0, deep, h if side < 2 else w)
            fade = np.clip(1 - (far[::-1] if side % 2 else far) / min(reach, deep), 0, 1)
            fade = fade * fade * (3 - 2 * fade)
            if side < 2:
                total += fade[:, None, None] * add[None]
                weight += fade[:, None] * share[None]
            else:
                total += fade[None, :, None] * add[:, None]
                weight += fade[None] * share[:, None]
        move = total / np.maximum(weight, 1)[..., None]
        x, y = np.meshgrid(np.arange(w), np.arange(h))
        shake = (52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1 - 0.5
        moved = lights[i] + move + shake[..., None] * np.minimum(1, abs(move) * 4)
        lights[i] = np.rint(moved).clip(0, 255).astype(np.uint8)
    print(f"{len(pairs)} joins between light charts evened out", flush=True)


def settled(paint):
    """The atlas with red and blue moved a step or so toward the tint round
    each texel. Brightness (green) and the switched light stay as they are."""
    out, green = paint.astype(np.int32), paint[..., 1].astype(np.int32)
    for k in (0, 2):
        tint = out[..., k] - green
        total = np.pad(tint, ((3, 2), (3, 2)), mode="edge").cumsum(axis=0).cumsum(axis=1)
        near = np.rint((total[5:, 5:] - total[:-5, 5:] - total[5:, :-5] + total[:-5, :-5]) / 25).astype(np.int32)
        out[..., k] = green + np.where(abs(near - tint) <= 1, near, tint)
    return out.clip(0, 255).astype(np.uint8)


def laid(lattice, us, vs, u, v):
    """The lattice's values (rows at vs, columns at us) read at u, v."""
    i = np.clip(np.searchsorted(us, u) - 1, 0, len(us) - 2)
    j = np.clip(np.searchsorted(vs, v) - 1, 0, len(vs) - 2)
    s = ((u - us[i]) / (us[i + 1] - us[i]))[None, :, None]
    t = ((v - vs[j]) / (vs[j + 1] - vs[j]))[:, None, None]
    top = lattice[j][:, i] * (1 - s) + lattice[j][:, i + 1] * s
    low = lattice[j + 1][:, i] * (1 - s) + lattice[j + 1][:, i + 1] * s
    return top * (1 - t) + low * t


def blurred(chart, sigma, gone=None, free=False):
    """A chart's light spread over `sigma` texels, its edges held. Samples
    that lie under something (`gone`) take light from the open ones round
    them and give none, or every door frame would wear a dark halo. Toward
    the chart's own rim the spread fades out: the wall runs on in the next
    chart, and two softened apart would meet in a visible step. A `free`
    one meets nothing and is spread to its edges."""
    soft = spread(chart, sigma, gone).astype("f4")
    h, w = chart.shape[:2]
    ys, xs = np.arange(h), np.arange(w)
    # A rim hidden behind a base board or a frame has no join to match.
    cover = np.zeros((h, w), bool) if gone is None else ~grown(~grown(gone))
    far = h + w
    rim = np.minimum.reduce([
        np.where(cover[0][None, :], far, ys[:, None]),
        np.where(cover[-1][None, :], far, ys[::-1][:, None]),
        np.where(cover[:, 0][:, None], far, xs[None, :]),
        np.where(cover[:, -1][:, None], far, xs[::-1][None, :]),
    ])
    keep = np.clip(rim / (sigma * 2.5), 0, 1)[..., None] if not free else np.ones((h, w, 1))
    shake = 0
    if rules.dither:
        x, y = np.meshgrid(xs, ys)
        shake = ((52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1 - 0.5)[..., None] * (keep > 0)
    return np.rint(chart + (soft - chart) * keep + shake).clip(0, 255).astype(np.uint8)


def grown(mask):
    p = np.pad(mask, 1, mode="edge")
    return p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]


def spread(chart, sigma, gone=None):
    if gone is not None and gone.any() and not gone.all():
        # The texel beside a flush frame is half under it already, and a
        # sample or two that slipped past the test in the middle of a base
        # board is under it too.
        wide = ~grown(~grown(grown(gone)))
        gone = gone if wide.all() else wide
        share = (~gone).astype("f4")[..., None]
        weight = smooth(share, sigma)
        light = smooth(chart * share, sigma) / np.maximum(weight, 1e-4)
        soft = np.where(weight > 0.01, light if rules.dither else np.rint(light).clip(0, 255), chart)
    else:
        soft = smooth(chart, sigma)
    return soft if rules.dither else np.rint(soft).clip(0, 255).astype(np.uint8)


def smooth(chart, sigma):
    reach = max(1, int(sigma * 2.5))
    k = np.exp(-0.5 * (np.arange(-reach, reach + 1) / sigma) ** 2)
    k /= k.sum()
    out = chart.astype("f4")
    for axis in (0, 1):
        pad = [(0, 0)] * 3
        pad[axis] = (reach, reach)
        out = np.apply_along_axis(lambda line: np.convolve(line, k, "valid"), axis, np.pad(out, pad, mode="edge"))
    return out


def values(data, field, k=3, dtype=np.float32):
    result = np.empty(len(data) * k, dtype=dtype)
    data.foreach_get(field, result)
    return result.reshape(-1, k)


def geometry(obj, graph):
    o = obj.evaluated_get(graph)
    g = o.to_mesh()
    g.calc_loop_triangles()
    idx = values(g.loops, "vertex_index", 1, np.int32).ravel()
    pos = values(g.vertices, "co")[idx]
    faces = values(g.loop_triangles, "loops", 3, np.int32)
    normal = values(g.corner_normals, "vector")
    uv = values(g.uv_layers.active.data, "uv", 2) if g.uv_layers else np.zeros((len(pos), 2), np.float32)
    quads = (
        [np.array(f.loop_indices) for f in g.polygons if f.loop_total == 4]
        if len(g.polygons) < 160
        else []
    )
    if "gridded" in obj:
        quads = []
    o.to_mesh_clear()
    return pos, normal, uv, faces, quads, idx


def palette(m):
    rough, metal, coat = m["surface"]
    color = list(m.diffuse_color[:3])
    kind = 0
    if "wood" in m:
        color = list(m["wood"])
        kind = 1
    kind = rules.kinds.get(m.name, kind)
    strength = shader(m).inputs["Emission Strength"].default_value
    if strength and kind != 3:
        color = list(shader(m).inputs["Emission Color"].default_value[:3])
        kind = rules.emissive.get(m.name, 4)
    return [m.name, *[round(x, 5) for x in (*color, kind, rough, metal, coat, strength)]]


def light(o):
    src = o.data
    matrix = np.asarray(o.matrix_world)
    area = src.type == "AREA"
    size = src.size * 0.5 if area else src.shadow_soft_size
    h = src.size_y * 0.5 if area and src.shape == "RECTANGLE" else size
    # Total radiant power converted to irradiance on a Lambertian receiver.
    intensity = src.energy * (0.105 if area else 0.027)
    return [
        *matrix[:3, 3],
        *(np.array(src.color) * intensity),
        *(-matrix[:3, 2]),
        *(matrix[:3, 0] * size),
        *(matrix[:3, 1] * h),
        area,
        o["piece"] in rules.switched,
    ]


def fewer(mat_index, materials, limit=256):
    """Bring a big building under the format's 256 finishes: drop the ones
    nothing wears, then let the nearest twins share one (same kind, no
    glow), closest first."""
    worn = {o.active_material for o in bpy.data.objects if hasattr(o.data, "materials")}
    keep = sorted({mat_index[m] for m in worn if m})
    look = {i: palette(materials[i])[1:] for i in keep}
    share = {i: i for i in keep}

    def tone(i):
        c = np.clip(np.array(look[i][:3], float), 0, None) ** (1 / 2.2)
        return np.concatenate((c, 0.35 * np.array(look[i][4:7], float)))

    pairs = sorted(
        (float(np.abs(tone(i) - tone(j)).max()), i, j)
        for k, i in enumerate(keep)
        for j in keep[k + 1 :]
        if look[i][3] == look[j][3] and not look[i][7] and not look[j][7]
    )
    left, worst = len(keep), 0.0
    for gap, i, j in pairs:
        if left <= limit:
            break
        if share[i] == i and share[j] == j:
            share[j] = i
            left, worst = left - 1, gap
    chosen = [i for i in keep if share[i] == i]

    def root(i):
        return i if share[i] == i else root(share[i])

    place = {i: chosen.index(root(i)) for i in keep}
    print(f"  {len(keep)} finishes worn, {len(chosen)} kept, twins within {worst:.3f}")
    return {m: place[i] for m, i in mat_index.items() if i in place}, [materials[i] for i in chosen]


def build_meshes(charts):
    materials = list(bpy.data.materials)
    mat_index = {m: i for i, m in enumerate(materials)}
    if rules.merge_finishes:
        # The same finish made twice (Blender adds .001) counts once: a
        # room may hold 256.
        first, materials = {}, []
        for m in mat_index:
            name, *look = palette(m)
            key = (re.sub(r"\.\d{3}$", "", name), *look)
            if key not in first:
                first[key] = len(materials)
                materials.append(m)
            mat_index[m] = first[key]
        if len(materials) > 256:
            mat_index, materials = fewer(mat_index, materials)
    deps = bpy.context.evaluated_depsgraph_get()
    cache = {}
    groups = defaultdict(list)
    lamps = []
    for obj in bpy.data.objects:
        if obj.type == "LIGHT":
            lamps.append(light(obj))
            continue
        if obj.type not in ["MESH", "FONT", "CURVE"] or obj.hide_render:
            continue
        mat = obj.active_material
        if mat.name in rules.skipped:
            continue
        if obj.data not in cache:
            cache[obj.data] = geometry(obj, deps)
        pos, normals, uv, tri, quads, corners = cache[obj.data]
        if len(tri) == 0:
            continue
        world = np.asarray(obj.matrix_world, dtype=np.float32)
        linear = world[:3, :3]
        p = pos @ linear.T + world[:3, 3]
        n = normals @ np.linalg.inv(linear)
        n /= np.maximum(0.00001, np.linalg.norm(n, axis=1)[:, None])
        name = obj["piece"]
        lm = np.zeros((len(p), 2), np.uint16)
        if rules.table_top(obj.name, name, mat):
            level = np.flatnonzero(normals[:, 2] > 0.9999)
            top = level[pos[level, 2] > pos[level, 2].max() - 1e-4]
            charts.lay(pos[top], world, n[top[0]], lm, top, rules.density(name), rules.softness_top(name))
            quads = [q for q in quads if q[0] not in top]
        if len(quads) and np.any(np.ptp(p, axis=0) > 0.12) and rules.charted(name, mat):
            density, soft = rules.density_on(name, mat), rules.softness(name, mat)
            below = rules.softness_below(name, mat)
            moved = name in rules.moved_charts
            for q in quads:
                at, facing = p[q], n[q[0]]
                if moved:
                    held = rules.probes(name, np.concatenate((at, n[q]), axis=1).astype("f4"))
                    at, facing = held[:, :3], held[0, 3:]
                # Tops keep their contact shadows; only upright faces soften,
                # and ceilings in a room that asks for it.
                over = facing[2] <= -0.5
                spread_by = soft if abs(facing[2]) < 0.5 or over and rules.soft_overhead else below if over else 0.0
                if rules.stands_free(name, mat):
                    spread_by = -spread_by
                charts.add(at, facing, lm, q, density, spread_by, rules.smallest_chart(name))
        if "gridded" in obj:
            nx, ny, *look = obj["gridded"]
            charts.drape(p, n, lm, corners, int(nx), int(ny), *look)
        longest = rules.longest_edge(obj.name, name, mat)
        if longest:
            p, n, uv, lm, tri = finer(p, n, uv, lm, tri, longest)
        # Split very large sets spatially for frustum culling.
        zone = ""
        if name in rules.zoned:
            centre = world[:3, 3]
            zone = tuple(np.floor(centre / 2.5).astype(int))
        # The finish, and whether the part is too thin to cast a shadow.
        mi = np.tile(np.array([mat_index[mat], rules.thin(obj.name, name, mat)], np.uint8), (len(p), 1))
        groups[(name, zone)].append(
            (np.concatenate((p, n, uv, mi), axis=1), lm, tri, rules.in_preview(obj, name, p))
        )
    return materials, groups, np.array(lamps, np.float32)


def finer(p, n, uv, lm, tri, longest):
    """Halve every edge over `longest` metres on faces without a light
    chart, until none is left. Those are lit at their corners only, and a big
    panel's corners sit in the darkest places it has. Both faces along an edge
    halve it at the same point, so no gaps open."""
    for _ in range(7):
        ends = np.roll(tri, -1, axis=1)
        plain = (lm[tri] == 0).all(axis=(1, 2))[:, None]
        cut = (np.linalg.norm(p[tri] - p[ends], axis=2) > longest) & plain
        if not cut.any():
            break
        t, e = np.nonzero(cut)
        a, b = tri[t, e], ends[t, e]
        mid = np.full(tri.shape, -1)
        mid[t, e] = len(p) + np.arange(len(t))
        turned = n[a] + n[b]
        turned /= np.maximum(0.00001, np.linalg.norm(turned, axis=1)[:, None])
        p, n, uv = (np.concatenate(pair).astype(pair[0].dtype) for pair in
                    ((p, (p[a] + p[b]) / 2), (n, turned), (uv, (uv[a] + uv[b]) / 2)))
        lm = np.concatenate((lm, np.zeros((len(t), 2), lm.dtype)))
        out = [tri[~cut.any(axis=1)]]
        for first in range(3):
            # Turn each triangle so the cases below read from corner `first`.
            v, m = np.roll(tri, -first, axis=1), np.roll(mid, -first, axis=1)
            c = m >= 0
            one = c[:, 0] & ~c[:, 1] & ~c[:, 2]
            two = c[:, 0] & c[:, 1] & ~c[:, 2]
            for rows, pieces in ((one, ((v, 0, m, 0, v, 2), (m, 0, v, 1, v, 2))),
                                 (two, ((m, 0, v, 1, m, 1), (v, 0, m, 0, v, 2), (m, 0, m, 1, v, 2)))):
                for x, i, y, j, z, k in pieces:
                    out.append(np.column_stack((x[rows, i], y[rows, j], z[rows, k])))
        every = cut.all(axis=1)
        v, m = tri[every], mid[every]
        out += [m] + [np.column_stack((v[:, k], m[:, k], m[:, k - 1])) for k in range(3)]
        tri = np.concatenate(out).astype(tri.dtype)
    return p, n, uv, lm, tri


def merge(parts):
    # Store the fast version as a prefix of the very same index buffer.
    # No second model or texture atlas is required on smaller devices.
    parts.sort(key=lambda part: not part[3])
    geom = np.concatenate([p[0] for p in parts])
    lm = np.concatenate([p[1] for p in parts])
    offsets = np.cumsum([0] + [len(part[0]) for part in parts])
    reduced = sum(len(part[2]) for part in parts if part[3])
    faces = np.concatenate([part[2] + offset for offset, part in zip(offsets, parts)])
    # Degenerate cap triangles from the revolved shapes do not contribute.
    p = geom[:, :3][faces]
    cross = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    visible = (cross * cross).sum(axis=1) > 1.0e-20
    reduced = int(visible[:reduced].sum()) * 3
    faces = faces[visible]
    n = np.rint(geom[:, 3:6] * 127)
    uv = np.rint(np.clip(geom[:, 6:8], 0, 1) * 65535)
    key = np.concatenate([np.rint(geom[:, :3] * 100000), n, uv, geom[:, 8:], lm], axis=1).astype("<i4")
    blob = key.view(np.dtype((np.void, key.dtype.itemsize * key.shape[1]))).ravel()
    _, keep, lookup = np.unique(blob, return_index=True, return_inverse=True)
    # Visit vertices in draw order to keep the GPU vertex cache warm.
    order = keep.argsort()
    keep = keep[order]
    idx = order.argsort()[lookup[faces]]
    return (geom[keep], lm[keep], idx.astype(np.uint32)), reduced


FACE = np.dtype([("rgb", "3f4"), ("chart", "i4"), ("s", "3f4"), ("t", "3f4")])


def faces_seen(meshes, names, materials):
    """What each occluding triangle sends back when light falls on it: its
    colour, and where the baker finds the light that reached it."""
    image = bpy.data.images.load(str(rules.print_image)) if rules.print_image else None
    if image:
        w, h = image.size
        pixels = np.empty(w * h * 4, "f4")
        image.pixels.foreach_get(pixels)
        k = w // 256
        while w % k or h % k:
            k -= 1
        small = pixels.reshape(h // k, k, w // k, k, 4)[..., :3].mean(axis=(1, 3))
        small = np.where(small < 0.04045, small / 12.92, ((small + 0.055) / 1.055) ** 2.4)
    rows = [palette(m) for m in materials]
    colour = np.array([r[1:4] for r in rows], "f4")
    printed = np.array([r[4] in (1, 2) for r in rows])
    out = []
    for name, (v, lm, faces) in zip(names, meshes):
        if not rules.casts_shadow(name):
            continue
        faces = faces[v[faces[:, 0], 9] == 0]
        mat = v[faces[:, 0], 8].astype(int)
        f = np.zeros(len(faces), FACE)
        f["rgb"] = colour[mat]
        if image:
            uv = v[faces][:, :, 6:8].mean(axis=1)
            m, n = small.shape[:2]
            texel = small[(uv[:, 1] * m).clip(0, m - 1).astype(int), (uv[:, 0] * n).clip(0, n - 1).astype(int)]
            f["rgb"][printed[mat]] *= texel[printed[mat]]
        f["rgb"] = rules.sends_back(name, v[faces][:, :, :3].mean(axis=1), f["rgb"]).clip(0, 0.88)
        at = lm[faces].astype("f4")
        f["chart"] = (at > 0).all(axis=(1, 2))
        f["s"], f["t"] = (at[..., 0] - 1) / 2, (at[..., 1] - 1) / 2
        out.append(f)
    return np.ascontiguousarray(np.concatenate(out))


def unburied(lib, verts, tri, samples, meshes):
    """The vertices' light samples, those inside a neighbouring part slid
    along their longest edge into the open."""
    along = []
    for v, lm, faces in meshes:
        reach = np.zeros((len(v), 3), "f4")
        length = np.zeros(len(v), "f4")
        faces = faces[(lm[faces] == 0).all(axis=(1, 2))]
        for a in range(3):
            for b in ((a + 1) % 3, (a + 2) % 3):
                edge = (v[faces[:, b], :3] - v[faces[:, a], :3]).astype("f4")
                far = np.linalg.norm(edge, axis=1)
                order = np.argsort(far)
                # The longest edge of each vertex is written last.
                at = faces[order, a]
                better = far[order] > length[at]
                reach[at[better]] = edge[order][better]
                length[at[better]] = far[order][better]
        along.append(reach)
    samples = samples.astype("f4", order="C")
    along = np.concatenate(along).astype("f4", order="C")
    ptr = lambda values: ctypes.c_void_p(values.ctypes.data)
    library = ctypes.CDLL(str(lib.resolve()))
    moved = library.irradiance_unbury(ptr(verts), len(verts), ptr(tri), len(tri), ptr(samples), ptr(along), len(samples))
    print(f"{moved} buried corners take their light from the open", flush=True)
    return samples


def trace(lib, meshes, names, chart_samples, lamps, quality, materials, atlas):
    verts = np.concatenate([v[:, :3] for v, _, _ in meshes]).astype("f4", order="C")
    tri = []
    cursor = 0
    samples = []
    for name, (v, _, faces) in zip(names, meshes):
        if rules.casts_shadow(name):
            tri.append(faces[v[faces[:, 0], 9] == 0] + cursor)
        samples.append(rules.probes(name, v[:, :6].copy()))
        cursor += len(v)
    tri = np.concatenate(tri).astype("u4", order="C")
    if rules.unbury == "every edge":
        samples = [nearest_open(lib, verts, tri, samples, meshes)]
    elif rules.unbury:
        samples = [unburied(lib, verts, tri, np.concatenate(samples), meshes)]
    probes = np.concatenate(samples + [chart_samples]).astype("f4", order="C")
    out = np.zeros((len(probes), 4), np.uint8)
    library = ctypes.CDLL(str(lib.resolve()))
    if coarse < 1:
        library.irradiance_draft(1)
    ptr = lambda values: ctypes.c_void_p(values.ctypes.data)
    fill = getattr(rules, "fill", None)
    occlusion = getattr(rules, "occlusion", None)
    if fill and occlusion:
        # Its fill, and openness that reaches further and shades direct light.
        # (reach, shade[, contact]): contact darkens where things meet.
        reach, shade, contact = (*occlusion, 0)[:3]
        r, g, b, gain, reach, shade, contact = (ctypes.c_float(x) for x in (*fill, reach, shade, contact))
        bake = lambda *args: library.irradiance_occluded(*args, r, g, b, gain, reach, shade, contact)
        if getattr(rules, "fill_switched", 0):
            switched = ctypes.c_float(rules.fill_switched)
            bake = lambda *args: library.irradiance_switched(*args, r, g, b, gain, reach, shade, contact, switched)
    elif fill:
        # A room's own fill colour and strength in place of Night Shift's.
        r, g, b, gain = (ctypes.c_float(x) for x in fill)
        bake = lambda *args: library.irradiance_fill(*args, r, g, b, gain)
    else:
        bake = library.irradiance
    if rules.bounced:
        seen = faces_seen(meshes, names, materials)
        start, charts = 0, []
        for ((w, h), *_), (x, y) in zip(atlas.charts, atlas.locations):
            charts.append((start, x, y, w, h))
            start += w * h
        charts = np.array(charts, "i4")
        # The charts' samples come after the vertices'.
        charts[:, 0] += len(verts)
        bake = lambda *args: library.irradiance_bounced(
            *args, ptr(seen), ptr(charts), len(charts), atlas.width, atlas.height, ctypes.c_float(rules.haze), ctypes.c_float(rules.contact)
        )
    print(
        f"{len(verts)} vertices, {len(tri)} triangles, {len(probes)} lighting samples, {len(lamps)} lights",
        flush=True,
    )
    error = bake(
        ptr(verts),
        len(verts),
        ptr(tri),
        len(tri),
        ptr(lamps),
        len(lamps),
        ptr(probes),
        len(probes),
        ptr(out),
        quality,
    )
    if error:
        raise RuntimeError(f"Embree returned {error}")
    global hidden
    hidden = flags = None
    if rules.bounced or getattr(rules, "fill_switched", 0):
        library.irradiance_covered.restype = ctypes.POINTER(ctypes.c_uint8)
        flags = np.ctypeslib.as_array(library.irradiance_covered(), shape=(len(probes),))
        hidden = flags[len(verts) :].astype(bool)
    elif rules.buried:
        under = chart_samples.astype("f4", order="C")
        if library.irradiance_buried(ptr(verts), len(verts), ptr(tri), len(tri), ptr(under), len(under), ctypes.c_float(rules.buried)):
            raise RuntimeError("Embree refused the scene")
        library.irradiance_covered.restype = ctypes.POINTER(ctypes.c_uint8)
        hidden = np.ctypeslib.as_array(library.irradiance_covered(), shape=(len(under),)).astype(bool)
        # A surface that is covered nearly everywhere (mortar under its slabs)
        # shows only as a dark joint, and stays one.
        start = 0
        for (w, h), *_ in atlas.charts:
            if hidden[start : start + w * h].mean() > 0.75:
                hidden[start : start + w * h] = False
            start += w * h
    start = 0
    for name, (v, _, _) in zip(names, meshes):
        reach = rules.softness_points(name)
        if reach:
            here = slice(start, start + len(v))
            out[here] = evened(v[:, :6], out[here], None if flags is None else flags[here].astype(bool), reach)
        rules.touch_up(name, v, out[start : start + len(v), :3], bpy.data.materials)
        # A room may also correct the light its lamps throw (the fourth channel).
        if hasattr(rules, "touch_up_switched"):
            rules.touch_up_switched(name, v, out[start : start + len(v), 3])
        start += len(v)
    return out[: len(verts)], out[len(verts) :]


def beside(v, size):
    """For each box of a grid: its points, the points in and around the box,
    their squared distances and which pairs face the same way."""
    p, n = v[:, :3], v[:, 3:6]
    boxes = defaultdict(list)
    for i, key in enumerate(map(tuple, np.floor(p / size).astype(int))):
        boxes[key].append(i)
    around = [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
    for (x, y, z), rows in boxes.items():
        rows = np.array(rows)
        others = np.concatenate([boxes[k] for i, j, l in around if (k := (x + i, y + j, z + l)) in boxes])
        gap = ((p[rows, None] - p[None, others]) ** 2).sum(axis=2)
        # A point always faces the way it faces itself, even one on a sliver
        # that has no normal: without this it divides by nothing, and turns
        # every seat near it black.
        yield rows, others, gap, (n[rows] @ n[others].T > 0.86) | (rows[:, None] == others)


def evened(v, light, gone, sigma):
    """Vertex light spread over `sigma` metres among points that face the
    same way. A shadow's edge across a cushion otherwise shows every triangle
    it crosses, as a row of dark teeth. Points tucked into a crevice give
    nothing."""
    give = np.ones(len(v), "f4") if gone is None or gone.all() else np.where(gone, 0.01, 1).astype("f4")
    # Look no further than the neighbouring boxes of the grid.
    pairs = [(rows, others, np.exp(-0.5 * gap / sigma**2) * same) for rows, others, gap, same in beside(v, sigma * 2.5)]
    # Many points stand close together along the rolled edges: count each by
    # the room it has.
    crowd = np.empty(len(v), "f4")
    for rows, _, near in pairs:
        crowd[rows] = near.sum(axis=1)
    share, out = give / crowd, np.empty(light.shape, "f4")
    for rows, others, near in pairs:
        w = near * share[others]
        out[rows] = w @ light[others].astype("f4") / w.sum(axis=1)[:, None]
    return lifted(v, out, share, sigma * 3).round().clip(0, 255).astype(light.dtype)


def lifted(v, light, share, sigma):
    """Points under a cushion's edge are black, and pull teeth of shadow up
    the panel behind it. Keep each at no less than about two fifths of the
    light its brighter neighbours get (stored light is a fourth root)."""
    out = light.copy()
    for rows, others, gap, same in beside(v, sigma * 2.5):
        near = light[others]
        for c in range(light.shape[1]):
            w = np.exp(-0.5 * gap / sigma**2) * same * share[others] * near[:, c] ** 4
            out[rows, c] = np.maximum(out[rows, c], 0.8 * (w @ near[:, c]) / np.maximum(w.sum(axis=1), 1e-9))
    return out


def nearest_open(lib, verts, tri, samples, meshes):
    """The vertices' light samples, those sunk in other things moved out along
    any of their own edges, to the first open point: near the surface they
    come out of, or else as far as the middle of the edge."""
    ptr = lambda values: ctypes.c_void_p(values.ctypes.data)
    library = ctypes.CDLL(str(lib.resolve()))

    def buried(points):
        # Each call loads the whole set afresh, so ask in few, big batches.
        flags = np.zeros(len(points), np.uint8)
        points = points.astype("f4", order="C")
        if len(points) and library.irradiance_sunk(ptr(verts), len(verts), ptr(tri), len(tri), ptr(points), len(points), ptr(flags)):
            raise RuntimeError("Embree could not test for buried corners")
        return flags.astype(bool)

    at = np.concatenate(samples)
    sunk = buried(at)
    ways, start = [], 0
    for (_, lm, faces), own in zip(meshes, samples):
        # A face with a light chart has no use for its corners' light.
        faces = faces[~lm[faces].any(axis=(1, 2))].astype("i8") + start
        start += len(own)
        pairs = np.concatenate([faces[:, [a, b]] for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))])
        ways.append(np.unique(pairs[sunk[pairs[:, 0]]], axis=0))
    a, b = np.concatenate(ways).T
    way = at[b, :3] - at[a, :3]
    length = np.linalg.norm(way, axis=1)
    # Each corner's nearest open point: (corner, distance, point).
    corners, far, found = [], [], []
    for step in (0.004, 0.012, 0.03, 0.07, 0.15, 0.3, 0.6, 1.2, 0.0):
        # A long edge starts further out, or the shade in the crook it
        # rises from would run its whole length. The last round tries the
        # middle of every edge.
        go = np.maximum(step, length * 0.06) if step else length * 0.5
        ok = (go < length * 0.5) if step else length > 0.004
        points = at[a[ok]].copy()
        points[:, :3] += way[ok] * (go[ok] / np.maximum(length[ok], 1e-6))[:, None]
        clear = ~buried(points)
        corners.append(a[ok][clear])
        far.append(go[ok][clear])
        found.append(points[clear])
        # Corners with a way out need no more looking.
        left = ~np.isin(a, corners[-1])
        a, b, way, length = a[left], b[left], way[left], length[left]
        if not len(a):
            break
    corners, far, found = (np.concatenate(v) for v in (corners, far, found))
    order = np.argsort(far, kind="stable")
    moved, first = np.unique(corners[order], return_index=True)
    at[moved] = found[order][first]
    print(f"{int(sunk.sum())} corners lie buried; {len(moved)} take light from along their edges", flush=True)
    return at


def fill_hidden(charts, grid):
    """Light for the samples under things that lie on a surface, spread in
    from the open samples round them, so no dark leaks out at the edges."""
    start = 0
    for (w, h), *_ in charts:
        end = start + w * h
        gone = hidden[start:end].reshape(h, w)
        if gone.any() and not gone.all():
            light = grid[start:end].reshape(h, w, 4).astype("f4")
            for _ in range(6):
                if not gone.any():
                    break
                known = np.pad(~gone, 1).astype("f4")
                around = np.pad(light * known[1:-1, 1:-1, None], ((1, 1), (1, 1), (0, 0)))
                total = np.zeros_like(light)
                weight = np.zeros((h, w), "f4")
                for dy in range(3):
                    for dx in range(3):
                        total += around[dy : dy + h, dx : dx + w]
                        weight += known[dy : dy + h, dx : dx + w]
                now = gone & (weight > 0)
                light[now] = total[now] / weight[now][:, None]
                gone = gone & ~now
            grid[start:end] = np.round(light).astype("u1").reshape(-1, 4)
        start = end


def export(build, output, lib, quality):
    t = monotonic()
    build()
    atlas = Atlas()
    materials, groups, lamps = build_meshes(atlas)
    chart_samples = atlas.arrange()
    print(
        f"{len(atlas.locations)} light charts, {atlas.width} × {atlas.height}, {monotonic() - t:.1f}s",
        flush=True,
    )
    batches = []
    names = []
    previews = []
    for (name, _), parts in groups.items():
        batch, reduced = merge(parts)
        batches.append(batch)
        previews.append(reduced)
        names.append(name)
    paint, grid = trace(lib, batches, names, chart_samples, lamps, quality, materials, atlas)
    if hidden is not None:
        fill_hidden(atlas.charts, grid)
    if hasattr(rules, "touch_up_charts"):
        rules.touch_up_charts(chart_samples, grid)
    print(f"Lighting done at {monotonic() - t:.1f}s", flush=True)
    meta = {
        "palette": [palette(m) for m in materials],
        "meshes": [],
        "atlas": [atlas.width, atlas.height],
    }
    if coarse < 1:
        meta["draft"] = True  # tools/check.mjs refuses to pass one
    payload = bytearray()
    cursor = 0
    for (geom, lm, faces), name, reduced in zip(batches, names, previews):
        count = len(geom)
        if len(faces) == 0:
            continue
        points = geom[:, :3]
        if name in rules.welded:
            points = np.rint(points * 2048) / 2048
        origin = points.min(axis=0)
        span = np.maximum(max(0.000001, 65535 * rules.finest), np.ptp(points, axis=0))
        if name in rules.welded:
            # Steps are powers of two of a metre, so every range holds the
            # shared grid exactly.
            span = 65535 * 2.0 ** np.ceil(np.log2(np.maximum(span / 65535, 2.0**-17)))
        meta["meshes"].append([name, count, faces.size, origin.tolist(), span.tolist(), reduced])
        attrs = [
            np.round((points - origin) / span * 65535).astype("<u2"),
            np.round(geom[:, 3:6] * 127).astype("i1"),
            geom[:, 8].astype("u1"),
            np.round(np.clip(geom[:, 6:8], 0, 1) * 65535).astype("<u2"),
            lm.astype("<u2"),
            paint[cursor : cursor + count],
            faces.astype("<u2" if count < 65536 else "<u4"),
        ]
        cursor += count
        for a in attrs:
            payload.extend(a.tobytes())
            payload.extend(bytes((-len(payload)) % 4))
    payload.extend(atlas.paint(grid).tobytes())
    output.parent.mkdir(exist_ok=True, parents=True)
    head = json.dumps(meta, separators=(",", ":")).encode()
    head += b" " * ((-len(head)) % 4)
    with output.open("wb") as file:
        with gzip.GzipFile(filename="", mode="wb", fileobj=file, mtime=0, compresslevel=6) as stream:
            stream.write(struct.pack("<I", len(head)))
            stream.write(head)
            stream.write(payload)
    print(
        f"{len(batches)} batches, {len(payload) / 1e6:.1f} MB raw, {output.stat().st_size / 1e6:.1f} MB gzip, {monotonic() - t:.1f}s",
        flush=True,
    )


def load_stage(folder):
    """Import a room's stage.py and adopt its export rules."""
    global rules
    sys.path.insert(0, str(Path(folder).resolve()))
    stage = importlib.import_module("stage")
    rules = getattr(stage, "RULES", rules)
    return stage


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--room", type=Path, required=True, help="Folder holding stage.py")
    args.add_argument("--out", type=Path, required=True)
    args.add_argument("--lib", type=Path, default=Path(os.environ.get("ESCAPE_TOOLS", "/opt/escape-tools")) / "nightlight.so")
    args.add_argument("--quality", type=int, default=8, choices=range(1, 65))
    args.add_argument("--draft", action="store_true", help="coarse, quick light for judging a layout; never for a room that ships")
    opt = args.parse_args()
    if opt.draft:
        coarse, opt.quality = 0.35, min(opt.quality, 4)
    export(load_stage(opt.room).build, opt.out, opt.lib, opt.quality)
