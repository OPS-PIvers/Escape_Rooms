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
from telephone import telephone

# Author drawer fronts, paper, typography and the lamp in a common frame.
# In the room the director sits with their back to the window, facing the door.
DESK_OFFSET = 2.303
# Centre of the desk top in the desk frame; base() and stationery() build around the origin.
DESK_CENTRE = 1.423


def writers_side():
    return group((0, DESK_OFFSET, 0), rot=(0, 0, pi))


def panelling():
    # Modelled in the desk frame; this group puts the desk centre at the origin.
    with group((0, -DESK_CENTRE, 0)):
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
    # Modelled in the desk frame; this group puts the desk centre at the origin.
    with group((0, -DESK_CENTRE, 0)):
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


def spectacles():
    # With the temples open the rims and the two curved ear tips are the four
    # points of contact. Measurements here are in metres, down to the hinge pin.
    tortoise = material("Tortoiseshell", "582614", 0.26, speckle=130, coat=0.33)
    glass = material("Crown glass", "f2fbfc", 0.055, coat=0.12)
    shader(glass).inputs["Transmission Weight"].default_value = 1
    shader(glass).inputs["IOR"].default_value = 1.522
    with group((0, 0, 0.0274), rot=(0.175, 0, 0)):
        for s in (-1, 1):
            # Rolled gold wire and the groove which captures the prescription lens.
            with group((s * 0.035, 0, 0), scale=(1.112, 1, 1)):
                ring(0, 0, 0, 0.0265, 0.00135, brass, front, n=52)
                ring(0, -0.00072, 0, 0.0263, 0.00065, gold, front, n=52)
                with item("lenses"):
                    lathe(
                        0,
                        0,
                        0,
                        [
                            (0, -0.001),
                            (0.009, -0.0011),
                            (0.016, -0.0015),
                            (0.021, -0.0022),
                            (0.026, -0.0031),
                            (0.026, -0.0008),
                            (0.023, 0.0001),
                            (0.018, 0.0012),
                            (0.012, 0.0021),
                            (0.006, 0.0026),
                            (0, 0.0028),
                        ],
                        glass,
                        44,
                        front,
                    )
            # Adjustable pad arms and horn saddles.
            tube(
                [
                    (s * 0.006, 0, 0.004),
                    (s * 0.009, 0.004, 0),
                    (s * 0.009, 0.008, -0.003),
                    (s * 0.012, 0.01, -0.007),
                ],
                0.00078,
                gold,
                bezier=True,
            )
            ball(s * 0.012, 0.01, -0.007, 0.0022, 0.0034, 0.006, ivory, (0.31, -s * 0.35, 0), n=14)
            ball(s * 0.014, 0.009, -0.007, 0.0013, 0.0013, 0.0013, aged, n=12)
            box(s * 0.065, 0, 0.009, 0.011, 0.004, 0.0045, brass, 0.0012)
        tube(
            [
                (-0.008, 0, 0.007),
                (-0.005, -0.003, 0.013),
                (0, -0.004, 0.014),
                (0.005, -0.003, 0.013),
                (0.008, 0, 0.007),
            ],
            0.00155,
            gold,
            bezier=True,
        )
    for s in (-1, 1):
        for j in range(3):
            cyl(0.069 * s, 0.0006, 0.034 + 0.0022 * j, 0.0021, 0.002, gold if j != 1 else aged, n=16)
        cyl(0.069 * s, 0.0006, 0.04, 0.0018, 0.0012, steel, n=16)
        box(0.069 * s, 0.0006, 0.04065, 0.0022, 0.00033, 0.00015, ink, 0)
        tube(
            [
                (s * 0.069, 0.0006, 0.036),
                (s * 0.071, 0.011, 0.036),
                (s * 0.072, 0.047, 0.034),
                (s * 0.075, 0.098, 0.031),
                (s * 0.077, 0.115, 0.029),
            ],
            0.00135,
            brass,
            bezier=True,
        )
        for y in (0.010, 0.014, 0.019):
            cyl(s * 0.071, y, 0.0358, 0.00184, 0.0014, aged, front, n=16)
        tube(
            [
                (s * 0.076, 0.106, 0.030),
                (s * 0.077, 0.122, 0.028),
                (s * 0.075, 0.139, 0.017),
                (s * 0.069, 0.15, 0.005),
                (s * 0.066, 0.155, 0.0022),
            ],
            0.00254,
            tortoise,
            bezier=True,
        )
        ball(s * 0.066, 0.155, 0.0023, 0.0028, 0.003, 0.0023, tortoise, n=12)


