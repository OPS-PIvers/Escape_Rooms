"""Room 4 in Pine Hollow, Minnesota.

World coordinates, metres, Z up, north +Y. The room spans x -4..4,
y -3.6..3.6, 3.6 m to the ceiling. The library nook lies west of x = -4.2.
Every name passed to item() is something the game moves or examines;
assets/js/lesson/ keeps the same numbers for collisions and hinges.
"""

from math import atan2, cos, hypot, pi, sin, tau

from studio import (
    aged,
    atlas,
    ball,
    bar,
    black,
    box,
    brass,
    cyl,
    dark,
    ebony,
    group,
    item,
    iron,
    ivory,
    lathe,
    light,
    linen,
    material,
    mark,
    mesh,
    opalescent,
    paper,
    plane,
    ring,
    steel,
    text,
    timber,
    tube,
    up_close,
    wood,
    woods,
)

from forms import sheet

import random
from random import Random

from props import books, decor, doors, schoolroom, shelving
from props.boiler_room import grained, swept
from props.seating import school_chair
from layout import CARDS
from shared import UV, oak, maple, floor_maple, plaster, slate, chalk, radiator_paint, beadboard, cream, felt, map_uv, brickwork, mortar, pine, rafter, CORNER

HALF_X = 4.0
HALF_Y = 3.6
HEIGHT = 3.6
WINDOWS = (-2.3, 0.0, 2.3)  # centres along the east wall
WINDOW_W = 1.2
SILL = 0.95
HEAD = 3.0
BOOKCASE = (0.95, 2.25)  # y span of the secret door in the west wall
DOOR = (2.3, 3.3)  # x span of the entry door in the south wall
PLATFORM_Y = 1.95  # deep enough for the teacher's desk and her chair behind it
PLATFORM_H = 0.2
DESK_X = (-2.2, -0.8, 0.8, 2.2)
DESK_Y = (-2.3, -1.35, -0.4, 0.55)
SEAT = 0.62  # seat centre ahead of each desk, for the pupil in front
TEACHER = (1.2, 2.55)
# The cellar trapdoor: a hole through the platform, edges on platform boards.
TRAP = (-2.55, -1.8417, 2.72, 3.43)
# The attic hatch in the ceiling over the east aisle, hinged on its north edge.
HATCH = (2.6, 3.45, -1.35, -0.45)
# The boiler chimney rises through the north-west corner.
CHIMNEY = (-4.0, -3.42, 2.7, 3.6)
# The returns cart on the dais, over the trapdoor and its padlock.
CART = (-2.2, 3.0)
CART_W, CART_D = 0.86, 0.82
PIANO = (-3.68, -2.72, 0)
POLE_Y = 3.28


def art(key, pos, w, h, rot=(pi / 2, 0, 0)):
    return plane(pos, w, h, atlas, UV[key], rot)


def frame(x, y, z, w, h, depth=0.03, b=0.035, m=ebony, rot=0):
    """Picture frame on a wall, facing -Y in its own group."""
    with group((x, y, z), rot=(0, 0, rot)):
        for s in (-1, 1):
            box(s * (w + b) / 2, 0, 0, b, depth, h + 2 * b, m, 0.004)
            box(0, 0, s * (h + b) / 2, w, depth, b, m, 0.004)


def notices(side):
    """The bulletin board's notices as separate cards a few millimetres off
    the cork, corners curling, each with a red pin, in the board's own
    space (facing -Y, x across, z up). UVs come from the painted board."""
    u0, v0, u1, v1 = UV["bulletin"]
    k = side / 1000
    for n, (px, py, cw, ch, tilt) in enumerate(CARDS):
        cx, cz = (px + cw / 2) * k - side / 2, side / 2 - (py + ch / 2) * k
        w, h = cw * k, ch * k
        nx, nz = 6, 4
        verts, uvs, faces = [], [], []
        for j in range(nz + 1):
            for i in range(nx + 1):
                a, b = i / nx - 0.5, j / nz - 0.5
                # Corners lift off the cork; the top edge is held by the pin.
                lift = 0.004 + 0.006 * (abs(a) * 2) ** 2 * (0.6 + (0.5 - b)) + 0.002 * ((n + i + j) % 3 == 0)
                verts.append((a * w, -lift, b * h))
                uvs.append((u0 + (u1 - u0) * (px + (a + 0.5) * cw) / 1000, v1 - (v1 - v0) * (py + (0.5 - b) * ch) / 1000))
        for j in range(nz):
            for i in range(nx):
                q = j * (nx + 1) + i
                faces.append((q, q + 1, q + nx + 2, q + nx + 1))
        with group((cx, -0.008, cz), rot=(0, tilt * pi / 180, 0)):
            mesh("Notice", verts, faces, atlas, False, uvs)
            with up_close():
                ball(0, -0.012, h / 2 - 0.0125, 0.0085, 0.008, 0.0085, pin_red)
                bar((0, -0.012, h / 2 - 0.0125), (0, 0.008, h / 2 - 0.0125), 0.0012, steel, n=6)


pin_red = material("Pin red", "a32420", 0.35, coat=0.3)


def floor_boards(x0, x1, y0, y1, width=0.14, seed=0, hole=None, stop=None):
    """Maple boards running north-south with staggered joints. Boards that
    cross `hole` (x0, x1, y0, y1) stop at its edges. `stop(a, b)` gives where
    a board from a to b ends early, under something built over it."""
    n = round((x1 - x0) / width)
    w = (x1 - x0) / n
    for i in range(n):
        x = x0 + w * (i + 0.5)
        # Two or three lengths per course, joints offset row to row.
        cut = y0 + (y1 - y0) * (0.31 + 0.37 * ((i * 7 + seed) % 5) / 5)
        runs = [(y0, cut), (cut, y1)]
        if hole and x + w / 2 > hole[0] and x - w / 2 < hole[1]:
            runs = [(max(a, lo), min(b, hi)) for a, b in runs for lo, hi in ((y0, hole[2]), (hole[3], y1))]
            runs = [(a, b) for a, b in runs if b - a > 0.01]
        end = stop(x - w / 2, x + w / 2) if stop else y1
        for a, b in runs:
            b = min(b, end)
            if b - a > 0.05:
                box(x, (a + b) / 2, -0.02, w - 0.004, b - a - 0.004, 0.04, floor_maple, 0.002)


def wainscot(x0, x1, y, inward, top=None):
    """Matchboard to 1.0 m with a cap and baseboard, along a wall at y,
    built facing -Y (inward = -1) or +Y: upright boards with eased edges,
    each with its own grain, over a dark backing that shows in the joints.
    Under a window it stops at `top`, where the sill's apron covers it."""
    length = x1 - x0
    if length <= 0.02:
        return
    mid = (x0 + x1) / 2
    high = top or 1.0
    box(mid, y + inward * 0.008, high / 2, length, 0.016, high, groove, 0)
    k = max(1, round(length / 0.098))
    pitch = length / k
    for i in range(k):
        box(x0 + (i + 0.5) * pitch, y + inward * 0.0155, 0.13 + (high - 0.13) / 2, pitch - 0.0035, 0.019, high - 0.13, beadboard, 0.0035)
    if not top:
        box(mid, y + inward * 0.03, 1.0, length, 0.05, 0.05, oak, 0.008)
    box(mid, y + inward * 0.022, 0.08, length, 0.03, 0.16, oak, 0.004)


def slab(x0, x1, z0, z1, front, back, m, left=(None,), right=(None,), cuts=()):
    """A length of plaster in a flat wall, its face at y = front toward -Y.
    `left` and `right` give the heights where an end shows: (None,) the whole
    end, (lo, hi) the side of an opening, () none. An end that butts against
    the next length has no face: it would start right at the wall's surface
    and come through the joint as a dark dashed line. `cuts` are the heights
    where any length of the wall has a corner: every face is divided at all
    of them, because a corner that lands in the middle of its neighbour's
    edge leaves pinholes along the joint."""
    verts, faces = [], []

    def quad(*corners):
        faces.append(tuple(range(len(verts), len(verts) + 4)))
        verts.extend(corners)

    levels = [z0, *(z for z in sorted(set(cuts)) if z0 < z < z1), z1]
    for lo, hi in zip(levels, levels[1:]):
        quad((x0, front, lo), (x1, front, lo), (x1, front, hi), (x0, front, hi))
    quad((x1, back, z0), (x0, back, z0), (x0, back, z1), (x1, back, z1))
    quad((x0, front, z1), (x1, front, z1), (x1, back, z1), (x0, back, z1))
    quad((x0, back, z0), (x1, back, z0), (x1, front, z0), (x0, front, z0))
    for x, near, far, shown in ((x0, back, front, left), (x1, front, back, right)):
        if shown:
            lo, hi = (z0, z1) if shown[0] is None else shown
            quad((x, near, lo), (x, far, lo), (x, far, hi), (x, near, hi))
    return mesh(m.name, verts, faces, m)


def wall(x0, x1, y, inward, holes=()):
    """A plaster wall face from x0 to x1 at y, facing -Y, with rectangular
    holes (a, b, bottom, top[, casing, ear]). Wainscot, picture rail and crown
    follow it; a cased hole stops them at its casing. A window's wainscot
    runs on under its sill (casing 0), and only the rail stops."""
    spans = []
    rails = []
    cursor = x0
    rail = x0
    before = (None,)
    front, back = y + inward * 0.01, y - inward * 0.11
    cuts = [z for hole in holes for z in hole[2:4]]
    for a, b, lo, hi, *trim in sorted(holes):
        # A cased opening (trim = casing width from the hole's edges, and
        # the cap's overhang) stops the wainscot and the picture rail.
        t, ear = trim if trim else (0, None)
        spans.append((cursor, a, t, before, (lo, hi)))
        if ear is not None:
            rails.append((rail, a - t - ear))
            rail = b + t + ear
        # Above and below each opening.
        slab(a, b, hi, HEIGHT, front, back, plaster, (), (), cuts)
        if lo > 0:
            slab(a, b, 0, lo, front, back, plaster, (), (), cuts)
            wainscot(a, b, y, inward, lo - 0.03)
        cursor = b
        before = (lo, hi)
    spans.append((cursor, x1, 0, before, (None,)))
    rails.append((rail, x1))
    lead = 0
    for a, b, t, left, right in spans:
        if b - a < 0.01:
            lead = t
            continue
        slab(a, b, 0, HEIGHT, front, back, plaster, left, right, cuts)
        wainscot(a + lead, b - t, y, inward)
        lead = t
    # Picture rail over plain openings; it dies into a cased one's head.
    for a, b in rails:
        box((a + b) / 2, y + inward * 0.018, 2.42, b - a, 0.036, 0.045, oak, 0.006)
    # The crown runs the full width.
    box((x0 + x1) / 2, y + inward * 0.03, HEIGHT - 0.06, x1 - x0, 0.06, 0.12, oak, 0.01)


