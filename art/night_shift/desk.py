"""The director's desk, modelled from the seated writer's point of view."""

from room import ledgers, trim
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
    ebony,
    flame,
    front,
    gold,
    green,
    group,
    hide,
    ink,
    item,
    ivory,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    paper,
    pi,
    ring,
    rng,
    shader,
    sin,
    steel,
    tau,
    text,
    tube,
    wood,
)

# Author drawer fronts, paper, typography and the lamp in a common frame.
# In the room the director sits with their back to the window, facing the door.
DESK_OFFSET = 2.303


def writers_side():
    return group((0, DESK_OFFSET, 0), rot=(0, 0, pi))


def panelling():
    """Raised and fielded panels on the visitor side of the desk."""
    box(0, 1.807, 0.433, 1.145, 0.07, 0.466, ebony, 0.009)
    for x, w, h, z in [
        (0, 1.045, 0.433, 0.436),
        (-0.82, 0.484, 0.497, 0.384),
        (0.82, 0.484, 0.497, 0.384),
    ]:
        y = 1.844 if x == 0 else 1.887
        trim(x, y, z, w, h, 0.034, 0.029, wood)
        trim(x, y + 0.008, z, w - 0.058, h - 0.058, 0.006, 0.016, aged)
        trim(x, y + 0.002, z, w - 0.069, h - 0.069, 0.012, 0.011, ebony)
        box(x, y + 0.003, z, w - 0.098, 0.025, h - 0.098, flame, 0.012)
        trim(x, y + 0.016, z, w - 0.127, h - 0.127, 0.003, 0.002, aged)
        if x:
            for side in (-1, 1):
                for end in (1.077, 1.827):
                    lathe(
                        x + side * 0.201,
                        end,
                        0,
                        [(0, 0), (0.047, 0), (0.058, 0.01), (0.06, 0.034), (0.05, 0.049), (0, 0.052)],
                        ebony,
                        n=24,
                    )
    # Twin brass stringing, with a carved apron below the writing surface.
    for z in (0.679, 0.714):
        box(0, 1.903, z, 2.256, 0.009, 0.004, aged)
    box(0, 1.851, 0.207, 1.082, 0.046, 0.034, wood, 0.007)


def base():
    # Crown, edge banding and the inset writing surface.
    for z, w, d, h, m, b in [
        (0.697, 2.27, 0.954, 0.064, ebony, 0.006),
        (0.727, 2.326, 0.979, 0.018, wood, 0.006),
        (0.74, 2.36, 1.017, 0.01, brass, 0.003),
        (0.76, 2.376, 1.026, 0.04, ebony, 0.009),
        (0.783, 2.396, 1.042, 0.021, flame, 0.006),
        (0.795, 2.39, 1.04, 0.01, flame, 0.004),
    ]:
        box(0, 1.423, z, w, d, h, m, b)
    for side in [-1, 1]:
        # Open bays behind the six working drawer fronts.
        box(side * 0.82, 1.783, 0.372, 0.55, 0.2, 0.642, ebony, 0.012)
        for edge in [-1, 1]:
            box(side * 0.82 + edge * 0.26, 1.46, 0.372, 0.032, 0.858, 0.632, wood, 0.006)
        for shelf in range(4):
            box(side * 0.82, 1.427, 0.139 + shelf * 0.167, 0.52, 0.789, 0.009, ebony)
        for z in [0.069, 0.117, 0.637]:
            box(side * 0.82, 1.46, z, 0.587, 0.89, 0.042, ebony, 0.01)
        for i in range(3):
            z = 0.223 + i * 0.167
            with item(f"desk-{int(side > 0)}-{i}"):
                box(side * 0.82, 1.019, z, 0.487, 0.042, 0.148, flame, 0.009)
                box(side * 0.82, 1.251, z - 0.065, 0.458, 0.433, 0.018, ebony)
                for edge in [-1, 1]:
                    box(side * 0.82 + edge * 0.223, 1.257, z, 0.016, 0.428, 0.143, wood)
                box(side * 0.82, 1.46, z, 0.442, 0.016, 0.142, wood)
                trim(side * 0.82, 0.994, z, 0.44, 0.119, 0.014, 0.009, wood)
                for j in [-0.07, 0.07]:
                    cyl(side * 0.82 + j, 0.975, z + 0.012, 0.018, 0.028, aged, front)
                tube(
                    [
                        (side * 0.82 + t, 0.955, z + 0.012 - 0.039 * sin(pi * (t + 0.07) / 0.14))
                        for t in [-0.07, -0.06, -0.03, 0, 0.03, 0.06, 0.07]
                    ],
                    0.005,
                    brass,
                    bezier=True,
                )
    box(0, 1.38, 0.607, 1.122, 0.725, 0.114, wood, 0.009)
    trim(0, 1.008, 0.607, 0.994, 0.081, 0.012, 0.012, ebony)
    cyl(0, 0.991, 0.601, 0.019, 0.02, brass, front)
    box(0, 0.978, 0.601, 0.006, 0.012, 0.016, black)
    with group((-0.035, 1.307, 0.8), rot=(0, 0, -0.015)):
        box(0, 0, 0.003, 0.989, 0.61, 0.006, green, 0.002)
        for w in [0.46, 0.465, 0.473]:
            for s in [-1, 1]:
                box(s * w, 0, 0.0061, 0.0015, 2 * (w - 0.19), 0.00015, leaf, 0)
                box(0, s * (w - 0.19), 0.0061, w * 2, 0.0015, 0.00015, leaf, 0)
        for sx in [-1, 1]:
            for sy in [-1, 1]:
                mesh(
                    "Leather corner",
                    [
                        (sx * 0.492, sy * 0.304, 0.0064),
                        (sx * 0.355, sy * 0.304, 0.0064),
                        (sx * 0.492, sy * 0.166, 0.0064),
                    ],
                    [(0, 1, 2)],
                    hide,
                )
                bar((sx * 0.354, sy * 0.301, 0.0069), (sx * 0.489, sy * 0.166, 0.0069), 0.0009, leaf)


