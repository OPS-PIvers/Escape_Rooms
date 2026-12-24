"""Panelled exit, illuminated passage and the objects by the door."""

from room import ON_WALL, WALL, ledgers, sconce, trim
from studio import (
    R,
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cos,
    cyl,
    dark,
    ebony,
    flame,
    front,
    gold,
    green,
    group,
    hide,
    ink,
    iron,
    item,
    ivory,
    lathe,
    leaf,
    light,
    material,
    mesh,
    paper,
    pi,
    ring,
    rng,
    sin,
    steel,
    tau,
    text,
    tube,
    wood,
    up_close,
)


def aperture(sign="EXIT", plate=0.536, size=0.108, face="Serif-Bold", spacing=1.6, reveal=ebony):
    # Modelled against the +Y wall; this group puts the wall foot at the origin.
    with group((0, -WALL, 0)):
        for side in [-1, 1]:
            x = side * 0.703
            box(x, 3.143, 1.321, 0.16, 0.291, 2.642, ebony, 0.011)
            box(x, 2.991, 1.32, 0.182, 0.061, 2.64, flame, 0.009)
            box(side * 0.647, 2.953, 1.32, 0.023, 0.026, 2.64, brass, 0.004)
            for i in [-1, 0, 1]:
                box(x + side * (0.021 + i * 0.023), 2.954, 1.32, 0.012, 0.024, 2.64, ebony)
            for z, h in [(0.167, 0.322), (2.45, 0.252)]:
                box(x, 2.949, z, 0.22, 0.108, h, wood, 0.011)
                box(x, 2.897, z + h * 0.38, 0.236, 0.02, 0.013, brass)
        for z, w, h, d, m in [
            (2.461, 1.67, 0.089, 0.315, wood),
            (2.538, 1.745, 0.076, 0.35, ebony),
            (2.627, 1.696, 0.135, 0.32, flame),
            (2.709, 1.817, 0.041, 0.395, brass),
            (2.786, 1.891, 0.124, 0.438, ebony),
            (2.867, 1.981, 0.043, 0.515, wood),
        ]:
            box(0, 3.104, z, w, d, h, m, 0.009)
        box(0, 3.217, 2.976, 1.645, 0.207, 0.211, wood)
        box(0, 2.921, 2.62, plate, 0.041, 0.14, ebony)
        trim(0, 2.896, 2.62, plate - 0.027, 0.131, 0.009, 0.017, gold)
        text(sign, 0, 2.882, 2.619, size, ivory, face, spacing=spacing)
        for z in [0.269, 1.218, 2.219]:
            cyl(-0.616, 3.038, z, 0.017, 0.205, brass)
        box(0, 3.071, 0.011, 1.31, 0.272, 0.022, aged)
        # Recessed reveal around the jamb.
        for side in [-1, 1]:
            box(side * 0.667, 3.23, 1.219, 0.094, 0.279, 2.445, reveal)
        box(0, 3.22, 2.506, 1.447, 0.305, 0.183, reveal)
        box(0, 3.22, -0.01, 1.35, 0.252, 0.045, ebony)
        # Light leaking under the closed door.
        light((0, 2.971, 0.043), 1.45, "ffb563", 0.973, (0, 2.42, 0.005), 0.018)


