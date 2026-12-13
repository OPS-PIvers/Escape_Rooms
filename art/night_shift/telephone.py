"""A black phenolic desk telephone with a sprung cradle and a pierced finger wheel."""

from math import atan2, cos, pi, sin, tau

from studio import (
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cyl,
    gold,
    group,
    ink,
    item,
    ivory,
    lathe,
    material,
    mesh,
    paper,
    ring,
    steel,
    text,
    tube,
)


def casing(sections, mat):
    """Loft rounded rectangles. Each row gives height, half width, front, rear, corner radius."""
    points, faces = [], []
    step = 8
    count = 4 * (step + 1)
    for z, w, lo, hi, r in sections:
        for corner, (x, y) in enumerate(
            ((w - r, hi - r), (r - w, hi - r), (r - w, lo + r), (w - r, lo + r))
        ):
            for k in range(step + 1):
                a = (corner + k / step) * pi * 0.5
                points.append((x + r * cos(a), y + r * sin(a), z))
    for i in range(len(sections) - 1):
        for j in range(count):
            a, b = i * count + j, i * count + (j + 1) % count
            faces.append((a, b, b + count, a + count))
    mesh("Moulded shell", points, faces, mat, True)
    mesh("Underside", points[:count], [tuple(reversed(range(count)))], mat)
    mesh("Cradle shelf", points[-count:], [tuple(range(count))], mat)


def wheel(metal):
    """Twelve sectors, ten with a rounded lip and a bore to the fixed enamel plate."""
    inner, outer, radius = 0.0367, 0.0712, 0.054
    digits = material("Dial numerals", "1a120c", 0.78)
    step = pi / 6
    for i in range(12):
        a = 0.24 + i * step
        start = a - step / 2
        edges = [(outer, start + step * k / 12) for k in range(12)]
        edges += [(outer - (outer - inner) * k / 6, start + step) for k in range(6)]
        edges += [(inner, start + step - step * k / 12) for k in range(12)]
        edges += [(inner + (outer - inner) * k / 6, start) for k in range(6)]
        points = [(r * cos(t), r * sin(t), 0.024) for r, t in edges]
        count = len(points)
        faces = []
        x, y = radius * cos(a), radius * sin(a)
        if i < 10:
            for r, z in [(0.0128, 0.024), (0.012, 0.0233), (0.0119, 0.018), (0.0126, 0.0173)]:
                for u, v, _ in points[:count]:
                    ang = atan2(v - y, u - x)
                    points.append((x + r * cos(ang), y + r * sin(ang), z))
            for row in range(4):
                for j in range(count):
                    l = row * count + j
                    h = row * count + (j + 1) % count
                    faces.append((l, h, h + count, l + count))
            text(str((i + 1) % 10), x, y, 0.0161, 0.014, digits, "Sans-Bold", (0, 0, 0))
        else:
            # Use corresponding inner and outer arc vertices.
            faces = [(j, j + 1, 29 - j, 30 - j) for j in range(12)]
        mesh("Finger wheel", points, faces, metal)


def dial(shell):
    nickel = material("Aged nickel", "aea48a", 0.29, 0.86, micro=340)
    with group((0, -0.055, 0.105), rot=(0.705, 0, 0)):
        lathe(
            0,
            0,
            0,
            [
                (0, -0.012),
                (0.078, -0.012),
                (0.08, 0.001),
                (0.079, 0.008),
                (0.075, 0.014),
                (0.073, 0.015),
                (0, 0.015),
            ],
            shell,
            64,
        )
        cyl(0, 0, 0.0146, 0.071, 0.0024, material("Dial enamel", "f9eacd", 0.58), n=72)
        wheel(nickel)
        ring(0, 0, 0.018, 0.0712, 0.0018, bronze)
        lathe(0, 0, 0, [(0.0699, 0.016), (0.0712, 0.016), (0.0712, 0.0236), (0.0708, 0.024)], nickel, 72)
        lathe(
            0,
            0,
            0,
            [
                (0, 0.016),
                (0.037, 0.016),
                (0.037, 0.024),
                (0.036, 0.025),
                (0.034, 0.026),
                (0.031, 0.025),
                (0.030, 0.022),
                (0, 0.022),
            ],
            shell,
            64,
        )
        ring(0, 0, 0.025, 0.033, 0.001, brass, n=64)
        cyl(0, 0, 0.0228, 0.03, 0.0015, paper, n=64)
        ring(0, 0, 0.0238, 0.027, 0.0005, bronze, n=64)
        for label, y, size in [("CITY", 0.011, 0.008), ("2038", 0, 0.012), ("LONDON", -0.011, 0.005)]:
            text(label, 0, y, 0.024, size, ink, "Serif-Bold", (0, 0, 0))
        for y in [-0.0065, 0.0068]:
            box(0, y, 0.024, 0.042, 0.00042, 0.0001, aged, 0)
        with group((0.061, -0.049, 0.025), rot=(0, 0, -0.47)):
            box(0.006, 0, -0.006, 0.016, 0.016, 0.027, nickel, 0.004)
            box(-0.010, 0, 0.008, 0.045, 0.014, 0.006, nickel, 0.0025)
            box(-0.031, 0.0003, 0.007, 0.006, 0.014, 0.011, nickel, 0.002)
            cyl(0.005, 0, 0.012, 0.003, 0.002, steel)
            box(0.005, 0, 0.013, 0.004, 0.0007, 0.00015, ink, 0)