def lamp():
    enamel = material("Emerald opaline", "027047", 0.158, emit=("009354", 0.57), coat=0.48)
    hot = material("Lamp bulb", "fff9df", 0.13, emit=("ffe4a9", 10))
    with group((-0.671, 1.437, 0.8), rot=(0, 0, 0.253)):
        body = [
            (0, 0),
            (0.133, 0),
            (0.137, 0.004),
            (0.138, 0.011),
            (0.133, 0.016),
            (0.123, 0.018),
            (0.121, 0.024),
            (0.118, 0.027),
            (0.111, 0.028),
            (0.105, 0.034),
            (0.102, 0.042),
            (0.093, 0.049),
            (0.072, 0.052),
            (0.056, 0.053),
            (0.047, 0.057),
            (0.044, 0.064),
            (0.034, 0.069),
            (0.023, 0.077),
            (0.018, 0.086),
            (0.018, 0.098),
            (0.025, 0.105),
            (0.025, 0.112),
            (0.019, 0.117),
            (0.014, 0.128),
            (0.013, 0.246),
            (0.019, 0.253),
            (0.021, 0.26),
            (0.019, 0.265),
            (0.013, 0.27),
            (0.013, 0.284),
            (0.023, 0.291),
            (0.025, 0.298),
            (0.018, 0.303),
            (0, 0.304),
        ]
        lathe(0, 0, 0, body, brass, 64)
        for r, z in [(0.131, 0.017), (0.105, 0.037), (0.021, 0.106), (0.018, 0.253)]:
            ring(0, 0, z, r, 0.0026, bronze)
        for s in [-1, 1]:
            tube(
                [
                    (0, 0, 0.272),
                    (s * 0.049, 0, 0.274),
                    (s * 0.14, 0, 0.258),
                    (s * 0.195, 0, 0.278),
                    (s * 0.206, 0, 0.322),
                    (s * 0.206, 0, 0.388),
                ],
                0.0085,
                brass,
                bezier=True,
            )
            ball(s * 0.206, 0, 0.383, 0.015, 0.016, 0.017, brass)
            cyl(s * 0.198, 0, 0.386, 0.024, 0.018, aged, (0, pi / 2, 0))
            cyl(s * 0.218, 0, 0.386, 0.013, 0.022, brass, (0, pi / 2, 0))
            cyl(s * 0.224, 0, 0.386, 0.016, 0.007, gold, (0, pi / 2, 0))
            ball(s * 0.23, 0, 0.386, 0.004, 0.009, 0.009, brass)
        with group((0, -0.006, 0.364), rot=(-0.072, 0, 0)):
            # Closed ends, rolled glass lip and a cream inner reflector.
            profile = [
                (0, -0.193),
                (0.064, -0.193),
                (0.082, -0.19),
                (0.091, -0.184),
                (0.096, -0.17),
                (0.097, -0.162),
                (0.097, 0.162),
                (0.096, 0.17),
                (0.091, 0.184),
                (0.082, 0.19),
                (0.064, 0.193),
                (0, 0.193),
            ]
            lathe(0, 0, 0, profile, enamel, 64, (pi / 2, 0, pi / 2), pi)
            # Rotate the long axis onto X, with the arc above the XY plane.
            for shift in [-1, 1]:
                bar((-0.168, 0.097 * shift, 0), (0.168, 0.097 * shift, 0), 0.0038, enamel)
                bar((-0.172, 0.092 * shift, -0.001), (0.172, 0.092 * shift, -0.001), 0.0024, hot)
            box(0, 0, 0.001, 0.346, 0.187, 0.005, hot)
            ball(0, 0, 0.011, 0.093, 0.032, 0.032, hot)
            pool = light((0, -0.027, -0.025), 10, "ffce83", 0.275, (0, -0.1, -0.4), 0.147)
            glow = light((0, -0.024, -0.049), 2, "ffce91", 0.05)
        for i in range(28):
            ball(0.147, -0.05, 0.36 - 0.005 * i, 0.0021, 0.0021, 0.0021, gold, n=10)
        bar((0.147, -0.05, 0.36), (0.147, -0.05, 0.21), 0.00085, brass)
        lathe(
            0.147,
            -0.05,
            0.182,
            [(0, 0), (0.007, 0.008), (0.007, 0.013), (0.003, 0.02), (0.003, 0.034)],
            brass,
            n=16,
        )

    def set_lit(on):
        shader(enamel).inputs["Emission Strength"].default_value = 0.57 if on else 0
        shader(hot).inputs["Emission Strength"].default_value = 10 if on else 0
        pool.hide_render = glow.hide_render = not on

    return set_lit