def office_door(sign="PRIVATE", wired=True):
    # Modelled against the +Y wall; this group puts the wall foot at the origin.
    # sign=None leaves the glass bare, as it is on the inside of an office.
    with group((0, -WALL, 0)):
        # Front plane of the door slab is y=3.041.
        box(0, 3.084, 1.219, 1.237, 0.086, 2.389, flame, 0.005)
        for x in [-0.257, 0.257]:
            for z, h in [(0.54, 0.777), (1.242, 0.525)]:
                trim(x, 3.027, z, 0.474, h, 0.038, 0.051, ebony)
                trim(x, 2.999, z, 0.445, h - 0.04, 0.012, 0.019, wood)
                box(x, 3.017, z, 0.382, 0.056, h - 0.118, flame, 0.015)
                trim(x, 2.992, z, 0.361, h - 0.135, 0.005, 0.007, aged)
        frosted = material("Frosted amber", "dbb684", 0.38, emit=("ffcf89", 1.25), micro=295)
        trim(0, 3.013, 1.958, 1.042, 0.766, 0.053, 0.046, ebony)
        trim(0, 2.997, 1.958, 0.981, 0.699, 0.014, 0.025, brass)
        box(0, 3.032, 1.958, 0.954, 0.039, 0.662, frosted)
        # Wires leading the glass, unless the shader draws its ribs.
        for j in range(29 if wired else 0):
            x = (j - 14) * 0.032
            box(x, 3.011, 1.958, 0.0018, 0.004, 0.65, aged, 0)
        for s in [-1, 1]:
            box(s * 0.362, 3, 1.958, 0.009, 0.01, 0.662, bronze)
            box(0, 3, 1.958 + 0.228 * s, 0.961, 0.012, 0.01, bronze)
        if sign:
            box(0, 2.996, 1.958, 0.634, 0.023, 0.184, ebony, 0.005)
            trim(0, 2.981, 1.958, 0.61, 0.16, 0.006, 0.009, brass)
            text(sign, 0, 2.974, 1.957, 0.098, leaf, "Serif-Bold", spacing=1.27)
        for z in [0.092, 1.519, 2.364]:
            box(0, 3.036, z, 1.047, 0.015, 0.008, brass)
        box(0.533, 3.017, 1.033, 0.112, 0.048, 0.308, ebony, 0.007)
        box(0.533, 2.994, 1.033, 0.094, 0.018, 0.292, brass, 0.006)
        cyl(0.533, 2.979, 0.976, 0.023, 0.023, aged, front)
        cyl(0.533, 2.964, 0.98, 0.008, 0.011, dark, front)
        box(0.533, 2.959, 0.968, 0.009, 0.01, 0.018, dark)
        cyl(0.533, 2.974, 1.101, 0.039, 0.044, aged, front)
        cyl(0.533, 2.948, 1.101, 0.019, 0.068, brass, front)
        ball(0.533, 2.91, 1.101, 0.048, 0.039, 0.048, brass, n=36)


def scarf():
    """A long wool muffler folded over a peg, its two tails hanging unevenly."""
    wool = material("Muffler felt", "4a2222", 0.9, micro=450, velvet=0.5)
    band = material("Muffler felt, band", "b9a57c", 0.9, velvet=0.4)
    for tail, (reach, turn, shift) in enumerate(((0.86, 0.25, 0.0), (0.68, -0.2, 0.035))):
        with group((shift, -0.02 - 0.026 * tail, 0), rot=(0, 0, turn)):
            rows, cols = 40, 28
            pts = []
            for r in range(rows + 1):
                t = r / rows
                # Bunched where it crosses the peg, opening as it falls.
                w = 0.05 + 0.095 * min(1, t * 2.2) ** 0.7
                for c in range(cols + 1):
                    u = c / cols * 2 - 1
                    fold = (0.019 * cos(u * 6.6 + 0.6 * tail + 0.7 * t) + 0.007 * sin(u * 12.5 + 3 * t)) * (1 - 0.3 * t)
                    pts.append((u * w + 0.012 * sin(t * 5), -fold - 0.012 * sin(t * 3.1) + (0.02 * (1 - t * 12) if t < 0.08 else 0),
                                0.028 - 0.05 * u * u * max(0, 1 - 6 * t) - t * reach))
            faces = {False: [], True: []}
            for r in range(rows):
                stripe = r in (rows - 6, rows - 5, rows - 9, rows - 8)
                for c in range(cols):
                    k = r * (cols + 1) + c
                    faces[stripe].append((k, k + cols + 1, k + cols + 2, k + 1))
            mesh("Muffler", pts, faces[False], wool, True)
            mesh("Muffler band", pts, faces[True], band, True)
            for x, y, z in pts[-cols - 1 :]:
                bar((x, y, z + 0.004), (x + R(-0.006, 0.006), y + R(-0.004, 0.004), z - R(0.045, 0.062)), 0.0019, wool, 6)


