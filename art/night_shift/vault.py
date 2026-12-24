"""The safe, register and moon-phase clock along the east wall."""

from pictured import ARCHIVE
from room import ON_WALL, WALL, sconce, trim
from studio import (
    R,
    aged,
    artUV,
    atlas,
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
    group,
    hide,
    ink,
    iron,
    item,
    lathe,
    leaf,
    light,
    material,
    mesh,
    paper,
    pi,
    plane,
    print_mat,
    ring,
    rng,
    sin,
    tau,
    text,
    tube,
    wood,
    up_close,
)


def painting(x, z, w, h, art, plate="THE   ARGOSY"):
    """A framed picture under its own lamp. `art` is a print on the shared
    sheet (`artUV`), or the material of a picture that has a file to itself."""
    with group((x, 3.086, z)):
        box(0, 0.034, 0, w + 0.116, 0.076, h + 0.116, ebony, 0.007)
        for grow, offset, width, m in [
            (0.094, -0.004, 0.048, wood),
            (0.132, -0.017, 0.016, brass),
            (0.09, -0.032, 0.021, aged),
            (0.056, -0.023, 0.014, brass),
            (0.031, -0.016, 0.019, ebony),
            (0.014, -0.009, 0.008, gold),
        ]:
            trim(0, offset, 0, w + grow, h + grow, width, 0.019, m)
        sheet, part = (atlas, artUV[art]) if art in artUV else (art, (0, 0, 1, 1))
        plane((0, -0.009, 0), w, h, sheet, part)
        if art != "chart":
            box(0, -0.044, -h / 2 - 0.031, 0.231, 0.008, 0.043, brass)
            text(plate, 0, -0.05, -h / 2 - 0.031, 0.02, ink, "Serif-Bold")
        for side in [-1, 1]:
            tube(
                [
                    (side * w * 0.20, 0.027, h / 2 + 0.09),
                    (side * w * 0.20, -0.09, h / 2 + 0.105),
                    (side * w * 0.20, -0.163, h / 2 + 0.076),
                ],
                0.009,
                aged,
                bezier=True,
            )
        cyl(0, -0.178, h / 2 + 0.078, 0.032, w * 0.584, brass, (0, pi / 2, 0))
        light((0, -0.20, h / 2 + 0.041), 2.3, "ffd998", w * 0.51, (0, 0, 0.056), 0.034)


def register():
    # Ledger propped up against the inside back, with the quay key on a hook.
    with item("old-register"), group((-0.099, 2.529, 1.121), rot=(-0.22, 0, -0.096)):
        box(0, 0, 0, 0.419, 0.087, 0.499, paper, 0.005)
        for s in [-1, 1]:
            box(0, 0.046 * s, 0, 0.43, 0.012, 0.52, hide, 0.004)
        box(-0.2, 0, 0, 0.044, 0.11, 0.519, hide, 0.012)
        for z in [-0.226, -0.192, 0.12, 0.208]:
            box(-0.209, -0.002, z, 0.036, 0.117, 0.008, leaf)
        for w in [0.37, 0.358]:
            trim(0.012, -0.0524, 0, w, w + 0.09, 0.002, 0.001, leaf)
        text("CREW", 0, -0.054, 0.124, 0.051, leaf, "Serif-Bold", spacing=1.2)
        text("REGISTER", 0, -0.054, 0.063, 0.049, leaf, "Serif-Bold", spacing=1.15)
        for r in [0.041, 0.048]:
            ring(0, -0.054, -0.053, r, 0.0014, leaf, front)
        text("A", 0, -0.054, -0.051, 0.077, leaf, "Serif-Italic")
        text("1914  —  1922", 0, -0.054, -0.153, 0.026, leaf)
    with item("gate-key"), group((0.313, 2.348, 1.195), rot=(0, 0, -0.16)):
        bar((0, 0, 0), (0, 0, -0.292), 0.013, brass)
        for h, r in [(-0.062, 0.022), (-0.087, 0.018), (-0.237, 0.018), (-0.278, 0.022)]:
            cyl(0, 0, h, r, 0.013, gold)
        for x, z, r in [(-0.035, 0.042, 0.031), (0.035, 0.042, 0.031), (0, 0.09, 0.035)]:
            ring(x, 0, z, r, 0.009, gold, front)
        box(0.024, 0, -0.255, 0.046, 0.025, 0.03, brass)
        box(0.065, 0, -0.259, 0.04, 0.025, 0.056, gold)
        box(0.081, 0, -0.25, 0.014, 0.026, 0.01, ink)
        ring(0, 0, 0.125, 0.024, 0.003, aged, (0, pi / 2, 0))
    box(0.314, 2.425, 1.34, 0.025, 0.15, 0.021, aged)
    light((0, 2.297, 1.394), 1.54, "ffd488", 0.42, (0, 2.527, 1.05), 0.066)


