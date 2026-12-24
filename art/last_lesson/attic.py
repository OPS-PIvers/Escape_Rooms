"""The attic over the classroom: a pitched roof on bare rafters, a plank
walkway down the middle, the chimney climbing the north-west corner.

Floor at 3.86. The rafters' undersides fall from 2.0 m of headroom at the
ridge (y = 0) to 0.25 m at the eaves (y = +-3.6). The time capsule is
walled up behind loose bricks in the chimney's south face, where only a
crawl reaches. assets/js/lesson/walk.js keeps the same numbers.
"""

from math import atan2, cos, hypot, pi, sin
from random import Random

from classroom import CHIMNEY, HALF_X, HALF_Y, HATCH, HEIGHT, desk_frame, desk_lid
from props import books, schoolroom, theatre
from forms import loft
from props.boiler_room import grained, spline, swept
from shared import CORNER, brickwork, cream, oak, rafter
import studio
from studio import (
    timber,
    aged,
    ball,
    bar,
    black,
    brass,
    box,
    cyl,
    dark,
    gold,
    group,
    item,
    iron,
    lathe,
    light,
    linen,
    material,
    mesh,
    paper,
    ring,
    tube,
    up_close,
    wood,
)

FLOOR = 3.86
EAVE = 4.11  # rafter underside at y = +-HALF_Y
RIDGE = 5.86  # rafter underside at y = 0
DEPTH = 0.167  # rafter depth, measured vertically
PITCH = atan2(RIDGE - EAVE, HALF_Y)
WALK = 0.45  # walkway half-width
GABLE = HALF_X + 0.06

lath = timber("Sawn lath", (2.4, 3.7, 3.9), 0.9, 0.0)
studio.woods.add(lath)
plank = timber("Rough-sawn attic plank", (2.3, 3.75, 3.7), 0.9, 0.0)
studio.woods.add(plank)
boards = timber("Roof sheathing", (1.92, 2.9, 3.0), 0.92, 0.0)
studio.woods.add(boards)
sooty_mortar = material("Sooty lime mortar plaster", "5f594e", 0.95, speckle=8, micro=60)
plaster_keys = material("Ceiling keys plaster", "8f897c", 0.95, speckle=30)
moon = material("Moonlit louvre", "8ea6cf", 0.6, emit=("8ea6cf", 0.6))
bare = material("Bare cut wood", "94714a", 0.85, speckle=30)
cut_shade = material("Cut in shade", "1a110a", 0.95, speckle=30)
rope = material("Hemp rope", "a48a5c", 0.9, speckle=60)


def roof_z(y):
    """Underside of the rafters above y."""
    return RIDGE - (RIDGE - EAVE) * min(abs(y), HALF_Y) / HALF_Y