def overcoat():
    """A heavy double-breasted overcoat on a peg: the collar bunches, the
    shoulders drop and the skirts fall in deep folds. The front faces -Y."""
    cloth = material("Overcoat felt", "2c2f38", 0.88, micro=420, velvet=0.45)
    lining = material("Overcoat lining", "4a2a24", 0.5, coat=0.15)
    collar = material("Overcoat collar velvet", "1d1e25", 0.9, velvet=0.3)
    horn = material("Horn lacquer", "2a1c12", 0.25, coat=0.4)
    rows, cols = 34, 60
    height = 1.24

    def shape(t, a):
        """The surface at t down the coat, a round it (front at -pi/2)."""
        if t < 0.17:
            k = t / 0.17
            w, d = 0.045 + 0.113 * k**0.8, 0.045 + 0.05 * k
        else:
            k = (t - 0.17) / 0.83
            w, d = 0.158 + 0.052 * k, 0.095 + 0.035 * k
        c, s = cos(a), sin(a)
        # Folds deepen toward the hem and run down from the peg.
        deep = 0.004 + 0.031 * t**1.7
        ripple = deep * (sin(6 * a + 1.5 * sin(2 * a) + 0.9 * t) + 0.5 * sin(11 * a - 2.4 * t) + 0.18 * sin(19 * a + 3 * t))
        x = (w + ripple) * (abs(c) ** 0.86) * (1 if c > 0 else -1)
        y = (d + ripple * 0.8) * (abs(s) ** 0.9) * (1 if s > 0 else -1)
        z = -height * t - 0.03 * (abs(c) ** 2) * min(1, t / 0.1) * (1 - min(1, t / 0.5))
        return x, y, z + 0.006 * sin(5 * a) * t

    pts, faces = [], []
    for r in range(rows + 1):
        for c in range(cols + 1):
            pts.append(shape(r / rows, tau * c / cols - pi / 2))
    for r in range(rows):
        for c in range(cols):
            k = r * (cols + 1) + c
            faces.append((k, k + cols + 1, k + cols + 2, k + 1))
    mesh("Overcoat", pts, faces, cloth, True)
    # The left front laps the right, its edge standing off the cloth.
    lap, faces = [], []
    for r in range(rows + 1):
        t = 0.12 + 0.88 * r / rows
        for k, off in ((0, 0.0), (1, 0.05), (2, 0.095), (3, 0.1)):
            x, y, z = shape(t, -pi / 2 + off * 4.2)
            lap.append((x, y - (0.011 if k < 3 else 0.0), z - (0.012 if r == rows else 0)))
        if r:
            for k in range(3):
                q = (r - 1) * 4 + k
                faces.append((q, q + 4, q + 5, q + 1))
    mesh("Overcoat front", lap, faces, cloth, True)
    # Lapels and a velvet collar.
    for side in (-1, 1):
        flap, faces = [], []
        across = 7
        for r in range(23):
            t = 0.05 + 0.32 * r / 22
            # Widest at the point of the lapel, cut back at the notch above it.
            wide = 0.5 + 2.1 * (t - 0.05) if t < 0.105 else 0.86 * (1 - ((t - 0.105) / 0.265) ** 1.25)
            for c in range(across):
                u = c / (across - 1)
                x, y, z = shape(t, -pi / 2 + side * (0.02 + wide * u))
                # Rolled at the crease, lying flat at its edge, which is as
                # thick as two layers of cloth.
                off = 0.0225 - 0.012 * u**1.6 + 0.003 * sin(pi * u)
                flap.append((x, y - off, z))
            x, y, z = shape(t, -pi / 2 + side * (0.02 + wide * 1.012))
            flap.append((x, y - 0.001, z))
            if r:
                for c in range(across):
                    k = (r - 1) * (across + 1) + c
                    quad = (k, k + across + 1, k + across + 2, k + 1)
                    faces.append(quad if side > 0 else tuple(reversed(quad)))
        mesh("Lapel", flap, faces, cloth, True)
    # The collar stands at the neck and folds over, meeting at the throat.
    roll = [(-0.004, -0.012), (0.0, 0.016), (0.006, 0.026), (0.015, 0.025), (0.022, 0.012), (0.028, -0.012), (0.034, -0.04), (0.031, -0.041), (0.02, -0.014)]
    pts, faces = [], []
    turns = 44
    for i in range(turns + 1):
        u = i / turns
        a = -pi / 2 + 0.16 + (tau - 0.32) * u
        front_ = (0.5 - 0.5 * sin(a)) ** 2
        for r, dz in roll:
            deep = 1 + 0.55 * front_ * (dz < 0)
            pts.append(((0.052 + r) * cos(a) * 1.08, (0.05 + r) * sin(a) - 0.004, -0.014 - 0.05 * front_ + dz * deep))
        if i:
            for k in range(len(roll) - 1):
                q = (i - 1) * len(roll) + k
                faces.append((q, q + 1, q + len(roll) + 1, q + len(roll)))
    mesh("Overcoat collar", pts, faces, collar, True)
    for row in range(3):
        for side in (-1, 1):
            t = 0.42 + 0.12 * row
            x, y, z = shape(t, -pi / 2 + side * 0.36)
            cyl(x, y - 0.012, z, 0.0135, 0.006, horn, front, n=20)
    # Sleeves hang a little forward. They are empty, so they have gone flat and
    # broken into creases at the elbow.
    for side in (-1, 1):
        spine = [
            (side * 0.13, 0.0, -0.118), (side * 0.204, -0.008, -0.32), (side * 0.234, -0.02, -0.5),
            (side * 0.24, -0.034, -0.68), (side * 0.236, -0.042, -0.82),
        ]
        ring_pts, faces = [], []
        n = 18
        # The sleeve head is eased into the armhole, so it rounds over.
        steps = [0, 0.05, 0.16, 0.34, 0.6, *range(1, 17)]
        for row, i in enumerate(steps):
            f = i / 16 * 4
            k = min(3, int(f))
            u = f - k
            u = u * u * (3 - 2 * u) * 0.35 + u * 0.65
            x, y, z = (m + (o - m) * u for m, o in zip(spine[k], spine[k + 1]))
            head = min(1, 0.02 + i / 3.2)
            w = (0.07 - 0.016 * i / 16) * (1 - (1 - head) ** 2) ** 0.5
            for c in range(n + 1):
                a = tau * c / n
                bend = max(0, 1 - ((i - 7.5) / 3.4) ** 2) if i > 1 else 0
                crease = 0.0045 * sin(3 * a + i * 0.9) + 0.004 * sin(i * 1.9 + 2 * a) + 0.0085 * bend * sin(i * 2.35 + 1.7 * sin(a))
                flat = 0.72 - 0.2 * min(1, i / 5)
                ring_pts.append((x + (w * flat + crease) * cos(a), y + (w * (1 + 0.1 * min(1, i / 5)) + 0.6 * crease) * sin(a), z))
            if row:
                for c in range(n):
                    k = (row - 1) * (n + 1) + c
                    faces.append((k, k + n + 1, k + n + 2, k + 1))
        mesh("Sleeve", ring_pts, faces, cloth, True)
        # A turned-back cuff, and the sleeve's dark inside above its edge.
        end = ring_pts[-n - 1 :]
        cx, cy = (sum(p[k] for p in end[:-1]) / n for k in (0, 1))
        cuff, faces = [], []
        turned = [(0.094, 0.0), (0.092, 0.004), (0.05, 0.0048), (0.003, 0.0048), (-0.001, 0.0025), (0.002, -0.002), (0.045, -0.004)]
        for row, (up, out) in enumerate(turned):
            for x, y, z in end:
                r = max(1e-6, ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5)
                # The sleeve above is a little wider and further back.
                wide = 1 + (out + 0.05 * max(0, up)) / r
                cuff.append((cx + (x - cx) * wide, cy + (y - cy) * wide + 0.057 * max(0, up), z + up))
            if row:
                for c in range(n):
                    k = (row - 1) * (n + 1) + c
                    faces.append((k, k + n + 1, k + n + 2, k + 1))
        mesh("Cuff", cuff, faces, cloth, True)
        mesh("Cuff lining", cuff[-n - 1 : -1], [tuple(range(n))], lining)
        for c in range(3):
            x, y, z = ring_pts[(17 - c) * (n + 1) + 13]
            cyl(x, y - 0.006, z + 0.012, 0.0075, 0.005, horn, front, n=14)
        # Welted pocket.
        x, y, z = shape(0.55, -pi / 2 + side * 0.85)
        box(x, y - 0.006, z, 0.125, 0.012, 0.034, cloth, 0.004, (0, -side * 0.22, side * 0.5))
    tube([(0, 0.02, -0.03), (-0.01, 0.0, 0.004), (0.01, 0.0, 0.004), (0, 0.02, -0.03)], 0.0025, lining, bezier=True)


