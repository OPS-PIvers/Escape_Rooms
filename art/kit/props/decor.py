"""Bins, clocks, flags, switches, clothes and frames."""

from math import atan2, cos, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

import numpy as np

from forms import loft, rrect, sheet
from mathutils import Vector
from studio import ball, box, cyl, group, lathe, mark, material, mesh, obj, plane, text, tube

from props import art
from props import finishes as F


def _hollow(rings_out, lip, m, name):
    """A bin: outer wall up through `rings_out` (bottom first), a rolled lip,
    then the inside wall back down, following the taper, to a floor a
    few centimetres up."""
    top = rings_out[-1]

    def scale(ring_, k, dz):
        cx = sum(p[0] for p in ring_) / len(ring_)
        cy = sum(p[1] for p in ring_) / len(ring_)
        return [(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, p[2] + dz) for p in ring_]

    secs = list(rings_out)
    secs += [scale(top, lip, 0.004), scale(top, lip, 0.03), scale(top, 0.985, 0.034), scale(top, 0.965, 0.02)]
    secs += [scale(r, 0.955, 0.03) for r in reversed(rings_out[1:-1])]
    loft(secs, m, name=name)


def crumple(x, y, z, r, seed=1, m=None):
    """A sheet of paper screwed into a ball: creased facets, no two alike."""
    rng = Random(seed)
    rows, cols = 7, 11
    verts, faces = [(0, 0, -r * 0.8)], []
    for i in range(1, rows):
        for j in range(cols):
            a, b = tau * (j + 0.5 * (i % 2) + rng.uniform(-0.2, 0.2)) / cols, pi * (i + rng.uniform(-0.2, 0.2)) / rows - pi / 2
            q = r * rng.uniform(0.74, 1.06)
            verts.append((q * cos(b) * cos(a), q * cos(b) * sin(a) * 0.86, q * sin(b) * 0.9))
    verts.append((0, 0, r * 0.8))
    last = len(verts) - 1
    for j in range(cols):
        k = (j + 1) % cols
        faces += [(0, 1 + k, 1 + j), (last, last - cols + j, last - cols + k)]
        for i in range(rows - 2):
            p, q, u, v = 1 + i * cols + j, 1 + i * cols + k, 1 + (i + 1) * cols + k, 1 + (i + 1) * cols + j
            faces += [(p, q, u), (p, u, v)] if (i + j) % 2 else [(p, q, v), (q, u, v)]
    with group((x, y, z)):
        mesh("Crumpled paper", verts, faces, m or F.copy_paper, False)


def _recycle_mark(R, width, m):
    """The chasing-arrows mark as flat print on the XZ plane, facing -Y:
    three bands, each folded round a corner of the triangle into a head."""
    corner = [(R * cos(pi / 2 - k * tau / 3), R * sin(pi / 2 - k * tau / 3)) for k in range(3)]

    def along(k, t):
        (ax, az), (bx, bz) = corner[k % 3], corner[(k + 1) % 3]
        return ax + (bx - ax) * t, az + (bz - az) * t

    for k in range(3):
        line = [along(k - 1, 0.64), along(k - 1, 0.86), along(k, 0.14), along(k, 0.36)]
        left, right = [], []
        for i, (x, z) in enumerate(line):
            norms = []
            for p, q in ((i - 1, i), (i, i + 1)):
                if 0 <= p and q < len(line):
                    dx, dz = line[q][0] - line[p][0], line[q][1] - line[p][1]
                    L = sqrt(dx * dx + dz * dz)
                    norms.append((-dz / L, dx / L))
            nx, nz = sum(n[0] for n in norms), sum(n[1] for n in norms)
            L = sqrt(nx * nx + nz * nz)
            nx, nz = nx / L, nz / L
            mitre = width / 2 / max(0.3, nx * norms[0][0] + nz * norms[0][1])
            left.append((x + nx * mitre, 0, z + nz * mitre))
            right.append((x - nx * mitre, 0, z - nz * mitre))
        n = len(line)
        mesh("Recycle band", left + right, [(n + i, n + i + 1, i + 1, i) for i in range(n - 1)], m)
        (x, z), (tx, tz) = line[-1], along(k, 0.57)
        dx, dz = tx - x, tz - z
        L = sqrt(dx * dx + dz * dz)
        nx, nz = -dz / L * width * 0.98, dx / L * width * 0.98
        mesh("Recycle head", [(x + nx, 0, z + nz), (tx, 0, tz), (x - nx, 0, z - nz)], [(2, 1, 0)], m)