def shell():
    # Boards that meet the platform end just under its shoe moulding: carried
    # on into the dark, their light would fade out before they reach it.
    floor_boards(-HALF_X, HALF_X, -HALF_Y, HALF_Y, hole=TRAP,
                 stop=lambda a, b: HALF_Y if a < -3.44 or b > 3.44 else (2.32 if a < -1.7 else PLATFORM_Y) - 0.0115)
    # Ceiling: plaster between three cased beams, cut for the attic hatch.
    hx0, hx1, hy0, hy1 = HATCH
    X, Y = HALF_X + 0.2, HALF_Y + 0.2
    with group(rot=(pi / 2, 0, 0)):
        # A wall laid flat, face down: its height runs along world -y.
        gap = (-hy1, -hy0)
        for a, b, c, d, left, right in (
            (-X, hx0, -Y, Y, (None,), gap),
            (hx1, X, -Y, Y, gap, (None,)),
            (hx0, hx1, -Y, -hy1, (), ()),
            (hx0, hx1, -hy0, Y, (), ()),
        ):
            slab(a, b, c, d, HEIGHT, HEIGHT + 0.06, cream, left, right, gap)
    # Cased opening around the hatch.
    for s in (-1, 1):
        box((hx0 + hx1) / 2, (hy0 + hy1) / 2 + s * ((hy1 - hy0) / 2 + 0.02), HEIGHT - 0.01, hx1 - hx0 + 0.08, 0.04, 0.03, oak, 0.004)
        box((hx0 + hx1) / 2 + s * ((hx1 - hx0) / 2 + 0.02), (hy0 + hy1) / 2, HEIGHT - 0.01, 0.04, hy1 - hy0, 0.03, oak, 0.004)
    # A stop bead above the leaf, so its clearance shows wood.
    for s in (-1, 1):
        box((hx0 + hx1) / 2, (hy0 + hy1) / 2 + s * ((hy1 - hy0) / 2 - 0.005), HEIGHT + 0.022, hx1 - hx0, 0.014, 0.016, oak, 0.002)
        box((hx0 + hx1) / 2 + s * ((hx1 - hx0) / 2 - 0.005), (hy0 + hy1) / 2, HEIGHT + 0.022, 0.014, hy1 - hy0 - 0.024, 0.016, oak, 0.002)
    for y in (-1.8, 0.0, 1.8):
        box(0, y, HEIGHT - 0.1, 2 * HALF_X, 0.22, 0.2, oak, 0.01)
    # North and south walls are modelled in place; east and west turned.
    wall(-HALF_X, HALF_X, HALF_Y, -1)
    with group(rot=(0, 0, pi)):
        # South wall seen from inside: x runs the other way.
        wall(-HALF_X, HALF_X, HALF_Y, -1, [(-DOOR[1], -DOOR[0], 0, 2.32)])
    with group(rot=(0, 0, -pi / 2)):
        # East wall: local x is world -y, local y is world x.
        wall(-HALF_Y, HALF_Y, HALF_X, -1, [(-c - WINDOW_W / 2, -c + WINDOW_W / 2, SILL, HEAD, 0, 0.11) for c in WINDOWS])
    with group(rot=(0, 0, pi / 2)):
        # West wall: local x is world y, local y is world -x.
        # The bookcase opening is cased (see bookcase()): 52 mm of casing
        # each side, and a head cap 12 mm wider still.
        wall(-HALF_Y, HALF_Y, HALF_X, -1, [(BOOKCASE[0], BOOKCASE[1], 0, 2.34, 0.052, 0.012)])


def windows():
    """Three tall double-hung sashes on the east wall. The game draws the
    snowy yard and the frost on a live pane behind these frames."""
    for c in WINDOWS:
        with group((HALF_X, c, 0), rot=(0, 0, -pi / 2)):
            # Local: wall plane at y = 0, room toward -Y... after the turn,
            # local -Y points west into the room.
            w = WINDOW_W
            # Deep reveal and casing.
            for s in (-1, 1):
                # A centimetre proud of the plaster edge it covers: any less
                # and the dark cut end shows through at a glancing angle.
                box(s * (w / 2 + 0.005), 0.016, (SILL + HEAD) / 2, 0.03, 0.168, HEAD - SILL, cream)
                box(s * (w / 2 + 0.06), -0.08, (SILL + HEAD) / 2 + 0.05, 0.1, 0.025, HEAD - SILL + 0.1, oak, 0.006)
                # The casing stands off the plaster on a ground of its own,
                # above the wainscot's cap.
                box(s * (w / 2 + 0.065), -0.038, (1.0245 + HEAD + 0.032) / 2, 0.089, 0.059, HEAD + 0.032 - 1.0245, oak, 0.001)
            box(0, -0.08, HEAD + 0.1, w + 0.22, 0.03, 0.14, oak, 0.008)
            box(0, -0.038, HEAD + 0.1, w + 0.218, 0.059, 0.137, oak, 0.001)
            box(0, -0.06, SILL - 0.02, w + 0.26, 0.2, 0.04, oak, 0.008)
            box(0, -0.06, SILL - 0.08, w + 0.1, 0.03, 0.1, oak, 0.006)
            box(0, 0.016, HEAD - 0.01, w, 0.168, 0.02, cream)
            # Two sashes, each six panes.
            mid = (SILL + HEAD) / 2
            for k, (lo, hi, yy) in enumerate(((SILL, mid + 0.03, 0.035), (mid - 0.03, HEAD, 0.075))):
                h = hi - lo
                with group((0, yy, lo + h / 2)):
                    for s in (-1, 1):
                        box(s * (w / 2 - 0.03), 0, 0, 0.06, 0.04, h, cream, 0.004)
                        box(0, 0, s * (h / 2 - 0.03), w - 0.12, 0.04, 0.06, cream, 0.004)
                    for i in (-1, 1):
                        box(i * (w - 0.12) / 6, 0, 0, 0.02, 0.03, h - 0.12, cream, 0.002)
                    box(0, 0, 0, w - 0.12, 0.03, 0.02, cream, 0.002)
            # Sash lock and lifts.
            box(0, 0.01, mid + 0.03, 0.08, 0.03, 0.015, brass, 0.003)
            with up_close():
                for s in (-1, 1):
                    with group((s * 0.3, 0.015, SILL + 0.03)):
                        sash_lift()
        # Moonlight through the panes, pale and cool.
        light((HALF_X + 0.6, c, 2.2), 70, "9fb6e8", 1.0, (0, c, 0.4), 1.5)


def sash_lift():
    """A hooked brass finger lift screwed to the bottom rail, facing -Y."""
    # Up the plate, then out and over in a curl for two fingers.
    profile = [(-0.0012, 0.0), (-0.0012, 0.026)]
    for i in range(9):
        a = pi * (0.0 + 0.95 * i / 8)
        profile.append((-0.0135 + 0.0123 * cos(a), 0.0275 + 0.0115 * sin(a)))
    wide = (-1, -0.94, -0.5, 0, 0.5, 0.94, 1)
    grid = [[(0.029 * w * (1 - 0.1 * (k / 10) ** 2), y, z) for w in wide] for k, (y, z) in enumerate(profile)]
    sheet(grid, 0.0022, brass, name=brass.name)
    for s in (-1, 1):
        ball(s * 0.018, -0.0022, 0.011, 0.0036, 0.0014, 0.0036, aged)


def chalkboard():
    """North wall: slate board, chalk tray, map case, alphabet border."""
    y = HALF_Y - 0.06
    with item("chalkboard"):
        with group((0, y, 1.525)):
            mark("screen", w=5.4)
        box(0, y - 0.005, 1.525, 5.4, 0.02, 1.35, slate, 0.002)
        for s in (-1, 1):
            box(s * 2.73, y - 0.02, 1.525, 0.06, 0.04, 1.47, oak, 0.006)
        box(0, y - 0.02, 2.23, 5.52, 0.04, 0.06, oak, 0.006)
        # Chalk tray with sticks and two felt erasers.
        box(0, y - 0.06, 0.83, 5.52, 0.1, 0.02, oak, 0.004)
        box(0, y - 0.11, 0.85, 5.52, 0.012, 0.04, oak, 0.003)
    with up_close(), item("chalk"):
        for i, x in enumerate((-1.9, -1.84, 0.4, 1.31, 2.2)):
            cyl(x, y - 0.06, 0.85, 0.0055, 0.07 - 0.01 * i, chalk, (0, pi / 2, 0.2 * i), n=12)
        for x in (-0.9, 1.7):
            box(x, y - 0.065, 0.858, 0.13, 0.05, 0.02, oak, 0.004)
            box(x, y - 0.065, 0.843, 0.13, 0.05, 0.012, felt, 0.002)
    # Alphabet border.
    art("alpha1", (-1.35, y - 0.01, 2.6), 2.65, 0.24)
    art("alpha2", (1.35, y - 0.01, 2.6), 2.65, 0.24)
    for x0 in (-1.35, 1.35):
        for s in (-1, 1):
            box(x0, y - 0.015, 2.6 + s * 0.125, 2.67, 0.012, 0.01, oak, 0.002)
    # Map case over the board: an oak box with the roller inside.
    with item("map-case"):
        box(0, y - 0.07, 2.36, 2.3, 0.12, 0.14, oak, 0.01)
        for s in (-1, 1):
            cyl(s * 1.16, y - 0.07, 2.36, 0.07, 0.02, oak, (0, pi / 2, 0), n=20)
            box(s * 1.08, y - 0.02, 2.36, 0.05, 0.05, 0.1, steel, 0.004)
    # The pull-down map: drawn full length and scaled by the game.
    with item("map"):
        with group((0, y - 0.105, 2.29)):
            art("map", (0, 0, -0.525), 2.1, 1.05)
            box(0, 0.005, -1.06, 2.14, 0.02, 0.025, oak, 0.004)
            ring(0, 0, -1.11, 0.028, 0.004, brass, (pi / 2, 0, 0))


