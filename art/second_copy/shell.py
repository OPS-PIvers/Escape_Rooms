"""The building: floors, walls, ceilings, the rotunda's drum and dome,
the clerestory and the light that comes in, the doorways and their
architraves, the fire doors and the storage room's doors."""

from contextlib import contextmanager
from math import acos, atan2, ceil, cos, hypot, pi, sin, tau

import studio
from props import doors, entrance, exhibits, museum
from props import finishes as F
from shared import (
    APOTHEM, ARCH_H, ARCH_W, CLERESTORY, DOME_TOP, DOOR_HEAD, DOOR_W, DOORWAYS, EXIT_DOOR, FACE_W, FIRE, G1, G1_DIORAMA, G1_TOOLS_CASE, G2, G3, G4, G5, G6,
    GALLERY_H, HALL_H, HALL_L, HALL_W, LUNETTE, OCULUS, ROT, ROT_NORTH, ROT_R, ROT_SOUTH, ROT_WALL, SIDES, STORE_DOOR,
    STORE_H, STORE_W, STORE_Y0, STORE_Y1, STRING, TITLES, WALL_T, face,
)
from studio import box, cyl, ebony, group, item, lathe, light, material, mesh, oak, ring, text, wood


@contextmanager
def run(a, b):
    """Work in a wall's frame: local x runs from a to b (0..length), the
    wall face is y = 0 and the room is on the -Y side (to the right of
    the direction a -> b)."""
    yaw = atan2(b[1] - a[1], b[0] - a[0])
    with group((a[0], a[1], 0), rot=(0, 0, yaw)):
        yield hypot(b[0] - a[0], b[1] - a[1])


def skin(length, h, holes=(), m=None, z0=0.0, y=0.0, reveal=0.0, dado=0.0, lap=0.0):
    """A wall's room face as one watertight mesh over local x 0..length,
    z0..h, facing -Y at y, with the holes (u0, u1, zlo, zhi) left open.
    Separate strips meeting at an opening leave rasterising cracks along
    their joints, and the dark insides of the wall show through them as
    hairlines; one mesh on a shared grid has no such joints. `dado` cuts
    the face at the top of a wainscot, so the light on the plaster above
    isn't mixed with the dark behind the panelling. `lap` runs both ends on
    past the corner, a few millimetres behind the neighbour's face, so no
    hairline shows where two skins meet."""
    m = m or F.museum_plaster
    us = sorted({0.0, length} | {e for hole in holes for e in hole[:2] if 0 < e < length})
    zs = sorted({z0, h} | {e for hole in holes for e in hole[2:] if z0 < e < h} | ({dado} if dado else set()))
    # Each row of cells merges into as few quads as its holes allow:
    # light-chart seams show on a split down a plain wall, never on a
    # cut along a hole's edge.
    verts, faces = [], []
    for j in range(len(zs) - 1):
        z0_, z1_ = zs[j], zs[j + 1]
        zm = (z0_ + z1_) / 2
        run_start = None
        for i in range(len(us)):
            open_ = i < len(us) - 1 and not any(a < (us[i] + us[i + 1]) / 2 < b and lo < zm < hi for a, b, lo, hi in holes)
            if open_ and run_start is None:
                run_start = us[i]
            if not open_ and run_start is not None:
                k = len(verts)
                u0_, u1_ = run_start - lap * (run_start == 0), us[i] + lap * (us[i] == length)
                verts += [(u0_, y, z0_), (u1_, y, z0_), (u1_, y, z1_), (u0_, y, z1_)]
                faces.append((k, k + 1, k + 2, k + 3))
                run_start = None
    # Line each opening back to `reveal`, where the masonry begins.
    if reveal:
        r = y + reveal
        for a, b, lo, hi in holes:
            a, b, lo, hi = max(a, 0.0), min(b, length), max(lo, z0), min(hi, h)
            quads = []
            if a > 0:
                quads.append([(a, y, lo), (a, r, lo), (a, r, hi), (a, y, hi)])
            if b < length:
                quads.append([(b, y, lo), (b, y, hi), (b, r, hi), (b, r, lo)])
            if hi < h and not any(q[2] <= hi + 1e-6 < q[3] and q[0] < b and q[1] > a for q in holes if q[2] >= hi - 1e-6):
                quads.append([(a, y, hi), (a, r, hi), (b, r, hi), (b, y, hi)])
            if lo > z0 and not any(q[3] >= lo - 1e-6 and q[2] < lo and q[0] < b and q[1] > a for q in holes if q[3] <= lo + 1e-6):
                quads.append([(a, y, lo), (b, y, lo), (b, r, lo), (a, r, lo)])
            # Each its own object: the layout check reads an object's
            # convex hull as its footprint, and one hull round both sides
            # of a doorway would wall it up.
            for quad in quads:
                mesh("Reveal", quad, [(0, 1, 2, 3)], m)
    mesh("Wall", verts, faces, m)


# The masonry behind each wall's skin: it gives the walls their volume
# for the layout check and the walk map, but stage.py leaves it out of
# the export. Drawn, its joints meet edge-on just behind the skin and
# flicker through it at a distance (a coarse depth buffer can't part
# them), as hairlines over every opening.
MASONRY = material("Masonry core", "808080", 0.9)


def solid(length, h, holes=(), t=WALL_T, m=None, z0=0.0, dado=0.0, lap=0.0):
    """A wall from local x 0..length, z0..h, thickness t behind the face,
    with rectangular holes (u0, u1, zlo, zhi). Holes may share a run of
    the wall (a doorway under a window). What shows is a watertight
    skin() with reveals through the full thickness; the masonry behind
    it is MASONRY."""
    m = m or F.museum_plaster
    skin(length, h, holes, m, z0, reveal=t, dado=dado, lap=lap)
    cuts = sorted({0.0, length} | {e for hole in holes for e in hole[:2] if 0 < e < length})
    for u0, u1 in zip(cuts, cuts[1:]):
        mid = (u0 + u1) / 2
        gaps = sorted((lo, hi) for a, b, lo, hi in holes if a < mid < b)
        z = z0
        for lo, hi in gaps + [(h, h)]:
            if lo > z + 1e-6:
                box(mid, t / 2, (z + lo) / 2, u1 - u0, t, lo - z, MASONRY, 0)
            z = max(z, hi)


def stretch(u0, u1, fn, *args, **kw):
    """Build a centred kit piece (wainscot, cornice...) over local x u0..u1."""
    if u1 - u0 < 0.05:
        return
    with group(((u0 + u1) / 2, 0, 0)):
        fn(u1 - u0, *args, **kw)


def spans(length, holes, pad=0.0):
    """The runs of wall between holes, as (u0, u1)."""
    out, u = [], 0.0
    for hole in sorted(holes):
        u0, u1 = hole[0], hole[1]
        if u0 - pad > u:
            out.append((u, u0 - pad))
        u = u1 + pad
    if u < length:
        out.append((u, length))
    return out


def cut(runs, gaps):
    """Runs (u0, u1) with the gaps (g0, g1) taken out of them."""
    for g0, g1 in gaps:
        out = []
        for u0, u1 in runs:
            if g1 <= u0 or g0 >= u1:
                out.append((u0, u1))
                continue
            if g0 > u0:
                out.append((u0, g0))
            if g1 < u1:
                out.append((g1, u1))
        runs = out
    return runs


