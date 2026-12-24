"""Oak index drawers, sorting shelves, a ladder and a half-packed dispatch case."""

from room import ON_WALL, WALL, case, ledgers, sconce, trim
from studio import (
    R,
    aged,
    bar,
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
    item,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    oak,
    paper,
    pi,
    rng,
    sin,
    text,
    tube,
    up_close,
    wood,
)
from vault import painting


def pull(x, y, z, num):
    box(x, y, z, 0.143, 0.012, 0.049, aged, 0.002)
    box(x, y - 0.007, z, 0.116, 0.003, 0.035, paper, 0.0008)
    size = 0.0255 if num < 1000 else 0.0213
    for side, n in ((-1, num), (1, num + 49)):
        text(f"{n:03}", x + side * size * 0.0195 * (56 + 26 * (n > 999)), y - 0.01, z, size, ink, "Serif-Bold")
    # A dash with enough ink in it to read from across the desk.
    box(x, y - 0.0098, z - 0.0005, size * 0.44, 0.0004, 0.0024, ink, 0)
    trim(x, y - 0.008, z, 0.124, 0.04, 0.004, 0.003, brass)
    for s in [-1, 1]:
        cyl(x + s * 0.062, y - 0.007, z, 0.0034, 0.004, gold, front, n=10)
    box(x, y, z - 0.084, 0.124, 0.015, 0.038, bronze)
    tube(
        [
            (x - 0.051, y - 0.009, z - 0.081),
            (x - 0.042, y - 0.031, z - 0.084),
            (x - 0.029, y - 0.045, z - 0.101),
            (x + 0.029, y - 0.045, z - 0.101),
            (x + 0.042, y - 0.031, z - 0.084),
            (x + 0.051, y - 0.009, z - 0.081),
        ],
        0.005,
        brass,
        bezier=True,
    )


def catalog():
    # Modelled against the +Y wall; this group puts the wall foot at the origin.
    with group((0, -WALL, 0)):
        for z, w, d, h, m in [
            (0.067, 2.387, 0.758, 0.13, ebony),
            (0.145, 2.338, 0.697, 0.054, wood),
            (0.211, 2.312, 0.66, 0.098, flame),
            (1.443, 2.334, 0.666, 0.029, wood),
            (1.472, 2.385, 0.728, 0.038, ebony),
            (1.505, 2.413, 0.745, 0.03, flame),
        ]:
            box(0, 2.699, z, w, d, h, m, 0.008)
        box(0, 2.946, 0.831, 2.296, 0.127, 1.159, dark)
        for x in [-1.125, 1.125]:
            box(x, 2.674, 0.841, 0.072, 0.652, 1.177, wood)
            box(x, 2.337, 0.843, 0.077, 0.029, 1.194, ebony)
            for u in [-0.018, 0, 0.018]:
                box(x + u, 2.315, 0.843, 0.009, 0.019, 1.089, wood)
            for z in [0.284, 1.39]:
                box(x, 2.314, z, 0.099, 0.014, 0.055, aged)
        for i in range(6):
            box(0, 2.661, 0.263 + i * 0.231, 2.19, 0.615, 0.019, ebony)
        for i in range(6):
            box((i - 2.5) * 0.431, 2.65, 0.843, 0.018, 0.631, 1.154, wood)
        for i in range(5):
            for j in range(5):
                x = (j - 2) * 0.431
                z = 1.303 - i * 0.231
                num = i * 250 + j * 50
                with item(f"file-{num}"):
                    y = 2.36 - R(0, 0.014)
                    if num == 50 or num == 900:
                        y -= 0.083
                    box(x, y - 0.016, z, 0.401, 0.028, 0.204, rng.choice([wood, wood, oak, flame]), 0.005)
                    box(x, y + 0.23, z - 0.092, 0.393, 0.46, 0.019, ebony)
                    for side in [-1, 1]:
                        box(x + side * 0.19, y + 0.23, z - 0.017, 0.014, 0.46, 0.16, wood)
                    # The leaves can be examined after pulling out the drawer.
                    with item(f"cards-{num}"):
                        for sheet in range(6):
                            depth = y + 0.033 + 0.068 * sheet
                            m = paper if sheet % 2 else linen
                            box(x, depth, z, 0.359, 0.067, 0.155, m)
                            box(
                                x + (sheet % 3 - 1) * 0.108, depth - 0.026, z + 0.079, 0.087, 0.009, 0.021, m
                            )
                    trim(x, y - 0.035, z, 0.36, 0.164, 0.009, 0.012, ebony)
                    pull(x, y - 0.041, z + 0.041, num)
        for z in [0.234, 1.457]:
            box(0, 2.33, z, 2.287, 0.031, 0.006, brass)
        with item("map"):
            painting(0, 2.304, 1.727, 1.067, "chart")
        ledgers(-0.864, 2.588, 1.52, 3, 0.96)
        ledgers(-0.556, 2.575, 1.52, 2, 0.87)
        # Rolled charts, stacked three, two and one in a lipped tray.
        box(0.614, 2.547, 1.5265, 0.57, 0.262, 0.013, flame, 0.002)
        for s in (-1, 1):
            box(0.614, 2.547 + s * 0.1265, 1.538, 0.57, 0.009, 0.036, ebony, 0.002)
        turns = [R(-0.08, 0.08) for _ in range(4)]
        for j, (y, z) in enumerate([(-1, 0), (0, 0), (1, 0), (-0.5, 1), (0.5, 1), (0, 2)]):
            slide = turns[j % 4] * (0.4 if j < 4 else -0.3)
            with group((0.614 + slide, 2.547 + 0.0772 * y, 1.5715 + 0.0668 * z), rot=(j * 1.3, 0, 0)):
                roll(0, 0, 0, 0.496, 0.036)


