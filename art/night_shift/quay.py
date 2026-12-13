"""The private landing and pilot launch. Local +Y points out to the river."""

from room import trim
from studio import (
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cos,
    cyl,
    ebony,
    flame,
    front,
    group,
    hide,
    ink,
    iron,
    item,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    oak,
    pi,
    ring,
    rng,
    sin,
    steel,
    tau,
    text,
    tube,
    wood,
)

tar = material("Wet boards", "61432d", 0.29, coat=0.48)
slate = material("Slate", "43474a", 0.55)
painted = material("Dock green", "1b3838", 0.37, 0.29, coat=0.32)
wire = material("Hawser", "a38256", 0.79)
ship_white = material("Marine ivory", "fff3d5", 0.37, 0.16, coat=0.23)
enamel = material("Launch blue", "102e36", 0.27, 0.23, coat=0.49)
awning = material("Tarpaulin", "947652", 0.69)
oxide = material("Oxide", "653025", 0.54, 0.13)
glass = material("Lantern", "f6d7a8", 0.21, emit=("ffb358", 4.4))
bricks = [
    material("Brick" + str(i), v, 0.84)
    for i, v in enumerate(["624236", "704c3f", "55382f", "895642", "5c433a", "764638"])
]


def masonry(x, y, w, h):
    box(x, y + 0.085, h * 0.5, w, 0.154, h, slate)
    for j in range(int(h / 0.116)):
        left = x - w * 0.5
        right = left + w
        edge = left
        while edge < right - 0.015:
            length = min(right - edge, 0.279 if edge > left or j % 2 else 0.133)
            # Small depth changes catch the low light from the side. A 4 mm
            # arris survives the game export, so each brick reads as a block
            # set into recessed mortar. The jitter is a hash of the course
            # and position, so the set's random sequence is unchanged.
            jitter = sin(j * 12.9898 + edge * 78.233) * 43758.5453 % 1 - 0.5
            box(
                edge + length * 0.5,
                y + 0.006 - 0.004 * jitter,
                j * 0.116 + 0.055,
                length - 0.007,
                0.039,
                0.108,
                rng.choice(bricks),
                0.004,
            )
            edge += length
    box(x, y, h, w + 0.106, 0.402, 0.139, slate, 0.009)
    box(x, y, 0.192, w + 0.101, 0.181, 0.384, iron, 0.007)


def crate(x, y, z, w, angle):
    with group((x, y, z), rot=(0, 0, angle), scale=(w,) * 3):
        box(0, 0, 0.468, 0.96, 0.96, 0.89, ebony)
        for j in range(6):
            box(0, (j - 2.5) * 0.156, 0.934, 0.984, 0.152, 0.035, wood)
        for side in range(4):
            with group(rot=(0, 0, side * pi / 2)):
                for j in range(6):
                    box((j - 2.5) * 0.154, -0.484, 0.49, 0.15, 0.048, 0.893, oak)
                for s in [-1, 1]:
                    box(0, -0.512, 0.485 + s * 0.409, 1.032, 0.051, 0.114, wood, 0.006)
                    for dx in [-0.427, 0.427]:
                        cyl(dx, -0.54, 0.483 + s * 0.41, 0.015, 0.004, iron, front, n=8)
                box(0, -0.515, 0.484, 0.114, 0.044, 1.14, wood, 0.007, (0, 0.879, 0))
                for s in [-1, 1]:
                    box(s * 0.357, -0.54, 0.487, 0.028, 0.009, 0.948, iron)
                    box(s * 0.357, 0.002, 0.968, 0.028, 1.069, 0.014, iron)
                text("L.M.L.", 0.15, -0.514, 0.318, 0.097, ink, "Mono-Bold")
                text("LONDON", 0.15, -0.514, 0.247, 0.056, ink, "Mono-Regular")


