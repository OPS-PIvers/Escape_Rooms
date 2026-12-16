"""Check a baked room's layout the way a person walking it would.

    /tmp/night-shift-tools/bin/python art/kit/layout_check.py --room art/media_center [--map /tmp/plan.png]

Builds the room's stage and runs every check below. Each failure is one
line starting with FAIL; the exit status is 1 if there are any.

overlap   Two pieces pass through each other by more than --depth (1.5 cm,
          or the thinner piece's own size) on every axis and their surfaces
          cross. Things that only touch (a book on a shelf, a chair leg on
          the floor) stay quiet. A wall, floor or ceiling counts as a piece,
          so this also finds props through walls.
floor     A prop reaches below the floor or above the ceiling.
seat      A seat (studio.mark("seat"), made by every kit chair, stool,
          bench and sofa) doesn't face a table: a ray from the seat along
          its front must reach a table's edge (mark("table")) within REACH,
          and the table must suit the seat's height (no dining chair at a
          high-top). Seats placed inside studio.marking(free=True) are
          exempt. Seats inside an audience box must also face its screen.
door      A door (mark("door"), made by props/doors.py) doesn't fit its
          opening (gaps of 1 to 12 mm at the jambs, 1 to 20 mm at the head,
          3 to 30 mm at the floor), or its leaf would strike something as it
          swings open, or it swings the wrong way (`into`).
walk      The main walkways are narrower than CLEAR (0.9 m): every walk
          point the room lists must connect to every other through floor at
          least that wide; a doorway (DOOR_CLEAR, 0.8 m, or wider) joins the
          walkways on its two sides. Each seat must also be reachable
          through a gap of SEAT_GAP (0.45 m) from that network.

A room configures the checks with LAYOUT in its stage.py:

    LAYOUT = dict(
        structure={"building"},        # pieces that are the room itself
        skip={"lights"},               # pieces left out of every check
        ignore=["desk+chair-desk"],    # pairs allowed to interlock
        walk=[("entry", x, y), ...],   # points that must all connect
        audiences=[("display", x0, y0, x1, y1)],  # seats here face that screen
        ceiling=2.9,
        bounds=(x0, y0, x1, y1),       # area of the walkway map
        # Optional for split-level rooms. Other props stay on the main floor.
        levels={"basement": dict(floor=-2.6, ceiling=-0.3, pieces={"boiler"},
                                 bounds=(x0, y0, x1, y1), walk=[...])},
        # A stair or fixture through an opening has two physical limits.
        spans={"ladder": (-2.6, 0.2)},
        # A low step is a walking surface. Retractable pieces can be
        # stowed for the walkway test. Both still get overlap checks.
        surfaces={"dais": 0.2}, stowed={"folding-ladder"},
    )

--map writes a top-down picture: obstacles dark, the walkable band (where a
0.9 m wide person-shaped disc fits) pale green, failures in red, seats as
blue ticks pointing the way they face. Look at it.
"""

import argparse
import importlib
import math
import os
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

REACH = 0.9
CLEAR = 0.9
SEAT_GAP = 0.45
DOOR_CLEAR = 0.8
CELL = 0.05
fails = []


def fail(check, msg, at=None):
    fails.append((check, msg, at))
    print(f"FAIL {check}: {msg}")


# --- geometry -----------------------------------------------------------


def objects(skip):
    """(piece, object, low corner, high corner, world vertices) for every
    shape. Bounds come from the evaluated mesh: a curve's own bound_box
    is not reliable."""
    out = []
    deps = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type not in {"MESH", "CURVE", "FONT"} or not o.get("piece") or o["piece"] in skip:
            continue
        ev = o.evaluated_get(deps)
        geo = ev.to_mesh()
        n = len(geo.vertices)
        if not n:
            ev.to_mesh_clear()
            continue
        co = np.empty(n * 3, np.float32)
        geo.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        polys = [tuple(p.vertices) for p in geo.polygons]
        ev.to_mesh_clear()
        m = np.array(o.matrix_world)
        world = co @ m[:3, :3].T + m[:3, 3]
        trees[o.name] = BVHTree.FromPolygons([Vector(v) for v in world], polys) if polys else None
        out.append((o["piece"], o, world.min(0), world.max(0), world))
    return out


trees = {}


def tree(o):
    return trees.get(o.name)


