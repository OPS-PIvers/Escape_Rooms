"""The walkable cable gallery and its street exit, beyond the office."""

from room import trim
from studio import (
    aged,
    artUV,
    atlas,
    ball,
    bar,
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
    iron,
    item,
    leaf,
    light,
    linen,
    material,
    mesh,
    opalescent,
    paper,
    pi,
    plane,
    plaster,
    ring,
    text,
    wallpaper,
    wood,
)


# Routine office business, deliberately free of anything that reads as a clue.
NOTICES = [
    ["ALL STAFF TO SIGN", "THE BOOK BY 8 A.M.", "", "LATE ARRIVALS WILL", "BE DOCKED ONE HOUR.", "", "-- THE DIRECTOR"],
    ["LAMPS OUT BY TEN.", "NO NAKED FLAME", "IN THE RECORDS", "ROOM AT ANY HOUR.", "", "SMOKING ON THE", "QUAY ONLY."],
    ["TIDE TABLES FOR", "NOVEMBER ARE IN", "THE GALLERY.", "", "PILOTS REPORT TO", "THE WATCH OFFICE", "BEFORE SAILING."],
    ["CABLE RATES RISE", "ON 1ST DECEMBER.", "", "ENTER EVERY WIRE", "IN THE DAY BOOK", "WITH TIME SENT."],
    ["THE INSTRUMENT", "IS NOT TO BE LEFT", "UNATTENDED.", "", "FAULTS TO THE", "DUTY CLERK."],
    ["LONDON OFFICE", "CLOSES AT NOON", "ON SATURDAYS.", "", "URGENT TRAFFIC", "BY WAY OF THE", "NIGHT DESK."],
]


def range_board():
    # The three rings are 48.6 cm away from the number scale. Perspective
    # projects their centres onto three cells from the brass rose on the floor.
    box(0, -0.038, 1.724, 1.624, 0.094, 1.308, ebony, 0.012)
    box(0, -0.093, 1.701, 1.515, 0.044, 1.074, green)
    trim(0, -0.115, 1.701, 1.499, 1.056, 0.032, 0.025, brass)
    trim(0, -0.098, 1.728, 1.559, 1.237, 0.018, 0.024, aged)
    text("PORT   SURVEY   /   No.  3", 0, -0.091, 2.29, 0.075, leaf, "Serif-Bold", spacing=1.247)
    light((0, -0.366, 2.492), 11, "ffe1ac", 1.432, (0, -0.067, 1.57), 0.122)
    cyl(0, -0.292, 2.464, 0.031, 1.139, bronze, (0, pi / 2, 0))
    for side in (-1, 1):
        bar((side * 0.467, -0.019, 2.349), (side * 0.467, -0.292, 2.464), 0.011, aged)
        box(side * 0.604, -0.136, 1.169, 0.101, 0.031, 0.217, aged, 0.007)
        bar((side * 0.604, -0.143, 1.11), (side * 0.604, -0.607, 1.175), 0.023, bronze)
        bar((side * 0.604, -0.143, 1.215), (side * 0.604, -0.607, 1.175), 0.017, brass)
        ball(side * 0.604, -0.608, 1.175, 0.039, 0.037, 0.039, gold)
    cyl(0, -0.608, 1.175, 0.026, 1.239, aged, (0, pi / 2, 0))
    k = (0.852 + 0.49) / (1.338 + 0.49)
    for i, row in enumerate([1, -1, 0]):
        x = (i - 1) * 0.37 * k
        z = 0.776 + (1.70 + row * 0.176 - 0.776) * k
        bar((x, -0.608, 1.178), (x, -0.608, z - 0.071), 0.012, brass)
        cyl(x, -0.608, 1.209, 0.024, 0.066, bronze)
        ring(x, -0.608, z, 0.077, 0.016, brass, front, n=40)
        ring(x, -0.627, z, 0.068, 0.005, leaf, front, n=40)
        ring(x, -0.619, z, 0.082, 0.006, bronze, front, n=40)
        box(x, -0.622, 1.129, 0.066, 0.016, 0.049, ebony, 0.003)
        text(["I", "II", "III"][i], x, -0.633, 1.129, 0.041, leaf, "Serif-Bold")
    for side in [-1, 1]:
        x = side * 0.555 * k
        z = 0.776 + (1.7 - 0.776) * k
        bar((x, -0.608, 1.181), (x, -0.608, z - 0.058), 0.008, bronze)
        ring(x, -0.608, z, 0.059, 0.008, aged, front, n=28)
        for t in (0, pi / 2):
            box(x, -0.609, z, 0.119, 0.007, 0.006, leaf, 0, (0, t, 0))
    # Inlaid eight-point brass compass rose on the leather runner.
    with group((0, -1.95, 0.011)):
        cyl(0, 0, 0, 0.188, 0.004, ebony)
        for r in [0.14, 0.175]:
            ring(0, 0, 0.002, r, 0.004, gold)
        for j in range(8):
            with group(rot=(0, 0, j * pi / 4)):
                d = 0.161 if j % 2 == 0 else 0.118
                for side, m in ((-1, aged), (1, leaf)):
                    mesh(
                        "Rose",
                        [(0, 0, 0.003), (0.035 * side, 0.038, 0.003), (0, d, 0.003)],
                        [(0, 1, 2) if side > 0 else (0, 2, 1)],
                        m,
                    )
        cyl(0, 0, 0.004, 0.023, 0.003, brass)