def safe():
    # Modelled against the +Y wall; this group puts the wall foot at the origin.
    with group((0, -WALL, 0)):
        # The live Three.js door pivots at the left side of this opening.
        for w, d, z, h, m in [
            (1.524, 0.971, 0.07, 0.14, iron),
            (1.564, 1, 0.137, 0.029, bronze),
            (1.502, 0.937, 0.171, 0.042, iron),
            (1.479, 0.916, 1.594, 0.058, iron),
            (1.52, 0.96, 1.636, 0.03, aged),
            (1.54, 0.978, 1.666, 0.04, iron),
        ]:
            box(0, 2.695, z, w, d, h, m, 0.009)
        box(0, 3.012, 0.88, 1.423, 0.18, 1.411, iron, 0.008)
        for s in [-1, 1]:
            box(0.674 * s, 2.665, 0.88, 0.144, 0.854, 1.408, iron, 0.011)
            box(0, 2.665, 0.88 + s * 0.657, 1.234, 0.854, 0.096, iron, 0.006)
            for z in [0.261, 1.508]:
                cyl(0.665 * s, 2.22, z, 0.017, 0.024, aged, front)
            for z in [0.376, 0.643, 1.126, 1.394]:
                box(s * 0.712, 2.236, z, 0.039, 0.014, 0.042, bronze)
        trim(0, 2.219, 0.88, 1.454, 1.394, 0.022, 0.059, iron)
        trim(0, 2.192, 0.88, 1.41, 1.346, 0.01, 0.021, brass)
        trim(0, 2.234, 0.88, 1.22, 1.235, 0.029, 0.024, ebony)
        for z in [0.441, 1.317]:
            cyl(-0.618, 2.195, z, 0.052, 0.237, iron, b=0.006)
            for h in [-0.116, 0, 0.116]:
                cyl(-0.618, 2.195, z + h, 0.056, 0.016, brass)
            ball(-0.618, 2.195, z + 0.128, 0.039, 0.039, 0.021, aged)
        box(0, 2.584, 0.848, 1.195, 0.636, 0.043, iron)
        box(0, 2.254, 0.855, 1.19, 0.021, 0.009, brass)
        for x in [-0.39, 0, 0.39]:
            box(x, 2.654, 0.566, 0.379, 0.49, 0.45, wood, 0.008)
            trim(x, 2.402, 0.566, 0.348, 0.4, 0.012, 0.022, ebony)
            ball(x, 2.355, 0.62, 0.024, 0.046, 0.024, brass)
        register()
        with item("painting"):
            portrait()


def portrait():
    """The company's steamer in oils, over the safe."""
    canvas = print_mat("Argosy portrait", ARCHIVE / "argosy_portrait.webp", rough=0.44)
    # Its average colour, for the light it sends back into the room.
    canvas.diffuse_color = (0.371, 0.353, 0.286, 1)
    painting(0, 2.343, 1.477, 0.931, canvas, "S.S.  ARGOSY")


