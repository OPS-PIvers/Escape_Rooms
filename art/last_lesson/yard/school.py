"""The outside of the Pine Hollow school, board by board.

The gable holds Room 4 and the front hall, with a porch across it and the
belfry on its ridge; a lower wing runs out on either side. Built from photos
of wooden district schools of the 1880s and 90s: narrow clapboards butted on
the studs, flat casings, a boxed cornice with returns, shingles in the gable.

Every wall is built facing the viewer: x to the right, y up, z out of the
wall. `shop.at(pos, yaw)` then sets it in place.
"""

import numpy as np

import sleigh
from sleigh import through
from joinery import TURN, plank, rod, section, timber, unit

PI = np.pi

# The game walks and clicks against these: see yard.js.
WALL, WING = 6.0, 7.2  # faces of the front walls
FLOOR = 0.44  # the porch deck
HALF = 5.13  # half the gable's width
FAR = 13.7  # the wings' outer ends
SILL, HEAD, LIGHT = 1.01, 3.11, 0.62  # every window opening
WINDOWS = [(-3.93, WALL), (-2.03, WALL), (2.03, WALL), (3.93, WALL)]
WING_WINDOWS = [6.75, 9.05, 11.35]
POSTS = (1.31, 2.98)
PORCH_FRONT = 2.67  # out from the wall to the middle of the posts

LAP = 0.108
SLOPE = 0.75  # nine inches in twelve
RIDGE = 7.72
EAVE = 3.34
COS, SIN = 0.8, 0.6


def roof(x):
    return RIDGE - SLOPE * np.abs(x)


# ---- walls ----


def clapboards(shop, x0, x1, y0, top, holes=(), limit=None):
    """Lapped boards from y0 up to `top`, butted on the studs, let in round
    the openings (left, right, bottom, top). `limit(y)` narrows a gable. They
    are a finish of their own because they cast no live shadow: what each
    throws on the next is finer than the shadow map, and from the yard finer
    than a pixel, so LAPPED in schoolhouse.js works it out."""
    rows = int(np.ceil((top - y0) / LAP))
    studs = np.arange(-40, 41) * 0.406 + 0.11
    lately = [set(), set(), set()]
    laid = []
    for i in range(rows):
        y = y0 + i * LAP + shop.r(0.0012)
        if y > top - 0.02:
            break
        high = min(LAP, top - y)
        a, b = x0, x1
        if limit:
            reach = limit(y + 0.03)
            a, b = max(a, -reach), min(b, reach)
        runs = [(a, b)]
        for l, r, lo, hi in holes:
            if y + LAP * 0.8 < lo or y > hi - LAP:
                continue
            runs = [s for p, q in runs for s in ((p, min(q, l)), (max(p, r), q)) if s[1] - s[0] > 0.03]
        # A carpenter never breaks two joints near each other on one stud.
        taken, butted = set.union(*lately), set()
        laid.append([])
        for p, q in runs:
            at = p
            while at < q - 1e-6:
                near = [x for x in studs if at + 1.1 < x < min(at + 4.2, q - 0.35) and x not in taken]
                end = q if q - at < 2.2 or not near else near[shop.rng.integers(len(near))]
                laid[-1].append(clapboard(shop, at, end, y, high, joint=(at > p, end < q)))
                butted.add(end)
                at = end
        lately = lately[1:] + [butted]
    for row, over in zip(laid, laid[1:] + [[]]):
        for part, x, foot, rise in row:
            lap = foot + LAP
            for _, at, edge, _ in over:
                lap = np.where((x >= at[0] - 1e-6) & (x <= at[-1] + 1e-6), np.interp(x, at, edge), lap)
            mark(part, foot, lap, rise)


def mark(part, foot, lap, rise):
    """For the shader: how far up the board, 1 being the edge of the one
    above, whether this is the underside, and how far out along it. The
    underside is lit like the face, and darkened there by as much of it as
    shows."""
    up = np.clip(rise / (lap - foot)[:, None], 0, 1.1)
    under, out = np.array([[1, 1, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 1, 1]])
    part["mark"] = np.rint(np.stack([up * 230, *(np.broadcast_to(a * 255, up.shape) for a in (under, out))], -1)).astype(np.uint8)
    part["n"][:, :2] = part["n"][:, 2:3]


def sheathing(shop, x0, x1, y0, y1, holes=(), finish="dark", tint=None):
    """Tarred paper behind the boards: what shows between them is dark."""
    cuts = sorted({x0, x1, *(min(max(x, x0), x1) for h in holes for x in h[:2])})
    for a, b in zip(cuts[:-1], cuts[1:]):
        at = y0
        for l, r, lo, hi in sorted((h for h in holes if h[0] < (a + b) / 2 < h[1]), key=lambda h: h[2]) + [(0, 0, y1, y1)]:
            if lo > at:
                p = [[(a, at, 0.001), (a, lo, 0.001)], [(b, at, 0.001), (b, lo, 0.001)]]
                shop.lattice(finish, p, np.broadcast_to((0, 0, 1), (2, 2, 3)), np.array([[(0, 0.2), (0.1, 0.2)], [(0, 0.3), (0.1, 0.3)]]), tint, chart=False)
            at = max(at, hi)


def clapboard(shop, a, b, y, high, joint):
    if joint[1]:
        b -= shop.r(0.0006, 0.0022)
    k = max(2, int(np.ceil((b - a) / 0.45)) + 1)
    x = np.linspace(a, b, k)
    # Damp gets into a butt joint, and the paint darkens either side of it.
    stain = np.ones(k)
    for at_, grow in ((a, 1), (b, -1)):
        if joint[grow < 0]:
            x = np.concatenate([x, at_ + grow * np.array([0.002, 0.006, 0.03])])
            stain = np.concatenate([np.where(np.isclose(x[:-3], at_), 0.5, stain), [0.7, 0.9, 1.0]])
    order = np.argsort(x)
    x, stain = x[order], stain[order]
    # No two boards lie quite alike: a hair high or low, sprung at an end.
    lift = 0.0011 * shop.wander(x, 0.9) + shop.r(0.0009)
    sprung = 0.0016 * np.abs(shop.wander(x, 0.6)) + (0.004 * np.exp(-(b - x) / 0.12) if shop.r(0, 1) < 0.12 else 0)
    butt, top = 0.0185, 0.0045
    lean = (butt - top) / LAP
    # Underside, the eased arris, then the face leaning back to the next lap.
    # Sixty winters of grime sit in the corner under it. The top runs well up
    # behind the next board, which may hang high and show the black paper.
    rise = np.array([0.0016, 0.05, high - 0.014, high - 0.004, high + 0.009])
    at = np.concatenate([[(0, 0.003), (0, butt - 0.0016)], np.stack([rise, butt - rise * lean], 1)])
    face = unit(np.array([(-1, 0.0), (-1, 0.05)] + [(lean, 1.0)] * 5))
    corner = np.array([1, 1, 1, 1, 0.97, 0.86, 0.8])[None, :, None]
    path = np.stack([x, y + lift, sprung], 1)
    tone = shop.tone(0.09)
    shop.loft("lap", path, (0, 0, 1), (at, face), ends=(False, False), side=(0, 1, 0), tint=tone * corner * stain[:, None, None])
    return shop.parts["lap"][-1], x, y + lift, np.maximum(at[:, 0], 0)


def corner_board(shop, x, y0, y1, turn):
    """Two boards lapped at an outside corner; `turn` is the way round it."""
    w, t = 0.115, 0.027
    shop.board("paint", (x - turn * w / 2, y0, 0), (x - turn * w / 2, y1, 0), w, t)


def fishscales(shop, y0, x_limit, top, hole, z=0.004):
    """Round-butt shingles, each split from its own piece of cedar."""
    w, show, long = 0.127, 0.118, 0.195
    a = np.linspace(PI, 0, 9)
    row = 0
    y = y0
    while y < top:
        reach = x_limit(y - 0.02)
        shift = (row % 2) * w / 2
        n = int(reach / w) + 2
        for i in range(-n, n + 1):
            x = i * w + shift + shop.r(0.002)
            if abs(x) > reach + 0.02:
                continue
            l, r_, lo, hi_ = hole
            if l < x < r_ and lo < y + show / 2 < hi_:
                continue
            half = w / 2 - shop.r(0.0003, 0.0013)
            drop = y + shop.r(0.003)
            # Down one side, round the butt and up the other.
            left, butt = half * np.cos(a), half * (1 - np.sin(a))
            t = 0.0125 + shop.r(0.002)
            lean = (t - 0.002) / long
            tint = shop.tone(0.2)
            # Up to where the next course laps it, and the dark under that.
            lap = show + half * (1 - np.sqrt(1 - (1 - np.abs(np.cos(a))) ** 2))
            rows = [butt, lap - 0.022, lap + 0.007]
            front = np.stack([np.stack([left + x, drop + up, z + t - up * lean], 1) for up in rows])
            if y < EAVE + 0.36:
                # Butted against the ends of the returns.
                front[..., 0] = np.clip(front[..., 0], 0.621 - HALF, HALF - 0.621)
                if np.ptp(front[..., 0]) < 0.02:
                    continue
            uv = np.stack(np.broadcast_arrays(front[..., 1] + shop.r(0, 7), left[None] + shop.cut("paint", w)[0] + half), -1)
            shade = np.array([1, 1, 0.42])[:, None, None]
            shop.lattice("paint", front, np.broadcast_to(unit([0, lean, 1]), front.shape), uv, tint * shade, 0.0, False)
            # The sawn edge under the curve.
            edge = np.stack([front[0], front[0] - (0, 0, t)])
            out = np.stack([np.cos(a), -np.sin(a), 0 * a], 1)
            shop.lattice("paint", edge, np.broadcast_to(out, edge.shape), uv[:2], tint * 0.9, 0.5, False)
        y += show
        row += 1


# ---- windows and the door ----