def clock():
    """Schoolhouse regulator above the board. The hands are live props."""
    with item("clock"), up_close(), group((0, HALF_Y - 0.06, 3.1)):
        n = 8
        pts = [(0.27 * cos(a), 0.27 * sin(a)) for a in [i * tau / n + tau / 16 for i in range(n)]]
        for (x0, z0), (x1, z1) in zip(pts, pts[1:] + pts[:1]):
            bar((x0, -0.04, z0), (x1, -0.04, z1), 0.024, oak, n=12)
        cyl(0, -0.03, 0, 0.255, 0.05, oak, (pi / 2, 0, 0), n=48)
        cyl(0, -0.064, 0, 0.2, 0.004, ivory, (pi / 2, 0, 0), n=48)
        ring(0, -0.068, 0, 0.2, 0.008, brass, (pi / 2, 0, 0))
        for i in range(12):
            a = i * tau / 12
            box(0.172 * sin(a), -0.067, 0.172 * cos(a), 0.008, 0.002, 0.03 if i % 3 == 0 else 0.018, ink_black, 0, (0, -a, 0))
        text("PINE HOLLOW", 0, -0.0675, 0.085, 0.022, ink_black, "Serif-Bold")
        cyl(0, -0.069, 0, 0.008, 0.006, brass, (pi / 2, 0, 0), n=16)


ink_black = material("Ink", "231d17")
groove = material("Beadboard groove", "5a3c20", 0.6)


def shoe(path):
    """A quarter-round moulding that closes a riser onto the uneven floor
    boards, along `path`: the riser's outline, walked with the floor on the
    right hand, its corners mitred. Only the curved face is built, with a
    light chart of its own: anything hidden behind it would bake dark and
    bleed through. So would a toe let into the boards, which stands on them."""
    ny, r = 6, 0.019
    rows = []
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        far = hypot(bx - ax, by - ay)
        ux, uy = (bx - ax) / far, (by - ay) / far
        n = max(2, round(far / 0.2))
        # Columns close to each end keep the curve's shading crisp there.
        steps = [r + 0.004] + [far * i / n for i in range(1, n)] + [far - r - 0.004]
        rows.append((ux, uy, [(ax + ux * s, ay + uy * s) for s in steps]))
    along = []
    for i, (ux, uy, points) in enumerate(rows):
        out = (uy, -ux)
        before = (rows[i - 1][1], -rows[i - 1][0]) if i else (0, 0)
        along.append((path[i], (out[0] + before[0], out[1] + before[1])))
        along += [(q, out) for q in points]
    along.append((path[-1], (rows[-1][1], -rows[-1][0])))
    verts = []
    for j in range(ny, -1, -1):
        reach, z = r * sin(pi / 2 * j / ny) - 0.0005, 0.0006 + (r + 0.001) * cos(pi / 2 * j / ny)
        verts += [(x + nx * reach, y + n_y * reach, z) for (x, y), (nx, n_y) in along]
    k = len(along)
    faces = [(q, q + 1, q + k + 1, q + k) for j in range(ny) for i in range(k - 1) for q in (j * k + i,)]
    o = mesh(oak.name, verts, faces, oak, True)
    o["gridded"] = (k - 1, ny, 60)
    # The grain follows the length, starting afresh on the sheet every 1.4 m.
    run = [0.0]
    for (a, _), (b, _) in zip(along, along[1:]):
        run.append(run[-1] + hypot(b[0] - a[0], b[1] - a[1]) * 0.31)
    layer = o.data.uv_layers.new(name="UVMap")
    for f in range(len(faces)):
        j, i = divmod(f, k - 1)
        start = run[i] // 0.42 * 0.42
        for loop, (di, dj) in zip(range(f * 4, f * 4 + 4), ((0, 0), (1, 0), (1, 1), (0, 1))):
            layer.data[loop].uv = (0.51 + run[i + di] - start, 0.21 + 0.03 * (j + dj) / ny)


def platform():
    """Teacher's dais along the north wall, with the cellar trapdoor."""
    tx0, tx1, ty0, ty1 = TRAP
    with item("platform"):
        x0, x1 = -3.4, 3.4
        # The west end steps back one tread so the bookcase can swing
        # through its full arc. The adjoining boards land on the trimmer.
        corner, setback = -1.7, 2.32
        for a, b, c, e in ((x0, tx0, setback, HALF_Y), (tx1, corner, setback, HALF_Y),
                           (corner, x1, PLATFORM_Y, HALF_Y), (tx0 - 0.01, tx1 + 0.01, setback, ty0),
                           (tx0 - 0.01, tx1 + 0.01, ty1, HALF_Y)):
            # Set back behind the risers: two faces in one plane flicker.
            c += 0.012 if c != ty1 else 0
            # Let into the floor a little, so the boards beneath count as
            # covered and don't bake a dark patch along the riser.
            box((a + b) / 2, (c + e) / 2, PLATFORM_H / 2 - 0.03, b - a, e - c, PLATFORM_H - 0.02, ebony)
        n = int((x1 - x0) / 0.14)
        bw = (x1 - x0) / n
        for i in range(n):
            x = x0 + (i + 0.5) * bw
            front = setback if x < corner else PLATFORM_Y
            spans = ((front, ty0), (ty1, HALF_Y)) if tx0 < x < tx1 else ((front, HALF_Y),)
            for a, b in spans:
                box(x, (a + b) / 2, PLATFORM_H - 0.02, bw - 0.004, b - a, 0.04, floor_maple, 0.002)
        for a, b, front in ((x0 - 0.02, corner - 0.02, setback), (corner - 0.02, x1 + 0.02, PLATFORM_Y)):
            # The long front length runs out past the side ones.
            c, e = (a - 0.03, b + 0.03) if front == PLATFORM_Y else (a - 0.004, b + 0.004)
            box((c + e) / 2, front - 0.005, PLATFORM_H - 0.02, e - c, 0.05, 0.045, oak, 0.012)
            box((a + b) / 2, front + 0.01, 0.084, b - a, 0.02, 0.152, oak, 0.004)
        # The nosing turns the corners, butted to the front lengths.
        for x, a, b in ((corner - 0.025, PLATFORM_Y + 0.02, setback - 0.03), (x1 + 0.025, PLATFORM_Y + 0.02, HALF_Y - 0.036)):
            box(x, (a + b) / 2, PLATFORM_H - 0.02, 0.05, b - a, 0.045, oak, 0.012)
        # The side boards start behind the front ones, which hide their ends.
        for x, a, b in ((x0 - 0.01, setback, HALF_Y), (corner - 0.01, PLATFORM_Y, setback),
                        (x1 + 0.01, PLATFORM_Y, HALF_Y)):
            box(x, (a + 0.02 + b) / 2, PLATFORM_H / 2 + 0.004, 0.02, b - a - 0.02, PLATFORM_H - 0.008, oak, 0.004)
        shoe([(x0 - 0.02, CHIMNEY[2] + 0.004), (x0 - 0.02, setback), (corner - 0.02, setback),
              (corner - 0.02, PLATFORM_Y), (x1 + 0.02, PLATFORM_Y), (x1 + 0.02, HALF_Y - 0.034)])
        # The shaft through the floor, lined with rough boards.
        cx, cy = (tx0 + tx1) / 2, (ty0 + ty1) / 2
        lo, hi = -0.3, PLATFORM_H - 0.04
        for s in (-1, 1):
            box(cx + s * ((tx1 - tx0) / 2 + 0.01), cy, (lo + hi) / 2, 0.02, ty1 - ty0 + 0.04, hi - lo, shaft)
            box(cx, cy + s * ((ty1 - ty0) / 2 + 0.01), (lo + hi) / 2, tx1 - tx0, 0.02, hi - lo, shaft)
        # A rebate for the door to rest on.
        for s in (-1, 1):
            box(cx + s * ((tx1 - tx0) / 2 - 0.01), cy, PLATFORM_H - 0.06, 0.02, ty1 - ty0, 0.02, oak, 0.003)
    # The trapdoor: boards on two battens, a sunk iron ring, hinged on the
    # north edge. The padlock and hasp are a separate piece the game hides.
    with item("trapdoor"):
        cx, cy = (tx0 + tx1) / 2, (ty0 + ty1) / 2
        w, d = tx1 - tx0 - 0.01, ty1 - ty0 - 0.01
        k = 5
        for i in range(k):
            box(cx - w / 2 + (i + 0.5) * w / k, cy, PLATFORM_H - 0.02, w / k - 0.004, d, 0.035, floor_maple, 0.002)
        for s in (-1, 1):
            box(cx + s * 0.2, cy, PLATFORM_H - 0.055, 0.08, d - 0.06, 0.03, wood, 0.004)
        for s in (-1, 1):
            box(cx + s * 0.22, ty1 - 0.07, PLATFORM_H + 0.0005, 0.05, 0.14, 0.003, iron, 0.001)
        with up_close():
            ring(cx, ty0 + 0.12, PLATFORM_H + 0.006, 0.035, 0.006, iron)
            box(cx, ty0 + 0.12, PLATFORM_H + 0.003, 0.06, 0.03, 0.004, iron, 0.001)
            # Staple for the hasp.
            box(cx + 0.18, ty0 + 0.11, PLATFORM_H + 0.004, 0.03, 0.05, 0.006, iron, 0.001)
    with item("padlock"), up_close():
        cx = (tx0 + tx1) / 2 + 0.18
        # A hasp from the platform over the trapdoor edge to its staple, and
        # a combination padlock through the staple.
        box(cx, ty0 + 0.04, PLATFORM_H + 0.004, 0.035, 0.14, 0.006, iron, 0.002)
        ring(cx, ty0 + 0.11, PLATFORM_H + 0.056, 0.018, 0.004, steel, (0, pi / 2, 0))
        box(cx, ty0 + 0.11, PLATFORM_H + 0.0235, 0.05, 0.018, 0.045, brass, 0.004)
        for j in range(4):
            cyl(cx - 0.018 + j * 0.012, ty0 + 0.099, PLATFORM_H + 0.014, 0.007, 0.01, steel, (0, pi / 2, 0), n=12)


