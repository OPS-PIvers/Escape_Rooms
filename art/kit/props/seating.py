"""Seats: chairs, stools, lounge chairs, sofas and benches.

Every builder models its piece at the origin standing on z = 0, the
sitter looking toward -Y, and calls mark("seat") so layout_check.py can
test that it faces its table or screen. Place with
``with group((x, y, 0), rot=(0, 0, yaw)):``. A seat that is meant to face
nothing in particular (a lounge chair by a window) is placed inside
``studio.marking(free=True)``."""

from math import atan2, ceil, cos, pi, sin, sqrt, tan, tau

from forms import _orient, loft, rrect, sheet
from mathutils import Vector
from studio import ball, bmesh, box, cyl, group, mark, mesh, plane, ring, tube

from props import art
from props import finishes as F


def _print(pos, w, h, pic, rot=(pi / 2, 0, 0)):
    """A registered fabric picture (art.get) laid on a face, if the room has one."""
    if pic:
        plane(pos, w, h, pic[0], pic[1], rot=rot)


def _swatch(pos, w, h, pic, size, rot=(pi / 2, 0, 0)):
    """Like _print, but the picture is a repeat of `size` (metres, w x h)
    tiled across the face at its real scale, cut at the edges, so a small
    side panel shows a few repeats rather than the whole swatch squeezed."""
    if not pic:
        return
    mat, (u0, v0, u1, v1) = pic
    sw, sh = size
    verts, faces, uvs = [], [], []
    y = -h / 2
    while y < h / 2 - 1e-6:
        y1 = min(h / 2, y + sh)
        x = -w / 2
        while x < w / 2 - 1e-6:
            x1 = min(w / 2, x + sw)
            a, b = u0 + (u1 - u0) * (x1 - x) / sw, v0 + (v1 - v0) * (y1 - y) / sh
            k = len(verts)
            verts += [(x, y, 0), (x1, y, 0), (x1, y1, 0), (x, y1, 0)]
            uvs += [(u0, v0), (a, v0), (a, b), (u0, b)]
            faces.append((k, k + 1, k + 2, k + 3))
            x = x1
        y = y1
    with group(pos, rot):
        mesh("Print", verts, faces, mat, uv=uvs)


def caster(x, y, z=0.03):
    """Twin-wheel swivel caster: wheels about z tall under a hood, a stem
    up to z + 0.05 where the leg or base meets it."""
    r = z * 0.85
    for s in (-1, 1):
        cyl(x + s * 0.008, y, r, r, 0.011, F.rubber, rot=(0, pi / 2, 0), n=16)
    ball(x, y + 0.004, r + 0.002, 0.007, r * 0.95, r * 0.9, F.black_plastic)
    cyl(x, y, z + 0.02, 0.012, 0.05, F.chrome, n=12)


def shell_grid(path, widths, dish, cols=11):
    """Rows across a moulded shell. `path` is a list of (y, z) down the
    middle from the seat front to the top of the back, `widths` the half
    width at each, `dish` how far the edges curl up (seat) or forward
    (back) at each, as (dz, dy)."""
    grid = []
    for (y, z), hw, (dz, dy) in zip(path, widths, dish):
        row = []
        for j in range(cols):
            u = -1 + 2 * j / (cols - 1)
            row.append((u * hw, y + dy * u * u, z + dz * u * u))
        grid.append(row)
    return grid


def _run(points, smooth=6):
    """A line drawn smoothly through a few points, as points: a bent tube
    keeps its curve at any distance, and its light is worked out along the
    whole length instead of only at the ends."""
    points = [Vector(p) for p in points]
    out = [points[0]]
    for i in range(len(points) - 1):
        a, b, c, d = points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, len(points) - 1)]
        for k in range(1, smooth + 1):
            u = k / smooth
            out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return [tuple(p) for p in out]


def _bent(points, radius, turn=5, gap=0.12):
    """A straight-sided tube's line with its corners bent to `radius`, and a
    point at least every `gap` metres along the straights."""
    points = [Vector(p) for p in points]
    line = [points[0]]
    for a, b, c in zip(points, points[1:], points[2:]):
        back, on = (a - b).normalized(), (c - b).normalized()
        cut = min(radius, .45 * (a - b).length, .45 * (c - b).length)
        p, q = b + back * cut, b + on * cut
        for k in range(turn + 1):
            u = k / turn
            line.append((1 - u) ** 2 * p + 2 * u * (1 - u) * b + u * u * q)
    line.append(points[-1])
    out = [line[0]]
    for a, b in zip(line, line[1:]):
        n = max(1, int((b - a).length / gap))
        out += [a.lerp(b, k / n) for k in range(1, n + 1)]
    return [tuple(p) for p in out]