# Pilaster pedestals stand a little above the 1.12 m wainscot they stop.
DADO = 1.2
# Where the light on the plaster starts over: just under the top of that
# wainscot (1.137), behind the bevel along its cap's back edge.
CAP = 1.131


def big_lathe(x, y, z, profile, m, n, rot=(0, 0, 0)):
    """studio.lathe without its segment cap: the cap keeps small turned
    props light, but a dome or a floor ring metres across needs every
    segment it asks for, or it shows as a polygon."""
    return studio.obj(m.name, studio.turned(tuple(profile), m, n, tau), (x, y, z), rot)


def big_ring(x, y, z, r, minor, m, n):
    count = 10
    return big_lathe(x, y, z, [(r + minor * cos(i * tau / count), minor * sin(i * tau / count)) for i in range(count + 1)], m, n)


# ---- Floors ------------------------------------------------------------------


def stone_floor(x0, y0, x1, y1, tile=0.61, border=0.3):
    """Honed limestone tiles laid square with a black marble border, each
    tile its own slab. They butt: a hairline gap would break into dashes at
    a distance, so the shader rules the joints (view.js, `joints`)."""
    box((x0 + x1) / 2, (y0 + y1) / 2, -0.06, x1 - x0, y1 - y0, 0.1, F.limestone_dark, 0)
    for x in (x0 + border / 2, x1 - border / 2):
        box(x, (y0 + y1) / 2, -0.006, border, y1 - y0, 0.012, F.marble_black, 0)
    for y in (y0 + border / 2, y1 - border / 2):
        box((x0 + x1) / 2, y, -0.006, x1 - x0 - 2 * border, border, 0.012, F.marble_black, 0)
    ix0, ix1, iy0, iy1 = x0 + border, x1 - border, y0 + border, y1 - border
    nx = max(1, round((ix1 - ix0) / tile))
    ny = max(1, round((iy1 - iy0) / tile))
    tw, td = (ix1 - ix0) / nx, (iy1 - iy0) / ny
    for i in range(nx):
        for j in range(ny):
            # A darker inset tile on a regular grid, every fourth tile
            # each way, centred on the room's axis.
            inset = (abs(2 * i + 1 - nx) - (nx + 1) % 2) % 8 == 0 and (abs(2 * j + 1 - ny) - (ny + 1) % 2) % 8 == 0
            m = F.limestone_dark if inset else F.limestone_floor
            box(ix0 + (i + 0.5) * tw, iy0 + (j + 0.5) * td, -0.006, tw, td, 0.012, m, 0)


# Boards from one mill run: four near tones, no two rows alike.
FLOOR_OAKS = [lambda: F.floor_oak_1, lambda: F.floor_oak_1, lambda: F.floor_oak_2, lambda: F.floor_oak_2, lambda: F.floor_oak_3, lambda: F.floor_oak_4]


def board_floor(x0, y0, x1, y1, width=0.14):
    """Quarter-sawn oak boards of random lengths, running along y."""
    box((x0 + x1) / 2, (y0 + y1) / 2, -0.04, x1 - x0, y1 - y0, 0.06, ebony, 0)
    cols = round((x1 - x0) / width)
    w = (x1 - x0) / cols
    for c in range(cols):
        y = y0
        while y < y1 - 0.01:
            length = min(y1 - y, studio.R(0.9, 2.2))
            # Only the short joints are gaps. The long ones run for metres
            # and break into dots at a distance, so the shader rules them
            # (view.js, `joints`), one every `w` from the hall's side.
            box(x0 + (c + 0.5) * w, y + length / 2, -0.006, w, length - 0.003, 0.012, studio.rng.choice(FLOOR_OAKS)(), 0)
            y += length


def concrete_floor(x0, y0, x1, y1):
    # Its saw-cut control joints, every 2 m, are ruled by the shader too
    # (view.js, `joints`).
    box((x0 + x1) / 2, (y0 + y1) / 2, -0.05, x1 - x0, y1 - y0, 0.1, F.sealed_concrete, 0.002)


def rose_floor(cx, cy, r):
    """The rotunda's floor: concentric rings of limestone and black
    marble round an eight-point compass star in verde and black."""
    big_lathe(cx, cy, -0.11, [(0, 0), (r + 0.28, 0), (r + 0.28, 0.1), (0, 0.1)], F.limestone_dark, n=144)
    # The outer ring reaches the drum's corners and stops inside its walls.
    rings = [(r + 0.28, F.limestone), (r - 0.35, F.marble_black), (r - 0.55, F.limestone), (2.3, F.marble_black), (2.15, F.limestone_dark), (1.75, F.limestone)]
    # The centre disc stops under the brass boss: a ring of quads, not a
    # fan of slivers round one vertex.
    # Ring tops are cut into steps of about 10 cm: a lathe's faces take
    # vertex light, and a vertex 2 m from the next smears a bench's shade
    # across the floor.
    for (ro, m), (ri, _) in zip(rings, rings[1:] + [(0.12, None)]):
        # The centre disc, under the bench, is cut finer still.
        step, n = (0.035, 420) if ri < 1 else (0.1, 160)
        k = max(1, ceil((ro - ri) / step))
        top = [(ro - 0.002 - (ro - 0.002 - ri) * i / k, 0.012) for i in range(k + 1)]
        big_lathe(cx, cy, -0.012, [(ri, 0.0), (ro - 0.002, 0.0)] + top, m, n=n)
    # The 24 radial joints across the broad limestone band are ruled by the
    # shader (view.js, `joints`).
    # Eight-point star: long points verde, short black.
    for k in range(8):
        a = k * tau / 8
        long_ = k % 2 == 0
        tip = 1.7 if long_ else 1.15
        half = 0.32 if long_ else 0.26
        m = F.marble_green if long_ else F.marble_black
        verts = [(0, 0, 0.001 if long_ else 0.0008), (tip * cos(a), tip * sin(a), 0.001 if long_ else 0.0008)]
        for s in (-1, 1):
            b = a + s * pi / 8
            verts.append((half * cos(b), half * sin(b), 0.001 if long_ else 0.0008))
        with group((cx, cy, 0)):
            # The inlay lies under a millimetre above the floor, below the
            # baker's sample points on it, so it casts no false contact
            # shade on the marble round it.
            # A fine grid, not two triangles: the star takes vertex light,
            # and a bench's shade should stay under the bench instead of
            # spreading along the whole point from the shared centre.
            c0, l0, t0, r0 = verts[0], verts[2], verts[1], verts[3]
            g = 28
            grid = []
            for i in range(g + 1):
                for j in range(g + 1):
                    u, v = i / g, j / g
                    grid.append(tuple((1 - u) * (1 - v) * c0[q] + u * (1 - v) * l0[q] + u * v * t0[q] + (1 - u) * v * r0[q] for q in range(3)))
            faces = [(i * (g + 1) + j, (i + 1) * (g + 1) + j, (i + 1) * (g + 1) + j + 1, i * (g + 1) + j + 1) for i in range(g) for j in range(g)]
            mesh("Star", grid, faces, m)
    # The brass boss, let in nearly flush: its own piece, which throws no
    # shade on the star's points round it (stage.py).
    with item("floor-boss"):
        cyl(cx, cy, 0.0022, 0.142, 0.0024, F.limestone, n=64)
        lathe(cx, cy, 0, [(0.1375, 0.001), (0.1375, 0.0042), (0.14, 0.0052), (0.1465, 0.0052), (0.149, 0.0042), (0.149, 0.0)][::-1], studio.brass, n=96)


