"""Bins, clocks, flags, switches, clothes and frames."""

from math import atan2, cos, pi, sin, sqrt, tau
from random import Random

from forms import loft, rrect, sheet
from studio import ball, box, cyl, group, lathe, material, mesh, plane, text, tube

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


def recycling_bin():
    """A large blue recycling container like the one by the copier: a
    tall tapered body with rounded corners, a rolled rim, moulded hand
    holds, the recycling mark and RECYCLE on the front, paper inside."""
    w0, d0, w1, d1, h = 0.48, 0.36, 0.56, 0.42, 0.82
    rings_out = [rrect(w0 - 0.02, d0 - 0.02, 0.06, 5, 0.0), rrect(w0, d0, 0.07, 5, 0.02)]
    for k in range(1, 6):
        t = k / 5
        rings_out.append(rrect(w0 + (w1 - w0) * t, d0 + (d1 - d0) * t, 0.07 + 0.01 * t, 5, 0.02 + (h - 0.02) * t))
    _hollow(rings_out, 1.04, F.bin_blue, "Recycling bin")
    # Hand holds moulded into the sides near the top, and vertical ribs.
    for s in (-1, 1):
        box(s * (w1 / 2 + 0.006), 0, h - 0.09, 0.03, 0.18, 0.035, F.bin_blue, 0.012)
    # Vertical ribs either side of the front panel, leaning with the taper.
    tilt = atan2((d1 - d0) / 2, h)
    for s in (-1, 1):
        box(s * 0.17, -(d0 + d1) / 4 - 0.004, h * 0.47, 0.028, 0.012, h * 0.8, F.bin_blue, 0.006, rot=(-tilt, 0, 0))
    # The chasing-arrows mark: three bent arrows round a triangle.
    fy = -(d0 + d1) / 4 - 0.012
    with group((0, fy, h * 0.58), rot=(0.07, 0, 0)):
        for k in range(3):
            a = k * tau / 3 + pi / 2
            b = a + tau / 3
            p0 = (0.075 * cos(a), 0, 0.075 * sin(a))
            p1 = (0.075 * cos(b), 0, 0.075 * sin(b))
            mid = (0.6 * p0[0] + 0.4 * p1[0], 0, 0.6 * p0[2] + 0.4 * p1[2])
            tube([(p0[0] * 0.8 + p1[0] * 0.2, 0, p0[2] * 0.8 + p1[2] * 0.2), mid, (p0[0] * 0.25 + p1[0] * 0.75, 0, p0[2] * 0.25 + p1[2] * 0.75)], 0.009, F.print_white)
            tip = (p0[0] * 0.2 + p1[0] * 0.8, p0[2] * 0.2 + p1[2] * 0.8)
            d = atan2(p1[2] - p0[2], p1[0] - p0[0])
            pts = [(tip[0] + 0.026 * cos(d), tip[1] + 0.026 * sin(d)), (tip[0] + 0.024 * cos(d + 2.2), tip[1] + 0.024 * sin(d + 2.2)),
                   (tip[0] + 0.024 * cos(d - 2.2), tip[1] + 0.024 * sin(d - 2.2))]
            mesh("Arrow head", [(x, -0.003, z) for x, z in pts] + [(x, 0.003, z) for x, z in pts], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], F.print_white)
        text("RECYCLE", 0, -0.002, -0.14, 0.055, F.print_white, "Sans-Bold")
    # Paper near the top: a few sheets and a crumpled ball.
    for k, (x, y, r) in enumerate(((-0.05, 0.02, 0.3), (0.07, -0.04, -0.5), (0.0, 0.05, 1.2))):
        box(x, y, h - 0.12 + k * 0.012, 0.215, 0.28, 0.002, F.copy_paper, 0, rot=(0.05 * k, 0.04, r))
    ball(0.1, 0.06, h - 0.08, 0.04, 0.035, 0.032, F.copy_paper)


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
    """A pressed steel four-way diffuser, local z=0 at the T-bar."""
    box(0,0,-.004,.566,.566,.005,F.grey_plastic,0)
    rim = material("Pearl enamel louvres","b6b5ae",.45,metal=.22)
    # Folded annular sections with a return lip catch the strip lights on
    # their inner slopes. Leave a shadow gap to the next smaller section.
    for k in range(3):
        outer, z = .297-.063*k, -.016-.013*k
        verts, faces = [], []
        for delta,dz in ((0,0),(.006,-.003),(.034,-.003),(.049,.012),(.049,.015)):
            r = outer-delta
            n = len(verts)
            verts.extend((x*r,y*r,z+dz) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1)))
            if n:
                faces.extend((n-4+i,n+i,n+(i+1)%4,n-4+(i+1)%4) for i in range(4))
        mesh("Rolled air deflector",verts,faces,rim)
    box(0,0,-.049,.218,.218,.012,rim,.005)