def floor():
    # Joists between the classroom ceiling and the attic floor, lath between.
    hx0, hx1, hy0, hy1 = HATCH
    # The lath stops at the same trimmed opening as the ceiling below.
    for a, b, c, d in ((-HALF_X, hx0, -HALF_Y, HALF_Y), (hx1, HALF_X, -HALF_Y, HALF_Y),
                       (hx0, hx1, -HALF_Y, hy0), (hx0, hx1, hy1, HALF_Y)):
        # The back of the classroom's ceiling: sawn lath in five-foot
        # lengths, and the plaster that squeezed up between the strips.
        box((a + b) / 2, (c + d) / 2, 3.6655, b - a, d - c, 0.011, plaster_keys, 0.0)
        rows = round((d - c) / 0.056)
        for i in range(rows):
            y = c + (i + 0.5) * (d - c) / rows
            left = a
            first = True
            while left < b - 0.01:
                right = min(b, left + (1.6 if not first or i % 6 < 3 else 0.8))
                first = False
                box((left + right) / 2, y, 3.674, right - left - 0.003, 0.043, 0.008, lath, 0.0)
                left = right
    x = -HALF_X + 0.2
    while x < HALF_X:
        if hx0 - 0.04 < x < hx1 + 0.04:
            for a, b in ((-HALF_Y, hy0 - 0.06), (hy1 + 0.06, HALF_Y)):
                box(x, (a + b) / 2, 3.7595, 0.05, b - a, 0.16, rafter, 0.004)
        else:
            box(x, 0, 3.7595, 0.05, 2 * HALF_Y, 0.16, rafter, 0.004)
        x += 0.4
    # Trimmers round the hatch opening.
    for s in (-1, 1):
        box((hx0 + hx1) / 2, (hy0 + hy1) / 2 + s * ((hy1 - hy0) / 2 + 0.03), 3.7595, hx1 - hx0 + 0.12, 0.05, 0.16, rafter, 0.004)
        box((hx0 + hx1) / 2 + s * ((hx1 - hx0) / 2 + 0.03), (hy0 + hy1) / 2, 3.7595, 0.05, hy1 - hy0, 0.16, rafter, 0.004)
    # Fillets close the lath's cut ends off from the opening.
    for s in (-1, 1):
        box((hx0 + hx1) / 2, (hy0 + hy1) / 2 + s * ((hy1 - hy0) / 2 + 0.011), 3.671, hx1 - hx0 + 0.04, 0.02, 0.024, rafter, 0.001)
        box((hx0 + hx1) / 2 + s * ((hx1 - hx0) / 2 + 0.011), (hy0 + hy1) / 2, 3.671, 0.02, hy1 - hy0, 0.024, rafter, 0.001)
    # The walkway: planks laid across the joists down the middle,
    # and a landing round the hatch.
    k = 0
    y = -WALK
    while y < WALK - 0.01:
        w = min(0.18, WALK - y)
        # In lengths butted over a joist, no two joins in line, each end
        # held by two cut nails.
        left = 0.05 - HALF_X
        joists = [n * 0.4 - HALF_X + 0.2 for n in ((5, 11, 16), (3, 9, 14), (6, 13, 17), (2, 8, 15), (4, 10, 16))[k % 5]]
        for right in [*joists, HALF_X - 0.05]:
            box((left + right) / 2, y + w / 2, FLOOR - 0.01, right - left - 0.003, w - 0.006, 0.02, plank, 0.002)
            with up_close():
                for x in (left + 0.018, right - 0.018):
                    for e in (-0.055, 0.052) if w > 0.15 else (0.0,):
                        box(x, y + w / 2 + e, FLOOR + 0.0002, 0.0075, 0.0055, 0.0012, iron, 0.0004, (0, 0, e * 9))
            left = right
        y += w
        k += 1
    for a, b, c, d in ((hx0 - 0.35, hx0, hy0 - 0.3, -WALK), (hx1, hx1 + 0.3, hy0 - 0.3, -WALK), (hx0, hx1, hy0 - 0.3, hy0)):
        box((a + b) / 2, (c + d) / 2, FLOOR - 0.01, b - a - 0.006, d - c - 0.006, 0.02, plank, 0.002)
    # Two loose planks somebody laid towards the chimney.
    cx = (CHIMNEY[0] + CHIMNEY[1]) / 2
    for s, tw in ((-0.12, 0.02), (0.12, -0.015)):
        with group((cx + s, (WALK + CHIMNEY[2]) / 2, FLOOR - 0.005), rot=(0, 0, tw)):
            box(0, 0, 0, 0.2, CHIMNEY[2] - WALK - 0.02, 0.022, plank, 0.003)