# ---- Hall -----------------------------------------------------------------------


def hall_side(side):
    """One long wall of the hall (side -1 west, +1 east), built in its
    own frame. Holes: three gallery doorways and three clerestory windows."""
    x = side * HALL_W
    # Room on the right: the west wall runs north (y up), the east wall south.
    a, b = ((x, 0), (x, HALL_L)) if side < 0 else ((x, HALL_L), (x, 0))
    holes, keys = [], []
    for key, (s, y) in DOORWAYS.items():
        if (s == "west") == (side < 0):
            u = y if side < 0 else HALL_L - y
            holes.append((u - DOOR_W / 2, u + DOOR_W / 2, 0, DOOR_HEAD))
            keys.append(key)
    windows = []
    for y in (4.0, 12.0, 20.0):
        u = y
        windows.append((u - 1.3, u + 1.3, CLERESTORY[0], CLERESTORY[1]))
    with run(a, b) as L:
        solid(L, HALL_H + 0.2, holes + windows, dado=CAP)
        # Wainscot between the doorways, stopping against
        # each pilaster's pedestal.
        piers = (0.25, 8.0, 16.0, L - 0.25)
        half = museum.pedestal_half(0.46)
        for u0, u1 in cut(spans(L, holes, 0.22), [(u - half, u + half) for u in piers]):
            stretch(u0, u1, museum.wainscot, 1.12)
        # String course at the galleries' roof line, and the cornice.
        stretch(0, L, museum.cornice, STRING, F.limestone, F.limestone_dark, (1, 1))
        stretch(0, L, museum.cornice, HALL_H - 0.02, oak, ebony, (1, 1))
        # Pilasters between the bays, carrying the beams overhead.
        for u in piers:
            with group((u, 0, 0)):
                museum.pilaster(STRING - 0.25, 0.46, dado=DADO)
        # Doorway architraves.
        for (u0, u1, _, head), key in zip(holes, keys):
            architrave(u0, u1, head)
            doorway_title((u0 + u1) / 2, head, key)
        # Each window has a sun of its own, far outside; a blind between
        # them, over the galleries' roof, keeps it out of the next one.
        if side < 0:
            with item("sun-blinds"):
                for u in (8.0, 16.0):
                    box(u, 4.0, 7.6, 0.1, 6.8, 5.6, F.slot_dark, 0)
        # Clerestory windows: deep reveal, oak sash, glowing glass.
        for u0, u1, lo, hi in windows:
            clerestory(u0, u1, lo, hi, sun=side < 0)


def architrave(u0, u1, head):
    """Stone architrave round a gallery doorway, with a keystone and a
    cornice above, in a +Y wall frame."""
    w = u1 - u0
    c = (u0 + u1) / 2
    for u in (u0 - 0.11, u1 + 0.11):
        # Let 1.2 cm into the wall, so its back bevel leaves no slit against
        # the stone that lines the opening.
        box(u, -0.044, head / 2, 0.22, 0.112, head, F.limestone, 0.008)
        box(u, -0.105, head / 2, 0.16, 0.01, head - 0.1, F.limestone_dark, 0.003)
    box(c, -0.05, head + 0.13, w + 0.44, 0.1, 0.26, F.limestone, 0.008)
    box(c, -0.09, head + 0.13, 0.32, 0.18, 0.3, F.limestone_dark, 0.01)
    for dz, grow, d, hh in [(0.3, 0.55, 0.14, 0.05), (0.36, 0.62, 0.18, 0.08), (0.43, 0.7, 0.22, 0.05)]:
        box(c, -d / 2, head + dz, w + grow, d, hh, F.limestone_dark, 0.006)
    reveals(u0, u1, head)


def reveals(u0, u1, head, cap=True):
    """Stone lining an opening through the wall's thickness, in a +Y wall
    frame, with a black marble saddle; `cap` lines its head too."""
    w, c = u1 - u0, (u0 + u1) / 2
    # Each side is a plinth and four courses of stone, bevelled at their
    # joints, with a darker bed behind.
    for s, u in ((1, u0), (-1, u1)):
        # (It stops short of the courses' ends, or the two would flicker.)
        box(u + s * 0.015, WALL_T / 2, head / 2, 0.03, WALL_T - 0.012, head, F.limestone_dark, 0)
        box(u + s * 0.024, WALL_T / 2, 0.14, 0.048, WALL_T, 0.28, F.limestone, 0.005)
        step = (head - 0.28) / 4
        for i in range(4):
            box(u + s * 0.02, WALL_T / 2, 0.28 + step * (i + 0.5), 0.04, WALL_T, step - 0.003, F.limestone, 0.005)
    for i in range(3 if cap else 0):
        box(c + (i - 1) * w / 3, WALL_T / 2, head - 0.02, w / 3 - 0.003, WALL_T, 0.04, F.limestone, 0.005)
    box(c, WALL_T / 2, 0.004, w + 0.04, WALL_T + 0.1, 0.008, F.marble_black, 0.002)


def casing(u0, u1, head):
    """The gallery side of a doorway: an oak casing 22 cm wide, standing on
    plinth blocks, with a bead round the opening and a cap over the head.
    Drawn in a wall's frame."""
    w, c, full = u1 - u0, (u0 + u1) / 2, 0.22
    top = head + full
    for s, u in ((-1, u0), (1, u1)):
        box(u + s * full / 2, -0.03, 0.12, full, 0.08, 0.24, oak, 0.006)
        box(u + s * full / 2, -0.02, (0.24 + top) / 2, full - 0.008, 0.06, top - 0.24, oak, 0.005)
        box(u + s * 0.028, -0.055, (0.24 + head) / 2, 0.022, 0.016, head - 0.24 + 0.056, oak, 0.006)
        box(u + s * (full - 0.026), -0.057, (0.24 + top) / 2, 0.036, 0.022, top - 0.24, ebony, 0.006)
    # 3 mm under the top of the opening, whose plaster it would else flicker
    # with, seen past the stone's bevel.
    box(c, -0.02, head + full / 2 - 0.0015, w - 0.001, 0.06, full + 0.003, oak, 0.005)
    box(c, -0.055, head + 0.028, w + 0.034, 0.016, 0.022, oak, 0.006)
    box(c, -0.057, top - 0.026, w + 2 * full - 0.08, 0.022, 0.036, ebony, 0.006)
    box(c, -0.045, top + 0.018, w + 2 * full + 0.05, 0.09, 0.036, oak, 0.008)
    box(c, -0.052, top + 0.044, w + 2 * full + 0.09, 0.104, 0.018, oak, 0.005)


def doorway_title(u, head, key):
    """The gallery's name cut in a bronze plaque above its doorway."""
    numeral, name = TITLES[key]
    with group((u, -0.12, head + 0.785)):
        name_board(numeral, name)