def pier_lamp(x, y):
    with group((x, y, 0)):
        lathe(
            0,
            0,
            0,
            [
                (0.188, 0),
                (0.179, 0.114),
                (0.139, 0.165),
                (0.108, 0.28),
                (0.108, 0.686),
                (0.123, 0.731),
                (0.092, 0.783),
                (0.047, 0.828),
                (0.049, 2.514),
                (0.112, 2.642),
                (0.19, 2.717),
                (0.218, 2.74),
                (0.202, 2.774),
                (0, 2.774),
            ],
            painted,
        )
        for h, r in [(0.197, 0.137), (0.768, 0.115), (0.89, 0.056), (2.446, 0.068), (2.719, 0.187)]:
            ring(0, 0, h, r, 0.013, bronze)
        lathe(0, 0, 2.74, [(0.149, 0), (0.207, 0.397), (0.213, 0.459)], glass, n=8)
        for j in range(8):
            a = j * pi / 4
            bar(
                (0.159 * cos(a), 0.159 * sin(a), 2.745),
                (0.218 * cos(a), 0.218 * sin(a), 3.206),
                0.011,
                bronze,
            )
        lathe(
            0,
            0,
            3.185,
            [
                (0, 0),
                (0.239, 0),
                (0.245, 0.044),
                (0.149, 0.096),
                (0.057, 0.209),
                (0.033, 0.24),
                (0, 0.259),
            ],
            painted,
            n=8,
        )
        ball(0, 0, 3.479, 0.052, 0.052, 0.076, aged)
        light((0, 0, 2.64), 46, "ffb16b", 0.485, (0, 0, 0))
        light((0, -0.252, 2.93), 14, "ffaf65", 0.238)


def signal(x, y):
    with group((x, y, 0)):
        box(0, 0, 0.063, 0.487, 0.438, 0.126, iron, 0.016)
        for dx in [-0.186, 0.186]:
            for dy in [-0.161, 0.161]:
                cyl(dx, dy, 0.127, 0.027, 0.023, steel, n=6)
        lathe(
            0,
            0,
            0.121,
            [
                (0.137, 0),
                (0.137, 0.074),
                (0.073, 0.129),
                (0.062, 0.764),
                (0.136, 0.83),
                (0.147, 0.873),
                (0.182, 0.911),
                (0.181, 0.956),
                (0, 0.956),
            ],
            painted,
        )
        for z, r in [(0.265, 0.087), (0.89, 0.086), (0.984, 0.156), (1.073, 0.185), (1.504, 0.18)]:
            ring(0, 0, z, r, 0.011, brass)
        for j in range(6):
            a = tau * j / 6 + 0.516
            x = 0.171 * cos(a)
            y = 0.171 * sin(a)
            cyl(x, y, 1.29, 0.0085, 0.441, aged, n=10)
        for z in [1.093, 1.492]:
            cyl(0, 0, z, 0.192, 0.04, bronze)
        lathe(
            0,
            0,
            1.51,
            [(0.226, 0), (0.224, 0.022), (0.17, 0.069), (0.079, 0.106), (0.058, 0.146), (0, 0.146)],
            painted,
        )
        cyl(0, 0, 1.689, 0.041, 0.086, brass)
        ring(0, 0, 1.768, 0.056, 0.009, aged, front)
        cyl(0, -0.123, 0.951, 0.042, 0.253, brass, front)
        bar((0, -0.223, 0.951), (0.163, -0.223, 0.856), 0.016, brass)
        ball(0.163, -0.223, 0.856, 0.034, 0.037, 0.032, hide)