def overlaps(items, depth, ignore, structure):
    items = sorted(items, key=lambda b: b[2][0])
    found = {}
    for i, a in enumerate(items):
        for b in items[i + 1 :]:
            if b[2][0] > a[3][0]:
                break
            if a[0] == b[0] or (a[0] in structure and b[0] in structure):
                continue
            pair = tuple(sorted((a[0], b[0])))
            if pair in ignore:
                continue
            d = np.minimum(a[3], b[3]) - np.maximum(a[2], b[2])
            need = np.maximum(0.002, np.minimum(depth, np.minimum(a[3] - a[2], b[3] - b[2])))
            if np.any(d < need):
                continue
            score = float(d.min())
            if pair in found and found[pair][0] >= score:
                continue
            ta, tb = tree(a[1]), tree(b[1])
            if ta is None or tb is None or not ta.overlap(tb):
                continue
            at = (np.maximum(a[2], b[2]) + np.minimum(a[3], b[3])) / 2
            found[pair] = (score, a[1].name, b[1].name, at)
    for pair, (score, na, nb, at) in sorted(found.items(), key=lambda kv: -kv[1][0]):
        fail("overlap", f"{pair[0]} x {pair[1]} by {score * 100:.1f} cm ({na} / {nb}) near ({at[0]:.2f}, {at[1]:.2f}, {at[2]:.2f})", at[:2])


# --- the floor plan raster ------------------------------------------------


class Plan:
    def __init__(self, bounds):
        self.x0, self.y0, self.x1, self.y1 = bounds
        self.nx = int(math.ceil((self.x1 - self.x0) / CELL))
        self.ny = int(math.ceil((self.y1 - self.y0) / CELL))
        self.solid = np.zeros((self.ny, self.nx), bool)
        self.wall = np.zeros((self.ny, self.nx), bool)

    def ij(self, x, y):
        return int((y - self.y0) / CELL), int((x - self.x0) / CELL)

    def xy(self, i, j):
        return self.x0 + (j + 0.5) * CELL, self.y0 + (i + 0.5) * CELL

    def fill(self, poly, grid):
        """Mark cells whose centres fall inside a convex polygon [(x, y)]."""
        poly = np.asarray(poly)
        lo, hi = poly.min(0), poly.max(0)
        i0, j0 = self.ij(*lo)
        i1, j1 = self.ij(*hi)
        i0, j0 = max(i0, 0), max(j0, 0)
        i1, j1 = min(i1 + 1, self.ny - 1), min(j1 + 1, self.nx - 1)
        if i1 < i0 or j1 < j0:
            return
        jj, ii = np.meshgrid(np.arange(j0, j1 + 1), np.arange(i0, i1 + 1))
        px = self.x0 + (jj + 0.5) * CELL
        py = self.y0 + (ii + 0.5) * CELL
        inside = np.ones(px.shape, bool)
        n = len(poly)
        # Same side of every edge (either winding).
        signs = []
        for k in range(n):
            ax, ay = poly[k]
            bx, by = poly[(k + 1) % n]
            signs.append((bx - ax) * (py - ay) - (by - ay) * (px - ax))
        s = np.stack(signs)
        inside = np.all(s >= -1e-9, 0) | np.all(s <= 1e-9, 0)
        # Thin things narrower than a cell still block their cells.
        if inside.sum() == 0:
            c = poly.mean(0)
            i, j = self.ij(*c)
            if 0 <= i < self.ny and 0 <= j < self.nx:
                grid[i, j] = True
            return
        grid[i0 : i1 + 1, j0 : j1 + 1] |= inside


def hull(points):
    pts = sorted(set(map(tuple, np.round(points, 4))))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def erode(free, radius):
    """Cells where a disc of `radius` metres fits entirely in free space."""
    r = int(math.ceil(radius / CELL - 0.5))
    out = free.copy()
    pad = np.pad(free, r, constant_values=False)
    ny, nx = free.shape
    for di in range(-r, r + 1):
        for dj in range(-r, r + 1):
            if (di * di + dj * dj) * CELL * CELL > radius * radius + 1e-9:
                continue
            out &= pad[r + di : r + di + ny, r + dj : r + dj + nx]
    return out