def grip(shell):
    # The concave waist thickens and flares into the angled capsule housings.
    p, faces = [], []
    count = 28
    for j in range(49):
        u = j / 24 - 1
        flared = u**4
        for i in range(count):
            a = tau * i / count
            x = u * 0.128
            y = (0.0188 + flared * 0.012) * cos(a)
            z = 0.204 - 0.019 * u * u + (0.0153 + 0.012 * flared) * sin(a)
            p.append((x, y, z))
        if j:
            for i in range(count):
                a = (j - 1) * count + i
                b = (j - 1) * count + (i + 1) % count
                faces.append((a, b, b + count, a + count))
    mesh("Hollow moulded receiver grip", p, faces, shell, True)
    for side in (-1, 1):
        tube(
            [
                (0.112 * u, side * (0.0188 + 0.007 * u**4), 0.203 - 0.014 * u * u)
                for u in (i / 14 for i in range(-14, 15))
            ],
            0.00074,
            black,
        )


def capsule(side, shell):
    # A shallow screw-on earpiece on one end, a flared, recessed mouthpiece on the other.
    with group((side * 0.128, 0, 0.188), rot=(0, side * (0.24 if side < 0 else 0.32), 0)):
        lathe(
            0,
            0,
            0,
            [
                (0, -0.024),
                (0.034, -0.024),
                (0.036, -0.02),
                (0.036, -0.015),
                (0.034, -0.013),
                (0.032, -0.007),
                (0.031, 0.005),
                (0.029, 0.014),
                (0.026, 0.02),
                (0.018, 0.025),
                (0.01, 0.026),
                (0, 0.026),
            ],
            shell,
            56,
        )
        ring(0, 0, -0.017, 0.0355, 0.0011, black)
        if side < 0:
            lathe(
                0,
                0,
                0,
                [
                    (0, -0.03),
                    (0.018, -0.03),
                    (0.026, -0.033),
                    (0.033, -0.035),
                    (0.038, -0.034),
                    (0.04, -0.032),
                    (0.04, -0.024),
                    (0.037, -0.021),
                    (0.033, -0.021),
                ],
                shell,
                56,
            )
            for k in range(2):
                ring(0, 0, -0.026 - k * 0.003, 0.04, 0.00068, black)
            for count, r in [(1, 0), (8, 0.0065), (14, 0.0128)]:
                for j in range(count):
                    a = tau * j / count
                    cyl(r * cos(a), r * sin(a), -0.0304, 0.0017, 0.0009, ink, n=10)
        else:
            lathe(
                0,
                0,
                0,
                [
                    (0, -0.025),
                    (0.017, -0.025),
                    (0.022, -0.028),
                    (0.029, -0.038),
                    (0.036, -0.051),
                    (0.04, -0.054),
                    (0.045, -0.054),
                    (0.046, -0.052),
                    (0.045, -0.048),
                    (0.038, -0.042),
                    (0.033, -0.035),
                    (0.031, -0.027),
                    (0.036, -0.024),
                    (0.036, -0.02),
                ],
                shell,
                60,
            )
            ring(0, 0, -0.05, 0.045, 0.001, black)
            ring(0, 0, -0.027, 0.019, 0.0013, aged)
            for i in range(-3, 4):
                half = 0.014 - 0.0008 * i * i
                bar(
                    (-0.001 + i * 0.004, -half, -0.0256),
                    (-0.001 + i * 0.004, half, -0.0256),
                    0.0011,
                    black,
                    n=8,
                )