def turned_urn(z, r, h):
    """Profile of a turned finial: a neck bead, a swelling urn and a button."""
    out = [(0.62 * r, 0), (0.74 * r, 0.035 * h), (0.74 * r, 0.075 * h), (0.6 * r, 0.11 * h)]
    for i in range(15):
        t = i / 14
        out.append((r * (0.5 + 0.5 * sin(pi * (0.06 + 0.86 * t**0.86))), h * (0.14 + 0.6 * t)))
    out += [(0.5 * r, 0.765 * h), (0.47 * r, 0.79 * h)]
    for i in range(9):
        a = -0.9 + (pi / 2 + 0.9) * i / 8
        out.append((0.56 * r * cos(a), h * (0.895 + 0.105 * sin(a))))
    return [(max(0, a), z + b) for a, b in out]


def coatstand():
    """A bentwood stand: a turned post, and six steamed arms with brass tips
    at the head, six short hooks below them and six feet."""
    from wooden import mahogany_dark, rail

    beech = mahogany_dark
    with up_close():
        post = [(0, 0), (0.086, 0), (0.094, 0.006), (0.098, 0.03), (0.094, 0.046), (0.078, 0.052), (0.071, 0.07),
                (0.067, 0.11), (0.056, 0.128), (0.057, 0.14), (0.052, 0.152), (0.044, 0.172), (0.038, 0.201)]
        # The shaft swells a little at its middle, as a turned one does.
        post += [(0.0335 + 0.0045 * sin(pi * i / 12), 0.22 + 1.28 * i / 12) for i in range(13)]
        # A hub for each ring of arms, with a bead above and below it.
        for z in (1.56, 1.735):
            post += [(0.034, z - 0.045), (0.041, z - 0.04), (0.041, z - 0.031), (0.035, z - 0.026), (0.045, z - 0.012),
                     (0.047, z), (0.045, z + 0.012), (0.035, z + 0.026), (0.041, z + 0.031), (0.041, z + 0.04), (0.034, z + 0.045)]
        post += [(0.031, 1.80), (0.0295, 1.85), (0.031, 1.885)]
        lathe(0, 0, 0.016, post + turned_urn(1.89, 0.046, 0.17), beech, n=48)
        for a in [i * tau / 6 for i in range(6)]:
            # One arm points straight at the room: Hale's coat hangs from it.
            with group(rot=(0, 0, a + tau / 12)):
                rail([(0.03, 0, 0.195), (0.11, 0, 0.168), (0.2, 0, 0.128), (0.27, 0, 0.076), (0.305, 0, 0.026)], 0.0215, beech,
                     bezier=True, n=16, taper=lambda t: 0.82 + 0.3 * t)
                ball(0.307, 0, 0.022, 0.025, 0.025, 0.022, brass, n=16)
                # Out and up in one long S, thinning toward the ball.
                rail([(0.02, 0, 1.728), (0.09, 0, 1.732), (0.165, 0, 1.79), (0.215, 0, 1.885), (0.262, 0, 1.955), (0.312, 0, 1.968)],
                     0.0155, beech, bezier=True, n=16, step=0.018, taper=lambda t: 1.08 - 0.34 * t)
                ball(0.318, 0, 1.969, 0.021, 0.021, 0.021, brass, n=16)
            with group(rot=(0, 0, a)):
                rail([(0.02, 0, 1.566), (0.07, 0, 1.552), (0.125, 0, 1.548), (0.17, 0, 1.578), (0.188, 0, 1.628)], 0.0125, beech,
                     bezier=True, n=14, step=0.014, taper=lambda t: 1.06 - 0.28 * t)
                ball(0.19, 0, 1.636, 0.0165, 0.0165, 0.0165, brass, n=16)
        # The hoop that keeps umbrellas upright, held off the post by the feet.
        rail([(0.278 * cos(tau * i / 48), 0.278 * sin(tau * i / 48), 0.49) for i in range(49)], 0.0135, beech, n=12)
        for a in [i * tau / 3 + tau / 12 for i in range(3)]:
            with group(rot=(0, 0, a)):
                rail([(0.03, 0, 0.49), (0.272, 0, 0.49)], 0.0095, beech, n=10)
        lathe(0, 0, 0.49, [(0.034, -0.024), (0.045, -0.018), (0.047, 0), (0.045, 0.018), (0.034, 0.024)], brass, n=48)
    # Felt hat hooked over one of the pegs.
    felt = material("Felt", "4a3c32", 0.82, micro=450, velvet=0.75)
    with group(rot=(0, 0, tau / 12)), group((0.239, -0.028, 1.972), rot=(0.052, 0.761, 0.335), scale=(0.94, 1.157, 1)):
        lathe(
            0,
            0,
            0,
            [
                # Hollow: from the peg side you look up into the crown.
                (0, 0.086),
                (0.04, 0.094),
                (0.06, 0.11),
                (0.075, 0.108),
                (0.084, 0.086),
                (0.09, 0.006),
                (0.097, 0),
                (0.159, -0.008),
                (0.17, 0.002),
                (0.176, 0.011),
                (0.164, 0.003),
                (0.098, 0.01),
                (0.091, 0.109),
                (0.081, 0.122),
                (0.063, 0.124),
                (0.044, 0.106),
                (0, 0.098),
            ],
            felt,
            n=72,
        )
        lathe(0, 0, 0, [(0.0935, 0.0195), (0.0975, 0.0205), (0.0975, 0.057), (0.0925, 0.058)], black, n=72)
        # The sweatband: a strip of pale leather round the inside.
        sweat = material("Leather sweatband", "7d5836", 0.55, micro=390)
        lathe(0, 0, 0, [(0.0862, 0.044), (0.0872, 0.042), (0.0888, 0.006), (0.0905, 0.003)], sweat, n=72)
    with group((-0.213, -0.196, 1.94)):
        scarf()
    # Hale's overcoat hangs by its loop from the peg nearest the door.
    with group((0.012, -0.31, 1.94), rot=(0, 0, 0.12)):
        overcoat()
    for j in [-1, 1]:
        with group((0.142 * j, -0.096, 0.018), rot=(0, j * 0.196, 0.064)):
            cyl(0, 0, 0.5, 0.008, 0.985, aged)
            lathe(
                0,
                0,
                0,
                [
                    (0.007, 0.081),
                    (0.058, 0.374),
                    (0.043, 0.673),
                    (0.071, 0.731),
                    (0.037, 0.738),
                    (0, 0.702),
                ],
                black,
            )
            tube(
                [(0, 0, 0.92), (0, 0, 1.036), (0.064, 0, 1.061), (0.084, 0, 0.996)],
                0.012,
                brass,
                bezier=True,
            )