def clock():
    box(0, 0.086, 0.338, 0.718, 0.32, 0.634, wood, 0.019)
    for edge in [-1, 1]:
        box(edge * 0.321, -0.145, 0.338, 0.078, 0.187, 0.555, wood, 0.006)
        box(0, -0.146, 0.338 + 0.235 * edge, 0.584, 0.187, 0.091, wood, 0.006)
    box(0, -0.082, 0.344, 0.576, 0.015, 0.399, dark)
    for z, w, d, h, m in [
        (0.071, 0.806, 0.57, 0.118, ebony),
        (0.145, 0.739, 0.515, 0.044, wood),
        (0.632, 0.769, 0.506, 0.053, ebony),
        (0.682, 0.705, 0.478, 0.046, wood),
        (1.877, 0.731, 0.512, 0.056, wood),
        (1.918, 0.769, 0.555, 0.034, ebony),
        (2.609, 0.778, 0.56, 0.057, ebony),
        (2.657, 0.824, 0.589, 0.047, wood),
    ]:
        box(0, 0, z, w, d, h, m, 0.007)
    with item("clock-hatch"):
        trim(0, -0.243, 0.385, 0.583, 0.385, 0.021, 0.03, flame)
        box(0, -0.261, 0.385, 0.525, 0.021, 0.312, flame, 0.009)
    box(0, 0, 1.264, 0.582, 0.36, 1.176, ebony)
    box(0, -0.181, 1.264, 0.449, 0.012, 1.165, wood)
    trim(0, -0.211, 1.266, 0.474, 1.108, 0.026, 0.061, flame)
    trim(0, -0.234, 1.266, 0.425, 1.067, 0.009, 0.011, brass)
    # The rail that closes the trunk under the hood.
    box(0, -0.207, 1.8405, 0.5, 0.07, 0.027, flame, 0.003)
    for s in [-1, 1]:
        for z, h in [(1.26, 1.159), (2.267, 0.663)]:
            x = s * (0.279 if z < 2 else 0.343)
            cyl(x, -0.215, z, 0.043, h, flame)
            for a in [-1, 1]:
                cyl(x, -0.215, z + a * (h / 2 - 0.05), 0.055, 0.077, ebony)
                ring(x, -0.215, z + a * (h / 2 - 0.09), 0.047, 0.005, brass)
        # Each gut line runs from the movement down to the hook on its weight.
        top = 1.59 + 0.08 * s
        cyl(0.112 * s, -0.21, (top + 0.03 + 1.857) / 2, 0.0026, 1.857 - top - 0.03, brass)
        ring(0.112 * s, -0.21, top + 0.021, 0.0095, 0.0026, brass, front)
        lathe(0.112 * s, -0.21, top - 0.001, [(0.02, 0), (0.018, 0.005), (0.006, 0.008), (0.005, 0.014), (0, 0.015)], aged, 24)
        cyl(0.112 * s, -0.21, top - 0.12, 0.033, 0.24, brass)
    with item("pendulum"):
        cyl(0, -0.209, 1.474, 0.01, 0.676, brass)
        cyl(0, -0.211, 1.063, 0.143, 0.03, brass, front)
        ring(0, -0.229, 1.063, 0.129, 0.008, gold, front)
        # A spun boss, set proud of the disc so its edge is a clean circle.
        with group((0, -0.2262, 1.063), rot=front):
            lathe(0, 0, 0, [(0.104, 0), (0.104, 0.003), (0.098, 0.0065), (0.076, 0.0125), (0.044, 0.0168), (0.016, 0.0186), (0, 0.0188)], aged, 96)
    box(0, 0, 2.261, 0.677, 0.457, 0.695, wood, 0.012)
    from wooden import GOUDY, rail

    enamel = material("Dial enamel cream glaze", "efe4c8", 0.34, coat=0.25)
    for r, y, m in [
        (0.312, -0.238, bronze),
        (0.297, -0.251, gold),
        (0.276, -0.258, enamel),
    ]:
        cyl(0, y, 2.26, r, 0.015, m, front, n=72)
    ring(0, -0.262, 2.26, 0.284, 0.009, brass, front, n=72)
    ring(0, -0.2655, 2.26, 0.262, 0.0011, ink, front, n=72)
    ring(0, -0.2655, 2.26, 0.248, 0.0011, ink, front, n=72)
    ring(0, -0.2655, 2.26, 0.166, 0.001, ink, front, n=72)
    for i in range(60):
        a = i * tau / 60
        h = 0.014
        box(0.255 * sin(a), -0.2656, 2.26 + 0.255 * cos(a), 0.0055 if i % 5 == 0 else 0.0018, 0.0006, h, ink, 0, (0, a, 0))
    for i, t in enumerate(
        ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    ):
        # Chapter figures stand on the ring, their feet toward the centre.
        a = i * pi / 6
        with group((0.207 * sin(a), -0.2668, 2.26 + 0.207 * cos(a)), rot=(0, a, 0)):
            text(t, 0, 0, 0, 0.068, ink, GOUDY, spacing=0.94)
    # The maker signs below the centre, clear of both hands.
    text("HARGREAVE", 0, -0.2668, 2.176, 0.026, ink, GOUDY, spacing=1.15)
    text("LONDON", 0, -0.2668, 2.143, 0.018, ink, GOUDY, spacing=1.2)
    # Pierced spandrels fill the corners of the hood.
    for sx in (-1, 1):
        for sz in (-1, 1):
            with group((sx * 0.262, -0.236, 2.26 + sz * 0.262)):
                # A cast leaf in each corner: a boss and three lobes.
                ball(sx * 0.006, 0, sz * 0.006, 0.013, 0.006, 0.013, aged)
                for k in range(3):
                    a = pi / 2 * (0.12 + 0.38 * k)
                    lobe = (sx * (0.014 - 0.034 * cos(a)), -0.0005, sz * (0.014 - 0.034 * sin(a)))
                    turn = -sx * sz * a if sx * sz > 0 else a
                    ball(*lobe, 0.021, 0.0035, 0.0085, brass, (0, turn, 0))
    for a, r in [(-0.44, 0.148), (0.51, 0.232)]:
        with item("hour" if r < 0.2 else "minute"):
            # A tapering blued hand with a pierced ring near the tip.
            tip = r if r < 0.2 else 0.25
            y = -0.277 if r < 0.2 else -0.284
            with group((0, y, 2.26), rot=(0, a, 0)):
                w = 0.0085 if r < 0.2 else 0.0062
                pts = [(-w, 0, -0.045), (w, 0, -0.045), (w * 0.62, 0, tip * 0.7), (0.0008, 0, tip), (-0.0008, 0, tip), (-w * 0.62, 0, tip * 0.7)]
                mesh("Hand", [*pts, *[(x, 0.0022, z) for x, _, z in pts]],
                     [(0, 1, 2, 3, 4, 5), *[(k, k + 6, (k + 1) % 6 + 6, (k + 1) % 6) for k in range(6)]], black)
                ring(0, 0, tip * 0.72, 0.017 if r < 0.2 else 0.012, 0.0032, black, front, n=28)
    cyl(0, -0.284, 2.26, 0.014, 0.02, gold, front)
    # Swan-neck pediment: two scrolled boards, a moulding along each, and
    # turned finials on plinths.
    for s in (-1, 1):
        curve = []
        for k in range(17):
            t = k / 16
            # Rises in an S from the corner and rolls over at the middle.
            x = 0.392 - 0.29 * t
            z = 2.7 + 0.155 * (t * t * (3 - 2 * t))
            curve.append((x, z))
        pts = [(s * x, -0.205, z) for x, z in curve] + [(s * 0.1, -0.205, 2.681), (s * 0.392, -0.205, 2.681)]
        back = [(x, y + 0.045, z) for x, y, z in pts]
        n = len(pts)
        uv = [(0.52 + 0.8 * abs(x), 0.1 + 0.7 * (z - 2.68)) for x, _, z in pts]
        front_face = tuple(range(n)) if s < 0 else tuple(reversed(range(n)))
        mesh("Pediment", [*pts, *back], [front_face, tuple(v + n for v in reversed(front_face)),
             *[((k + 1) % n, k, k + n, (k + 1) % n + n) if s < 0 else (k, (k + 1) % n, (k + 1) % n + n, k + n) for k in range(n)]],
             wood, uv=uv * 2)
        rail([(s * x, -0.2, z + 0.004) for x, z in curve], 0.017, flame)
        rail([(s * x, -0.222, z - 0.022) for x, z in curve], 0.006, ebony)
        # The scroll ends in a gilt rosette.
        cyl(s * 0.104, -0.215, 2.845, 0.034, 0.06, flame, front, b=0.004)
        for r, y, m in ((0.027, -0.248, gold), (0.012, -0.254, brass)):
            cyl(s * 0.104, y, 2.845, r, 0.008, m, front, n=24)
    for x, z in ((-0.36, 2.681), (0, 2.681), (0.36, 2.681)):
        y = -0.17 if x == 0 else 0.02
        box(x, y, z + (0.045 if x == 0 else 0.03), 0.07, 0.07, 0.09 if x == 0 else 0.06, wood, 0.005)
        k = 1.0 if x == 0 else 0.8
        lathe(
            x, y, z + (0.09 if x == 0 else 0.06),
            [(a * k, b * k) for a, b in
             [(0.03, 0), (0.03, 0.006), (0.014, 0.016), (0.013, 0.026), (0.036, 0.05), (0.04, 0.07), (0.03, 0.09), (0.012, 0.1), (0.009, 0.125), (0, 0.15)]],
            brass, 28,
        )


