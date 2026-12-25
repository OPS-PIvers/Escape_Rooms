"""Olsen's cutter: steamed runners under a slatted ash body, painted once and
left out in most weathers since.

What rides on it (blanket, tin, mail, lantern and handbell) is made live in
assets/js/lesson/sleigh.js, which places it by the same measurements: the top
of the floor is at 0.4035 and the sides stand at z = -0.32 and 0.32.
"""

import numpy as np

from joinery import rod, unit

PI = np.pi
PLACE, YAW = (0.22, -0.036, 0.0), 0.105  # its runners have settled into the snow
SIDE = 0.32
FLOOR = 0.4035
LEAN = np.array([-np.sin(0.208), np.cos(0.208), 0])  # of the back
AHEAD = np.array([np.cos(0.208), np.sin(0.208), 0])


def bar(w, t, b=0.004):
    """A squared bar eased along all four edges."""
    x, y = w / 2, t / 2
    p = [(x, b - y), (x, y - b), (x - b, y), (b - x, y), (-x, y - b), (-x, b - y), (b - x, -y), (x - b, -y), (x, b - y)]
    n = [(1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0), (0, -1), (0, -1), (1, 0)]
    return np.array(p, float), np.array(n, float)


def bezier(a, b, c, d, n):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d))
    return (1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t**3 * d


def through(points, n):
    """A smooth line through a few points."""
    p = np.asarray(points, float)
    p = np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    far = np.linspace(0, len(points) - 1 - 1e-9, n)
    i, t = far.astype(int), (far % 1)[:, None]
    a, b, c, d = (p[i + k] for k in range(4))
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)


def flat(path, z):
    return np.concatenate([path, np.full((len(path), 1), z)], 1)


def bolt(shop, at, out, r=0.0085, finish="iron"):
    """The domed head of a carriage bolt."""
    y = unit(out)
    x = unit(np.cross(y, (0.3, 0.2, 1.0)))
    with shop.at(at, turn=np.stack([x, y, np.cross(x, y)], 1)):
        shop.lathe(finish, [(r, -0.001), (r * 0.96, r * 0.16), (r * 0.7, r * 0.42), (r * 0.3, r * 0.55), (0.0, r * 0.58)], sides=12, crease=60)


ARM = [(-0.961, 1.011), (-0.858, 1.03), (-0.609, 0.816), (-0.299, 0.707), (0.2, 0.69), (0.61, 0.672), (0.746, 0.606), (0.759, 0.43)]
KNEES = (-0.62, 0.02, 0.62)


def runner(shop, z, out):
    base = np.stack([np.linspace(-0.91, 0.55, 8), np.full(8, 0.049)], 1)
    rise = bezier((0.67, 0.049), (1.3075, 0.049), (1.295, 0.5755), (1.0425, 0.5755), 30)
    curl = bezier((1.0425, 0.5755), (0.93, 0.577), (0.875, 0.5), (0.935, 0.436), 14)[1:]
    path = np.concatenate([base, rise, curl])
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    thin = np.interp(run / run[-1], [0, 0.6, 0.86, 1], [1, 1, 0.86, 0.62])
    # Boots and brush have scoured it low down.
    worn = np.interp(path[:, 1], [0.05, 0.2, 0.6], [0.55, 0.28, 0.2])
    shop.loft("coach", flat(path, z), (0, 0, 1), bar(0.064, 0.042, 0.006), scale=np.stack([thin, 0 * thin + 1], 1), wear=worn, tint=shop.tone(0.05))
    # The iron shoe it slides on, turned up round the bow.
    along = unit(np.gradient(path, axis=0))
    under = path + np.stack([along[:, 1], -along[:, 0]], 1) * (0.032 * thin + 0.0025)[:, None]
    under = under[: len(base) + 23]
    under[0] += (0.004, 0)
    # It is hammered out thin where it ends.
    k = np.arange(len(under))[::-1]
    shop.loft("iron", flat(under, z), (0, 0, 1), bar(0.006, 0.046, 0.0015), scale=np.stack([np.interp(k, [0, 7], [0.25, 1]), np.interp(k, [0, 1, 4], [0.55, 0.82, 1])], 1), chart=False)
    for x in KNEES:
        # A knee stepped into the runner, strapped and stayed fore and aft.
        shop.loft("coach", [(x, 0.076, z), (x, 0.17, z), (x, 0.262, z)], (0, 0, 1), bar(0.066, 0.05, 0.005), scale=[[1.25, 1], [0.94, 1], [1.12, 1]], ends=(False, False), wear=0.4, tint=shop.tone(0.08))
        shop.loft("iron", [(x, 0.076, z), (x, 0.1, z)], (0, 0, 1), bar(0.086, 0.056, 0.0015), chart=False)
        for s in (-1, 1):
            stay = through([(x + 0.17 * s, 0.083, z), (x + 0.105 * s, 0.108, z), (x + 0.052 * s, 0.18, z), (x + 0.036 * s, 0.262, z)], 12)
            shop.loft("iron", stay, (0, 0, 1), rod(0.0065, 8), chart=False)
        for y in (0.088, 0.215):
            bolt(shop, (x, y, z + out * (0.0282 if y < 0.1 else 0.0252)), (0, 0, out))
    # Snow it has ploughed up and carried along.
    # It lies deepest against the back of each knee and thins out forward of it.
    for knee, long in zip(KNEES, (0.22, 0.47, 0.42)):
        drift(shop, knee - 0.047, long * shop.r(0.8, 1), z)