def _shell_line(path, widths, dish):
    """The smooth line down a moulded shell: its length, and a function from
    a distance along it to (y, z, half width, dz, dy)."""
    keys = [(*p, w, *d) for p, w, d in zip(path, widths, dish)]

    def curve(t):
        i = min(int(t), len(keys) - 2)
        u = t - i
        p0, p1, p2, p3 = keys[max(i - 1, 0)], keys[i], keys[i + 1], keys[min(i + 2, len(keys) - 1)]
        return [0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
                for a, b, c, d in zip(p0, p1, p2, p3)]

    fine = [curve((len(keys) - 1) * k / 400) for k in range(401)]
    run = [0.0]
    for p, q in zip(fine, fine[1:]):
        run.append(run[-1] + sqrt((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2))

    def along(at):
        k = max(1, min(400, next((i for i in range(401) if run[i] >= at), 400)))
        u = (at - run[k - 1]) / max(1e-9, run[k] - run[k - 1])
        return [a + (b - a) * u for a, b in zip(fine[k - 1], fine[k])]

    return run[-1], along


def moulded_shell(path, widths, dish, m, name, corner=0.052, thick=0.008, rows=20, cols=15):
    """A one-piece moulded seat and back. The same path, widths and dish as
    shell_grid, run through a smooth curve, with the front and the top of
    the back turned on a generous radius and a rim rounded over."""
    total, along = _shell_line(path, widths, dish)
    bend = 6
    ends = [corner * (1 - cos(pi / 2 * k / bend)) for k in range(bend + 1)]
    middle = [corner + (total - 2 * corner) * k / rows for k in range(1, rows)]

    grid, facing = [], []
    for at in ends + middle + [total - e for e in reversed(ends)]:
        y, z, hw, dz, dy = along(at)
        # Which way the shell runs here, read off the smooth curve: the
        # rows crowd together in the corners and can't say.
        lo, hi = along(max(0, at - .012)), along(min(total, at + .012))
        full = hw
        near_end = min(at, total - at, corner)
        hw -= corner - sqrt(max(0, corner ** 2 - (corner - near_end) ** 2))
        row, normals = [], []
        for j in range(cols):
            u = sin(pi / 2 * (-1 + 2 * j / (cols - 1)))
            # The curl follows the shell across, not the cut of its corners.
            c = (u * hw / full) ** 2
            row.append((u * hw, y + dy * c, z + dz * c))
            slope = 2 * u * hw / full ** 2
            across = (1, dy * slope, dz * slope)
            on = (0, hi[0] - lo[0] + (hi[4] - lo[4]) * c, hi[1] - lo[1] + (hi[3] - lo[3]) * c)
            normals.append((across[1] * on[2] - across[2] * on[1], across[2] * on[0] - across[0] * on[2], across[0] * on[1] - across[1] * on[0]))
        grid.append(row)
        facing.append(normals)
    sheet(grid, thick, m, name=name, facing=facing, round_edge=True)


def open_shell(path, widths, dish, gap, m, name, corners=(0.05, 0.03), thick=0.009, half_cols=9):
    """A one-piece moulded seat and back with the space between them cut
    out, so the back is carried on an arm either side, doubled behind where
    it bends. `gap` is (seat edge, back edge, half width): how far down the
    shell's middle line the seat stops and the back starts.

    The mesh runs in rows straight across the shell, so its light and its
    reflections follow the bends, and the doubling is the shell's own back
    grown thicker: nothing is buried for the light bake to find."""
    total, along = _shell_line(path, widths, dish)
    front, top = corners
    seat, back, half = gap

    def surface(at, x):
        y, z, hw, dz, dy = along(at)
        c = (x / hw) ** 2
        return Vector((x, y + dy * c, z + dz * c))

    def across(shape, at, x, e):
        a, b = max(0, at - .004), min(total, at + .004)
        return (shape(at, x + e) - shape(at, x - e)).cross(shape(b, x) - shape(a, x)).normalized()

    def edge(at):
        r = front if at < total / 2 else top
        near = min(at, total - at, r)
        return along(at)[2] - r + sqrt(max(0, r * r - (r - near) ** 2))

    def ease(u):
        u = min(1, max(0, u))
        return u * u * (3 - 2 * u)

    # Behind the arms the shell is nearly twice as thick, from the seat's
    # corner to where it dies into the side of the back.
    low, high = seat - .012, back + .07

    def deep(at, x):
        ends = ease(min(at - low, high - at) / .02)
        return thick + .9 * thick * ends * ease((abs(x) - along(at)[2] + .034) / .006)

    def behind(at, x):
        return surface(at, x) - across(surface, at, x, .004) * deep(at, x)

    # Rows, as the distance down the shell at the gap's own corners.
    r = .034
    a, b = seat - .028, back - r
    rows = [front * (1 - cos(pi / 2 * k / 6)) for k in range(7)]
    rows += [front + (a - front) * u for u in (.08, .2, .35, .5, .65, .77, .89, 1)]
    seats = len(rows)
    rows += [low, low + .02] + [low + .02 + (b - low - .02) * k / 6 for k in range(1, 6)]
    backs = len(rows)
    rows += [b, b + .024, b + .052, high - .02, high - .01, high, high + .028]
    rows += [high + .028 + (total - top - high - .028) * k / 4 for k in range(1, 4)]
    rows += [total - top * (1 - cos(pi / 2 * k / 6)) for k in range(6, -1, -1)]

    def place(i, u):
        """Row `i` at `u` across the gap (-1 to 1): the seat's back edge bows
        back into it and runs forward at the corners, the back's lower edge
        is nearly level between two round ones."""
        at, c = rows[i], abs(u)
        inner = half
        if i < seats:
            inner *= edge(at) / edge(a)
            at += (.062 * (1 - c ** 2.6)) * ease((at - a + .1) / .1)
        elif i >= backs:
            inner *= edge(at) / edge(b)
            x = max(0, c * half - half + r)
            at += (sqrt(max(0, r * r - x * x)) + .006 * (1 - c * c)) * (1 - ease((at - b) / .16))
        return at, u * inner

    def outside(i):
        at = rows[i]
        inner = place(i, 1)[1]
        e = edge(at)
        return [(at, max(e - d, inner + (e - inner) * k / 5)) for k, d in ((1, .034), (2, .031), (3, .028), (4, .013), (5, 0))]

    us = [sin(pi / 2 * k / half_cols) for k in range(half_cols + 1)]
    us = [-u for u in us[:0:-1]] + us
    ids, spots = {}, []
    middle = len(us)
    for i in range(len(rows)):
        side = outside(i)
        line = [(-5 + k, at, -x) for k, (at, x) in enumerate(reversed(side))]
        line += [(j, *place(i, u)) for j, u in enumerate(us) if not seats <= i < backs or abs(u) == 1]
        line += [(middle + k, at, x) for k, (at, x) in enumerate(side)]
        for j, at, x in line:
            ids[i, j] = len(spots)
            spots.append((at, x))
    size = len(spots)
    faced = [across(surface, at, x, .004) for at, x in spots]
    verts = [surface(at, x) for at, x in spots] + [behind(at, x) for at, x in spots]
    normals = faced + [-across(behind, at, x, .001) for at, x in spots]
    faces, rim = [], {}
    for i, j in ids:
        square = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
        if any(c not in ids for c in square) or (seats - 1 <= i < backs and 0 <= j < middle - 1):
            continue
        q = [ids[c] for c in square]
        faces += [tuple(q), tuple(v + size for v in reversed(q))]
        for v, w in zip(q, q[1:] + q[:1]):
            if rim.pop((w, v), None) is None:
                rim[v, w] = True
    # Both edges, the shell's and the gap's, rolled over on a half round.
    after = {v: w for v, w in rim}
    before = {w: v for v, w in rim}
    turns = {}
    for v in after:
        face = normals[v]
        out = (verts[after[v]] - verts[before[v]]).cross(face).normalized()
        centre, deepness = (verts[v] + verts[v + size]) / 2, (verts[v] - verts[v + size]).length / 2
        row = [v]
        for angle in (pi / 4, pi / 2, 3 * pi / 4):
            row.append(len(verts))
            normals.append(face * cos(angle) + out * sin(angle))
            verts.append(centre + face * cos(angle) * deepness + out * sin(angle) * thick / 2)
        turns[v] = row + [v + size]
    for v, w in after.items():
        p, q = turns[v], turns[w]
        faces += [(p[t], p[t + 1], q[t + 1], q[t]) for t in range(4)]
    _orient(verts, faces)
    # Shaded from the curve itself, not from faces this uneven.
    shell = mesh(name, [tuple(v) for v in verts], faces, m, True)
    shell.data.normals_split_custom_set_from_vertices([tuple(v) for v in normals])


def _strive(seat, m, name):
    """The shell of the photos' chairs and stools: a seat that rolls down at
    the front, an open gap, and a back that wraps round the sitter."""
    path = [(-0.232, seat - 0.05), (-0.23, seat - 0.026), (-0.208, seat - 0.004), (-0.16, seat + 0.006), (-0.05, seat - 0.001), (0.06, seat - 0.002),
            (0.135, seat + 0.008), (0.185, seat + 0.036), (0.21, seat + 0.085), (0.222, seat + 0.15), (0.232, seat + 0.23), (0.248, seat + 0.32),
            (0.268, seat + 0.4), (0.276, seat + 0.425)]
    widths = [0.205, 0.21, 0.217, 0.223, 0.226, 0.224, 0.218, 0.208, 0.2, 0.2, 0.208, 0.215, 0.218, 0.217]
    dish = [(0, 0), (0.002, 0), (0.006, 0), (0.012, 0), (0.016, 0), (0.016, 0), (0.014, -0.004), (0.008, -0.014), (0, -0.028), (0, -0.038),
            (0, -0.046), (0, -0.05), (0, -0.052), (0, -0.052)]
    open_shell(path, widths, dish, (0.415, 0.6, 0.158), m, name)


def bar_stool(seat=0.76):
    """Counter stool from the photos: a F.red polypropylene shell with an
    open gap under the back, four splayed F.silver legs on glides, a foot
    ring."""
    mark("seat", seat=seat)
    _strive(seat, F.red, "Stool shell")
    # One bent tube a side: a leg up from the floor, a rail under the seat,
    # the other leg down.
    top = seat - 0.012
    for s in (-1, 1):
        foot = [(s * 0.165 * 1.36, y * 1.38, 0.02) for y in (-0.15, 0.15)]
        tube(_bent([foot[0], (s * 0.165, -0.15, top), (s * 0.165, 0.15, top), foot[1]], 0.034, gap=0.1), 0.011, F.silver)
        for x, y, _ in foot:
            cyl(x, y, 0.011, 0.014, 0.022, F.rubber, n=12)
        # The bars across dip under the middle of the seat.
        y = s * 0.108
        tube(_run([(-0.165, y, top - 0.001), (-0.1, y, top - 0.008), (0.1, y, top - 0.008), (0.165, y, top - 0.001)], 3), 0.009, F.silver)
    # Foot ring, bent through the legs' own corners.
    zr = 0.3
    k = (top - zr) / (top - 0.02)
    x, y = 0.165 * (1 + 0.36 * k), 0.15 * (1 + 0.38 * k)
    R = sqrt(x * x + y * y)
    tube([(R * cos(a * tau / 48), R * sin(a * tau / 48), zr) for a in range(48)], 0.009, F.silver, closed=True)


def nesting_chair(arms=True, *, folding=False):
    """Nesting training chair: a curved black mesh back in a moulded frame,
    a sculpted padded seat, a black tubular sled frame on casters, loop
    arms with pads."""
    mark("seat")
    seat = 0.47
    # Padded seat: a cushion lofted through rounded sections, a waterfall
    # front, on a moulded black pan.
    secs = []
    for dz, inset in ((-0.035, 0.012), (-0.03, 0.0), (0.012, 0.0), (0.026, 0.01), (0.032, 0.03), (0.034, 0.06)):
        secs.append(rrect(0.48 - 2 * inset, 0.45 - 2 * inset, 0.07 - inset * 0.6, 8, seat + dz))
    loft(secs, F.seat_fabric, name="Seat cushion")
    loft([rrect(0.44, 0.4, 0.05, 4, seat - 0.06), rrect(0.46, 0.42, 0.06, 4, seat - 0.035)], F.black_plastic, name="Seat pan")
    # Back: mesh panel curved round the sitter inside a moulded frame.
    by, bz, tilt = 0.25, seat + 0.33, 0.16
    with group((0, by, bz), rot=(-tilt, 0, 0)):
        def back(u, z):
            return u * (0.215 - 0.02 * (z / 0.2) ** 2), -0.05 * u * u + 0.012 * (z / 0.2) ** 2, z

        grid = [[back(-1 + j / 5, -0.2 + i * 0.4 / 6) for j in range(11)] for i in range(7)]
        sheet(grid, 0.008, F.mesh_black, name="Mesh back")
        # The moulded frame bends more finely than the mesh it holds.
        across, up = [-1 + j / 10 for j in range(21)], [-0.2 + i * 0.04 for i in range(1, 10)]
        frame = [back(u, -0.2) for u in across] + [back(1, z) for z in up] + [back(-u, 0.2) for u in across] + [back(-1, -z) for z in up]
        tube([(x, y + 0.002, z) for x, y, z in frame], 0.012, F.black_plastic, closed=True)
        # Spine down the back to the seat.
        tube([(0, 0.01, -0.2), (0, 0.05, -0.27), (0, 0.04, -0.33)], 0.016, F.black_plastic, bezier=True)
        if folding:
            # Moulded top rail and curved lumbar brace under the mesh.
            tube([(x,y+.006,z) for x,y,z in grid[-1]], .019, F.grey_plastic)
            tube([(x,y+.014,z-.014) for x,y,z in grid[1]], .016, F.grey_plastic)
            for s in (-1,1):
                tube([(.19*s,-.039,-.15),(.2*s,-.004,-.24),(.2*s,-.03,-.37)],
                     .016,F.grey_plastic,bezier=True)
    if folding:
        # A boot where each brace goes down through the cushion.
        for s in (-1, 1):
            cyl(s*.2,.186,seat+.032,.024,.014,F.black_plastic,b=.004)
        for side in (-1,1):
            x = side*.208
            for s in (-1,1):
                dx = x+side*s*.014
                tube([(dx,.25*s,.057),(dx,.25*s,.089),(dx,-.192*s,.405),(dx,-.192*s,.44)],
                     .0125, F.black_plastic)
                caster(dx,.25*s,.029)
            cyl(x,0,.267,.02,.056,F.grey_plastic,rot=(0,pi/2,0))
            cyl(x+side*.029,0,.267,.009,.005,F.silver,rot=(0,pi/2,0),n=10)
        tube([(-.22,.16,.403),(.22,.16,.403)],.012,F.black_plastic)
        return
    # Sled legs: front and back legs of one bent tube each side, casters.
    for s in (-1, 1):
        x = s * 0.235
        tube([(x, -0.235, 0.06), (x * 0.98, -0.17, seat - 0.06), (x * 0.98, 0.17, seat - 0.06), (x, 0.26, 0.06)], 0.013, F.black_plastic, bezier=False)
        for y in (-0.235, 0.26):
            caster(x, y, 0.03)
        if arms:
            tube(_bent([(x * 0.98, -0.1, seat - 0.05), (x * 1.04, -0.125, seat + 0.2), (x * 1.04, 0.155, seat + 0.207), (s * 0.207, 0.205, seat + 0.235)], 0.05, 8, 0.2), 0.011, F.black_plastic)
            loft([rrect(0.05 - 2 * e, 0.22 - 2 * e, 0.021 - e, 5, seat + z, x * 1.04, 0.03) for z, e in ((0.196, 0.005), (0.2, 0.001), (0.205, 0), (0.216, 0), (0.2215, 0.002), (0.225, 0.007))], F.black_plastic, name="Arm pad")
    # Cross tube between the front legs, and the nesting hinge.
    tube([(-0.233, -0.2, 0.2), (0.233, -0.2, 0.2)], 0.009, F.black_plastic)


def poly_chair(colour=None):
    """The photos' blue chair: a moulded shell with an open gap under the
    back, on bent tube legs with casters."""
    mark("seat")
    seat = 0.46
    _strive(seat, colour or F.poly_blue, "Chair shell")
    top = seat - 0.013
    for s in (-1, 1):
        # The side rail under the seat runs down into the front leg; the back
        # leg is let into it and turns upright above its caster.
        tube(_bent([(s * 0.18, 0.12, top), (s * 0.186, -0.185, top), (s * 0.205, -0.212, 0.06)], 0.045), 0.0115, F.silver)
        tube(_bent([(s * 0.182, 0.03, top - 0.004), (s * 0.208, 0.222, 0.15), (s * 0.208, 0.228, 0.06)], 0.05), 0.0115, F.silver)
        with group((s * 0.182, 0.035, top - 0.002)):
            box(0, 0, 0, 0.03, 0.06, 0.028, F.silver, 0.01)
        for y in (-0.212, 0.228):
            caster(s * (0.205 if y < 0 else 0.208), y, 0.03)
    for y in (-0.15, 0.1):
        tube(_run([(-0.18, y, top), (-0.11, y, top - 0.008), (0.11, y, top - 0.008), (0.18, y, top)], 3), 0.009, F.silver)


def _sweep(path, heights, th, z0, m, name):
    """An upholstered wall of thickness `th` standing on z0 along a plan
    path, its top at the given height per point, rounded along the top and
    round both ends like a padded arm."""
    n = len(path)

    def section(i, out=0.0, turn=0.0):
        (x, y), top = path[i], heights[i]
        ax, ay = path[max(i - 1, 0)]
        bx, by = path[min(i + 1, n - 1)]
        tx, ty = bx - ax, by - ay
        L = sqrt(tx * tx + ty * ty) or 1.0
        tx, ty = tx / L, ty / L
        lose = th / 2 * (1 - cos(turn))
        h = top - z0 - lose
        half = th * cos(turn)
        ring = rrect(half, h, half / 2 - 0.0005, 9, 0, 0, z0 + h / 2)
        return [(x + a * ty + out * tx, y - a * tx + out * ty, b) for a, b, _ in ring]

    turns = (80, 65, 48, 32, 16)
    rings = [section(0, -th / 2 * sin(t * pi / 180), t * pi / 180) for t in turns]
    rings += [section(i) for i in range(n)]
    rings += [section(n - 1, th / 2 * sin(t * pi / 180), t * pi / 180) for t in reversed(turns)]
    loft(rings, m, name=name)


def _piping(line, th, z0, m, r=0.0034, start=0):
    """The cord sewn along both shoulders of a padded wall made with
    _sweep, turning down the round of each end to its foot. `line` is
    (x, y, top) along the wall."""
    half, n = th / 2 + 0.0004, len(line)
    c = half * 0.72

    def frame(i):
        (ax, ay, _), (bx, by, _) = line[max(i - 1, 0)], line[min(i + 1, n - 1)]
        L = sqrt((bx - ax) ** 2 + (by - ay) ** 2) or 1.0
        return (bx - ax) / L, (by - ay) / L

    for side in (-1, 1):
        path = []
        for end in (0, n - 1):
            (x, y, top), (tx, ty) = line[end], frame(end)
            out = -1 if end == 0 else 1
            down = [(x + side * c * ty + out * c * tx * 0.97, y - side * c * tx + out * c * ty * 0.97, z)
                    for z in (z0 + 0.012, z0 + (top - z0) * 0.5, top - half * 0.95)]
            k = half * 0.6
            down.append((x + side * k * ty + out * k * tx, y - side * k * tx + out * k * ty, top - half + k))
            if end == 0:
                path += down
                for i in range(2, n - 2):
                    (x, y, top), (tx, ty) = line[i], frame(i)
                    path.append((x + side * c * ty, y - side * c * tx, top - half + half * 0.7))
            else:
                path += down[::-1]
        tube(path, r, m, res=1)


def _upholster(name, verts, faces, m, roll):
    """A stuffed shape from flat panels: every real corner rolled over by
    `roll`, the panels themselves shaded flat. The faces may wind either way."""
    bm = bmesh.new()
    points = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([points[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    corners = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.09]
    bmesh.ops.bevel(bm, geom=corners, offset=roll, segments=4, affect="EDGES", profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    bm.verts.index_update()
    normals = []
    for v in bm.verts:
        n = Vector((0, 0, 0))
        for f in v.link_faces:
            n += f.normal * f.calc_area()
        normals.append(tuple(n.normalized()))
    o = mesh(name, [tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], m, True)
    bm.free()
    o.data.normals_split_custom_set_from_vertices(normals)
    return o


def wing_chair(m=None):
    """A faceted armchair, seat toward -Y, like the ones along the media
    center's windows: upholstered to a hand above the floor in one cloth,
    sides that taper toward the floor, flat arms, and a leaning back whose
    corners open out into wings that run down into the arms."""
    mark("seat")
    m = m or F.chair_navy
    z0, arm, top = 0.05, 0.605, 0.80

    def out(z):
        return 0.345 + 0.06 * (z - z0)

    # One side: outside panel, arm, wing and its share of the back. The
    # other is its mirror.
    side = [
        (out(z0), -0.345, z0), (out(arm), -0.39, arm), (out(0.588), 0.01, 0.588),  # front foot, arm front, arm rear
        (out(top), 0.292, top), (out(0.788), 0.375, 0.788), (out(z0), 0.325, z0),  # wing tip, back corner, rear foot
        (0.262, -0.345, z0), (0.288, -0.387, arm), (0.292, 0.045, 0.588),  # the same, inside
        (0.368, 0.283, 0.797), (0.245, 0.312, 0.803), (0.256, 0.165, 0.36), (0.250, 0.16, z0),  # wing tip, crease top and foot
        (0.245, 0.378, 0.790), (0.262, -0.355, 0.36),  # back's top edge, arm at the seat
    ]
    n = len(side)
    verts = side + [(-x, y, z) for x, y, z in side]
    panels = [
        (0, 5, 4, 3, 2, 1), (1, 2, 8, 7), (0, 1, 7, 14, 6), (2, 3, 9, 8), (7, 8, 11, 14), (8, 9, 10), (8, 10, 11),
        (6, 14, 11, 12), (3, 4, 13, 10, 9), (0, 6, 12, 5),
    ]
    faces = panels + [tuple(i + n for i in f[::-1]) for f in panels]
    faces += [(10, 10 + n, 11 + n, 11), (11, 11 + n, 12 + n, 12), (10, 13, 13 + n, 10 + n), (4, 5, 5 + n, 4 + n, 13 + n, 13), (12, 12 + n, 5 + n, 5)]
    # Drawn a little over size, from the photo; this is the real one.
    with group(scale=(0.96, 0.95, 0.985)):
        _upholster("Armchair shell", verts, faces, m, 0.017)
        # The seat: a stuffed block between the arms, its front falling to the
        # floor in one length of cloth over a rolled edge.
        cy, d = -0.075, 0.53
        # Points every few centimetres both ways: a window's edge falls
        # across it, and a coarser mesh drew that as dashes.
        rings = [_long_ring(0.545 - 2 * i, d - 2 * i, max(0.006, 0.03 - i * 0.4), 6, z, 0, cy + 0.02 * (1 - (z - z0) / 0.36), 18) for i, z in
                 ((0.012, z0), (0.004, z0 + 0.012), (0.003, 0.13), (0.002, 0.21), (0.001, 0.29), (0.0, 0.34), (0.0, 0.368), (0.004, 0.386),
                  (0.013, 0.401), (0.027, 0.412), (0.05, 0.4195), (0.073, 0.4238), (0.097, 0.4270), (0.122, 0.4294), (0.147, 0.4311),
                  (0.172, 0.4323), (0.197, 0.4330), (0.222, 0.4334), (0.245, 0.4335))]
        loft(rings, m, name="Armchair seat")
        # The seam under the seat's front, and low black glides.
        tube([(x, cy - d / 2 + 0.0062, 0.285) for x in (-0.262, 0.262)], 0.0024, m, res=1)
        for x in (-0.28, 0.28):
            for y in (-0.28, 0.265):
                cyl(x, y, z0 / 2 + 0.002, 0.021, z0 + 0.004, F.black_plastic, n=20)


def club_chair(m=None, seat=None):
    """A boxy armchair, seat toward -Y, like the red pair among the media
    center's window chairs: square upholstered arms and a taller back, all
    straight down to a hand above the floor, round a grey vinyl seat."""
    mark("seat")
    m, seat = m or F.chair_red, seat or F.seat_vinyl
    w, d, z0, arm, back = 0.74, 0.72, 0.055, 0.59, 0.775
    ta, tb = 0.105, 0.145

    def slab(x, y, sx, sy, top, roll, name):
        """One stuffed panel, its top and upright edges rolled over."""
        ring = lambda inset, z: _long_ring(sx - 2 * inset, sy - 2 * inset, max(0.006, roll - inset), 6, z, x, y, 10)
        turn = [(roll * (1 - cos(a)), roll * (1 - sin(a))) for a in (0, pi / 10, pi / 5, 3 * pi / 10, 2 * pi / 5, pi / 2)]
        rings = [ring(0.008, z0), ring(0.0, z0 + 0.01)]
        rings += [ring(0.0, z0 + 0.01 + (top - roll - z0 - 0.01) * k / 8) for k in range(1, 9)]
        rings += [ring(i, top - low) for i, low in turn[1:]]
        deep = min(sx, sy) / 2 - roll - 0.003
        rings += [ring(roll + deep * t, top + 0.004 * sin(pi / 2 * t)) for t in (0.4, 0.75, 1)]
        loft(rings, m, name=name)

    # The arms stop against the back, which runs the chair's full width.
    front, inner = -d / 2, d / 2 - tb
    for s in (-1, 1):
        slab(s * (w - ta) / 2, (front + inner) / 2 + 0.002, ta, inner - front + 0.004, arm, 0.024, "Club chair arm")
        # A welt round the arm's front.
        x0, x1 = (s * (w - ta) / 2 + k * (ta / 2 - 0.0165) for k in (-1, 1))
        y = front + 0.0045
        tube([(x0, y, z0 + 0.012), (x0, y, arm - 0.034), (x0 + 0.010, y, arm - 0.0225), (x1 - 0.010, y, arm - 0.0225), (x1, y, arm - 0.034), (x1, y, z0 + 0.012)],
             0.0026, m, res=1)
    slab(0, d / 2 - tb / 2, w, tb, back, 0.042, "Club chair back")
    # Under the seat: a dark deck, set back so it stays in shadow.
    box(0, (front + inner) / 2 + 0.03, 0.2, w - 2 * ta - 0.01, inner - front - 0.07, 0.17, F.black_plastic, 0)
    sw, sd = w - 2 * ta + 0.004, inner - front + 0.012
    cy = front + sd / 2 - 0.006
    ring = lambda i, z: _long_ring(sw - 2 * i, sd - 2 * i, max(0.006, 0.026 - i * 0.5), 6, z, 0, cy, 16)
    loft([ring(i, z) for i, z in ((0.02, 0.282), (0.006, 0.286), (0.0, 0.297), (0.0, 0.34), (0.0, 0.385), (0.0, 0.412), (0.004, 0.427), (0.013, 0.438),
                                  (0.027, 0.445), (0.05, 0.449), (0.075, 0.4517), (0.1, 0.4537), (0.13, 0.4553), (0.16, 0.4563), (0.19, 0.4568), (0.22, 0.457), (0.245, 0.457))],
         seat, name="Club chair seat")
    tube(_long_ring(sw - 0.0008, sd - 0.0008, 0.026, 6, 0.4135, 0, cy), 0.0024, seat, closed=True, res=1)
    for x in (-w / 2 + 0.06, w / 2 - 0.06):
        for y in (front + 0.06, d / 2 - 0.06):
            cyl(x, y, z0 / 2 + 0.002, 0.02, z0 + 0.004, F.black_plastic, n=20)


def lounge_chair(m=None, cushion=None):
    """A small tub chair, seat toward -Y, like the ones by the east
    windows (navy unless other cloths are given): one padded wrap-round shell for back and arms, rounded on top
    and round the arm ends, rising in one line from low arms to the back; a
    crowned, piped seat cushion cut to the tub; a curved back cushion that
    follows it; four slim tapered legs."""
    mark("seat")
    m, cushion = m or F.sofa_blue, cushion or m or F.sofa_weave
    w, d, th = 0.72, 0.7, 0.075
    hw, hd, R = w / 2 - th / 2, d / 2 - th / 2, 0.24
    arm, back, z0 = 0.6, 0.76, 0.17
    front = -hd + th / 2

    def plan(off, start=0.0, end=1.0, n=81):
        """Points along the tub's line, moved `off` toward the sitter,
        from `start` to `end` (0 one arm's front, 1 the other's)."""
        side, arc, across = hd - R - front, pi / 2 * R, 2 * (hw - R)
        total = 2 * (side + arc) + across
        out = []
        for k in range(n):
            u = start + (end - start) * k / (n - 1)
            s, flip = u * total, 1
            if s > total / 2:
                s, flip = total - s, -1
            if s <= side:
                x, y, nx, ny = -hw, front + s, 1, 0
            elif s <= side + arc:
                a = pi - (s - side) / R
                x, y, nx, ny = -hw + R + R * cos(a), hd - R + R * sin(a), -cos(a), -sin(a)
            else:
                x, y, nx, ny = -hw + R + s - side - arc, hd, 0, -1
            rise = min(1.0, max(0.0, (s - side * 0.55) / (arc + side * 0.45)))
            out.append((flip * (x + off * nx), y + off * ny, arm + (back - arm) * (0.5 - 0.5 * cos(pi * rise))))
        return out

    line = plan(0)
    _sweep([p[:2] for p in line], [p[2] for p in line], th, z0, m, "Chair shell")
    _piping(line, th, z0, m)
    # The seams where the outside back meets the sides. Each lies between two
    # of the shell's own points: on top of one it would bury it, and the
    # dark there would spread to both neighbours.
    for k in (24, 55):
        (ax, ay, top), (bx, by, _) = line[k], line[k + 1]
        x, y = (ax + bx) / 2, (ay + by) / 2
        L = sqrt((bx - ax) ** 2 + (by - ay) ** 2)
        nx, ny = -(by - ay) / L, (bx - ax) / L
        off = th / 2 + 0.0006
        tube([(x + nx * off, y + ny * off, z) for z in (z0 + 0.012, (z0 + top) / 2, top - th * 0.4)], 0.0026, m)

    def tub(inset, z, shrink=1.0, lead=0.0):
        """The seat's outline: square-ish in front, round at the back."""
        hx, y0, y1 = hw - th / 2 - 0.003 - inset, -hd - lead + inset, hd - th / 2 - 0.003 - inset
        rb, rf = R - th / 2 - inset, max(0.012, 0.055 - inset)
        ring = []
        for cx, cy, r, a0 in ((hx - rb, y1 - rb, rb, 0), (-hx + rb, y1 - rb, rb, pi / 2),
                              (-hx + rf, y0 + rf, rf, pi), (hx - rf, y0 + rf, rf, 3 * pi / 2)):
            for k in range(11):
                a = a0 + pi / 2 * k / 10
                ring.append((cx + r * cos(a), cy + r * sin(a)))
        my = (y0 + y1) / 2
        return [(x * shrink, my + (y - my) * shrink, z) for x, y in ring]

    # The seat deck under the cushion, set back a little from the arm ends.
    loft([tub(0.0, z0 + 0.004, lead=-0.02), tub(0.0, 0.33, lead=-0.02)], m, name="Chair deck")
    # The cushion: soft lower edge, full sides, a rolled shoulder and a crown.
    rings = [tub(0.02, 0.326), tub(0.008, 0.331), tub(0.001, 0.343), tub(0.0, 0.38), tub(0.0, 0.418)]
    rings += [tub(0.034 * (1 - cos(t)), 0.418 + 0.034 * sin(t)) for t in (0.3, 0.6, 0.9, 1.2)]
    for shrink, z in ((0.94, 0.4555), (0.84, 0.4615), (0.7, 0.4665), (0.5, 0.4705), (0.28, 0.4722), (0.1, 0.4727)):
        rings.append(tub(0.03, z, shrink))
    loft(rings, cushion, name="Chair cushion")
    tube([(x, y, z) for x, y, z in tub(0.0015, 0.4205)], 0.0036, m, closed=True, res=2)
    # The back cushion, bent to the tub and tapering out before the arms.
    thick, low, high = 0.1, 0.452, 0.715
    mid = plan(th / 2 + thick / 2 - 0.004, 0.27, 0.73, 101)
    rings = []
    for i, (x, y, _) in enumerate(mid):
        ax, ay, _ = mid[max(i - 1, 0)]
        bx, by, _ = mid[min(i + 1, len(mid) - 1)]
        L = sqrt((bx - ax) ** 2 + (by - ay) ** 2)
        tx, ty = (bx - ax) / L, (by - ay) / L
        # Its ends roll over to a seam, like a stuffed cushion's.
        e = min(i, len(mid) - 1 - i) / 17
        full = sqrt(max(0.0, 1 - (1 - min(1.0, e)) ** 2.4))
        t, h = thick * (0.05 + 0.95 * full), (high - low) * (0.7 + 0.3 * full)
        # Thin ends stay against the shell.
        push = (thick - t) / 2
        ring = rrect(t, h, t * 0.46, 9, 0, 0, low + (high - low) / 2)
        # Pillowed: thickest at its middle height.
        out = []
        for a, b, _ in ring:
            v = (b - (low + high) / 2) / (h / 2)
            a *= 1 - 0.28 * v * v
            out.append((x + (a - push) * ty, y - (a - push) * tx, b))
        rings.append(out)
    loft(rings, cushion, name="Chair back cushion")
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (w / 2 - 0.11), sy * (d / 2 - 0.11)
            loft([[(x + sx * 0.02 + 0.011 * cos(k * tau / 14), y + sy * 0.02 + 0.011 * sin(k * tau / 14), 0.0) for k in range(14)],
                  [(x + 0.017 * cos(k * tau / 14), y + 0.017 * sin(k * tau / 14), 0.18) for k in range(14)]], F.silver, name="Chair leg")


def _lay_cloth(o, x=0.5, y=0.5, z=0.0):
    """Lay a patterned cloth over a padded block: a point's place on each
    face, in metres from (-x, -y, -z), which must stay within 0 to 1. The
    pattern breaks at the edges, where a cover is sewn."""
    layer = o.data.uv_layers.new(name="UVMap").data
    for face in o.data.polygons:
        n = [abs(v) for v in face.normal]
        a, b = ((1, 2), (0, 2), (0, 1))[n.index(max(n))]
        for k in face.loop_indices:
            v = o.data.vertices[o.data.loops[k].vertex_index].co
            p = (v.x + x, v.y + y, v.z + z)
            layer[k].uv = (p[a], p[b])


def high_back_chair():
    """A tall privacy lounge chair, seat toward -Y, from the media center's
    photos: a navy wrap whose wings run straight down from above a seated
    head to the seat rail, round a square armchair in a pale cloth of
    charcoal triangles with a taupe seat and base, on four straight steel
    legs."""
    mark("seat")
    w, d, top = 0.80, 0.80, 1.34
    th, rail = 0.05, 0.215
    # The wrap: across the back, round two tight corners and forward, its
    # top edge falling in one line to the rail by the front of the arms.
    hw, y1, R, reach = w / 2 - th / 2, d / 2 - th / 2, 0.055, 0.60
    side, arc, across = reach - R, pi / 2 * R, 2 * (hw - R)
    total = 2 * (side + arc) + across
    line = []
    for k in range(97):
        u, flip = total * k / 96, 1
        if u > total / 2:
            u, flip = total - u, -1
        if u <= side:
            x, y = -hw, y1 - reach + u
        elif u <= side + arc:
            a = (u - side) / R
            x, y = -hw + R - R * cos(a), y1 - R + R * sin(a)
        else:
            x, y = -hw + R + u - side - arc, y1
        rise = min(1.0, u / side)
        line.append((flip * x, y, 0.46 + (top - 0.46) * rise ** 0.86))
    _sweep([p[:2] for p in line], [p[2] for p in line], th, rail - 0.02, F.sofa_blue, "Chair wrap")
    _piping(line, th, rail - 0.02, F.sofa_blue)
    # The back's middle seam.
    tube([(0, y1 - th / 2 - 0.0005, 0.86), (0, y1 - th / 2 - 0.0005, top - 0.03)], 0.0022, F.sofa_blue)
    # The armchair inside: arms standing proud of the wings, a loose back
    # cushion, a boxed seat.
    pad = lambda x, y, z, a, b, c, m, r, name: loft(
        [rrect(a - 2 * q, b - 2 * q, max(0.004, r - q), 5, z - c / 2 + dz, x, y) for dz, q in
         ((0, r * 0.55), (r * 0.3, r * 0.16), (r * 0.8, 0), (c - r * 0.8, 0), (c - r * 0.3, r * 0.16), (c, r * 0.55), (c + 0.002, r))],
        m, name=name)
    inner = w / 2 - th - 0.004
    for s in (-1, 1):
        # The second arm's cloth is cut from further along the roll.
        _lay_cloth(pad(s * (inner - 0.055), -0.055, (rail + 0.62) / 2, 0.11, 0.65, 0.62 - rail, F.chair_lines, 0.022, "Chair arm"),
                   x=0.5 + 0.05 * s)
    with group((0, d / 2 - 0.135, 0.625), rot=(-0.13, 0, 0)):
        _lay_cloth(pad(0, 0, 0, 2 * inner - 0.232, 0.13, 0.42, F.chair_lines, 0.04, "Back cushion"), z=0.5)
    _seat_block(0, -0.075, 0.3075, 2 * inner - 0.224, 0.62, 0.135, F.seat_taupe)
    box(0, -0.05, rail + 0.045, 2 * inner - 0.222, 0.63, 0.09, F.seat_taupe, 0.006)
    # The padded base under seat and arms, and the legs.
    box(0, -0.0225, rail - 0.018, w - 0.108, d - 0.065, 0.036, F.seat_taupe, 0.009)
    for sx in (-1, 1):
        for y in (-0.33, 0.33):
            cyl(sx * 0.325, y, rail / 2 - 0.006, 0.0135, rail - 0.022, F.silver, n=20)
            cyl(sx * 0.325, y, 0.004, 0.017, 0.008, F.black_plastic, n=20)


def wire_stool(seat=0.70, width=0.42, base=None):
    """A counter stool: a low black shell on a bent-rod frame, a runner on
    the floor each side and a foot bar front and back. base: how wide the
    frame stands, when that is narrower than the shell."""
    k = width / 0.42
    mark("seat", seat=seat)
    path = [(-0.19, seat - 0.022), (-0.185, seat), (-0.14, seat + 0.01), (-0.04, seat + 0.004), (0.06, seat + 0.004),
            (0.135, seat + 0.02), (0.175, seat + 0.062), (0.195, seat + 0.115), (0.207, seat + 0.155)]
    widths = [k * v for v in (0.17, 0.19, 0.205, 0.21, 0.208, 0.203, 0.196, 0.188, 0.178)]
    dish = [(0.004, 0), (0.01, 0), (0.02, 0), (0.026, 0), (0.028, 0), (0.026, -0.006), (0.014, -0.025), (0.004, -0.045), (0, -0.052)]
    moulded_shell(path, widths, dish, F.black_plastic, "Stool shell")
    r, top, k = 0.0065, seat - 0.012, (base or width) / 0.42
    for s in (-1, 1):
        # One rod: up from the runner's front, under the seat, down behind.
        x0, x1 = s * 0.115 * k, s * 0.205 * k
        front, back = (x1, -0.205, r), (x1, 0.205, r)
        tube([(x0, -0.13, top), (x1 * 0.985, -0.198, 0.03), front, back, (x1 * 0.985, 0.198, 0.03), (x0, 0.13, top), (x0, -0.13, top)],
             r, F.black_plastic)
        for y in (-0.15, 0.15):
            cyl(x1, y, 0.003, 0.0085, 0.006, F.rubber, n=12)
    for y in (-0.13, 0.13):
        tube([(-0.115 * k, y, top), (0.115 * k, y, top)], r, F.black_plastic)
    # Foot bars, part way up the splayed rods.
    at = lambda y0, y1, z: (k * (0.115 + 0.087 * (top - z) / (top - 0.03)), y0 + (y1 - y0) * (top - z) / (top - 0.03))
    for a, b, z in ((-0.13, -0.198, 0.24), (0.13, 0.198, 0.24)):
        x, y = at(a, b, z)
        tube([(-x, y, z), (x, y, z)], r, F.black_plastic)


def _upholstered(x, y, z, w, d, h, m, uv, faces=("front", "top"), bevel=0.03, size=None):
    """A padded block in `m` with the woven pattern printed on the faces
    you see (front faces -Y, back +Y, top +Z), at a repeat of `size`."""
    size = size or LOUNGE
    box(x, y, z, w, d, h, m, bevel)
    # Welt sewn across the edge of a boxed cushion. Follow the rolled
    # shoulder a few mm in so the cord doesn't float on its corners.
    radius = .0028
    inset = bevel*.21
    if h < d:
        path = rrect(w-2*inset,d-2*inset,bevel-inset,6,z+h/2-bevel*.42,x,y)
    else:
        path = [(u,y-d/2+bevel*.42,v)
                for u,v,_ in rrect(w-2*inset,h-2*inset,bevel-inset,6,0,x,z)]
    tube(path,radius,m,closed=True,res=1)
    if "front" in faces:
        _swatch((x, y - d / 2 - 0.0015, z), w - 2 * bevel, h - 2 * bevel, uv, size)
    if "back" in faces:
        _swatch((x, y + d / 2 + 0.0015, z), w - 2 * bevel, h - 2 * bevel, uv, size, rot=(pi / 2, 0, pi))
    if "top" in faces:
        _swatch((x, y, z + h / 2 + 0.0015), w - 2 * bevel, d - 2 * bevel, uv, size, rot=(0, 0, 0))


# The booth fabric: one repeat is 8 x 8 squares, each about 6.25 cm (the
# triangles are its halves, as in the photos); the lounge navy's repeat is
# 30 x 30 cm.
SQUARE = 0.0625


def _whole_squares(w, h):
    """The booth repeat stretched a hair so a face shows whole squares."""
    return tuple(8 * v / max(1, round(v / SQUARE)) for v in (w, h))


LOUNGE = (0.3, 0.3)
# The sectional backs' triangle lattice: one 24 x 24 cm tile (12 cm triangles).
LATTICE = (0.24, 0.24)


def _woven(x, y, z, w, d, h, m, uv, faces, size=None):
    """A padded block in `m` with the woven pattern on the named faces:
    front (-Y), back (+Y), left (-X), right (+X), top."""
    box(x, y, z, w, d, h, m, 0.02)
    e = 0.0015
    rots = {"front": ((x, y - d / 2 - e, z), w, h, (pi / 2, 0, 0)),
            "back": ((x, y + d / 2 + e, z), w, h, (pi / 2, 0, pi)),
            "left": ((x - w / 2 - e, y, z), d, h, (pi / 2, 0, -pi / 2)),
            "right": ((x + w / 2 + e, y, z), d, h, (pi / 2, 0, pi / 2)),
            "top": ((x, y, z + h / 2 + e), w, d, (0, 0, 0))}
    for f in faces:
        pos, pw, ph, rot = rots[f]
        pw, ph = pw - 0.03, ph - 0.03
        _swatch(pos, pw, ph, uv, size or _whole_squares(pw, ph), rot=rot)


def _long_ring(w, d, r, corner, z, x, y, many=8):
    """rrect with points all along its straight sides too, so shade falls
    across a cushion softly: from the corners alone it bakes in streaks."""
    line = [Vector(p) for p in rrect(w, d, r, corner, z, x, y)]
    out = []
    for k, p in enumerate(line):
        q = line[(k + 1) % len(line)]
        out += [p.lerp(q, t / many) for t in range(many)] if k % corner == corner - 1 else [p]
    return [tuple(p) for p in out]


def _seat_block(x, y, z, w, d, h, m, roll=0.03):
    """A boxed seat cushion standing on z, a little crowned."""
    ring = lambda inset, up: _long_ring(w - 2 * inset, d - 2 * inset, max(0.004, roll - inset), 5, z + up, x, y)
    turn = [(roll * (1 - sin(a)), roll * (1 - cos(a))) for a in (0, pi / 8, pi / 4, 3 * pi / 8, pi / 2)]
    rings = [ring(i, up) for i, up in turn] + [ring(0, h * k / 3) for k in (1, 2)]
    rings += [ring(i, h - up) for i, up in reversed(turn)]
    deep = min(w, d) / 2 - roll - 0.004
    rings += [ring(roll + deep * t, h + 0.012 * sin(pi / 2 * t)) for t in (0.12, 0.28, 0.46, 0.66, 0.85, 1)]
    loft(rings, m, name="Seat cushion")


def booth_bench(length=1.8, d=0.6):
    """A low-backed bench sofa like the ones round the long tables by the
    windows, seat toward -Y: a slim back in the red and white triangle
    weave from the legs to a hand above the table, a plain grey vinyl seat
    built as one deep block, and four square tapered metal legs."""
    mark("seat", w=length)
    uv = art.get("fabric.booth")
    foot, thick = 0.16, 0.13
    # Legs: square, tapering to a glide, one under each corner.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (length / 2 - 0.055), (d / 2 - thick / 2 if sy > 0 else -d / 2 + 0.06)
            loft([rrect(2 * r, 2 * r, r * 0.3, 3, z, x, y) for z, r in ((0.006, 0.015), (foot + 0.004, 0.027))], F.silver, name="Bench leg")
            cyl(x, y, 0.004, 0.012, 0.008, F.black_plastic, n=12)
    # The seat: a block of foam in vinyl, soft along its edges, a little
    # crowned, sewn once round below the roll.
    sw, sd = length - 0.016, d - thick + 0.01
    sy = -d / 2 + sd / 2
    rings = [rrect(sw - 2 * min(i, sd * 0.4), sd - 2 * min(i, sd * 0.4), max(0.006, 0.03 - i * 0.5), 6, z, 0, sy) for i, z in
             ((0.014, foot), (0.004, foot + 0.005), (0.0, foot + 0.018), (0.0, 0.30), (0.0, 0.438), (0.003, 0.451), (0.011, 0.462),
              (0.025, 0.469), (0.055, 0.474), (0.11, 0.477), (0.19, 0.478))]
    loft(rings, F.seat_vinyl, name="Bench seat")
    tube(rrect(sw - 0.0008, sd - 0.0008, 0.03, 6, 0.4375, 0, sy), 0.0022, F.seat_vinyl, closed=True, res=1)
    # The back: a slim padded slab, rounded over its top and round both
    # ends, dressed on every side (the rear is seen from the far side).
    _wrapped(0, d / 2 - thick / 2, foot, 0.91, length, thick, F.fabric_red, uv, 0.045, 0.045)


def _wrapped(x, y, z0, z1, w, d, m, pic, corner, roll):
    """An upholstered block with one length of patterned cloth drawn round
    it: round its upright corners (radius `corner`) and over the rolled top
    edge (`roll`) to a welt, where the top's own piece begins. The pattern
    runs on unbroken at its real scale."""
    size = _whole_squares(2 * (w + d) - (8 - tau) * corner, z1 - z0)[0]
    mat, (u0, v0, u1, v1) = pic or (m, (0, 0, 1, 1))
    # Round the plan from the middle of the back: arc length, point, normal.
    hx, hy, c = w / 2, d / 2, corner
    legs = [("line", (0, hy), (-hx + c, hy)), ("arc", (-hx + c, hy - c), pi / 2), ("line", (-hx, hy - c), (-hx, -hy + c)),
            ("arc", (-hx + c, -hy + c), pi), ("line", (-hx + c, -hy), (hx - c, -hy)), ("arc", (hx - c, -hy + c), 3 * pi / 2),
            ("line", (hx, -hy + c), (hx, hy - c)), ("arc", (hx - c, hy - c), 0.0), ("line", (hx - c, hy), (0, hy))]

    def at(s):
        for kind, a, b in legs:
            L = pi / 2 * c if kind == "arc" else sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
            if s <= L + 1e-7:
                if kind == "arc":
                    t = b + s / c
                    return (a[0] + c * cos(t), a[1] + c * sin(t)), (cos(t), sin(t))
                k = s / L if L else 0
                dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                return (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), (dy, -dx)
            s -= L
        return at(0.0)

    around = [0.0]
    total = 0.0
    for kind, a, b in legs:
        L = pi / 2 * c if kind == "arc" else sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
        around += [total + L * k / 7 for k in range(1, 8)] if kind == "arc" else [total + L]
        total += L
    size_u = total / max(1, round(total / size))
    size_v = 8 * SQUARE
    height = z1 - z0 - roll + pi / 2 * roll
    cuts = lambda marks, step, end: sorted({round(v, 5) for v in [*marks, *(k * step for k in range(int(end / step) + 1))] if v <= end + 1e-6})
    us = cuts(around, size_u, total)
    vs = cuts([0.0, z1 - z0 - roll, *(z1 - z0 - roll + pi / 2 * roll * k / 6 for k in range(1, 7))], size_v, height)
    verts, normals, uvs, faces = [], [], [], []
    for a, b in zip(us, us[1:]):
        for lo, hi in zip(vs, vs[1:]):
            if b - a < 1e-4 or hi - lo < 1e-4:
                continue
            tu, tv = int((a + b) / 2 / size_u), int((lo + hi) / 2 / size_v)
            k = len(verts)
            for s, v in ((a, lo), (b, lo), (b, hi), (a, hi)):
                (px, py), (nx, ny) = at(min(s, total - 1e-6))
                turn = max(0.0, v - (z1 - z0 - roll)) / roll
                inset, rise = roll * (1 - cos(turn)), roll * sin(turn)
                z = z0 + v if turn == 0 else z1 - roll + rise
                verts.append((x + px - nx * inset, y + py - ny * inset, z))
                normals.append((nx * cos(turn), ny * cos(turn), sin(turn)))
                uvs.append((u0 + (u1 - u0) * (s / size_u - tu), v0 + (v1 - v0) * (v / size_v - tv)))
            faces.append((k, k + 1, k + 2, k + 3))
    o = mesh("Wrapped cloth", verts, faces, mat, True, uv=uvs)
    o.data.normals_split_custom_set_from_vertices(normals)
    # The top's own panel and the welt round it, and a dark floor.
    tw, td, tr = w - 2 * roll, d - 2 * roll, max(0.001, corner - roll)
    # A flat seam: a raised welt shades the narrow top like a slot.
    welt = rrect(tw + 0.001, td + 0.001, tr, 6, z1 - 0.0006, x, y)
    loft([rrect(tw, td, tr, 6, z1 - 0.004, x, y), rrect(tw, td, tr, 6, z1, x, y)], m, name="Bench top")
    if td > 0.02:
        _swatch((x, y, z1 + 0.0007), tw - 0.001, td - 0.001, pic, _whole_squares(tw, td), rot=(0, 0, 0))
    tube(welt, 0.0016, m, closed=True, res=1)
    loft([rrect(w, d, corner, 6, z0 - 0.002, x, y), rrect(w, d, corner, 6, z0 + 0.0, x, y)], m, name="Bench foot")


def _sofa_back(length, d, top, seat, lattice):
    """One run of a sectional's back along x, its flat outside at y = d/2.
    The front leans: 15 cm deep at the seat, 9 at the top. The pattern is
    printed on the front, the top and the outside."""
    y1, foot, crown, low = d / 2, 0.17, 0.10, 0.196
    lean = atan2(foot - crown, top - seat)

    def ring(x, inset):
        # The wedge's outline, its two top edges rolled.
        r = 0.022
        out = [(y1 - inset, low + inset), (y1 - inset, top - r)]
        for k in range(1, 6):
            a = pi / 2 * k / 6
            out.append((y1 - inset - r * (1 - cos(a)), top - inset - r * (1 - sin(a))))
        front = y1 - crown
        out.append((y1 - r - inset, top - inset))
        out.append((front + r + inset, top - inset))
        for k in range(1, 6):
            a = pi / 2 * k / 6
            out.append((front + inset + r * (1 - sin(a)), top - inset - r * (1 - cos(a))))
        out.append((front - r * tan(lean) + inset, top - r))
        out.append((y1 - foot + inset, seat - 0.03))
        out.append((y1 - foot + inset, low + inset))
        return [(x, y, z) for y, z in out]

    e = 0.006
    loft([ring(-length / 2, e), ring(-length / 2 + e, 0), ring(length / 2 - e, 0), ring(length / 2, e)],
         F.sofa_back, smooth=False, name="Sofa back")
    w = length - 0.026
    tall = (top - seat - 0.03) / cos(lean)
    mid = (top + seat - 0.022) / 2
    # The front face's centre, on the leaning plane.
    y = y1 - foot + (mid - seat) * tan(lean)
    _swatch((0, y - 0.0016, mid), w, tall, lattice, LATTICE, rot=(pi / 2 - lean, 0, 0))
    _swatch((0, y1 + 0.0015, (top + low) / 2 - 0.005), w, top - low - 0.05, lattice, LATTICE, rot=(pi / 2, 0, pi))
    _swatch((0, y1 - crown / 2, top + 0.0015), w, crown - 0.046, lattice, LATTICE, rot=(0, 0, 0))
    # The ends, cut to the wedge: narrower than one repeat, so each band
    # of height is a single quad.
    if lattice:
        mat, (u0, v0, u1, v1) = lattice
        lw, lh = LATTICE

        def front(z):
            return y1 - crown - (foot - crown) * min(1, (top - z) / (top - seat)) + 0.008

        for s in (-1, 1):
            verts, faces, uvs = [], [], []
            # Cut where the print starts again and where the front starts to
            # lean, the print running on across that second one.
            foot_z, head_z = low + 0.012, top - 0.024
            rows = [foot_z + k * lh for k in range(ceil((head_z - foot_z) / lh))]
            cuts = sorted({*rows, seat, head_z})
            for z0, z1 in zip(cuts, cuts[1:]):
                row = max(z for z in rows if z <= z0 + 1e-6)
                k = len(verts)
                corners = [(front(z0), z0), (y1 - 0.008, z0), (y1 - 0.008, z1), (front(z1), z1)]
                verts += [(s * (length / 2 + 0.0012), y, z) for y, z in corners]
                uvs += [(u0 + (u1 - u0) * (y1 - y) / lw, v0 + (v1 - v0) * (z - row) / lh) for y, z in corners]
                faces.append((k, k + 1, k + 2, k + 3) if s > 0 else (k + 3, k + 2, k + 1, k))
            mesh("Print", verts, faces, mat, uv=uvs)


def sectional(a=2.2, b=1.6):
    """A low blue corner couch, one connected piece: a run of `a` along x
    with its back at +Y and a return of `b` down the -X end, seats toward
    the inside of the L. A square corner seat joins the two runs and both
    backs carry on into the corner, where they meet. Smooth vinyl seats,
    the backs in the triangle lattice, tapered metal feet. The outside
    corner is at (-a/2, d/2)."""
    mark("seat", w=a, free=True)
    lattice = art.get("fabric.sofa") or art.get("fabric.lounge")
    d, seat, top = 0.78, 0.43, 0.98
    # Back runs: the long one to the outside corner, the return into it.
    _sofa_back(a, d, top, seat, lattice)
    rx = -a / 2 + d / 2
    reach = b - 0.055
    with group((rx, d / 2 - 0.055 - reach / 2, 0), rot=(0, 0, pi / 2)):
        _sofa_back(reach, d, top, seat, lattice)
    # Seats: the corner, then the rest of each run, a hairline between them.
    x0, y1, sit = -a / 2 + 0.15, d / 2 - 0.15, 0.16
    run = a - d
    n = max(1, round(run / 0.72))
    blocks = [(x0, -d / 2, -a / 2 + d, y1)]
    blocks += [(-a / 2 + d + k * run / n, -d / 2, -a / 2 + d + (k + 1) * run / n, y1) for k in range(n)]
    blocks.append((x0, d / 2 - b, -a / 2 + d, -d / 2))
    for bx0, by0, bx1, by1 in blocks:
        w, h = bx1 - bx0 - 0.003, by1 - by0 - 0.003
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        # A softly domed cushion on a straight-sided base.
        loft([rrect(w - 2 * i, h - 2 * i, 0.022, 5, z, cx, cy) for i, z in
              ((0.004, seat - 0.205), (0, seat - 0.2), (0, seat - 0.022), (0.003, seat - 0.010), (0.010, seat - 0.002), (0.02, seat + 0.001),
               (0.035, seat + 0.0035), (0.06, seat + 0.006), (0.10, seat + 0.0083), (0.15, seat + 0.0099), (0.20, seat + 0.0107), (0.25, seat + 0.011))],
             F.sofa_vinyl, name="Sofa seat")
        tube(rrect(w - 0.002, h - 0.002, 0.022, 5, seat - 0.03, cx, cy), 0.0024, F.sofa_vinyl, closed=True, res=1)
    # A recessed frame, and a foot under every joint.
    box(0, 0, 0.215, a - 0.065, d - 0.065, 0.03, F.poly_navy, 0.006)
    box(rx, -b / 2, 0.215, d - 0.065, b - d - 0.02, 0.03, F.poly_navy, 0.006)
    for x, y in ((-a / 2 + 0.07, d / 2 - 0.07), (a / 2 - 0.07, d / 2 - 0.07), (a / 2 - 0.07, -d / 2 + 0.07),
                 (-a / 2 + d + 0.02, -d / 2 + 0.07), (-a / 2 + d - 0.07, -b + d / 2 + 0.07), (-a / 2 + 0.07, -b + d / 2 + 0.07)):
        loft([rrect(2 * r, 2 * r, r * 0.5, 4, z, x, y) for z, r in ((0.006, 0.013), (0.2, 0.024))], F.alu, name="Sofa foot")
        cyl(x, y, 0.004, 0.014, 0.008, F.black_plastic, n=12)


def task_chair():
    """Mesh-back task chair: five-star base on casters, padded loop arms."""
    mark("seat")
    for k in range(5):
        a = k * 2 * pi / 5
        tube([(0, 0, 0.09), (0.3 * cos(a), 0.3 * sin(a), 0.07)], 0.018, F.black_plastic)
        cyl(0.3 * cos(a), 0.3 * sin(a), 0.03, 0.025, 0.04, F.rubber, rot=(pi / 2, 0, a))
    cyl(0, 0, 0.27, 0.028, 0.36, F.chrome)
    box(0, 0, 0.47, 0.5, 0.48, 0.07, F.seat_fabric, 0.025)
    with group((0, 0.27, 0.8), rot=(-0.16, 0, 0)):
        box(0, 0, 0, 0.47, 0.014, 0.52, F.mesh_black, 0.02)
        for s in (-1, 1):
            box(s * 0.24, 0, 0, 0.03, 0.035, 0.56, F.black_plastic, 0.01)
        box(0, 0, 0.27, 0.5, 0.035, 0.035, F.black_plastic, 0.012)
        # The bottom rail, and the lumbar bar the spine bolts to.
        box(0, 0, -0.268, 0.5, 0.035, 0.035, F.black_plastic, 0.012)
        box(0, 0.017, -0.04, 0.45, 0.02, 0.07, F.black_plastic, 0.008)
        box(0, 0.032, -0.04, 0.11, 0.02, 0.12, F.black_plastic, 0.008)
    # One moulded spine from under the seat up to the lumbar bar.
    loft([[(x, 0.10 + y, z) for x, z, y in rrect(0.09, 0.028, 0.012, 4, 0, 0, 0.42)],
          [(x, 0.27 + y, z) for x, z, y in rrect(0.085, 0.028, 0.012, 4, 0, 0, 0.42)]], F.black_plastic, name="Back bracket")
    tube([(0, 0.255, 0.42), (0, 0.325, 0.44), (0, 0.325, 0.56), (0, 0.295, 0.77)], 0.022, F.black_plastic, bezier=True)
    for s in (-1, 1):
        # A loop arm with its pad sitting on top.
        tube(_bent([(s * 0.25, 0.14, 0.48), (s * 0.27, 0.12, 0.655), (s * 0.27, -0.13, 0.655), (s * 0.25, -0.15, 0.48)], 0.06, 8), 0.014, F.black_plastic)
        box(s * 0.27, -0.005, 0.677, 0.065, 0.23, 0.026, F.black_plastic, 0.011)


def school_chair(seat=0.45, wood="honey"):
    """Plain wooden schoolroom chair, from The Last Lesson's classroom
    (classroom.py::chair): four square legs, stretchers, a two-rail back."""
    m = F.get(wood) if isinstance(wood, str) else wood
    mark("seat", seat=seat)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * 0.19, sy * 0.18, seat / 2, 0.035, 0.035, seat, m, 0.005)
    box(0, 0, seat, 0.44, 0.42, 0.03, m, 0.008)
    for sx in (-1, 1):
        box(sx * 0.19, 0.19, seat + 0.25, 0.035, 0.03, 0.5, m, 0.005)
    for z in (0.18, 0.38):
        box(0, 0.19, seat + z, 0.38, 0.025, 0.07 if z > 0.3 else 0.05, m, 0.006)
    for sy in (-1, 1):
        box(0, sy * 0.18, 0.16, 0.36, 0.02, 0.025, m, 0.004)