def frond(length, azimuth, rise, droop, m, back):
    """One kentia frond: an arching midrib with long, folded leaflets."""
    with group((0, 0, 0), rot=(0, 0, azimuth)):

        def spine(t):
            # A quadratic curve: up out of the pot, over, and down at the tip.
            a, b = 2 * t * (1 - t), t * t
            return (a * 0.12 * length + b * length * 0.82, 0.0, a * rise * 1.05 + b * (rise - droop))

        steps = 14
        pts = [spine(k / steps) for k in range(steps + 1)]
        # The rib thins out toward its tip and ends in a pair of small leaves.
        tube(pts[:9], 0.0052, back)
        tube(pts[8:12], 0.0036, back)
        tube(pts[11:], 0.0022, back)
        (ex, _, ez), (fx, _, fz) = pts[-1], pts[-2]
        run = ((ex - fx) ** 2 + (ez - fz) ** 2) ** 0.5
        dx, dz = (ex - fx) / run, (ez - fz) / run
        for side in (-1, 1):
            reach = 0.1 * length
            tip = [(ex, 0, ez), (ex + 0.45 * reach * dx, side * 0.02 + 0.007, ez + 0.45 * reach * dz),
                   (ex + reach * dx, side * 0.05, ez + reach * dz - 0.02), (ex + 0.45 * reach * dx, side * 0.02 - 0.007, ez + 0.45 * reach * dz)]
            mesh("Palm leaf", tip, [(3, 2, 1, 0)], m, True)
        pairs = 21
        for j in range(pairs):
            t = 0.3 + 0.7 * j / (pairs - 1)
            x, _, z = spine(t)
            ax, _, az = spine(min(1, t + 0.02))
            bx, _, bz = spine(t - 0.02)
            tilt = ((ax - bx) ** 2 + (az - bz) ** 2) ** 0.5
            fx, fz = (ax - bx) / tilt, (az - bz) / tilt
            size = length * 0.36 * sin(pi * (0.17 + 0.76 * (j / (pairs - 1)))) ** 0.75
            for side in (-1, 1):
                reach = size * R(0.9, 1.08)
                lean = R(0.4, 0.58)
                sag = R(0.26, 0.42)
                wide = 0.0125 + 0.006 * sin(pi * j / pairs)
                rows = []
                for k, (q, w) in enumerate(((0.0, 0.25), (0.1, 0.66), (0.26, 0.92), (0.46, 0.98), (0.66, 0.84), (0.84, 0.5), (1.0, 0.03))):
                    s = q * reach
                    # Out sideways and forward along the rib, sagging with length.
                    px = x + fx * s * lean
                    py = side * s * (1 - 0.25 * lean)
                    pz = z + fz * s * lean + 0.1 * s - sag * s * s / max(reach, 0.01) * 1.5
                    half = wide * w
                    rows.append([(px - half * fx * 0.95, py, pz - half * fz - half * 0.35), (px, py, pz + half * 0.35), (px + half * fx * 0.95, py, pz + half * fz - half * 0.35)])
                verts = [p for row in rows for p in row]
                faces = []
                for k in range(len(rows) - 1):
                    for c in (0, 1):
                        q = 3 * k + c
                        quad = (q, q + 1, q + 4, q + 3)
                        faces.append(quad if side < 0 else tuple(reversed(quad)))
                mesh("Palm leaf", verts, faces, m, True)