def roof():
    run = (HALF_Y ** 2 + (RIDGE - EAVE) ** 2) ** 0.5
    for side in (-1, 1):
        # A slope is a rotation about x; side +1 falls to the north.
        rot = (-side * PITCH, 0, 0)
        nz, ny = cos(PITCH), side * sin(PITCH)
        mid_y = side * HALF_Y / 2
        mid_z = (RIDGE + EAVE) / 2
        # Roof boards over the rafters, butted on them, and dark over the
        # gaps between the boards.
        with group((0, mid_y + ny * (DEPTH * nz + 0.012), mid_z + nz * (DEPTH * nz + 0.012)), rot=rot):
            box(0, 0, 0.018, 2 * GABLE, run + 0.2, 0.01, dark, 0)
            rows = 21
            wide = (run + 0.2) / rows
            for i in range(rows):
                left, k = -GABLE, 0
                joins = [-HALF_X + 0.1 + 0.6 * n for n in ((4, 9), (2, 7, 11), (5, 10))[i % 3]] + [GABLE]
                for right in joins:
                    box((left + right) / 2, -(run + 0.2) / 2 + (i + 0.5) * wide, 0, right - left - 0.003, wide - 0.004, 0.024, boards, 0.0)
                    left = right
        # Rafters every 0.6 m.
        x = -HALF_X + 0.1
        while x < HALF_X:
            # A piece of their own: the ties' shadows run aslant across them
            # and need a finer light chart than the rest of the attic.
            with item("attic-rafters"):
                box(x, mid_y + ny * DEPTH * nz / 2, mid_z + nz * DEPTH * nz / 2, 0.05, run, DEPTH * nz, rafter, 0.004, rot)
            x += 0.6
        # Purlin halfway up each slope.
        py = side * HALF_Y * 0.55
        box(0, py, roof_z(py) - 0.06, 2 * HALF_X, 0.1, 0.12, rafter, 0.006, rot)
        # Wall plate and a low knee board at the eaves.
        box(0, side * (HALF_Y - 0.06), FLOOR + 0.06, 2 * HALF_X, 0.12, 0.12, rafter, 0.006)
        # The knee board runs down to the lath: blocking between the joists
        # so no daylight shows under the wall plate.
        box(0, side * (HALF_Y - 0.1), (3.66 + EAVE + 0.08) / 2, 2 * HALF_X, 0.02, EAVE + 0.08 - 3.66, boards, 0.002)
        # The fascia behind it, up to the roof boards.
        box(0, side * (HALF_Y - 0.03), EAVE + 0.12, 2 * GABLE, 0.02, 0.36, boards, 0)
    # Ridge board.
    box(0, 0, RIDGE + DEPTH / 2, 2 * HALF_X, 0.04, DEPTH + 0.04, rafter, 0.004)
    # Collar ties high enough to walk under.
    tz = 5.55
    # Spiked to the sides of the rafters, their ends sawn to the slope.
    end = lambda z: HALF_Y * (RIDGE + DEPTH - 0.012 - z) / (RIDGE - EAVE)
    x = -HALF_X + 0.1 + 1.2
    while x < HALF_X - 0.5:
        tie = box(x + 0.044, 0, tz, 0.04, 2 * end(tz), 0.12, rafter, 0.004)
        tie.data = tie.data.copy()
        for v in tie.data.vertices:
            v.co.y += (end(tz + v.co.z) - end(tz)) * (1 if v.co.y > 0 else -1)
        with up_close():
            for s in (-1, 1):
                for dy, dz in ((0.03, 0.028), (-0.035, -0.024)):
                    # Two spikes through each joint, driven a little askew.
                    y = s * (HALF_Y * (RIDGE + DEPTH / 2 - tz) / (RIDGE - EAVE) + dy)
                    cyl(x + 0.0645, y, tz + dz, 0.0065, 0.003, iron, (0, pi / 2, 0), n=12)
        x += 1.8


def gable(side):
    """End wall: vertical boards up to the roof line, a round louvred vent."""
    x = side * (HALF_X + 0.02)
    y = -HALF_Y
    while y < HALF_Y - 0.01:
        w = min(0.2, HALF_Y - y)
        top = roof_z(y + w / 2) + DEPTH
        box(x, y + w / 2, (3.66 + top) / 2, 0.025, w - 0.002, top - 3.66, boards, 0.002)
        y += w
    vx = x - side * 0.03
    with item(f"vent-{'east' if side > 0 else 'west'}"):
        ring(vx, 0, 4.95, 0.26, 0.03, wood, (0, pi / 2, 0), n=40)
        cyl(vx + side * 0.01, 0, 4.95, 0.25, 0.01, moon, (0, pi / 2, 0), n=40)
        for k in range(-3, 4):
            w = 2 * (0.24 ** 2 - (abs(k) * 0.065) ** 2) ** 0.5
            slat = box(vx - side * 0.01, 0, 4.95 + k * 0.065, 0.012, w, 0.03, wood, 0.002, (0, side * 0.5, 0))
            slat.data = slat.data.copy()
            for v in slat.data.vertices:
                # Housed into the ring: each end is cut to its curve.
                up = k * 0.065 + v.co.z * cos(0.5) - v.co.x * side * sin(0.5)
                v.co.y = ((0.243 ** 2 - up ** 2) ** 0.5 - (w / 2 - abs(v.co.y))) * (1 if v.co.y > 0 else -1)
    # Winter moonlight through the vent, falling down the walkway.
    light((x - side * 0.12, 0, 4.95), 170, "9fb6e8", 0.45, (x - side * 3.0, 0.2, FLOOR), 0.45)