def recycling_bin():
    """A large blue recycling container like the one by the copier: a
    tall tapered body with rounded corners, a rolled rim, moulded hand
    holds, the recycling mark and RECYCLE printed on the front, paper
    inside."""
    w0, d0, w1, d1, h = 0.48, 0.36, 0.56, 0.42, 0.82
    rings_out = [rrect(w0 - 0.02, d0 - 0.02, 0.06, 8, 0.0), rrect(w0, d0, 0.07, 8, 0.02)]
    for k in range(1, 9):
        t = k / 8
        rings_out.append(rrect(w0 + (w1 - w0) * t, d0 + (d1 - d0) * t, 0.07 + 0.01 * t, 8, 0.02 + (h - 0.02) * t))
    _hollow(rings_out, 1.04, F.bin_blue, "Recycling bin")
    # Hand holds moulded into the sides near the top.
    for s in (-1, 1):
        box(s * (w1 / 2 + 0.006), 0, h - 0.09, 0.03, 0.18, 0.035, F.bin_blue, 0.012)
    # The print lies on the front, leaning out with its taper.
    tilt = atan2((d1 - d0) / 2, h - 0.02)

    def front(z):
        return -(d0 + (d1 - d0) * (z - 0.02) / (h - 0.02)) / 2 - 0.0012

    with group((0, front(h * 0.6), h * 0.6), rot=(tilt, 0, 0)):
        _recycle_mark(0.108, 0.03, F.print_white)
    with group((0, front(h * 0.38), h * 0.38), rot=(tilt, 0, 0)):
        text("RECYCLE", 0, -0.0005, 0, 0.055, F.print_white, "Sans-Bold")
    # Paper near the top, clear of the walls, and a few crumpled drafts.
    for k, (x, y, r) in enumerate(((-0.07, 0.012, 0.12), (0.08, -0.012, -0.16), (0.015, 0.0, 1.45))):
        box(x, y, h - 0.13 + k * 0.012, 0.215, 0.28, 0.002, F.copy_paper, 0, rot=(0.03 * k, 0.05 - 0.04 * k, r))
    crumple(0.12, 0.07, h - 0.075, 0.043, 3)
    crumple(-0.13, -0.05, h - 0.085, 0.036, 8)
    crumple(0.05, 0.1, h - 0.08, 0.03, 5)


def return_truck(w=0.72, d=0.52, h=0.78, platform=0.5):
    """A library's depressible book truck, the grey tub under a drop slot:
    four panels between rounded corner posts, a black bumper round the rim,
    a push bar at +X, swivel casters, and a carpeted platform on springs
    that sinks as books land on it. Open on top. Returns the height of the
    platform's surface, for the caller to lay books on."""
    from props.seating import caster

    mark("furniture", w=w, d=d, h=h)
    wall = F.bin_grey
    foot, t, post = 0.12, 0.016, 0.018
    hx, hy = w / 2 - post, d / 2 - post
    mid, tall = (foot + h - 0.02) / 2, h - 0.02 - foot
    for s in (-1, 1):
        box(0, s * hy, mid, 2 * hx, t, tall, wall, 0)
        box(s * hx, 0, mid, t, 2 * hy, tall, wall, 0)
        # A pressed stiffening rib along each long side.
        box(0, s * (hy + t / 2 + 0.002), h - 0.13, 2 * hx - 0.06, 0.006, 0.03, wall, 0.0025)
        for q in (-1, 1):
            cyl(s * hx, q * hy, mid, post, tall + 0.004, wall, n=20)
            caster(s * (hx - 0.05), q * (hy - 0.05), 0.07)
    box(0, 0, foot - 0.006, 2 * hx, 2 * hy, 0.012, wall, 0)
    rim = rrect(2 * hx + 0.014, 2 * hy + 0.014, 0.02, 6, h - 0.017)
    tube([*rim, rim[0]], 0.017, F.rubber)
    text("BOOK RETURN", 0, -hy - t / 2 - 0.0008, h - 0.22, 0.042, F.print_white, "Sans-Bold")
    # The platform, a finger's width clear of the walls, on its scissor.
    pw, pd = 2 * hx - t - 0.016, 2 * hy - t - 0.016
    box(0, 0, platform - 0.012, pw, pd, 0.02, F.grey_plastic, 0.002)
    box(0, 0, platform, pw - 0.004, pd - 0.004, 0.006, F.seat_fabric, 0)
    x = hx + t / 2
    for q in (-1, 1):
        tube([(x, q * 0.15, h - 0.12), (x + 0.045, q * 0.15, h - 0.105), (x + 0.06, q * 0.135, h - 0.1)], 0.009, F.chrome)
    tube([(x + 0.06, -0.14, h - 0.1), (x + 0.06, 0.14, h - 0.1)], 0.012, F.rubber)
    return platform + 0.003


def trash_can(r=0.2, h=0.62):
    """Round black commercial waste can with venting ribs and a rolled rim,
    a grey liner folded over the top."""
    prof = [(0, 0), (r * 0.82, 0), (r * 0.86, 0.02), (r, h), (r * 1.06, h + 0.004), (r * 1.07, h + 0.02),
            (r * 0.99, h + 0.026), (r * 0.94, h + 0.01), (r * 0.8, 0.06), (0, 0.06)]
    lathe(0, 0, 0, prof, F.bin_black, 40)
    for k in range(4):
        a = k * tau / 4 + pi / 4
        rr = r * 0.93
        box(rr * cos(a), rr * sin(a), h * 0.45, 0.03, 0.03, h * 0.75, F.bin_black, 0.01, rot=(0, 0, a))
    lathe(0, 0, h - 0.03, [(r * 1.0, 0), (r * 1.075, 0.02), (r * 1.08, 0.055), (r * 0.98, 0.06)], F.bin_liner, 40)


