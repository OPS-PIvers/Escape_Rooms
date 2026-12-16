"""Detailed modern props for the media center, held to the bar of the best
pieces in Night Shift, Afterlight and The Last Lesson: moulded shells,
lofted housings and draped cloth instead of plain boxes.

Each builder models its piece at the origin, front (or the sitter's view)
toward -Y, standing on z = 0, and is placed with group(). Shapes come from
art/kit/forms.py (loft, sheet, rrect). ball() takes radii, not sizes."""

from math import atan2, cos, pi, sin, sqrt, tau

from forms import loft, rrect, sheet
from layout import cover_uv, fabric_uv
from studio import ball, box, cyl, group, lathe, material, mesh, plane, ring, text, tube

from shared import (
    alu,
    atlas,
    honey,
    black_plastic,
    frame_grey,
    chrome,
    flag_blue,
    flag_red,
    flag_white,
    gilt,
    laminate,
    mesh_black,
    red,
    rubber,
    screen_dark,
    seat_fabric,
    silver,
)

grey_plastic = material("Graphite plastic", "2b2d31", 0.42)
keycap = material("Keycap", "2a2c30", 0.5)
keycap_light = material("Keycap legend grey", "3b3e44", 0.5)
bin_blue = material("Recycling blue", "1f4fa3", 0.36, coat=0.1)
bin_black = material("Trash can black", "232427", 0.5)
print_white = material("Moulded white print", "f2f2ee", 0.4)
clock_face = material("Clock dial", "f6f5f0", 0.5)
second_red = material("Second hand red", "c8262b", 0.4)
fringe_gold = material("Fringe gold", "c9a24c", 0.55, 0.4, speckle=40)
nylon = material("Olive puffer nylon", "4b5136", 0.38, coat=0.3)
nylon_dark = material("Olive quilting", "2f3422", 0.55)
zip_black = material("Zip tape", "1a1b1d", 0.5)
fabric_red = material("Booth weave felt", "c43a3c", 0.85, speckle=40)
seat_vinyl = material("Bench seat grey vinyl", "8a8c8e", 0.45, coat=0.1)
sofa_blue = material("Sectional blue felt", "24407f", 0.85, speckle=40)
poly_blue = material("Chair blue polypropylene", "2d4c9a", 0.38, coat=0.15)
ream_wrap = material("Ream wrapper", "f1efe8", 0.6)
ream_band = material("Ream band", "2f62b0", 0.5)
page_edges = material("Page edges", "ece6d6", 0.85)
copy_paper = material("Copy paper", "f4f4f0", 0.7)
bin_liner = material("Bin liner", "8d9093", 0.35, coat=0.3)
toner_box = material("Toner box", "e9e2d2", 0.7)


def caster(x, y, z=0.03):
    """Twin-wheel swivel caster: wheels about z tall under a hood, a stem
    up to z + 0.05 where the leg or base meets it."""
    r = z * 0.85
    for s in (-1, 1):
        cyl(x + s * 0.008, y, r, r, 0.011, rubber, rot=(0, pi / 2, 0), n=16)
    ball(x, y + 0.004, r + 0.002, 0.007, r * 0.95, r * 0.9, black_plastic)
    cyl(x, y, z + 0.02, 0.012, 0.05, chrome, n=12)


# Seating ------------------------------------------------------------------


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


def bar_stool(seat=0.76):
    """Counter stool from the photos: a red polypropylene shell with a low
    back, four splayed silver legs on glides, a foot ring."""
    # Shell: seat front lip, the seat, a tight bend, the back.
    path = [(-0.205, seat - 0.02), (-0.2, seat), (-0.15, seat + 0.012), (-0.05, seat + 0.006), (0.06, seat + 0.006),
            (0.15, seat + 0.015), (0.2, seat + 0.05), (0.215, seat + 0.12), (0.225, seat + 0.2), (0.24, seat + 0.28),
            (0.255, seat + 0.33), (0.262, seat + 0.355)]
    widths = [0.19, 0.205, 0.215, 0.215, 0.21, 0.2, 0.18, 0.16, 0.165, 0.18, 0.185, 0.17]
    dish = [(0.004, 0), (0.008, 0), (0.014, 0), (0.016, 0), (0.016, 0), (0.016, 0), (0.01, -0.01), (0, -0.03),
            (0, -0.04), (0, -0.045), (0, -0.045), (0, -0.04)]
    sheet(shell_grid(path, widths, dish), 0.008, red, name="Stool shell")
    # Legs from under the seat out to the floor, a frame under the seat.
    top = seat - 0.012
    corners = [(sx * 0.16, sy * 0.15) for sx in (-1, 1) for sy in (-1, 1)]
    for x, y in corners:
        fx, fy = x * 1.38, y * 1.38
        tube([(x, y, top), (fx, fy, 0.018)], 0.011, silver)
        cyl(fx, fy, 0.009, 0.014, 0.018, rubber, n=12)
    for (x0, y0), (x1, y1) in (((-0.16, -0.15), (0.16, -0.15)), ((-0.16, 0.15), (0.16, 0.15)),
                               ((-0.16, -0.15), (-0.16, 0.15)), ((0.16, -0.15), (0.16, 0.15))):
        tube([(x0, y0, top), (x1, y1, top)], 0.009, silver)
    # Foot ring, welded to each leg.
    zr = 0.3
    k = 1 + 0.38 * (top - zr) / (top - 0.018)
    ring(0, 0, zr, sqrt(0.16 ** 2 + 0.15 ** 2) * k, 0.009, silver)