def putty(shop, finish, a, b, out, inward, d=0.011):
    """The bevel of old putty that holds a pane, along one edge of it."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if np.cross(b - a, inward) @ np.asarray(out, float) < 0:
        a, b = b, a
    shape = np.array([(0, d), (d, 0)]), unit(np.array([(1, 1), (1, 1)]))
    shop.loft(finish, [a, b], out, shape, ends=(False, False), side=inward, chart=False, wear=0.35, tint=shop.tone(0.1))


def sash(shop, y0, y1, z, rows, bottom, top, finish="green"):
    """One sash of three lights across, its face at z."""
    w, st, t = LIGHT - 0.004, 0.052, 0.036
    pin = dict(bevel=0.003)
    for s in (-1, 1):
        shop.board(finish, (s * (w - st / 2), y0, z - t), (s * (w - st / 2), y1, z - t), st, t, **pin)
    for y, h in ((y0 + bottom / 2, bottom), (y1 - top / 2, top)):
        shop.board(finish, (-w + st, y, z - t), (w - st, y, z - t), h, t, ends=(False, False), **pin)
    x0, x1, lo, hi = -w + st, w - st, y0 + bottom, y1 - top
    bar = 0.019
    glass = z - 0.017
    xs = [x0 + (x1 - x0) * i / 3 for i in range(4)]
    ys = [lo + (hi - lo) * i / rows for i in range(rows + 1)]
    muntin = np.array([(bar / 2, -0.016), (0.0042, 0), (-0.0042, 0), (-bar / 2, -0.016)]), unit(np.array([(1, 0.35), (0.3, 1), (-0.3, 1), (-1, 0.35)]))
    for x in xs[1:-1]:
        shop.loft(finish, [(x, lo, z - 0.001), (x, (lo + hi) / 2, z - 0.001), (x, hi, z - 0.001)], (0, 0, 1), muntin, ends=(False, False), wear=0.3, tint=shop.tone(0.1))
    for y in ys[1:-1]:
        shop.loft(finish, [(x0, y, z - 0.0016), (0, y, z - 0.0016), (x1, y, z - 0.0016)], (0, 0, 1), muntin, ends=(False, False), wear=0.3, tint=shop.tone(0.1))
    for a, b, inward in [((x0, lo), (x1, lo), (0, 1, 0)), ((x0, hi), (x1, hi), (0, -1, 0)), ((x0, lo), (x0, hi), (1, 0, 0)), ((x1, lo), (x1, hi), (-1, 0, 0))]:
        putty(shop, finish, (*a, glass), (*b, glass), (0, 0, 1), inward)
    return glass, xs, ys


def lights(shop, glass, xs, ys, lit, shade):
    """Hand-blown panes: no two sit at quite the same angle."""
    for x0, x1 in zip(xs[:-1], xs[1:]):
        for y0, y1 in zip(ys[:-1], ys[1:]):
            tilt = np.array([shop.r(0.007), shop.r(0.007), 1.0])
            p = np.array([[(x0, y0, glass), (x0, y1, glass)], [(x1, y0, glass), (x1, y1, glass)]])
            uv = np.array([[(0, 0), (0, y1 - y0)], [(x1 - x0, 0), (x1 - x0, y1 - y0)]])
            shop.lattice("glass", p, np.broadcast_to(tilt, p.shape), uv, (lit, shade, shop.r(0, 1)), shop.r(0, 1), False)


def casing(shop, w, y0, y1, head=0.125, side=0.112):
    """Flat casings, a drip cap over the head and a sill with horns."""
    t = 0.03
    for s in (-1, 1):
        shop.board("paint", (s * (w + side / 2), y0, 0), (s * (w + side / 2), y1, 0), side, t)
    shop.board("paint", (-w - side - 0.012, y1 + head / 2, 0), (w + side + 0.012, y1 + head / 2, 0), head, t + 0.004)
    cap = section([(0, 0.0), (0, 0.062), (0.012, 0.064), (0.017, 0.058), (0.032, 0.0)], crease=30)
    over = y1 + head - 0.004
    shop.loft("paint", [(-w - side - 0.034, over, 0), (0, over, 0), (w + side + 0.034, over, 0)], (0, 0, 1), cap, side=(0, 1, 0), tint=shop.tone(), wear=0.4)


def window(shop, x, lit=1.0, shade=1.0, snow=1.0, open_sky=True):
    with shop.at((x, 0, 0)), shop.fine(95):
        w = LIGHT
        casing(shop, w, SILL - 0.02, HEAD)
        # Jambs and head run back from the casings; a stop holds the sashes.
        for s in (-1, 1):
            shop.lattice("paint", [[(s * w, SILL - 0.05, 0), (s * w, SILL - 0.05, -0.14)], [(s * w, HEAD, 0), (s * w, HEAD, -0.14)]],
                         np.broadcast_to((-s, 0, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.36)], [(2.1, 0.2), (2.1, 0.36)]], shop.tone())
            shop.board("paint", (s * (w - 0.007), SILL, -0.012), (s * (w - 0.007), HEAD, -0.012), 0.014, 0.014, chart=False)
        shop.lattice("paint", [[(-w, HEAD, 0), (-w, HEAD, -0.14)], [(w, HEAD, 0), (w, HEAD, -0.14)]],
                     np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.36)], [(1.2, 0.2), (1.2, 0.36)]], shop.tone())
        # The sill slopes to shed water, and its nose stands past the casing.
        nose = section([(-0.052, 0.0), (-0.052, 0.066), (-0.046, 0.072), (-0.012, 0.074), (-0.006, 0.07), (0.014, -0.14)], crease=30)
        shop.loft("paint", [(-w - 0.15, SILL, 0), (0, SILL, 0), (w + 0.15, SILL, 0)], (0, 0, 1), nose, side=(0, 1, 0), tint=shop.tone(), wear=0.6)
        meet = (SILL + HEAD) / 2
        g, xs, ys = sash(shop, meet - 0.018, HEAD - 0.002, -0.014, 2, 0.036, 0.055)
        lights(shop, g, xs, ys, lit, shade)
        g, xs, ys = sash(shop, SILL + 0.012, meet + 0.018, -0.052, 2, 0.082, 0.036)
        lights(shop, g, xs, ys, lit, shade)
        if snow:
            shop.loaf((-w - 0.14, SILL - 0.003, 0.021), (w + 0.14, SILL - 0.003, 0.021), 0.098, 0.052 * snow, ragged=0.4, lean=-0.06)
        if snow and open_sky:
            shop.loaf((-w - 0.12, HEAD + 0.136, 0.03), (w + 0.12, HEAD + 0.136, 0.03), 0.052, 0.03 * snow, ragged=0.6, taper=0.07)


def panel(shop, x0, x1, y0, y1, z, finish="green"):
    """A raised panel in its frame: an ovolo stuck on the rails round it."""
    stick = section([(0, 0), (0.004, -0.0015), (0.009, -0.006), (0.012, -0.013), (0.0145, -0.019)], crease=50)
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(4):
        a, b = np.array([*corners[i], z]), np.array([*corners[(i + 1) % 4], z])
        inward = np.array([[0, 1, 0], [-1, 0, 0], [0, -1, 0], [1, 0, 0]][i], float)
        shop.loft(finish, [a, b], (0, 0, 1), stick, ends=(False, False), side=inward, miter=((1, 0), (-1, 0)), chart=False, wear=0.2)
    m, r = 0.0135, 0.052
    ring = [(x0 + m, y0 + m), (x1 - m, y0 + m), (x1 - m, y1 - m), (x0 + m, y1 - m)]
    core = [(x0 + r, y0 + r), (x1 - r, y0 + r), (x1 - r, y1 - r), (x0 + r, y1 - r)]
    v0 = shop.cut(finish, x1 - x0)[0]
    lay = lambda q: (q[1] + 3.3, v0 + q[0] - x0)
    for i in range(4):
        j = (i + 1) % 4
        p = np.array([[(*ring[i], z - 0.0165), (*core[i], z - 0.006)], [(*ring[j], z - 0.0165), (*core[j], z - 0.006)]])
        n = unit(np.array([[0, -0.27, 1], [0.27, 0, 1], [0, 0.27, 1], [-0.27, 0, 1]][i]))
        uv = np.array([[lay(ring[i]), lay(core[i])], [lay(ring[j]), lay(core[j])]])
        shop.lattice(finish, p, np.broadcast_to(n, p.shape), uv, shop.tone(0.03), 0.1)
    p = np.array([[(*core[0], z - 0.006), (*core[3], z - 0.006)], [(*core[1], z - 0.006), (*core[2], z - 0.006)]])
    uv = np.array([[lay(core[0]), lay(core[3])], [lay(core[1]), lay(core[2])]])
    shop.lattice(finish, p, np.broadcast_to((0, 0, 1), p.shape), uv, shop.tone(0.03), 0.0)


def door(shop):
    """Two narrow leaves under a transom, as the interior's front hall has."""
    w, foot, top = 0.67, FLOOR + 0.03, 2.73
    head = 3.12
    with shop.fine(110):
        casing(shop, w, FLOOR, head, head=0.13, side=0.125)
        for s in (-1, 1):
            shop.lattice("paint", [[(s * w, FLOOR, 0), (s * w, FLOOR, -0.14)], [(s * w, head, 0), (s * w, head, -0.14)]],
                         np.broadcast_to((-s, 0, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.36)], [(2.1, 0.2), (2.1, 0.36)]], shop.tone())
            shop.board("paint", (s * (w - 0.009), foot, -0.028), (s * (w - 0.009), top, -0.028), 0.018, 0.016, chart=False)
        shop.lattice("paint", [[(-w, head, 0), (-w, head, -0.14)], [(w, head, 0), (w, head, -0.14)]],
                     np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.36)], [(1.2, 0.2), (1.2, 0.36)]], shop.tone())
        # The threshold, hollowed by sixty-three years of boots.
        tread = section([(-0.032, 0.0), (-0.032, 0.072), (-0.024, 0.082), (0.0, 0.05), (0.004, -0.1)], crease=60)
        shop.loft("deck", [(-w - 0.06, foot, 0), (0, foot, 0), (w + 0.06, foot, 0)], (0, 0, 1), tread, side=(0, 1, 0), tint=(1.0, 0.94, 0.86))
        # Transom bar and its three lights.
        shop.board("paint", (-w, top + 0.036, -0.075), (w, top + 0.036, -0.075), 0.072, 0.095)
        z, y0, y1 = -0.026, top + 0.072, head
        for y, h in ((y0 + 0.02, 0.04), (y1 - 0.02, 0.04)):
            shop.board("green", (-w, y, z - 0.034), (w, y, z - 0.034), h, 0.034)
        xs = [-w, -w / 3, w / 3, w]
        for i, x in enumerate(xs):
            x = x + (0.02 if i == 0 else -0.02 if i == 3 else 0)
            shop.board("green", (x, y0 + 0.04, z - 0.034), (x, y1 - 0.04, z - 0.034), 0.04 if i in (0, 3) else 0.026, 0.034, chart=False)
        lights(shop, z - 0.018, [-w + 0.04, -w / 3, w / 3, w - 0.04], [y0 + 0.04, y1 - 0.04], 1.0, 1.0)
        # The leaves, with the dark of the hall behind them.
        shop.lattice("dark", [[(-w, FLOOR, -0.1), (-w, top, -0.1)], [(w, FLOOR, -0.1), (w, top, -0.1)]], np.broadcast_to((0, 0, 1), (2, 2, 3)), np.zeros((2, 2, 2)), chart=False)
        face, t = -0.044, 0.042
        for s in (-1, 1):
            a, b = sorted((s * 0.0025, s * (w - 0.003)))
            st, rails = 0.108, [(foot + 0.008, 0.23), (1.27, 0.19), (top - 0.112, 0.108)]
            for x in (a + st / 2, b - st / 2):
                shop.board("green", (x, foot + 0.008, face - t), (x, top - 0.004, face - t), st, t, bevel=0.0025, wear=0.05)
            for y, h in rails:
                shop.board("green", (a + st, y + h / 2, face - t), (b - st, y + h / 2, face - t), h, t - 0.0004, bevel=0.0006, ends=(False, False), wear=0.05)
            for (y, h), (y2, _) in zip(rails[:-1], rails[1:]):
                panel(shop, a + st, b - st, y + h, y2, face - 0.0004)
        # An astragal covers the joint; the active leaf has the knob and lock.
        bead = section([(-0.021, 0.0), (-0.021, 0.006), (-0.012, 0.012), (0, 0.0145), (0.012, 0.012), (0.021, 0.006), (0.021, 0)][::-1], crease=70)
        shop.loft("green", [(0.004, foot + 0.02, face), (0.004, 1.5, face), (0.004, top - 0.01, face)], (0, 0, 1), bead, wear=0.1)
        for x in (-0.075,):
            shop.board("iron", (x, 1.27, face), (x, 1.47, face), 0.05, 0.004, bevel=0.0015, chart=False)
            with shop.at((x, 1.41, face + 0.004), turn=[[1, 0, 0], [0, 0, -1], [0, 1, 0]]):
                shop.lathe("knob", [(0.0, 0.062), (0.012, 0.0615), (0.022, 0.057), (0.0275, 0.048), (0.026, 0.037), (0.018, 0.029), (0.0105, 0.026)][::-1], sides=28)
                shop.lathe("iron", [(0.021, 0.0), (0.02, 0.004), (0.012, 0.008), (0.0095, 0.012), (0.0095, 0.03)], sides=24)
            shop.board("dark", (x, 1.305, face + 0.0035), (x, 1.33, face + 0.0035), 0.007, 0.0012, bevel=0.0004, chart=False)
        # Iron pulls would freeze a hand: a worn kick plate and butt hinges.
        for s in (-1, 1):
            for y in (0.72, 1.62, 2.5):
                shop.loft("iron", [(s * (w - 0.002), y, face + 0.006), (s * (w - 0.002), y + 0.095, face + 0.006)], (0, 0, 1), rod(0.0075, 8), chart=False)
            shop.board("iron", (s * 0.13, foot + 0.11, face), (s * (w - 0.1), foot + 0.11, face), 0.15, 0.0022, bevel=0.001, tint=(0.8, 0.78, 0.74))


# ---- the gable ----


CROWN = [(0.0, 0.0), (0.004, 0.006), (0.012, 0.012), (0.026, 0.02), (0.04, 0.036), (0.052, 0.056), (0.058, 0.062), (0.074, 0.062), (0.078, 0.058), (0.078, 0.0)]
BED = [(0.0, 0.0), (0.0, 0.009), (0.008, 0.009), (0.0105, 0.015), (0.018, 0.0185), (0.026, 0.026), (0.0305, 0.036), (0.038, 0.036), (0.038, 0.046), (0.05, 0.046), (0.05, 0.0)]


def rake(shop):
    """The barge boards, soffit and mouldings that close the front of the roof."""
    over = 0.4
    for s in (-1, 1):
        along = np.array([-s * COS, SIN, 0])
        up = np.array([s * SIN, COS, 0])
        foot, tip = np.array([s * (HALF + 0.4), roof(HALF + 0.4), 0]), np.array([0, RIDGE, 0])
        line = lambda drop, z: [foot - up * drop + (0, 0, z), (foot + tip) / 2 - up * drop + (0, 0, z), tip - up * drop + along * drop * SIN / COS + (0, 0, z)]

        def run(finish, drop, z, shape, out=(0, 0, 1), rest=None, **more):
            p = line(drop, z)
            # The tip is moved so the middle of the board meets the middle line.
            p[2] = p[2] + along * ((p[2][0] * s) / COS)
            if rest:
                p[0] = p[0] + along * ((rest - p[0][1]) / SIN)
            t = along
            across = unit(np.cross(np.asarray(out, float), t))
            outv = np.cross(t, across)
            # The foot is cut level, to rest on the roof of the return.
            foot_cut = (-across[1] / SIN, -outv[1] / SIN) if rest else None
            shop.loft(finish, p, out, shape, side=across, miter=(foot_cut, ((across[0] * s) / COS, (outv[0] * s) / COS)), tint=shop.tone(), **more)

        up_is_across = np.cross((0, 0, 1), along) @ up > 0
        flip = lambda pts: section([(a if up_is_across else -a, b) for a, b in (pts if not up_is_across else pts)][:: 1 if not up_is_across else -1], crease=40)
        run("paint", 0.16 + 0.1, 0.004, plank(0.2, 0.05), wear=0.1, rest=EAVE + 0.3)  # frieze against the shingles
        run("paint", 0.16 + 0.05, 0.03, flip(BED), rest=EAVE + 0.3)
        run("paint", 0.086, over + 0.012, plank(0.172, 0.026), wear=0.25, rest=EAVE + 0.22)  # barge board
        run("green", 0.085, over + 0.025, flip(CROWN), wear=0.3, rest=EAVE + 0.218)
        # Soffit, seen from below.
        a, b = line(0.16, 0)[0], line(0.16, 0)[2]
        b = b + along * ((b[0] * s) / COS)
        p = np.array([[q + (0, 0, z) for z in (0.02, over)] for q in np.linspace(a, b, 9)])
        uv = np.stack([np.broadcast_to(np.linspace(0, 7, 9)[:, None], (9, 2)), np.broadcast_to([[0.3, 0.68]], (9, 2))], -1)
        shop.lattice("paint", p, np.broadcast_to(-up, p.shape), uv, shop.tone(), 0.1)
        # Three courses of cedar showing at the edge, end on.
        for i in range(2):
            run("shingle", -0.006 - 0.012 * i, over + 0.052 - 0.004 * i, plank(0.012, 0.12, 0.003), out=(0, 0, 1), wear=0.5)