def name_board(over, name):
    """A sign to read from the far end of the hall: a small line over a
    name set as large as its board takes, on two lines if it's long."""
    w, h, room = 2.8, 0.6, 2.58
    sign_board(w, h)
    size = lambda t: room / (exhibits.width(t, 1.0, "Serif-Bold") * 1.06)
    one = size(name) > 0.185
    # The small line sits over the name, closer in where that is one line.
    text(over, 0, -0.012, 0.165 if one else 0.225, 0.082, F.sign_gold, "Serif-Bold", spacing=1.4)
    if one:
        text(name, 0, -0.012, -0.055, min(0.25, size(name)), F.sign_gold, "Serif-Bold", spacing=1.05)
        return
    words = name.split()
    k = min(range(1, len(words)), key=lambda i: max(exhibits.width(" ".join(p), 1.0, "Serif-Bold") for p in (words[:i], words[i:])))
    lines = [" ".join(words[:k]), " ".join(words[k:])]
    s = min(0.2, *(size(t) for t in lines))
    for i, line in enumerate(lines):
        text(line, 0, -0.012, 0.055 - i * 0.215, s, F.sign_gold, "Serif-Bold", spacing=1.05)


def sign_board(w, h):
    """The dark bronze board every sign in the wing is lettered on."""
    box(0, 0.005, 0, w, 0.02, h, F.sign_bronze, 0.004)
    museum.trim(0, -0.008, 0, w + 0.02, h + 0.02, 0.024, 0.014, F.sign_gold)


def clerestory(u0, u1, lo, hi, sun=False):
    w = u1 - u0
    c = (u0 + u1) / 2
    for u in (u0 + 0.03, u1 - 0.03):
        # A step back from the wall's face: flush, the joint between the two
        # shows as a dark slit.
        box(u, WALL_T / 2 + 0.006, (lo + hi) / 2, 0.06, WALL_T - 0.012, hi - lo, F.museum_plaster, 0.004)
    box(c, WALL_T / 2, lo + 0.02, w, WALL_T + 0.08, 0.05, F.limestone, 0.004)
    # Sash: four lights wide, three high, oak bars.
    gy = WALL_T * 0.6
    # The glass lets the sun through: it is its own piece, left out of the
    # shadow casters (stage.py).
    with item("sky-glass"):
        box(c, gy + 0.03, (lo + hi) / 2, w - 0.13, 0.02, hi - lo - 0.06, F.clerestory_glass, 0)
    for i in range(5):
        u = u0 + 0.05 + (w - 0.1) * i / 4
        box(u, gy, (lo + hi) / 2, 0.05, 0.06, hi - lo - 0.04, oak, 0.004)
    for k in range(4):
        z = lo + 0.04 + (hi - lo - 0.08) * k / 3
        box(c, gy, z, w - 0.06, 0.06, 0.05, oak, 0.004)
    # Afternoon sky through the glass, falling into the hall.
    light((c, -0.2, (lo + hi) / 2), 105, "e8eef5", w * 0.9, (c, -4.0, 0.0), hi - lo - 0.2)
    if sun:
        # Low afternoon sun from the south-west, far outside, so the sash
        # throws its bars across the floor and the far wall.
        light((c - 2.0, 7.5, (lo + hi) / 2 + 4.6), 15000, "ffd9a8", 0.5, (c + 0.6, -7.6, 0.2))


def hall_ends():
    """The south wall, the wing's front entrance until the museum grew out
    past it, now its fire doors; and the north wall with the arch to the
    rotunda's vestibule."""
    # South wall: runs east to west so the room is on its right.
    fire = (HALL_W - FIRE[1], HALL_W - FIRE[0], 0, FIRE[2])
    arched = (HALL_W - LUNETTE[0] - 0.33, HALL_W + LUNETTE[0] + 0.33, LUNETTE[1] - 0.06, LUNETTE[1] + LUNETTE[0] + 0.23)
    with run((HALL_W, 0), (-HALL_W, 0)) as L:
        # The wall stops behind the door's frame, not flush with its face.
        solid(L, HALL_H + 0.2, [(fire[0] - 0.03, fire[1] + 0.03, 0, fire[3] + 0.03), arched], t=WALL_T, dado=CAP)
        # The carved doorway, the clock on it and the arched window above.
        c = (fire[0] + fire[1]) / 2
        with group((c, 0, 0)):
            half_w, ledge = entrance.stone_doorway(FIRE[1] - FIRE[0] + 0.12, FIRE[2] + 0.06, ("THIS WING WAS BUILT IN 1915", "FOR THE PEOPLE OF MINNESOTA"))
            with group((0, 0, ledge)):
                entrance.entrance_clock(0.29)
            with group((0, 0, LUNETTE[1])):
                entrance.lunette(LUNETTE[0], WALL_T)
        # The sky through it, falling into the hall.
        light((c, -0.2, LUNETTE[1] + 0.7), 105, "e8eef5", 2.3, (c, -5.0, 0.0), 1.2)
        # Up to the side walls' corner pedestals.
        for u0, u1 in cut(spans(L, [(c - half_w, c + half_w)]), [(-1, 0.13), (L - 0.13, L + 1)]):
            stretch(u0, u1, museum.wainscot, 1.12)
        stretch(0, L, museum.cornice, STRING, F.limestone, F.limestone_dark, (1, 1))
        stretch(0, L, museum.cornice, HALL_H - 0.02, oak, ebony, (1, 1))
        # Fire door frame and two steel leaves, closed and locked.
        doors.frame(fire[0], fire[1], FIRE[2], depth=WALL_T + 0.02, m=F.fire_door, w=0.06)
        with item("fire-doors"):
            half = (fire[1] - fire[0]) / 2
            with group((fire[0] + 0.003, 0.05, 0.003)):
                museum.steel_leaf(half - 0.005, FIRE[2] - 0.009)
            with group((fire[1] - 0.003, 0.05, 0.003)):
                museum.steel_leaf(half - 0.005, FIRE[2] - 0.009, hand=-1)
            # The saddle, and the stop they close against, so no daylight shows
            # under them.
            box(c, 0.05, 0.00125, fire[1] - fire[0] + 0.02, 0.12, 0.0025, F.alu, 0)
            box(c, 0.09, 0.011, fire[1] - fire[0] - 0.004, 0.034, 0.022, F.alu, 0.002)
            # The strip on one leaf that covers where they meet.
            box(c, 0.0255, FIRE[2] / 2, 0.05, 0.006, FIRE[2] - 0.03, F.fire_door, 0.0015)
            # An alarmed exit, and it says so on both leaves.
            for u in ((fire[0] + c) / 2, (fire[1] + c) / 2):
                # On the raised field of the leaf's upper panel (0.0185), as
                # a mark: a shadow this tight smears the field's edges black.
                with item(museum.MARKS):
                    box(u, 0.0165, 1.46, 0.58, 0.004, 0.3, F.flag_red, 0.001)
                    for q, (line, size) in enumerate((("EMERGENCY EXIT ONLY", 0.043), ("PUSH BAR TO OPEN", 0.036), ("ALARM WILL SOUND", 0.043))):
                        text(line, u, 0.0138, 1.545 - q * 0.082, size, F.flag_white, "Sans-Bold")
        # A lit exit sign on the lintel over them, its letters big enough to
        # read from the far end of the hall.
        with group((c, -0.1, FIRE[2] + 0.215)):
            box(0, 0, 0, 0.56, 0.05, 0.22, F.exit_sign, 0.01)
            box(0, -0.0255, 0, 0.52, 0.002, 0.18, F.exit_glow, 0)
            text("EXIT", 0, -0.028, 0.0, 0.172, F.exit_letters, "Sans-Bold", spacing=1.12)
    # North wall with the arch: runs west to east.
    arch = (HALL_W - ARCH_W / 2, HALL_W + ARCH_W / 2, 0, ARCH_H)
    with run((-HALL_W, HALL_L), (HALL_W, HALL_L)) as L:
        solid(L, HALL_H + 0.2, [arch], t=WALL_T, dado=CAP)
        # Up to the side walls' corner pedestals.
        for u0, u1 in cut(spans(L, [arch], 0.24), [(-1, 0.13), (L - 0.13, L + 1)]):
            stretch(u0, u1, museum.wainscot, 1.12)
        stretch(0, L, museum.cornice, STRING, F.limestone, F.limestone_dark, (1, 1))
        stretch(0, L, museum.cornice, HALL_H - 0.02, oak, ebony, (1, 1))
        architrave(arch[0], arch[1], ARCH_H)
        with group(((arch[0] + arch[1]) / 2, -0.12, ARCH_H + 0.785)):
            name_board("MINNESOTA THROUGH TIME", "THE ROTUNDA")


