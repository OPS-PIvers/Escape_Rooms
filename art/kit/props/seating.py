"""Seats: chairs, stools, lounge chairs, sofas and benches.

Every builder models its piece at the origin standing on z = 0, the
sitter looking toward -Y, and calls mark("seat") so layout_check.py can
test that it faces its table or screen. Place with
``with group((x, y, 0), rot=(0, 0, yaw)):``. A seat that is meant to face
nothing in particular (a lounge chair by a window) is placed inside
``studio.marking(free=True)``."""

from math import cos, pi, sin, sqrt, tau

from forms import loft, rrect, sheet
from studio import ball, box, cyl, group, mark, mesh, plane, ring, tube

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


def moulded_shell(path, widths, dish, m, name, corner=0.052, thick=0.008, rows=20, cols=15):
    """A one-piece moulded seat and back. The same path, widths and dish as
    shell_grid, run through a smooth curve, with the front and the top of
    the back turned on a generous radius and the rim rolled under."""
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
    total = run[-1]
    bend = 6
    ends = [corner * (1 - cos(pi / 2 * k / bend)) for k in range(bend + 1)]
    middle = [corner + (total - 2 * corner) * k / rows for k in range(1, rows)]
    grid = []
    for at in ends + middle + [total - e for e in reversed(ends)]:
        k = min(range(401), key=lambda i: abs(run[i] - at))
        y, z, hw, dz, dy = fine[k]
        full = hw
        near_end = min(at, total - at, corner)
        hw -= corner - sqrt(max(0, corner ** 2 - (corner - near_end) ** 2))
        row = []
        for j in range(cols):
            u = sin(pi / 2 * (-1 + 2 * j / (cols - 1)))
            # The rim rolls under over its last centimetre.
            roll = 0.004 * max(0, (abs(u) * hw - hw + 0.011) / 0.011) ** 2
            # The curl follows the shell across, not the cut of its corners.
            c = (u * hw / full) ** 2
            row.append((u * hw, y + dy * c + (roll if dy < -0.02 else 0), z + dz * c - (0 if dy < -0.02 else roll)))
        grid.append(row)
    sheet(grid, thick, m, name=name)