def chimney():
    """The chimney rises through the corner. Three bricks of its south face
    come away; behind them is a cavity, and the capsule."""
    x0, x1, y0, y1 = CHIMNEY
    cx = (x0 + x1) / 2
    top = roof_z(y0) + DEPTH + 0.1
    # Cavity in the chimney's own frame: x -0.16..0.27, courses 1 to 3.
    ca, cb = cx - 0.16, cx + 0.27
    cz0, cz1 = FLOOR + 0.116, FLOOR + 4 * 0.116
    depth = 0.45
    with item("chimney-attic"):
        for a, b, c, d, lo, hi in (
            (x0, ca, y0, y1, FLOOR - 0.2, top),
            (cb, x1, y0, y1, FLOOR - 0.2, top),
            (ca, cb, y0, y1, FLOOR - 0.2, cz0),
            (ca, cb, y0, y1, cz1, top),
            (ca, cb, y0 + depth, y1, cz0, cz1),
        ):
            box((a + b) / 2, (c + d) / 2 + 0.01, (lo + hi) / 2, b - a, d - c, hi - lo, sooty_mortar)
        # Soot lining the cavity: back, floor, roof and sides.
        box(cx + 0.055, y0 + depth - 0.005, (cz0 + cz1) / 2, cb - ca, 0.01, cz1 - cz0, dark)
        box(cx + 0.055, y0 + depth / 2 + 0.02, cz0 + 0.003, cb - ca, depth, 0.006, dark)
        box(cx + 0.055, y0 + depth / 2 + 0.02, cz1 - 0.003, cb - ca, depth, 0.006, dark)
        for x in (ca + 0.003, cb - 0.003):
            box(x, y0 + depth / 2 + 0.02, (cz0 + cz1) / 2, 0.006, depth, cz1 - cz0, dark)

        def loose(j, a, b):
            if j in (1, 2, 3) and a < 0.12 and b > 0.0:
                return ("bricks-loose", "bricks-loose-2", "bricks-loose-3")[j - 1]

        # Two courses more, down between the joists to the lath.
        with group((cx, y0, 0)):
            brickwork(x1 - x0, FLOOR - 0.232, FLOOR, colour=6, right=CORNER, joint=sooty_mortar, headers=True)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, FLOOR - 0.232, FLOOR, colour=7, left=CORNER, joint=sooty_mortar, headers=True, flush=True)
        with group((cx, y0, 0)):
            brickwork(x1 - x0, FLOOR, top, loose, colour=5, right=CORNER, joint=sooty_mortar, headers=True)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, FLOOR, top, colour=0, left=CORNER, joint=sooty_mortar, headers=True, flush=True)
        # Flashing where the chimney meets the roof boards.
        box(cx, y0 - 0.01, top - 0.04, x1 - x0 + 0.06, 0.04, 0.03, aged, 0.004)


def hanger(x, line, wide=0.032, thick=0.005):
    """A flat iron strap bent along `line`, points (y, z), its width along x."""
    out = []
    for i, (y, z) in enumerate(line):
        # Square to the run at the ends, mitred at the bends.
        runs = [(line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1]) for k in (i - 1, i) if 0 <= k < len(line) - 1]
        runs = [(a / hypot(a, b), b / hypot(a, b)) for a, b in runs]
        ny, nz = sum(b for _, b in runs), -sum(a for a, _ in runs)
        size = hypot(ny, nz)
        ny, nz = ny / size, nz / size
        half = thick / 2 / (ny * runs[0][1] - nz * runs[0][0])
        out.append(((y - ny * half, z - nz * half), (y + ny * half, z + nz * half)))
    loft(
        [[(x - wide / 2, *a), (x + wide / 2, *a), (x + wide / 2, *b), (x - wide / 2, *b)] for a, b in out],
        iron, smooth=False, name=iron.name,
    )