def wall_clock(hour=11, minute=2, second=40):
    """School wall clock, face to -Y, its back on the wall at y = 0: a
    rounded black case, a white dial with minute ticks, numerals, tapered
    hands and a F.red sweep second hand."""
    R = 0.175
    case = [(0, 0), (R - 0.01, 0), (R + 0.006, -0.008), (R + 0.012, -0.03), (R + 0.008, -0.05), (R - 0.004, -0.058), (R - 0.012, -0.054), (R - 0.012, -0.045), (0, -0.045)]
    lathe(0, 0, 0, case, F.black_plastic, 64, rot=(-pi / 2, 0, 0))
    fy = -0.0455
    cyl(0, fy + 0.002, 0, R - 0.012, 0.004, F.clock_face, rot=(pi / 2, 0, 0), n=64)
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
            faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            mesh("Clock hand", verts, faces, m)

    ha = (hour % 12 + minute / 60) / 12 * tau
    ma = (minute + second / 60) / 60 * tau
    sa = second / 60 * tau
    hand(ha, 0.085, 0.009, 0.018, F.black_plastic, fy - 0.003)
    hand(ma, 0.13, 0.007, 0.02, F.black_plastic, fy - 0.005)
    hand(sa, 0.14, 0.0018, 0.035, F.second_red, fy - 0.007)
    cyl(0, fy - 0.008, 0, 0.008, 0.005, F.second_red, rot=(pi / 2, 0, 0), n=16)


def flag(length=1.6, angle=0.75):
    """Classroom flag on a gold pole slanting up and out from a wall bracket
    at the origin (wall at y = 0, room toward -Y). Indoors there is no
    wind: the cloth hangs straight down from the pole in soft vertical
    folds, its hoist along the upper part of the pole, gold fringe on the
    fly edge."""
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
    for r in range(9):
        n = 6 if r % 2 == 0 else 5
        for c in range(n):
            u = (r + 0.7) / 9.6 * canton_u
            v = (c + (0.5 if r % 2 == 0 else 1.0)) / 6.2 * canton_v
            x, y, z = cloth(u, v)
            ball(x - 0.004, y, z, 0.0025, 0.012, 0.012, F.flag_white, n=8)
            ball(x + 0.004, y, z, 0.0025, 0.012, 0.012, F.flag_white, n=8)
    # Gold fringe along the hem.
    hem = [cloth(i / 24, 1.0) for i in range(25)]
    tube([(x, y, z - 0.015) for x, y, z in hem], 0.012, F.fringe_gold)
    # Cord and tassel from the pole top.
    x, y, z = P(t1 + 0.02)
    tube([(x, y, z), (x + 0.03, y - 0.01, z - 0.25), (x + 0.02, y, z - 0.45)], 0.003, F.fringe_gold, bezier=True)
    lathe(x + 0.02, y, z - 0.52, [(0, 0), (0.012, 0.01), (0.008, 0.06), (0.003, 0.08), (0, 0.085)], F.fringe_gold, 12)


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