def cornice(shop):
    """The boxed eave turned back along the front at each corner, with its
    own scrap of roof, and the band across the wall between them."""
    fascia = 0.16
    for s in (-1, 1):
        x0, x1 = HALF - 0.62, HALF + 0.4
        out = 0.4
        ax, bx = s * x0, s * x1
        shop.board("paint", (ax, EAVE + fascia / 2, out - 0.012), (bx + s * 0.0145, EAVE + fascia / 2, out - 0.012), fascia, 0.026)
        crown = section(CROWN, crease=40)
        y = EAVE + fascia - 0.012
        path = [(ax, y, out + 0.012), ((ax + bx) / 2, y, out + 0.012), (bx + s * 0.012, y, out + 0.012)]
        # Mitred at the corner with the crown that runs back along the side,
        # and at the inner end with a short piece that dies into the wall.
        shop.loft("green", path[::s], (0, 0, 1), crown, side=(0, 1, 0), tint=shop.tone(), wear=0.35, miter=((0, -1), (0, 1)))
        inner = [(ax, y, 0.0), (ax, y, out / 2), (ax, y, out + 0.012)]
        shop.loft("green", inner[::s], (-s, 0, 0), crown, side=(0, 1, 0), tint=shop.tone(), wear=0.35, miter=(None, (0, 1)) if s > 0 else ((0, -1), None))
        # Inner end, soffit and bed mould.
        back = out - 0.012  # of the fascia
        shop.lattice("paint", [[(ax, EAVE, 0), (ax, EAVE, back)], [(ax, EAVE + fascia + 0.19, 0), (ax, EAVE + fascia + 0.084, back)]],
                     np.broadcast_to((-s, 0, 0), (2, 2, 3)), [[(0, 0.1), (0.4, 0.1)], [(0, 0.36), (0.4, 0.31)]], shop.tone())
        # The soffit stops where the one down the side of the building begins.
        shop.lattice("paint", [[(ax, EAVE, 0), (ax, EAVE, back)], [(s * HALF, EAVE, 0), (s * HALF, EAVE, back)]],
                     np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.6)], [(0.62, 0.2), (0.62, 0.6)]], shop.tone())
        shop.loft("paint", sorted([(ax, EAVE - 0.05, 0.03), (s * HALF, EAVE - 0.05, 0.03)]), (0, 0, 1), section(BED, crease=40), side=(0, 1, 0), tint=shop.tone())
        # Its cap of shingles slopes up to the wall.
        lo, hi = EAVE + fascia + 0.062, EAVE + fascia + 0.2
        a, b = min(ax - s * 0.08, bx + s * 0.09), max(ax - s * 0.08, bx + s * 0.09)
        top = np.array([[(x, lo, out + 0.095), (x, hi, 0.01)] for x in np.linspace(a, b, 3)])
        for face, sink in ((1, 0), (-1, 0.006)):
            shop.lattice("shingle", top - (0, sink, 0), np.broadcast_to(face * unit((0, out, hi - lo)), top.shape), [[(0.1, 0.1), (0.5, 0.1)], [(0.1, 0.5), (0.5, 0.5)], [(0.1, 0.9), (0.5, 0.9)]])
        shop.board("shingle", (a, lo - 0.013, out + 0.057), (b, lo - 0.013, out + 0.057), 0.072, 0.012, out=(0, 1, 0), back=True)
        # Snow on it, thick at the wall.
        n = 34
        xs = np.linspace(a + 0.004, b - 0.004, n)
        q = np.linspace(0, 1, 15)
        P = np.zeros((n, 15, 3))
        edge = np.sqrt(np.clip(1 - (1 - np.minimum(1, np.minimum(xs - xs[0], xs[-1] - xs) / 0.07)) ** 2, 0, 1))
        lip = 0.088 + (0.024 + 0.014 * shop.wander(xs, 0.2)) * edge
        for i, x in enumerate(xs):
            depth = (0.105 + 0.03 * np.sin(x * 4.1 + 1)) * edge[i]
            zz = (out + lip[i]) * (1 - q)
            base = lo + (hi - lo) * (1 - zz / (out + 0.095)).clip(0, 1)
            P[i] = np.stack([np.full(15, x), base + depth * np.sqrt(np.clip(1 - (1 - np.minimum(1, q / 0.24)) ** 2, 0, 1)) - 0.006, zz], 1)
        tuck = np.stack([xs, np.full(n, lo - 0.008), np.full(n, out + 0.06)], 1)
        shop.sheet("snow", np.concatenate([tuck[:, None], P], 1))
    # The band between the returns: a plain board with a sloping cap.
    a, b = -(HALF - 0.62), HALF - 0.62
    shop.board("paint", (a, EAVE + 0.08, 0), (b, EAVE + 0.08, 0), 0.16, 0.03, step=1.0)
    cap = section([(0, 0.0), (0, 0.07), (0.014, 0.072), (0.02, 0.066), (0.05, 0.0)], crease=30)
    shop.loft("paint", [(a, EAVE + 0.16, 0), (0, EAVE + 0.16, 0), (b, EAVE + 0.16, 0)], (0, 0, 1), cap, side=(0, 1, 0), tint=shop.tone(), wear=0.5)
    for s in (-1, 1):
        shop.loaf((s * 3.45, EAVE + 0.181, 0.034), (s * (HALF - 0.66), EAVE + 0.181, 0.034), 0.068, 0.062, ragged=0.4)


def vent(shop):
    """The louvre that airs the loft."""
    y0, y1, w = 5.86, 6.62, 0.3
    casing(shop, w, y0, y1, head=0.1, side=0.09)
    shop.loft("paint", [(-w - 0.12, y0, 0), (w + 0.12, y0, 0)], (0, 0, 1), section([(-0.045, 0), (-0.045, 0.058), (-0.008, 0.06), (0.004, -0.03)], crease=30), side=(0, 1, 0), wear=0.5)
    for s in (-1, 1):
        shop.lattice("paint", [[(s * w, y0, 0), (s * w, y0, -0.09)], [(s * w, y1, 0), (s * w, y1, -0.09)]], np.broadcast_to((-s, 0, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.32)], [(0.76, 0.2), (0.76, 0.32)]], 0.7)
    for y, up in ((y0, 1), (y1, -1)):
        shop.lattice("paint", [[(-w, y, 0), (-w, y, -0.09)], [(w, y, 0), (w, y, -0.09)]], np.broadcast_to((0, up, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.32)], [(0.6, 0.2), (0.6, 0.32)]], 0.7)
    back = [[(-w, y0, -0.088), (-w, y1, -0.088)], [(w, y0, -0.088), (w, y1, -0.088)]]
    shop.lattice("dark", back, np.broadcast_to((0, 0, 1), (2, 2, 3)), np.zeros((2, 2, 2)), chart=False)
    for i in range(9):
        y = y0 + 0.045 + i * 0.084
        tilt = np.array([0, 0.62, 0.78])
        shop.board("green", (-w, y, -0.02), (w, y, -0.02), 0.1, 0.012, out=tilt, wear=0.3, side=unit(np.cross(tilt, (1, 0, 0))))
    shop.loaf((-w - 0.1, y0 - 0.006, 0.03), (w + 0.1, y0 - 0.006, 0.03), 0.06, 0.04, ragged=0.5)
    shop.loaf((-w - 0.1, y1 + 0.112, 0.03), (w + 0.1, y1 + 0.112, 0.03), 0.055, 0.035, ragged=0.5)


SIGN = (0, 4.92, 2.86, 0.5)


def sign(shop):
    """The name board, screwed flat to the gable in a moulded frame."""
    x, y, w, h = SIGN
    with shop.fine(110):
        n = 3
        for i in range(n):
            lo = y - h / 2 + h * i / n
            p = np.array([[(-w / 2, lo + 0.0008, 0.044), (-w / 2, lo + h / n - 0.0008, 0.044)], [(w / 2, lo + 0.0008, 0.044), (w / 2, lo + h / n - 0.0008, 0.044)]])
            uv = np.array([[(0, i / n), (0, (i + 1) / n)], [(1, i / n), (1, (i + 1) / n)]])
            shop.lattice("sign", p, np.broadcast_to((0, 0, 1), p.shape), uv, shop.tone(0.06), 0.2)
        shop.lattice("dark", [[(-w / 2, y - h / 2, 0.041), (-w / 2, y + h / 2, 0.041)], [(w / 2, y - h / 2, 0.041), (w / 2, y + h / 2, 0.041)]], np.broadcast_to((0, 0, 1), (2, 2, 3)), np.zeros((2, 2, 2)), chart=False)
        frame = section([(-0.022, 0.0), (-0.022, 0.012), (-0.017, 0.022), (-0.004, 0.027), (0.008, 0.027), (0.022, 0.034), (0.03, 0.034), (0.034, 0.03), (0.034, 0)], crease=34)
        c = np.array([(-w / 2, y - h / 2), (-w / 2, y + h / 2), (w / 2, y + h / 2), (w / 2, y - h / 2)])
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            d = unit(b - a)
            outward = np.array([-d[1], d[0], 0])
            shop.loft("green", [(*a, 0.03), (*(a + b) / 2, 0.03), (*b, 0.03)], (0, 0, 1), frame, ends=(False, False), side=outward, miter=((-1, 0), (1, 0)), tint=shop.tone(), wear=0.2)
    shop.loaf((-w / 2 - 0.03, y + h / 2 + 0.03, 0.03), (w / 2 + 0.03, y + h / 2 + 0.03, 0.03), 0.066, 0.055, ragged=0.5)


def barn_light(shop):
    """An enamelled reflector hung from a gooseneck, over the name board."""
    y, out, bend = 5.6, 0.48, 0.115
    # A block nailed over the shingles gives it something flat to screw to.
    shop.board("paint", (0, y - 0.085, 0), (0, y + 0.085, 0), 0.15, 0.046, bevel=0.007, wear=0.3)
    # Straight out from there, then down into the crown of the shade.
    t = np.linspace(0, PI / 2, 14)
    neck = np.concatenate([[(0, y, 0.046), (0, y, 0.2)], np.stack([0 * t, y - bend * (1 - np.cos(t)), out - bend * (1 - np.sin(t))], 1), [(0, y - 0.16, out)]])
    shop.loft("iron", neck, (1, 0, 0), rod(0.0115, 12), chart=False)
    with shop.at((0, y, 0.0455), turn=[[1, 0, 0], [0, 0, -1], [0, 1, 0]]):
        shop.lathe("iron", [(0.055, 0.0), (0.055, 0.008), (0.03, 0.016), (0.014, 0.03)], sides=28)
    foot = y - 0.33
    with shop.at((0, foot, out)):
        # The bell of the shade, its rolled rim and the socket it screws to.
        bell = [(0.19, 0.0), (0.1945, 0.004), (0.192, 0.0095), (0.18, 0.02), (0.152, 0.048), (0.118, 0.073), (0.082, 0.092), (0.052, 0.106), (0.042, 0.12), (0.041, 0.176), (0.034, 0.188), (0.012, 0.194)]
        shop.lathe("enamel", bell, sides=56)
        # White inside. Given from the top down, so that it faces in.
        shop.lathe("china", [(0.034, 0.104), (0.08, 0.087), (0.115, 0.068), (0.149, 0.043), (0.177, 0.015), (0.189, 0.001)], sides=56)
        shop.lathe("bulb", [(0.0, 0.006), (0.012, 0.008), (0.023, 0.016), (0.03, 0.03), (0.0305, 0.043), (0.025, 0.06), (0.017, 0.078), (0.014, 0.104)], sides=28)
        ring = np.linspace(0, TURN, 57)
        shop.loft("enamel", np.stack([0.1905 * np.cos(ring), 0 * ring + 0.0005, 0.1905 * np.sin(ring)], 1), (0, 1, 0), rod(0.0042, 8), ends=(False, False), chart=False)
        # Snow has settled on the slope of it, round the socket.
        ring = np.linspace(0, TURN, 49)
        r = np.sin(np.linspace(0, PI / 2, 15))
        slope = np.array(bell[2:9][::-1])
        P = np.zeros((49, 15, 3))
        for i, g in enumerate(ring):
            far = 0.176 * (1 + 0.035 * np.sin(2 * g + 1) + 0.025 * np.sin(5 * g))
            rad = 0.036 + (far - 0.036) * r
            deep = (0.047 + 0.011 * np.sin(g + 2) + 0.004 * np.sin(4 * g)) * (1 - ((rad - 0.036) / (far - 0.036)) ** 3.2) ** 0.55
            P[i] = np.stack([rad * np.cos(g), np.interp(rad, slope[:, 0], slope[:, 1]) + deep - 0.003, rad * np.sin(g)], 1)
        shop.sheet("snow", P, density=60)


def foundation(shop, x0, x1, corners=(False, False), door=None, top=FLOOR, depth=0.62):
    """Split fieldstone up to the water table, which is mitred at outside
    corners and stops against the door's casings."""
    n = max(2, int((x1 - x0) / 0.16))
    xs, ys = np.linspace(x0, x1, n), np.linspace(top - depth, top + 0.01, 6)
    P = np.zeros((n, 6, 3))
    for i, x in enumerate(xs):
        P[i] = np.stack([np.full(6, x), ys, -0.012 + 0.012 * np.sin(x * 5 + ys * 7) + shop.rng.normal(0, 0.004, 6)], 1)
    uv = np.stack([P[..., 0] + 20, P[..., 1] + 1.0], -1)
    shop.sheet("stone", P, uv=uv, up=(0, 0, 1), density=50)
    # Water table: a wide board and the cap that throws the wet clear.
    cap = section([(0, 0.0), (0, 0.058), (0.012, 0.06), (0.018, 0.054), (0.036, 0.0)], crease=30)
    t = 0.03
    for a, b, l, r in [(x0, -door, corners[0], False), (door, x1, False, corners[1])] if door else [(x0, x1, *corners)]:
        miter = (0, -1) if l else None, (0, 1) if r else None
        shop.board("paint", (a - l * t / 2, top + 0.085, 0), (b + r * t / 2, top + 0.085, 0), 0.15, t, wear=0.5, step=0.8, miter=miter)
        shop.loft("paint", [(x, top + 0.16, 0) for x in np.linspace(a, b, max(3, int((b - a) / 0.8)))], (0, 0, 1), cap, side=(0, 1, 0), miter=miter,
                  tint=shop.tone(), wear=0.6)