def label(mask):
    """Connected components (4-neighbour) of a boolean grid."""
    lab = np.zeros(mask.shape, np.int32)
    n = 0
    ny, nx = mask.shape
    for i0, j0 in zip(*np.nonzero(mask)):
        if lab[i0, j0]:
            continue
        n += 1
        stack = [(i0, j0)]
        lab[i0, j0] = n
        while stack:
            i, j = stack.pop()
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < ny and 0 <= b < nx and mask[a, b] and not lab[a, b]:
                    lab[a, b] = n
                    stack.append((a, b))
    return lab


# --- marks ----------------------------------------------------------------


def frame2d(m):
    """Plan position and front direction (local -Y) of a mark."""
    p = m["matrix"] @ Vector((0, 0, 0))
    f = m["matrix"].to_3x3() @ Vector((0, -1, 0))
    f2 = np.array([f.x, f.y])
    n = np.linalg.norm(f2)
    return np.array([p.x, p.y]), (f2 / n if n > 1e-6 else np.array([0.0, -1.0])), p.z


def table_hit(origin, d, t):
    """Distance along ray origin + s*d to table t's footprint, or None."""
    m = t["matrix"]
    inv = m.inverted()
    o = inv @ Vector((origin[0], origin[1], m.translation.z))
    dd = inv.to_3x3() @ Vector((d[0], d[1], 0))
    ox, oy, dx, dy = o.x, o.y, dd.x, dd.y
    hw, hd = t["w"] / 2, t["d"] / 2
    if t.get("round"):
        a = dx * dx + dy * dy
        b = 2 * (ox * dx + oy * dy)
        c = ox * ox + oy * oy - hw * hw
        disc = b * b - 4 * a * c
        if disc < 0:
            return None
        s = (-b - math.sqrt(disc)) / (2 * a)
        return s if s >= -0.05 else None
    lo, hi = -math.inf, math.inf
    for o_, d_, h in ((ox, dx, hw), (oy, dy, hd)):
        if abs(d_) < 1e-9:
            if abs(o_) > h:
                return None
            continue
        a, b = (-h - o_) / d_, (h - o_) / d_
        lo, hi = max(lo, min(a, b)), min(hi, max(a, b))
    if lo > hi or hi < 0:
        return None
    return max(lo, 0.0)


def seats(marks, audiences):
    tables = [m for m in marks if m["kind"] == "table"]
    screens = {m["piece"]: m for m in marks if m["kind"] == "screen"}
    out = []
    for s in marks:
        if s["kind"] != "seat":
            continue
        p, f, _ = frame2d(s)
        out.append((s, p, f))
        if s.get("free"):
            continue
        seat_h = s.get("seat", 0.46)
        best = None
        for t in tables:
            hit = table_hit(p, f, t)
            if hit is None or hit > REACH:
                continue
            if best is None or hit < best[0]:
                best = (hit, t)
        if best is None:
            near = min(tables, key=lambda t: np.linalg.norm(frame2d(t)[0] - p), default=None)
            hint = f"; nearest table {near['piece']} at {np.linalg.norm(frame2d(near)[0] - p):.2f} m" if near else ""
            fail("seat", f"{s['piece']} at ({p[0]:.2f}, {p[1]:.2f}) faces no table within {REACH} m{hint}", p)
            continue
        th = best[1]["h"]
        ok = 0.15 <= th - seat_h <= 0.36 or (th <= 0.55 and seat_h <= 0.48)
        if not ok:
            fail("seat", f"{s['piece']} (seat {seat_h:.2f} m) at ({p[0]:.2f}, {p[1]:.2f}) faces {best[1]['piece']} {th:.2f} m tall", p)
        for name, x0, y0, x1, y1 in audiences:
            if x0 <= p[0] <= x1 and y0 <= p[1] <= y1 and name in screens:
                sp, _, _ = frame2d(screens[name])
                v = sp - p
                ang = math.degrees(math.acos(max(-1, min(1, float(np.dot(v / np.linalg.norm(v), f))))))
                if ang > 80:
                    fail("seat", f"{s['piece']} at ({p[0]:.2f}, {p[1]:.2f}) turns {ang:.0f}° away from {name}", p)
    return out


