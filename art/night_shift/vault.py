"""The safe, register and moon-phase clock along the east wall."""

from room import sconce, trim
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
    ring,
    rng,
    sin,
    tau,
    text,
    tube,
    wood,
)


def painting(x, z, w, h, art):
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
        plane((0, -0.009, 0), w, h, atlas, artUV[art])
        if art == "clipper":
            box(0, -0.044, -h / 2 - 0.031, 0.231, 0.008, 0.043, brass)
            text("THE   ARGOSY", 0, -0.05, -h / 2 - 0.031, 0.02, ink, "Serif-Bold")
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
        painting(0, 2.343, 1.477, 0.931, "clipper")


def clock():
    with group((1.95, 2.605, 0), rot=(0, 0, -0.34)):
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
        box(0, -0.181, 1.264, 0.449, 0.012, 1.165, dark)
        trim(0, -0.211, 1.266, 0.474, 1.108, 0.026, 0.061, flame)
        trim(0, -0.234, 1.266, 0.425, 1.067, 0.009, 0.011, brass)
        for s in [-1, 1]:
            for z, h in [(1.26, 1.159), (2.267, 0.663)]:
                x = s * (0.279 if z < 2 else 0.343)
                cyl(x, -0.215, z, 0.043, h, flame)
                for a in [-1, 1]:
                    cyl(x, -0.215, z + a * (h / 2 - 0.05), 0.055, 0.077, ebony)
                    ring(x, -0.215, z + a * (h / 2 - 0.09), 0.047, 0.005, brass)
            cyl(0.112 * s, -0.194, 1.65, 0.003, 0.414, brass)
            cyl(0.112 * s, -0.21, 1.423 + 0.107 * s, 0.033, 0.24, brass)
        with item("pendulum"):
            cyl(0, -0.209, 1.474, 0.01, 0.676, brass)
            cyl(0, -0.211, 1.063, 0.143, 0.03, brass, front)
            ring(0, -0.229, 1.063, 0.129, 0.008, gold, front)
            ball(0, -0.23, 1.063, 0.1, 0.019, 0.1, aged)
        box(0, 0, 2.261, 0.677, 0.457, 0.695, wood, 0.012)
        for r, y, m in [
            (0.308, -0.238, bronze),
            (0.287, -0.255, gold),
            (0.267, -0.26, paper),
            (0.18, -0.265, aged),
        ]:
            cyl(0, y, 2.26, r, 0.015, m, front, n=72)
        ring(0, -0.282, 2.26, 0.264, 0.009, brass, front)
        for i, t in enumerate(
            ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
        ):
            a = i * pi / 6
            text(t, 0.222 * sin(a), -0.271, 2.26 + 0.222 * cos(a), 0.061, ink, "Serif-Bold")
        for a, r in [(-0.44, 0.148), (0.51, 0.232)]:
            with item("hour" if r < 0.2 else "minute"):
                bar((0, -0.283, 2.26), (r * sin(a), -0.283, 2.26 + r * cos(a)), 0.008, black)
                ball(0.829 * r * sin(a), -0.282, 2.26 + 0.829 * r * cos(a), 0.014, 0.006, 0.014, iron)
        cyl(0, -0.284, 2.26, 0.023, 0.023, gold, front)
        for s in [-1, 0, 1]:
            lathe(
                s * 0.33,
                0,
                2.68,
                [(0.045, 0), (0.024, 0.024), (0.041, 0.059), (0.016, 0.109), (0, 0.143)],
                brass,
            )
        for s in [-1, 1]:
            tube(
                [
                    (s * 0.37, -0.21, 2.689),
                    (s * 0.267, -0.21, 2.702),
                    (s * 0.174, -0.21, 2.754),
                    (s * 0.092, -0.21, 2.768),
                    (s * 0.086, -0.21, 2.706),
                ],
                0.031,
                flame,
                bezier=True,
            )


def palm(x, y, height=1):
    foliage = [
        material("Palm " + c, c, 0.37, speckle=18) for c in ["163629", "284427", "3c542b", "243c2b"]
    ]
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
            bronze,
        )
        for i in range(24):
            a = i * tau / 24
            cyl(0.103 * cos(a), 0.103 * sin(a), 0.414, 0.009, 0.43, aged, n=10)
        for z, r in [(0.759, 0.211), (0.609, 0.119), (0.226, 0.12), (0.125, 0.171)]:
            ring(0, 0, z, r, 0.012, brass)
        lathe(
            0,
            0,
            0.764,
            [
                (0.117, 0),
                (0.209, 0.066),
                (0.23, 0.121),
                (0.23, 0.247),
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
        for i in range(20):
            a = tau * i / 20
            stem = R(0.774, 1.32)
            size = R(0.42, 0.84)
            if i % 2:
                stem *= 0.65
            m = rng.choice(foliage)
            with group((0, 0, 1.05), rot=(0, 0, a), scale=(1, 1, 1)):

                def at(t):
                    return (t * t * size, 0, stem * sin(t * 2.17))

                tube([at(t / 10) for t in range(11)], 0.004, m)
                for j in range(16):
                    t = 0.246 + 0.046 * j
                    x, _, z = at(t)
                    length = 0.065 + 0.121 * sin(j * pi / 16)
                    for side in [-1, 1]:
                        q = length * side
                        pts = [
                            (x, 0, z),
                            (x + 0.019, 0, z + 0.013),
                            (x + 0.045, q * 0.57, z + 0.02),
                            (x + 0.082, q * 0.54, z + 0.025),
                            (x + 0.139, q, z - length * 0.56),
                        ]
                        mesh("Palm leaf", pts, [(0, 1, 3, 2), (2, 3, 4)], m, True)


def east():
    with group(rot=(0, 0, -pi / 2)):
        with item("safe"):
            safe()
        with item("clock"):
            clock()
        with item("palm"):
            palm(-1.485, 2.57, 0.874)
        for s in [-1, 1]:
            sconce(s * 1.174, 2.084)
        light((0.345, 0.6, 2.28), 26, "ffda98", 1.22, (0.061, 2.61, 0.85), 0.84)
        light((-2.37, 1.02, 1.68), 15, "87c7ff", 1.25, (-1.8, 2.53, 1.25), 1.9)