def tackle():
    """Block and tackle hanging from the purlin over the hatch. The
    pulley puzzle rigs it; the hanging rope is drawn by the game."""
    hx0, hx1, hy0, hy1 = HATCH
    cx, cy = (hx0 + hx1) / 2, (hy0 + hy1) / 2
    z = roof_z(cy) - 0.08
    # The classroom's pendants are lit below: their glow comes up through
    # the open hatch and lights the underside of the roof.
    light((cx, cy, FLOOR - 0.25), 62, "ffd3a0", 0.8, (cx, cy, RIDGE), 0.6)
    with item("tackle"):
        # A beam across two rafters with an iron eye.
        box(cx, cy, z, 1.25, 0.08, 0.1, rafter, 0.006)
        # Hung from each rafter in a flat iron strap: under the beam, up both
        # sides, and its ears bent out along the slope and screwed up into the
        # wood. A tapered block packs the gap between.
        fall = (RIDGE - EAVE) / HALF_Y
        for x in (2.7, 3.3):
            low, high, top = cy - 0.04, cy + 0.04, z + 0.05
            under = [roof_z(low) - 0.001, roof_z(high) - 0.001]
            block = [(x + a, b, c) for a in (-0.024, 0.024) for b, c in ((low, top), (high, top), (high, under[1]), (low, under[0]))]
            grained(mesh(rafter.name, block, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], rafter))
            with up_close():
                path = [(low - 0.075, -0.001), (low - 0.0025, -0.001), (low - 0.0025, None), (high + 0.0025, None), (high + 0.0025, -0.001), (high + 0.075, -0.001)]
                line = [(b, z - 0.0525 if c is None else roof_z(b) - 0.003) for b, c in path]
                hanger(x, line)
                for b in (low - 0.032, low - 0.06, high + 0.032, high + 0.06):
                    cyl(x, b, roof_z(b) - 0.0075, 0.0085, 0.006, iron, (atan2(fall, 1), 0, 0), n=6)
                for b, s in ((low, -1), (high, 1)):
                    cyl(x, b + s * 0.007, z, 0.0085, 0.006, iron, (pi / 2, 0.3 * s, 0), n=6)
        # An eye bolt right through the beam, with a washer and nut on top.
        ring(cx, cy, z - 0.09, 0.03, 0.0075, iron, (0, pi / 2, 0), n=36)
        with up_close():
            cyl(cx, cy, z - 0.053, 0.0085, 0.02, iron, n=20)
            cyl(cx, cy, z - 0.0515, 0.021, 0.004, iron, n=28)
            cyl(cx, cy, z + 0.052, 0.023, 0.004, iron, n=28)
            cyl(cx, cy, z + 0.059, 0.0145, 0.012, iron, n=6)
            cyl(cx, cy, z + 0.068, 0.0085, 0.012, iron, n=20)
        with up_close():
            with group((cx, cy, z - 0.24)):
                box(0, 0, 0, 0.06, 0.1, 0.2, wood, 0.01)
                for k in (-1, 1):
                    cyl(0, k * 0.0, 0.03 * k, 0.07, 0.02, iron, (0, pi / 2, 0), n=24)
                ring(0, 0, 0.13, 0.025, 0.006, iron, (0, pi / 2, 0), n=12)
                ring(0, 0, -0.13, 0.025, 0.006, iron, (0, pi / 2, 0), n=12)
        # The fall of the rope, coiled down flat on the landing in two layers,
        # and the lowering hook made fast to its end.
        ox, oy = hx1 + 0.16, hy0 - 0.13
        turns, r = [], 0.0105
        for i in range(24 * 7):
            t = i / 24
            q = 0.062 + 0.0205 * t if t < 3.5 else 0.062 + 0.0205 * (6.8 - t)
            up = r if t < 3.4 else r + 2 * r * 0.94 * min(1, (t - 3.4) * 2)
            a = 2 * pi * t + 0.4
            turns.append((ox + q * cos(a), oy + q * sin(a) * 1.04, FLOOR + up + 0.0012 * sin(5 * a)))
        x, y, z = turns[-1]
        end = [(x + 0.03, y + 0.05, z), (ox + 0.1, oy + 0.1, FLOOR + 0.022), (ox + 0.075, oy + 0.18, FLOOR + r), (ox + 0.03, oy + 0.225, FLOOR + r), (ox - 0.01, oy + 0.245, FLOOR + r)]
        with up_close():
            swept(turns + spline([turns[-1], *end], 6, False)[1:], r, rope, 12)
            # Seized round the eye of the hook, which lies on its side.
            ring(ox - 0.022, oy + 0.25, FLOOR + 0.0075, 0.014, 0.005, iron, n=28)
            hook = [(-0.036, 0.252), (-0.06, 0.262), (-0.094, 0.262), (-0.112, 0.24), (-0.104, 0.214), (-0.08, 0.206), (-0.062, 0.22), (-0.058, 0.232)]
            path = spline([(ox + a, oy + b, FLOOR + 0.0075) for a, b in hook], 6, False)
            swept(path, [0.0072 * min(1, 1.25 - i / len(path)) for i in range(len(path))], iron, 14)
            for k in range(4):
                ring(ox - 0.002 + 0.0055 * k, oy + 0.243 - 0.001 * k, FLOOR + r, r + 0.001, 0.002, linen, (0, pi / 2, -0.2), n=20)