def doors(marks, items, plan_props, plan):
    for dm in marks:
        if dm["kind"] != "door":
            continue
        m = dm["matrix"]
        inv = m.inverted()
        # The slab and stiles: hinges, levers and closers may sit in the gaps.
        leaf = [w for piece, o, lo, hi, w in items if piece == dm["leaf"] and hi[2] - lo[2] > 0.5]
        if not leaf:
            fail("door", f"{dm['leaf']}: no leaf objects")
            continue
        im = np.array(inv)
        pts = np.concatenate(leaf) @ im[:3, :3].T + im[:3, 3]
        a = -dm.get("open", 0.0)
        if a:
            # props/doors.py turns a standing-open leaf about its knuckles.
            k = math.copysign(0.0225, -a)
            c, s_ = math.cos(a), math.sin(a)
            y = pts[:, 1] - k
            pts = np.column_stack([pts[:, 0] * c - y * s_, pts[:, 0] * s_ + y * c + k, pts[:, 2]])
        lo, hi = pts.min(0), pts.max(0)
        ox0, ox1 = dm["opening"][:2]
        oh = dm["opening"][2]
        where = np.array(tuple(m.translation))[:2]
        name = dm["leaf"]
        gaps = {"hinge jamb": lo[0] - ox0, "latch jamb": ox1 - hi[0], "head": oh - hi[2], "floor": lo[2]}
        limits = {"hinge jamb": (0.001, 0.012), "latch jamb": (0.001, 0.012), "head": (0.001, 0.02), "floor": (0.003, 0.03)}
        for k, g in gaps.items():
            a, b = limits[k]
            if not a - 1e-4 <= g <= b + 1e-4:
                fail("door", f"{name}: {k} gap {g * 1000:.0f} mm (want {a * 1000:.0f}-{b * 1000:.0f})", where)
        into = dm.get("into")
        swing = dm.get("swing")
        if swing is None:
            continue
        if into is not None and (swing > 0) != (into > 0):
            fail("door", f"{name}: swings to local {'+' if swing > 0 else '-'}Y, should open {'+' if into > 0 else '-'}Y", where)
        # Sweep the leaf open and test the plan raster (props only, and
        # walls more than 10 cm from the hinge).
        length = hi[0]
        hits = set()
        for step in range(1, 19):
            a = swing * step / 18
            for k in range(4, int(length / 0.025) + 1):
                r = k * 0.025
                local = Vector((r * math.cos(a), r * math.sin(a), 1.0))
                w = m @ local
                i, j = plan.ij(w.x, w.y)
                if not (0 <= i < plan.ny and 0 <= j < plan.nx):
                    continue
                if plan_props[i, j] or (plan.wall[i, j] and r > 0.1):
                    hits.add((round(w.x, 1), round(w.y, 1), round(math.degrees(abs(a)))))
        if hits:
            first = min(hits, key=lambda h: h[2])
            fail("door", f"{name}: leaf strikes something at ({first[0]}, {first[1]}) when {first[2]}° open", where)


# --- main -----------------------------------------------------------------


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--room", type=Path, required=True)
    args.add_argument("--depth", type=float, default=0.015)
    args.add_argument("--map", type=Path)
    opt = args.parse_args()
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    sys.path.insert(0, str(opt.room.resolve()))
    stage = importlib.import_module("stage")
    stage.build(True)
    import studio

    cfg = getattr(stage, "LAYOUT", {})
    structure = set(cfg.get("structure", {"building"}))
    skip = set(cfg.get("skip", {"lights"}))
    ignore = {tuple(sorted(p.split("+"))) for p in cfg.get("ignore", [])}
    ceiling = cfg.get("ceiling")
    items = objects(skip)
    print(f"{len(items)} objects in {len({i[0] for i in items})} pieces, {len(studio.marks)} marks")

    overlaps(items, opt.depth, ignore, structure)
    # Keep the world-space overlap pass above. A desk upstairs must not
    # be able to poke through the ceiling below, even in a room with stairs.
    levels = cfg.get("levels", {})
    ranges = {}
    for name, level in levels.items():
        for piece in level["pieces"]:
            if piece in ranges:
                raise ValueError(f"{piece} is assigned to multiple storeys")
            ranges[piece] = (level["floor"], level["ceiling"])
    ranges.update(cfg.get("spans", {}))
    for piece, o, lo, hi, _ in items:
        if piece in structure:
            continue
        floor_z, ceiling_z = ranges.get(piece, (0, ceiling))
        if lo[2] < floor_z - 0.005:
            fail("floor", f"{piece} ({o.name}) reaches {(lo[2] - floor_z) * 100:.1f} cm below the floor", ((lo + hi) / 2)[:2])
        if ceiling_z is not None and hi[2] > ceiling_z + 0.01:
            fail("floor", f"{piece} ({o.name}) pokes {100 * (hi[2] - ceiling_z):.1f} cm into the ceiling", ((lo + hi) / 2)[:2])

    # Rasterize each walkable storey separately, but include geometry from
    # every piece at that elevation. Unmarked rooms keep the original checks.
    groups = {piece: name for name, level in levels.items() for piece in level["pieces"]}
    for name, level in [("", cfg), *levels.items()]:
        marks = [m for m in studio.marks if groups.get(m.get("leaf", m["piece"]), "") == name]
        if name and not level.get("walk") and not marks:
            continue  # No route or seats on this storage level.
        target = opt.map
        if name and target:
            target = target.with_name(f"{target.stem}-{name}{target.suffix}")
        check_plan(items, structure, marks, level, target)
    print(f"{len(fails)} layout failures" if fails else "layout OK")
    sys.exit(1 if fails else 0)