# What is cut in the drum's upper panels, by face: the state motto over the
# storage door, and the Dakota and Ojibwe names behind "Minnesota" and
# "Lake Superior" on the cross axis (words.py, glossary).
LETTERING = {
    6: (("L'ÉTOILE", "DU NORD"), "THE STAR OF THE NORTH"),
    9: (("MNI SÓTA", "MAKOCE"), "THE LAND WHERE THE WATERS REFLECT THE SKIES"),
    3: (("GICHIGAMI",), "THE GREAT SEA, LAKE SUPERIOR"),
}


def hall_ceiling():
    """Plaster ceiling with deep oak beams over the pilasters and coffers
    between them, and four dim pendant lanterns (the wing's after-hours
    lighting)."""
    box(0, HALL_L / 2, HALL_H + 0.1, 2 * HALL_W + 2 * WALL_T, HALL_L + 2 * WALL_T, 0.2, F.ceiling_plaster, 0)
    for y in (0.0, 8.0, 16.0, 24.0):
        yy = min(max(y, 0.25), HALL_L - 0.25)
        box(0, yy, HALL_H - 0.22, 2 * HALL_W, 0.42, 0.44, oak, 0.01)
        box(0, yy, HALL_H - 0.45, 2 * HALL_W, 0.3, 0.04, ebony, 0.006)
    for y0 in (0.0, 8.0, 16.0):
        for x in (-HALL_W / 3, HALL_W / 3):
            box(x, y0 + 4.0, HALL_H - 0.12, 0.22, 8.0 - 0.4, 0.24, oak, 0.008)
        for k in range(1, 4):
            box(0, y0 + k * 2.0, HALL_H - 0.1, 2 * HALL_W, 0.18, 0.2, oak, 0.008)
        # Coffer panels and egg-and-dart stand-in mouldings.
        for i in range(3):
            for j in range(4):
                x = -HALL_W + (i + 0.5) * 2 * HALL_W / 3
                y = y0 + (j + 0.5) * 2.0
                with group((x, y, HALL_H - 0.01), rot=(pi / 2, 0, 0)):
                    museum.trim(0, 0, 0, 2 * HALL_W / 3 - 0.32, 1.72, 0.04, 0.03, ebony)
    with item("lights"):
        for y in (6.0, 18.0):
            lantern(0, y, HALL_H - 0.45, 1.45)


def lantern(x, y, top, drop):
    """A bronze pendant lantern with milk-glass panels, on a chain,
    dimmed to the wing's after-hours level."""
    z = top - drop
    for k in range(int(drop / 0.08)):
        ring(x, y, top - 0.04 - k * 0.08, 0.018, 0.004, studio.bronze, rot=(pi / 2 * (k % 2), 0, 0), n=12)
    lathe(x, y, z, [(0, 0), (0.08, 0.0), (0.24, 0.12), (0.26, 0.55), (0.2, 0.62), (0.08, 0.7), (0.03, 0.78), (0, 0.8)], studio.bronze, n=8)
    for k in range(8):
        a = k * tau / 8 + tau / 16
        with group((x + 0.242 * cos(a), y + 0.242 * sin(a), z + 0.335), rot=(0, 0, a + pi / 2)):
            box(0, 0, 0, 0.17, 0.008, 0.38, F.lantern_glass, 0)
    light((x, y, z + 0.3), 55, "ffcf94", 0.2)


# ---- Rotunda ------------------------------------------------------------------


def dome_normal(a):
    """The dome shell's outward normal (r, z) at profile angle a."""
    nr = (DOME_TOP - ROT_WALL - 0.35) * cos(a)
    nz = (APOTHEM - 0.05 - OCULUS) * 0.99 * sin(a * 0.99)
    n = hypot(nr, nz)
    return nr / n, nz / n