shaft = timber("Shaft pine", (1.7, 2.6, 2.6), 0.88, 0.0)
woods.add(shaft)


def teacher_desk():
    """Oak teacher's desk on the dais, facing the class (south)."""
    x, y = TEACHER
    z = PLATFORM_H
    w, dpt, h = 1.4, 0.75, 0.76
    with group((x, y, z)):
        with item("teacher-desk"):
            mark("table", w=w + 0.04, d=dpt + 0.04, h=h)
            box(0, 0, h - 0.02, w + 0.04, dpt + 0.04, 0.04, oak, 0.008)
            # Modesty panel facing the class.
            box(0, -dpt / 2 + 0.01, h / 2, w - 0.04, 0.02, h - 0.06, oak, 0.004)
            for i in range(3):
                box(-0.45 + 0.45 * i, -dpt / 2 - 0.002, h / 2, 0.3, 0.008, 0.4, oak, 0.004)
            # Left pedestal (from the teacher's chair: east) with drawers.
            for s in (-1, 1):
                px = s * (w / 2 - 0.22)
                box(px, 0, h / 2 - 0.02, 0.42, dpt - 0.04, h - 0.04, oak, 0.006)
                for k in range(3):
                    dz = 0.13 + k * 0.2
                    box(px, dpt / 2 - 0.005, dz, 0.38, 0.02, 0.17, oak, 0.004)
                    box(px, dpt / 2 + 0.01, dz + 0.04, 0.09, 0.012, 0.015, brass, 0.003)
            box(0, 0, 0.02, w - 0.04, dpt - 0.04, 0.04, oak, 0.004)
            # Corner stiles and a base rail frame the front.
            for s in (-1, 1):
                box(s * (w / 2 - 0.022), -dpt / 2 + 0.016, (h - 0.04) / 2, 0.054, 0.05, h - 0.04, oak, 0.005)
            box(0, -dpt / 2 - 0.0005, 0.05, w - 0.098, 0.018, 0.1, oak, 0.004)
        # The centre drawer holds the chalk, stars and any camera club receipt.
        with item("teacher-drawer"):
            box(0, dpt / 2 - 0.06, h - 0.1, 0.5, 0.1, 0.1, oak, 0.004)
            box(0, dpt / 2 - 0.005, h - 0.1, 0.5, 0.02, 0.1, oak, 0.004)
            with up_close():
                box(0, dpt / 2 + 0.008, h - 0.09, 0.03, 0.006, 0.03, brass, 0.002)
                cyl(0, dpt / 2 + 0.011, h - 0.09, 0.005, 0.004, dark, (pi / 2, 0, 0), n=12)
        # A plain chair behind it.
        with item("teacher-chair"), group((0.0, 0.6, 0), rot=(0, 0, 0.06)):
            chair()
    # Desk top furniture, in world coordinates.
    top = z + h
    with item("roll-book"), up_close(), group((x - 0.1, y + 0.04, top), rot=(0, 0, pi + 0.1)):
        box(0, 0, 0.012, 0.32, 0.24, 0.024, green_cloth, 0.004)
        box(0, 0, 0.026, 0.3, 0.22, 0.004, paper, 0.001)
        box(0.155, 0, 0.013, 0.012, 0.245, 0.026, green_cloth, 0.004)
        text("ROLL", 0, 0.0, 0.0285, 0.03, ink_black, "Serif-Bold", (0, 0, 0))
    with item("bell"), up_close(), group((x - 0.6, y - 0.18, top)):
        lathe(0, 0, 0, [(0, 0), (0.06, 0), (0.062, 0.006), (0.052, 0.02), (0.038, 0.05), (0.03, 0.08), (0.026, 0.09), (0, 0.092)], brass, 40)
        lathe(0, 0, 0.09, [(0, 0), (0.012, 0), (0.016, 0.03), (0.012, 0.11), (0.02, 0.13), (0, 0.15)], ebony, 24)
    with item("apple"), up_close(), group((x + 0.52, y - 0.2, top)):
        schoolroom.apple()
    with item("papers"), up_close(), group((x + 0.26, y + 0.03, top), rot=(0, 0, pi - 0.06)):
        for i in range(6):
            box(0.004 * i, 0.003 * i, 0.002 + 0.002 * i, 0.215, 0.28, 0.0015, linen, 0.0005)
        text("A+", 0.05, 0.08, 0.0145, 0.03, red_ink, "Serif-Bold", (0, 0, 0))
    with item("pencils"), up_close(), group((x + 0.58, y + 0.15, top)):
        schoolroom.pencil_jar()


green_cloth = material("Bookcloth green", "2a4a3a", 0.7, speckle=40, micro=300)
red_ink = material("Red ink", "a3201a")


def chair(seat=0.45):
    school_chair(seat, wood=oak)


def student_desk(i, seat=True):
    """A combination desk: iron standards, oak seat in front belongs to the
    desk behind. Built at the origin, the pupil facing +Y (north).
    The lid hinges along its north edge, so the pupil lifts the near edge."""
    with item(f"desk-{i}"):
        mark("table", w=0.6, d=0.42, h=DESK_TOP)
        desk_frame(seat)
        if seat:
            with group((0, SEAT, 0), rot=(0, 0, pi)):
                mark("seat", seat=0.43)
    with item(f"lid-{i}"):
        desk_lid()


DESK_TOP = 0.72


def desk_frame(seat=True):
    """The desk's iron standards, book box and ink strip (and the hanging
    seat), with no item or marks, so the attic can reuse retired desks."""
    top = DESK_TOP
    for s in (-1, 1):
        x = s * 0.27
        # Cast-iron standard: an openwork lyre.
        # It ends in a flange screwed up into the bottom of the book box.
        for t in (-1, 1):
            tube([(x, t * 0.2, 0.014), (x, t * 0.16, 0.35), (x, t * 0.193, top - 0.093)], 0.012, iron, bezier=True)
            box(x - s * 0.006, t * 0.185, top - 0.0985, 0.044, 0.05, 0.005, iron, 0.0015)
        tube([(x, -0.2, 0.014), (x, 0.2, 0.014)], 0.014, iron)
        tube([(x, -0.17, 0.33), (x, 0.0, 0.42), (x, 0.17, 0.33)], 0.009, iron, bezier=True)
        ring(x, 0, 0.42, 0.05, 0.008, iron, (0, pi / 2, 0), n=20)
        box(x, -0.21, 0.005, 0.06, 0.04, 0.01, iron, 0.003)
        box(x, 0.21, 0.005, 0.06, 0.04, 0.01, iron, 0.003)
    # Book box under the lid.
    box(0, 0.0, top - 0.09, 0.58, 0.42, 0.012, oak, 0.003)
    for s in (-1, 1):
        box(s * 0.285, 0.0, top - 0.05, 0.016, 0.42, 0.09, oak, 0.003)
        box(0, s * 0.205, top - 0.05, 0.58, 0.016, 0.09, oak, 0.003)
    # Fixed strip with the inkwell and pencil groove, at the far edge.
    with group((0, 0.19, top)):
        ink_strip()
    with up_close():
        cyl(0.2, 0.19, top + 0.006, 0.022, 0.012, glass_green, n=20)
        ring(0.2, 0.19, top + 0.011, 0.022, 0.003, brass, n=20)
    # The seat for the pupil in front hangs off the north standards.
    if seat:
        box(0, SEAT, 0.43, 0.5, 0.28, 0.025, oak, 0.006)
        box(0, SEAT - 0.15, 0.64, 0.5, 0.03, 0.2, oak, 0.006)
        for s in (-1, 1):
            tube([(s * 0.27, 0.2, 0.02), (s * 0.25, SEAT - 0.1, 0.25), (s * 0.25, SEAT, 0.42)], 0.011, iron, bezier=True)
            tube([(s * 0.25, SEAT - 0.15, 0.42), (s * 0.25, SEAT - 0.16, 0.74)], 0.009, iron)


def ink_strip():
    """The ledge behind the lid, 0.6 by 0.08, with a pencil trough gouged
    along it. Skinned as a grid with a light chart of its own, so the
    trough shades as a hollow."""
    xs = (-0.3, -0.296, -0.25, -0.2, -0.194, -0.12, -0.05, 0.02, 0.094, 0.1, 0.15, 0.2, 0.25, 0.296, 0.3)
    ys = (-0.04, -0.036, -0.022, -0.0085, -0.005, 0, 0.005, 0.0085, 0.022, 0.036, 0.04)
    nx, ny = len(xs) - 1, len(ys) - 1

    def height(i, j):
        if i in (0, nx) or j in (0, ny):
            return 0.007
        cut = {4: 0.0048, 5: 0.0062, 6: 0.0048}.get(j, 0) if -0.195 < xs[i] < 0.095 else 0
        return 0.01 - cut

    verts = [(x, y, height(i, j)) for j, y in enumerate(ys) for i, x in enumerate(xs)]
    k = nx + 1
    faces = [(q, q + 1, q + k + 1, q + k) for j in range(ny) for i in range(nx) for q in (j * k + i,)]
    n = len(verts)
    a, b = 0.3, 0.04
    verts += [(x, y, z) for z in (-0.01, 0.007) for x, y in ((-a, -b), (a, -b), (a, b), (-a, b))]
    faces += [(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)]
    faces.append((n + 3, n + 2, n + 1, n))
    grained(mesh(oak.name, verts, faces, oak))["gridded"] = (nx, ny, 150)