def drift(shop, x, long, z):
    """Snow along the top of a runner, from a knee back to nothing. The
    runner is 42 mm wide and its top is at 0.076."""
    s = np.linspace(0, 1, 46)
    q = np.linspace(-1, 1, 15)
    xs = x - long * s
    ragged = shop.wander(xs, 0.05)
    high = 0.034 * (1 - s) ** 1.3 * (1 + 0.3 * ragged) + 0.011 * np.clip((1 - s) / 0.25, 0, 1) * (1 + 0.5 * shop.wander(xs, 0.03))
    high = np.maximum(high, 0) * np.clip((1 - s) / 0.05, 0, 1) ** 0.5
    # Whole to begin with, then broken up, and rounded off at the end.
    broken = [np.clip(0.55 * s**1.5 * (0.5 + shop.wander(xs, 0.028)), 0, 0.7) + (1 - np.sqrt(np.clip(1 - ((s - 0.9) / 0.1).clip(0, 1) ** 2, 0, 1))) * 0.3 for _ in (0, 1)]
    P = np.zeros((46, 15, 3))
    for i in range(46):
        # Its edges are broken back from the runner's by whole crumbs.
        left, right = (0.02 * (1 - broken[k][i]) for k in (0, 1))
        across = np.where(q < 0, q * left, q * right)
        P[i] = np.stack([np.full(15, xs[i]), 0.0748 + high[i] * (1 - np.abs(q) ** 3.2) ** 0.6 + 0.0014 * (1 - np.abs(q)), z + across], 1)
    shop.sheet("snow", P, density=60)


def side(shop, z, out):
    shop.loft("coach", [(x, 0.306, z) for x in np.linspace(-0.9, 0.9, 7)], (0, 0, 1), bar(0.1, 0.06, 0.006), wear=0.3, tint=shop.tone(0.06))
    arm = through(ARM, 58)
    shop.loft("coach", flat(arm, z), (0, 0, 1), rod(0.027, 16, 0.92), wear=np.interp(arm[:, 0], [-0.9, -0.7, 0.5, 0.7], [0.55, 0.25, 0.25, 0.6]), tint=shop.tone(0.05), round=True)
    level = lambda x: np.interp(x, arm[12:46, 0], arm[12:46, 1])
    for x in (-0.26, 0.62):
        shop.loft("coach", [(x, 0.35, z), (x, 0.52, z), (x, level(x) - 0.012, z)], (0, 0, 1), bar(0.044, 0.042, 0.005), ends=(False, False), wear=0.35, tint=shop.tone(0.06))
        bolt(shop, (x, 0.4, z + out * 0.0212), (0, 0, out))
    # One long rail let into the posts, and spindles up to the arm.
    shop.loft("slat", [(x, 0.545, z) for x in np.linspace(-0.846, 0.6, 6)], (0, 0, out), bar(0.078, 0.028, 0.004), ends=(False, True), tint=shop.tone(0.12))
    for x in (-0.68, -0.54, -0.4, -0.12, 0.02, 0.16, 0.3, 0.44):
        top = level(x) - 0.015
        ys = np.linspace(0.58, top, 9)
        q = (ys - 0.58) / (top - 0.58)
        shop.loft("slat", [(x, y, z) for y in ys], (0, 0, 1), rod(0.0095, 10), ends=(False, False), scale=0.72 + 0.5 * np.sin(PI * q) ** 1.5, tint=shop.tone(0.16), chart=False, round=True)
    # The post that carries the back.
    foot = np.array([-0.802, 0.32, z])
    shop.loft("coach", [foot + LEAN * t for t in (0, 0.24, 0.48, 0.7)], (0, 0, 1), bar(0.044, 0.044, 0.005), ends=(False, True), wear=0.3, tint=shop.tone(0.06))
    # A bent stay holds the bow off the body.
    stay = through([(0.86, 0.31, z), (0.94, 0.33, z), (1.0, 0.41, z), (1.04, 0.545, z)], 14)
    shop.loft("iron", stay, (0, 0, 1), rod(0.0085, 10), chart=False)