def nesting_chair(arms=True):
    """Nesting training chair: a curved black mesh back in a moulded frame,
    a sculpted padded seat, a black tubular sled frame on casters, loop
    arms with pads."""
    seat = 0.47
    # Padded seat: a cushion lofted through rounded sections, a waterfall
    # front, on a moulded black pan.
    secs = []
    for dz, inset in ((-0.035, 0.012), (-0.03, 0.0), (0.012, 0.0), (0.026, 0.01), (0.032, 0.03), (0.034, 0.06)):
        secs.append(rrect(0.48 - 2 * inset, 0.45 - 2 * inset, 0.07 - inset * 0.6, 5, seat + dz))
    loft(secs, seat_fabric, name="Seat cushion")
    loft([rrect(0.44, 0.4, 0.05, 4, seat - 0.06), rrect(0.46, 0.42, 0.06, 4, seat - 0.035)], black_plastic, name="Seat pan")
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
        sheet(grid, 0.008, mesh_black, name="Mesh back")
        frame = [p for p in grid[0]] + [grid[i][-1] for i in range(1, 7)] + [p for p in reversed(grid[-1])] + [grid[i][0] for i in range(5, 0, -1)]
        tube([(x, y + 0.002, z) for x, y, z in frame], 0.012, black_plastic, closed=True)
        # Spine down the back to the seat.
        tube([(0, 0.01, -0.2), (0, 0.05, -0.27), (0, 0.04, -0.33)], 0.016, black_plastic, bezier=True)
    # Sled legs: front and back legs of one bent tube each side, casters.
    for s in (-1, 1):
        x = s * 0.235
        tube([(x, -0.235, 0.06), (x * 0.98, -0.17, seat - 0.06), (x * 0.98, 0.17, seat - 0.06), (x, 0.26, 0.06)], 0.013, black_plastic, bezier=False)
        for y in (-0.235, 0.26):
            caster(x, y, 0.03)
        if arms:
            tube([(x * 0.98, -0.1, seat - 0.05), (x * 1.04, -0.12, seat + 0.18), (x * 1.04, 0.16, seat + 0.2), (x * 1.0, 0.22, seat + 0.12)], 0.011, black_plastic, bezier=True)
            loft([rrect(0.05, 0.22, 0.02, 3, seat + 0.2, x * 1.04, 0.03), rrect(0.05, 0.22, 0.02, 3, seat + 0.222, x * 1.04, 0.03)], black_plastic, name="Arm pad")
    # Cross tube between the front legs, and the nesting hinge.
    tube([(-0.233, -0.2, 0.2), (0.233, -0.2, 0.2)], 0.009, black_plastic)


# Desk electronics ----------------------------------------------------------


def slim_monitor(w=0.56, h=0.33, base=True, neck=0.2):
    """A modern slim monitor centred on the origin, screen to -Y: a thin
    panel with a narrow bezel and a deeper chin, a lofted back housing.
    With base=True it stands on a neck and a low plate, the screen's centre
    `neck + h / 2` above the plate's foot (pass the stand height)."""
    panel = rrect(w, h, 0.006, 3)
    loft([[(x, 0.004, z) for x, z, _ in panel], [(x, -0.0045, z) for x, z, _ in panel]], grey_plastic, name="Monitor panel")
    # Back housing: rings stepped back from the panel (+Y).
    secs = []
    for dy, sw, sh, r in ((0.0035, 0.92, 0.9, 0.02), (0.016, 0.78, 0.74, 0.04), (0.028, 0.52, 0.5, 0.05), (0.034, 0.36, 0.34, 0.04)):
        secs.append([(x, dy, z) for x, z, _ in rrect(w * sw, h * sh, r, 4)])
    loft(secs, grey_plastic, name="Monitor back")
    # Screen glass and the chin.
    box(0, -0.0045 - 0.0005, 0.006, w - 0.016, 0.001, h - 0.03, screen_dark, 0)
    box(0, -0.005, -h / 2 + 0.008, 0.012, 0.001, 0.003, alu, 0)
    if not base:
        return
    # Neck: a lofted column back from the housing, and the base plate.
    top = 0.0
    foot = -(neck + h / 2) + 0.016
    nk = []
    for z, sw, sd, yy in ((top - 0.02, 0.07, 0.03, -0.05), (top - 0.12, 0.068, 0.028, -0.075), (foot + 0.06, 0.064, 0.026, -0.085), (foot + 0.004, 0.07, 0.03, -0.075)):
        nk.append(rrect(sw, sd, 0.01, 3, z, 0, -yy))
    loft(nk, grey_plastic, name="Monitor neck")
    loft([rrect(0.25, 0.19, 0.06, 6, foot - 0.016, 0, 0.045), rrect(0.25, 0.19, 0.06, 6, foot - 0.006, 0, 0.045),
          rrect(0.23, 0.17, 0.05, 6, foot, 0, 0.045)], grey_plastic, name="Monitor base")
    # A cable dropping out of the back to the desk.
    tube([(0.03, 0.04, -0.06), (0.05, 0.12, -0.15), (0.08, 0.16, foot - 0.012)], 0.004, rubber, bezier=True)