def passage():
    with item("hall"):
        box(0, 6.73, -0.045, 3.02, 7.12, 0.09, wood)
        box(0, 6.73, 2.989, 3.02, 7.12, 0.11, plaster)
        for side in [-1, 1]:
            box(side * 0.983, 3.303, 1.461, 0.693, 0.081, 2.922, wallpaper)
            with group((side * 1.5, 6.73, 0), rot=(0, 0, -pi / 2 * side)):
                box(0, 0.051, 1.46, 7.05, 0.124, 2.92, wallpaper)
                box(0, -0.036, 0.507, 7.05, 0.064, 1.015, wood)
                for j in range(9):
                    trim(-3.15 + j * 0.788, -0.091, 0.52, 0.649, 0.718, 0.026, 0.036, ebony)
                for z, d, h, m in [
                    (0.049, 0.23, 0.098, ebony),
                    (0.116, 0.16, 0.026, wood),
                    (0.989, 0.164, 0.044, flame),
                    (1.033, 0.221, 0.031, ebony),
                    (1.061, 0.201, 0.009, brass),
                    (2.78, 0.24, 0.06, ebony),
                    (2.855, 0.38, 0.09, wood),
                    (2.91, 0.53, 0.03, ebony),
                ]:
                    box(0, -d / 2, z, 7.079, d, h, m, 0.004)
                for a in [-3.11, -0.94, 1.23, 3.23]:
                    box(a, -0.101, 1.483, 0.129, 0.189, 2.91, ebony, 0.008)
                    for h in [0.164, 0.992, 2.693]:
                        box(a, -0.112, h, 0.185, 0.214, 0.095, flame, 0.006)
                        box(a, -0.112, h + 0.052, 0.191, 0.22, 0.009, brass)
        box(0, 6.675, 0.004, 1.558, 6.504, 0.008, hide)
        for side in [-1, 1]:
            for x in [0.69, 0.72]:
                box(side * x, 6.67, 0.0082, 0.009, 6.48, 0.0004, leaf)
        for y in [4.46, 6.65, 8.83]:
            cyl(0, y, 2.757, 0.012, 0.357, brass)
            cyl(0, y, 2.879, 0.142, 0.084, bronze)
            ball(0, y, 2.465, 0.192, 0.192, 0.177, opalescent)
            for z, r in [(2.616, 0.112), (2.311, 0.111)]:
                cyl(0, y, z, r, 0.028, aged)
            light((0, y, 2.221), 38, "ffd9a7", 0.226)
        # Morning light cuts through the glass over the street door.
        pane = material("Morning", "ffe4ba", 0.7, emit=("ffe3ae", 3))
        box(0, 10.206, 2.577, 3.09, 0.148, 0.741, wood)
        box(0, 10.11, 2.568, 1.519, 0.073, 0.506, pane)
        for x in range(-3, 4):
            box(0.224 * x, 10.056, 2.568, 0.028, 0.082, 0.511, bronze)
        for side in [-1, 1]:
            box(side * 1.039, 10.18, 1.164, 0.953, 0.094, 2.33, wood)
            box(side * 0.66, 10.086, 1.126, 0.154, 0.257, 2.253, ebony)
            trim(side * 1.043, 10.098, 1.176, 0.454, 1.947, 0.03, 0.054, ebony)
            box(side * 1.043, 10.111, 1.175, 0.391, 0.054, 1.88, pane)
            for z in [0.624, 1.222, 1.797]:
                box(side * 1.043, 10.046, z, 0.382, 0.094, 0.036, bronze)
        light((0, 9.953, 2.516), 63, "ffd998", 1.49, (0, 6.7, 0.42), 0.384)
        for side in [-1, 1]:
            light((side * 1.013, 9.93, 1.31), 19, "ffda9f", 0.326, (0, 8, 0.689), 1.82)
        box(0, 10.04, 2.218, 1.74, 0.216, 0.189, ebony)
        text("TO THE QUAY", 0, 9.924, 2.224, 0.109, leaf, "Serif-Bold", spacing=1.32)
    with item("gate"):
        box(0, 10.178, 1.07, 1.189, 0.1, 2.139, flame, 0.008)
        for z in [0.531, 1.583]:
            trim(0, 10.103, z, 0.97, 0.806, 0.046, 0.048, ebony)
            trim(0, 10.084, z, 0.916, 0.769, 0.009, 0.026, brass)
            box(0, 10.103, z, 0.804, 0.067, 0.668, wood, 0.018)
        box(0.443, 10.06, 1.062, 0.103, 0.038, 0.3, bronze)
        cyl(0.443, 10.006, 1.104, 0.026, 0.11, brass, front)
        ball(0.443, 9.954, 1.104, 0.06, 0.048, 0.06, brass)
        cyl(0.443, 10.036, 0.982, 0.021, 0.011, brass, front)
    for side in [-1, 1]:
        for i, y in enumerate([4.684, 6.91, 9.02]):
            # x runs along the wall, the art faces the centre aisle.
            with group((side * 1.46, y, 0), rot=(0, 0, -pi / 2 * side)):
                if side == 1 and i == 1:
                    with item("chart"):
                        box(0, -0.037, 1.769, 1.817, 0.076, 1.296, ebony, 0.011)
                        trim(0, -0.084, 1.769, 1.75, 1.238, 0.035, 0.027, brass)
                        plane((0, -0.089, 1.769), 1.679, 1.16, atlas, artUV["chart"])
                        box(0, -0.123, 1.195, 0.803, 0.036, 0.105, ebony)
                        text(
                            "PILOTAGE   /   LIGHTS",
                            0,
                            -0.146,
                            1.195,
                            0.062,
                            leaf,
                            "Serif-Bold",
                            spacing=1.12,
                        )
                        light((0, -0.284, 2.386), 7, "ffd9a1", 1.173, (0, 0, 1.626), 0.076)
                    continue
                if side == -1 and i == 2:
                    with item("switchboard"):
                        box(0, -0.126, 1.561, 1.247, 0.219, 0.949, wood, 0.013)
                        trim(0, -0.258, 1.561, 1.18, 0.898, 0.017, 0.052, brass)
                        box(0, -0.241, 1.561, 1.105, 0.035, 0.843, iron, 0.014)
                        text("CABLE   /   RELAY", 0, -0.263, 1.895, 0.093, leaf, "Serif-Bold")
                        for row in range(4):
                            for col in range(4):
                                x = (col - 1.5) * 0.212
                                z = 1.509 + (0.15 * (1.5 - row))
                                cyl(x, -0.269, z, 0.06, 0.029, aged, front)
                                cyl(x, -0.284, z, 0.053, 0.022, brass, front)
                                box(
                                    x,
                                    -0.309,
                                    z,
                                    0.076,
                                    0.029,
                                    0.022,
                                    ebony,
                                    0.005,
                                    (0, 1.57 * ((row + col) % 2), 0),
                                )
                        box(0, -0.187, 1.036, 1.444, 0.368, 0.073, ebony)
                        light((0, -0.317, 2.18), 5, "ffd192", 0.78, (0, -0.26, 1.432), 0.064)
                    continue
                if side == -1 and i == 1:
                    with item("sight"):
                        range_board()
                    continue
                if i == 0 and side == 1:
                    with item("gallery"):
                        box(0, -0.043, 1.739, 1.36, 0.069, 1.008, ebony)
                        trim(0, -0.075, 1.739, 1.294, 0.935, 0.038, 0.036, brass)
                        plane((0, -0.079, 1.739), 1.232, 0.882, atlas, artUV["clipper"])
                    continue
                with item("dispatch" if i == 2 else "orders"):
                    box(0, -0.039, 1.789, 1.202, 0.085, 1.202, ebony, 0.008)
                    box(0, -0.085, 1.789, 1.15, 0.01, 1.15, green)
                    trim(0, -0.094, 1.789, 1.16, 1.16, 0.016, 0.019, brass)
                    text(
                        "WIRE   OFFICE" if i == 2 else "STAFF   NOTICES",
                        0,
                        -0.107,
                        2.218,
                        0.087,
                        leaf,
                        "Serif-Bold",
                        spacing=1.29,
                    )
                    for k in [-1, 0, 1]:
                        with group((k * 0.34, -0.096, 1.8 + 0.101 * cos(k * 7)), rot=(0, 0.076 * k, 0)):
                            box(0, 0, -0.1, 0.339, 0.006, 0.48, linen if k else paper)
                            ball(0, -0.009, 0.121, 0.014, 0.009, 0.014, brass)
                            text(
                                ["URGENT", "NOTICE", "LONDON"][k + 1],
                                0,
                                -0.004,
                                0.058,
                                0.041,
                                ink,
                                "Mono-Bold",
                            )
                            # Typed lines, left-aligned under the heading.
                            lines = NOTICES[(i == 2) * 3 + k + 1]
                            for j, line in enumerate(lines):
                                text(
                                    line,
                                    -0.132 + 0.00354 * len(line),
                                    -0.004,
                                    0.012 - j * 0.03,
                                    0.0118,
                                    ink,
                                    "Mono-Regular",
                                )
                    box(0, -0.103, 1.172, 1.29, 0.181, 0.049, wood)