def rotunda():
    cx, cy = ROT
    with item("floor"):
        rose_floor(cx, cy, APOTHEM)
    for k in range(SIDES):
        x, y, yaw = face(k)
        holes = []
        if k == 0:
            holes = [(FACE_W / 2 - ARCH_W / 2, FACE_W / 2 + ARCH_W / 2, 0, ARCH_H)]
        if k == 6:
            holes = [(FACE_W / 2 + STORE_DOOR[0], FACE_W / 2 + STORE_DOOR[1], 0, STORE_DOOR[2])]
        with group((x, y, 0), rot=(0, 0, yaw)), group((-FACE_W / 2, 0, 0)):
            # The wall stops behind the store door's frame, not flush with
            # its face.
            solid(FACE_W, ROT_WALL + 0.1, [(u0 - 0.03, u1 + 0.03, 0, top + 0.03) for u0, u1, _, top in holes] if k == 6 else holes, t=0.3, dado=CAP)
            if k == 6:
                # The keypad door to collections storage, opening inward.
                d0, d1 = holes[0][0], holes[0][1]
                doors.frame(d0, d1, STORE_DOOR[2], depth=0.32, m=ebony, w=0.07)
                doors.hang(d0, d1, STORE_DOOR[2], "store-door", hinge="left", y=0.27, swing=1.45, into=1, m=oak)
                # The stops it closes against, over the gaps at its edges.
                for u in (d0 + 0.009, d1 - 0.009):
                    box(u, 0.236, STORE_DOOR[2] / 2, 0.018, 0.018, STORE_DOOR[2], ebony, 0.002)
                box((d0 + d1) / 2, 0.236, STORE_DOOR[2] - 0.009, d1 - d0 - 0.036, 0.018, 0.018, ebony, 0.002)
                # Its casing: a flat board round the frame and a back band
                # deep enough for the wainscot's cap to die into.
                top = STORE_DOOR[2]
                for s, d in ((-1, d0), (1, d1)):
                    box(d + s * 0.05, -0.03, (top + 0.1) / 2, 0.1, 0.06, top + 0.1, ebony, 0.005)
                    box(d + s * 0.117, -0.0685, (top + 0.134) / 2, 0.034, 0.137, top + 0.134, ebony, 0.006)
                box((d0 + d1) / 2, -0.03, top + 0.05, d1 - d0 - 0.001, 0.06, 0.1, ebony, 0.005)
                box((d0 + d1) / 2, -0.0685, top + 0.117, d1 - d0 + 0.2, 0.137, 0.034, ebony, 0.006)
                # A bronze saddle where the rotunda's stone meets the
                # storage's concrete.
                box((d0 + d1) / 2, 0.22, 0.0013, d1 - d0, 0.46, 0.0026, studio.bronze, 0.001)
                with group((d1 + 0.27, -0.002, 1.35)), item("keypad"):
                    museum.keypad()
                with group(((d0 + d1) / 2, -0.04, STORE_DOOR[2] + 0.3)):
                    box(0, 0, 0, 1.06, 0.03, 0.27, F.sign_bronze, 0.004)
                    text("COLLECTIONS STORAGE", 0, -0.017, 0.045, 0.074, F.sign_gold, "Sans-Bold")
                    text("STAFF ONLY", 0, -0.017, -0.065, 0.054, F.sign_gold, "Sans-Bold", spacing=1.2)
            # The corner pilasters stand at 15 degrees to the face, so the
            # wainscot dies into the pedestal's side.
            corner = museum.pedestal_half(0.4) * cos(pi / SIDES) + 0.004
            # Against the store door the wainscot butts the casing's band.
            for u0, u1 in cut(spans(FACE_W, holes, 0.13 if k == 6 else 0.2), [(-1, corner), (FACE_W - corner, FACE_W + 1)]):
                stretch(u0, u1, museum.wainscot, 1.12)
            stretch(-0.25, FACE_W + 0.25, museum.cornice, STRING, F.limestone, F.limestone_dark)
            stretch(-0.25, FACE_W + 0.25, museum.cornice, ROT_WALL - 0.02, oak, ebony)
            if k == 0:
                # The arch fills this face from pilaster to pilaster, so
                # they are its jambs and the string course its lintel, over
                # a beam that carries it across the opening.
                reveals(holes[0][0], holes[0][1], ARCH_H, cap=False)
                box(FACE_W / 2, 0.12, ARCH_H - 0.1, ARCH_W, 0.36, 0.2, F.limestone, 0.004)
            # The upper drum: a moulded stone panel on every face, and the
            # state motto cut over the storage door, facing the entrance.
            lo, hi = STRING + 0.06, ROT_WALL - 0.22
            zc, ph = (lo + hi) / 2 + 0.02, hi - lo - 0.42
            museum.trim(FACE_W / 2, -0.02, zc, FACE_W - 0.8, ph, 0.08, 0.04, F.dome_stone)
            museum.trim(FACE_W / 2, -0.03, zc, FACE_W - 0.98, ph - 0.18, 0.025, 0.03, F.dome_stone)
            if k in LETTERING:
                # Its own piece, so it draws after the wall it is cut in.
                heads, sub = LETTERING[k]
                with item("motto"):
                    for q, head in enumerate(heads):
                        text(head, FACE_W / 2, -0.0025, zc + 0.12 + ((len(heads) - 1) / 2 - q) * 0.31, 0.27, studio.bronze, "Serif-Bold", spacing=1.1)
                    text(sub, FACE_W / 2, -0.0025, zc + 0.12 - (len(heads) * 0.155 + 0.13), min(0.105, 3.3 / len(sub)), studio.bronze, "Serif-Regular", spacing=1.1)
            # A pilaster at each corner of the drum, standing in the angle.
            # The walls close in on it there, so it stands forward of the
            # corner, deep enough for the wainscot to die into its pedestal.
            with group((0, 0, 0), rot=(0, 0, pi / SIDES)):
                with group((0, -0.09, 0)):
                    museum.pilaster(STRING - 0.25, 0.4, dado=DADO, back=0.09)
                # A flat stone strip carries the corner on up the drum.
                # Only as deep as shows: its sides buried in the angle
                # would bake dark along the joint.
                box(0, -0.066, (STRING + ROT_WALL - 0.2) / 2, 0.34, 0.048, ROT_WALL - 0.2 - STRING, F.limestone, 0.004)
    # The dome: a drum band, a coffered shell and the oculus.
    # The drum band's inner edge stands inside the dome's foot all round,
    # so no sky shows at the twelve corners where circle meets polygon.
    inner = (APOTHEM - 0.3) / cos(pi / SIDES)
    lathe(cx, cy, ROT_WALL, [(ROT_R + 0.3, 0.35), (inner, 0.35), (inner, 0.0), (ROT_R + 0.3, 0.0)], F.museum_plaster, n=SIDES, rot=(0, 0, pi / SIDES))
    # A round stone ring stands inside the band's twelve faces, so the
    # eye reads a round dome on a round base, not a circle in a polygon.
    ri, ro = APOTHEM - 0.39, inner + 0.02
    ring = [(ro, 0.35), (ri + 0.07, 0.35), (ri + 0.07, 0.5), (ri, 0.5), (ri, 0.26), (ri + 0.04, 0.23), (ri + 0.04, 0.05), (ri + 0.01, 0.02), (ri + 0.01, -0.01), (ri + 0.12, -0.01), (ri + 0.12, 0.005), (ro, 0.005)]
    big_lathe(cx, cy, ROT_WALL, ring, F.dome_stone, 128)
    # Between the round ring and the straight cornices, an oak soffit. Its
    # rims lie under the ring and the cornice, so rows between them carry
    # the light the corners see.
    big_lathe(cx, cy, ROT_WALL - 0.013, [(ri + 0.045 + (ro - ri + 0.005) * i / 6, 0.0) for i in range(7)], oak, 128)
    shell = []
    steps = 14
    # Finer steps by the oculus, where the shell runs in under the gilt
    # ring: its shade there stays a hairline, not a halo.
    for t in [i / steps for i in range(steps)] + [0.96, 0.98, 0.99, 0.995, 1.0]:
        a = t * pi / 2
        r = OCULUS + (APOTHEM - 0.05 - OCULUS) * cos(a * 0.99)
        z = ROT_WALL + 0.35 + (DOME_TOP - ROT_WALL - 0.35) * sin(a)
        shell.append((r, z))
    # Top to bottom, so the shell's faces look inward and down.
    shell = shell[::-1]
    with item("dome"):
        big_lathe(cx, cy, 0, shell, F.museum_plaster, n=128)
    # Coffer ribs: 16 meridians and 4 rings of square-cut stone, a piece
    # of their own that throws no shadow on the shell, so each coffer
    # reads clean. They sit 1 cm off the shell, the meridians 2 cm prouder
    # than the rings that die into them, and each meridian runs down
    # onto the stone ring and stands on a plinth there.
    def shell_at(a):
        r = OCULUS + (APOTHEM - 0.05 - OCULUS) * cos(a * 0.99)
        z = ROT_WALL + 0.35 + (DOME_TOP - ROT_WALL - 0.35) * sin(a)
        return r, z

    band_top = ROT_WALL + 0.35
    with item("dome-ribs"):
        for k in range(16):
            yaw = k * tau / 16
            prof = []
            # It stops against the gilt ring's foot, not under it.
            last = acos(0.1 / (APOTHEM - 0.05 - OCULUS)) / 0.99
            for i in range(steps + 1):
                a = i / steps * last
                r, z = shell_at(a)
                nr, nz = dome_normal(a)
                prof.append((r - 0.065 * nr, max(z - 0.065 * nz, band_top + 0.03)))
            for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
                dr, dz = r1 - r0, z1 - z0
                ln = hypot(dr, dz)
                if ln < 1e-4:
                    continue
                rm, zm = (r0 + r1) / 2, (z0 + z1) / 2
                with group((cx + rm * cos(yaw), cy + rm * sin(yaw), zm), rot=(atan2(-dr, dz), 0, yaw - pi / 2)):
                    box(0, 0, 0, 0.13, 0.11, ln + 0.02, F.dome_stone, 0)
            # The plinth the meridian's foot stands on, on the stone ring.
            r0 = prof[0][0]
            with group((cx + (r0 - 0.012) * cos(yaw), cy + (r0 - 0.012) * sin(yaw), band_top), rot=(0, 0, yaw - pi / 2)):
                box(0, 0, 0.045, 0.19, 0.12, 0.086, F.dome_stone, 0.006)
                box(0, 0, 0.096, 0.16, 0.105, 0.016, F.dome_stone, 0.004)
        for t in (0.22, 0.45, 0.66, 0.84):
            a = t * pi / 2
            r, z = shell_at(a)
            nr, nz = dome_normal(a)
            tr, tz = -nz, nr
            corners = [(r - d * nr + u * tr, z - d * nz + u * tz) for d, u in ((0.01, -0.065), (0.1, -0.065), (0.1, 0.065), (0.01, 0.065))]
            area = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(corners, corners[1:] + corners[:1]))
            if area < 0:
                corners = corners[::-1]
            big_lathe(cx, cy, 0, corners + corners[:1], F.dome_stone, 128)
    with item("dome"):
        big_ring(cx, cy, DOME_TOP - 0.02, OCULUS, 0.09, studio.gold, 64)
        # A gilt bead along the stone ring's lip, which the ribs run down
        # behind: from the floor it's the line they stand on.
        big_ring(cx, cy, ROT_WALL + 0.532, ri + 0.03, 0.03, studio.gold, 128)
    # The oculus: a glazed skylight onto a bright afternoon.
    cyl(cx, cy, DOME_TOP + 0.3, OCULUS + 0.05, 0.02, F.skylight_glass, n=48)
    # Its bars run on from the dome's sixteen ribs.
    for k in range(8):
        with group((cx, cy, DOME_TOP + 0.27), rot=(0, 0, k * pi / 8)):
            box(0, 0, 0, 2 * OCULUS, 0.05, 0.05, studio.bronze, 0.004)
    light((cx, cy, DOME_TOP + 0.2), 520, "f2f5f8", 1.3, (cx, cy, 0.0))
    # Cove lights hidden on the drum band wash the dome from below.
    with item("lights"):
        for k in range(SIDES):
            a = k * tau / SIDES + pi / SIDES
            r = APOTHEM - 0.45
            light((cx + r * cos(a), cy + r * sin(a), ROT_WALL + 0.62), 45, "ffe2b8", 0.8, (cx + 1.5 * cos(a), cy + 1.5 * sin(a), DOME_TOP))
    # Vestibule between hall and rotunda.
    for a, b in (((ARCH_W / 2, ROT_SOUTH), (ARCH_W / 2, HALL_L + WALL_T)), ((-ARCH_W / 2, HALL_L + WALL_T), (-ARCH_W / 2, ROT_SOUTH))):
        with run(a, b) as L:
            solid(L, ARCH_H + 0.01, t=0.3, m=F.limestone)
    # Just over the line of the string course, whose top moulding it meets.
    box(0, (HALL_L + ROT_SOUTH) / 2 + WALL_T / 2, ARCH_H + 0.154, ARCH_W, ROT_SOUTH - HALL_L, 0.3, F.limestone, 0.004)
    with item("floor"):
        stone_floor(-ARCH_W / 2, HALL_L, ARCH_W / 2, ROT_SOUTH + 0.05, tile=0.5, border=0.25)