def desk_lid():
    top = DESK_TOP
    box(0, -0.026, top + 0.008, 0.6, 0.348, 0.022, oak, 0.004)
    # Carved initials on some lids, for character.
    box(0, -0.18, top + 0.001, 0.6, 0.015, 0.02, oak, 0.003)


glass_green = material("Inkwell glass", "22362e", 0.1, coat=0.6)


def desks():
    k = 0
    for y in DESK_Y:
        for x in DESK_X:
            with group((x, y, 0)):
                student_desk(k, y != DESK_Y[-1])
            k += 1
    # The back row still needs seats: loose ones behind it.
    for x in DESK_X:
        with item("back-seats"), group((x, DESK_Y[0] - 0.33, 0)):
            with group(rot=(0, 0, pi)):
                mark("seat", seat=0.43)
            box(0, 0, 0.43, 0.5, 0.28, 0.025, oak, 0.006)
            box(0, -0.15, 0.64, 0.5, 0.03, 0.2, oak, 0.006)
            for s in (-1, 1):
                x = s * 0.225
                # The back leg runs on up behind the seat, bent like the hanging
                # seats' irons, and is bolted through the back board.
                tube([(x, -0.135, 0.012), (x, -0.118, 0.22), (x, -0.146, 0.44), (x, -0.176, 0.56), (x, -0.178, 0.725)], 0.011, iron, bezier=True)
                tube([(x, 0.125, 0.012), (x, 0.1, 0.22), (x, 0.112, 0.418)], 0.011, iron, bezier=True)
                # A rail under the seat ties the two legs, a stretcher lower down.
                tube([(x, -0.142, 0.411), (x, 0.112, 0.411)], 0.0085, iron)
                tube([(x, -0.12, 0.16), (x, 0.108, 0.16)], 0.008, iron)
                for y in (-0.135, 0.125):
                    box(x, y, 0.005, 0.04, 0.05, 0.01, iron, 0.003)
                with up_close():
                    for z in (0.585, 0.695):
                        cyl(x, -0.1905, z, 0.0075, 0.005, iron, (pi / 2, 0, 0), n=12)
                        cyl(x, -0.134, z, 0.008, 0.003, iron, (pi / 2, 0, 0), n=16)


def radiator(k, y):
    """Cast-iron column radiator under a window, silver paint, its valve
    toward the front of the room and a riser from the boiler below."""
    with item(f"radiator-{k}"), up_close(), group((HALF_X - 0.18, y, 0), rot=(0, 0, -pi / 2)):
        schoolroom.column_radiator()


def colors():
    """The classroom flag on its bracket right of the board: 2 by 3 feet,
    with the forty-eight stars of 1957."""
    with item("colors"), up_close(), group((3.36, HALF_Y - 0.01, 2.36), scale=(0.72, 0.72, 0.72)):
        decor.flag(stars=48)


def pole():
    """The window pole's two hooks in the pier north of the windows, empty:
    the pole is flying the school flag (a live prop, flag.js)."""
    y = POLE_Y
    for z in (0.8, 1.8):
        box(HALF_X - 0.015, y, z, 0.03, 0.02, 0.04, brass, 0.004)
        bar((HALF_X - 0.02, y, z), (HALF_X - 0.07, y, z + 0.02), 0.005, brass, n=8)


bare_wood = material("Scraped walnut", "7d5230", 0.85, speckle=40)
bare_wood_pale = material("Scraped walnut, deeper", "b98c5c", 0.85, speckle=40)
scored = material("Scored walnut", "2a120a", 0.9)


def penknife(x0, x1, z, reach, strokes=34, seed=47):
    """A line of type scored out by hand: long hurried strokes back and
    forth, each a hair-thin V that starts deep and skids off to nothing,
    one flank pale and one in shade."""
    rng = random.Random(seed)
    wide = x1 - x0
    for i in range(strokes):
        long = wide * rng.uniform(0.16, 0.62)
        start = rng.uniform(x0 - 0.004, x1 - long + 0.008)
        lean = rng.gauss(-0.05, 0.045) if i % 5 else rng.uniform(-0.55, 0.4)
        if i % 5 == 0:
            long = min(long, reach * 2.4 / max(0.2, abs(lean)))
        way = 1 if rng.random() < 0.7 else -1
        half = rng.uniform(0.00035, 0.0011) * (1.25 if i % 4 == 0 else 1)
        mid = z + rng.uniform(-reach, reach) * 0.8
        bow = rng.uniform(-0.0016, 0.0016)
        spine = []
        for t in (0, 0.02, 0.07, 0.2, 0.4, 0.6, 0.8, 0.92, 1):
            u = t if way > 0 else 1 - t
            spine.append((start + long * u, mid + (u - 0.5) * long * lean + bow * sin(pi * t), half * min(1, t * 22, (1 - t) * 2.2) ** 0.8 * rng.uniform(0.8, 1.15)))
        y = -0.0056 - 0.00003 * i
        n = len(spine)
        for up, m in ((1, scored), (-1, bare_wood_pale if i % 3 else bare_wood)):
            verts = [(x, y, zz) for x, zz, _ in spine] + [(x, y, zz + up * h) for x, zz, h in spine]
            faces = [(k, k + 1, n + k + 1, n + k) if up * way > 0 else (k, n + k, n + k + 1, k + 1) for k in range(n - 1)]
            mesh(m.name, verts, faces, m)


def walls_decor():
    # West wall: honour roll and the class photograph.
    with item("honour"), group((-HALF_X + 0.04, -1.2, 1.75), rot=(0, 0, pi / 2)):
        art("honour", (0, -0.005, 0), 0.62, 1.0)
        # Where the 1947 name was: strokes of a penknife down to bare wood.
        with up_close():
            penknife(-0.152, 0.082, -0.0435, 0.0085)
        frame(0, 0, 0, 0.62, 1.0, 0.04, 0.04, ebony)
    with item("photo"), group((-HALF_X + 0.04, -2.7, 1.86), rot=(0, 0, pi / 2)):
        art("photo", (0, -0.005, 0), 0.8, 0.6)
        frame(0, 0, 0, 0.8, 0.6, 0.03, 0.035, oak)
    # South wall: bulletin board, between the wainscot cap and the rail.
    with item("bulletin"), group((0.2, -HALF_Y + 0.04, 1.74), rot=(0, 0, pi)):
        side = 1.15
        art("bulletin", (0, -0.006, 0), side, side)
        frame(0, 0, 0, side, side, 0.04, 0.045, oak)
        notices(side)
    with item("calendar"), group((-1.55, -HALF_Y + 0.03, 1.62), rot=(0, 0, pi)):
        art("calendar", (0, -0.006, 0), 0.4, 0.43)
        # Hung from a nail by a punched hole at the top.
        with up_close():
            cyl(0, -0.004, 0.235, 0.004, 0.02, iron, (pi / 2, 0, 0), n=8)
    # East wall posters between the windows.
    with item("rules"), group((HALF_X - 0.03, -1.15, 1.75), rot=(0, 0, -pi / 2)):
        art("rules", (0, 0, 0), 0.5, 0.62)
        frame(0, 0.005, 0, 0.5, 0.62, 0.02, 0.025, oak)
    with item("times"), group((HALF_X - 0.03, 1.15, 1.75), rot=(0, 0, -pi / 2)):
        art("table", (0, -0.003, 0), 0.45, 0.45)
        with up_close():
            for sx in (-1, 1):
                ball(sx * 0.2, -0.006, 0.2, 0.006, 0.004, 0.006, brass)
    # Crank pencil sharpener screwed to an oak block on the wall, its
    # shavings drawer underneath; facing into the room (+Y).
    with item("sharpener"), up_close(), group((-0.95, -HALF_Y + 0.0, 1.2)):
        box(0, 0.01, 0, 0.12, 0.02, 0.16, oak, 0.004)
        box(0, 0.05, 0.02, 0.06, 0.06, 0.07, steel, 0.008)
        box(0, 0.05, -0.035, 0.065, 0.062, 0.03, steel, 0.004)
        cyl(0, 0.09, 0.025, 0.02, 0.025, steel, (pi / 2, 0, 0), n=20)
        cyl(0, 0.104, 0.025, 0.007, 0.004, black, (pi / 2, 0, 0), n=12)
        bar((0.033, 0.05, 0.02), (0.06, 0.05, 0.06), 0.004, steel, n=8)
        ball(0.06, 0.05, 0.068, 0.009, 0.009, 0.012, ebony)


def door():
    """The entry door. A drift has packed against it from the yard."""
    with group((0, -HALF_Y, 0)):
        with item("building"):
            doors.frame(*DOOR, 2.32, depth=0.12, m=oak, w=0.075, y=-0.005)
        doors.hang(*DOOR, 2.32, "door", y=0.06, swing=-pi / 2, into=-1, m=oak,
                   builder=lambda w, h, m: doors.panelled(w, h, m, pane=frost))


frost = material("Frosted glass", "e8dccb", 0.45, emit=("f2c48c", 0.5))