def stationery():
    wax = material("Vermilion wax", "a32213", 0.37, speckle=54, coat=0.21)
    # Large letter on top of a partly completed cargo manifest.
    with item("ledger"), group((-0.088, 1.317, 0.807), rot=(0, 0, 0.137)):
        for i in range(3):
            box(0, 0, 0.00023 + i * 0.0005, 0.308, 0.402, 0.00042, linen, 0, (0, 0, i * -0.031))
        with group((0, 0, 0.0017), rot=(0, 0, -0.062)):
            text("LONDON  ·  MERCANTILE     LINE", 0, 0.167, 0.0002, 0.013, ink, "Serif-Bold", (0, 0, 0))
            text(
                "PORT  OF  LONDON     /     INWARD  CARGO",
                0,
                0.149,
                0.0002,
                0.006,
                ink,
                "Serif-Regular",
                (0, 0, 0),
            )
            for i in range(17):
                box(0, 0.127 - i * 0.019, 0.0001, 0.276, 0.0007, 0.0001, aged, 0)
            for j in [-0.138, -0.11, -0.036, 0.064, 0.101, 0.138]:
                box(j, -0.025, 0.0001, 0.0008, 0.305, 0.0001, aged, 0)
            for i in range(3):
                for j in [-0.086, 0.111]:
                    text(
                        rng.choice(["DOVER", "12 / 03", "51.8", "1826", "9 10s"]),
                        j,
                        0.117 - i * 0.019,
                        0.0004,
                        0.007,
                        ink,
                        "Mono-Regular",
                        (0, 0, 0),
                    )
    with item("letter"), group((-0.016, 1.219, 0.81), rot=(0, 0, -0.153)):
        box(0, 0, 0.0018, 0.338, 0.211, 0.0036, paper, 0.0009)
        for side in [-1, 1]:
            bar((side * 0.168, -0.104, 0.0037), (0, 0.027, 0.0037), 0.00052, aged)
        mesh(
            "Folded flap",
            [
                (-0.169, 0.105, 0.0038),
                (0.169, 0.105, 0.0038),
                (0.008, -0.031, 0.005),
                (-0.008, -0.031, 0.005),
            ],
            [(0, 3, 2, 1)],
            linen,
        )
        for side in [-1, 1]:
            bar((side * 0.169, 0.105, 0.004), (side * 0.006, -0.031, 0.005), 0.00052, aged)
        with group((0, -0.019, 0.006)):
            cyl(0, 0, 0, 0.028, 0.005, wax, n=36)
            for i in range(12):
                a = tau * i / 12
                ball(0.025 * cos(a), 0.025 * sin(a), 0, 0.007, 0.006, R(0.002, 0.0036), wax, n=12)
            ring(0, 0, 0.003, 0.02, 0.0018, wax)
            text("A", 0, 0, 0.004, 0.032, wax, "Serif-Bold", (0, 0, 0), depth=0.0014)
    # Fountain pen, tilted across the blotter.
    with group((0.255, 1.236, 0.817), rot=(0, pi / 2, 1.183)):
        lathe(
            0,
            0,
            0,
            [
                (0, -0.131),
                (0.007, -0.13),
                (0.009, -0.115),
                (0.009, 0.014),
                (0.011, 0.016),
                (0.011, 0.101),
                (0.009, 0.112),
                (0, 0.114),
            ],
            black,
        )
        for r, a, h in [
            (0.011, 0.021, 0.004),
            (0.0115, 0.031, 0.002),
            (0.010, 0.10, 0.002),
            (0.009, -0.11, 0.002),
        ]:
            cyl(0, 0, a, r, h, gold)
        tube(
            [(-0.01, 0, 0.099), (-0.015, 0, 0.09), (-0.015, 0, 0.042), (-0.012, 0, 0.038)],
            0.0019,
            brass,
            bezier=True,
        )
    # Heavy glass inkwell, brass cap.
    with group((-0.392, 1.625, 0.8), rot=(0, 0, 0.107)):
        box(0, 0, 0.011, 0.178, 0.149, 0.022, ebony, 0.009)
        box(0, 0, 0.026, 0.152, 0.133, 0.012, brass, 0.005)
        box(0, 0, 0.063, 0.101, 0.101, 0.071, black, 0.016)
        cyl(0, 0, 0.098, 0.047, 0.012, brass)
        cyl(0, 0, 0.11, 0.034, 0.02, black)
        lathe(
            0,
            0,
            0.12,
            [(0.04, 0), (0.041, 0.006), (0.032, 0.01), (0.015, 0.014), (0.008, 0.023), (0, 0.027)],
            brass,
        )
    # Wire spectacles.
    with group((-0.327, 1.357, 0.817), rot=(0, 0, 0.19)):
        for side in [-1, 1]:
            ring(side * 0.05, 0, 0, 0.041, 0.0019, gold, n=36)
            tube(
                [
                    (side * 0.09, 0, 0),
                    (side * 0.098, 0.012, 0.001),
                    (side * 0.095, 0.138, -0.002),
                    (side * 0.086, 0.174, -0.005),
                ],
                0.0022,
                aged,
                bezier=True,
            )
        tube([(-0.009, 0, 0), (0, 0.007, 0.004), (0.009, 0, 0)], 0.002, brass, bezier=True)
    with item("stamp"):
        top = 0.80 + ledgers(0.431, 1.689, 0.80, 3, 1.03)
        # Ink stamp.
        with group((0.467, 1.7, top), rot=(0, 0, -0.13)):
            lathe(
                0,
                0,
                0,
                [
                    (0.035, 0),
                    (0.037, 0.012),
                    (0.027, 0.018),
                    (0.011, 0.035),
                    (0.012, 0.062),
                    (0.022, 0.075),
                    (0.023, 0.093),
                    (0.013, 0.107),
                    (0, 0.111),
                ],
                hide,
            )