def bar_stool(seat=0.76):
    """Counter stool from the photos: a F.red polypropylene shell with a low
    back, four splayed F.silver legs on glides, a foot ring."""
    mark("seat", seat=seat)
    # Shell: seat front lip, the seat, a tight bend, the back.
    path = [(-0.205, seat - 0.02), (-0.2, seat), (-0.15, seat + 0.012), (-0.05, seat + 0.006), (0.06, seat + 0.006),
            (0.15, seat + 0.015), (0.2, seat + 0.05), (0.215, seat + 0.12), (0.225, seat + 0.2), (0.24, seat + 0.28),
            (0.255, seat + 0.33), (0.262, seat + 0.355)]
    widths = [0.19, 0.205, 0.215, 0.215, 0.21, 0.2, 0.18, 0.16, 0.165, 0.18, 0.185, 0.17]
    dish = [(0.004, 0), (0.008, 0), (0.014, 0), (0.016, 0), (0.016, 0), (0.016, 0), (0.01, -0.01), (0, -0.03),
            (0, -0.04), (0, -0.045), (0, -0.045), (0, -0.04)]
    moulded_shell(path, widths, dish, F.red, "Stool shell")
    # Legs from under the seat out to the floor, a frame under the seat.
    top = seat - 0.012
    corners = [(sx * 0.16, sy * 0.15) for sx in (-1, 1) for sy in (-1, 1)]
    for x, y in corners:
        fx, fy = x * 1.38, y * 1.38
        tube([(x, y, top), (fx, fy, 0.018)], 0.011, F.silver)
        cyl(fx, fy, 0.009, 0.014, 0.018, F.rubber, n=12)
    for (x0, y0), (x1, y1) in (((-0.16, -0.15), (0.16, -0.15)), ((-0.16, 0.15), (0.16, 0.15)),
                               ((-0.16, -0.15), (-0.16, 0.15)), ((0.16, -0.15), (0.16, 0.15))):
        tube([(x0, y0, top), (x1, y1, top)], 0.009, F.silver)
    # Foot ring, welded to each leg.
    zr = 0.3
    k = 1 + 0.38 * (top - zr) / (top - 0.018)
    ring(0, 0, zr, sqrt(0.16 ** 2 + 0.15 ** 2) * k, 0.009, F.silver)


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
        secs.append(rrect(0.48 - 2 * inset, 0.45 - 2 * inset, 0.07 - inset * 0.6, 5, seat + dz))
    loft(secs, F.seat_fabric, name="Seat cushion")
    loft([rrect(0.44, 0.4, 0.05, 4, seat - 0.06), rrect(0.46, 0.42, 0.06, 4, seat - 0.035)], F.black_plastic, name="Seat pan")
    # Back: mesh panel curved round the sitter inside a moulded frame.
    by, bz, tilt = 0.25, seat + 0.33, 0.16
    with group((0, by, bz), rot=(-tilt, 0, 0)):
        grid = []
        for i in range(7):
            z = -0.2 + i * 0.4 / 6
            hw = 0.215 - 0.02 * (z / 0.2) ** 2
            row = []
            for j in range(11):
                u = -1 + j / 5
                row.append((u * hw, -0.05 * u * u + 0.012 * (z / 0.2) ** 2, z))
            grid.append(row)
        sheet(grid, 0.008, F.mesh_black, name="Mesh back")
        frame = [p for p in grid[0]] + [grid[i][-1] for i in range(1, 7)] + [p for p in reversed(grid[-1])] + [grid[i][0] for i in range(5, 0, -1)]
        tube([(x, y + 0.002, z) for x, y, z in frame], 0.012, F.black_plastic, closed=True)
        # Spine down the back to the seat.
        tube([(0, 0.01, -0.2), (0, 0.05, -0.27), (0, 0.04, -0.33)], 0.016, F.black_plastic, bezier=True)
        if folding:
            # Moulded top rail and curved lumbar brace under the mesh.
            tube([(x,y+.006,z) for x,y,z in grid[-1]], .019, F.grey_plastic)
            tube([(x,y+.014,z-.014) for x,y,z in grid[1]], .016, F.grey_plastic)
            for s in (-1,1):
                tube([(.19*s,-.039,-.15),(.2*s,-.01,-.25),(.194*s,-.12,-.37)],
                     .016,F.grey_plastic,bezier=True)
    if folding:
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
            tube([(x * 0.98, -0.1, seat - 0.05), (x * 1.04, -0.12, seat + 0.18), (x * 1.04, 0.16, seat + 0.2), (x * 1.0, 0.22, seat + 0.12)], 0.011, F.black_plastic, bezier=True)
            loft([rrect(0.05, 0.22, 0.02, 3, seat + 0.2, x * 1.04, 0.03), rrect(0.05, 0.22, 0.02, 3, seat + 0.222, x * 1.04, 0.03)], F.black_plastic, name="Arm pad")
    # Cross tube between the front legs, and the nesting hinge.
    tube([(-0.233, -0.2, 0.2), (0.233, -0.2, 0.2)], 0.009, F.black_plastic)


def poly_chair(colour=None):
    """A blue polypropylene shell chair on a four-leg F.chrome frame with
    casters, like the ones round the café tables."""
    mark("seat")
    m = colour or F.poly_blue
    seat = 0.46
    path = [(-0.22, seat - 0.02), (-0.21, seat), (-0.15, seat + 0.012), (-0.03, seat + 0.006), (0.09, seat + 0.006),
            (0.17, seat + 0.02), (0.21, seat + 0.07), (0.225, seat + 0.16), (0.24, seat + 0.26), (0.26, seat + 0.36),
            (0.27, seat + 0.41), (0.272, seat + 0.43)]
    widths = [0.2, 0.22, 0.23, 0.23, 0.225, 0.215, 0.2, 0.2, 0.21, 0.215, 0.21, 0.195]
    dish = [(0.004, 0), (0.008, 0), (0.014, 0), (0.016, 0), (0.016, 0), (0.016, 0), (0.01, -0.01), (0, -0.03),
            (0, -0.04), (0, -0.045), (0, -0.045), (0, -0.04)]
    moulded_shell(path, widths, dish, m, "Chair shell")
    top = seat - 0.012
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 0.17, sy * 0.16
            tube([(x, y, top), (x * 1.3, y * 1.35, 0.06)], 0.011, F.chrome)
            caster(x * 1.3, y * 1.35, 0.03)
    for (x0, y0), (x1, y1) in (((-0.17, -0.16), (0.17, -0.16)), ((-0.17, 0.16), (0.17, 0.16)),
                               ((-0.17, -0.16), (-0.17, 0.16)), ((0.17, -0.16), (0.17, 0.16))):
        tube([(x0, y0, top), (x1, y1, top)], 0.009, F.chrome)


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