def gable(shop):
    y0 = FLOOR + 0.192
    side = 0.67 + 0.125
    with shop.at((0, 0, WALL), PI):
        holes = [(x - LIGHT - 0.11, x + LIGHT + 0.11, SILL - 0.04, HEAD + 0.15) for x, _ in WINDOWS]
        holes.append((-side, side, 0, 3.27))
        clapboards(shop, -HALF + 0.09, HALF - 0.09, y0, EAVE + 0.06, holes)
        foundation(shop, -HALF, HALF, (True, True), side)
        for s in (-1, 1):
            corner_board(shop, s * (HALF + 0.027), FLOOR + 0.17, EAVE + 0.1, s)
        vented = (-0.32, 0.32, 5.84, 6.68)
        fishscales(shop, EAVE + 0.135, lambda y: (RIDGE - 0.2 - y) / SLOPE, RIDGE - 0.5, vented)
        rough = [(x - LIGHT - 0.03, x + LIGHT + 0.03, SILL - 0.03, HEAD + 0.03) for x, _ in WINDOWS] + [(-0.7, 0.7, 0, 3.15)]
        sheathing(shop, -HALF, HALF, FLOOR + 0.1, EAVE, rough)
        steps_up = np.linspace(0, HALF, 16)
        for a, b in zip(steps_up[:-1], steps_up[1:]):
            for s in (-1, 1):
                l, r = sorted((s * a, s * b))
                sheathing(shop, l, r, EAVE + 0.1, roof(b) - 0.16, [vented] if a < 0.3 else [], "paint", 0.42)
        shades = [0.62, 0.8, 1.0, 0.7]
        for (x, _), k in zip(WINDOWS, shades):
            window(shop, x, 1.0, k, snow=1.0 if abs(x) > 3 else 0.35)
        door(shop)
        cornice(shop)
        rake(shop)
        vent(shop)
        sign(shop)
        barn_light(shop)
    # The short returns of side wall before the wings begin.
    for s in (-1, 1):
        with shop.at((s * HALF, 0, (WALL + WING) / 2), s * PI / 2):
            half = (WING - WALL) / 2
            clapboards(shop, -half, half, y0, EAVE - 0.14)
            sheathing(shop, -half, half, FLOOR + 0.1, EAVE)
            foundation(shop, -half, half, (s < 0, s > 0))
            corner_board(shop, s * half, FLOOR + 0.17, EAVE - 0.16, s)
            shop.board("paint", (-half, EAVE - 0.07, 0), (half, EAVE - 0.07, 0), 0.18, 0.028)
            a, b = (-half - 0.388, half + 0.6) if s < 0 else (-half - 0.6, half + 0.388)
            shop.lattice("paint", [[(a, EAVE, 0), (a, EAVE, 0.388)], [(b, EAVE, 0), (b, EAVE, 0.388)]],
                         np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.6)], [(2, 0.2), (2, 0.6)]], shop.tone())
            a, b = (-half - 0.387, half + 0.9) if s < 0 else (-half - 0.9, half + 0.387)
            shop.board("paint", (a, EAVE + 0.08, 0.388), (b, EAVE + 0.08, 0.388), 0.16, 0.026)
            a, b = (a - 0.025, b) if s < 0 else (a, b + 0.025)
            shop.loft("green", [(a, EAVE + 0.148, 0.412), (b, EAVE + 0.148, 0.412)], (0, 0, 1), section(CROWN, crease=40), side=(0, 1, 0), wear=0.35, miter=((0, -1), None) if s < 0 else (None, (0, 1)))
        roof_snow(shop, s)


def roof_snow(shop, s):
    """A night's snow on one slope of the main roof, rolled over at the front."""
    z0, z1 = WALL - 0.4 - 0.07, 14.5
    foot = HALF + 0.4 + 0.07
    along = np.concatenate([[0, 0.012, 0.035, 0.07, 0.12, 0.18, 0.26, 0.38, 0.6], np.linspace(1.0, z1 - z0, 14)])
    q = np.linspace(0, foot / COS, 90)
    P = np.zeros((len(q), len(along), 3))
    deep = 0.15 + 0.022 * shop.wander(q, 0.55) + 0.014 * shop.wander(q, 0.17)
    lip = 0.03 * shop.wander(q, 0.3) + 0.016 * shop.wander(q, 0.1)
    up = np.array([s * SIN, COS, 0])
    end = np.sqrt(np.clip(1 - (1 - np.minimum(1, q / 0.16)) ** 2, 0, 1))
    for j, d in enumerate(along):
        round_ = np.sqrt(max(0, 1 - (1 - min(1, d / 0.17)) ** 2))
        h = deep * round_ * end + 0.014
        x = foot - q * COS
        base = np.stack([s * x, roof(x), np.full(len(q), z0 + d) + lip * (d < 0.3) - 0.02 * round_], 1)
        P[:, j] = base + up * h[:, None]
        P[:, j, 1] = np.maximum(P[:, j, 1], EAVE + 0.228)
    # Underneath, it tucks back in among the shingles.
    tuck = np.stack([s * (foot - q * COS), roof(foot - q * COS), np.full(len(q), z0 + 0.035)], 1) + up * 0.01
    tuck[:, 1] = np.maximum(tuck[:, 1], EAVE + 0.226)
    shop.sheet("snow", np.concatenate([tuck[:, None], P], 1), up=up)
    # Bare shingles behind it, so nothing shows through from under the eaves.
    p = np.array([[(s * x, roof(x), z) for z in (WALL - 0.4, z1)] for x in (foot - 0.07, 0)])
    shop.lattice("shingle", p, np.broadcast_to(up, p.shape), [[(0, 0), (8, 0)], [(0, 6), (8, 6)]], chart=False)


# ---- porch ----


def porch(shop):
    wide = POSTS[1]
    front = PORCH_FRONT
    beam = 3.07
    with shop.at((0, 0, WALL), PI), shop.fine(90):
        # Deck of narrow tongue-and-groove, run out from the wall.
        w = 0.0835
        n = int((2 * wide + 0.3) / w)
        for i in range(n):
            x = (i - (n - 1) / 2) * w
            shop.board("deck", (x, FLOOR - 0.028, 0.02), (x, FLOOR - 0.028, 2.812 + shop.r(0.002)), w - shop.r(0.0012, 0.003), 0.028 + shop.r(0.0008), out=(0, 1, 0),
                       bevel=0.0022, ends=(False, True), tone=0.2, density=80)
        # The skirt's face stops just under the ends of the deck.
        half = wide + 0.09
        shop.board("paint", (-half, FLOOR - 0.1, 2.765), (half, FLOOR - 0.1, 2.765), 0.14, 0.024, wear=0.7)
        for s in (-1, 1):
            with shop.at((s * (half - 0.012), 0, 1.39), s * PI / 2):
                shop.board("paint", (-1.4, FLOOR - 0.1, 0), (1.4, FLOOR - 0.1, 0), 0.14, 0.024, wear=0.7)
                lattice_skirt(shop, -1.37, 1.37, -0.18, FLOOR - 0.17)
            with shop.at((s * (half + 1.2) / 2, 0, 2.74)):
                g = (half - 1.2) / 2
                lattice_skirt(shop, -g, g, -0.18, FLOOR - 0.17)
        # Brick piers under the posts.
        for x in (-half + 0.17, -POSTS[0], POSTS[0], half - 0.17):
            shop.board("brick", (x, -0.2, front - 0.16), (x, FLOOR - 0.032, front - 0.16), 0.29, 0.21, bevel=0.004, turn_grain=True)
        shop.lattice("dark", [[(-half, -0.2, 2.6), (-half, FLOOR - 0.03, 2.6)], [(half, -0.2, 2.6), (half, FLOOR - 0.03, 2.6)]], np.broadcast_to((0, 0, 1), (2, 2, 3)), np.zeros((2, 2, 2)), chart=False)
        steps(shop)
        for s in (-1, 1):
            for x in POSTS:
                post(shop, s * x, front, beam)
            # Half posts where the rails and beams meet the wall.
            shop.board("paint", (s * wide, FLOOR, 0), (s * wide, beam, 0), 0.15, 0.062)
            shop.board("paint", (s * wide, FLOOR, 0.0), (s * wide, FLOOR + 0.297, 0.0), 0.185, 0.08, bevel=0.005)
            gap = 0.078
            railing(shop, (s * (POSTS[0] + gap), front), (s * (wide - gap), front))
            railing(shop, (s * wide, front - gap), (s * wide, 0.062))
        # Beams, and a small bed mould under the ceiling.
        x, z = wide + 0.075, front
        beams = timber(0.19, 0.144)
        shop.loft("paint", [(u, beam + 0.095, z) for u in np.linspace(-x, x, 11)], (0, 0, 1), beams, tint=shop.tone())
        for s in (-1, 1):
            shop.loft("paint", [(s * wide, beam + 0.095, u) for u in np.linspace(0, z - 0.072, 6)], (s, 0, 0), beams, ends=(False, False), tint=shop.tone())
        # Low enough to sit on the caps of the casings, and stopped just inside
        # the mouldings, or the dark above them would show.
        ceiling = beam + 0.176
        p = np.array([[(x, ceiling, z) for z in np.linspace(0.056, front - 0.069, 9)] for x in np.linspace(0.069 - wide, wide - 0.069, 17)])
        shop.lattice("bead", p, np.broadcast_to((0, -1, 0), p.shape), p[..., [0, 2]] + 5, None, 0.1, density=60)
        bed = section(BED, crease=40)
        shop.loft("paint", [(-wide, ceiling - 0.05, 0.014), (0, ceiling - 0.05, 0.014), (wide, ceiling - 0.05, 0.014)], (0, 0, 1), bed, side=(0, 1, 0))
        # The lean-to roof: fascia and crown in front, closed ends.
        eave, tan = 3.4, 0.185
        reach, over = 3.17, wide + 0.32
        top = lambda z: eave + (reach - z) * tan
        shop.board("paint", (-over - 0.004, eave - 0.07, reach - 0.03), (over + 0.004, eave - 0.07, reach - 0.03), 0.15, 0.026, wear=0.35, ends=(False, False))
        shop.loft("green", [(-over - 0.05, eave - 0.062, reach - 0.004), (0, eave - 0.062, reach - 0.004), (over + 0.05, eave - 0.062, reach - 0.004)], (0, 0, 1), section(CROWN, crease=40), side=(0, 1, 0), wear=0.3)
        side = wide + 0.067
        p = [[(-side, eave - 0.145, front + 0.07), (-side, eave - 0.145, reach - 0.03)], [(side, eave - 0.145, front + 0.07), (side, eave - 0.145, reach - 0.03)]]
        shop.lattice("paint", p, np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0.2), (0, 0.6)], [(6.6, 0.2), (6.6, 0.6)]], shop.tone())
        shop.loft("paint", [(-side - 0.005, eave - 0.195, front + 0.07), (0, eave - 0.195, front + 0.07), (side + 0.005, eave - 0.195, front + 0.07)], (0, 0, 1), bed, side=(0, 1, 0), tint=shop.tone())
        for s in (-1, 1):
            x = s * side
            tint = shop.tone()
            for a, z0, z1 in ((beam + 0.17, 0, front + 0.07), (eave - 0.147, front + 0.07, reach - 0.03)):
                p = np.array([[(x, a, z), (x, top(z) - 0.03, z)] for z in np.linspace(z0, z1, 8)])
                uv = np.stack([p[..., 2], p[..., 1] - beam + 0.1], -1)
                shop.lattice("paint", p, np.broadcast_to((s, 0, 0), p.shape), uv, tint)
            # Its barge board and soffit.
            q = np.array([[(x, top(z) - 0.15, z), (s * over, top(z) - 0.15, z)] for z in np.linspace(0, reach - 0.03, 6)])
            shop.lattice("paint", q, np.broadcast_to((0, -1, 0), q.shape), np.stack([q[..., 2], np.abs(q[..., 0]) - wide + 0.2], -1), shop.tone())
            slope = unit((0, -tan, 1))
            # Cut plumb at the foot, just proud of the fascia it covers.
            foot = reach - 0.001
            shop.board("paint", (s * over, top(0) - 0.08, 0), (s * over, top(foot) - 0.08, foot), 0.15, 0.026, out=(s, 0, 0), side=np.cross((s, 0, 0), slope), wear=0.35, miter=(None, (s * tan, 0)))
            # The ends of the shingles, on a painted strip that shows from below.
            shop.board("paint", (s * (over - 0.03), top(0) - 0.009, 0), (s * (over - 0.03), top(reach) - 0.009, reach), 0.01, 0.07, out=(s, 0, 0), side=np.cross((s, 0, 0), slope), wear=0.3)
            shop.board("shingle", (s * (over - 0.03), top(0) + 0.004, 0), (s * (over - 0.03), top(reach) + 0.004, reach + 0.05), 0.016, 0.076, out=(s, 0, 0), side=np.cross((s, 0, 0), slope), wear=0.5)
        # Shingle butts along the eave.
        shingle_edge(shop, -over - 0.045, over + 0.045, eave + 0.008, reach + 0.07, tan, 2)
        porch_snow(shop, over + 0.055, reach + 0.088, lambda z: top(z) + 0.02)
        lamp(shop, ceiling)
        # Snow blown in over the deck, but for the way to the door: along the
        # front rail, round the corner post and back to the wall.
        turn = np.linspace(0, PI / 2, 30)
        lay = lambda *legs: np.concatenate([np.asarray(leg)[: None if leg is legs[-1] else -1] for leg in legs])
        for s in (-1, 1):
            way, bend, last = 1.12 + shop.r(0.05), 2.36 + shop.r(0.06), wide + 0.107
            nose = lambda long, deep: np.stack([way + long * (1 - np.cos(turn)), 2.62 + deep * np.sin(turn)], 1)
            edge = lay(nose(0.34, -0.25), np.linspace((way + 0.34, 2.37), (bend - 0.3, 2.37), 50),
                       np.stack([bend - 0.3 + 0.3 * np.sin(turn), 2.07 + 0.3 * np.cos(turn)], 1), np.linspace((bend, 2.07), (bend + 0.08, -0.03), 90))
            far = lay(nose(0.24, 0.158), np.linspace((way + 0.24, 2.778), (last - 0.3, 2.778), 50),
                      np.concatenate([np.linspace((last - 0.3, 2.778), (last, 2.778), 15), np.linspace((last, 2.758), (last, 2.478), 15)]), np.linspace((last, 2.478), (last, -0.03), 90))
            for _ in range(3):
                far[1:-1] = far[:-2] / 4 + far[1:-1] / 2 + far[2:] / 4
            swept(shop, edge, far, FLOOR, 0.055, s, rows=44, crumbs=46)
            # On the steps it is banked against the risers, out of the way of
            # boots, and no two have lasted alike.
            for top_, z0, z1, long, deep in ((0.147, 3.124, 3.498, *((0.46, 0.095), (0.28, 0.07))[s > 0]), (0.293, 2.79, 3.15, *((0.3, 0.075), (0.52, 0.11))[s > 0])):
                stepped(shop, s, long, 1.186, top_, z0, z1, deep)