def square_diffuser():
    """A pressed steel supply diffuser for a 2x2 ft tile, local z=0 at the
    T-bar: a flanged pan with the round duct dark in its middle, and two thin
    square cones hung under it, the inner one closed by a plaque."""
    # Enamel, not bare metal: a metal value mirrors the furniture's colours.
    steel = material("Pearl enamel louvres","cfcec7",.5)

    def folded(levels, name):
        """A square of thin sheet through (half width, z) levels, both sides."""
        verts, faces = [], []
        for r, z in levels:
            n = len(verts)
            verts.extend((x * r, y * r, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)))
            if n:
                faces.extend((n - 4 + i, n + i, n + (i + 1) % 4, n - 4 + (i + 1) % 4) for i in range(4))
        mesh(name, verts, faces, steel)

    folded([(.296, -.0025), (.292, -.006), (.262, -.006), (.250, -.0035), (.215, -.0035), (.180, -.0035), (.150, -.0035), (.001, -.0035)], "Diffuser pan")
    cyl(0, 0, -.0045, .152, .0015, F.black_plastic, n=40)
    # Down the outside, round the hem, back up the inside.
    folded([(.150, -.010), (.206, -.034), (.212, -.0345), (.212, -.0370), (.205, -.0365), (.149, -.0125)], "Outer cone")
    folded([(.088, -.020), (.134, -.052), (.140, -.0530), (.140, -.0555), (.133, -.0550), (.128, -.0530), (.095, -.0530), (.06, -.0530), (.03, -.0530), (.001, -.0530)], "Inner cone")
    cyl(0, 0, -.055, .009, .005, steel, n=16)
    for s in (-1, 1):
        box(s * .1, 0, -.018, .003, .02, .034, steel, 0)


def convector(length=2.0, d=0.19, h=0.36):
    """A black steel heater cover like the ones along the media center's
    windows, its back on the wall at y = 0: a plain front, a sloping top
    with a row of slots, a joint every metre or so, a recessed foot."""
    mark("furniture", w=length, d=d, h=h)
    front, brow = h * 0.62, d * 0.52
    side = [(0, 0.035), (-d, 0.035), (-d, front), (-brow, h), (0, h)]
    n = len(side)
    verts = [(x, y, z) for x in (-length / 2, length / 2) for y, z in side]
    faces = [(k + n, (k + 1) % n + n, (k + 1) % n, k) for k in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))[::-1]]
    mesh("Heater cover", verts, faces, F.bin_black)
    box(0, -d / 2 + 0.012, 0.019, length - 0.01, d - 0.05, 0.034, F.black_plastic, 0)
    # The slots, cut across the slope and never through a joint.
    run, rise = d - brow, h - front
    tilt, slope = atan2(rise, run), sqrt(run * run + rise * rise)
    parts = max(1, round(length / 1.05))
    part = length / parts
    for p in range(parts):
        x0 = -length / 2 + p * part
        if p:
            box(x0, -d - 0.0006, (front + 0.035) / 2, 0.05, 0.0012, front - 0.035, F.bin_black, 0)
        many = int((part - 0.09) / 0.034)
        with group((x0 + part / 2, -(d + brow) / 2, (front + h) / 2), rot=(tilt, 0, 0)):
            for k in range(many):
                box((k - (many - 1) / 2) * 0.034, 0, 0.0008, 0.017, slope - 0.034, 0.0016, F.black_plastic, 0)


def wall_clock(hour=11, minute=2, second=40):
    """School wall clock, face to -Y, its back on the wall at y = 0: a
    rounded black case, a white dial with minute ticks, numerals, tapered
    hands and a F.red sweep second hand."""
    R = 0.175
    case = [(0, 0), (R - 0.01, 0), (R + 0.006, -0.008), (R + 0.012, -0.03), (R + 0.008, -0.05), (R - 0.004, -0.058), (R - 0.012, -0.054), (R - 0.012, -0.045)]
    lathe(0, 0, 0, case[::-1], F.black_plastic, 64, rot=(-pi / 2, 0, 0))
    fy = -0.0455
    # The dial in rings, so a room lit per vertex sees light between the hands.
    lathe(0, fy, 0, [(R - 0.012, -0.004)] + [(q, 0) for q in (R - 0.012, 0.135, 0.105, 0.075, 0.048, 0.026, 0)], F.clock_face, 64, rot=(pi / 2, 0, 0))
    for k in range(60):
        a = k * tau / 60
        long = k % 5 == 0
        L = 0.022 if long else 0.009
        rr = R - 0.03 - L / 2
        box(rr * sin(a), fy - 0.0006, rr * cos(a), 0.006 if long else 0.0022, 0.001, L, F.black_plastic, 0, rot=(0, a, 0))
    for n in range(1, 13):
        a = n * tau / 12
        rr = R - 0.07
        text(str(n), rr * sin(a), fy - 0.0008, rr * cos(a), 0.034, F.black_plastic, "Sans-Bold")
    text("QUARTZ", 0, fy - 0.0008, -0.055, 0.011, F.black_plastic, "Sans-Regular")

    def hand(angle, length, root, tail, m, y):
        pts = [(-root, -tail), (root, -tail), (root * 0.5, length), (0, length + 0.008), (-root * 0.5, length)]
        with group((0, y, 0), rot=(0, angle, 0)):
            verts = [(x, -0.0008, z) for x, z in pts] + [(x, 0.0008, z) for x, z in pts]
            n = len(pts)
            faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
            mesh("Clock hand", verts, faces, m)

    ha = (hour % 12 + minute / 60) / 12 * tau
    ma = (minute + second / 60) / 60 * tau
    sa = second / 60 * tau
    hand(ha, 0.085, 0.009, 0.018, F.black_plastic, fy - 0.003)
    hand(ma, 0.13, 0.007, 0.02, F.black_plastic, fy - 0.005)
    hand(sa, 0.14, 0.0018, 0.035, F.second_red, fy - 0.007)
    cyl(0, fy - 0.008, 0, 0.008, 0.005, F.second_red, rot=(pi / 2, 0, 0), n=16)