# Knife letters: straight cuts from corner to corner on a grid 0..1, as a
# pupil makes them with a penknife. Each glyph is (width, cuts).
CUTS = {
    "R": (0.62, [((0, 0), (0, 1)), ((0, 1), (0.46, 0.93)), ((0.46, 0.93), (0.52, 0.62)), ((0.52, 0.62), (0, 0.48)), ((0.16, 0.5), (0.6, 0))]),
    "L": (0.5, [((0, 1), (0.02, 0)), ((0, 0), (0.5, 0.03))]),
    "W": (0.86, [((0, 1), (0.2, 0)), ((0.2, 0), (0.42, 0.7)), ((0.42, 0.7), (0.63, 0)), ((0.63, 0), (0.86, 1))]),
    "P": (0.55, [((0, 0), (0.02, 1)), ((0.02, 1), (0.48, 0.92)), ((0.48, 0.92), (0.52, 0.6)), ((0.52, 0.6), (0.02, 0.46))]),
    "+": (0.5, [((0, 0.46), (0.5, 0.5)), ((0.26, 0.74), (0.24, 0.22))]),
    ".": (0.08, [((0.0, 0.05), (0.09, 0.0))]),
    "1": (0.2, [((0.12, 0), (0.14, 1)), ((0.14, 1), (0, 0.8))]),
    "9": (0.5, [((0.48, 0.98), (0.44, 0)), ((0.48, 0.98), (0.04, 0.9)), ((0.04, 0.9), (0.02, 0.56)), ((0.02, 0.56), (0.46, 0.5))]),
    "4": (0.56, [((0.38, 1), (0, 0.34)), ((0, 0.34), (0.56, 0.36)), ((0.42, 0.72), (0.4, 0))]),
    "7": (0.5, [((0, 0.96), (0.5, 1)), ((0.5, 1), (0.16, 0))]),
}


def carve(word, size):
    """Letters cut with a knife into a face at z = 0, looking +Z: every cut a
    V, one flank bare and pale, the other in shade, a chip where they cross."""
    rng = Random(47)
    gap = 0.24
    wide = sum(CUTS[c][0] + gap for c in word) - gap
    x = -wide / 2
    for c in word:
        w, cuts = CUTS[c]
        for a, b in cuts:
            (x0, y0), (x1, y1) = [((x + px + rng.uniform(-0.025, 0.025)) * size, (py + rng.uniform(-0.025, 0.025)) * size) for px, py in (a, b)]
            # The knife runs a little past its corner.
            dx, dy = x1 - x0, y1 - y0
            long = (dx * dx + dy * dy) ** 0.5
            ux, uy = dx / long, dy / long
            x0, y0, x1, y1 = x0 - ux * 0.0015, y0 - uy * 0.0015, x1 + ux * 0.003, y1 + uy * 0.003
            half = size * rng.uniform(0.062, 0.08)
            spine = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, half * (min(1, t * 9, (1 - t) * 5) ** 0.7) * (0.9 + 0.2 * rng.random())) for t in (0, 0.05, 0.14, 0.35, 0.6, 0.82, 0.94, 1)]
            z = 0.0004 + rng.uniform(0, 0.0001)
            for side, m in ((1, bare), (-1, cut_shade)):
                # The flank facing the light from the hatch is the pale one.
                s = side if uy * 0.4 - ux * 0.9 < 0 else -side
                # Its far wall is steep and nearly hidden: a dark groove with
                # one narrow lit edge.
                h1 = 1.25 if m is cut_shade else 0.42
                verts = [(px, py, z) for px, py, _ in spine] + [(px - uy * h * h1 * s, py + ux * h * h1 * s, z) for px, py, h in spine]
                n = len(spine)
                faces = [(i, i + 1, n + i + 1, n + i) if s > 0 else (i, n + i, n + i + 1, i + 1) for i in range(n - 1)]
                mesh(m.name, verts, faces, m)
        x += w + gap