# Azimuth, length, height of the arch and droop of the tip for each frond.
FRONDS = [
    (tau * i / 13 + 0.31 * (i % 3), 0.95 + 0.13 * ((i * 7) % 5) / 4, 0.98 + 0.2 * ((i * 5) % 7) / 6, 0.42 + 0.2 * ((i * 3) % 4) / 3)
    for i in range(13)
] + [(tau * i / 5 + 0.6, 0.55, 1.28 + 0.05 * i, 0.12) for i in range(5)]


def palm(x, y, height=1, fronds=FRONDS):
    foliage = [
        material("Palm " + c, c, 0.42, speckle=18) for c in ["2c4a2c", "35542f", "406034", "294529"]
    ]
    stem = material("Palm stem", "5d6b36", 0.5)
    bark = material("Palm bark", "3a2a1c", 0.95)
    moss = material("Palm moss", "4a5226", 0.95)
    with group((x, y, 0), scale=(height,) * 3):
        # Reeded stand and hammered planter.
        lathe(
            0,
            0,
            0,
            [
                (0.237, 0),
                (0.239, 0.049),
                (0.174, 0.089),
                (0.171, 0.123),
                (0.126, 0.155),
                (0.103, 0.222),
                (0.103, 0.606),
                (0.184, 0.682),
                (0.207, 0.714),
                (0.207, 0.764),
                (0, 0.764),
            ],
            ebony,
            n=72,
        )
        for i in range(24):
            a = i * tau / 24
            cyl(0.103 * cos(a), 0.103 * sin(a), 0.414, 0.009, 0.43, ebony, n=10)
        for z, r in [(0.759, 0.211), (0.609, 0.119), (0.226, 0.12), (0.125, 0.171)]:
            ring(0, 0, z, r, 0.012, brass, n=72)
        lathe(
            0,
            0,
            0.764,
            [
                (0.166, 0),
                (0.17, 0.004),
                (0.17, 0.014),
                (0.163, 0.02),
                (0.146, 0.026),
                (0.146, 0.034),
                (0.166, 0.044),
                (0.193, 0.06),
                (0.212, 0.082),
                (0.225, 0.108),
                (0.231, 0.14),
                (0.232, 0.18),
                (0.23, 0.22),
                (0.226, 0.25),
                (0.215, 0.276),
                (0.239, 0.305),
                (0.243, 0.322),
                (0.197, 0.322),
                (0.188, 0.243),
                (0, 0.211),
            ],
            brass,
        )
        cyl(0, 0, 1.058, 0.215, 0.018, dark)
        for i in range(46):
            # Bark chips and moss over the soil.
            a, r = R(0, tau), 0.2 * R(0, 1) ** 0.5
            box(r * cos(a), r * sin(a), 1.068 + R(0, 0.006), R(0.014, 0.034), R(0.008, 0.018), 0.008,
                rng.choice([bark, bark, moss]), 0.002, (R(-0.3, 0.3), R(-0.3, 0.3), R(0, pi)))
        for i, (azimuth, length, rise, droop) in enumerate(fronds):
            base = 0.028 * (i % 3) + 0.012
            with group((base * cos(azimuth), base * sin(azimuth), 1.05)):
                frond(length, azimuth, rise, droop, foliage[i % 4], stem)
        for i in range(5):
            # Fibrous bases of the stems.
            a = tau * i / 5 + 0.4
            lathe(0.03 * cos(a), 0.03 * sin(a), 1.05, [(0.02, 0), (0.017, 0.06), (0.009, 0.16), (0, 0.17)], bark, 12)