def flag(length=1.6, angle=0.75, stars=50):
    """Classroom flag on a gold pole slanting up and out from a wall bracket
    at the origin (wall at y = 0, room toward -Y). Indoors there is no
    wind: the cloth hangs straight down from the pole in soft vertical
    folds, its hoist along the upper part of the pole, gold fringe on the
    fly edge. stars=48 for a room before 1959: six even rows of eight."""
    du = (0, -sin(angle), cos(angle))  # along the pole

    def P(t):
        return (0, du[1] * t, du[2] * t)

    with group(rot=(angle, 0, 0)):
        cyl(0, 0, length / 2, 0.011, length, F.gilt, n=16)
        lathe(0, 0, length + 0.01, [(0, 0), (0.016, 0.0), (0.03, 0.04), (0.012, 0.08), (0, 0.1)], F.gilt, 24)
    # Bracket on the wall: plate and a socket.
    box(0, -0.006, 0, 0.06, 0.012, 0.14, F.gilt, 0.004)
    with group((0, -0.03, 0.02), rot=(angle, 0, 0)):
        cyl(0, 0, 0.04, 0.02, 0.12, F.gilt, n=16)

    # The cloth: u along the hoist (pole), v hanging down. Stripes run
    # along the fly (down), so the 13 stripes are bands of u.
    t0, t1 = length - 0.95, length - 0.06  # the hoist along the pole
    fly = 1.25  # how far the cloth hangs below the hoist line

    def cloth(u, v):
        """Point on the cloth at hoist fraction u (0 at the pole top end,
        1 at the lower end) and fly fraction v (0 at the pole, 1 at the
        hem)."""
        t = t1 + (t0 - t1) * u
        x0, y0, z0 = P(t)
        # Hangs mostly straight down, swinging slightly in toward the wall.
        drop = fly * v
        fold = 0.035 * sin(5.2 * pi * v * 0.6 + 2.5 * u) * min(1, v * 3) + 0.02 * sin(9 * pi * u + 1.3) * v
        return (x0 + fold, y0 + 0.08 * v * v + 0.015 * sin(3 * pi * u) * v, z0 - drop + 0.03 * u * v)

    stripes = 13
    canton_v = 0.4
    canton_u = 7 / 13
    for k in range(stripes):
        u0, u1 = k / stripes, (k + 1) / stripes
        m = F.flag_red if k % 2 == 0 else F.flag_white
        if (k + 1) / stripes <= canton_u + 1e-6:
            # The canton covers this stripe near the pole.
            _patch_v(cloth, u0, u1, 0.0, canton_v, F.flag_blue)
            _patch_v(cloth, u0, u1, canton_v, 1.0, m)
        else:
            _patch_v(cloth, u0, u1, 0.0, 1.0, m)
    # Stars on the canton, on its outer face.
    rows = [((r + 0.7) / 9.6, [(c + (0.5 if r % 2 == 0 else 1.0)) / 6.2 for c in range(6 if r % 2 == 0 else 5)]) for r in range(9)]
    if stars == 48:
        rows = [((r + 0.5) / 6, [(c + 0.5) / 8 for c in range(8)]) for r in range(6)]
    for down, across in rows:
        for v in across:
            u, v = down * canton_u, v * canton_v
            _star(cloth, u, v)
    # Gold fringe along the hem.
    hem = [cloth(i / 24, 1.0) for i in range(25)]
    tube([(x, y, z - 0.015) for x, y, z in hem], 0.012, F.fringe_gold)
    # Cord and tassel from the pole top.
    x, y, z = P(t1 + 0.02)
    tube([(x, y, z), (x + 0.03, y - 0.01, z - 0.25), (x + 0.02, y, z - 0.45)], 0.003, F.fringe_gold, bezier=True)
    lathe(x + 0.02, y, z - 0.52, [(0, 0), (0.012, 0.01), (0.008, 0.06), (0.003, 0.08), (0, 0.085)], F.fringe_gold, 12)


def _star(cloth, u, v, r=0.0155):
    """A five-pointed star sewn on each face of the cloth, one point up the
    hoist, lying in the fold it falls on."""
    at = Vector(cloth(u, v))
    up = (Vector(cloth(u - 0.01, v)) - Vector(cloth(u + 0.01, v))).normalized()
    out = (Vector(cloth(u, v + 0.01)) - Vector(cloth(u, max(0, v - 0.01)))).normalized()
    face = up.cross(out).normalized()
    out = face.cross(up)
    for s in (-1, 1):
        rim = [at + face * s * 0.004 + (up * cos(k * pi / 5) + out * sin(k * pi / 5)) * (r if k % 2 == 0 else r * 0.4) for k in range(10)]
        verts = [tuple(at + face * s * 0.004)] + [tuple(p) for p in rim]
        # up, out and face turn the same way round as x, y and z.
        faces = [(0, k + 1, (k + 1) % 10 + 1)[::s] for k in range(10)]
        mesh("Flag star", verts, faces, F.flag_white)