def bell():
    with group((0, 14.894, 0)):
        box(0, 0.014, 0.689, 0.147, 0.153, 1.379, ebony, 0.006)
        for z in [0.073, 0.817, 1.289]:
            box(0, 0.014, z, 0.177, 0.179, 0.065, bronze)
        # Wrought-iron bracket: a swept arm, a brace and a scroll between them.
        box(0, -0.066, 1.215, 0.074, 0.012, 0.36, iron, 0.004)
        tube([(0, -0.06, 1.37), (0, -0.15, 1.395), (0, -0.25, 1.392), (0, -0.294, 1.37)], 0.017, iron, bezier=True)
        tube([(0, -0.06, 1.06), (0, -0.11, 1.17), (0, -0.19, 1.3), (0, -0.25, 1.385)], 0.010, iron, bezier=True)
        ring(0, -0.135, 1.285, 0.034, 0.006, iron, rot=(0, pi / 2, 0))
        for z in (1.1, 1.33):
            cyl(0, -0.074, z, 0.011, 0.008, iron, front)
        cyl(0, -0.294, 1.299, 0.029, 0.156, bronze)
        lathe(
            0,
            -0.296,
            0.953,
            [
                (0.213, 0),
                (0.213, 0.016),
                (0.165, 0.049),
                (0.131, 0.098),
                (0.112, 0.225),
                (0.091, 0.259),
                (0.046, 0.284),
                (0.041, 0.308),
                (0, 0.308),
            ],
            brass,
            n=48,
        )
        for z, r in [(0.971, 0.208), (1.032, 0.143), (1.184, 0.111)]:
            ring(0, -0.296, z, r, 0.006, aged)
        ball(0, -0.30, 0.944, 0.047, 0.047, 0.065, bronze)
        tube(
            [(0, -0.30, 0.919), (0.009, -0.339, 0.848), (-0.019, -0.358, 0.767), (0.016, -0.368, 0.679)],
            0.012,
            wire,
            bezier=True,
        )
        ball(0.016, -0.367, 0.658, 0.029, 0.027, 0.029, brass)
        box(0, -0.083, 0.481, 0.379, 0.045, 0.148, iron)
        text("CALL", 0, -0.108, 0.487, 0.081, leaf, "Serif-Bold", spacing=1.39)


def notice():
    # Starboard warehouse. The four rows are in the boatman's direction.
    with group((3.873, 12.446, 1.602), rot=(0, 0, -pi / 2)):
        box(0, 0.035, 0, 1.737, 0.088, 1.213, ebony, 0.008)
        box(0, -0.018, 0, 1.658, 0.032, 1.141, painted, 0.005)
        trim(0, -0.039, 0, 1.621, 1.116, 0.017, 0.019, brass)
        text("TENDER   SIGNALS", 0, -0.047, 0.408, 0.151, leaf, "Serif-Bold", spacing=1.114)
        text("AS SEEN FROM THE RIVER", 0, -0.047, 0.272, 0.067, linen, "Mono-Bold")
        for row, (name, code) in enumerate(
            [("TERN", "RGWW"), ("SWIFT", "GWRG"), ("KESTREL", "WRGR"), ("HERON", "RRWG")]
        ):
            z = 0.121 - row * 0.159
            text(name, -0.455, -0.047, z, 0.092, linen, "Mono-Bold")
            for j, letter in enumerate(code):
                cyl(-0.031 + 0.213 * j, -0.049, z, 0.064, 0.014, aged, front, n=18)
                text(letter, -0.031 + 0.213 * j, -0.06, z, 0.088, linen, "Mono-Bold")
        light((0, -0.194, 0.62), 4, "ffe0b8", 1.4, (0, -0.069, -0.06), 0.052)
        cyl(0, -0.167, 0.651, 0.04, 1.46, aged, (0, pi / 2, 0))