def telephone():
    bakelite = material("Bakelite", "171414", 0.21, 0.08, coat=0.47)
    cord = material("Braided wire", "211d18", 0.73, micro=490)
    with group((0.784, 1.398, 0.8), rot=(0, 0, -0.39)):
        box(0, 0, 0.018, 0.334, 0.331, 0.036, bakelite, 0.017)
        box(0, 0, 0.05, 0.307, 0.297, 0.061, bakelite, 0.026)
        # Faceted sloping base of a GPO style telephone.
        pts = []
        polygons = []
        body = [(-0.144, 0.042), (-0.144, 0.074), (0.038, 0.226), (0.127, 0.226), (0.145, 0.058)]
        for x in [-0.142, 0.142]:
            for y, z in body:
                w = 1 - max(0, z - 0.072) * 1.07
                pts.append((x * w, y, z))
        polygons.append(tuple(range(5)))
        polygons.append(tuple(range(9, 4, -1)))
        for i in range(5):
            j = (i + 1) % 5
            polygons.append((i, j, j + 5, i + 5))
        body = mesh("Telephone", pts, polygons, bakelite)
        bevel = body.modifiers.new("Moulded edges", "BEVEL")
        bevel.width = 0.018
        bevel.segments = 5
        with group((0, -0.055, 0.155), rot=(0.692, 0, 0)):
            cyl(0, 0, 0, 0.109, 0.026, bakelite, n=64)
            cyl(0, 0, 0.014, 0.091, 0.006, ivory, n=64)
            cyl(0, 0, 0.021, 0.101, 0.009, black, n=64)
            for r in [0.096, 0.056, 0.047]:
                ring(0, 0, 0.026, r, 0.002, brass)
            cyl(0, 0, 0.027, 0.04, 0.005, paper)
            text("LON", 0, 0.008, 0.031, 0.016, ink, "Sans-Bold", (0, 0, 0))
            text("2038", 0, -0.007, 0.031, 0.015, ink, "Serif-Bold", (0, 0, 0))
            for i in range(10):
                a = 0.22 + 0.522 * i
                x, y = 0.076 * cos(a), 0.076 * sin(a)
                cyl(x, y, 0.026, 0.014, 0.002, bronze, n=24)
                cyl(x, y, 0.027, 0.011, 0.002, ivory, n=24)
                text(str((i + 1) % 10), x, y, 0.029, 0.015, ink, "Sans-Bold", (0, 0, 0))
                ring(x, y, 0.028, 0.014, 0.0015, aged, n=24)
            box(0.071, -0.063, 0.039, 0.041, 0.017, 0.01, steel, rot=(0, 0, -0.41))
        for s in [-1, 1]:
            for y in [0.043, 0.117]:
                box(s * 0.09, y, 0.231, 0.043, 0.036, 0.092, bakelite, 0.014)
            with group((s * 0.167, 0.08, 0.268), rot=(0, -s * 0.34, 0)):
                lathe(
                    0,
                    0,
                    -0.062,
                    [
                        (0, 0),
                        (0.06, 0),
                        (0.062, 0.007),
                        (0.062, 0.016),
                        (0.051, 0.021),
                        (0.043, 0.047),
                        (0.041, 0.076),
                        (0.034, 0.096),
                        (0.02, 0.102),
                        (0, 0.103),
                    ],
                    bakelite,
                    n=48,
                )
                ring(0, 0, -0.051, 0.061, 0.0014, aged)
        box(0, 0.081, 0.262, 0.309, 0.055, 0.044, bakelite, 0.016)
        box(0, 0.081, 0.279, 0.287, 0.047, 0.023, bakelite, 0.01)
        tube(
            [
                (-0.171, 0.103, 0.229),
                (-0.216, 0.12, 0.198),
                (-0.225, 0.131, 0.048),
                (-0.214, 0.047, 0.008),
                (-0.199, -0.112, 0.008),
                (-0.257, -0.165, 0.006),
                (-0.311, -0.119, 0.006),
                (-0.225, 0.093, 0.006),
                (-0.134, 0.216, 0.007),
                (0.173, 0.198, 0.01),
                (0.168, 0.106, 0.038),
            ],
            0.005,
            cord,
            bezier=True,
        )


