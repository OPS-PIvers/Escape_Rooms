"""Panelled exit, illuminated passage and the objects by the door."""

from passage import passage
from room import ledgers, sconce, trim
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
    silk,
    sin,
    steel,
    tau,
    text,
    tube,
    wood,
)


def aperture():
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
    box(0, 2.921, 2.62, 0.536, 0.041, 0.14, ebony)
    trim(0, 2.896, 2.62, 0.509, 0.131, 0.009, 0.017, gold)
    text("EXIT", 0, 2.882, 2.619, 0.108, ivory, "Serif-Bold", spacing=1.6)
    for z in [0.269, 1.218, 2.219]:
        cyl(-0.616, 3.038, z, 0.017, 0.205, brass)
    box(0, 3.071, 0.011, 1.31, 0.272, 0.022, aged)
    # Recessed reveal around the jamb.
    for side in [-1, 1]:
        box(side * 0.667, 3.23, 1.219, 0.094, 0.279, 2.445, ebony)
    box(0, 3.22, 2.506, 1.447, 0.305, 0.183, ebony)
    box(0, 3.22, -0.01, 1.35, 0.252, 0.045, ebony)
    # Light leaking under the closed door.
    light((0, 2.971, 0.043), 1.45, "ffb563", 0.973, (0, 2.42, 0.005), 0.018)


def office_door():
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
    for j in range(29):
        x = (j - 14) * 0.032
        box(x, 3.011, 1.958, 0.0018, 0.004, 0.65, aged, 0)
    for s in [-1, 1]:
        box(s * 0.362, 3, 1.958, 0.009, 0.01, 0.662, bronze)
        box(0, 3, 1.958 + 0.228 * s, 0.961, 0.012, 0.01, bronze)
    box(0, 2.996, 1.958, 0.634, 0.023, 0.184, ebony, 0.005)
    trim(0, 2.981, 1.958, 0.61, 0.16, 0.006, 0.009, brass)
    text("PRIVATE", 0, 2.974, 1.957, 0.098, leaf, "Serif-Bold", spacing=1.27)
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


def coatstand():
    with group((1.773, 2.471, 0)):
        lathe(
            0,
            0,
            0.016,
            [
                (0, 0),
                (0.086, 0),
                (0.098, 0.046),
                (0.067, 0.11),
                (0.053, 0.132),
                (0.037, 0.201),
                (0.034, 1.74),
                (0.063, 1.796),
                (0.034, 1.819),
                (0.027, 1.935),
                (0.061, 1.98),
                (0.044, 2.045),
                (0, 2.074),
            ],
            bronze,
        )
        for a in [i * tau / 6 for i in range(6)]:
            with group(rot=(0, 0, a)):
                tube(
                    [(0, 0, 0.2), (0.114, 0, 0.122), (0.268, 0, 0.089), (0.306, 0, 0.016)],
                    0.025,
                    bronze,
                    bezier=True,
                )
                ball(0.306, 0, 0.03, 0.024, 0.023, 0.03, brass)
                tube(
                    [
                        (0, 0, 1.595),
                        (0.162, 0, 1.734),
                        (0.245, 0, 1.95),
                        (0.292, 0, 1.959),
                        (0.309, 0, 1.937),
                    ],
                    0.016,
                    bronze,
                    bezier=True,
                )
                ball(0.31, 0, 1.937, 0.023, 0.023, 0.024, brass)
                tube([(0, 0, 1.734), (0.143, 0, 1.56), (0.184, 0, 1.578)], 0.011, brass, bezier=True)
        for z in [0.188, 0.425, 1.516, 1.807, 1.85]:
            ring(0, 0, z, 0.043, 0.01, brass)
        ring(0, 0, 0.49, 0.278, 0.016, bronze)
        # Felt hat hooked over one of the pegs.
        felt = material("Felt", "362b24", 0.82, micro=450, velvet=0.6)
        with group((0.239, -0.028, 1.955), rot=(0.052, 0.761, 0.335), scale=(0.94, 1.157, 1)):
            lathe(
                0,
                0,
                0,
                [
                    (0, 0),
                    (0.095, 0),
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
            cyl(0, 0, 0.039, 0.097, 0.038, black)
        # A heavy, folded wool scarf, two staggered tails.
        for j in range(2):
            with group((-0.223, -0.204 + j * 0.04, 1.934 - j * 0.007), rot=(0, -0.096 * j, 0)):
                pts = []
                faces = []
                for n in range(38):
                    t = n / 37
                    for i in range(25):
                        u = i / 24
                        pts.append(
                            (
                                (u - 0.5) * (0.165 + 0.09 * t) + 0.037 * sin(t * 8),
                                -0.057 * sin(t * 3.2) + 0.027 * sin(u * 14 + t * 2),
                                -t * (0.976 - j * 0.204),
                            )
                        )
                        if n * i:
                            k = len(pts) - 1
                            faces.append((k - 26, k - 25, k, k - 1))
                mesh("Scarf", pts, faces, silk, True)
                for a in [1, 3]:
                    tube(pts[-25 * a : -25 * (a - 1) or None], 0.004, aged)
                for pt in pts[-25:]:
                    x, y, z = pt
                    bar(pt, (x, y, z - R(0.029, 0.077)), 0.0014, aged, 8)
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
    with group((-1.99, 2.664, 0.0), rot=(0, 0, -0.064)):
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
        with group((-0.183, 0, 0.902)):
            lathe(
                0,
                0,
                0,
                [
                    (0.104, 0),
                    (0.113, 0.018),
                    (0.101, 0.034),
                    (0.056, 0.044),
                    (0.022, 0.073),
                    (0.018, 0.094),
                    (0.036, 0.126),
                    (0.019, 0.159),
                    (0.013, 0.467),
                    (0.033, 0.483),
                    (0, 0.498),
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
    with group(rot=(0, 0, pi)):
        with item("exit-frame"):
            aperture()
        passage()
        with item("sideboard"):
            console()
        with item("coat"):
            coatstand()
        for s in [-1, 1]:
            sconce(s * 1.113, 1.981)
        light((-0.66, 0.54, 2.09), 26, "ffddb1", 1.33, (0, 2.78, 1.042), 1.44)
        light((1.338, 1.081, 2.532), 16, "a0d1ff", 0.64, (1.961, 2.35, 1.384), 1.06)