def launch():
    # A clinker-built hull, tapering all the way down to its keel.
    ribs = [
        (-2.94, 0.028, 0.766),
        (-2.49, 0.416, 0.662),
        (-1.984, 0.607, 0.583),
        (-1.46, 0.694, 0.56),
        (-0.7, 0.743, 0.55),
        (0.13, 0.762, 0.555),
        (0.858, 0.731, 0.551),
        (1.63, 0.675, 0.579),
        (2.188, 0.561, 0.62),
        (2.443, 0.452, 0.655),
    ]
    with group((0, 16.396, -0.819)):
        for side in [-1, 1]:
            for k in range(6):
                pts = []
                for x, w, h in ribs:
                    for f in [k / 6, (k + 1) / 6]:
                        pts.append((x, w * side * (0.27 + 0.73 * sin(f * 1.53)), h * f))
                mesh(
                    "Clinker",
                    pts,
                    [(i, i + 1, i + 3, i + 2) for i in range(0, len(pts) - 2, 2)],
                    ship_white if k == 5 else enamel,
                    True,
                )
                tube([pts[j] for j in range(1, len(pts), 2)], 0.009, leaf if k == 4 else enamel)
            tube([(x, side * w, h + 0.013) for x, w, h in ribs], 0.036, flame)
            tube([(x, side * w, h - 0.108) for x, w, h in ribs], 0.012, aged)
        for i in range(len(ribs) - 1):
            x, w, h = ribs[i]
            u, b, t = ribs[i + 1]
            pts = [(x, -w, 0.475), (u, -b, 0.475), (u, b, 0.475), (x, w, 0.475)]
            mesh("Deck", pts, [(0, 1, 2, 3)], hide)
            bar((x, -w, 0.476), (x, w, 0.476), 0.009, ebony)
        box(2.435, 0, 0.378, 0.037, 0.874, 0.541, enamel)
        for x in [-1.89, -1.378, 1.426, 1.903]:
            box(x, 0, 0.537, 0.206, 1.204, 0.065, flame, 0.01)
        for x in [-0.983, 1.011]:
            for y in [-0.563, 0.563]:
                cyl(x, y, 1.056, 0.024, 1.094, brass)
        box(0.019, 0, 1.632, 2.188, 1.426, 0.126, awning, 0.061)
        for y in [-0.713, 0.713]:
            box(0.012, y, 1.574, 2.112, 0.024, 0.112, painted)
            text("PORT   OF   LONDON", 0.014, y - 0.014, 1.574, 0.064, leaf, "Serif-Bold")
        box(0.089, 0.032, 0.725, 0.967, 0.782, 0.5, painted, 0.037)
        box(0.089, 0.032, 0.972, 1.031, 0.852, 0.076, wood, 0.011)
        cyl(0.3, 0, 1.74, 0.144, 0.621, iron)
        cyl(0.3, 0, 2.031, 0.168, 0.092, oxide)
        cyl(0.3, 0, 2.076, 0.174, 0.024, bronze)
        bar((-0.874, 0.416, 0.552), (-0.874, 0.416, 1.056), 0.019, steel)
        ring(-0.874, 0.416, 1.056, 0.196, 0.018, flame, (0, pi / 2, 0))
        for j in range(6):
            a = tau * j / 6
            bar(
                (-0.874, 0.416, 1.056),
                (-0.874, 0.416 + 0.229 * cos(a), 1.056 + 0.229 * sin(a)),
                0.012,
                brass,
            )
        for x in [-1.844, 1.645]:
            cyl(x, -0.639, 0.652, 0.012, 0.208, brass)
            cyl(x, -0.639, 0.791, 0.058, 0.123, glass)
            cyl(x, -0.639, 0.856, 0.064, 0.016, brass)
        for x in [-1.497, 0.362, 1.214]:
            tube([(x, -0.547, 0.567), (x, -0.73, 0.674), (x, -0.829, 0.513)], 0.012, wire)
            ring(x, -0.826, 0.404, 0.156, 0.057, black, front)