def lounge_chair():
    """A small navy tub chair, seat toward -Y, like the ones by the east
    windows: one padded wrap-round shell for back and arms, rounded on top
    and round the arm ends, rising in one line from low arms to the back; a
    crowned, piped seat cushion cut to the tub; a curved back cushion that
    follows it; four slim tapered legs."""
    mark("seat")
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
    _sweep([p[:2] for p in line], [p[2] for p in line], th, z0, F.sofa_blue, "Chair shell")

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
    loft([tub(0.0, z0 + 0.004, lead=-0.02), tub(0.0, 0.33, lead=-0.02)], F.sofa_blue, name="Chair deck")
    # The cushion: soft lower edge, full sides, a rolled shoulder and a crown.
    rings = [tub(0.02, 0.326), tub(0.008, 0.331), tub(0.001, 0.343), tub(0.0, 0.38), tub(0.0, 0.418)]
    rings += [tub(0.034 * (1 - cos(t)), 0.418 + 0.034 * sin(t)) for t in (0.3, 0.6, 0.9, 1.2)]
    for shrink, z in ((0.94, 0.4555), (0.84, 0.4615), (0.7, 0.4665), (0.5, 0.4705), (0.28, 0.4722), (0.1, 0.4727)):
        rings.append(tub(0.03, z, shrink))
    loft(rings, F.sofa_weave, name="Chair cushion")
    tube([(x, y, z) for x, y, z in tub(0.0015, 0.4205)], 0.0036, F.sofa_blue, closed=True, res=2)
    # The back cushion, bent to the tub and tapering out before the arms.
    thick, low, high = 0.1, 0.452, 0.715
    mid = plan(th / 2 + thick / 2 - 0.004, 0.27, 0.73, 45)
    rings = []
    for i, (x, y, _) in enumerate(mid):
        ax, ay, _ = mid[max(i - 1, 0)]
        bx, by, _ = mid[min(i + 1, len(mid) - 1)]
        L = sqrt((bx - ax) ** 2 + (by - ay) ** 2)
        tx, ty = (bx - ax) / L, (by - ay) / L
        e = min(i, len(mid) - 1 - i) / 9
        full = sqrt(max(0.0, 1 - (1 - min(1.0, e + 0.04)) ** 2.6))
        t, h = thick * (0.25 + 0.75 * full), (high - low) * (0.82 + 0.18 * full)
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
    loft(rings, F.sofa_weave, name="Chair back cushion")
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (w / 2 - 0.11), sy * (d / 2 - 0.11)
            loft([[(x + sx * 0.02 + 0.011 * cos(k * tau / 14), y + sy * 0.02 + 0.011 * sin(k * tau / 14), 0.0) for k in range(14)],
                  [(x + 0.017 * cos(k * tau / 14), y + 0.017 * sin(k * tau / 14), 0.18) for k in range(14)]], F.silver, name="Chair leg")


def high_back_chair():
    """A tall navy privacy lounge chair, seat toward -Y: a moulded shell
    whose back and wings rise well above a seated head, a grey patterned
    seat and back cushion inside, on a black four-star swivel base."""
    mark("seat")
    uv = art.get("fabric.lounge")
    w, d, top = 0.78, 0.78, 1.32
    # The shell: back slab and two wings, rounded, in navy felt.
    box(0, d / 2 - 0.06, top / 2 + 0.06, w, 0.12, top - 0.12, F.sofa_blue, 0.05)
    for s in (-1, 1):
        loft([[(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d - 0.1, 0.04, 4, 0.24, 0, 0.03)],
              [(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d - 0.1, 0.04, 4, 0.66, 0, 0.03)],
              [(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d * 0.55, 0.04, 4, top - 0.02, 0, d * 0.2)]],
             F.sofa_blue, name="Chair wing")
    box(0, 0.0, 0.2, w, d - 0.04, 0.12, F.sofa_blue, 0.03)
    # Cushions in the grey weave.
    _woven(0, -0.03, 0.33, w - 0.2, d - 0.18, 0.14, F.sofa_blue, uv, ("front", "top"), LOUNGE)
    with group((0, d / 2 - 0.16, 0.72), rot=(-0.1, 0, 0)):
        _woven(0, 0, 0, w - 0.2, 0.1, 0.7, F.sofa_blue, uv, ("front",), LOUNGE)
    # A cast four-star swivel base, bright enough to read against the carpet.
    box(0, 0, 0.134, 0.34, 0.34, 0.012, F.black_plastic, 0.004)
    cyl(0, 0, 0.1, 0.036, 0.075, F.alu, n=28)
    cyl(0, 0, 0.05, 0.058, 0.034, F.alu, n=28)
    for k in range(4):
        with group(rot=(0, 0, pi / 4 + k * pi / 2)):
            loft([[(0.03, y, z) for y, z, _ in rrect(0.066, 0.036, 0.012, 4, 0, 0, 0.048)],
                  [(0.2, y, z) for y, z, _ in rrect(0.052, 0.026, 0.01, 4, 0, 0, 0.036)],
                  [(0.36, y, z) for y, z, _ in rrect(0.04, 0.016, 0.007, 4, 0, 0, 0.024)]], F.alu, name="Chair base")
            cyl(0.345, 0, 0.008, 0.017, 0.016, F.black_plastic, n=16)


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