def carcass(z, w, d, h):
    """The cupboard behind the two doors: panels, a face frame and a shelf.

    The solid block it replaces drew one wood variant. Later furniture keeps
    its grain because the shared generator resumes from that single draw.
    """
    saved = rng.getstate()
    lo, hi, t = z - h / 2, z + h / 2, 0.02
    box(0, d / 2 - t / 2, z, w, t, h, wood, 0.003)
    for s in [-1, 1]:
        box(s * (w / 2 - t / 2), 0, z, t, d, h, wood, 0.003)
    box(0, 0, lo + t / 2, w, d, t, wood, 0.003)
    box(0, 0, hi - t / 2, w, d, t, wood, 0.003)
    face = -d / 2 + 0.012
    box(0, face, z, 0.146, 0.024, h, wood, 0.003)
    for s in [-1, 1]:
        box(s * 0.4505, face, z, 0.111, 0.024, h, wood, 0.003)
    box(0, face, (lo + 0.229) / 2, w, 0.024, 0.229 - lo, wood, 0.003)
    box(0, face, (hi + 0.699) / 2, w, 0.024, hi - 0.699, wood, 0.003)
    rng.setstate(saved)
    rng.randrange(8)
    with item("cupboard"):
        # Dark lining so the open cupboard reads as a cavity, not a block.
        box(0, d / 2 - t - 0.002, z, w - 2 * t, 0.004, h - 2 * t, dark)
        box(0, 0, 0.464, w - 2 * t - 0.004, d - t - 0.03, 0.016, flame, 0.002)
        # Cash box on the floor, decanter and glasses on the shelf.
        with group((-0.21, 0.02, lo + t)):
            box(0, 0, 0.055, 0.25, 0.17, 0.11, iron, 0.006)
            box(0, 0, 0.113, 0.256, 0.176, 0.012, iron, 0.004)
            box(0, -0.087, 0.075, 0.05, 0.006, 0.03, brass, 0.002)
            cyl(0, 0, 0.124, 0.006, 0.01, brass)
            bar((-0.05, 0, 0.13), (0.05, 0, 0.13), 0.005, brass)
        with group((0.22, 0.03, lo + t)):
            for i, (x, y, h2) in enumerate([(0, 0, 0.1), (-0.04, -0.06, 0.08), (0.05, -0.05, 0.12)]):
                box(x, y, h2 / 2, 0.1, 0.12, h2, paper, 0.003)
        with group((0.2, 0.0, 0.472)):
            lathe(0, 0, 0, [(0.0, 0), (0.055, 0.0), (0.062, 0.05), (0.05, 0.15), (0.018, 0.19), (0.016, 0.24), (0.024, 0.25), (0.0, 0.25)], black, n=32)
            lathe(0, 0, 0.25, [(0.0, 0), (0.02, 0), (0.026, 0.03), (0.0, 0.045)], aged, n=24)
            for x in [-0.12, -0.2]:
                lathe(x, -0.03, 0, [(0.0, 0), (0.03, 0), (0.032, 0.008), (0.036, 0.08), (0.0, 0.08)], steel, n=24)
        with group((-0.2, 0.0, 0.472)):
            box(0, 0, 0.05, 0.26, 0.2, 0.1, hide, 0.01)
            box(0, -0.1, 0.07, 0.03, 0.006, 0.02, brass, 0.002)