def line(cord):
    # Cloth line with a strain relief boot at each end. Slack lies on the tabletop.
    path = [
        (-0.129, 0.09, 0.189),
        (-0.142, 0.118, 0.183),
        (-0.169, 0.132, 0.154),
        (-0.18, 0.119, 0.093),
        (-0.162, 0.08, 0.017),
        (-0.157, 0.031, 0.0038),
        (-0.178, -0.057, 0.0038),
        (-0.193, -0.099, 0.0038),
        (-0.164, -0.116, 0.0038),
        (-0.145, -0.053, 0.004),
        (-0.176, 0.022, 0.011),
        (-0.219, 0.098, 0.004),
        (-0.177, 0.17, 0.004),
        (-0.092, 0.155, 0.004),
        (-0.051, 0.124, 0.018),
    ]
    tube(path, 0.0036, cord, bezier=True)
    for a, b in [(path[0], path[1]), (path[-1], path[-2])]:
        bar(a, b, 0.0057, black)
        for k in range(1, 6):
            u, v = (k - 0.45) / 6, k / 6
            bar(
                tuple(x + (y - x) * u for x, y in zip(a, b)),
                tuple(x + (y - x) * v for x, y in zip(a, b)),
                0.0061,
                cord,
            )


def telephone():
    shell = material("Bakelite", "211d1b", 0.254, 0.045, coat=0.54, micro=385)
    cord = material("Braided wire", "302620", 0.69, micro=610)
    with group((0.756, 1.359, 0.8), rot=(0, 0, -0.34)):
        for x in (-0.085, 0.085):
            for y in (-0.09, 0.09):
                cyl(x, y, 0.004, 0.015, 0.008, black)
        casing(
            [
                (0.007, 0.111, -0.121, 0.119, 0.022),
                (0.009, 0.117, -0.127, 0.125, 0.025),
                (0.013, 0.119, -0.129, 0.127, 0.027),
                (0.023, 0.119, -0.129, 0.127, 0.027),
                (0.028, 0.117, -0.127, 0.125, 0.025),
                (0.029, 0.112, -0.122, 0.121, 0.024),
            ],
            shell,
        )
        casing(
            [
                (0.029, 0.109, -0.120, 0.118, 0.024),
                (0.032, 0.109, -0.120, 0.118, 0.024),
                (0.035, 0.114, -0.123, 0.122, 0.024),
                (0.043, 0.114, -0.123, 0.122, 0.024),
                (0.049, 0.111, -0.12, 0.12, 0.023),
                (0.146, 0.087, -0.006, 0.105, 0.018),
                (0.16, 0.085, 0.012, 0.102, 0.017),
                (0.165, 0.084, 0.02, 0.101, 0.016),
                (0.168, 0.081, 0.026, 0.098, 0.014),
                (0.169, 0.077, 0.031, 0.094, 0.012),
            ],
            shell,
        )
        dial(shell)
        for side in (-1, 1):
            for y, sign in [(0.034, -1), (0.084, 1)]:
                # Four hooks rise from the moulding around the depressed switch.
                with group((0.068 * side, y, 0.162), rot=(-sign * 0.115, 0, 0)):
                    box(0, 0, 0.018, 0.027, 0.016, 0.047, shell, 0.0078)
                    ball(0, 0, 0.039, 0.0133, 0.008, 0.0075, shell)
            cyl(0.068 * side, 0.059, 0.17, 0.010, 0.007, bronze)
            cyl(0.068 * side, 0.059, 0.178, 0.007, 0.012, steel)
        with item("receiver"), group((0, 0.059, 0)):
            grip(shell)
            for side in (-1, 1):
                capsule(side, shell)
        line(cord)
        # The maker's plate and acoustic openings face the visitor.
        with group((0, 0.112, 0.097), rot=(pi / 2 - 0.145, 0, pi)):
            box(0, 0, 0, 0.092, 0.034, 0.002, aged, 0.001)
            box(0, 0, 0.001, 0.086, 0.029, 0.001, black, 0)
            text("G. P. O.", 0, 0.0045, 0.002, 0.012, gold, "Serif-Bold", (0, 0, 0))
            text("No. 232    •    1935", 0, -0.006, 0.002, 0.005, ivory, "Mono-Bold", (0, 0, 0))
            for x in (-0.04, 0.04):
                cyl(x, 0, 0.002, 0.0017, 0.002, brass, n=10)
            for i in range(4):
                box(0, 0.028 + 0.006 * i, 0, 0.097 - 0.006 * i, 0.003, 0.003, ink, 0.001)