def booth_bench(length=1.8, d=0.6):
    """A low-backed bench sofa like the ones round the long tables by the
    windows, seat toward -Y: upholstered all over in the F.red and white
    triangle weave, a grey vinyl seat cushion, a slim back about table
    height plus a hand, on four tapered F.silver legs."""
    mark("seat", w=length)
    uv = art.get("fabric.booth")
    # Legs: tapered F.silver posts at the corners.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (length / 2 - 0.07), sy * (d / 2 - 0.07)
            loft([[(x + 0.016 * cos(k * tau / 12), y + 0.016 * sin(k * tau / 12), 0.0) for k in range(12)],
                  [(x + 0.024 * cos(k * tau / 12), y + 0.024 * sin(k * tau / 12), 0.15) for k in range(12)]], F.silver, name="Bench leg")
    # The base: a woven box under the seat.
    _woven(0, -0.04, 0.27, length, d - 0.08, 0.24, F.fabric_red, uv, ("front", "left", "right"))
    # The seat cushion in grey vinyl, a soft crown.
    loft([rrect(length - 0.02, d - 0.2, 0.03, 4, 0.39, 0, -0.07), rrect(length - 0.02, d - 0.2, 0.04, 4, 0.44, 0, -0.07),
          rrect(length - 0.05, d - 0.23, 0.05, 4, 0.46, 0, -0.07)], F.seat_vinyl, name="Bench seat")
    # The back: a slim woven slab, its rear dressed too (seen from the far side).
    _woven(0, d / 2 - 0.07, 0.53, length, 0.14, 0.76, F.fabric_red, uv, ("front", "back", "left", "right", "top"))


def sectional(a=2.2, b=1.6):
    """A low blue sectional in an L: a run of `a` along x with its back
    at +Y and a return of `b` down the -X end, seats toward the inside of
    the L, on short black legs. Built with the outside corner at
    (-a/2, d/2)."""
    mark("seat", w=a, free=True)
    uv = art.get("fabric.lounge")
    # Plain navy seats; the backs in the blue triangle lattice, inside and out.
    lattice = art.get("fabric.sofa") or uv
    d, seat, back = 0.78, 0.42, 0.78
    # Small shadow gaps and softly rolled seams between the cushions.
    count = max(2, round(a/.73))
    width = a/count
    for i in range(count):
        x = (i-(count-1)/2)*width
        _upholstered(x,0,seat-.106,width-.004,d,.212,F.sofa_blue,uv,("front","top"),.026)
        _upholstered(x,d/2-.1,(seat+back)/2+.033,width-.004,.2,back-seat+.06,
                     F.sofa_blue,lattice,("front","back","top"),.036,LATTICE)
    rx = -a/2 + d/2
    with group((rx,-d/2-(b-d)/2,0),rot=(0,0,pi/2)):
        _upholstered(0,0,seat-.106,b-d-.004,d,.212,F.sofa_blue,uv,("front","top"),.027)
        _upholstered(0,d/2-.1,(seat+back)/2+.033,b-d-.004,.2,back-seat+.06,
                     F.sofa_blue,lattice,("front","back","top"),.036,LATTICE)
    # Brushed tapered feet and a thin recessed frame under the textile.
    box(0,0,.188,a-.065,d-.065,.04,F.poly_navy,.008)
    box(rx,-b/2,.188,d-.065,b-d-.065,.04,F.poly_navy,.008)
    for x,y in ((-a/2+.077,d/2-.077),(a/2-.077,d/2-.077),(a/2-.077,-d/2+.077),
                (-a/2+.077,-b+d/2+.077),(-a/2+d-.077,-b+d/2+.077),(rx+.3,-d/2+.077)):
        cyl(x,y,.087,.021,.164,F.alu,n=12)
        cyl(x,y,.006,.022,.012,F.black_plastic,n=12)


def task_chair():
    """Mesh-back task chair: five-star base on casters, grey loop arms."""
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
    tube([(0, 0.25, 0.47), (0, 0.27, 0.56)], 0.025, F.black_plastic)
    for s in (-1, 1):
        tube([(s * 0.25, 0.14, 0.48), (s * 0.27, 0.1, 0.66), (s * 0.27, -0.12, 0.66), (s * 0.25, -0.14, 0.5)], 0.016, F.silver, bezier=True)
        box(s * 0.27, -0.01, 0.67, 0.06, 0.22, 0.02, F.black_plastic, 0.008)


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