def piano():
    """Upright piano against the west wall in the south-west corner,
    keyboard to the east, under the class photograph."""
    with item("piano"), group(PIANO, rot=(0, 0, pi / 2)):
        with group((0, -0.21, 0)):
            mark("table", w=1.32, d=0.15, h=0.74)  # keyboard
        w, d, h = 1.48, 0.6, 1.26
        # Local -Y faces the room after the turn.
        # The front board above the keys stands back under the lid, which
        # leaves room for the music desk to lean.
        box(0, 0.08, 0.47, w, 0.36, 0.94, piano_case, 0.01)
        box(0, 0.11, 1.1, w, 0.3, 0.33, piano_case, 0.004)
        for s in (-1, 1):
            box(s * (w / 2 - 0.02), -0.07, 1.1, 0.04, 0.06, 0.33, piano_case, 0.006)
        box(0, 0.08, h + 0.02, w + 0.04, 0.4, 0.04, piano_case, 0.012)
        for s in (-1, 1):
            box(s * (w / 2 - 0.03), -0.12, 0.38, 0.06, 0.44, 0.76, piano_case, 0.012)
            lathe(s * (w / 2 - 0.05), -0.31, 0, [(0, 0), (0.035, 0), (0.04, 0.02), (0.03, 0.08), (0.04, 0.2), (0.03, 0.3), (0.035, 0.42), (0, 0.42)], piano_case, 20)
        # Key bed, keys and fallboard (open).
        box(0, -0.17, 0.7, w - 0.12, 0.3, 0.04, piano_case, 0.006)
        with up_close():
            n = 52
            kw = (w - 0.16) / n
            for i in range(n):
                box(-(w - 0.16) / 2 + kw * (i + 0.5), -0.21, 0.73, kw - 0.0015, 0.15, 0.02, ivory, 0.0015)
            for i in range(n - 1):
                if i % 7 in (2, 6):
                    continue
                box(-(w - 0.16) / 2 + kw * (i + 1), -0.17, 0.75, kw * 0.6, 0.09, 0.025, black, 0.002)
        with up_close():
            # The slip in front of the keys, the blocks at their ends and the
            # strip of felt behind them.
            box(0, -0.2965, 0.722, w - 0.12, 0.02, 0.044, piano_case, 0.005)
            for s in (-1, 1):
                box(s * 0.6705, -0.2, 0.738, 0.018, 0.17, 0.05, piano_case, 0.004)
            box(0, -0.13, 0.7455, w - 0.16, 0.007, 0.012, piano_felt, 0.002)
            # The fallboard, folded up behind the keys, its maker in gilt.
            with group((0, -0.112, 0.845), rot=(-0.07, 0, 0)):
                box(0, 0, 0, w - 0.126, 0.016, 0.165, piano_case, 0.004)
                cyl(0, -0.004, 0.082, 0.0105, w - 0.128, piano_case, (0, pi / 2, 0), n=20)
                text("Halverson Bros.", 0, -0.0084, 0.012, 0.034, gold_leaf, "Serif-Italic")
                text("SAINT PAUL", 0, -0.0084, -0.022, 0.0125, gold_leaf, "Serif-Regular", spacing=1.4)
            for x in (-0.45, 0, 0.45):
                cyl(x, -0.116, 0.936, 0.0045, 0.07, brass, (0, pi / 2, 0), n=12)
            # The music desk: a ledge with a lip, and a framed board leaning
            # back from it with a fielded panel at either side.
            box(0, -0.105, 0.952, w - 0.1, 0.1, 0.02, piano_case, 0.007)
            box(0, -0.152, 0.966, w - 0.13, 0.008, 0.016, piano_case, 0.003)
            with group((0, -0.112, 0.962), rot=(-0.2, 0, 0)):
                wide, tall, m = 1.22, 0.262, 0.032
                box(0, 0.008, tall / 2, wide - 0.02, 0.01, tall - 0.02, piano_case, 0.001)
                for dz in (m / 2, tall - m / 2):
                    box(0, 0, dz, wide, 0.022, m, piano_case, 0.006)
                for x in (-(wide - m) / 2, -0.3, 0.3, (wide - m) / 2):
                    box(x, 0, tall / 2, m, 0.021, tall - 2 * m + 0.002, piano_case, 0.005)
                for s in (-1, 1):
                    box(s * 0.446, 0, tall / 2, 0.226, 0.016, tall - 2 * m - 0.026, piano_case, 0.0065)
                # The school song, a little askew.
                with group((0.012, -0.0135, 0.156), rot=(0, 0.018, 0)):
                    box(0, 0, 0, 0.42, 0.0024, 0.3, paper, 0.0008)
                    box(0, -0.0016, 0, 0.0008, 0.0008, 0.298, piano_fold, 0)
                    text("Pine Hollow, Fair and Free", 0, -0.0016, 0.125, 0.018, ink_black, "Serif-Italic")
                    rng = random.Random(1912)
                    for page in (-1, 1):
                        for k in range(5):
                            z = 0.085 - 0.048 * k
                            for j in range(5):
                                box(page * 0.105, -0.0015, z - 0.005 * j, 0.18, 0.0004, 0.0006, ink_black, 0)
                            for q in range(11):
                                x, up = page * 0.105 - 0.078 + q * 0.0156, rng.randint(0, 7)
                                cyl(x, -0.0016, z - 0.0225 + up * 0.0025, 0.0024, 0.0005, ink_black, (pi / 2, 0, 0), n=10)
                                box(x + (0.0021 if up < 4 else -0.0021), -0.0016, z - 0.0225 + up * 0.0025 + (0.007 if up < 4 else -0.007), 0.0006, 0.0004, 0.014, ink_black, 0)
        # Panelled case: a toe plinth and two fielded panels in the kick
        # board, each in a moulded frame.
        box(0, -0.108, 0.04, w - 0.12, 0.024, 0.08, piano_case, 0.006)
        for cx, cz, pw, ph in ((-0.32, 0.37, 0.52, 0.44), (0.32, 0.37, 0.52, 0.44)):
            m = 0.028
            for dz in (-1, 1):
                box(cx, -0.106, cz + dz * (ph - m) / 2, pw, 0.016, m, piano_case, 0.005)
            for dx in (-1, 1):
                box(cx + dx * (pw - m) / 2, -0.106, cz, m, 0.016, ph - 2 * m, piano_case, 0.005)
            box(cx, -0.104, cz, pw - 2 * m - 0.012, 0.012, ph - 2 * m - 0.012, piano_case, 0.012)
        # Pedals and candle brackets.
        for s in (-1, 0, 1):
            box(s * 0.07, -0.24, 0.06, 0.03, 0.1, 0.012, brass, 0.004)
        with up_close():
            for s in (-1, 1):
                cyl(s * 0.72, -0.102, 1.06, 0.018, 0.006, brass, (pi / 2, 0, 0), n=20)
                tube([(s * 0.72, -0.1, 1.06), (s * 0.715, -0.16, 1.035), (s * 0.7, -0.215, 1.05), (s * 0.7, -0.22, 1.078)], 0.0045, brass, bezier=True)
                lathe(s * 0.7, -0.22, 1.076, [(0, 0), (0.012, 0), (0.034, 0.006), (0.036, 0.009), (0.033, 0.009), (0.014, 0.004), (0.0125, 0.024), (0.0095, 0.024), (0.0095, 0.006), (0, 0.006)], brass, 28)
                # A candle in each, one burned lower than the other, with
                # the wax that ran before it was put out.
                tall = 0.082 if s > 0 else 0.051
                with group((s * 0.7, -0.22, 1.084)):
                    lathe(0, 0, 0, [(0, 0), (0.0092, 0), (0.0088, tall - 0.004), (0.0078, tall), (0.0055, tall - 0.0012), (0, tall - 0.003)], candle_wax, 24)
                    cyl(0.0004, 0, tall + 0.002, 0.0009, 0.011, black, (0.12, 0.2, 0), n=8)
                    for turn, down in ((0.6, 0.022), (2.3, 0.034), (4.4, 0.013)):
                        ball(0.0088 * cos(turn), 0.0088 * sin(turn), tall - down / 2 - 0.002, 0.0021, 0.0021, down / 2, candle_wax)
                        ball(0.0091 * cos(turn), 0.0091 * sin(turn), tall - down, 0.003, 0.003, 0.0042, candle_wax)
    # Pushed in under the keys, as it is left when nobody plays.
    with item("bench"), group((PIANO[0] + 0.33, PIANO[1], 0), rot=(0, 0, pi / 2)):
        with group(rot=(0, 0, pi)):
            mark("seat", seat=0.485)
        box(0, 0, 0.46, 0.8, 0.34, 0.05, piano_case, 0.01)
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * 0.35, sy * 0.13, 0.22, 0.04, 0.04, 0.44, piano_case, 0.006)



candle_wax = material("Candle wax", "e6d8b8", 0.42, coat=0.25)
piano_felt = material("Piano felt", "7a1f1c", 0.95, speckle=40)
# Gold leaf under varnish: it takes light like paint, so the name reads in the shade.
gold_leaf = material("Piano gold leaf", "e2b457", 0.42)
piano_fold = material("Fold in the music", "8f866f", 0.95)
piano_case = timber("Piano walnut", (0.55, 0.45, 0.38), 0.38, 0.14)
woods.add(piano_case)

def globe_mesh(r, north):
    """A UV sphere half (north or south) mapped onto the atlas map."""
    u0, v0, u1, v1 = map_uv()
    rings = 14
    segs = 40
    verts, faces, uvs = [], [], []
    lats = [i / rings * pi / 2 for i in range(rings + 1)]
    if not north:
        lats = [-a for a in lats]
    for j, lat in enumerate(lats):
        for i in range(segs + 1):
            lon = -pi + i / segs * tau
            verts.append((r * cos(lat) * cos(lon), r * cos(lat) * sin(lon), r * sin(lat)))
            uvs.append((u0 + (u1 - u0) * i / segs, v0 + (v1 - v0) * (lat / pi + 0.5)))
    for j in range(rings):
        for i in range(segs):
            a = j * (segs + 1) + i
            b = a + segs + 1
            faces.append((a, a + 1, b + 1, b) if north else (a, b, b + 1, a + 1))
    return verts, faces, uvs