def roll(x, y, z, w, r):
    """A rolled chart: hollow core, layered end grain and two leather ties."""
    a = w / 2
    core = r * 0.24
    # Each end steps down slightly per wrap, so the layers catch the light.
    layers = [(core + (r - core) * t / 6, 0.0006 * (t % 2)) for t in range(7)]
    end = [(rr, -a + dz) for rr, dz in layers]
    profile = [(core, -a + 0.03), (core, -a)] + end[1:] + [(r, -a + 0.002), (r, a - 0.002)]
    profile += [(rr, a - dz) for rr, dz in reversed(layers[1:])] + [(core, a), (core, a - 0.03)]
    with up_close():
        lathe(x, y, z, profile, paper, 36, (0, pi / 2, 0))
        for s in [-1, 1]:
            cyl(x + s * 0.32 * w, y, z, r + 0.001, 0.012, hide, (0, pi / 2, 0))
        cyl(x, y, z, r + 0.002, 0.005, bronze, (0, pi / 2, 0))


def parcels():
    cardboard = material("Cardboard", "7a6348", 0.66, speckle=28)
    grey = material("Grey board", "505147", 0.68, speckle=24)
    box(0, 0.233, 1.517, 1.274, 0.148, 3.034, ebony)
    for x in [-0.614, 0.614]:
        box(x, 0, 1.517, 0.072, 0.576, 3.034, wood)
        box(x, -0.3, 1.517, 0.078, 0.027, 3.034, flame)
    for i in range(8):
        z = 0.111 + i * 0.404
        box(0, 0, z, 1.284, 0.592, 0.04, wood)
        box(0, -0.3, z, 1.284, 0.027, 0.016, brass)
        if i == 7:
            break
        for j in range(3):
            x = (j - 1) * 0.367
            if (j + i * 3) in [5, 10, 15]:
                ledgers(x, -0.099, z + 0.022, 4, 0.841)
                continue
            if i in [2, 4] and j == 0:
                for k in range(5):
                    # Three on the shelf and two in the hollows between them.
                    across = (k - 1) * 0.0846 if k < 3 else (k - 3.5) * 0.0846
                    with group((x + across, -0.045, z + 0.0625 + 0.0735 * (k // 3)), rot=(0, 0, pi / 2)):
                        roll(0, 0, 0, 0.402, 0.04)
                continue
            m = rng.choice([cardboard, grey, green])
            with group((x, R(-0.048, 0.018), z + 0.02), rot=(0, 0, R(-0.033, 0.033))):
                box(0, 0, 0.126, 0.328, 0.471, 0.252, m, 0.006)
                box(0, 0, 0.257, 0.345, 0.486, 0.057, m, 0.006)
                box(0, -0.237, 0.118, 0.16, 0.006, 0.066, paper)
                text("FILE  %02d" % (1 + i * 3 + j), 0, -0.242, 0.118, 0.034, ink, "Mono-Regular")
                cyl(0, -0.25, 0.188, 0.019, 0.012, aged, front)
                cyl(0, -0.257, 0.188, 0.015, 0.003, dark, front)
                for side in [-1, 1]:
                    # Cotton tape pulled tight over the lid and down both ends.
                    x0, x1 = 0.114 * side - 0.0055, 0.114 * side + 0.0055
                    path = [(-0.2364, 0.002), (-0.2364, 0.2275), (-0.2439, 0.2283), (-0.2439, 0.2862),
                            (0.2439, 0.2862), (0.2439, 0.2283), (0.2364, 0.2275), (0.2364, 0.002)]
                    strip = [(x, y, z) for y, z in path for x in (x0, x1)]
                    mesh("Tape", strip, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(7)], linen)


def ladder(rail=tube):
    """rail(points, radius, material) sweeps the two stiles. The default is a
    curve, which samples the whole print sheet; see wooden.rail."""
    for s in [-1, 1]:
        x = s * 0.271
        rail([(x, 0.053, 0), (x, 0.427, 2.536)], 0.038, oak)
        bar((x, 0.045, 0.027), (x, 0.059, 0.11), 0.042, bronze)
        bar((x, 0.396, 2.336), (x, 0.414, 2.454), 0.043, brass)
    for j in range(8):
        z = 0.275 + j * 0.279
        box(0, 0.052 + 0.148 * z, z, 0.536, 0.122, 0.042, oak, 0.009)
        for s in [-1, 1]:
            cyl(s * 0.271, 0.016 + 0.148 * z, z, 0.008, 0.021, brass, front, n=16)


def dispatch_case():
    # Rear hinge at y=.215, z=.291. The register lies in the open tray.
    # A hollow base under a false floor of green baize.
    box(0, 0, 0.0175, 0.724, 0.46, 0.025, hide, 0.012)
    for s in [-1, 1]:
        box(0, 0.2175 * s, 0.078, 0.724, 0.025, 0.146, hide, 0.008)
        box(0.3495 * s, 0, 0.078, 0.025, 0.46, 0.146, hide, 0.008)
    box(0, 0, 0.031, 0.674, 0.41, 0.002, dark)
    with item("lining"):
        box(0, 0, 0.168, 0.664, 0.404, 0.008, green, 0.002)
        box(0, -0.196, 0.173, 0.05, 0.028, 0.003, aged, 0.001)
    with item("claim"):
        with group((0.1, 0.03, 0.035), rot=(0, 0, 0.08)):
            box(0, 0, 0.004, 0.26, 0.17, 0.008, linen, 0.002)
            box(0, 0, 0.0085, 0.26, 0.003, 0.001, ink)
            text("LLOYD'S", 0, 0.045, 0.0086, 0.03, ink, "Serif-Bold", (0, 0, 0))
            text("ARGOSY - TOTAL LOSS", 0, -0.035, 0.0086, 0.016, ink, "Mono-Bold", (0, 0, 0))
        for i, (x, y) in enumerate([(-0.17, 0.08), (-0.2, -0.06), (-0.06, -0.1)]):
            with group((x, y, 0.032 + 0.034 * (i == 0)), rot=(0, 0, 0.3 * i - 0.2)):
                box(0, 0, 0.017, 0.16, 0.085, 0.034, paper, 0.003)
                box(0, 0, 0.017, 0.024, 0.087, 0.036, brass, 0.001)
    for s in [-1, 1]:
        box(0.344 * s, 0, 0.209, 0.036, 0.454, 0.166, hide, 0.007)
        box(0, 0.218 * s, 0.21, 0.694, 0.025, 0.166, hide, 0.006)
        box(0, 0.222 * s, 0.29, 0.716, 0.018, 0.006, aged)
        box(0.233 * s, -0.232, 0.151, 0.058, 0.018, 0.281, ebony)
        box(0.233 * s, -0.245, 0.244, 0.067, 0.016, 0.087, aged, 0.006)
        trim(0.233 * s, -0.256, 0.244, 0.058, 0.081, 0.007, 0.018, brass)
        cyl(0.233 * s, -0.268, 0.237, 0.009, 0.011, bronze, front)
        for end in [-1, 1]:
            box(s * 0.327, end * 0.2, 0.039, 0.074, 0.069, 0.079, brass, 0.012)
        cyl(s * 0.246, 0.217, 0.291, 0.017, 0.122, brass, (0, pi / 2, 0))
    tube(
        [
            (-0.088, -0.24, 0.169),
            (-0.074, -0.295, 0.155),
            (0.074, -0.295, 0.155),
            (0.088, -0.24, 0.169),
        ],
        0.012,
        hide,
        bezier=True,
    )
    box(0, -0.246, 0.24, 0.178, 0.022, 0.069, aged, 0.005)
    for x in [-0.049, 0, 0.049]:
        cyl(x, -0.257, 0.239, 0.026, 0.035, ebony, (0, pi / 2, 0))
        for i in range(5):
            a = i * 0.53 - 1.06
            box(
                x,
                -0.257 - 0.026 * cos(a),
                0.239 + 0.026 * sin(a),
                0.024,
                0.004,
                0.003,
                brass,
                0,
                (-a, 0, 0),
            )
    with item("trunk-lid"):
        box(0, 0, 0.354, 0.724, 0.46, 0.118, hide, 0.017)
        box(0, 0, 0.294, 0.672, 0.403, 0.009, green)
        for s in [-1, 1]:
            box(s * 0.233, 0, 0.355, 0.057, 0.474, 0.13, ebony, 0.007)
            box(s * 0.233, -0.244, 0.327, 0.065, 0.015, 0.054, aged)
            for end in [-1, 1]:
                box(s * 0.327, end * 0.2, 0.376, 0.074, 0.069, 0.079, brass, 0.012)
        with group((0.058, 0.027, 0.417), rot=(0, 0, -0.17)):
            box(0, 0, 0, 0.249, 0.164, 0.004, paper)
            for z, title in [(0.039, "H. HALE"), (-0.027, "CALAIS")]:
                text(title, 0, z, 0.0024, 0.047, ink, "Mono-Bold", (0, 0, 0))
            box(0, 0, 0.0024, 0.199, 0.003, 0.0004, ink)
    with item("register"), group((-0.012, -0.014, 0.222), rot=(0, 0, 0.019)):
        box(0, 0, 0, 0.446, 0.328, 0.06, paper, 0.003)
        box(0, 0, 0.033, 0.455, 0.34, 0.011, green, 0.004)
        box(0, 0, -0.033, 0.455, 0.34, 0.011, green, 0.004)
        box(-0.223, 0, 0, 0.033, 0.34, 0.078, green, 0.007)
        for y in [-0.147, -0.106, 0.106, 0.147]:
            box(-0.222, y, 0, 0.036, 0.009, 0.081, leaf)
        for d in [0.0, 0.012]:
            for side in [-1, 1]:
                box(0.008, side * (0.145 - d), 0.039, 0.394 - d * 2, 0.002, 0.001, leaf)
                box(0.008 + side * (0.197 - d), 0, 0.039, 0.002, 0.291 - d * 2, 0.001, leaf)
        text("ARGOSY", 0, 0.065, 0.04, 0.049, leaf, "Serif-Bold", (0, 0, 0), spacing=1.35)
        text("CREW REGISTER", 0, 0, 0.04, 0.038, leaf, "Serif-Bold", (0, 0, 0))
        text("1936", 0, -0.068, 0.04, 0.035, leaf, "Serif-Regular", (0, 0, 0))


def west():
    from wooden import rail

    with group(rot=(0, 0, pi / 2)):
        with item("cabinet"):
            with group((0, WALL, 0)):
                catalog()
        with item("parcels"), group((-2.253, 2.747, 0)):
            parcels()
        with item("west-case"):
            case(2.279, 1.219, west=True, corner=(0, 0.25))
        with item("ladder"), group((2.078, 2.096, 0.016), rot=(-0.0, 0, 0)):
            ladder(rail)
        with item("trunk"), group((-1.568, 2.006, 0.005), rot=(0, 0, 0.195)):
            dispatch_case()
        for s in [-1, 1]:
            with up_close():
                sconce(s * 1.377, 1.914, ON_WALL)
            light((1.62 * s, 1.23, 1.606), 19, "ffd796", 0.72, (s * 2.33, 2.561, 1.34), 1.3)
        light((0, 0.53, 2.077), 29, "ffe4bd", 1.46, (0, 2.606, 0.827), 0.72)