def lattice_skirt(shop, x0, x1, y0, y1):
    """Crossed laths, nailed up behind a frame."""
    shop.board("paint", (x0, 0.062, 0.0152), (x1, 0.062, 0.0152), 0.07, 0.018, wear=0.8, ends=(False, False))
    for x in (x0 + 0.032, x1 - 0.032):
        shop.board("paint", (x, 0.0975, 0.0152), (x, y1, 0.0152), 0.064, 0.0176, wear=0.7, ends=(False, False))
    high = y1 - y0
    gap = 0.098
    n = int((x1 - x0 + high) / gap)
    for lean, z in ((1, 0.0), (-1, 0.008)):
        for i in range(n + 1):
            a = x0 - high + i * gap + 0.02
            lo, hi = max(a, x0), min(a + high, x1)
            if hi - lo < 0.02:
                continue
            ya, yb = y0 + lo - a, y0 + hi - a
            if lean < 0:
                ya, yb = y1 - (lo - a), y1 - (hi - a)
            shop.board("paint", (lo, ya, z), (hi, yb, z), 0.036, 0.007, bevel=0.001, chart=False, wear=0.7, ends=(False, False), step=0.12)


def steps(shop):
    """Two treads up to the deck, worn hollow in the middle."""
    # out from the wall: the lower tread shows from 3.16 to 3.5, the upper from 2.79
    for top, z0, z1 in ((0.147, 3.124, 3.506), (0.293, 2.792, 3.16)):
        deep = (z1 - z0 + 0.012) / 2
        for i in range(2):
            z = z0 + deep * (i + 0.5)
            shop.board("deck", (-1.19, top - 0.04, z), (1.19, top - 0.04, z), deep - 0.008, 0.04, out=(0, 1, 0), bevel=0.006, tone=0.16, step=0.2, warp=0.0012)
        shop.board("deck", (-1.17, top - 0.095, z1 - 0.05), (1.17, top - 0.095, z1 - 0.05), 0.11, 0.024, tone=0.16)
    for s in (-1, 1):
        shop.board("deck", (s * 1.165, 0.178, 2.8), (s * 1.165, 0.178, 3.13), 0.15, 0.045, out=(s, 0, 0))
        shop.board("deck", (s * 1.165, 0.03, 2.8), (s * 1.165, 0.03, 3.47), 0.16, 0.045, out=(s, 0, 0))
        # Nothing shows between a tread and the string it is nailed to.
        for y, z0, z in ((0.25, 2.8, 3.13), (0.105, 3.13, 3.46)):
            shop.lattice("dark", [[(s * 1.16, -0.06, z0), (s * 1.16, y, z0)], [(s * 1.16, -0.06, z), (s * 1.16, y, z)]], np.broadcast_to((s, 0, 0), (2, 2, 3)), np.zeros((2, 2, 2)), chart=False)


def swept(shop, edge, far, y, deep, s=1, rise=0.5, rows=40, crumbs=0):
    """Snow left on the deck by a broom, on side `s` of the way to the door.
    It fills the space between two lines of (x, z) points: `edge`, where the
    broom stopped, and `far`. The mesh follows both, so its outline is as
    smooth as they are. It climbs over `rise` metres from the edge and has
    settled round at the far side."""
    def fair(line):
        """The same line, with its points closer together and spread evenly."""
        line = np.asarray(line, float)
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        # They keep their pairing with the points on the other line.
        k = np.interp(np.linspace(0, 1, 260), np.linspace(0, 1, len(line)), run)
        return np.stack([np.interp(k, run, line[:, i]) for i in (0, 1)], 1)

    edge, far = fair(edge), fair(far)
    even = 0.5 - 0.5 * np.cos(np.linspace(0, PI, rows))
    P = edge[:, None] + (far - edge)[:, None] * even[None, :, None]
    gap = lambda line: np.sqrt(((P[:, :, None] - line[None, None]) ** 2).sum(-1)).min(-1)
    from_edge, from_far = gap(edge), gap(far)
    rounded = lambda d, r: np.sqrt(np.clip(1 - (1 - np.clip(d / r, 0, 1)) ** 2, 0, 1))
    climb = np.clip(from_edge / rise, 0, 1)
    X, Z = P[..., 0], P[..., 1]
    waves = 0.6 * np.sin(X * 7.1 + Z * 3.7 + shop.r(3)) + 0.4 * np.sin(X * 15 - Z * 12 + shop.r(3))
    h = deep * (0.3 + 0.7 * climb * climb * (3 - 2 * climb)) * (1 + 0.16 * waves) * rounded(from_edge, 0.05) * rounded(from_far, 0.07)
    h = h + 0.012 * (murmur(np.stack([X, h, Z], -1), 0.07, 16) - 0.5) * np.clip(h / 0.03 - 0.3, 0, 1)
    # The outline crumbles, but only the outline: further in, it lies smooth.
    # On the far side it has slumped round and stays whole.
    out = {}
    for line, near, k, rough in ((edge, from_edge, 0.03, 1), (far, from_far, 0.014, 0)):
        step = np.gradient(line, axis=0)
        away = unit(np.stack([-step[:, 1], step[:, 0]], 1))
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        wave = 0.6 * shop.wander(run, 0.3) + rough * (0.35 * shop.wander(run, 0.12) + 0.3 * (murmur(np.insert(line, 1, y, 1), 0.07, 15) - 0.5))
        P = P + (away * (k * wave * np.clip(np.minimum(run, run[-1] - run) / 0.15, 0, 1))[:, None])[:, None] * np.exp(-near / 0.06)[..., None]
        out[id(line)] = away
    X, Z = P[..., 0], P[..., 1]
    shop.sheet("snow", np.stack([s * X, y + h - 0.004, Z], -1), uv=shop.drawn(X, Z, h) + 3 * y, density=40)
    # Crumbs the broom flicked off it.
    for _ in range(crumbs):
        i = shop.rng.integers(4, len(edge) - 4)
        away = out[id(edge)][i] * np.sign(((edge[i] - far[i]) * out[id(edge)][i]).sum())
        crumb(shop, s, edge[i] + away * (0.006 + 0.17 * shop.r(0, 1) ** 2.5), y)


def crumb(shop, s, at, y):
    r = 0.0015 + 0.0085 * shop.r(0, 1) ** 4
    shop.mound((s * at[0], y - 0.001, at[1]), r, r * shop.r(0.6, 1.4), r * shop.r(0.35, 0.7), rows=5, chart=False)


def stepped(shop, s, long, x1, y, z0, z1, deep):
    """What boots have left in the corner of a tread: a low heap against the
    riser, `long` metres in from the end at x1, settled round and thin at its
    edge, with a few crumbs kicked out of it."""
    # Laid out round its middle, a little in from the end of the step toward
    # which it slumps, so that its rim is a line and not a stair of squares.
    middle, front = 0.13, shop.r(0.74, 0.84) * (z1 - z0)
    way, far = np.meshgrid(np.linspace(0, PI, 110), np.append(np.linspace(0.001, 1, 34) ** 0.8, 1.003), indexing="ij")
    edge = 1 + 0.075 * shop.wander(way[:, 0], 0.55) + 0.02 * shop.wander(way[:, 0], 0.3)
    # Toward the end of the step it may draw in but never hang over.
    turned = np.clip((way[:, 0] - PI / 2) / 0.7, 0, 1)
    out = far * (edge - np.maximum(0, edge - 1.03) * turned)[:, None]
    X = x1 - middle - np.cos(way) * out * np.where(way > PI / 2, middle - 0.014, long - middle)
    Z = np.minimum(z0 - 0.004 + np.sin(way) * out * front, z1 - 0.004)
    at = np.stack([s * X, np.full(X.shape, y), Z], -1)
    # A thin toe all round, climbing to a crown at the riser. Only the toe
    # follows the rim in and out: the crown would be pleated like a shell.
    toe, crown = 1 - np.clip(far, 0, 1) ** 5, np.clip(1 - 0.94 * out, 0, 1)
    high = toe**0.6 * (0.24 + 0.76 * crown**1.25 * (1.6 - 0.6 * crown))
    H = high * deep * (0.8 + 0.4 * murmur(at, 0.1, 13)) + 0.006 * high**0.5 * murmur(at, 0.035, 14)
    H[:, -1] = -0.01
    shop.sheet("snow", np.stack([s * X, y + H, Z], -1), uv=shop.drawn(X, Z, H) + 3 * y, density=70)
    for _ in range(30):
        a, out = shop.r(0.08, 1.4), 1.02 + 0.45 * shop.r(0, 1) ** 3
        crumb(shop, s, (x1 - long * out * np.cos(a), min(z1 - 0.012, z0 + front * out * np.sin(a))), y)


def post(shop, x, z, top):
    w = 0.146
    y0, y1 = FLOOR + 0.305, top - 0.13
    with shop.at((x, 0, z)):
        # Square where it meets things. Between, its arrises are planed off
        # and run out at either end in a lamb's tongue.
        run = np.array([0, 0.006, 0.014, 0.024, 0.036, 0.05])
        off = 0.003 + 0.014 * np.array([0, 0.36, 0.55, 0.74, 0.92, 1.0])
        lo, hi = y0 + 0.21, y1 - 0.17
        ys = np.concatenate([[FLOOR, lo - 0.1], lo + run, np.linspace(lo + 0.05, hi - 0.05, 7)[1:-1], hi - run[::-1], [hi + 0.1, top]])
        c = np.concatenate([[0.003, 0.003], off, np.full(5, 0.017), off[::-1], [0.003, 0.003]])
        full = np.array([(1, -1), (1, 1), (-1, 1), (-1, -1)]) * w / 2
        tint = shop.tone(0.04)
        for i in range(4):
            p, q = full[i], full[(i + 1) % 4]
            d = unit(q - p)
            f = p + q
            f, g = unit(f), unit(q)
            v0 = shop.cut("paint", w)[0]
            u0 = shop.r(0, 8)
            # The flat, then the chamfer on the corner after it.
            far = unit(full[(i + 2) % 4] - q)
            for a, b, n, wide in ((p + d * c[:, None], q - d * c[:, None], f, w), (q - d * c[:, None], q + far * c[:, None], g, 0.024)):
                P = np.stack([np.stack([e[:, 0], ys, e[:, 1]], 1) for e in (a, b)], 1)
                lean = 0 * ys if wide == w else 0.707 * np.gradient(c, ys)
                N = np.broadcast_to(np.stack([n[0] + 0 * ys, lean, n[1] + 0 * ys], 1)[:, None], P.shape)
                uv = np.stack([np.broadcast_to(ys[:, None] + u0, P.shape[:2]), v0 + np.linalg.norm(P[..., [0, 2]] - p, axis=-1)], -1)
                shop.lattice("paint", P, N, uv, tint, 0.0 if wide == w else 0.25)
        for f in range(4):
            with shop.at((0, 0, 0), f * PI / 2):
                side = lambda lo, hi, r: shop.lattice("paint", np.array([[(-r[0], lo, r[0]), (-r[1], hi, r[1])], [(r[0], lo, r[0]), (r[1], hi, r[1])]]),
                                                      np.broadcast_to(unit((0, (r[0] - r[1]) / (hi - lo), 1)), (2, 2, 3)), [[(0, 0.23), (0, 0.23 + hi - lo)], [(2 * r[0], 0.23), (2 * r[0], 0.23 + hi - lo)]], None, 0.3, chart=hi - lo > 0.05)
                b = w / 2
                for lo, hi, r0, r1 in ((FLOOR, FLOOR + 0.28, b + 0.02, b + 0.02), (FLOOR + 0.28, FLOOR + 0.299, b + 0.02, b + 0.003),
                                       (top - 0.15, top - 0.142, b + 0.002, b + 0.012), (top - 0.142, top - 0.126, b + 0.012, b + 0.012), (top - 0.126, top - 0.118, b + 0.012, b + 0.002),
                                       (top - 0.062, top - 0.03, b + 0.004, b + 0.03), (top - 0.03, top - 0.0005, b + 0.03, b + 0.03)):
                    side(lo, hi, (r0, r1))