def globe():
    """Floor-standing globe on the dais. The north half lifts on a hinge."""
    gx, gy, gz = 3.05, 3.05, PLATFORM_H
    r = 0.21
    centre = gz + 0.92
    tilt = 0.41  # 23.4 degrees
    with item("globe"), up_close():
        with group((gx, gy, gz)):
            lathe(0, 0, 0, [(0, 0), (0.22, 0), (0.22, 0.03), (0.16, 0.05), (0.05, 0.08), (0.035, 0.12), (0.05, 0.3), (0.03, 0.5), (0.045, 0.56), (0.02, 0.6), (0, 0.6)], oak, 32)
            for a in (0, tau / 3, 2 * tau / 3):
                bar((0.05 * cos(a), 0.05 * sin(a), 0.1), (0.24 * cos(a), 0.24 * sin(a), 0.02), 0.014, oak, n=10)
            # The horizon ring, and a half meridian slung under the ball in
            # the plane of its tilt. It stops at the ring, so the top can open.
            ring(0, 0, 0.92, r + 0.05, 0.01, brass)
            swept([((r + 0.035) * cos(a), 0, 0.92 - (r + 0.035) * sin(a)) for a in (pi * k / 48 for k in range(49))], 0.0115, brass, 20)
            for s in (-1, 1):
                ball(s * (r + 0.04), 0, 0.92, 0.021, 0.015, 0.0165, brass)
            lathe(0, 0, 0.595, [(0, 0), (0.024, 0), (0.026, 0.006), (0.017, 0.016), (0.0165, 0.05), (0.023, 0.062), (0.023, 0.084), (0, 0.084)], brass, 32)
        with group((gx, gy, centre), rot=(0, tilt, 0)):
            v, f, uv = globe_mesh(r, False)
            mesh("Globe south", v, f, atlas, True, uvs_for(f, uv))
            # It opens on a pasteboard bowl with a felt-covered floor.
            schoolroom.globe_bowl(r, False, 0.1)
            # The south pin turns in a boss on the meridian.
            bar((0, 0, -r - 0.045), (0, 0, -r + 0.006), 0.0055, brass, n=16)
            lathe(0, 0, -r - 0.062, [(0, 0), (0.007, 0.001), (0.0165, 0.007), (0.0185, 0.0165), (0.0165, 0.041), (0.012, 0.046), (0, 0.046)], brass, 28)
    with item("globe-top"), up_close():
        with group((gx, gy, centre), rot=(0, tilt, 0)):
            v, f, uv = globe_mesh(r, True)
            mesh("Globe north", v, f, atlas, True, uvs_for(f, uv))
            schoolroom.globe_bowl(r, True)
            # The hour dial at the north pole, and the knob that lifts the lid.
            lathe(0, 0, r - 0.004, [(0, 0), (0.034, 0), (0.036, 0.003), (0.036, 0.0065), (0.034, 0.008), (0.009, 0.0085), (0.0065, 0.013), (0.006, 0.02), (0.0105, 0.026), (0.0125, 0.033), (0.0095, 0.04), (0.004, 0.0435), (0, 0.044)], brass, 40)
            # Two brass setting rings: latitude and longitude, engraved.
            ring(0, 0, 0.0, r + 0.006, 0.004, brass)


def uvs_for(faces, uv):
    # studio.surface expects per-vertex UVs indexed by vertex.
    return uv


def cart():
    """The library returns cart, parked on the dais. It stands squarely over
    the cellar trapdoor, and its boarded base hides the trapdoor and its
    padlock completely. The game rolls it east along the dais once the
    four books are back on their shelf."""
    cx, cy = CART
    with item("cart"), group((cx, cy, PLATFORM_H)):
        w, d = CART_W, CART_D
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * (w / 2 - 0.02), sy * (d / 2 - 0.02), 0.47, 0.035, 0.035, 0.8, oak, 0.006)
                with up_close():
                    # Swivel casters on iron brackets.
                    box(sx * (w / 2 - 0.02), sy * (d / 2 - 0.02), 0.065, 0.04, 0.03, 0.012, iron, 0.002)
                    cyl(sx * (w / 2 - 0.02), sy * (d / 2 - 0.02) + 0.012, 0.03, 0.03, 0.018, black, (0, pi / 2, 0), n=16)
        for z in (0.3, 0.68):
            box(0, 0, z, w - 0.02, d - 0.02, 0.022, oak, 0.004)
            # A lip front and back so books don't slide off.
            for sy in (-1, 1):
                box(0, sy * (d / 2 - 0.02), z + 0.04, w - 0.06, 0.015, 0.06, oak, 0.003)
        # A boarded base down to the casters, so nothing shows underneath.
        for sy in (-1, 1):
            box(0, sy * (d / 2 - 0.012), 0.165, w - 0.02, 0.012, 0.25, oak, 0.003)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.012), 0, 0.165, 0.012, d - 0.04, 0.25, oak, 0.003)
        # End panels, and a rail between the posts to push it by.
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.02), 0, 0.5, 0.015, d - 0.06, 0.36, oak, 0.003)
            bar((sx * (w / 2 - 0.02), -d / 2 + 0.03, 0.845), (sx * (w / 2 - 0.02), d / 2 - 0.03, 0.845), 0.0125, oak, n=20)
        box(0, -d / 2 + 0.005, 0.73, 0.34, 0.004, 0.05, paper, 0.001)
        text("RETURNS", 0, -d / 2 + 0.002, 0.73, 0.03, ink_black, "Serif-Bold")


def bookcase():
    """The swinging bookcase that fills the west-wall opening. Its middle
    shelf has the gaps for the returned books (live props)."""
    y0, y1 = BOOKCASE
    # 20 mm linings in the wall, 6 mm running clearance around the case.
    gap = 0.006
    w, depth, h = y1 - y0 - 2 * (0.02 + gap), 0.3, 2.305
    hinge = (-3.66, y1 - 0.02 - gap, 0)
    # The case stands proud of the wall, so a moulded oak casing round the
    # opening closes the slot between its back and the plaster: without it the nook
    # shows past the case's sides. 3 mm clear of the case, which swings away
    # from the casing as it opens.
    with item("building"), group((-HALF_X + 0.01, 0, 0), rot=(0, 0, pi / 2)):
        # Moulded like the trim on the rest of the room. The wainscot stops
        # against its legs and the picture rail dies into its capped head.
        doors.casing(y0 + 0.023, y1 - 0.023, 2.32, m=oak, accent=ebony, w=0.075, stop=0.045, cap=0.09)
    with item("bookcase"), group(hinge, rot=(0, 0, -pi / 2)):
        mark("door", leaf="bookcase", opening=(-gap, w + gap, 2.32), swing=1.45, into=1)
    with item("bookcase"), group((hinge[0] - depth / 2, (y0 + y1) / 2, gap), rot=(0, 0, pi / 2)):
        bottom = shelving.carcass(w, h, depth, oak, kick=0.086, flush=True)
        shelves = (bottom, 0.555, 0.985, 1.405, 1.835)
        for z in shelves[1:]:
            shelving.shelf(w - 0.038, depth, z, oak)
        # Books on all but the gap shelf (the third, z 0.98).
        printed = []
        for k, z in enumerate(shelves):
            if k == 2 or k == 4:
                continue
            with group((0, -depth / 2 + 0.02, z)):
                books.books(w - 0.12, 0.3, depth=0.215, rng=Random(k + 13), bound=k == 3, once=printed)
        # Top shelf: a run of the best books, and the county spelling cup.
        with group((-0.27, -depth / 2 + 0.03, 1.835)):
            books.books(0.6, 0.29, depth=0.215, rng=Random(29), bound=True, lean=True, once=printed)
        with up_close(), group((0.3, -0.03, 1.835), rot=(0, 0, 0.12)):
            schoolroom.loving_cup(("COUNTY", "SPELLING BEE"))
        # Gap shelf: a run of baked books with spaces the game fills.
        # Call numbers are written on live labels so a new game can change them.
        # The librarian's cards, in brass holders on the edge of the shelf.
        with up_close():
            for x, word, wide in ((-0.27, "FICTION", 0.115), (0.27, "NONFICTION", 0.15)):
                with group((x, -depth / 2, 0.968)):
                    box(0, -0.001, 0, wide, 0.0012, 0.023, paper, 0)
                    for s in (-1, 1):
                        box(0, -0.0018, s * 0.0118, wide + 0.008, 0.0036, 0.0036, brass, 0.0008)
                        box(s * (wide / 2 + 0.002), -0.0018, 0, 0.004, 0.0036, 0.0236, brass, 0.0008)
                        ball(s * (wide / 2 + 0.002), -0.0038, 0, 0.0016, 0.0008, 0.0016, aged)
                    text(word, 0, -0.0019, 0, 0.0185, ink_black, "Serif-Bold")


COAT = (1.62, -HALF_Y)  # x of the hook her coat hangs from, and the wall


def hanging_coat(x, wall, top, m, collar):
    """A long coat hung by its loop from a hook: the back lies against the
    wall, the front falls in a slight bell to the hem, the shoulders slump
    forward and the sleeves hang down the front."""
    rows = [
        # z below the hook, half-width, depth off the wall
        (0.03, 0.06, 0.05),
        (0.1, 0.15, 0.1),
        (0.17, 0.2, 0.16),
        (0.3, 0.21, 0.19),
        (0.55, 0.2, 0.2),
        (0.8, 0.21, 0.19),
        (1.05, 0.25, 0.2),
        (1.14, 0.26, 0.19),
    ]
    n = 18
    # Clear of the wainscot cap, which stands 6 cm off the wall.
    wall += 0.05
    verts, faces = [], []
    for k, (dz, hw, d) in enumerate(rows):
        for i in range(n):
            t = pi * i / (n - 1)  # 0 at one side, pi at the other, round the front
            sx = cos(t)
            front = sin(t)
            # A soft fold every few segments down the skirt.
            fold = 0.008 * sin(6 * t + k) * (k > 3)
            verts.append((x + hw * sx, wall + 0.025 + d * front + fold, top - dz))
    for k in range(len(rows) - 1):
        for i in range(n - 1):
            a, b = k * n + i, (k + 1) * n + i
            faces.append((a, b, b + 1, a + 1))
    mesh("Coat", verts, faces, m, True)
    # The back panel against the wall closes the shape.
    box(x, wall + 0.02, top - 0.6, 0.42, 0.01, 1.1, m, 0.004)
    # Sleeves hang down the front from the slumped shoulders.
    for s in (-1, 1):
        tube([(x + s * 0.19, wall + 0.15, top - 0.18), (x + s * 0.2, wall + 0.2, top - 0.45), (x + s * 0.17, wall + 0.22, top - 0.72)], 0.048, m, bezier=True)
        cyl(x + s * 0.17, wall + 0.22, top - 0.74, 0.045, 0.04, collar, n=14)
    # Collar turned up round the hook, and a row of buttons.
    tube([(x - 0.07, wall + 0.06, top - 0.06), (x, wall + 0.11, top - 0.1), (x + 0.07, wall + 0.06, top - 0.06)], 0.022, collar, bezier=True)
    with up_close():
        for k in range(4):
            cyl(x + 0.04, wall + 0.226, top - 0.32 - 0.16 * k, 0.011, 0.008, aged, (pi / 2, 0, 0), n=12)


