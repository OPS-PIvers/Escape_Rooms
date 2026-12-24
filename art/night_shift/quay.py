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
    opalescent,
    pi,
    ring,
    rng,
    sin,
    steel,
    tau,
    text,
    tube,
    up_close,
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


def crate(x, y, z, w, angle, stencil="L.M.L.", stencil_sub="LONDON"):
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
                text(stencil, 0.15, -0.514, 0.318, 0.097, ink, "Mono-Bold")
                text(stencil_sub, 0.15, -0.514, 0.247, 0.056, ink, "Mono-Regular")


def pier_lamp(x, y, paint=painted):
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
            paint,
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
            paint,
            n=8,
        )
        ball(0, 0, 3.479, 0.052, 0.052, 0.076, aged)
        # The panes shine out over the rim of the cup, so the post below it
        # stands in shade and the pool on the boards begins a step away.
        for sx in (-1, 1):
            for sy in (-1, 1):
                near = x * sx > 0
                at = (0.27 * sx, 0.27 * sy, 2.83)
                light(at, 13 if near else 40, "ffb16b", 0.2, (at[0] + 0.77 * sx, at[1] + 0.77 * sy, 1.7))
        light((0, -0.252, 2.93), 12, "ffaf65", 0.238)


def signal(x, y, paint=painted):
    with group((x, y, 0)), up_close():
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
            paint,
            n=72,
        )
        for z, r in [(0.265, 0.087), (0.89, 0.086), (0.984, 0.156), (1.073, 0.185), (1.504, 0.18)]:
            ring(0, 0, z, r, 0.011, brass, n=72)
        for j in range(6):
            a = tau * j / 6 + 0.516
            x = 0.171 * cos(a)
            y = 0.171 * sin(a)
            cyl(x, y, 1.29, 0.0085, 0.441, aged, n=10)
        for z in [1.093, 1.492]:
            cyl(0, 0, z, 0.192, 0.04, bronze, b=0.004, n=72)
        lathe(
            0,
            0,
            1.51,
            [(0.226, 0), (0.224, 0.022), (0.17, 0.069), (0.079, 0.106), (0.058, 0.146), (0, 0.146)],
            paint,
            n=72,
        )
        cyl(0, 0, 1.689, 0.041, 0.086, brass)
        ring(0, 0, 1.768, 0.056, 0.009, aged, front)
        # The lever turns on a stepped boss, held by a capped nut.
        lathe(0, 0, 0.951, [(0.034, 0.12), (0.034, 0.172), (0.0415, 0.18), (0.043, 0.186), (0.043, 0.231), (0.0405, 0.2375),
                            (0.036, 0.2405), (0.0315, 0.2405), (0.0285, 0.237), (0, 0.237)], brass, 48, front)
        ring(0, -0.176, 0.951, 0.037, 0.005, aged, front)
        lathe(0, -0.237, 0.951, [(0.0185, 0), (0.0185, 0.0085), (0.0165, 0.0105), (0, 0.0105)], bronze, 6, front)
        ball(0, -0.2475, 0.951, 0.0095, 0.006, 0.0095, bronze, n=16)
        bar((0, -0.223, 0.951), (0.163, -0.223, 0.856), 0.016, brass)
        ball(0.163, -0.223, 0.856, 0.034, 0.037, 0.032, hide)


def bell(plate="CALL"):
    box(0, 0.014, 0.689, 0.147, 0.153, 1.379, ebony, 0.006)
    for z in [0.073, 0.817, 1.289]:
        box(0, 0.014, z, 0.177, 0.179, 0.065, bronze)
    # Wrought-iron bracket: a swept arm, a brace and a scroll between them.
    box(0, -0.066, 1.215, 0.074, 0.012, 0.36, iron, 0.004)
    # The arm ends in a flattened eye, and a bolt through it holds the bell's
    # crown.
    tube([(0, -0.06, 1.385), (0, -0.13, 1.412), (0, -0.21, 1.418), (0, -0.262, 1.413)], 0.0145, iron, bezier=True)
    lathe(0, -0.294, 1.396, [(0, 0), (0.033, 0), (0.0375, 0.005), (0.0375, 0.029), (0.033, 0.034), (0, 0.034)], iron, 40)
    lathe(0, -0.294, 1.377, [(0.029, -0.002), (0.0315, 0.002), (0.0315, 0.008), (0.024, 0.013), (0.021, 0.02)], bronze, 40)
    lathe(0, -0.294, 1.43, [(0.019, 0), (0.019, 0.003), (0.0165, 0.0035), (0.0165, 0.012), (0.013, 0.015), (0, 0.0155)], iron, 6)
    tube([(0, -0.06, 1.06), (0, -0.11, 1.17), (0, -0.18, 1.3), (0, -0.225, 1.41)], 0.010, iron, bezier=True)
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
        material("Rope hawser, hanging", "a08a63", 0.86),
        bezier=True,
    )
    ball(0.016, -0.367, 0.658, 0.029, 0.027, 0.029, brass)
    box(0, -0.083, 0.481, 0.379, 0.045, 0.148, iron)
    text(plate, 0, -0.108, 0.487, 0.081, leaf, "Serif-Bold", spacing=1.39)


DISCS = {
    "R": material("Signal enamel red", "8c2418", 0.3, coat=0.4),
    "G": material("Signal enamel green", "1c6a44", 0.3, coat=0.4),
    "W": material("Signal enamel white", "e2dcc8", 0.3, coat=0.4),
}


def notice(paint=painted):
    # Starboard warehouse. The four rows are in the boatman's direction.
    box(0, 0.035, 0, 1.737, 0.088, 1.213, ebony, 0.008)
    box(0, -0.018, 0, 1.658, 0.032, 1.141, paint, 0.005)
    trim(0, -0.039, 0, 1.621, 1.116, 0.017, 0.019, brass)
    text("TENDER   SIGNALS", 0, -0.047, 0.408, 0.151, leaf, "Serif-Bold", spacing=1.114)
    text("AS SEEN FROM THE RIVER", 0, -0.047, 0.272, 0.066, linen, "Sans-Bold", spacing=1.12)
    for row, (name, code) in enumerate(
        [("TERN", "RGWW"), ("SWIFT", "GWRG"), ("KESTREL", "WRGR"), ("HERON", "RRWG")]
    ):
        z = 0.121 - row * 0.159
        text(name, -0.455, -0.047, z, 0.098, linen, "Sans-Bold", spacing=1.1)
        for j, letter in enumerate(code):
            # A disc of the lamp's own colour in a brass rim, lettered for
            # anyone who can't tell red from green.
            x = -0.031 + 0.213 * j
            cyl(x, -0.047, z, 0.067, 0.012, aged, front, n=36)
            cyl(x, -0.051, z, 0.059, 0.012, DISCS[letter], front, n=36)
            text(letter, x, -0.0585, z, 0.084, ink if letter == "W" else linen, "Sans-Bold")
    cyl(0, -0.2, 0.655, 0.034, 1.3, aged, (0, pi / 2, 0))
    box(0, -0.194, 0.6225, 1.22, 0.026, 0.008, opalescent, 0.003)
    for side in (-1, 1):
        ball(side * 0.652, -0.2, 0.655, 0.012, 0.034, 0.034, aged)
        cyl(side * 0.44, 0.0, 0.575, 0.028, 0.012, aged, front, n=20)
        bar((side * 0.44, 0.0, 0.575), (side * 0.44, -0.2, 0.655), 0.0085, aged)