# ---- Galleries ----------------------------------------------------------------


def gallery(rect, door_y, m, openings=None, breaks=None, power=105):
    """One period-room gallery off the hall: board floor, plaster walls in
    `m` over oak wainscot, its doorway in the wall it shares with the hall
    (east for the galleries west of it, west for those east of it) at
    door_y, a coved ceiling and four dimmed drum lights. `openings` adds
    holes (u0, u1, zlo, zhi) to the other walls, above the wainscot (a
    diorama window); `breaks` leaves runs (u0, u1) of a wall without
    wainscot, where a case stands against the plaster."""
    x0, x1, y0, y1 = rect["x0"], rect["x1"], rect["y0"], rect["y1"]
    with item("floor"):
        board_floor(x0, y0, x1, y1)
    # Walls, clockwise: north (west -> east), east (north -> south),
    # south (east -> west), west (south -> north).
    north = ((x0, y1), (x1, y1))
    east = ((x1, y1), (x1, y0))
    south = ((x1, y0), (x0, y0))
    west = ((x0, y0), (x0, y1))
    names = {north: "north", south: "south", west: "west", east: "east"}
    hall = east if x1 < 0 else west
    cap = 0.967  # the top of a 0.95 m wainscot
    for a, b in (north, south, west, east):
        holes = []
        if (a, b) == hall:
            u = y1 - door_y if hall == east else door_y - y0
            holes = [(u - DOOR_W / 2, u + DOOR_W / 2, 0, DOOR_HEAD)]
        windows = (openings or {}).get(names[(a, b)], [])
        with run(a, b) as L:
            if (a, b) != hall:
                # Its foot runs on below the boards, so no light shows under
                # it where a case stands against bare plaster.
                solid(L, GALLERY_H + 0.22, holes + windows, t=0.3, m=m, z0=-0.02, dado=cap, lap=0.004)
            for u0, u1 in cut(spans(L, holes, 0.22), (breaks or {}).get(names[(a, b)], [])):
                ends = (u0 < 0.01, u1 > L - 0.01)
                stretch(u0, u1, museum.wainscot, 0.95, ends=ends)
            stretch(0, L, museum.cornice, GALLERY_H - 0.02, oak, ebony, (1, 1))
            # A picture rail.
            for u0, u1 in spans(L, holes, 0.22):
                ends = (int(u0 < 0.01), int(u1 > L - 0.01))
                stretch(u0, u1, museum.course, DOOR_HEAD + 0.06, 0.04, 0.05, oak, 0.006, ends)
            for u0, u1, _, head in holes:
                casing(u0, u1, head)
            if (a, b) == hall:
                # The hall wall's gallery face: the gallery's plaster on
                # the hall's own masonry, which the hall builds (its skin faces
                # the hall only), including the band over the doorway.
                # One skin round the doorway, so no joint shows as a crack.
                skin(L, GALLERY_H, holes, m, y=-0.01, reveal=0.01, dado=cap)
    # Ceiling with a deep cove and four drum lights, dimmed.
    box((x0 + x1) / 2, (y0 + y1) / 2, GALLERY_H + 0.1, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.2, F.ceiling_plaster, 0)
    for gx, gy in ((a, b) for a in (x0 + 2.05, x0 + 6.15) for b in (y0 + 1.9, y0 + 5.7)):
        with item("lights"):
            lathe(gx, gy, GALLERY_H - 0.16, [(0, 0), (0.24, 0), (0.25, 0.02), (0.25, 0.14), (0.2, 0.16), (0, 0.16)], studio.bronze, n=32)
            cyl(gx, gy, GALLERY_H - 0.165, 0.2, 0.01, studio.opalescent, n=32)
            light((gx, gy, GALLERY_H - 0.25), power, "ffe8cd", 0.35)