# The office palm stands in a corner, so its fronds reach for the room and
# the window: short behind (the wall is 0.5 m away), long in front.
CORNER = [
    (-1.75, 0.98, 1.0, 0.5), (-2.3, 1.02, 1.12, 0.5), (-1.2, 0.96, 1.16, 0.46), (-2.85, 0.96, 0.98, 0.46),
    (-0.72, 0.8, 1.2, 0.4), (-2.05, 0.86, 1.3, 0.38), (-1.48, 0.8, 1.36, 0.34), (-2.6, 0.78, 1.34, 0.36),
    (2.95, 0.72, 1.16, 0.4), (-0.25, 0.6, 1.3, 0.3), (2.5, 0.5, 1.26, 0.24), (0.4, 0.44, 1.34, 0.2),
    (1.2, 0.36, 1.38, 0.14), (2.0, 0.36, 1.32, 0.14), (-1.9, 0.5, 1.5, 0.16), (-0.9, 0.42, 1.46, 0.14), (3.1, 0.4, 1.46, 0.14),
]


def east():
    with group(rot=(0, 0, -pi / 2)):
        with item("safe"):
            with group((0, WALL, 0)):
                safe()
        with item("clock"), group((1.95, 2.605, 0), rot=(0, 0, -0.34)):
            clock()
        with item("palm"):
            palm(-1.485, 2.57, 0.874, CORNER)
        for s in [-1, 1]:
            with up_close():
                sconce(s * 1.174, 2.084, ON_WALL)
        light((0.345, 0.6, 2.28), 26, "ffda98", 1.22, (0.061, 2.61, 0.85), 0.84)
        light((-2.37, 1.02, 1.68), 15, "87c7ff", 1.25, (-1.8, 2.53, 1.25), 1.9)