def old_desk(x, y, angle, z=0.0, upside_down=False):
    """A retired pupil's desk, the same casting as the classroom's.
    Upside down it rests on its lid."""
    lift = 0.742 if upside_down else 0.0
    rot = (pi if upside_down else 0, 0, angle)
    with group((x, y, FLOOR + z + lift), rot=rot):
        desk_frame(seat=False)
        desk_lid()


def clutter():
    # Odd boards laid across the joists to carry what is stored up here.
    with item("attic"):
        rng = Random(12)
        for x0, x1, y0, n in ((-2.32, -0.68, -1.4, 4), (0.12, 2.12, -1.33, 3), (-3.12, -2.18, 0.49, 3),
                              (-1.42, -0.38, 0.99, 3), (0.12, 2.32, 0.6, 3), (1.08, 1.92, 1.22, 2)):
            for k in range(n):
                a, b = x0 + rng.uniform(-0.12, 0.04), x1 + rng.uniform(-0.04, 0.14)
                box((a + b) / 2, y0 + 0.1 + k * 0.196, FLOOR - 0.01, b - a, 0.188, 0.02, plank, 0.002, (0, 0, rng.uniform(-0.006, 0.006)))
    # Retired desks stacked under the south slope.
    with item("attic-desks"):
        # Two standing, one upside down on top, the stack kept under the
        # high middle of the roof.
        old_desk(-1.8, -0.95, 0.1)
        old_desk(-1.18, -1.0, -0.2)
        old_desk(-1.5, -0.98, pi + 0.15, z=0.742, upside_down=True)
        old_desk(1.5, 1.4, 0.3)
    # The cardboard Christmas star from every December play, laid across
    # the joists with its broom handle toward the hatch.
    with item("star"), up_close(), group((0.75, -1.0, FLOOR), rot=(0, 0, pi / 2 + 0.12)):
        theatre.play_star()
    # A dress form from the same play's costumes, on the joists by the walk.
    with item("dress-form"), up_close(), group((-2.6, 0.75, FLOOR), rot=(0, 0, 0.5)):
        theatre.dress_form(seams=False)
    with item("dress-seams"), up_close(), group((-2.6, 0.75, FLOOR), rot=(0, 0, 0.5)):
        theatre.dress_seams()
    # Slates tied with string, a stack of readers, a broken globe stand.
    with item("slates"):
        with up_close():
            for k in range(6):
                turn = (0.0, 0.05, 0.1, 0.02, 0.07, -0.04)[k]
                with group((0.4 + 0.004 * k, 0.75, FLOOR + 0.0012 + k * 0.0118), rot=(0, 0, turn)):
                    schoolroom.school_slate(sums=[(-0.045, 0.045, "7 \u00d7 8 = 56", 0.03), (-0.04, 0.0, "9 \u00d7 6 = 54", 0.03), (-0.035, -0.046, "8 \u00d7 12 =", 0.03)] if k == 5 else ())
        # The readers nobody packed, in two leaning piles.
        with up_close():
            for x, y, turn, count, seed in ((2.03, 0.93, 0.16, 7, 21), (1.7, 1.0, -0.22, 4, 6)):
                with group((x, y, FLOOR), rot=(0, 0, turn)):
                    books.flat(0, count, 0.2, Random(seed), [f"{n} READER" for n in ("FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH")])
    with item("attic-trunk"), group((-0.9, 1.25, FLOOR)):
        with up_close():
            theatre.steamer_trunk()
    # Initials cut into the collar tie nearest the chimney end.
    with item("initials"), up_close():
        # The tie's face runs from 5.49 to 5.61: both lines sit well inside it.
        x = -HALF_X + 0.1 + 1.2 + 0.064
        with group((x, 0.05, 5.5535), rot=(pi / 2, 0, pi / 2)):
            carve("R.L.+W.P.", 0.04)
        with group((x, 0.05, 5.507), rot=(pi / 2, 0, pi / 2)):
            carve("1947", 0.031)


def build():
    with item("attic"):
        floor()
        roof()
        gable(-1)
        gable(1)
    chimney()
    tackle()
    clutter()