def gallery3():
    gallery(G3, DOORWAYS["G3"][1], F.oxblood_plaster)


def gallery2():
    # The trading post's shelves stand against the north wall's plaster.
    gallery(G2, DOORWAYS["G2"][1], F.lake_plaster, None, {"north": [(0.6, 4.55)]})


def gallery1():
    # The glacier diorama is let into the north wall (furnish.py).
    x0, x1 = G1_DIORAMA[0] - G1["x0"], G1_DIORAMA[1] - G1["x0"]
    case = (G1_TOOLS_CASE - 0.72 - G1["x0"], G1_TOOLS_CASE + 0.72 - G1["x0"])
    gallery(G1, DOORWAYS["G1"][1], F.pine_plaster, {"north": [(x0, x1, G1_DIORAMA[2], G1_DIORAMA[3])]}, {"north": [case]})


def gallery4():
    gallery(G4, DOORWAYS["G4"][1], F.dove_plaster)


def gallery5():
    gallery(G5, DOORWAYS["G5"][1], F.ochre_plaster)


def gallery6():
    # The 1970s den's panelling runs to the floor round the south-east corner.
    gallery(G6, DOORWAYS["G6"][1], F.sage_plaster, None, {"south": [(0, 3.075)], "east": [(4.98, 7.6)]})


# ---- Collections storage ---------------------------------------------------------


def raised_leaf(w, h, m=None):
    """A steel leaf clear of the floor by a centimetre."""
    with group((0, 0, 0.012)):
        museum.steel_leaf(w, h - 0.012)


def storage():
    w, y0, y1, h = STORE_W, STORE_Y0, STORE_Y1, STORE_H
    with item("floor"):
        concrete_floor(-w, y0, w, y1)
    # The south wall is the rotunda's north face (rotunda()); only the
    # side walls of the drum's face reach past the storage's width.
    with run((w, y0), (-w, y0)) as L:
        hole = (w - STORE_DOOR[1] - 0.07, w - STORE_DOOR[0] + 0.07, 0, STORE_DOOR[2] + 0.07)
        skin(L, h, [hole], F.storage_plaster, y=-0.01)
        # Masonry behind it seals the storage's corners against the
        # drum, for the walk map (not drawn).
        for u0, u1 in spans(L, [hole]):
            box((u0 + u1) / 2, 0.0, h / 2, u1 - u0, 0.02, h, MASONRY, 0)
    with run((-w, y0), (-w, y1)) as L:
        solid(L, h + 0.2, t=0.3, m=F.storage_plaster)
    with run((-w, y1), (w, y1)) as L:
        solid(L, h + 0.2, t=0.3, m=F.storage_plaster)
    with run((w, y1), (w, y0)) as L:
        hole = (y1 - EXIT_DOOR[1], y1 - EXIT_DOOR[0], 0, EXIT_DOOR[2])
        # The wall stops behind the steel frame, not flush with its face.
        solid(L, h + 0.2, [(hole[0] - 0.03, hole[1] + 0.03, 0, hole[3] + 0.03)], t=0.3, m=F.storage_plaster)
        doors.frame(hole[0], hole[1], EXIT_DOOR[2], depth=0.32, m=F.fire_door, w=0.05)
        doors.hang(hole[0], hole[1], EXIT_DOOR[2], "exit-door", hinge="right", swing=-1.4, into=-1, y=0.25, builder=raised_leaf)
        # An aluminium saddle through the doorway and the stair landing's
        # concrete beyond it, seen under the raised leaf.
        mid, span = (hole[0] + hole[1]) / 2, hole[1] - hole[0]
        box(mid, 0.16, 0.0045, span, 0.36, 0.009, F.alu, 0.002)
        box(mid, 0.9, -0.05, span + 0.6, 1.2, 0.1, F.sealed_concrete, 0.002)
        with group(((hole[0] + hole[1]) / 2, -0.04, EXIT_DOOR[2] + 0.3)):
            box(0, 0, 0, 0.42, 0.05, 0.18, F.exit_sign, 0.008)
            box(0, -0.0255, 0, 0.38, 0.002, 0.14, F.exit_glow, 0)
            text("EXIT", 0, -0.028, 0.02, 0.078, F.exit_letters, "Sans-Bold", spacing=1.12)
            text("STAIR B", 0, -0.028, -0.045, 0.028, F.exit_letters, "Sans-Bold", spacing=1.12)
            with item("lights"):
                light((0, -0.12, -0.12), 2.2, "7dffa0", 0.2)
    # Ceiling, exposed ducts and two fluorescent fixtures.
    # It stops inside the drum's masonry, short of the rotunda's plaster.
    box(0, (y0 + y1) / 2 + 0.1, h + 0.1, 2 * w + 0.6, y1 - y0 + 0.4, 0.2, F.ceiling_plaster, 0)
    # The duct in short lengths, so the light on it changes along its run.
    lengths = int((y1 - y0) / 0.2)
    exhibits.grid([[(-1.9 + 0.2 * cos(tau * i / 28), y0 + (y1 - y0) * j / lengths, h - 0.25 + 0.2 * sin(tau * i / 28)) for i in range(28)] for j in range(lengths, -1, -1)], F.duct_zinc, closed=True)
    # Wall collars where it goes through, rolled seams along it, and
    # strap hangers on threaded rods from the slab.
    for y in (y0 + 0.02, y1 - 0.02):
        cyl(-1.9, y, h - 0.25, 0.255, 0.04, F.cart_grey, rot=(pi / 2, 0, 0), n=24)
    n = int((y1 - y0) / 1.2)
    for i in range(1, n + 1):
        y = y0 + i * (y1 - y0) / (n + 1)
        cyl(-1.9, y, h - 0.25, 0.204, 0.02, F.alu, rot=(pi / 2, 0, 0), n=24)
        if i % 2:
            cyl(-1.9, y + 0.15, h - 0.25, 0.209, 0.035, F.cart_grey, rot=(pi / 2, 0, 0), n=24)
            for sx in (-1, 1):
                cyl(-1.9 + sx * 0.218, y + 0.15, h - 0.12, 0.006, 0.25, F.cart_grey, n=8)
                box(-1.9 + sx * 0.212, y + 0.15, h - 0.25, 0.012, 0.035, 0.08, F.cart_grey, 0.002)
    for y in (y0 + 2.2, y0 + 5.6):
        with item("lights"):
            box(0.6, y, h - 0.05, 0.4, 1.25, 0.08, F.ceiling_white, 0.01)
            box(0.6, y, h - 0.095, 0.32, 1.18, 0.01, F.fluorescent, 0)
            light((0.6, y, h - 0.2), 95, "eef3ff", 0.6, (0.6, y, 0), 1.25)


def hall():
    with item("floor"):
        stone_floor(-HALL_W, 0, HALL_W, HALL_L)
    hall_side(-1)
    hall_side(1)
    hall_ends()
    hall_ceiling()


def build(parts):
    rooms = dict(hall=hall, rotunda=rotunda, g3=gallery3, g2=gallery2, g1=gallery1, g4=gallery4, g5=gallery5, g6=gallery6, storage=storage)
    for name, room in rooms.items():
        if name in parts:
            room()