def railing(shop, a, b):
    (xa, za), (xb, zb) = a, b
    d = unit((xb - xa, 0, zb - za))
    out = np.array([-d[2], 0, d[0]])
    long = np.hypot(xb - xa, zb - za)
    y0, y1 = FLOOR + 0.1, FLOOR + 0.855
    pt = lambda t, y: np.array([xa, y, za]) + d * t
    # Bread-loaf handrail over a flat sub-rail.
    cap = section([(-0.034, 0.0), (-0.046, 0.004), (-0.05, 0.012), (-0.048, 0.024), (-0.034, 0.037), (-0.014, 0.043), (0.014, 0.043), (0.034, 0.037), (0.048, 0.024), (0.05, 0.012), (0.046, 0.004), (0.034, 0.0)][::-1], crease=60)
    ks = np.linspace(0, long, max(3, int(long / 0.3)))
    shop.loft("paint", [pt(t, y1 + 0.032) for t in ks], (0, 1, 0), cap, ends=(False, False), wear=0.6, tint=shop.tone(0.05), round=True)
    for y, w, h in ((y1, 0.062, 0.032), (y0, 0.062, 0.05)):
        shop.loft("paint", [pt(t, y + h / 2) for t in ks], (0, 1, 0), plank(w, h, 0.004, back=True), ends=(False, False), wear=0.4, tint=shop.tone(0.05))
    n = int(round(long / 0.108))
    for i in range(1, n):
        t = long * i / n
        q = pt(t, 0)
        with shop.at((q[0], 0, q[2])):
            w = 0.031
            shop.loft("paint", [(0, y0 + 0.05, 0), (0, (y0 + y1) / 2, 0), (0, y1, 0)], out, plank(w, w, 0.0035, back=True), ends=(False, False), wear=0.15, tint=shop.tone(0.08), density=60)
    # Where the snow on it has let go, the wood is bare.
    t = 0.01
    while t < long - 0.12:
        run = min(shop.r(0.35, 1.1), long - 0.01 - t)
        shop.loaf(pt(t, y1 + 0.072), pt(t + run, y1 + 0.072), shop.r(0.058, 0.068), shop.r(0.03, 0.046), out=out, ragged=0.3, taper=0.1)
        t += run + shop.r(0.05, 0.22)
    shop.loaf(pt(0.02, y0 + 0.047), pt(long - 0.02, y0 + 0.047), 0.055, 0.02, out=out, ragged=0.6)


def shingle_edge(shop, x0, x1, y, z, tan, rows, show=0.13, long=0.34, finish="shingle"):
    """The first courses of a roof, which show below the snow. The butts of
    the lowest are at height y, z out from the wall."""
    slope = unit((0, tan, -1))
    up = unit((0, 1, tan))
    for r in range(rows + 1):
        x = x0
        while x < x1:
            w = min(shop.r(0.075, 0.17) * (1 if x > x0 else shop.r(0.5, 1)), x1 - x)
            if w < 0.03:
                break
            back = 0 if r < 2 else (r - 1) * show
            a = np.array([x + w / 2, y, z]) + slope * (back + shop.r(0.005) + 0.01 * (r == 1)) + up * 0.011 * r
            t = shop.r(0.009, 0.013)
            shop.board(finish, a, a + slope * long + up * -0.006, w - shop.r(0.002, 0.006), t, out=up, bevel=0.0015, ends=(True, False), chart=False, tone=0.45, wear=shop.r(0, 1), step=9)
            x += w


def porch_snow(shop, over, reach, top):
    q = np.concatenate([[0, 0.01, 0.03, 0.06, 0.1, 0.15, 0.22, 0.32, 0.5], np.linspace(0.9, reach - 0.0, 8)])
    xs = np.linspace(-over, over, 150)
    # Never drawn back so far that the butts of the shingles show.
    lip = np.maximum(-0.006, 0.018 * shop.wander(xs, 0.3) + 0.01 * shop.wander(xs, 0.11))
    deep = 0.14 + 0.02 * shop.wander(xs, 0.5) + 0.01 * shop.wander(xs, 0.15)
    side = np.sqrt(np.clip(1 - (1 - np.minimum(1, (over - np.abs(xs)) / 0.15)) ** 2, 0, 1))
    P = np.zeros((len(xs), len(q), 3))
    for j, d in enumerate(q):
        z = reach - d
        f = np.sqrt(max(0, 1 - (1 - min(1, d / 0.16)) ** 2))
        # Sagging over the edge in a soft lip.
        droop = -0.02 * (1 - f)
        P[:, j] = np.stack([xs, top(z) + deep * f * side + droop, z + lip * (d < 0.3) + 0.03 * np.sin(np.pi * f) * side], 1)
    # The front face bellies out before it turns under, and the sides are
    # tucked down to the shingles.
    P = np.concatenate([P[:1] + (0.05, -0.02, 0), P, P[-1:] + (-0.05, -0.02, 0)])
    shop.sheet("snow", P, density=30)
    under = np.stack([P[:, 0], P[:, 0] + (0, -0.004, -0.06)], 1)
    shop.sheet("snow", under, up=(0, -1, 0.2), density=20)
    # From the lowest edge of the lip, where the drops gather.
    shop.icicles(lambda x: np.stack([x, 0 * x + top(reach) - 0.0185, reach - 0.006 + np.interp(x, xs, lip)], 1), -over + 0.1, over - 0.1, 9, seed=5, least=-0.1)


def lamp(shop, ceiling):
    """A schoolhouse globe over the door, left burning all night."""
    with shop.at((0, ceiling, 1.35)):
        shop.lathe("iron", [(0.026, -0.078), (0.072, -0.06), (0.075, -0.05), (0.07, -0.02), (0.085, -0.008), (0.085, 0.0)], sides=30)
        blown = through([(0.0, -0.245), (0.03, -0.242), (0.075, -0.225), (0.108, -0.19), (0.118, -0.155), (0.106, -0.115), (0.082, -0.088), (0.066, -0.07), (0.064, -0.055)], 34)
        shop.lathe("globe", np.maximum(blown, (0, -1)), sides=56, crease=60)


# ---- the wings ----

PITCH = 0.5


def wing(shop, s):
    """One wing; s is 1 for the east side."""
    side = -s  # which way it runs, seen from the yard
    x0, x1 = HALF, FAR
    y0 = FLOOR + 0.192
    span = sorted((side * x0, side * x1))
    eave, over = 3.36, 0.44
    with shop.at((0, 0, WING), PI):
        holes = [(side * x - LIGHT - 0.11, side * x + LIGHT + 0.11, SILL - 0.04, HEAD + 0.15) for x in WING_WINDOWS]
        a, b = span
        a, b = (a + 0.1, b) if side < 0 else (a, b - 0.1)
        with shop.fine(55):
            clapboards(shop, a, b, y0, eave - 0.16, holes)
            sheathing(shop, *span, FLOOR + 0.1, eave, [(l + 0.08, r - 0.08, lo + 0.01, hi - 0.12) for l, r, lo, hi in holes])
            foundation(shop, *span)
            corner_board(shop, side * FAR, FLOOR + 0.17, eave - 0.185, side)
            shop.board("paint", (span[0], eave - 0.09, 0), (span[1], eave - 0.09, 0), 0.19, 0.03, step=1.0)
            shop.loft("paint", [(x, eave - 0.05, 0.026) for x in np.linspace(*span, 8)], (0, 0, 1), section(BED, crease=40), side=(0, 1, 0))
            ends = np.linspace(span[0] - 0.3 * (side < 0), span[1] + 0.3 * (side > 0), 10)
            p = np.array([[(x, eave, z) for z in (0, over)] for x in ends])
            shop.lattice("paint", p, np.broadcast_to((0, -1, 0), p.shape), np.stack([p[..., 0] + 20, p[..., 2] + 0.2], -1), shop.tone())
            shop.board("paint", (ends[0], eave + 0.07, over - 0.012), (ends[-1], eave + 0.07, over - 0.012), 0.15, 0.026, wear=0.35)
        shades = [0.45, 0.72, 0.55] if s > 0 else [0.6, 0.5, 0.86]
        for x, k in zip(WING_WINDOWS, shades):
            window(shop, side * x, 0.09, k, open_sky=False)
        tan = np.tan(PITCH)
        # It starts clear of the main roof's eave, which hangs over this one.
        gutter(shop, *sorted((side * (HALF + 0.53), side * (FAR + 0.3))), eave + 0.13, over + 0.085)
        shingle_edge(shop, ends[0], ends[-1], eave + 0.162, over + 0.075, tan, 4)
        wing_snow(shop, ends[0], ends[-1], eave + 0.17, over + 0.03, tan, 70 + s)
        # A downspout in the corner by the gable.
        x, top = side * (HALF + 0.16), side * (HALF + 0.61)
        bend = through([(top, eave + 0.1, over + 0.085), (top, eave + 0.03, over + 0.085), (top - side * 0.05, eave - 0.06, over + 0.03), (x + side * 0.05, eave - 0.31, 0.12), (x, eave - 0.42, 0.075), (x, eave - 0.5, 0.075)], 26)
        shop.loft("tin", np.concatenate([bend, [(x, 0.9, 0.075), (x, 0.42, 0.075), (x, 0.32, 0.13), (x, 0.27, 0.22)]]), (0.35 * side, 0.1, 1), rod(0.038, 14), density=60)
        for y in (2.6, 1.5):
            shop.loft("tin", [(x, y, 0.075), (x, y + 0.025, 0.075)], (1, 0, 0), rod(0.0405, 14), chart=False)
        # Deck of the roof under the snow, and the far end wall.
        back = 3.7
        p = np.array([[(x, eave + 0.15 + (over - z) * tan, z) for z in (over + 0.05, -back)] for x in (ends[0], ends[-1])])
        shop.lattice("shingle", p, np.broadcast_to(unit((0, 1, tan)), p.shape), np.stack([p[..., 0] + 20, p[..., 2] + 5], -1), chart=False)


def gutter(shop, x0, x1, y, z):
    """Half round, in ten-foot lengths, hung in straps and full of snow."""
    r = 0.058
    a = np.linspace(PI, 0, 11)
    bowl = lambda r: section([(-r * np.sin(t), r * np.cos(t)) for t in a], crease=80)
    sag = lambda x: y + 0.03 + 0.004 * np.sin(x * 1.1)
    line = lambda xs, up=0.0, out=0.0: np.stack([xs, sag(xs) + up, np.full(len(xs), z + out)], 1)
    xs = np.linspace(x0, x1, 18)
    shop.loft("tin", line(xs), (0, 0, 1), bowl(r), side=(0, 1, 0), density=60)
    shop.loft("tin", line(xs, 0, r), (0, 0, 1), rod(0.006, 8), chart=False)
    for x in np.arange(x0 + 0.9, x1 - 0.5, 3.05):
        # Each length laps the next, and the lap is soldered.
        shop.loft("tin", line(np.linspace(x, x + 0.034, 3)), (0, 0, 1), bowl(r + 0.0022), side=(0, 1, 0), tint=(0.86, 0.85, 0.83), chart=False)
    round_ = np.linspace(-0.06 * PI, 1.04 * PI, 15)
    for x in np.arange(x0 + 0.24, x1, 0.81):
        x = x + shop.r(0.03)
        # A strap comes round under it from the edge of the roof.
        facing = np.stack([0 * round_, -np.sin(round_), np.cos(round_)], 1)
        shop.loft("tin", facing * (r + 0.0045) + (x, sag(x), z), facing, plank(0.022, 0.003, 0.0008), chart=False, tint=(0.7, 0.68, 0.66), side=(1, 0, 0))
    for x, s in ((x0, -1), (x1, 1)):
        # Its ends are stopped with half a disc.
        disc = np.array([[(x, sag(x), z), (x, sag(x) - r * np.sin(t), z + r * np.cos(t))] for t in a])
        shop.lattice("tin", disc, np.broadcast_to((s, 0, 0), disc.shape), disc[..., [2, 1]], chart=False)
    # The front of it, inside, is hidden by the snow it holds.
    shop.loaf((x0 + 0.02, y + 0.03, z), (x1 - 0.02, y + 0.03, z), 1.84 * r, 0.034, ragged=0.4, step=0.05, rows=9, broken=0.04)
    shop.icicles(lambda x: np.stack([x, sag(x) - r + 0.001, 0 * x + z + 0.006], 1), x0 + 0.05, x1 - 0.05, 8, seed=9, scale=0.7)


def wing_snow(shop, x0, x1, y, z, tan, seed):
    """Lying thick on the slope, but slipped back unevenly from the eave."""
    long = 4.6
    n = 150
    xs = np.linspace(x0 - 0.04, x1 + 0.04, n)
    start = 0.17 + 0.09 * shop.wander(xs, 0.8) + 0.04 * shop.wander(xs, 0.2) + 0.25 * np.maximum(0, shop.wander(xs, 1.6)) ** 1.5
    d = np.concatenate([[0, 0.012, 0.035, 0.07, 0.12, 0.18, 0.27, 0.4, 0.6, 0.85], np.linspace(1.2, long, 16)])
    cos, sin = np.cos(PITCH), np.sin(PITCH)
    P = np.zeros((n, len(d), 3))
    deep = 0.15 + 0.02 * shop.wander(xs, 0.6)
    side = np.sqrt(np.clip(1 - (1 - np.minimum(1, np.minimum(xs - xs[0], xs[-1] - xs) / 0.16)) ** 2, 0, 1))
    for j, q in enumerate(d):
        s = start * max(0, 1 - q / 2.0) + q
        f = np.sqrt(max(0, 1 - (1 - min(1, q / 0.17)) ** 2))
        roll = 0.02 * np.sin(xs * 1.3 + q * 1.7) + 0.014 * np.sin(xs * 2.9 - q * 2.3 + 1)
        h = (deep + roll) * f * side + 0.02
        bulge = 0.035 * np.sin(np.pi * f) * (q < 0.2)
        P[:, j] = np.stack([xs, y + s * sin + h * cos - bulge * sin, z - s * cos + h * sin + bulge * cos], 1)
    shop.sheet("snow", P, up=(0, cos, sin), density=22)


# ---- the belfry ----