def puffer_jacket(*, hanging=False):
    """A quilted puffer jacket hung by its hood loop from a hook at the
    origin, its back against a surface at y = 0 and its front toward -Y:
    a lofted body that bulges between horizontal baffles, a bunched hood,
    sleeves hanging down the front in baffles of their own, a zip."""
    # Body rows: z below the hook, half width, depth.
    rows = [(0.04, 0.05, 0.04), (0.09, 0.12, 0.08), (0.14, 0.2, 0.12), (0.2, 0.23, 0.14), (0.7, 0.23, 0.15), (0.78, 0.22, 0.14), (0.8, 0.2, 0.12)]

    if hanging:
        rows = [(.04,.035,.065),(.11,.072,.085),(.215,.138,.123),(.4,.19,.15),(.65,.21,.135),(.8,.196,.133)]

    def size_at(dz):
        for (a, wa, da), (b, wb, db) in zip(rows, rows[1:]):
            if a <= dz <= b:
                t = (dz - a) / (b - a)
                return wa + (wb - wa) * t, da + (db - da) * t
        return rows[-1][1], rows[-1][2]

    secs = []
    baffle = 0.1
    n = 22
    for k in range(57):
        dz = 0.04 + k * (0.76 / 56)
        hw, d = size_at(dz)
        puff = 1 + (0.07 * abs(sin(pi * (dz - 0.2) / baffle)) if dz > 0.2 else 0)
        ring_ = []
        for i in range(n):
            a = tau * i / n
            # Flattened at the back where it lies against the door.
            ca, sa = cos(a), sin(a)
            yy = -d * (max(sa, 0) * puff + max(-sa, 0) * 0.12) - 0.01
            if hanging:
                # Gather the fabric from one hook, letting the hem pull
                # below the sides. The two sleeves fold over one another.
                fold = .008*sin(6*a+dz*2.1)+.003*sin(15*a+dz*6)
                ring_.append(((hw+fold)*ca*puff,.994*yy+fold,
                              -dz+.021*dz*sin(2*a+dz)))
            else:
                ring_.append((hw * ca * (puff if sa > 0 else 1.0), yy, -dz))
        secs.append(ring_)
    loft(secs, F.nylon, name="Puffer body")
    # Zip down the front, and the hood bunched at the hook.
    tube([(0.0, -0.161 * 1.0 - 0.012, -0.22), (0.0, -0.17, -0.5), (0.0, -0.155, -0.79)], 0.004, F.zip_black, bezier=True)
    if hanging:
        tube([(-.025,-.03,-.062),(.0,-.052,.019),(.025,-.024,-.06)],.005,F.zip_black,bezier=True)
        ball(0,-.067,-.092,.073,.051,.069,F.nylon)
    else:
        ball(0, -0.06, -0.06, 0.11, 0.07, 0.08, F.nylon)
    tube([(-0.08, -0.12, -0.14), (0, -0.15, -0.16), (0.08, -0.12, -0.14)], 0.03, F.nylon, bezier=True)
    # Sleeves: hanging from the shoulders down the front, baffled.
    for s in (-1, 1):
        path = [(s * 0.21, -0.1, -0.2), (s * 0.22, -0.17, -0.38), (s * 0.18, -0.2, -0.62), (s * 0.16, -0.2, -0.76)]
        if hanging:
            # One sleeve hangs against the door. The other has fallen
            # diagonally across the jacket, over the zip.
            path = [(.106*s,-.09,-.195),(.153*s-.026,-.129,-.381),
                    (.085*s-.096,-.16,-.532),(-.152,-.105,-.739)] if s < 0 else [
                        (.112,-.081,-.207),(.147,-.137,-.383),
                        (.06,-.197,-.542),(-.072,-.193,-.627)]
        pts = []
        for i in range(len(path) - 1):
            for j in range(6):
                t = j / 6
                pts.append(tuple(path[i][c] + (path[i + 1][c] - path[i][c]) * t for c in range(3)))
        pts.append(path[-1])
        sl = []
        for i, p in enumerate(pts):
            q = pts[min(i + 1, len(pts) - 1)]
            o = pts[max(i - 1, 0)]
            dx, dy, dz = q[0] - o[0], q[1] - o[1], q[2] - o[2]
            L = sqrt(dx * dx + dy * dy + dz * dz) or 1
            t = (dx / L, dy / L, dz / L)
            # Two axes across the sleeve.
            a1 = (1, 0, 0)
            b1 = (t[1] * a1[2] - t[2] * a1[1], t[2] * a1[0] - t[0] * a1[2], t[0] * a1[1] - t[1] * a1[0])
            bl = sqrt(sum(c * c for c in b1)) or 1
            b1 = tuple(c / bl for c in b1)
            a2 = (b1[1] * t[2] - b1[2] * t[1], b1[2] * t[0] - b1[0] * t[2], b1[0] * t[1] - b1[1] * t[0])
            r = 0.058 * (1 + 0.1 * abs(sin(pi * i / 3))) * (1 - 0.15 * i / len(pts))
            if hanging:
                r *= (1.06 if i%3 else .91) * (1+.036*cos(i*1.4))
            sl.append([tuple(p[c] + r * (cos(tau * k / 14) * a2[c] + sin(tau * k / 14) * b1[c]) for c in range(3)) for k in range(14)])
        loft(sl, F.nylon, name="Puffer sleeve")
        if hanging:
            for ring in sl[3:-1:3]:
                tube(ring,.0018,F.nylon_dark,closed=True)
        x, y, z = pts[-1]
        cyl(x, y, z - 0.015, 0.045, 0.03, F.nylon_dark, n=14)


def backpack(colour):
    from studio import material

    m = material("Backpack " + colour, colour, 0.75, speckle=60)
    box(0, 0, 0.22, 0.3, 0.17, 0.42, m, 0.05)
    box(0, -0.1, 0.16, 0.24, 0.06, 0.22, m, 0.03)
    for s in (-1, 1):
        tube([(s * 0.09, 0.08, 0.42), (s * 0.11, 0.14, 0.3), (s * 0.1, 0.1, 0.06)], 0.014, F.black_plastic, bezier=True)


def poster_frame(key, w=0.44, h=0.66):
    """A thin grey metal frame around one of the five book posters."""
    pic = art.get(key)
    if pic:
        plane((0, -0.012, 0), w, h, pic[0], pic[1])
    for s in (-1, 1):
        box(s * (w / 2 + 0.009), -0.008, 0, 0.018, 0.02, h + 0.036, F.frame_grey, 0.002)
        box(0, -0.008, s * (h / 2 + 0.009), w, 0.02, 0.018, F.frame_grey, 0.002)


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