def cutter(shop):
    with shop.at(PLACE, YAW), shop.fine(120):
        for s in (-1, 1):
            runner(shop, s * SIDE, s)
            side(shop, s * SIDE, s)
        for x in KNEES:
            shop.board("coach", (x, 0.331, -0.29), (x, 0.331, 0.29), 0.05, 0.05, out=(1, 0, 0), wear=0.3, chart=False)
        # The floor, nailed to the bolsters. Boots have greyed the middle.
        for j in range(8):
            z = (j - 3.5) * 0.1045
            shop.board("slat", (-0.862 + shop.r(0.004), FLOOR - 0.024, z), (0.862 + shop.r(0.004), FLOOR - 0.024, z), 0.1015, 0.024, out=(0, 1, 0), bevel=0.0035, tone=0.24, step=0.25)
            for x in KNEES:
                for d in (-0.028, 0.028):
                    bolt(shop, (x + shop.r(0.004), FLOOR + 0.0002, z + d), (0, 1, 0), 0.0042)
        for s in (-1, 1):
            shop.board("coach", (-0.864, 0.379, s * 0.4168), (0.864, 0.379, s * 0.4168), 0.047, 0.014, out=(0, 0, s), back=True, wear=0.5, step=0.3)
        # The back: five slats on the face of the posts, under a shaped crest.
        for j in range(5):
            c = np.array([-0.802, 0.32, 0]) + LEAN * (0.128 + 0.112 * j) + AHEAD * 0.0225
            shop.board("slat", c - (0, 0, 0.352), c + (0, 0, 0.352), 0.098, 0.017, out=AHEAD, bevel=0.0035, back=True, tone=0.24, side=np.cross(AHEAD, (0, 0, 1)), step=0.2)
            for s in (-1, 1):
                bolt(shop, c + AHEAD * 0.017 + (0, 0, s * SIDE), AHEAD, 0.007)
        zs = np.linspace(-0.4, 0.4, 41)
        bow = np.cos(PI * zs / 0.8) ** 2
        ends = 1 - 0.4 * np.abs(zs / 0.4) ** 9
        tall = (0.092 + 0.05 * bow) * ends
        c = np.array([-0.802, 0.32, 0]) + LEAN * 0.672 + AHEAD * 0.012
        path = c + LEAN * (tall / 2 + 0.006 * np.abs(zs[:, None] / 0.4).T[0] ** 9)[:, None] + np.stack([0 * zs, 0 * zs, zs], 1)
        shop.loft("coach", path, AHEAD, bar(0.1, 0.034, 0.008), scale=np.stack([tall / 0.1, np.ones(41)], 1), wear=0.3, tint=shop.tone(0.04))
        # The toe board and, across the bow, the bar the horse is hitched to.
        shop.board("slat", (0.712, 0.478, -0.298), (0.712, 0.478, 0.298), 0.118, 0.024, out=(1, 0, 0), back=True, tone=0.15)
        shop.loft("slat", [(1.047, 0.541, z) for z in np.linspace(-0.4, 0.4, 5)], (1, 0, 0), bar(0.046, 0.046, 0.007), tint=(0.8, 0.76, 0.72))
        for s in (-1, 1):
            shop.loft("iron", [(1.047, 0.541, s * 0.372), (1.047, 0.541, s * 0.404)], (1, 0, 0), bar(0.052, 0.052, 0.004), chart=False)
            # Eyes for the traces, tied off on the bar while the horse is out.
            ring = np.linspace(0, 2 * PI, 19)
            eye = np.stack([1.085 + 0.018 * np.cos(ring), 0.541 + 0.018 * np.sin(ring), np.full(19, s * 0.2)], 1)
            shop.loft("iron", eye, (0, 0, 1), rod(0.004, 8), ends=(False, False), chart=False)
        # Staples that hold the bell hook to its post.
        for y in (0.45, 0.62):
            shop.loft("iron", [(0.647, y, 0.294), (0.647, y + 0.022, 0.294)], (0, 0, 1), bar(0.034, 0.034, 0.005), chart=False)
        # What is left of the snow lies on the crown of it, where it is level.
        shop.loaf(path[16] + LEAN * (tall[16] / 2 + 0.004), path[23] + LEAN * (tall[23] / 2 + 0.004), 0.026, 0.014, out=AHEAD, ragged=0.8, taper=0.05)