def stationery():
    # Modelled in the desk frame; this group puts the desk centre at the origin.
    with group((0, -DESK_CENTRE, 0)):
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
        with item("pen"), group((0.255, 1.236, 0.817), rot=(0, pi / 2, 1.183)):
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
        with item("inkwell"), group((-0.392, 1.636, 0.8), rot=(0, 0, 0.107)):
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
        with item("spectacles"), group((-0.385, 1.247, 0.8064), rot=(0, 0, -0.285)):
            spectacles()
        with item("daybooks"):
            top = 0.80 + ledgers(0.431, 1.689, 0.80, 3, 1.03)
        with item("stamp"):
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


def chair():
    box(0, 0, 0.45, 0.68, 0.64, 0.093, ebony, 0.014)
    box(0, 0, 0.535, 0.65, 0.61, 0.127, hide, 0.061)
    for s in [-1, 1]:
        for y in (-0.249, 0.237):
            lathe(
                s * 0.303,
                y,
                0.488,
                [
                    (0.023, 0),
                    (0.029, 0.03),
                    (0.027, 0.043),
                    (0.015, 0.092),
                    (0.019, 0.128),
                    (0.031, 0.157),
                    (0.026, 0.186),
                    (0.025, 0.209),
                ],
                ebony,
                n=24,
            )
            ring(s * 0.303, y, 0.64, 0.029, 0.002, brass)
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
        # A covered welt closes the top seam on the rear of the backrest.
        rim = []
        for i in range(cols + 1):
            rim.extend([pts[-cols - 1 + i], back[cols + 1 + i]])
        mesh("Top welt", rim, [(a, a + 2, a + 3, a + 1) for a in range(0, 2 * cols, 2)], hide, True)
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
            with group((0, DESK_CENTRE, 0)):
                base()
                panelling()
        with item("lamp"), group((-0.671, 1.437, 0.8), rot=(0, 0, 0.253)):
            set_lit = lamp()
        with item("stationery"):
            with group((0, DESK_CENTRE, 0)):
                stationery()
        with item("phone"), group((0.756, 1.359, 0.8), rot=(0, 0, -0.34)):
            telephone()
        with item("cup"), group((-0.849, 1.136, 0.8), rot=(0, 0, -0.31)):
            cup()
    with item("chair"), group((0, 1.731, 0), rot=(0, 0, -0.045)):
        chair()
    return set_lit


def cup():
    porcelain = material("Bone china", "e5dbc1", 0.21, coat=0.37)
    coffee = material("Cold coffee", "281203", 0.13)
    with item("saucer"):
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
        cobalt = material("Cobalt glaze", "173559", 0.22, coat=0.45)
        ring(0, 0, 0.0192, 0.077, 0.001, cobalt)
        ring(0, 0, 0.0175, 0.071, 0.0006, cobalt)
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
    ring(0, 0, 0.079, 0.0587, 0.0014, cobalt)
    for i in range(12):
        a = tau * i / 12
        with group((0.057 * cos(a), 0.057 * sin(a), 0.066), rot=(0, 0, a)):
            for k in [-1, 1]:
                ball(0, k * 0.003, 0, 0.001, 0.0021, 0.004, cobalt, (k * 0.67, 0, 0), 10)
    cyl(0, 0, 0.067, 0.054, 0.003, coffee, n=48)
    ring(0, 0, 0.068, 0.052, 0.0009, hide)