def console():
    for z, w, h, d, m in [
        (0.112, 1.09, 0.066, 0.451, ebony),
        (0.488, 1.012, 0.727, 0.415, wood),
        (0.837, 1.112, 0.072, 0.501, ebony),
        (0.884, 1.166, 0.032, 0.523, flame),
    ]:
        if m is wood:
            carcass(z, w, d, h)
        else:
            box(0, 0, z, w, d, h, m, 0.006)
    for s in [-1, 1]:
        for u in [-1, 1]:
            ball(s * 0.429, 0.146 * u, 0.063, 0.062, 0.062, 0.069, wood)
        trim(s * 0.234, -0.211, 0.464, 0.407, 0.537, 0.024, 0.039, ebony)
        # Hinged on the outer stile; the knob sits by the centre.
        with item("sideboard-door-" + str(int(s > 0))):
            box(s * 0.234, -0.22, 0.464, 0.322, 0.049, 0.47, wood, 0.018)
            ball(s * 0.074, -0.25, 0.684, 0.016, 0.025, 0.016, brass)
    ledgers(0.291, 0.029, 0.901, 4, 1.082)
    # Pleated parchment table lamp.
    with group((-0.183, 0, 0.902)), up_close():
        lathe(
            0,
            0,
            0,
            [
                (0.107, 0), (0.111, 0.003), (0.111, 0.012), (0.107, 0.015), (0.101, 0.017), (0.1, 0.021),
                (0.094, 0.026), (0.08, 0.031), (0.063, 0.036), (0.047, 0.043), (0.034, 0.053), (0.026, 0.066),
                (0.0225, 0.08), (0.0215, 0.092), (0.026, 0.096), (0.026, 0.102), (0.021, 0.106),
                (0.025, 0.114), (0.031, 0.124), (0.033, 0.134), (0.031, 0.145), (0.025, 0.156), (0.02, 0.164),
                (0.0165, 0.18), (0.0135, 0.23), (0.0125, 0.33), (0.0125, 0.462), (0.019, 0.468), (0.027, 0.476),
                (0.029, 0.484), (0.02, 0.492), (0, 0.498),
            ],
            brass,
        )
        pts = []
        faces = []
        shade = material("Parchment lamp", "c28c48", 0.57, emit=("ffc171", 1.83))
        for i in range(97):
            a = tau * i / 96
            for z, r in [(0.403, 0.233), (0.716, 0.134)]:
                q = r + i % 2 * 0.009
                pts.append((q * cos(a), q * sin(a), z))
            if i:
                k = i * 2
                faces.append((k - 2, k, k + 1, k - 1))
        mesh("Pleated parchment", pts, faces, shade)
        for z, r in [(0.405, 0.242), (0.717, 0.139)]:
            ring(0, 0, z, r, 0.008, bronze)
        ball(0, 0, 0.751, 0.022, 0.022, 0.046, brass)
        light((0, 0, 0.337), 8, "ffbe71", 0.141)
        light((0, 0, 0.774), 6, "ffcd86", 0.164)


def south():
    from passage import passage
    from wooden import GOUDY, mahogany

    with group(rot=(0, 0, pi)):
        with item("exit-frame"):
            with group((0, WALL, 0)):
                aperture("CABLE GALLERY", 0.86, 0.082, GOUDY, 1.2, mahogany)
        passage()
        with item("sideboard"), group((-1.99, 2.664, 0.0065), rot=(0, 0, -0.064)):
            console()
        with item("coat"), group((1.62, 2.471, 0)):
            coatstand()
        for s in [-1, 1]:
            with up_close():
                sconce(s * 1.113, 1.981, ON_WALL)
        light((-0.66, 0.54, 2.09), 26, "ffddb1", 1.33, (0, 2.78, 1.042), 1.44)
        light((1.338, 1.081, 2.532), 16, "a0d1ff", 0.64, (1.961, 2.35, 1.384), 1.06)