def chair():
    with group((0, 1.731, 0), rot=(0, 0, -0.045)):
        box(0, 0, 0.45, 0.68, 0.64, 0.093, ebony, 0.014)
        box(0, 0, 0.535, 0.65, 0.61, 0.127, hide, 0.061)
        for s in [-1, 1]:
            box(s * 0.321, 0.006, 0.72, 0.082, 0.665, 0.073, hide, 0.033)
            for j in [-1, 1]:
                cyl(0.272 * s, 0.237 * j, 0.237, 0.034, 0.47, bronze)
        # Diamond buttoned padding on a curved back.
        with group((0, 0.228, 0.89), rot=(-0.1, 0, 0)):
            pts = []
            faces = []
            cols = 92
            for j in range(75):
                v = j / 74
                for i in range(cols + 1):
                    u = i / cols
                    x = (u - 0.5) * 0.678
                    z = (v - 0.5) * 0.695 - 0.043 * abs(u - 0.5) ** 2 * 4 * v
                    puff = abs(sin(pi * (4 * u + 3 * v)) * sin(pi * (4 * u - 3 * v))) ** 0.41
                    y = -0.054 * puff - 0.568 * x * x
                    pts.append((x, y, z))
                    if j * i:
                        k = len(pts) - 1
                        faces.append((k - cols - 2, k - cols - 1, k, k - 1))
            mesh("Quilted backrest", pts, faces, hide, True)
            # The back is visible from the aisle between the desk and window.
            back = []
            for row in range(2):
                for i in range(cols + 1):
                    x, y, z = pts[row * (len(pts) - cols - 1) + i]
                    back.append((x, 0.014 - 0.568 * x * x, z))
            mesh(
                "Leather backing",
                back,
                [(i, i + cols + 1, i + cols + 2, i + 1) for i in range(cols)],
                hide,
                True,
            )
            tube(back[cols + 1 :], 0.009, ebony)
            for i in range(1, 8):
                for j in range(1, 6):
                    if (i + j) % 2:
                        continue
                    u = i / 8
                    v = j / 6
                    x = (u - 0.5) * 0.678
                    z = (v - 0.5) * 0.695 - 0.043 * (u - 0.5) ** 2 * 4 * v
                    ball(x, -0.568 * x * x - 0.022, z, 0.012, 0.008, 0.012, hide)
            tube(pts[-cols - 1 :], 0.023, hide)
            tube([(x, y - 0.019, z + 0.014) for x, y, z in pts[-cols - 1 :]], 0.003, leaf)
            for i in range(0, cols, 3):
                x, y, z = pts[-1 - i]
                ball(x, y - 0.022, z, 0.004, 0.004, 0.004, brass, n=10)
            for s in [-1, 1]:
                cyl(0.339 * s, -0.068, -0.035, 0.024, 0.682, hide)