def belfry(shop):
    """Open on four sides under a wide hipped roof, so the bell carries."""
    z0 = 7.06
    half, sill, top = 0.9, 8.26, 9.56
    with shop.at((0, 0, z0)), shop.fine(60):
        for f in range(4):
            with shop.at((0, 0, 0), f * PI / 2):
                with shop.at((0, 0, half)):
                    clapboards(shop, -half + 0.072, half - 0.072, 6.9, sill - 0.02)
                    sheathing(shop, -half, half, 6.9, sill)
                    for s in (-1, 1):
                        shop.board("paint", (s * (half - 0.045 + 0.012), 6.9, 0), (s * (half - 0.045 + 0.012), sill, 0), 0.092, 0.027)
                    # Sill: a flat course, its moulding and a sloped cap.
                    w = half + 0.08
                    shop.board("paint", (-w, sill + 0.06, 0.056), (w, sill + 0.06, 0.056), 0.13, 0.026, ends=(False, False))
                    shop.loft("paint", [(-half, sill - 0.05, 0.02), (half, sill - 0.05, 0.02)], (0, 0, 1), section(BED, crease=40), side=(0, 1, 0), miter=((0, -1), (0, 1)), ends=(False, False))
                    p = [[(-w, sill + 0.125, 0.082), (-half + 0.2, sill + 0.17, -0.2)], [(w, sill + 0.125, 0.082), (half - 0.2, sill + 0.17, -0.2)]]
                    shop.lattice("tin", p, np.broadcast_to(unit((0, 1, 0.13)), (2, 2, 3)), [[(0, 0), (0, 0.3)], [(1.5, 0), (1.5, 0.3)]])
                    shop.loaf((-w + 0.02, sill + 0.128, 0.0), (w - 0.02, sill + 0.128, 0.0), 0.16, 0.06, ragged=0.5)
                p = half - 0.075
                # Squared posts carry the beams, which are mitred round the corners.
                shop.loft("paint", [(p, sill + 0.1, p), (p, top - 0.16, p)], (0, 0, 1), timber(0.118, 0.118, 0.006), ends=(False, False), tint=shop.tone())
                a, b = p + 0.0295, p - 0.025
                shop.board("paint", (-a, top - 0.08, p), (a, top - 0.08, p), 0.16, 0.059, ends=(False, False), miter=((0, -1), (0, 1)))
                shop.board("paint", (b, top - 0.08, p), (-b, top - 0.08, p), 0.16, 0.05, out=(0, 0, -1), ends=(False, False), miter=((0, 1), (0, -1)))
                # Sawn brackets, curved in the throat.
                for s in (-1, 1):
                    a = np.linspace(0, PI / 2, 9)
                    r = 0.2
                    curve = np.stack([s * (-p + 0.05 + r * (1 - np.cos(a))), top - 0.16 - r + r * np.sin(a), np.full(9, p)], 1)
                    shop.loft("paint", curve, (0, 0, 1), plank(0.05, 0.045, 0.004, back=True), ends=(False, False), chart=False, wear=0.2)
                # Cornice.
                reach = 1.26
                back, middle = reach - 0.026, reach - 0.013  # of the fascia
                q = np.array([[(-half, top, half - 0.02), (-back, top, back)], [(half, top, half - 0.02), (back, top, back)]])
                shop.lattice("paint", q, np.broadcast_to((0, -1, 0), q.shape), [[(0, 0.3), (0, 0.6)], [(1.6, 0.3), (1.6, 0.6)]], shop.tone())
                shop.board("paint", (-middle, top + 0.05, back), (middle, top + 0.05, back), 0.1, 0.026, ends=(False, False), miter=((0, -1), (0, 1)))
                shop.loft("green", [(-reach, top + 0.055, reach), (reach, top + 0.055, reach)], (0, 0, 1), section(CROWN, crease=40), side=(0, 1, 0), miter=((0, -1), (0, 1)), ends=(False, False), wear=0.3)
        p = [[(-half, top - 0.002, -half), (-half, top - 0.002, half)], [(half, top - 0.002, -half), (half, top - 0.002, half)]]
        shop.lattice("bead", p, np.broadcast_to((0, -1, 0), (2, 2, 3)), [[(0, 0), (0, 1.8)], [(1.8, 0), (1.8, 1.8)]], density=50)
        cap(shop, top + 0.135, 1.36)
        bell(shop, sill, top)


def cap(shop, y0, half):
    """The belfry's steep hipped roof, kicked out at the eaves."""
    apex = 1.85
    n = 13
    s = np.linspace(0, 1, n + 1)
    # Height and half-width up the slope: gentler for the first few courses.
    high = apex * (0.82 * s + 0.18 * s**2.0)
    wide = half * (1 - s) ** 1.0
    wide = half * (1 - s) * (1 + 0.16 * np.exp(-s * 7) - 0.16 * np.exp(-7) * 0)
    high, wide = np.array(high), np.array(wide * half / wide[0])
    for f in range(4):
        with shop.at((0, y0, 0), f * PI / 2):
            core = np.array([[(-wide[i], high[i] - 0.004, wide[i]), (wide[i], high[i] - 0.004, wide[i])] for i in range(n + 1)])
            up = unit((0, half, apex))
            shop.lattice("shingle", core, np.broadcast_to(up, core.shape), np.stack([core[..., 1], core[..., 0]], -1), 0.6, 0.5, chart=False)
            for i in range(n - 1):
                a = np.array([0, high[i], wide[i]])
                b = np.array([0, high[i + 1], wide[i + 1]])
                t = unit(b - a)
                up = unit(np.cross((1, 0, 0), t))
                long = np.linalg.norm(b - a) * (1.35 if i < n - 2 else 0.8)
                upper = np.interp(high[i] + t[1] * long, high, wide)
                x = -wide[i] - shop.r(0, 0.05)
                while x < wide[i]:
                    w = shop.r(0.07, 0.15)
                    l, r = max(x, -wide[i] + 0.0), min(x + w, wide[i])
                    if r - l > 0.02:
                        c = (l + r) / 2
                        # Those along a hip are cut to it.
                        room = max(0, upper - (r - l) / 2)
                        shift = np.clip(c, -room, room) - c
                        q = a + (c, 0, 0) + up * 0.009 + t * (shop.r(0.004) if i else 0.012)
                        shop.board("shingle", q, q + t * long + (shift, 0, 0) - up * 0.009, r - l - shop.r(0.002, 0.005), shop.r(0.01, 0.014), out=up, bevel=0.0015, back=i == 0,
                                   ends=(True, False), chart=False, tone=0.45, wear=shop.r(0, 1), step=9)
                    x += w
            # The starter course they lap, seen from below past the crown.
            reach = half + 0.004
            shop.loft("shingle", [(0.08 - reach, -0.007, reach - 0.08), (reach - 0.08, -0.007, reach - 0.08)], (0, 0, 1), plank(0.012, 0.16, 0.002, back=True), side=(0, 1, 0), miter=((0, -1), (0, 1)), ends=(False, False), chart=False, tint=(0.62, 0.6, 0.58))
            # Hip boards.
            p = np.array([[wide[i] + 0.012, high[i] + 0.031, wide[i] + 0.012] for i in range(n)])
            shop.loft("shingle", p, unit((1, 0.9, 1)), (np.array([(0.055, -0.02), (0.0, 0.008), (0.0, 0.008), (-0.055, -0.02)]), unit(np.array([(0.45, 1), (0.45, 1), (-0.45, 1), (-0.45, 1)]))), chart=False, tint=(0.8, 0.8, 0.8))
            eave_snow(shop, s, high, wide, (0.115, 0.1, 0.14, 0.13)[f], (0.0, 0.08, 0.2, 0.14)[f])
    # Sheet metal folded down over the four hips, and the finial through it.
    for f in range(4):
        with shop.at((0, y0 + apex, 0), f * PI / 2):
            hem, drop, neck = 0.139, -0.2, 0.035
            flat = lambda y, r: [(-r, y, r), (r, y, r)]
            shop.lattice("green", np.swapaxes([flat(drop - 0.016, hem + 0.002), flat(drop, hem)], 0, 1), np.broadcast_to((0, 0, 1), (2, 2, 3)), [[(0, 0), (0, 0.02)], [(0.34, 0), (0.34, 0.02)]], None, 0.2, chart=False)
            shop.lattice("green", np.swapaxes([flat(drop, hem), flat(0.05, neck)], 0, 1), np.broadcast_to(unit((0, hem - neck, 0.25)), (2, 2, 3)), [[(0, 0), (0, 0.28)], [(0.34, 0), (0.34, 0.28)]], None, 0.2, chart=False)
    with shop.at((0, y0 + apex + 0.02, 0)):
        shop.lathe("green", [(0.075, -0.02), (0.07, 0.03), (0.04, 0.05), (0.028, 0.08), (0.034, 0.1), (0.062, 0.125), (0.07, 0.155), (0.058, 0.19), (0.03, 0.21), (0.02, 0.24), (0.012, 0.36), (0.0, 0.42)], sides=24, crease=50)
    for f in range(4):
        with shop.at((0, y0, 0), f * PI / 2):
            shop.icicles(lambda x: np.stack([x, 0 * x - 0.004, 0 * x + half + 0.001], 1), -half * 0.92, half * 0.92, 7, seed=20 + f, long=0.12)


def eave_snow(shop, s, high, wide, deep, more):
    """Snow held in the kick of the belfry's eaves; the steep above has shed
    its own. `high` and `wide` give the roof at each s up the slope. The four
    sides are the same at the hips, where they meet."""
    n, m, lip = 80, 18, 7
    u = np.sin(np.linspace(-1, 1, n) * PI / 2 * 0.72) / np.sin(PI / 2 * 0.72)
    inside = 1 - u**6
    depth = 0.085 + (deep - 0.085 + 0.016 * shop.wander(u, 0.3)) * inside
    stop = 0.34 + (more + 0.07 * shop.wander(u, 0.34) + 0.03 * shop.wander(u, 0.13)) * inside
    over = 0.022 + 0.014 * shop.wander(u, 0.26) * inside
    line = np.concatenate([[0], np.cumsum(np.hypot(np.diff(high), np.diff(wide)))])
    rise, run = np.gradient(high, line), -np.gradient(wide, line)
    P = np.zeros((n, lip + m, 3))

    def put(j, d, h):
        """d up the slope from the eave and h off the shingles."""
        at = np.clip(d, 0, None)
        yy, ww, a, b = (np.interp(at, line, v) for v in (high, wide, rise, run))
        yy, ww = yy + np.minimum(d, 0) * a, ww - np.minimum(d, 0) * b
        P[:, j] = np.stack([u * (ww + h * a), yy + h * b, ww + h * a], 1)

    # Round the lip, from where it clings under the butts of the shingles.
    for j, a in enumerate(np.linspace(-PI / 2, PI / 2, lip, endpoint=False)):
        put(j, 0.05 - (0.05 + over) * np.cos(a), depth * 0.5 * (1 + np.sin(a)) * (0.86 + 0.14 * np.sin(a)) - 0.012 * np.cos(a))
    top = np.interp(stop, s, line)
    for j, k in enumerate(np.linspace(0, 1, m) ** 1.15):
        d = 0.05 + (top - 0.05) * k
        body = np.clip(1 - k**3, 0, 1) ** 0.6 * (1 - 0.35 * k)
        put(lip + j, d, 0.026 * (1 - k**8) - 0.006 * k**8 + (depth - 0.026) * body * (1 + 0.1 * np.sin(u * 7 + 5 * k) * inside))
    shop.sheet("snow", P, up=(0, 1, 0.8), density=40)


def bell(shop, sill, top):
    """A cast bell in an iron yoke, with the wheel that swings it."""
    y = sill + 0.56
    k = 1.12
    outer = [(0.302, 0.0), (0.318, 0.004), (0.322, 0.03), (0.3, 0.07), (0.262, 0.125), (0.226, 0.2), (0.206, 0.28), (0.194, 0.36), (0.182, 0.41), (0.15, 0.45), (0.09, 0.472), (0.035, 0.48), (0.035, 0.53)]
    inner = [(0.302, 0.0), (0.284, 0.03), (0.24, 0.12), (0.2, 0.22), (0.17, 0.36), (0.13, 0.42), (0.0, 0.44)]
    with shop.at((0, y, 0), turn=np.eye(3) * k):
        shop.lathe("bell", outer, sides=48, crease=50)
        shop.lathe("bell", inner, sides=40, crease=60, tint=(0.4, 0.38, 0.36))
        part = shop.parts["bell"][-1]
        part["n"], part["tri"] = -part["n"], part["tri"][:, ::-1]
        shop.lathe("iron", [(0.0, 0.0), (0.03, 0.008), (0.042, 0.034), (0.034, 0.064), (0.014, 0.08), (0.011, 0.38)], sides=18)
        # Yoke: an arch of iron with a gudgeon each side, on two A-stands.
        a = np.linspace(-1, 1, 15)
        arch = np.stack([a * 0.4, 0.5 - 0.06 * a**2 + 0.02 * np.cos(a * 3), 0 * a], 1)
        shop.loft("iron", arch, (0, 0, 1), plank(0.055, 0.05, 0.008, back=True), chart=False)
        for s in (-1, 1):
            shop.loft("iron", [(s * 0.38, 0.45, 0), (s * 0.5, 0.45, 0)], (0, 0, 1), rod(0.018, 12), chart=False)
            for g in (-1, 1):
                shop.board("iron", (s * 0.46, -0.32, g * 0.24), (s * 0.46, 0.47, g * 0.02), 0.05, 0.02, out=(s, 0, 0), chart=False, back=True)
        ring = np.linspace(0, TURN, 41)
        w = np.stack([np.full(41, 0.545), 0.45 + 0.27 * np.cos(ring), 0.27 * np.sin(ring)], 1)
        shop.loft("iron", w, (1, 0, 0), rod(0.012, 8), ends=(False, False), chart=False)
        for i in range(6):
            q = i * PI / 3
            shop.loft("iron", [(0.545, 0.45, 0), (0.545, 0.45 + 0.27 * np.cos(q), 0.27 * np.sin(q))], (1, 0, 0), rod(0.008, 6), chart=False)
    shop.lattice("deck", [[(-0.8, sill + 0.16, -0.8), (-0.8, sill + 0.16, 0.8)], [(0.8, sill + 0.16, -0.8), (0.8, sill + 0.16, 0.8)]], np.broadcast_to((0, 1, 0), (2, 2, 3)), [[(0, 0.05), (0, 0.35)], [(1.4, 0.05), (1.4, 0.35)]], density=40)


# ---- the chimney ----


