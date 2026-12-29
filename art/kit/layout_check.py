"""Check a baked room's layout the way a person walking it would.

    /opt/escape-tools/bin/python art/kit/layout_check.py --room art/media_center [--map /tmp/plan.png]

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
display   Face-out shelving (mark("display")) whose books face a couch, a
          wall or anything else instead of clear floor.
door      A door (mark("door"), made by props/doors.py) doesn't fit its
          opening (gaps of 1 to 12 mm at the jambs, 1 to 20 mm at the head,
          3 to 30 mm at the floor), or its leaf would strike something as it
          swings open, or it swings the wrong way (`into`).
walk      The main walkways are narrower than CLEAR (0.9 m): every walk
          point the room lists must connect to every other through floor at
          least that wide; a doorway (DOOR_CLEAR, 0.8 m, or wider) joins the
          walkways on its two sides. Each seat must also be reachable
          through a gap of SEAT_GAP (0.45 m) from that network.
link      (rooms with levels) A stair, ladder or hatch between two levels
          doesn't work: the climb must reach the lower floor and come within
          a step (26 cm) of the upper one; a hatch must be at least 55 cm
          each way (a gap onto a loft edge 55 cm wide); nothing but the
          climb and the parts that swing away may sit in the opening, from
          half a metre under its rim to head height above it; its foot and
          head must be on their levels' walkways, within 1.5 m of the
          opening. Every level people walk must join the main floor.

A room configures the checks with LAYOUT in its stage.py:

    LAYOUT = dict(
        structure={"building"},        # pieces that are the room itself
        skip={"lights"},               # pieces left out of every check
        ignore=["desk+chair-desk"],    # pairs allowed to interlock
        walk=[("entry", x, y), ...],   # points that must all connect
        audiences=[("display", x0, y0, x1, y1)],  # seats here face that screen
        ceiling=2.9,
        bounds=(x0, y0, x1, y1),       # area of the walkway map
        surfaces={"dais": 0.2},        # low steps people walk on
        stowed={"folding-ladder"},     # baked out, folded away while walking
    )

Rooms on more than one level (a cellar, a loft, an attic, a mezzanine)
add `levels` and the `links` between them. The main floor is level "main"
at height 0. See art/last_lesson/stage.py.

        levels={
            "cellar": dict(floor=-2.6, ceiling=-0.3, bounds=(x0, y0, x1, y1),
                           walk=[("boiler", x, y), ...]),
            # Where a person can't stand upright, say how they move:
            # stand (1.9 m clear), stoop (1.6), crouch (1.1, 0.8 m wide)
            # or crawl (0.6 m, 0.6 m wide, across open joists). A walk
            # point can take its own: ("bricks", x, y, "crawl").
            "attic": dict(floor=3.86, ceiling=5.86, posture="crouch", walk=[...]),
            # A level nobody walks (a sealed void) says so.
            "void": dict(floor=..., reachable=False),
        },
        links={
            "attic ladder": dict(piece="attic-ladder", lower="main", upper="attic",
                                 opening=(x0, y0, x1, y1),  # the hole in the upper floor
                                 foot=(x, y), head=(x, y),  # where you get on and off
                                 top=3.86,                  # step-off height (default: upper floor)
                                 kind="hatch",              # or "edge": onto a loft's open side
                                 moving={"hatch"}),         # parts that swing out of the way
        },
        spans={"pipes": (-2.6, -0.06)},  # pieces that pass between levels
    )

Every piece is checked against the floor and ceiling of the level it stands
on: the highest level whose bounds hold its centre and whose height range
holds the whole piece. A piece that fits no level is checked against the
one it stands nearest, so a sunken or poking prop still fails. A level's
`pieces` set overrides the choice. A link's piece spans its two floors plus
1.2 m of handrail. Overlaps are always tested in world space across levels.

With levels, each level gets its own walkway plan: obstacles are cut to the
level's head height, so a pitched roof blocks only where it is low, and
only floor with footing is walkable. A gap in the boards wider than 20 cm
(45 cm when crawling) is a hole: a stairwell, a hatch, bare joists.

--map writes a top-down picture: obstacles dark, the walkable band (where a
0.9 m wide person-shaped disc fits) pale green, failures in red, seats as
blue ticks pointing the way they face. Each other level gets its own
picture (plan-attic.png) with holes pale blue, openings in orange and walk
points that need a lower posture in brown. Look at them.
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
STEP = 0.26  # a rise people step up without climbing (walk.js STEP)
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
        faces[o.name] = polys
        out.append((o["piece"], o, world.min(0), world.max(0), world))
    return out


trees = {}
faces = {}


def tree(o):
    return trees.get(o.name)


def overlaps(items, depth, ignore, structure):
    items = sorted(items, key=lambda b: b[2][0])
    found = {}
    if not items:
        return
    lo = np.array([b[2] for b in items]); hi = np.array([b[3] for b in items])
    size = np.minimum(depth, hi - lo)
    ids = {}
    piece = np.array([ids.setdefault(b[0], len(ids)) for b in items])
    built = np.array([b[0] in structure for b in items])
    ends = np.searchsorted(lo[:, 0], hi[:, 0], side="right")
    for i, a in enumerate(items):
        s = slice(i + 1, ends[i])
        if ends[i] <= i + 1:
            continue
        d = np.minimum(hi[i], hi[s]) - np.maximum(lo[i], lo[s])
        need = np.maximum(0.002, np.minimum(size[i], size[s]))
        near = (d >= need).all(1) & (piece[s] != piece[i])
        if built[i]:
            near &= ~built[s]
        for k in np.flatnonzero(near):
            b = items[i + 1 + k]
            pair = tuple(sorted((a[0], b[0])))
            if pair in ignore:
                continue
            score = float(d[k].min())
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


def dilate(mask, radius):
    """Cells within `radius` metres of a set cell."""
    r = int(math.ceil(radius / CELL - 0.5))
    out = mask.copy()
    pad = np.pad(mask, r, constant_values=False)
    ny, nx = mask.shape
    for di in range(-r, r + 1):
        for dj in range(-r, r + 1):
            if (di * di + dj * dj) * CELL * CELL > radius * radius + 1e-9:
                continue
            out |= pad[r + di : r + di + ny, r + dj : r + dj + nx]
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


def displays(marks, plan, free):
    """Face-out shelving opens onto floor a person can stand on: 60 cm in
    front of its books, clear along four fifths of its length."""
    for s in marks:
        if s["kind"] != "display":
            continue
        p, f, _ = frame2d(s)
        side = np.array([-f[1], f[0]])
        seen = []
        for t in np.linspace(-s["w"] / 2 + 0.1, s["w"] / 2 - 0.1, 9):
            for r in (0.15, 0.35, 0.6):
                i, j = plan.ij(*(p + side * t + f * (s["d"] / 2 + r)))
                seen.append(0 <= i < free.shape[0] and 0 <= j < free.shape[1] and bool(free[i, j]))
        if np.mean(seen) < 0.8:
            fail("display", f"{s['piece']} at ({p[0]:.2f}, {p[1]:.2f}): its books face something, only {100 * np.mean(seen):.0f}% of the floor in front is clear", p)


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


# --- levels ---------------------------------------------------------------

# By how the player moves there: the clear height a walkway needs above its
# floor, its width, and the widest gap in the floor that doesn't count as a
# hole (board joints when walking; joist bays a crawler spans on hands and
# knees). assets/js/lesson/walk.js: stand 1.58 m, crouch 1.02 m, crawl
# 0.56 m tall; each gets a margin. A crouched walker is narrower.
POSTURES = {
    "stand": (1.9, CLEAR, 0.2),
    "stoop": (1.6, CLEAR, 0.2),
    "crouch": (1.1, 0.8, 0.2),
    "crawl": (0.6, 0.6, 0.45),
}
EASE = ["stand", "stoop", "crouch", "crawl"]  # each band contains the one before
OPENING = 0.55  # smallest side of a hatch or stairwell a person climbs through
RAIL = 1.2  # a ladder's rails may rise this far above its landing
LINK_REACH = 1.5  # a link's foot and head lie this close to its opening


def posture(name):
    if name not in POSTURES:
        raise ValueError(f"posture '{name}': use one of {', '.join(POSTURES)}")
    return name


def inside(bounds, x, y, pad=0.0):
    return bounds is None or (bounds[0] - pad <= x <= bounds[2] + pad and bounds[1] - pad <= y <= bounds[3] + pad)


def read_levels(cfg):
    """The main floor and every level in cfg["levels"], with their walk
    points as (name, x, y, posture). Links add their foot and head."""
    def level(name, c, floor):
        stance = posture(c.get("posture", "stand"))
        walk = [(w[0], w[1], w[2], posture(w[3]) if len(w) > 3 else stance) for w in c.get("walk", [])]
        return dict(
            name=name, floor=floor, ceiling=c.get("ceiling"), bounds=c.get("bounds"), walk=walk,
            audiences=c.get("audiences", []), posture=stance, pieces=set(c.get("pieces", ())),
            reachable=c.get("reachable", True),
        )

    out = [level("main", cfg, 0.0)]
    for name, c in cfg.get("levels", {}).items():
        out.append(level(name, c, c["floor"]))
    by = {lv["name"]: lv for lv in out}
    links = []
    for name, c in cfg.get("links", {}).items():
        lower, upper = by.get(c["lower"]), by.get(c["upper"])
        if not lower or not upper:
            raise ValueError(f"link {name}: unknown level {c['lower'] if not lower else c['upper']}")
        link = dict(name=name, piece=c.get("piece"), lower=lower, upper=upper, foot=c["foot"], head=c["head"],
                    opening=c["opening"], top=c.get("top", upper["floor"]), moving=set(c.get("moving", ())),
                    kind=c.get("kind", "hatch"))
        if link["kind"] not in ("hatch", "edge"):
            raise ValueError(f"link {name}: kind is 'hatch' (a hole in the upper floor) or 'edge' (onto its edge)")
        lower["walk"].append((f"{name} foot", *c["foot"], posture(c.get("posture", lower["posture"]))))
        upper["walk"].append((f"{name} head", *c["head"], posture(c.get("posture", upper["posture"]))))
        links.append(link)
    return out, links


def assign(items, structure, levels, spans):
    """Each piece's (level, floor z, ceiling z). A piece belongs to the level
    it was listed in, or else to the highest level whose footprint holds its
    centre and whose floor-to-ceiling range holds the whole piece. A piece
    that fits none is checked against the level it stands nearest, so a
    sunken or poking prop still fails."""
    listed = {}
    for lv in levels:
        for p in lv["pieces"]:
            if p in listed:
                raise ValueError(f"{p} is listed on two levels")
            listed[p] = lv
    box = {}
    for piece, o, lo, hi, _ in items:
        if piece in box:
            box[piece] = (np.minimum(box[piece][0], lo), np.maximum(box[piece][1], hi))
        else:
            box[piece] = (lo, hi)
    out = {}
    for piece, (lo, hi) in box.items():
        if piece in structure:
            continue
        if piece in spans:
            out[piece] = (None, *spans[piece])
            continue
        c = (lo + hi) / 2
        lv = listed.get(piece)
        if lv is None:
            here = [v for v in levels if inside(v["bounds"], c[0], c[1])] or levels
            fits = [v for v in here if lo[2] >= v["floor"] - 0.005 and (v["ceiling"] is None or hi[2] <= v["ceiling"] + 0.01)]
            if fits:
                lv = max(fits, key=lambda v: v["floor"])
            else:
                below = [v for v in here if v["floor"] <= c[2]]
                lv = max(below, key=lambda v: v["floor"]) if below else min(here, key=lambda v: v["floor"])
        out[piece] = (lv, lv["floor"], lv["ceiling"])
    return out


def level_at(levels, x, y, z):
    here = [v for v in levels if inside(v["bounds"], x, y) and v["floor"] <= z + 0.05]
    return max(here, key=lambda v: v["floor"]) if here else levels[0]


def clip(poly, z0, z1):
    """The part of a 3D polygon between heights z0 and z1."""
    for z, keep in ((z0, 1), (z1, -1)):
        out = []
        n = len(poly)
        for k in range(n):
            a, b = poly[k], poly[(k + 1) % n]
            ina, inb = keep * (a[2] - z) >= 0, keep * (b[2] - z) >= 0
            if ina:
                out.append(a)
            if ina != inb:
                t = (z - a[2]) / (b[2] - a[2])
                out.append(a + (b - a) * t)
        poly = out
        if not poly:
            break
    return poly


def fill_slice(plan, grid, world, polys, z0, z1):
    """Fill the plan cells under the faces of a mesh cut to z0..z1. A
    pitched roof or a stair stringer blocks only where it is low enough."""
    for f in polys:
        part = clip([world[k] for k in f], z0, z1)
        if not part:
            continue
        pts = np.array([q[:2] for q in part])
        poly = hull(pts)
        if len(poly) >= 3:
            plan.fill(poly, grid)
            continue
        # An upright face cut to a line: mark the cells along it.
        a, b = pts.min(0), pts.max(0)
        if len(pts) > 1:
            k = np.argmax(np.linalg.norm(pts - pts[0], axis=1))
            a, b = pts[0], pts[k]
        steps = max(1, int(np.linalg.norm(b - a) / (CELL / 2)))
        for t in np.linspace(0, 1, steps + 1):
            i, j = plan.ij(*(a + (b - a) * t))
            if 0 <= i < plan.ny and 0 <= j < plan.nx:
                grid[i, j] = True


slopes = {}


def sloped(o, world):
    """True if a mesh has faces that are neither level nor upright, so its
    footprint changes with height (a roof, a stringer, a leaning ladder).
    Upright prisms keep their whole footprint at every height."""
    if o.name not in slopes:
        found = False
        for f in faces.get(o.name, ()):
            if len(f) < 3:
                continue
            a, b, c = world[f[0]], world[f[1]], world[f[2]]
            n = np.cross(b - a, c - a)
            ln = np.linalg.norm(n)
            if ln > 1e-6 and 0.05 < abs(n[2]) / ln < 0.95:
                found = True
                break
        slopes[o.name] = found
    return slopes[o.name]


def rasterize(plan, items, structure, z0, z1, leave, surfaces, cut=False):
    """Walls and props between heights z0 and z1 as two plan grids. With
    cut, a mesh reaching past z0 or z1 is sliced to that band rather than
    blocking its whole footprint (pitched roofs, stairs, sloping ceilings)."""
    wall = np.zeros_like(plan.solid)
    props = np.zeros_like(plan.solid)
    for piece, o, lo, hi, corners in items:
        if piece in leave:
            continue
        if piece in surfaces and hi[2] <= surfaces[piece] + 1e-4:
            continue
        if hi[2] < z0 or lo[2] > z1:
            continue
        grid = wall if piece in structure else props
        if cut and (lo[2] < z0 - 0.05 or hi[2] > z1 + 0.05) and sloped(o, corners):
            fill_slice(plan, grid, corners, faces[o.name], z0, z1)
            continue
        # Flat things lying on the floor (rugs, mats) don't block.
        poly = hull(corners[:, :2]) if len(corners) < 400 else hull(corners[:: max(1, len(corners) // 400), :2])
        if len(poly) < 3:
            continue
        plan.fill(poly, grid)
    return wall, props


def footing(plan, items, z, leave):
    """Cells with something to stand on: a surface within a step above or
    5 cm below the level's floor. Elsewhere is a hole, the open side of a
    stair, or bare joists."""
    ok = np.zeros_like(plan.solid)
    top, reach = z + STEP, STEP + 0.05
    down = Vector((0, 0, -1))
    for piece, o, lo, hi, _ in items:
        if piece in leave or lo[2] > top or hi[2] < z - 0.05 or tree(o) is None:
            continue
        i0, j0 = plan.ij(lo[0], lo[1])
        i1, j1 = plan.ij(hi[0], hi[1])
        t = tree(o)
        for i in range(max(i0, 0), min(i1, plan.ny - 1) + 1):
            for j in range(max(j0, 0), min(j1, plan.nx - 1) + 1):
                if ok[i, j]:
                    continue
                x, y = plan.xy(i, j)
                if t.ray_cast(Vector((x, y, top)), down, reach)[0] is not None:
                    ok[i, j] = True
    return ok


def bands(plan, free, width, marks):
    """Where a disc `width` across fits, joined through doorways."""
    band = erode(free, width / 2)
    # Doorways are narrower than a walkway: a door at least DOOR_CLEAR wide
    # joins the walkways on its two sides through its free floor.
    for dm in marks:
        if dm["kind"] != "door":
            continue
        x0, x1 = dm["opening"][:2]
        if x1 - x0 < DOOR_CLEAR:
            continue
        m = dm["matrix"]
        corners = [m @ Vector((x, y, 0.0)) for x in (x0 + 0.05, x1 - 0.05) for y in (-CLEAR / 2 - 0.15, CLEAR / 2 + 0.15)]
        door = np.zeros_like(band)
        plan.fill(hull(np.array([(c.x, c.y) for c in corners])), door)
        band |= door & free
    return band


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
    items = objects(skip)
    print(f"{len(items)} objects in {len({i[0] for i in items})} pieces, {len(studio.marks)} marks")

    # Overlaps are tested in world space across every level, so a desk
    # upstairs can't poke through the ceiling below.
    overlaps(items, opt.depth, ignore, structure)

    levels, links = read_levels(cfg)
    multi = len(levels) > 1
    spans = dict(cfg.get("spans", {}))
    for link in links:
        if link["piece"]:
            spans.setdefault(link["piece"], (link["lower"]["floor"], link["top"] + RAIL))
    home = assign(items, structure, levels, spans)
    for piece, o, lo, hi, _ in items:
        if piece in structure:
            continue
        lv, floor_z, ceiling_z = home[piece]
        where = f" on the {lv['name']} level" if multi and lv else ""
        if lo[2] < floor_z - 0.005:
            fail("floor", f"{piece} ({o.name}) reaches {(floor_z - lo[2]) * 100:.1f} cm below the floor{where}", ((lo + hi) / 2)[:2])
        if ceiling_z is not None and hi[2] > ceiling_z + 0.01:
            fail("floor", f"{piece} ({o.name}) pokes {100 * (hi[2] - ceiling_z):.1f} cm into the ceiling{where}", ((lo + hi) / 2)[:2])

    # Marks go with their piece's level, or where they stand.
    def mark_level(m):
        owner = home.get(m.get("leaf", m["piece"]))
        if owner and owner[0]:
            return owner[0]
        t = m["matrix"].translation
        return level_at(levels, t.x, t.y, t.z)

    marks = {lv["name"]: [] for lv in levels}
    for m in studio.marks:
        marks[mark_level(m)["name"]].append(m)

    reached = {}
    for lv in levels:
        if multi and not lv["walk"] and lv["reachable"]:
            fail("walk", f"the {lv['name']} level has no walk points: list where players go there, or set reachable=False if they never do")
        if lv["name"] != "main" and not lv["walk"] and not marks[lv["name"]]:
            continue  # A storage level nobody walks: overlap and floor checks only.
        target = opt.map
        if lv["name"] != "main" and target:
            target = target.with_name(f"{target.stem}-{lv['name']}{target.suffix}")
        reached[lv["name"]] = check_level(items, structure, marks[lv["name"]], lv, cfg, links, multi, target)
    check_links(items, links, levels, reached, skip)
    print(f"{len(fails)} layout failures" if fails else "layout OK")
    sys.exit(1 if fails else 0)


def check_level(items, structure, marks, lv, cfg, links, multi, target):
    """Walkways, seats and doors on one level. Returns the walk points that
    reached its main walkway."""
    floor_z = lv["floor"]
    # Shallow steps are walkable surfaces. A folding ladder is baked
    # standing, but stowed while people walk the room.
    surfaces = dict(cfg.get("surfaces", {}))
    stowed = set(cfg.get("stowed", set()))
    tag = f"{lv['name']}: " if multi else ""
    if lv["bounds"]:
        bounds = lv["bounds"]
    elif cfg.get("bounds"):
        bounds = cfg["bounds"]
    else:
        lo = np.min([i[2] for i in items], 0)
        hi = np.max([i[3] for i in items], 0)
        bounds = (lo[0], lo[1], hi[0], hi[1])
    plan = Plan(bounds)
    doors_ = {m["leaf"] for m in marks if m["kind"] == "door"}
    leave = doors_ | stowed
    stance = lv["posture"]
    used = sorted({stance} | {w[3] for w in lv["walk"]}, key=EASE.index)
    grids = {}
    for p in used:
        grids[p] = rasterize(plan, items, structure, floor_z + 0.12, floor_z + POSTURES[p][0], leave, surfaces, cut=multi)
    plan.wall, props = grids[stance]
    # In a room with more than one level, floors have holes: stairwells,
    # hatches, joists with no boards. Only cells with footing are walkable.
    # Board joints and slivers narrower than the posture's gap are not holes.
    holes = {}
    raw = ~footing(plan, items, floor_z, leave) if cfg.get("footing", multi) else None
    for p in used:
        if raw is None:
            holes[p] = np.zeros_like(plan.solid)
        else:
            r = POSTURES[p][2] / 2
            holes[p] = dilate(erode(raw, r), r)
    plan.solid = plan.wall | props | holes[stance]

    if os.environ.get("LAYOUT_DEBUG"):
        parts = os.environ["LAYOUT_DEBUG"].split(",")
        if len(parts) < 4 or parts[3] == lv["name"]:
            x, y, r = map(float, parts[:3])
            print(f"-- {lv['name']} level around ({x}, {y}): # wall, o prop, _ no footing")
            for yy in np.arange(y + r, y - r, -CELL):
                row = ""
                for xx in np.arange(x - r, x + r, CELL):
                    i, j = plan.ij(xx, yy)
                    row += "#" if plan.wall[i, j] else ("o" if props[i, j] else ("_" if holes[stance][i, j] else "."))
                print(f"{yy:7.2f} {row}")
            for piece, o, lo, hi, corners in items:
                if lo[0] < x + 0.3 and hi[0] > x - 0.3 and lo[1] < y + 0.3 and hi[1] > y - 0.3 and hi[2] > floor_z + 0.12 and lo[2] < floor_z + 1.9:
                    print(piece, o.name, np.round(lo, 2), np.round(hi, 2))
    seated = seats(marks, lv["audiences"])
    doors(marks, items, props, plan)
    for dm in marks:
        if dm["kind"] == "door":
            x0, x1 = dm["opening"][:2]
            if x1 - x0 < DOOR_CLEAR:
                fail("door", f"{dm['leaf']}: opening {100 * (x1 - x0):.0f} cm wide (want {100 * DOOR_CLEAR:.0f})", tuple(dm["matrix"].translation)[:2])

    labs = {}
    for p in used:
        w, pr = grids[p]
        free = ~(w | pr | holes[p])
        labs[p] = (free, label(bands(plan, free, POSTURES[p][1], marks)))
    free, lab = labs[stance]
    displays(marks, plan, free)
    band = lab > 0
    walk = lv["walk"]
    reached = set()
    comps = {}
    for name, x, y, p in walk:
        i, j = plan.ij(x, y)
        r = int(0.4 / CELL)
        win = labs[p][1][max(i - r, 0) : i + r + 1, max(j - r, 0) : j + r + 1]
        ids = [v for v in np.unique(win) if v]
        if not ids:
            how = f"{POSTURES[p][1]} m wide floor" + ("" if p == "stand" else f" with {POSTURES[p][0]} m to {p}")
            fail("walk", f"{tag}'{name}' at ({x:.2f}, {y:.2f}) has no {how} within 0.4 m", (x, y))
            continue
        comps[name] = (p, ids)
    main_id = None
    if comps:
        counts = {}
        for p, ids in comps.values():
            if p != stance:
                continue
            for v in ids:
                counts[v] = counts.get(v, 0) + 1
        if counts:
            main_id = max(counts, key=counts.get)
            main_cells = lab == main_id
        else:
            # Every point here needs a lower posture: the most common one
            # sets the main walkway.
            p0, ids0 = next(iter(comps.values()))
            main_id, main_cells = ids0[0], labs[p0][1] == ids0[0]
        for name, x, y, p in walk:
            if name not in comps:
                continue
            p, ids = comps[name]
            # Join through the easier of the two postures: a crawl point is
            # reached by crawling from the walkway, a standing point in a
            # crouch-height attic by crouching to it.
            q = max(p, stance, key=EASE.index)
            if q == p:
                via = set(ids)
            else:
                i, j = plan.ij(x, y)
                r = int(0.4 / CELL)
                win = labs[q][1][max(i - r, 0) : i + r + 1, max(j - r, 0) : j + r + 1]
                via = {v for v in np.unique(win) if v}
            joined = set(np.unique(labs[q][1][main_cells])) - {0}
            if via & joined:
                reached.add(name)
            else:
                how = f"{POSTURES[q][1]} m of clear floor" + ("" if q == "stand" else f" ({q}ing)")
                fail("walk", f"{tag}'{name}' at ({x:.2f}, {y:.2f}) can't be reached from the main walkway through {how}", (x, y))
        # Seats: reachable from the main network through SEAT_GAP.
        reach = label(erode(free, SEAT_GAP / 2))
        joined = set(np.unique(reach[main_cells])) - {0}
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
                fail("walk", f"{tag}{s['piece']} at ({p[0]:.2f}, {p[1]:.2f}) is boxed in: no {SEAT_GAP} m gap to it from the walkway", p)
        band = main_cells | band
        lab = np.where(main_cells, main_id, lab)

    if target:
        openings = [l["opening"] for l in links if lv in (l["lower"], l["upper"])]
        draw(target, plan, props, band, lab, main_id, seated, walk, holes[stance] if raw is not None else None, openings)
    return reached


def check_links(items, links, levels, reached, skip):
    """Stairs, ladders and hatches between levels: the climb reaches both
    floors, the opening is big enough and clear, both ends are on their
    level's walkway, and every level joins the main floor."""
    for link in links:
        name = link["name"]
        x0, y0, x1, y1 = link["opening"]
        lo_z, top = link["lower"]["floor"], link["top"]
        at = ((x0 + x1) / 2, (y0 + y1) / 2)
        if link["kind"] == "hatch" and min(x1 - x0, y1 - y0) < OPENING - 1e-4:
            fail("link", f"{name}: opening {100 * (x1 - x0):.0f} x {100 * (y1 - y0):.0f} cm (want at least {100 * OPENING:.0f} cm each way)", at)
        if link["kind"] == "edge" and max(x1 - x0, y1 - y0) < OPENING - 1e-4:
            fail("link", f"{name}: gap {100 * max(x1 - x0, y1 - y0):.0f} cm wide (want at least {100 * OPENING:.0f} cm)", at)
        for end, (x, y) in (("foot", link["foot"]), ("head", link["head"])):
            dx = max(x0 - x, 0, x - x1)
            dy = max(y0 - y, 0, y - y1)
            if math.hypot(dx, dy) > LINK_REACH:
                fail("link", f"{name}: {end} at ({x:.2f}, {y:.2f}) is {math.hypot(dx, dy):.1f} m from the opening (want {LINK_REACH})", (x, y))
        if link["piece"]:
            got = [(lo, hi) for piece, o, lo, hi, _ in items if piece == link["piece"]]
            if not got:
                fail("link", f"{name}: no objects in piece {link['piece']}", at)
            else:
                lo = min(g[0][2] for g in got)
                hi = max(g[1][2] for g in got)
                if lo > lo_z + 0.05:
                    fail("link", f"{name}: {link['piece']} stops {100 * (lo - lo_z):.0f} cm above the {link['lower']['name']} floor", at)
                if hi < top - STEP:
                    fail("link", f"{name}: {link['piece']} stops {100 * (top - hi):.0f} cm short of the {link['upper']['name']} floor (the last step off may be {100 * STEP:.0f} cm)", at)
        # The way through: from half a metre under the opening's rim (a
        # hatch) or from the upper floor (onto an edge) to the upper
        # level's head height above it, nothing but the climb itself and
        # the parts that move out of the way (hatch, trapdoor).
        z_lo = top - 0.5 if link["kind"] == "hatch" else top + 0.05
        z_hi = top + POSTURES[link["upper"]["posture"]][0]
        leave = link["moving"] | ({link["piece"]} if link["piece"] else set())
        up = Vector((0, 0, 1))
        hits = {}
        for piece, o, lo, hi, _ in items:
            if piece in leave or piece in hits or hi[2] < z_lo or lo[2] > z_hi or tree(o) is None:
                continue
            if hi[0] < x0 or lo[0] > x1 or hi[1] < y0 or lo[1] > y1:
                continue
            t = tree(o)
            for x in np.arange(max(x0, lo[0]) + 0.03, min(x1, hi[0]) - 0.03 + 1e-6, CELL):
                for y in np.arange(max(y0, lo[1]) + 0.03, min(y1, hi[1]) - 0.03 + 1e-6, CELL):
                    hit = t.ray_cast(Vector((x, y, z_lo)), up, z_hi - z_lo)
                    if hit[0] is not None:
                        hits[piece] = (o.name, hit[0])
                        break
                if piece in hits:
                    break
        for piece, (oname, p) in hits.items():
            fail("link", f"{name}: {piece} ({oname}) blocks the opening at ({p.x:.2f}, {p.y:.2f}, {p.z:.2f})", (p.x, p.y))
    # Every level people walk must join the main floor through links whose
    # two ends are on their levels' walkways.
    graph = {lv["name"]: set() for lv in levels}
    for link in links:
        a, b = link["lower"]["name"], link["upper"]["name"]
        if f"{link['name']} foot" in reached.get(a, ()) and f"{link['name']} head" in reached.get(b, ()):
            graph[a].add(b)
            graph[b].add(a)
    seen, todo = {"main"}, ["main"]
    while todo:
        for n in graph[todo.pop()]:
            if n not in seen:
                seen.add(n)
                todo.append(n)
    for lv in levels:
        if lv["walk"] and lv["reachable"] and lv["name"] not in seen:
            fail("link", f"the {lv['name']} level can't be reached from the main floor: no stair or ladder whose two ends are on the walkways joins it")

def draw(path, plan, props, band, lab, main_id, seated, walk, holes=None, openings=()):
    from PIL import Image, ImageDraw

    s = 4  # pixels per cell
    img = np.full((plan.ny, plan.nx, 3), 250, np.uint8)
    if holes is not None:
        img[holes] = (214, 222, 238)  # no footing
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
    for x0, y0, x1, y1 in openings:
        a, b = px(x0, y1), px(x1, y0)
        d.rectangle([a[0], a[1], b[0], b[1]], outline=(230, 130, 0), width=3)
    for name, x, y, p in walk:
        a = px(x, y)
        colour = (0, 120, 0) if p == "stand" else (150, 90, 0)
        d.rectangle([a[0] - 5, a[1] - 5, a[0] + 5, a[1] + 5], outline=colour, width=2)
        d.text((a[0] + 7, a[1] - 6), name if p == "stand" else f"{name} ({p})", fill=colour)
    for check, msg, at in fails:
        if at is None:
            continue
        a = px(*at[:2])
        d.ellipse([a[0] - 9, a[1] - 9, a[0] + 9, a[1] + 9], outline=(220, 20, 20), width=3)
    im.save(path)
    print(f"map: {path}")


if __name__ == "__main__":
    main()