def furniture():
    with writers_side():
        with item("desk"):
            base()
            panelling()
        with item("lamp"):
            set_lit = lamp()
        with item("stationery"):
            stationery()
        with item("phone"):
            telephone()
        with item("cup"):
            cup()
    with item("chair"):
        chair()
    return set_lit


def cup():
    porcelain = material("Bone china", "e5dbc1", 0.21, coat=0.37)
    coffee = material("Cold coffee", "281203", 0.13)
    with group((-0.849, 1.136, 0.8), rot=(0, 0, -0.31)):
        lathe(
            0,
            0,
            0.002,
            [
                (0, 0),
                (0.045, 0),
                (0.049, 0.003),
                (0.082, 0.011),
                (0.097, 0.024),
                (0.097, 0.027),
                (0.093, 0.027),
                (0.077, 0.017),
                (0.05, 0.009),
                (0, 0.009),
            ],
            porcelain,
            n=52,
        )
        ring(0, 0, 0.026, 0.095, 0.0013, brass)
        lathe(
            0,
            0,
            0.011,
            [
                (0, 0),
                (0.03, 0),
                (0.03, 0.006),
                (0.041, 0.01),
                (0.048, 0.018),
                (0.056, 0.036),
                (0.059, 0.079),
                (0.058, 0.081),
                (0.055, 0.081),
                (0.052, 0.039),
                (0.047, 0.025),
                (0.028, 0.016),
                (0, 0.016),
            ],
            porcelain,
            n=56,
        )
        for z, r in [(0.092, 0.057), (0.082, 0.059), (0.076, 0.0585)]:
            ring(0, 0, z, r, 0.00085, leaf)
        tube(
            [(-0.057, 0, 0.076), (-0.091, 0, 0.079), (-0.077, 0, 0.048), (-0.052, 0, 0.037)],
            0.0054,
            porcelain,
            bezier=True,
        )
        cyl(0, 0, 0.067, 0.054, 0.003, coffee, n=48)
        ring(0, 0, 0.068, 0.052, 0.0009, hide)