def keyboard():
    """Full-size keyboard with separate keycaps (main block, arrows,
    number pad) on a low wedge, keys toward -Y rows."""
    u = 0.019
    rows = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
        [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
        [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
        [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
        [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
    ]
    width = 15 * u + 0.6 * u + 4 * u
    loft([rrect(width + 0.024, 5 * u + 0.03, 0.008, 3, 0.0), rrect(width + 0.024, 5 * u + 0.03, 0.008, 3, 0.012),
          rrect(width + 0.016, 5 * u + 0.022, 0.006, 3, 0.016)], grey_plastic, name="Keyboard case")
    x0 = -width / 2
    for r, keys in enumerate(rows):
        y = (2 - r) * u  # top row furthest back (+Y)
        x = x0
        for k in keys:
            box(x + k * u / 2, y, 0.021, k * u - 0.003, u - 0.003, 0.008, keycap, 0.0015)
            x += k * u
    # Function row above, the number pad to the right.
    for c in range(13):
        box(x0 + u / 2 + c * u * 1.15, 3.2 * u, 0.0195, u - 0.004, 0.012, 0.006, keycap_light, 0.0015)
    px = x0 + 15.6 * u
    for r in range(5):
        for c in range(4):
            if r == 4 and c == 1:
                continue
            kw = 2 if (r == 4 and c == 0) else 1
            box(px + (c + kw / 2) * u - (u / 2 if kw == 2 else 0) + (u / 2 if kw == 2 else 0), (2 - r) * u, 0.021, kw * u - 0.003, u - 0.003, 0.008, keycap, 0.0015)


def mouse(x=0.0, y=0.0):
    ball(x, y, 0.014, 0.031, 0.056, 0.019, grey_plastic)
    box(x, y - 0.03, 0.0285, 0.004, 0.012, 0.004, rubber, 0.001)


# Bins ---------------------------------------------------------------------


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
    _hollow(rings_out, 1.04, bin_blue, "Recycling bin")
    # Hand holds moulded into the sides near the top, and vertical ribs.
    for s in (-1, 1):
        box(s * (w1 / 2 + 0.006), 0, h - 0.09, 0.03, 0.18, 0.035, bin_blue, 0.012)
    # Vertical ribs either side of the front panel, leaning with the taper.
    tilt = atan2((d1 - d0) / 2, h)
    for s in (-1, 1):
        box(s * 0.17, -(d0 + d1) / 4 - 0.004, h * 0.47, 0.028, 0.012, h * 0.8, bin_blue, 0.006, rot=(-tilt, 0, 0))
    # The chasing-arrows mark: three bent arrows round a triangle.
    fy = -(d0 + d1) / 4 - 0.012
    with group((0, fy, h * 0.58), rot=(0.07, 0, 0)):
        for k in range(3):
            a = k * tau / 3 + pi / 2
            b = a + tau / 3
            p0 = (0.075 * cos(a), 0, 0.075 * sin(a))
            p1 = (0.075 * cos(b), 0, 0.075 * sin(b))
            mid = (0.6 * p0[0] + 0.4 * p1[0], 0, 0.6 * p0[2] + 0.4 * p1[2])
            tube([(p0[0] * 0.8 + p1[0] * 0.2, 0, p0[2] * 0.8 + p1[2] * 0.2), mid, (p0[0] * 0.25 + p1[0] * 0.75, 0, p0[2] * 0.25 + p1[2] * 0.75)], 0.009, print_white)
            tip = (p0[0] * 0.2 + p1[0] * 0.8, p0[2] * 0.2 + p1[2] * 0.8)
            d = atan2(p1[2] - p0[2], p1[0] - p0[0])
            pts = [(tip[0] + 0.026 * cos(d), tip[1] + 0.026 * sin(d)), (tip[0] + 0.024 * cos(d + 2.2), tip[1] + 0.024 * sin(d + 2.2)),
                   (tip[0] + 0.024 * cos(d - 2.2), tip[1] + 0.024 * sin(d - 2.2))]
            mesh("Arrow head", [(x, -0.003, z) for x, z in pts] + [(x, 0.003, z) for x, z in pts], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], print_white)
        text("RECYCLE", 0, -0.002, -0.14, 0.055, print_white, "Sans-Bold")
    # Paper near the top: a few sheets and a crumpled ball.
    for k, (x, y, r) in enumerate(((-0.05, 0.02, 0.3), (0.07, -0.04, -0.5), (0.0, 0.05, 1.2))):
        box(x, y, h - 0.12 + k * 0.012, 0.215, 0.28, 0.002, copy_paper, 0, rot=(0.05 * k, 0.04, r))
    ball(0.1, 0.06, h - 0.08, 0.04, 0.035, 0.032, copy_paper)


def trash_can(r=0.2, h=0.62):
    """Round black commercial waste can with venting ribs and a rolled rim,
    a grey liner folded over the top."""
    prof = [(0, 0), (r * 0.82, 0), (r * 0.86, 0.02), (r, h), (r * 1.06, h + 0.004), (r * 1.07, h + 0.02),
            (r * 0.99, h + 0.026), (r * 0.94, h + 0.01), (r * 0.8, 0.06), (0, 0.06)]
    lathe(0, 0, 0, prof, bin_black, 40)
    for k in range(4):
        a = k * tau / 4 + pi / 4
        rr = r * 0.93
        box(rr * cos(a), rr * sin(a), h * 0.45, 0.03, 0.03, h * 0.75, bin_black, 0.01, rot=(0, 0, a))
    lathe(0, 0, h - 0.03, [(r * 1.0, 0), (r * 1.075, 0.02), (r * 1.08, 0.055), (r * 0.98, 0.06)], bin_liner, 40)


# Wall pieces --------------------------------------------------------------


def wall_clock(hour=11, minute=2, second=40):
    """School wall clock, face to -Y, its back on the wall at y = 0: a
    rounded black case, a white dial with minute ticks, numerals, tapered
    hands and a red sweep second hand."""
    R = 0.175
    case = [(0, 0), (R - 0.01, 0), (R + 0.006, -0.008), (R + 0.012, -0.03), (R + 0.008, -0.05), (R - 0.004, -0.058), (R - 0.012, -0.054), (R - 0.012, -0.045), (0, -0.045)]
    lathe(0, 0, 0, case, black_plastic, 64, rot=(-pi / 2, 0, 0))
    fy = -0.0455
    cyl(0, fy + 0.002, 0, R - 0.012, 0.004, clock_face, rot=(pi / 2, 0, 0), n=64)
    for k in range(60):
        a = k * tau / 60
        long = k % 5 == 0
        L = 0.022 if long else 0.009
        rr = R - 0.03 - L / 2
        box(rr * sin(a), fy - 0.0006, rr * cos(a), 0.006 if long else 0.0022, 0.001, L, black_plastic, 0, rot=(0, a, 0))
    for n in range(1, 13):
        a = n * tau / 12
        rr = R - 0.07
        text(str(n), rr * sin(a), fy - 0.0008, rr * cos(a), 0.034, black_plastic, "Sans-Bold")
    text("QUARTZ", 0, fy - 0.0008, -0.055, 0.011, black_plastic, "Sans-Regular")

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
    hand(ha, 0.085, 0.009, 0.018, black_plastic, fy - 0.003)
    hand(ma, 0.13, 0.007, 0.02, black_plastic, fy - 0.005)
    hand(sa, 0.14, 0.0018, 0.035, second_red, fy - 0.007)
    cyl(0, fy - 0.008, 0, 0.008, 0.005, second_red, rot=(pi / 2, 0, 0), n=16)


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
        cyl(0, 0, length / 2, 0.011, length, gilt, n=16)
        lathe(0, 0, length + 0.01, [(0, 0), (0.016, 0.0), (0.03, 0.04), (0.012, 0.08), (0, 0.1)], gilt, 24)
    # Bracket on the wall: plate and a socket.
    box(0, -0.006, 0, 0.06, 0.012, 0.14, gilt, 0.004)
    with group((0, -0.03, 0.02), rot=(angle, 0, 0)):
        cyl(0, 0, 0.04, 0.02, 0.12, gilt, n=16)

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
        m = flag_red if k % 2 == 0 else flag_white
        if (k + 1) / stripes <= canton_u + 1e-6:
            # The canton covers this stripe near the pole.
            _patch_v(cloth, u0, u1, 0.0, canton_v, flag_blue)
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
            ball(x - 0.004, y, z, 0.0025, 0.012, 0.012, flag_white, n=8)
            ball(x + 0.004, y, z, 0.0025, 0.012, 0.012, flag_white, n=8)
    # Gold fringe along the hem.
    hem = [cloth(i / 24, 1.0) for i in range(25)]
    tube([(x, y, z - 0.015) for x, y, z in hem], 0.012, fringe_gold)
    # Cord and tassel from the pole top.
    x, y, z = P(t1 + 0.02)
    tube([(x, y, z), (x + 0.03, y - 0.01, z - 0.25), (x + 0.02, y, z - 0.45)], 0.003, fringe_gold, bezier=True)
    lathe(x + 0.02, y, z - 0.52, [(0, 0), (0.012, 0.01), (0.008, 0.06), (0.003, 0.08), (0, 0.085)], fringe_gold, 12)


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
        cyl(0, -0.0062, 0.045, 0.0025, 0.001, chrome, rot=(pi / 2, 0, 0), n=8)
        cyl(0, -0.0062, -0.045, 0.0025, 0.001, chrome, rot=(pi / 2, 0, 0), n=8)


# Cloth --------------------------------------------------------------------


def puffer_jacket():
    """A quilted puffer jacket hung by its hood loop from a hook at the
    origin, its back against a surface at y = 0 and its front toward -Y:
    a lofted body that bulges between horizontal baffles, a bunched hood,
    sleeves hanging down the front in baffles of their own, a zip."""
    # Body rows: z below the hook, half width, depth.
    rows = [(0.04, 0.05, 0.04), (0.09, 0.12, 0.08), (0.14, 0.2, 0.12), (0.2, 0.23, 0.14), (0.7, 0.23, 0.15), (0.78, 0.22, 0.14), (0.8, 0.2, 0.12)]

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
            ring_.append((hw * ca * (puff if sa > 0 else 1.0), yy + 0.0, -dz))
        secs.append(ring_)
    loft(secs, nylon, name="Puffer body")
    # Zip down the front, and the hood bunched at the hook.
    tube([(0.0, -0.161 * 1.0 - 0.012, -0.22), (0.0, -0.17, -0.5), (0.0, -0.155, -0.79)], 0.004, zip_black, bezier=True)
    ball(0, -0.06, -0.06, 0.11, 0.07, 0.08, nylon)
    tube([(-0.08, -0.12, -0.14), (0, -0.15, -0.16), (0.08, -0.12, -0.14)], 0.03, nylon, bezier=True)
    # Sleeves: hanging from the shoulders down the front, baffled.
    for s in (-1, 1):
        path = [(s * 0.21, -0.1, -0.2), (s * 0.22, -0.17, -0.38), (s * 0.18, -0.2, -0.62), (s * 0.16, -0.2, -0.76)]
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
            sl.append([tuple(p[c] + r * (cos(tau * k / 14) * a2[c] + sin(tau * k / 14) * b1[c]) for c in range(3)) for k in range(14)])
        loft(sl, nylon, name="Puffer sleeve")
        x, y, z = pts[-1]
        cyl(x, y, z - 0.015, 0.045, 0.03, nylon_dark, n=14)


# The open floor, from the teacher's photos ---------------------------------


def _upholstered(x, y, z, w, d, h, m, uv, faces=("front", "top"), bevel=0.03):
    """A padded block in `m` with the woven pattern printed on the faces
    you see (front faces -Y, top faces +Z)."""
    box(x, y, z, w, d, h, m, bevel)
    if "front" in faces:
        plane((x, y - d / 2 - 0.0015, z), w - 2 * bevel, h - 2 * bevel, atlas, uv)
    if "top" in faces:
        plane((x, y, z + h / 2 + 0.0015), w - 2 * bevel, d - 2 * bevel, atlas, uv, rot=(0, 0, 0))


def _woven(x, y, z, w, d, h, m, uv, faces):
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
        plane(pos, pw - 0.03, ph - 0.03, atlas, uv, rot=rot)


def booth_bench(length=1.8, d=0.6):
    """A low-backed bench sofa like the ones round the long tables by the
    windows, seat toward -Y: upholstered all over in the red and white
    triangle weave, a grey vinyl seat cushion, a slim back about table
    height plus a hand, on four tapered silver legs."""
    uv = fabric_uv(0)
    # Legs: tapered silver posts at the corners.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (length / 2 - 0.07), sy * (d / 2 - 0.07)
            loft([[(x + 0.016 * cos(k * tau / 12), y + 0.016 * sin(k * tau / 12), 0.0) for k in range(12)],
                  [(x + 0.024 * cos(k * tau / 12), y + 0.024 * sin(k * tau / 12), 0.15) for k in range(12)]], silver, name="Bench leg")
    # The base: a woven box under the seat.
    _woven(0, -0.04, 0.27, length, d - 0.08, 0.24, fabric_red, uv, ("front", "left", "right"))
    # The seat cushion in grey vinyl, a soft crown.
    loft([rrect(length - 0.02, d - 0.2, 0.03, 4, 0.39, 0, -0.07), rrect(length - 0.02, d - 0.2, 0.04, 4, 0.44, 0, -0.07),
          rrect(length - 0.05, d - 0.23, 0.05, 4, 0.46, 0, -0.07)], seat_vinyl, name="Bench seat")
    # The back: a slim woven slab, its rear dressed too (seen from the far side).
    _woven(0, d / 2 - 0.07, 0.53, length, 0.14, 0.76, fabric_red, uv, ("front", "back", "left", "right", "top"))


def booth_table(length=1.8, d=0.75):
    """The booths' long white table on two pedestal columns with feet."""
    box(0, 0, 0.735, length, d, 0.03, laminate, 0.004)
    for s in (-1, 1):
        x = s * (length / 2 - 0.35)
        cyl(x, 0, 0.37, 0.04, 0.7, silver, n=20)
        box(x, 0, 0.02, 0.08, d - 0.1, 0.04, silver, 0.01)
        box(x, 0, 0.7, 0.06, d - 0.25, 0.03, silver, 0.008)


def square_table(w=0.9, h=0.74):
    """Square white café table on a four-star base with glides."""
    loft([rrect(w, w, 0.02, 3, h - 0.03), rrect(w, w, 0.02, 3, h)], laminate, name="Table top")
    cyl(0, 0, h / 2, 0.035, h - 0.06, silver, n=20)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        tube([(0, 0, 0.08), (0.36 * cos(a), 0.36 * sin(a), 0.03)], 0.02, silver)
        cyl(0.36 * cos(a), 0.36 * sin(a), 0.012, 0.022, 0.024, rubber, n=12)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        tube([(0, 0, h - 0.06), (0.2 * cos(a), 0.2 * sin(a), h - 0.035)], 0.012, silver)


def poly_chair(colour=None):
    """A blue polypropylene shell chair on a four-leg chrome frame with
    casters, like the ones round the café tables."""
    m = colour or poly_blue
    seat = 0.46
    path = [(-0.22, seat - 0.02), (-0.21, seat), (-0.15, seat + 0.012), (-0.03, seat + 0.006), (0.09, seat + 0.006),
            (0.17, seat + 0.02), (0.21, seat + 0.07), (0.225, seat + 0.16), (0.24, seat + 0.26), (0.26, seat + 0.36),
            (0.27, seat + 0.41), (0.272, seat + 0.43)]
    widths = [0.2, 0.22, 0.23, 0.23, 0.225, 0.215, 0.2, 0.2, 0.21, 0.215, 0.21, 0.195]
    dish = [(0.004, 0), (0.008, 0), (0.014, 0), (0.016, 0), (0.016, 0), (0.016, 0), (0.01, -0.01), (0, -0.03),
            (0, -0.04), (0, -0.045), (0, -0.045), (0, -0.04)]
    sheet(shell_grid(path, widths, dish), 0.008, m, name="Chair shell")
    top = seat - 0.012
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 0.17, sy * 0.16
            tube([(x, y, top), (x * 1.3, y * 1.35, 0.06)], 0.011, chrome)
            caster(x * 1.3, y * 1.35, 0.03)
    for (x0, y0), (x1, y1) in (((-0.17, -0.16), (0.17, -0.16)), ((-0.17, 0.16), (0.17, 0.16)),
                               ((-0.17, -0.16), (-0.17, 0.16)), ((0.17, -0.16), (0.17, 0.16))):
        tube([(x0, y0, top), (x1, y1, top)], 0.009, chrome)


def sectional(a=2.2, b=1.6):
    """A low blue sectional in an L: a run of `a` along x with its back
    at +Y and a return of `b` down the -X end, seats toward the inside of
    the L, on short black legs. Built with the outside corner at
    (-a/2, d/2)."""
    uv = fabric_uv(1)
    d, seat, back = 0.78, 0.42, 0.78
    # The long run.
    _upholstered(0, 0, seat - 0.1, a, d, 0.2, sofa_blue, uv, ("front", "top"))
    _upholstered(0, d / 2 - 0.1, (seat + back) / 2 + 0.03, a, 0.2, back - seat + 0.06, sofa_blue, uv, ("front",))
    # The return, its seats facing +X.
    rx = -a / 2 + d / 2
    with group((rx, -d / 2 - (b - d) / 2, 0), rot=(0, 0, pi / 2)):
        _upholstered(0, 0, seat - 0.1, b - d, d, 0.2, sofa_blue, uv, ("front", "top"))
        _upholstered(0, d / 2 - 0.1, (seat + back) / 2 + 0.03, b - d, 0.2, back - seat + 0.06, sofa_blue, uv, ("front",))
    # An arm at the open end of the run.
    box(a / 2 - 0.08, 0, 0.5, 0.16, d, 0.26, sofa_blue, 0.04)
    box(0, 0, 0.1, a, d, 0.12, black_plastic, 0.01)
    with group((rx, -d / 2 - (b - d) / 2, 0), rot=(0, 0, -pi / 2)):
        box(0, 0, 0.1, b - d, d, 0.12, black_plastic, 0.01)
    for x, y in ((-a / 2 + 0.06, d / 2 - 0.06), (a / 2 - 0.06, d / 2 - 0.06), (a / 2 - 0.06, -d / 2 + 0.06),
                 (-a / 2 + 0.06, -b + d / 2 + 0.06), (-a / 2 + d - 0.06, -b + d / 2 + 0.06)):
        cyl(x, y, 0.02, 0.02, 0.04, black_plastic, n=10)


def face_out_shelf(w=1.6, h=1.05, d=0.36, keys=("lighthouse", "winter", "moons", "field", "signal")):
    """A low honey-oak display with sloped face-out shelves on its front,
    the books' covers to the room, a flat top for a sign."""
    import random

    rng = random.Random(int(w * 100) + len(keys))
    for s in (-1, 1):
        box(s * (w / 2 - 0.01), 0, h / 2, 0.02, d, h, honey, 0.003)
    box(0, d / 2 - 0.01, h / 2, w, 0.02, h, honey, 0.002)
    box(0, 0, h - 0.012, w + 0.02, d + 0.01, 0.024, honey, 0.004)
    box(0, 0, 0.04, w - 0.04, d, 0.08, honey, 0.003)
    for k, z in enumerate((0.1, 0.42, 0.74)):
        # A shelf with a lip; books lean back on the sloped back.
        box(0, 0.0, z, w - 0.04, d - 0.04, 0.018, honey, 0.003)
        box(0, -d / 2 + 0.02, z + 0.03, w - 0.04, 0.012, 0.045, honey, 0.003)
        n = max(2, int((w - 0.06) / 0.27))
        for i in range(n):
            x = -w / 2 + 0.03 + (i + 0.5) * (w - 0.06) / n
            key = keys[rng.randrange(len(keys))]
            bw, bh = 0.2, 0.27
            with group((x, -d / 2 + 0.06, z + 0.01), rot=(-0.18, 0, rng.uniform(-0.04, 0.04))):
                box(0, 0.012, bh / 2, bw, 0.024, bh, black_plastic, 0.002)
                plane((0, -0.0005, bh / 2), bw - 0.004, bh - 0.004, atlas, cover_uv(key))
                box(0, 0.026, bh / 2 - 0.003, bw - 0.008, 0.004, bh - 0.008, page_edges, 0)


def cube_table(s=0.62):
    """An oak cube coffee table."""
    box(0, 0, s * 0.35, s, s, s * 0.7, honey, 0.008)


def _sweep(path, heights, th, z0, m, name):
    """Sweep a slab th thick, from z0 up to heights[i] at path[i], along a
    plan path; its top edge fully rounded. Used for wrap-round chair shells."""
    rings = []
    n = len(path)
    for i, ((x, y), top) in enumerate(zip(path, heights)):
        ax, ay = path[max(i - 1, 0)]
        bx, by = path[min(i + 1, n - 1)]
        tx, ty = bx - ax, by - ay
        L = sqrt(tx * tx + ty * ty) or 1.0
        nx, ny = ty / L, -tx / L
        h = top - z0
        sec = rrect(th, h, th / 2 - 0.002, 5, 0, 0, z0 + h / 2)
        rings.append([(x + a * nx, y + a * ny, b) for a, b, _ in sec])
    loft(rings, m, name=name)


def lounge_chair():
    """A small navy tub chair, seat toward -Y, like the ones by the east
    windows: one thin wrap-round shell for back and arms, rounded on top,
    falling from shoulder height at the back to low arms at the front; a
    soft crowned seat cushion in the blue weave; four slim tapered legs."""
    uv = fabric_uv(1)
    w, d, th = 0.72, 0.7, 0.075
    hw, hd, R = w / 2 - th / 2, d / 2 - th / 2, 0.24
    path, tops = [], []

    def add(x, y, t):
        path.append((x, y))
        tops.append(t)

    arm, back = 0.6, 0.76
    for k in range(5):
        add(-hw, -hd + 0.03 + k * (hd - R + hd - 0.03) / 5, arm - 0.02 + 0.02 * k / 5)
    for k in range(9):
        a = pi - (pi / 2) * k / 8
        add(-hw + R + R * cos(a), hd - R + R * sin(a), arm + (back - arm) * (0.5 - 0.5 * cos(pi * k / 8)))
    for k in range(1, 4):
        add(-hw + R + (2 * (hw - R)) * k / 4, hd, back + 0.015 * sin(pi * k / 4))
    for k in range(9):
        a = pi / 2 - (pi / 2) * k / 8
        add(hw - R + R * cos(a), hd - R + R * sin(a), back - (back - arm) * (0.5 - 0.5 * cos(pi * k / 8)))
    for k in range(1, 6):
        add(hw, hd - R - k * (hd - R + hd - 0.03) / 5, arm - 0.02 * k / 5)
    _sweep(path, tops, th, 0.17, sofa_blue, "Chair shell")
    # The seat deck under the cushion, inside the shell, rounded at the back.
    loft([rrect(w - 0.02, d - 0.02, 0.2, 6, 0.17), rrect(w - 0.02, d - 0.02, 0.2, 6, 0.33)], sofa_blue, name="Chair deck")
    # A soft crowned cushion: wider at its waist, domed on top.
    cw, cd = w - 2 * th - 0.01, d - th - 0.06
    loft([rrect(cw - 0.02, cd - 0.02, 0.1, 6, 0.33, 0, -0.03), rrect(cw, cd, 0.11, 6, 0.38, 0, -0.03),
          rrect(cw - 0.02, cd - 0.02, 0.1, 6, 0.425, 0, -0.03), rrect(cw - 0.1, cd - 0.1, 0.07, 6, 0.44, 0, -0.03)],
         sofa_blue, name="Chair cushion")
    plane((0, -0.03, 0.4405), cw - 0.12, cd - 0.12, atlas, uv, rot=(0, 0, 0))
    # A loose back cushion leaning on the shell.
    with group((0, hd - th / 2 - 0.07, 0.55), rot=(-0.18, 0, 0)):
        loft([rrect(cw - 0.06, 0.06, 0.03, 5, -0.17), rrect(cw - 0.02, 0.11, 0.05, 5, -0.12), rrect(cw - 0.02, 0.12, 0.055, 5, 0.0),
              rrect(cw - 0.02, 0.11, 0.05, 5, 0.12), rrect(cw - 0.08, 0.06, 0.03, 5, 0.17)], sofa_blue, name="Chair back cushion")
        plane((0, -0.0605, 0), cw - 0.12, 0.26, atlas, uv)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (w / 2 - 0.09), sy * (d / 2 - 0.09)
            loft([[(x + 0.011 * cos(k * tau / 10), y + 0.011 * sin(k * tau / 10), 0.0) for k in range(10)],
                  [(x + 0.017 * cos(k * tau / 10), y + 0.017 * sin(k * tau / 10), 0.175) for k in range(10)]], silver, name="Chair leg")


def round_table(dia=1.2, h=0.74):
    """A round white conference table on a silver disc pedestal."""
    r = dia / 2
    loft([[(r * cos(k * tau / 40), r * sin(k * tau / 40), h - 0.03) for k in range(40)],
          [(r * cos(k * tau / 40), r * sin(k * tau / 40), h) for k in range(40)]], laminate, name="Table top")
    cyl(0, 0, h / 2, 0.05, h - 0.04, silver, n=24)
    lathe(0, 0, 0, [(0.0, 0.0), (0.32, 0.0), (0.32, 0.012), (0.2, 0.03), (0.06, 0.045)], silver, 32)
    cyl(0, 0, h - 0.045, 0.2, 0.02, silver, n=24)


def conference_table(w=3.0, d=1.1, h=0.74):
    """A long boat-ended conference table, white top with a grey edge, on
    two silver panel legs joined by a beam, a power box in the middle."""
    loft([rrect(w, d, d * 0.35, 8, h - 0.032), rrect(w, d, d * 0.35, 8, h - 0.004)], frame_grey, name="Table edge")
    loft([rrect(w - 0.006, d - 0.006, d * 0.35 - 0.003, 8, h - 0.004), rrect(w - 0.008, d - 0.008, d * 0.35 - 0.004, 8, h)], laminate, name="Table top")
    for s in (-1, 1):
        box(s * (w / 2 - 0.45), 0, (h - 0.03) / 2, 0.06, d * 0.6, h - 0.03, silver, 0.01)
        box(s * (w / 2 - 0.45), 0, 0.015, 0.09, d * 0.7, 0.03, silver, 0.008)
    box(0, 0, h - 0.18, w - 0.9, 0.08, 0.06, silver, 0.008)
    box(0, 0, h + 0.002, 0.28, 0.12, 0.006, alu, 0.002)


def base_cabinets(w, d=0.6, h=0.9, top=None):
    """A run of white laminate base cabinets with a countertop and steel
    bar pulls, doors every 0.45 m or so, front toward -Y."""
    n = max(1, round(w / 0.45))
    dw = w / n
    box(0, 0.01, 0.05, w - 0.02, d - 0.08, 0.1, black_plastic, 0.004)
    box(0, 0.02, (h - 0.04) / 2 + 0.05, w, d - 0.04, h - 0.14, laminate, 0.004)
    for i in range(n):
        x = -w / 2 + (i + 0.5) * dw
        box(x, -d / 2 + 0.019, 0.5, dw - 0.006, 0.018, h - 0.2, laminate, 0.003)
        box(x + (dw / 2 - 0.06) * (1 if i % 2 else -1), -d / 2 + 0.005, 0.72, 0.012, 0.02, 0.14, alu, 0.003)
    box(0, 0, h - 0.015, w + 0.02, d + 0.02, 0.03, top or frame_grey, 0.004)


def wall_cabinets(w, d=0.33, h=0.7):
    """Hanging cabinets, front toward -Y, hung from their top at z = 0."""
    n = max(1, round(w / 0.45))
    dw = w / n
    box(0, 0, -h / 2, w, d - 0.02, h, laminate, 0.004)
    for i in range(n):
        x = -w / 2 + (i + 0.5) * dw
        box(x, -d / 2 + 0.004, -h / 2, dw - 0.006, 0.018, h - 0.01, laminate, 0.003)
        box(x + (dw / 2 - 0.06) * (1 if i % 2 else -1), -d / 2 - 0.01, -h + 0.12, 0.012, 0.02, 0.14, alu, 0.003)


def oval_table(w=1.3, d=0.6, h=0.42):
    """A low oval coffee table between the lounge chairs: a white
    laminate racetrack top with a dark edge band on a black plinth."""
    r = d / 2 - 0.001
    loft([rrect(w, d, r, 10, h - 0.035), rrect(w, d, r, 10, h - 0.005)], black_plastic, name="Oval table edge")
    loft([rrect(w - 0.01, d - 0.01, r - 0.005, 10, h - 0.005), rrect(w - 0.012, d - 0.012, r - 0.006, 10, h)], laminate, name="Oval table top")
    loft([rrect(w * 0.6, d * 0.45, d * 0.2, 6, 0.0), rrect(w * 0.6, d * 0.45, d * 0.2, 6, h - 0.035)], black_plastic, name="Oval table plinth")


def high_back_chair():
    """A tall navy privacy lounge chair, seat toward -Y: a moulded shell
    whose back and wings rise well above a seated head, a grey patterned
    seat and back cushion inside, on a black four-star swivel base."""
    uv = fabric_uv(1)
    w, d, top = 0.78, 0.78, 1.32
    # The shell: back slab and two wings, rounded, in navy felt.
    box(0, d / 2 - 0.06, top / 2 + 0.06, w, 0.12, top - 0.12, sofa_blue, 0.05)
    for s in (-1, 1):
        loft([[(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d - 0.1, 0.04, 4, 0.24, 0, 0.03)],
              [(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d - 0.1, 0.04, 4, 0.66, 0, 0.03)],
              [(s * (w / 2 - 0.05) + x, y, z) for x, y, z in rrect(0.1, d * 0.55, 0.04, 4, top - 0.02, 0, d * 0.2)]],
             sofa_blue, name="Chair wing")
    box(0, 0.0, 0.2, w, d - 0.04, 0.12, sofa_blue, 0.03)
    # Cushions in the grey weave.
    _woven(0, -0.03, 0.33, w - 0.2, d - 0.18, 0.14, sofa_blue, uv, ("front", "top"))
    with group((0, d / 2 - 0.16, 0.72), rot=(-0.1, 0, 0)):
        _woven(0, 0, 0, w - 0.2, 0.1, 0.7, sofa_blue, uv, ("front",))
    # Swivel base.
    cyl(0, 0, 0.09, 0.03, 0.12, black_plastic, n=16)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        tube([(0, 0, 0.04), (0.3 * cos(a), 0.3 * sin(a), 0.015)], 0.018, black_plastic)


def ream_shelf(w=0.9, h=1.1, d=0.42):
    """A low honey-oak shelf beside the copier, stacked with reams of copy
    paper in their wrappers, a box of toner on the top."""
    for s in (-1, 1):
        box(s * (w / 2 - 0.01), 0, h / 2, 0.02, d, h, honey, 0.003)
    box(0, d / 2 - 0.01, h / 2, w, 0.02, h, honey, 0.002)
    for z in (0.05, 0.4, 0.75, h - 0.012):
        box(0, 0, z, w, d, 0.024 if z > 1 else 0.02, honey, 0.003)
    import random

    rng = random.Random(53)
    for z in (0.06, 0.41, 0.76):
        for i in range(3):
            n = rng.randint(3, 6) if z < 0.7 else rng.randint(1, 4)
            for k in range(n):
                x = -w / 2 + 0.16 + i * 0.29 + rng.uniform(-0.01, 0.01)
                zz = z + 0.01 + 0.055 * k
                if zz > z + 0.32:
                    break
                box(x, 0.0, zz + 0.0275, 0.28, 0.215, 0.054, ream_wrap, 0.004, rot=(0, 0, rng.uniform(-0.03, 0.03)))
                box(x, -0.109, zz + 0.0275, 0.1, 0.002, 0.05, ream_band, 0)
    box(0.1, 0.0, h + 0.08, 0.5, 0.3, 0.14, toner_box, 0.004)