def check_plan(items, structure, marks, cfg, target):
    floor_z = cfg.get("floor", 0)
    # Shallow steps are walkable surfaces. The deployed model of a folding
    # ladder is baked below its hatch, but stowed when entering the room.
    surfaces = cfg.get("surfaces", {})
    stowed = cfg.get("stowed", set())
    # The walkway map: anything between ankle and head height blocks.
    if "bounds" in cfg:
        bounds = cfg["bounds"]
    else:
        lo = np.min([i[2] for i in items], 0)
        hi = np.max([i[3] for i in items], 0)
        bounds = (lo[0], lo[1], hi[0], hi[1])
    plan = Plan(bounds)
    doors_ = {m["leaf"] for m in marks if m["kind"] == "door"}
    props = np.zeros_like(plan.solid)
    for piece, o, lo, hi, corners in items:
        if piece in doors_ or piece in stowed:
            continue
        if piece in surfaces and hi[2] <= surfaces[piece] + 1e-4:
            continue
        if hi[2] < floor_z + 0.12 or lo[2] > floor_z + 1.9:
            continue
        # Flat things lying on the floor (rugs, mats) don't block.
        poly = hull(corners[:, :2]) if len(corners) < 400 else hull(corners[:: max(1, len(corners) // 400), :2])
        if len(poly) < 3:
            continue
        if piece in structure:
            plan.fill(poly, plan.wall)
        else:
            plan.fill(poly, props)
    plan.solid = plan.wall | props

    if os.environ.get("LAYOUT_DEBUG"):
        x, y, r = map(float, os.environ["LAYOUT_DEBUG"].split(","))
        for yy in np.arange(y + r, y - r, -CELL):
            row = ""
            for xx in np.arange(x - r, x + r, CELL):
                i, j = plan.ij(xx, yy)
                row += "#" if plan.wall[i, j] else ("o" if props[i, j] else ".")
            print(f"{yy:7.2f} {row}")
        for piece, o, lo, hi, corners in items:
            if lo[0] < x + 0.3 and hi[0] > x - 0.3 and lo[1] < y + 0.3 and hi[1] > y - 0.3 and hi[2] > floor_z + 0.12 and lo[2] < floor_z + 1.9:
                print(piece, o.name, np.round(lo, 2), np.round(hi, 2))
    seated = seats(marks, cfg.get("audiences", []))
    doors(marks, items, props, plan)

    free = ~plan.solid
    band = erode(free, CLEAR / 2)
    # Doorways are narrower than a walkway: a door at least DOOR_CLEAR wide
    # joins the walkways on its two sides through its free floor.
    for dm in marks:
        if dm["kind"] != "door":
            continue
        x0, x1 = dm["opening"][:2]
        if x1 - x0 < DOOR_CLEAR:
            fail("door", f"{dm['leaf']}: opening {100 * (x1 - x0):.0f} cm wide (want {100 * DOOR_CLEAR:.0f})", tuple(dm["matrix"].translation)[:2])
            continue
        m = dm["matrix"]
        corners = [m @ Vector((x, y, 0.0)) for x in (x0 + 0.05, x1 - 0.05) for y in (-CLEAR / 2 - 0.15, CLEAR / 2 + 0.15)]
        door = np.zeros_like(band)
        plan.fill(hull(np.array([(c.x, c.y) for c in corners])), door)
        band |= door & free
    lab = label(band)
    walk = cfg.get("walk", [])
    comps = {}
    for name, x, y in walk:
        i, j = plan.ij(x, y)
        r = int(0.4 / CELL)
        win = lab[max(i - r, 0) : i + r + 1, max(j - r, 0) : j + r + 1]
        ids = [v for v in np.unique(win) if v]
        if not ids:
            fail("walk", f"'{name}' at ({x:.2f}, {y:.2f}) has no {CLEAR} m wide floor within 0.4 m", (x, y))
            continue
        comps[name] = ids
    if comps:
        counts = {}
        for ids in comps.values():
            for v in ids:
                counts[v] = counts.get(v, 0) + 1
        main_id = max(counts, key=counts.get)
        for name, x, y in walk:
            if name in comps and main_id not in comps[name]:
                fail("walk", f"'{name}' at ({x:.2f}, {y:.2f}) can't be reached from the main walkway through {CLEAR} m of clear floor", (x, y))
        # Seats: reachable from the main network through SEAT_GAP.
        reach = label(erode(free, SEAT_GAP / 2))
        joined = set(np.unique(reach[lab == main_id])) - {0}
        for s, p, f in seated:
            ok = False
            side = np.array([-f[1], f[0]])
            for d in (side, -side, -f, f, (side - f) / 2**0.5, (-side - f) / 2**0.5):
                for r in np.arange(0.3, 0.71, CELL):
                    q = p + d * r
                    i, j = plan.ij(*q)
                    if 0 <= i < plan.ny and 0 <= j < plan.nx and reach[i, j] in joined:
                        ok = True
                        break
                if ok:
                    break
            if not ok:
                fail("walk", f"{s['piece']} at ({p[0]:.2f}, {p[1]:.2f}) is boxed in: no {SEAT_GAP} m gap to it from the walkway", p)
    else:
        main_id = None

    if target:
        draw(target, plan, props, band, lab, main_id, seated, walk)


def draw(path, plan, props, band, lab, main_id, seated, walk):
    from PIL import Image, ImageDraw

    s = 4  # pixels per cell
    img = np.full((plan.ny, plan.nx, 3), 250, np.uint8)
    img[band] = (205, 236, 205)
    if main_id:
        img[lab == main_id] = (170, 222, 170)
    img[props] = (120, 120, 128)
    img[plan.wall] = (40, 40, 46)
    im = Image.fromarray(img[::-1]).resize((plan.nx * s, plan.ny * s), Image.NEAREST)
    d = ImageDraw.Draw(im)

    def px(x, y):
        return ((x - plan.x0) / CELL * s, (plan.y1 - y) / CELL * s)

    # A metre grid, every fifth line darker.
    for gx in range(int(plan.x0), int(plan.x1) + 1):
        d.line([px(gx, plan.y0), px(gx, plan.y1)], fill=(225, 225, 225) if gx % 5 else (190, 190, 190))
    for gy in range(int(plan.y0), int(plan.y1) + 1):
        d.line([px(plan.x0, gy), px(plan.x1, gy)], fill=(225, 225, 225) if gy % 5 else (190, 190, 190))
    for s_, p, f in seated:
        a = px(*p)
        b = px(*(p + f * 0.35))
        d.line([a, b], fill=(40, 90, 220), width=3)
        d.ellipse([a[0] - 3, a[1] - 3, a[0] + 3, a[1] + 3], fill=(40, 90, 220))
    for name, x, y in walk:
        a = px(x, y)
        d.rectangle([a[0] - 5, a[1] - 5, a[0] + 5, a[1] + 5], outline=(0, 120, 0), width=2)
        d.text((a[0] + 7, a[1] - 6), name, fill=(0, 90, 0))
    for check, msg, at in fails:
        if at is None:
            continue
        a = px(*at[:2])
        d.ellipse([a[0] - 9, a[1] - 9, a[0] + 9, a[1] + 9], outline=(220, 20, 20), width=3)
    im.save(path)
    print(f"map: {path}")


if __name__ == "__main__":
    main()