def chimney(shop):
    """The boiler's stack, warm enough to have kept its own top clear."""
    x, z, w, d = -8.1, 9.1, 0.86, 0.645
    with shop.at((x, 0, z)):
        def ring(y0, y1, w, d, **more):
            for f in range(4):
                a, b = (w, d) if f % 2 == 0 else (d, w)
                with shop.at((0, 0, 0), f * PI / 2):
                    ys = np.linspace(y0, y1, max(2, int((y1 - y0) / 0.07)))
                    p = np.array([[(x, y, b / 2) for y in ys] for x in np.linspace(-a / 2, a / 2, 13)])
                    uv = np.stack([p[..., 0] + 3 + 0.11 * f, p[..., 1]], -1)
                    # Sixty winters of coal smoke, washed down in streaks.
                    runs = murmur(p * (1, 0.22, 1) + 7 * f, 0.1, 6)
                    soot = 0.72 * np.exp(-np.maximum(0, 7.0 - p[..., 1]) / (0.25 + 0.6 * runs)) + 0.2 * murmur(p + 3 * f, 0.3, 7)
                    shop.lattice("brick", p, np.broadcast_to((0, 0, 1), p.shape), uv, (1 - soot)[..., None] * (1.0, 0.97, 0.95), **more)

        def ledge(y, w0, d0, w1, d1, up):
            for f in range(4):
                a0, b0, a1, b1 = (w0, d0, w1, d1) if f % 2 == 0 else (d0, w0, d1, w1)
                with shop.at((0, 0, 0), f * PI / 2):
                    p = np.array([[(-a0 / 2, y, b0 / 2), (-a1 / 2, y, b1 / 2)], [(a0 / 2, y, b0 / 2), (a1 / 2, y, b1 / 2)]])
                    shop.lattice("brick", p, np.broadcast_to((0, up, 0), p.shape), np.stack([p[..., 0] + 3, p[..., 2] * 0.6 + 0.02], -1), 0.4, chart=False)

        c = 0.0775
        base = 6.72
        ring(4.2, base, w, d)
        sizes = [(w + 0.05, d + 0.05), (w + 0.11, d + 0.11), (w + 0.11, d + 0.11), (w + 0.04, d + 0.04)]
        y, (pw, pd) = base, (w, d)
        for sw, sd in sizes:
            ledge(y, pw, pd, sw, sd, -1 if sw > pw else 1)
            ring(y, y + c, sw, sd)
            y, pw, pd = y + c, sw, sd
        # A weathered wash of mortar, two clay flues and old soot.
        wash = np.array([[(np.cos(a) * r * (pw / 2) * m, y + h, np.sin(a) * r * (pd / 2) * m) for r, h in ((1.0, 0), (0.62, 0.05), (0.3, 0.055))] for a in np.linspace(0, TURN, 33) for m in [1 / max(abs(np.cos(a)), abs(np.sin(a)))]])
        shop.sheet("mortar", wash, chart=False)
        for s in (-1, 1):
            r = 0.1
            tile = [(r * 1.18, 0.02), (r * 1.18, 0.05), (r, 0.07), (r, 0.24), (r * 1.1, 0.26), (r * 1.1, 0.29), (r * 0.84, 0.29), (r * 0.82, 0.08)]
            with shop.at((s * 0.2, y, 0)):
                shop.lathe("clay", tile, sides=26, crease=30)
        shop.loaf((-pw / 2 + 0.03, y - 0.002, pd / 2 - 0.05), (pw / 2 - 0.03, y - 0.002, pd / 2 - 0.05), 0.1, 0.035, ragged=0.6)
        shop.loaf((pw / 2 - 0.05, y - 0.002, -pd / 2 + 0.05), (pw / 2 - 0.05, y - 0.002, pd / 2 - 0.05), 0.09, 0.03, out=(1, 0, 0), ragged=0.6)
        # Lead flashing: an apron in front, and stepped up the sides with the
        # courses of brick.
        slope = np.tan(PITCH)
        at = 3.36 + 0.17 + (z - (WING - 0.44)) * slope
        # Snow has settled against it, and thawed back a little from its sides.
        on = lambda k: at + 0.132 + k * slope
        shop.loaf((-w / 2 - 0.12, on(-d / 2 - 0.03), -d / 2 - 0.035), (w / 2 + 0.1, on(-d / 2 - 0.03), -d / 2 - 0.035), 0.2, 0.075, ragged=0.5, taper=0.2, broken=0.05)
        for s in (-1, 1):
            shop.loaf((s * (w / 2 + 0.05), on(-d / 2 - 0.08), -d / 2 - 0.08), (s * (w / 2 + 0.05), on(d / 2), d / 2), 0.16, 0.05, out=(1, 0, 0), ragged=0.6, taper=0.12, broken=0.05)
        lead = lambda: np.array([0.36, 0.38, 0.41]) * (1 - shop.r(0, 0.25))
        with shop.at((0, at, 0), PI):
            top = 0.3 - d / 2 * slope
            for x0, x1, thick, low in ((-w / 2 - 0.006, 0.11, 0.004, 0.0), (0.06, w / 2 + 0.006, 0.006, 0.012)):
                shop.board("tin", (x0, top - 0.15 - low, d / 2), (x1, top - 0.15 - low, d / 2), 0.3, thick, bevel=0.0015, chart=False, tint=lead(), step=0.1, warp=0.0015)
        for s in (-1, 1):
            with shop.at((0, at, 0), s * PI / 2):
                for i in range(6):
                    x = (i - 2.5) * d / 6
                    top = np.ceil((-s * x * slope + 0.24) / c) * c
                    shop.board("tin", (x, top - 0.45, w / 2), (x, top, w / 2), d / 6 + 0.012, 0.003 + 0.0015 * (i % 2), bevel=0.0012, chart=False, tint=lead())


# ---- the fence ----


def fence(shop):
    """Two rough-sawn rails nailed to cedar posts, with the gate the sleigh
    came in by. yard.js keeps the player inside it."""
    r = shop.r
    shop.density = 70

    def post(x, z):
        a = np.linspace(0, TURN, 15)
        ph = r(3)
        shape = 0.072 * (1 + 0.05 * np.sin(2 * a + ph) + 0.035 * np.sin(5 * a + 2 * ph))
        at = np.stack([shape * np.cos(-a), shape * np.sin(-a)], 1)
        at[-1] = at[0]
        n = unit(np.stack([np.cos(-a), np.sin(-a)], 1))
        lean = np.array([r(0.02), 0, r(0.02)])
        ys = np.linspace(-0.2, 1.2 + r(0.02), 8)
        path = np.stack([x + lean[0] * ys, ys, z + lean[2] * ys], 1)
        shop.loft("rail", path, (0, 0, -1), (at, n), ends=(False, True), scale=1 + 0.05 * np.sin(ys * 4 + ph) - 0.05 * ys, tint=shop.tone(0.25), wear=r(0, 1), side=(1, 0, 0), round=True)
        cap = path[-1]
        shop.dollop((cap[0], cap[1] - 0.004, cap[2]), 0.074, r(0.055, 0.095))

    def rail(a, b, out, w):
        a, b = np.asarray(a, float), np.asarray(b, float)
        a, b = a + (0, r(0.012), 0), b + (0, r(0.012), 0)
        shop.board("rail", a, b, w, 0.036, out=out, bevel=0.004, back=True, tone=0.3, warp=0.004, step=0.2, wear=r(0, 1))
        d = unit(b - a)
        long = np.linalg.norm(b - a)
        at, mid = 0.02, np.asarray(out, float) * 0.018 + (0, w / 2 - 0.002, 0)
        while at < long - 0.3:
            run = min(r(0.5, 1.5), long - 0.02 - at)
            shop.loaf(a + d * at + mid, a + d * (at + run) + mid, 0.044, r(0.03, 0.05), out=out, ragged=0.5, step=0.03, rows=11, sink=0.0012)
            at += run + r(0.03, 0.14)

    xs = [i * 1.74 for i in range(-3, 4)]
    for i, x in enumerate(xs):
        post(x, -5.35)
        if i == 6:
            continue
        for y in (0.57, 0.97):
            rail((x + 0.008, y, -5.275), (x + 1.732, y, -5.275), (0, 0, 1), r(0.112, 0.128))
        for s in (-1, 1):
            z = x + 1.74
            post(s * 5.22, z)
            if s < 0 and i == 2:
                gate(shop, -5.2, z - 0.87)
                continue
            for y in (0.59, 0.98):
                # At the back corners it butts against the rail that crosses it.
                rail((s * 5.145, y, z - (1.758 if i == 0 else 1.732)), (s * 5.145, y, z - 0.008), (-s, 0, 0), r(0.115, 0.132))


def gate(shop, x, z):
    r = shop.r
    with shop.at((x, 0, z), PI / 2):
        for y in (0.36, 0.52, 0.69, 0.88, 1.09):
            shop.board("rail", (-0.775, y + r(0.004), 0), (0.775, y + r(0.004), 0), 0.088, 0.024, back=True, tone=0.3, step=0.25, wear=r(0, 1), warp=0.002)
        for s in (-1, 1):
            shop.board("rail", (s * 0.72, 0.28, 0.024), (s * 0.72, 1.16, 0.024), 0.098, 0.03, back=True, tone=0.3, wear=r(0, 1))
        shop.board("rail", (-0.68, 0.33, 0.024), (0.66, 1.08, 0.024), 0.085, 0.028, back=True, tone=0.3, wear=r(0, 1), step=0.25)
        shop.loaf((-0.74, 1.133, 0.012), (0.7, 1.133, 0.012), 0.034, 0.036, ragged=0.5, sink=0.0012)
        for y in (0.52, 1.09):
            shop.board("iron", (-0.78, y, 0.055), (-0.42, y, 0.055), 0.036, 0.005, bevel=0.0015, back=True, chart=False)
            shop.loft("iron", [(-0.79, y - 0.045, 0.05), (-0.79, y + 0.045, 0.05)], (0, 0, 1), rod(0.013, 10), chart=False)
        shop.board("iron", (0.6, 0.88, 0.055), (0.83, 0.88, 0.055), 0.026, 0.01, back=True, chart=False)


# ---- snow against the walls ----


def banks(shop):
    """Drifted against the foundations, thinning to nothing at the ends."""
    for x, z, w, d in ((-9.4, WING, 8.7, 1.5), (9.4, WING, 8.7, 1.5)):
        n, m = 110, 20
        xs, q = np.linspace(-w / 2, w / 2, n), np.linspace(0, 1, m) ** 1.3 * d
        end = np.clip((w / 2 - np.abs(xs)) / 0.8, 0, 1)
        end = end * end * (3 - 2 * end)
        end = np.where(np.sign(x) * xs < 0, 1.0, end)
        lap = 0.34 + 0.07 * shop.wander(xs, 0.9) + 0.03 * shop.wander(xs, 0.3)
        reach = 0.5 + 0.14 * shop.wander(xs, 1.1)
        P = np.zeros((n, m, 3))
        for j, o in enumerate(q):
            y = -0.2 + (lap + 0.2) * end * np.exp(-((o / reach) ** 1.5)) + 0.01 * np.sin(xs * 4.3 + o * 7)
            P[:, j] = np.stack([x + xs, y, np.full(n, z + 0.03 - o)], 1)
        shop.sheet("snow", P, density=26)


def murmur(p, size, seed=0):
    """Smooth noise through space, 0 to 1."""
    q = np.asarray(p) / size + 31.7 * seed
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = 0
    for c in range(8):
        d = np.array([c & 1, c >> 1 & 1, c >> 2])
        k = i + d
        h = (k[..., 0] * 73856093 ^ k[..., 1] * 19349663 ^ k[..., 2] * 83492791 ^ (seed * 7919)) & 0xFFFFFF
        h = (h * 1103515245 + 12345 >> 7) & 0xFFFF
        total = total + h / 65535 * np.prod(np.where(d, f, 1 - f), -1)
    return total


def weathered(shop):
    """Sixty winters: paint gone where the wet sits, grime where it splashes."""
    for part in shop.parts["paint"] + shop.parts["lap"]:
        p, n, c = part["p"], part["n"], part["c"]
        x, y = np.abs(p[..., 0]), p[..., 1]
        # It lets go in patches, with sound paint between them.
        zone = 0.6 * murmur(p * (1, 2.2, 1), 1.3, 1) + 0.4 * murmur(p * (1, 3, 1), 0.4, 2)
        patch = np.clip((zone - 0.5) / 0.24, 0, 1)
        wear = 0.9 * patch * patch * (3 - 2 * patch) + (0.25 + 0.6 * murmur(p, 0.6, 8)) * np.exp(-np.maximum(0, y - 0.45) / 0.35) + 0.4 * np.clip(n[..., 1], 0, 1)
        # Dry and sound under the porch roof.
        dry = (x < 2.9) & (p[..., 2] > 3.6) & (y < 3.4) & (y > FLOOR)
        wear = wear * np.where(dry, 0.45, 1)
        c[..., 3] = np.clip(c[..., 3] * 0.6 + wear, 0, 1)
        grime = 0.13 * np.exp(-np.maximum(0, y - 0.5) / 0.3) + 0.1 * murmur(p * (1, 0.35, 1), 0.7, 3) + 0.06 * murmur(p, 0.16, 4)
        # Runs below the sills.
        for w, _ in [*WINDOWS, *((k, 0) for k in WING_WINDOWS)]:
            below = np.exp(-np.maximum(0, SILL - 0.05 - y) / 0.22) * (y < SILL - 0.05)
            grime += 0.2 * below * (np.abs(x - abs(w)) < 0.78) * murmur(p * (1, 0.12, 1), 0.05, 5)
        c[..., :3] *= (1 - grime[..., None] * np.array([1.0, 1.08, 1.3]))
    # The piers under the porch are splashed with mud and never see the sun.
    for part in shop.parts["brick"]:
        low = part["p"][..., 1] < FLOOR
        part["c"][low, :3] *= (0.5, 0.56, 0.6)


def build(shop):
    with shop.named("gable"):
        gable(shop)
    with shop.named("porch"):
        porch(shop)
    for s in (-1, 1):
        with shop.named("wing"):
            wing(shop, s)
    with shop.named("belfry"):
        belfry(shop)
    with shop.named("chimney"):
        chimney(shop)
    with shop.named("fence"):
        fence(shop)
    with shop.named("banks"):
        banks(shop)
    with shop.named("sleigh"):
        sleigh.cutter(shop)
    weathered(shop)
    return shop