def quay():
    with group(rot=(0, 0, pi)):
        with item("landing"):
            box(0, 12.688, -0.12, 8.52, 4.998, 0.174, ebony)
            for j in range(27):
                y = 10.274 + j * 0.186
                for side in [-1, 1]:
                    box(
                        2.106 * side,
                        y,
                        -0.022,
                        4.205,
                        0.181,
                        0.041,
                        rng.choice([wood, ebony, wood]),
                        0.004,
                    )
                    for x in [0.105, 4.036]:
                        cyl(x * side, y, -0.001, 0.009, 0.004, steel, n=8)
            box(0, 15.211, -0.326, 8.459, 0.193, 0.636, ebony, 0.012)
            for x in [-3.83, -1.665, 1.665, 3.83]:
                cyl(x, 15.171, -0.477, 0.134, 1.662, ebony)
                for z in [-0.27, 0.109, 0.297]:
                    ring(x, 15.171, z, 0.132, 0.018, iron)
                cyl(x, 15.174, 0.361, 0.142, 0.037, aged)
            for side in [-1, 1]:
                with group((2.45 * side, 10.309, 0), rot=(0, 0, pi)):
                    masonry(0, 0, 3.601, 4.126)
                with group((4.184 * side, 12.1, 0), rot=(0, 0, -pi / 2 * side)):
                    masonry(0, 0, 3.897, 3.328)
                    for x in [-1.789, 1.787]:
                        box(x, -0.097, 1.674, 0.163, 0.199, 3.365, iron)
                    box(0, -0.041, 0.684, 3.795, 0.159, 0.081, bronze)
                box(0.631 * side, 10.304, 1.119, 0.161, 0.179, 2.238, ebony)
                pier_lamp(side * 3.471, 14.133)
                for a, b in [(0.173, 1.621), (1.642, 3.879)]:
                    tube(
                        [
                            (side * (a + (b - a) * j / 20), 15.067, 0.789 - 0.228 * sin(j * pi / 20))
                            for j in range(21)
                        ],
                        0.023,
                        wire,
                    )
                for x in [0.172, 1.633, 3.886]:
                    cyl(x * side, 15.059, 0.389, 0.041, 0.879, painted)
                    ball(x * side, 15.059, 0.817, 0.061, 0.061, 0.061, brass)
            box(0, 10.272, 3.212, 1.427, 0.104, 2.057, painted)
            box(0, 10.372, 2.427, 1.812, 0.136, 0.298, ebony)
            text("S T A G E    4", 0, 10.452, 2.428, 0.163, leaf, "Serif-Bold", (pi / 2, 0, pi))
            with item("gate"):
                for z in [0.638, 1.497]:
                    trim(0, 10.266, z, 1.017, 0.679, 0.024, 0.026, ebony)
            # Sky and reflected horizon light. The web shader adds the wet
            # reflection at run time, from the player's own view direction.
            light((0, 12.793, 4.64), 827, "abc9ed", 6.819, (0, 12.81, 0), 4.857)
            light((-2.25, 18, 3.25), 455, "ffc58d", 3.72, (1.3, 12.08, 1.356), 1.954)
        with item("freight"):
            crate(-3.419, 11.34, 0.01, 0.964, -0.238)
            crate(-2.392, 11.343, 0.01, 0.878, 0.099)
            crate(-3.379, 11.346, 0.974, 0.707, 0.165)
            crate(-3.32, 12.402, 0.01, 0.72, 0.236)
            crate(3.169, 11.156, 0, 0.78, -0.129)
            for x, y in [(3.037, 13.843), (3.501, 13.414)]:
                lathe(
                    x,
                    y,
                    0,
                    [(0.26, 0), (0.268, 0.133), (0.298, 0.409), (0.261, 0.811), (0, 0.813)],
                    wood,
                )
                for z, r in [(0.019, 0.256), (0.221, 0.279), (0.604, 0.277), (0.789, 0.262)]:
                    ring(x, y, z, r, 0.019, iron)
        with item("berths"):
            notice()
        for i, x in enumerate([-2.456, -0.866, 0.866, 2.456]):
            with item("signal-" + str(i)):
                signal(x, 14.728)
        with item("bell"):
            bell()
        with item("launch"):
            launch()