def coat():
    """Coat hooks on an oak rail by the door. Miss Avery's winter coat hangs
    there with her red scarf on the next hook; the torch is in its pocket."""
    x, wall = COAT
    z = 1.72
    with item("coathooks"):
        box(1.55, wall + 0.012, z, 1.0, 0.024, 0.11, oak, 0.006)
        for hx in (1.18, 1.4, 1.62, 1.97):
            with up_close():
                tube([(hx, wall + 0.024, z), (hx, wall + 0.07, z + 0.01), (hx, wall + 0.075, z + 0.05)], 0.005, brass, bezier=True)
                tube([(hx, wall + 0.024, z - 0.01), (hx, wall + 0.09, z - 0.03), (hx, wall + 0.095, z + 0.0)], 0.005, brass, bezier=True)
    with item("coat"):
        hanging_coat(x, wall, z - 0.02, wool, wool_dark)
        # Pocket flap on the right front, where the torch is.
        box(x - 0.1, wall + 0.235, z - 0.62, 0.15, 0.02, 0.05, wool_dark, 0.006)
    # Her scarf hangs on the hook by the door.
    with item("scarf"), up_close(), group((1.97, wall + 0.082, z - 0.004), rot=(0, 0, pi)):
        schoolroom.knit_scarf()


wool = material("Camel wool felt", "7a6248", 0.9, speckle=60, micro=200)
wool_dark = material("Brown wool felt", "4a3a2a", 0.9, speckle=60)


def pendants():
    for x in (-2.0, 2.0):
        for y in (-1.6, 1.2):
            with item("pendant"), up_close():
                bar((x, y, HEIGHT - 0.04), (x, y, HEIGHT - 0.85), 0.008, brass, n=20)
                lathe(x, y, HEIGHT - 0.92, [(0, 0), (0.06, 0), (0.07, 0.04), (0.03, 0.07), (0, 0.08)], brass, 20)
                # A smooth opal globe, turned as a profile so it stays round.
                r = 0.15
                lathe(x, y, HEIGHT - 1.08 - r, [(r * sin(t * pi / 16), r - r * cos(t * pi / 16)) for t in range(17)], opalescent, 40)
                # The canopy, screwed up tight against the plaster.
                lathe(x, y, HEIGHT - 0.064, [(0, 0), (0.0125, 0), (0.0145, 0.004), (0.0145, 0.012), (0.012, 0.016), (0.024, 0.021), (0.046, 0.034), (0.06, 0.05), (0.065, 0.058), (0.067, 0.064), (0, 0.064)], brass, 48)
            light((x, y, HEIGHT - 1.1), 56, "ffd8a8", 0.15)


def teacher_lamp():
    from desk import lamp

    x, y = TEACHER
    with item("lamp"), group((x - 0.52, y + 0.12, PLATFORM_H + 0.76), rot=(0, 0, -0.3)):
        lamp()


def crumple(x, y, z, r, seed, m):
    """A ball of crumpled paper: a sphere pushed in and out in sharp facets."""
    import random

    rng = random.Random(seed)
    rings, segs = 7, 10
    verts, faces = [], []
    for j in range(rings + 1):
        lat = -pi / 2 + pi * j / rings
        for i in range(segs):
            lon = tau * i / segs
            k = r * (0.72 + 0.4 * rng.random())
            verts.append((x + k * cos(lat) * cos(lon), y + k * cos(lat) * sin(lon) * 0.9, z + k * sin(lat) * 0.8))
    for j in range(rings):
        for i in range(segs):
            a, b = j * segs + i, j * segs + (i + 1) % segs
            faces.append((a, b, b + segs))
            faces.append((a, b + segs, a + segs))
    mesh("Crumpled paper", verts, faces, m)


tin_paint = material("Painted tin", "61735c", 0.72, 0.15, speckle=30, micro=90)
tin_inside = material("Tin inside", "2a2f28", 0.85, 0.1, speckle=40)


def wastebasket():
    with item("basket"), group((0.2, 2.78, PLATFORM_H)):
        lathe(0, 0, 0, [(0, 0), (0.12, 0), (0.15, 0.32), (0.155, 0.33), (0.153, 0.335)], tin_paint, 28)
        # Open at the top: reversed so the faces point inward.
        lathe(0, 0, 0.01, [(0.144, 0.318), (0.115, 0), (0, 0)], tin_inside, 28)
        with up_close():
            crumple(0.03, 0.02, 0.3, 0.05, 3, linen)
            crumple(-0.06, -0.02, 0.28, 0.045, 8, linen)
            crumple(0.04, -0.07, 0.27, 0.04, 11, paper)
            crumple(-0.02, 0.07, 0.26, 0.04, 5, paper)


def chimney_breast():
    """The boiler's chimney in the north-west corner, bare brick."""
    x0, x1, y0, y1 = CHIMNEY
    with item("chimney"):
        box((x0 + x1) / 2, (y0 + y1) / 2 + 0.01, HEIGHT / 2, x1 - x0 - 0.02, y1 - y0, HEIGHT, mortar)
        with group(((x0 + x1) / 2, y0, 0)):
            brickwork(x1 - x0, 0, HEIGHT, colour=1, right=CORNER, headers=True)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, 0, HEIGHT, colour=2, left=CORNER, headers=True)


def hatch():
    """The attic hatch: a panel hinged on its north edge with a ring for the
    window pole, and a folding ladder that comes down when it opens."""
    x0, x1, y0, y1 = HATCH
    cx = (x0 + x1) / 2
    with item("hatch"):
        w, d = x1 - x0 - 0.01, y1 - y0 - 0.01
        box(cx, (y0 + y1) / 2, HEIGHT - 0.005, w - 0.078, d - 0.078, 0.03, cream, 0.002)
        # Framed in pine, whose edge is what shows when it's up.
        for s in (-1, 1):
            box(cx + s * (w / 2 - 0.02), (y0 + y1) / 2, HEIGHT - 0.005, 0.04, d, 0.03, rafter, 0.0015)
            box(cx, (y0 + y1) / 2 + s * (d / 2 - 0.02), HEIGHT - 0.005, w - 0.08, 0.04, 0.03, rafter, 0.0015)
        # Its back, seen from the attic: ledged boards, and strap hinges.
        rng = random.Random(8)
        for k in range(5):
            bw = (w - 0.06) / 5
            box(cx + (k - 2) * bw, (y0 + y1) / 2 - 0.008 + rng.uniform(-0.002, 0.002), HEIGHT + 0.0165, bw - 0.003, d - 0.074, 0.013, rafter, 0.001)
        for y in (y0 + 0.16, y1 - 0.2):
            box(cx, y, HEIGHT + 0.032, w - 0.1, 0.075, 0.018, rafter, 0.002)
        with up_close():
            for s in (-1, 1):
                x = cx + s * 0.27
                box(x, y1 - 0.11, HEIGHT + 0.0425, 0.032, 0.2, 0.004, iron, 0.001)
                cyl(x, y1 - 0.008, HEIGHT + 0.0425, 0.0065, 0.036, iron, (0, pi / 2, 0), n=16)
                for y in (0.05, 0.1, 0.17):
                    ball(x, y1 - y - 0.012, HEIGHT + 0.0448, 0.005, 0.005, 0.0022, iron)
        for s in (-1, 1):
            # Flush with the leaf's edge, so no plaster shows round it.
            box(cx + s * (w / 2 - 0.02), (y0 + y1) / 2, HEIGHT - 0.0255, 0.041, d + 0.001, 0.012, oak, 0.003)
            box(cx, (y0 + y1) / 2 + s * (d / 2 - 0.02), HEIGHT - 0.0255, w - 0.082, 0.041, 0.012, oak, 0.003)
        with up_close():
            box(cx, y0 + 0.1, HEIGHT - 0.035, 0.05, 0.03, 0.01, iron, 0.002)
            ring(cx, y0 + 0.1, HEIGHT - 0.075, 0.035, 0.006, iron, (0, pi / 2, 0))
    with item("attic-ladder"):
        top = (y1 - 0.06, HEIGHT + 0.02)
        foot = (y0 - 0.55, 0.0)
        run, rise = top[0] - foot[0], top[1] - foot[1]
        length = (run * run + rise * rise) ** 0.5
        tilt = -atan2(run, rise)
        for s in (-1, 1):
            with group((cx + s * 0.21, (top[0] + foot[0]) / 2, rise / 2), rot=(tilt, 0, 0)):
                box(0, 0, 0, 0.03, 0.09, length - 0.059, pine, 0.004)
        n = 12
        for k in range(1, n):
            t = k / n
            with group((cx, foot[0] + run * t, rise * t), rot=(tilt, 0, 0)):
                box(0, 0, 0, 0.42, 0.1, 0.022, pine, 0.003)
        for s in (-1, 1):
            box(cx + s * 0.21, foot[0] + 0.03, 0.01, 0.05, 0.12, 0.02, black, 0.003)



def build():
    with item("building"):
        shell()
    windows()
    chalkboard()
    clock()
    platform()
    teacher_desk()
    teacher_lamp()
    desks()
    for k, y in enumerate(WINDOWS):
        radiator(k, y)
    pole()
    colors()
    walls_decor()
    door()
    piano()
    globe()
    cart()
    bookcase()
    coat()
    pendants()
    wastebasket()
    chimney_breast()
    hatch()