def _patch_v(cloth, u0, u1, v0, v1, m, nu=2, nv=14):
    nv = max(3, round(nv * (v1 - v0)))
    grid = [[cloth(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    sheet(grid, 0.0025, m, name="Flag cloth")


def light_switch(x, y, z, face):
    """A white decorator rocker switch flush on a wall: the plate's back at
    (x, y) facing `face` (an angle: 0 faces -Y). Returns nothing; the
    rocker is part of the same piece."""
    plate = material("Switch plate", "f1f0ea", 0.35)
    with group((x, y, z), rot=(0, 0, face)):
        outer = rrect(0.07, 0.115, 0.006, 3)
        inner = rrect(0.064, 0.109, 0.005, 3)
        loft([[(px, 0.0, pz) for px, pz, _ in outer], [(px, -0.004, pz) for px, pz, _ in outer],
              [(px, -0.006, pz) for px, pz, _ in inner]], plate, name="Switch plate")
        box(0, -0.0075, 0, 0.033, 0.004, 0.066, plate, 0.0015, rot=(0.05, 0, 0))
        cyl(0, -0.0062, 0.045, 0.0025, 0.001, F.chrome, rot=(pi / 2, 0, 0), n=8)
        cyl(0, -0.0062, -0.045, 0.0025, 0.001, F.chrome, rot=(pi / 2, 0, 0), n=8)


def puffer_jacket():
    """A down jacket hung by its loop from a hook at the origin, its back
    against a surface at y = 0 and its front toward -Y. How it hangs comes
    from a cloth simulation (puffer_sim.py): the shoulders collapse from the
    loop, the front falls in long folds and the sleeves drop where they
    may. Here the settled cloth is refined and quilted: channels of down
    pinched at every row of stitching, armhole seams, a gathered hem and
    cuffs, the zip and two pockets."""
    import bpy
    from mathutils.bvhtree import BVHTree

    from props.puffer_sim import CHANNEL, SLEEVE, coordinates

    kept = np.load(Path(__file__).parent / "data/puffer.npz")
    rest, hung, faces = kept["rest"].astype("f8"), kept["hung"].astype("f8"), kept["faces"]
    drop = 0.066

    def refined(points):
        """Two rounds of smooth subdivision."""
        me = bpy.data.meshes.new("puffer")
        me.from_pydata(points.tolist(), [], [tuple(dict.fromkeys(f)) for f in faces.tolist()])
        ob = bpy.data.objects.new("puffer", me)
        bpy.context.scene.collection.objects.link(ob)
        if points is hung:
            soften = ob.modifiers.new("Soften", "SMOOTH")
            soften.factor, soften.iterations = 0.5, 2
        mod = ob.modifiers.new("Fine", "SUBSURF")
        mod.levels = mod.render_levels = 2
        out = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(ob)
        return out

    pattern, cloth = refined(rest), refined(hung)
    count = len(cloth.vertices)

    def read(me, field):
        got = np.empty(count * 3, "f4")
        (me.vertices if field == "co" else me.vertex_normals).foreach_get("co" if field == "co" else "vector", got)
        return got.reshape(-1, 3).astype("f8")

    q, p, normal = read(pattern, "co"), read(cloth, "co"), read(cloth, "normal")
    down, round_, seam, side = coordinates(q)
    length = np.linalg.norm(np.diff(SLEEVE, axis=0), axis=1).sum()
    sleeve = seam > 0
    # The stitching wanders a little, and the down has shifted in the
    # channels: full here, thin there, never two alike.
    t = down + 0.0022 * np.sin(round_ * 21 + side) + 0.0015 * np.sin(round_ * 53 + 2 * side)
    row = np.floor(t / CHANNEL)
    u = np.abs(2 * (t / CHANNEL - row) - 1)
    full = 1 + 0.26 * np.sin(round_ * 19 + row * 2.3 + side) + 0.16 * np.sin(round_ * 47 - row * 1.7)
    puff = (1 - u ** 2.6) * 0.0082 * full
    # Little puckers run off the thread and die out before mid channel.
    puff += u ** 4 * (1 - u ** 14) * 0.0019 * (np.sin(round_ * 330 + row * 4.1) + 0.7 * np.sin(round_ * 541 + row * 1.3))
    # Everything draws in along the armholes and down the front.
    puff *= np.clip(np.abs(seam) / 0.012, 0, 1) ** 0.6
    front = q[:, 1] < 0
    puff *= np.where(front, np.clip((np.abs(q[:, 0]) - 0.004) / 0.012, 0, 1) ** 0.6, 1)
    # The hem and cuffs are flat bands of stretch fabric.
    hem = ~sleeve & (-q[:, 2] > 0.665)
    cuff = sleeve & (down > length - 0.03)
    band = hem | cuff
    puff = np.where(band, -0.003 + 0.0007 * np.sin(round_ * 900), puff)
    p = p + normal * puff[:, None]
    p[:, 1] = np.minimum(p[:, 1], -0.002)
    p[:, 2] -= drop

    # Drop what faces the door, then thin out the flat parts.
    loops = np.empty(len(cloth.loops), "i4")
    cloth.loops.foreach_get("vertex_index", loops)
    quads = loops.reshape(-1, 4)
    middle, flat = p[quads].mean(axis=1), normal[quads].mean(axis=1)
    quads = quads[~((middle[:, 1] > -0.02) & (flat[:, 1] > 0.35))]
    dark = band[quads].sum(axis=1) >= 3
    for part, m, share in ((quads[~dark], F.nylon, 0.36), (quads[dark], F.nylon_dark, 0.36)):
        used, index = np.unique(part, return_inverse=True)
        me = bpy.data.meshes.new("Puffer")
        me.from_pydata(p[used].tolist(), [], index.reshape(-1, 4).tolist())
        ob = bpy.data.objects.new("Puffer", me)
        bpy.context.scene.collection.objects.link(ob)
        thin = ob.modifiers.new("Thin", "DECIMATE")
        thin.ratio = share
        out = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(ob)
        out.materials.append(m)
        out.polygons.foreach_set("use_smooth", [True] * len(out.polygons))
        obj("Puffer shell", out, (0, 0, 0))

    # The zip and pockets are drawn on the pattern and carried to the cloth.
    tree = BVHTree.FromPolygons(q.tolist(), loops.reshape(-1, 4).tolist())
    whole = loops.reshape(-1, 4)

    def carried(x, z, out=0.0):
        """Where a point on the front of the pattern ended up."""
        hit, _, face, _ = tree.ray_cast((x, -1, z), (0, 1, 0))
        ids = whole[face]
        w = 1 / (np.linalg.norm(q[ids] - np.array(hit), axis=1) + 1e-5) ** 2
        w /= w.sum()
        n = (normal[ids] * w[:, None]).sum(axis=0)
        return tuple((p[ids] * w[:, None]).sum(axis=0) + n / np.linalg.norm(n) * out)

    zipped = [carried(0.0, 0.045 - 0.72 * k / 59, 0.002) for k in range(60)]
    tube(zipped, 0.0042, F.zip_black)
    x, y, z = zipped[5]
    box(x, y - 0.006, z - 0.004, 0.009, 0.004, 0.014, F.chrome, 0.0015)
    tube([(x, y - 0.008, z - 0.01), (x + 0.002, y - 0.011, z - 0.04)], 0.0024, F.zip_black)
    for s in (-1, 1):
        tube([carried(s * (0.1 + 0.05 * k / 11), -0.43 - 0.13 * k / 11, 0.0015) for k in range(12)], 0.0026, F.zip_black)
    # The loop at the back of the neck, over the hook.
    back = p[(q[:, 2] > 0.045) & (np.abs(q[:, 0]) < 0.03) & (q[:, 1] > 0.03)]
    x, y, z = back.mean(axis=0) if len(back) else (0, -0.03, -0.02)
    tube([(x - 0.024, y, z - 0.004), (x - 0.012, -0.043, -0.006), (0, -0.044, 0.002), (x + 0.012, -0.043, -0.006), (x + 0.024, y, z - 0.004)], 0.0026, F.zip_black, bezier=True)


def backpack(colour):
    """A school backpack standing against a wall (its front to -Y): a soft
    body that bulges low and rounds over at the top, a zipped front pocket,
    a zip over the main compartment, a carry loop and padded straps."""
    m = material("Backpack " + colour, colour, 0.75, speckle=60, micro=300)

    def soft(profile, w, d, r, name):
        loft([rrect(w * kw, d * kd, max(0.004, r * min(kw, kd)), 7, z, 0, y) for z, kw, kd, y in profile], m, name=name)

    # Height, width and depth as shares, and how far the slump leans back.
    soft([(0.0, .86, .80, 0), (.006, .93, .90, 0), (.022, .985, .98, 0), (.06, 1.0, 1.04, -.003), (.14, 1.0, 1.06, -.004), (.23, .985, 1.0, 0),
          (.31, .95, .92, .006), (.36, .91, .82, .012), (.395, .85, .70, .018), (.42, .75, .54, .023), (.436, .6, .36, .027), (.443, .42, .2, .029)],
         .31, .17, .075, "Backpack body")
    with group((0, -.088, 0)):
        soft([(.03, .84, .66, .006), (.036, .94, .88, 0), (.06, 1.0, 1.06, 0), (.12, 1.0, 1.14, 0), (.18, .97, 1.0, .003), (.215, .92, .74, .010), (.232, .84, .44, .018)],
             .235, .062, .028, "Backpack pocket")
        # The pocket's zip follows its shoulder.
        tube([(-.108, .002, .15), (-.106, .0, .2), (-.086, -.004, .2235), (0, -.008, .2275), (.086, -.004, .2235), (.106, .0, .2), (.108, .002, .15)], .0026, F.black_plastic, bezier=True)
        box(.078, -.0085, .213, .006, .003, .022, F.silver, .001, rot=(0, -.2, 0))
    # The main zip runs up one side, over the top and down the other.
    side = [(.1535, .02, .14), (.151, .02, .24), (.144, .02, .325), (.126, .02, .392), (.085, .019, .431), (0, .017, .4425)]
    tube(side + [(-x, y, z) for x, y, z in reversed(side[:-1])], .003, F.black_plastic, bezier=True)
    tube([(-.034, .04, .432), (-.03, .042, .464), (0, .043, .474), (.03, .042, .464), (.034, .04, .432)], .0062, F.black_plastic, bezier=True)
    for s in (-1, 1):
        loft([[(s * (x0 + x), y0 + y, z) for x, y, _ in rrect(.052, .013, .006, 4)]
              for x0, y0, z in ((.06, .05, .425), (.066, .073, .40), (.076, .092, .34), (.084, .099, .26), (.087, .097, .18), (.088, .088, .11))],
             F.black_plastic, name="Backpack strap")


def poster_frame(key=None, w=0.44, h=0.66, picture=None, mount=0.0):
    """A thin grey metal frame around one of the five book posters, or
    round `picture` (material, uv) with a white mount that wide."""
    pic = picture or art.get(key)
    if pic and art.glazed.get(pic[0].name):
        pic = (art.glazed[pic[0].name], pic[1])
    if mount:
        plane((0, -0.0105, 0), w, h, F.copy_paper)
        if pic:
            # A hair inside the picture's edge, whose last texels take on the
            # colour of the one beside it on the sheet.
            u0, v0, u1, v1 = pic[1]
            du, dv = (u1 - u0) * 0.012, (v1 - v0) * 0.012
            pic = (pic[0], (u0 + du, v0 + dv, u1 - du, v1 - dv))
    if pic:
        plane((0, -0.012, 0), w - 2 * mount, h - 2 * mount, pic[0], pic[1])
    for s in (-1, 1):
        box(s * (w / 2 + 0.009), -0.008, 0, 0.018, 0.02, h + 0.036, F.frame_grey, 0.002)
        box(0, -0.008, s * (h / 2 + 0.009), w, 0.02, 0.018, F.frame_grey, 0.002)


def pinned(picture, w, h, margin=0.012, tilt=0.0):
    """A sheet of paper taped flat to a wall at y = 0, centred on the
    origin: `picture` is (material, uv). The sheet has no sides: across a
    room, a millimetre of shaded paper draws as a dashed line."""
    with group(rot=(0, tilt, 0)):
        plane((0, -0.0018, 0), w, h, F.copy_paper)
        plane((0, -0.0024, 0), w - 2 * margin, h - 2 * margin, picture[0], picture[1])


def sanitizer_dispenser():
    """A wall dispenser for hand sanitizer: a black rounded cover with a
    level window, a push plate, a drip tray and its printed card above."""
    back = [rrect(.13, .012, .005, 5, z, 0, -.006) for z in (-.135, .125)]
    loft(back, F.black_plastic, name="Dispenser back")
    loft([rrect(.124 * k, 2 * d, min(.03, d * .8), 7, z, 0, -.012 - d) for z, k, d in
          ((-.095, .9, .040), (-.085, .97, .046), (.0, 1, .048), (.09, 1, .044), (.108, .95, .037), (.116, .82, .025))],
         F.black_plastic, name="Dispenser cover")
    box(0, -.106, .03, .022, .005, .075, F.panel_grey, .001)
    box(0, -.105, -.066, .082, .022, .042, F.panel_grey, .008)
    cyl(0, -.052, -.104, .007, .018, F.panel_grey, n=16)
    box(0, -.058, -.176, .12, .1, .008, F.black_plastic, .004)
    box(0, -.006, -.155, .1, .012, .04, F.black_plastic, .003)
    box(0, -.002, .20, .15, .003, .07, F.copy_paper, .001)
    text("HAND SANITIZER", 0, -.0045, .207, .0135, F.black_plastic, "Sans-Bold")
    text("push once", 0, -.0045, .186, .010, F.black_plastic, "Sans-Regular")


# ---- Jigsaw puzzles ----------------------------------------------------------
# The same tab curve as the media center game draws (assets/js/media/jigsaw.js),
# so a hole on the table looks like the holes in the game.
_TAB = [
    ((0.36, 0), (0.41, 0), (0.43, 0.05), (0.39, 0.11)),
    ((0.39, 0.11), (0.33, 0.2), (0.39, 0.3), (0.5, 0.3)),
    ((0.5, 0.3), (0.61, 0.3), (0.67, 0.2), (0.61, 0.11)),
    ((0.61, 0.11), (0.57, 0.05), (0.59, 0), (0.64, 0)),
]


def _bez(p, t):
    u = 1 - t
    return tuple(u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d for a, b, c, d in zip(*p))


def jigsaw_outline(s, sides, z=0.0, cx=0.0, cy=0.0, steps=4):
    """A jigsaw piece s across centred on (cx, cy), counter-clockwise seen
    from +Z. sides = (top, right, bottom, left): +1 a tab out, -1 a hole
    in, 0 straight; a fraction makes a smaller tab."""
    corners = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    out = []
    # Clockwise seen from +Z (top, right, bottom, left), reversed at the end.
    for k, bulge in enumerate(sides):
        x0, y0 = corners[k]
        x1, y1 = corners[(k + 1) % 4]
        x0, y0, x1, y1 = cx + x0 * s / 2, cy + y0 * s / 2, cx + x1 * s / 2, cy + y1 * s / 2
        dx, dy = (x1 - x0) / s, (y1 - y0) / s
        nx, ny = -dy, dx  # outward for a clockwise run with y up
        pts = [(0.0, 0.0)]
        if bulge:
            for j, seg in enumerate(_TAB):
                pts += [_bez(seg, i / steps) for i in range(0 if j == 0 else 1, steps + 1)]
        out += [(x0 + (dx * t + nx * n * bulge) * s, y0 + (dy * t + ny * n * bulge) * s, z) for t, n in pts]
    return out[::-1]


jigsaw_edge = material("Jigsaw cut edge", "4a4844", 0.9)
jigsaw_seam = material("Jigsaw seam", "4c515b", 0.9)
# The table seen down a hole the depth of the board, in the pieces' shade.
jigsaw_hole = material("Jigsaw hole", "b4b1aa", 0.8)


def jigsaw_cuts(cols, rows, seed=7):
    """Tab directions for a cols x rows jigsaw, rows counted from the top.
    v[c][r]: the line left of column c (1..cols-1), +1 bulging right;
    h[r][c]: the line above row r (1..rows-1), +1 bulging down. Each is a
    signed size, 0.85 to 1."""
    rng = Random(seed)
    tab = lambda: (1 if rng.random() < 0.5 else -1) * rng.uniform(0.85, 1.0)
    v = [[tab() for r in range(rows)] for c in range(cols)]
    h = [[tab() for c in range(cols)] for r in range(rows)]
    return v, h


def jigsaw_sides(cuts, cols, rows, c, r):
    """(top, right, bottom, left) of piece (c, r), + a tab out."""
    v, h = cuts
    return (
        -h[r][c] if r else 0,
        v[c + 1][r] if c < cols - 1 else 0,
        h[r + 1][c] if r < rows - 1 else 0,
        -v[c][r] if c else 0,
    )


def _strip(points, width, z, m, name):
    """A flat ribbon `width` wide along a polyline in the XY plane."""
    verts, faces = [], []
    for i, (x, y) in enumerate(points):
        a = points[max(i - 1, 0)]
        b = points[min(i + 1, len(points) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        k = width / 2 / max(1e-9, sqrt(dx * dx + dy * dy))
        verts += [(x - dy * k, y + dx * k, z), (x + dy * k, y - dx * k, z)]
        if i:
            j = 2 * i
            faces.append((j - 2, j - 1, j + 1, j))
    mesh(name, verts, faces, m)


def _seam(p0, step, normal, cells, signs, size_t, size_n, steps=3):
    """One cut line across the puzzle: straight runs and a tab per cell."""
    pts = []
    for i in range(cells):
        s = signs[i]
        seg = [(0.0, 0.0)] + [_bez(b, j / steps) for b in _TAB for j in range(0 if b is _TAB[0] else 1, steps + 1)]
        for t, n in seg:
            pts.append((p0[0] + step[0] * (i + t) * size_t + normal[0] * n * s * size_n,
                        p0[1] + step[1] * (i + t) * size_t + normal[1] * n * s * size_n))
    pts.append((p0[0] + step[0] * cells * size_t, p0[1] + step[1] * cells * size_t))
    return pts


def jigsaw(key, w, h, grid=(23, 25), holes=(), crop=(0, 0, 1, 1), seed=7, seams=True):
    """A nearly finished jigsaw lying on a table: the picture `key` from
    the room's art (a crop of it, in fractions of its cell: u0, v0 from the
    top, u1, v1), cut into grid = (cols, rows) pieces by fine seams, on a
    board a couple of millimetres thick. `holes` are (col, row) pieces,
    rows from the top, that are missing so the table shows through."""
    cols, rows = grid
    sx, sy = w / cols, h / rows
    box(0, 0, 0.001, w + 0.004, h + 0.004, 0.002, F.cardboard, 0.0005)
    pic = art.get(key)
    if pic:
        m, (a, b, c, d) = pic
        u0, v0, u1, v1 = crop
        uv = (a + (c - a) * u0, d - (d - b) * v1, a + (c - a) * u1, d - (d - b) * v0)
        plane((0, 0, 0.0021), w, h, m, uv, rot=(0, 0, 0))
    cuts = jigsaw_cuts(cols, rows, seed)
    v, hh = cuts
    for k in range(1, cols if seams else 1):
        _strip(_seam((-w / 2 + k * sx, h / 2), (0, -1), (1, 0), rows, v[k], sy, sx), 0.0012, 0.0024, jigsaw_seam, "Jigsaw seam")
    for k in range(1, rows if seams else 1):
        _strip(_seam((-w / 2, h / 2 - k * sy), (1, 0), (0, -1), cols, hh[k], sx, sy), 0.0012, 0.0024, jigsaw_seam, "Jigsaw seam")
    for col, row in holes:
        x, y = -w / 2 + (col + 0.5) * sx, h / 2 - (row + 0.5) * sy
        sides = jigsaw_sides(cuts, cols, rows, col, row)
        # The cut edge of the pieces round the hole, then the table.
        ring = jigsaw_outline(sx * 1.1, sides, 0.0025, x, y)
        mesh("Jigsaw hole edge", ring, [tuple(range(len(ring)))], jigsaw_edge)
        ring = jigsaw_outline(sx, sides, 0.0026, x, y)
        mesh("Jigsaw hole", ring, [tuple(range(len(ring)))], jigsaw_hole)


jigsaw_print = material("Jigsaw box print", "1f2c4c", 0.7)


def jigsaw_box(key, w=0.32, d=0.44, h=0.05, crop=(0, 0, 1, 1), turn=0.04):
    """A jigsaw's box: the bottom, and its lid on top a touch askew, the
    picture on the lid and printed navy sides."""
    box(0, 0, h / 2 - 0.002, w - 0.006, d - 0.006, h - 0.004, jigsaw_print, 0.002)
    with group((0.003, -0.002, 0), rot=(0, 0, turn)):
        box(0, 0, h - 0.012, w, d, 0.024, jigsaw_print, 0.002)
        pic = art.get(key)
        if pic:
            m, (a, b, c, dd) = pic
            u0, v0, u1, v1 = crop
            uv = (a + (c - a) * u0, dd - (dd - b) * v1, a + (c - a) * u1, dd - (dd - b) * v0)
            plane((0, 0, h + 0.0003), w - 0.012, d - 0.012, m, uv, rot=(0, 0, 0))
        # The piece count on the lid's long sides, in type.
        for s in (-1, 1):
            with group((s * (w / 2 + 0.0004), 0, h - 0.013), rot=(0, 0, s * pi / 2)):
                text("500 PIECES", 0, 0, 0, 0.011, F.pages, "Sans-Bold")


def sign_holder(lines, colour, w=0.15, h=0.215, size=0.036):
    """A printed card in a leaning acrylic holder, facing -Y, its words set
    in white on `colour`: a shelf-top reading list."""
    box(0, 0.022, 0.0015, w + 0.006, 0.075, 0.003, F.copy_paper, 0.001)
    with group((0, 0, 0.002), rot=(-0.16, 0, 0)):
        box(0, 0.002, h / 2, w + 0.006, 0.004, h + 0.006, F.copy_paper, 0.001)
        box(0, -0.0006, h / 2, w - 0.004, 0.0012, h - 0.004, colour, 0)
        z = h / 2 + (len(lines) - 1) * size * 0.72
        for k, line in enumerate(lines):
            text(line, 0, -0.0015, z - k * size * 1.44, size * (1 if len(line) < 7 else 0.72), F.copy_paper, "Sans-Bold")
        box(0, -0.0015, 0.026, w * 0.5, 0.0004, 0.0015, F.copy_paper, 0)
