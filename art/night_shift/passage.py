"""The walkable cable gallery and its street exit, beyond the office."""

from random import Random

from room import trim
from studio import (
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
    front,
    gold,
    green,
    group,
    ink,
    iron,
    item,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    opalescent,
    paper,
    pi,
    plaster,
    ring,
    sin,
    tau,
    text,
    tube,
    up_close,
    wallpaper,
)
from wooden import (
    GOUDY,
    TYPED,
    mahogany,
    mahogany_dark,
    panel,
    panel_dark,
    parquet,
    parquet_dark,
    parquet_pale,
    rail,
)


# Routine office business, deliberately free of anything that reads as a clue.
NOTICES = [
    ["ALL STAFF TO SIGN", "THE BOOK BY 8 A.M.", "", "LATE ARRIVALS WILL", "BE DOCKED ONE HOUR.", "", "-- THE DIRECTOR"],
    ["LAMPS OUT BY TEN.", "NO NAKED FLAME", "IN THE RECORDS", "ROOM AT ANY HOUR.", "", "SMOKING ON THE", "QUAY ONLY."],
    ["TIDE TABLES FOR", "NOVEMBER ARE UP", "ON THE QUAY.", "", "PILOTS REPORT TO", "THE WATCH OFFICE", "BEFORE SAILING."],
    ["CABLE RATES RISE", "ON 1ST DECEMBER.", "", "ENTER EVERY WIRE", "IN THE DAY BOOK", "WITH TIME SENT."],
    ["THE INSTRUMENT", "IS NOT TO BE LEFT", "UNATTENDED.", "", "FAULTS TO THE", "DUTY CLERK."],
    ["LONDON OFFICE", "CLOSES AT NOON", "ON SATURDAYS.", "", "URGENT TRAFFIC", "BY WAY OF THE", "NIGHT DESK."],
]


def board_lamp(z, length, reach=0.29):
    """A bronze strip lamp on two arms, over a board."""
    # In a piece that casts no shadow: the lamp throws its light, not a bar
    # of dark across the wall it hangs on.
    with item("lettering"):
        cyl(0, -reach, z, 0.026, length, bronze, (0, pi / 2, 0))
        # Two striplights end to end in the open side, between rolled lips.
        for side in (-1, 1):
            bar((-length / 2 + 0.004, -reach + side * 0.0185, z - 0.0195), (length / 2 - 0.004, -reach + side * 0.0185, z - 0.0195), 0.0036, bronze)
            cyl(side * length * 0.236, -reach, z - 0.0215, 0.0105, length * 0.41, opalescent, (0, pi / 2, 0), n=16)
            cyl(side * length * 0.46, -reach, z - 0.0215, 0.0122, length * 0.04, aged, (0, pi / 2, 0), n=16)
        cyl(0, -reach, z - 0.0215, 0.0122, length * 0.062, aged, (0, pi / 2, 0), n=16)
        for side in (-1, 1):
            x = side * length * 0.36
            cyl(x, -0.004, z - 0.09, 0.024, 0.008, aged, front, n=20)
            bar((x, -0.004, z - 0.09), (x, -reach, z), 0.0075, aged)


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
    with item("lettering"):
        box(0, -0.286, 2.4365, 1.08, 0.026, 0.014, opalescent, 0.004)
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


# The corridor runs from the office wall (y = 3.30) to the quay screen. Both
# sides share these pilasters, so the ceiling beams cross square and every
# board hangs in the middle of a bay.
NEAR, FAR = 3.3, 10.13
PILASTERS = [3.6, 5.68, 8.06, 9.95]
LAMPS = [4.64, 6.87, 9.0]
varnish_paper = material("Chart parchment", "d9c89f", 0.5, speckle=24)
land = material("Chart parchment, land", "b39a68", 0.55, speckle=20)
sea_ink = material("Chart ink", "3b3a2c", 0.6)
graticule = material("Chart graticule", "b3a47c", 0.55)
light_ink = material("Chart light", "8d3b22", 0.5)
fine_ink = material("Chart ink, fine", "575140", 0.6)
shallows = material("Chart parchment, shoal", "c3bd94", 0.5, speckle=24)
crease = material("Chart crease", "c4b288", 0.6)
painted_out = material("Painted out", "3a2114", 0.75)
runner_red = material("Haircord felt", "5e1d1a", 0.86)
runner_gold = material("Runner border felt", "a8834a", 0.8)

# The lights on the pilot chart, in the units of the chart the game opens.
CHART_LIGHTS = [
    ("LINNET", 196, 74), ("CROWN", 380, 74), ("SABLE", 104, 233), ("GRAVES", 288, 233),
    ("RED HOOK", 472, 233), ("WICK", 196, 392), ("CORMORANT", 380, 392),
]


def bezier(start, *curves):
    """Points along a run of quadratic curves, in chart units."""
    pts = [start]
    for (cx, cy), (x, y) in curves:
        ax, ay = pts[-1]
        for i in range(1, 11):
            t = i / 10
            pts.append(((1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * y))
    return pts


# Each shoreline, and the corners of the sheet that close it.
COASTS = [
    (bezier((103, 0), ((133, 40), (64, 91)), ((-5, 142), (51, 172)), ((19, 162), (0, 202))), [(0, 0)]),
    ([(461, 0), *bezier((466, 41), ((420, 67), (485, 77)), ((550, 87), (576, 157)))], [(576, 0)]),
    (bezier((0, 326), ((67, 302), (67, 354)), ((67, 406), (152, 427)), ((176, 429), (188, 475))), [(0, 475)]),
    (bezier((576, 285), ((491, 331), (519, 353)), ((547, 375), (507, 401)), ((445, 384), (431, 475))), [(576, 475)]),
]


def fan(name, pts, y, m):
    """A flat printed shape facing -Y."""
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector

    flat = [Vector((x, z, 0)) for x, z in pts]
    tris = tessellate_polygon([flat])
    faces = []
    for a, b, c in tris:
        cross = (flat[b] - flat[a]).cross(flat[c] - flat[a]).z
        faces.append((a, b, c) if cross > 0 else (a, c, b))
    return mesh(name, [(x, y, z) for x, z in pts], faces, m)


def ruled(a, b, y, w, m):
    """An inked line between two points of a sheet facing -Y."""
    (x0, z0), (x1, z1) = a, b
    dx, dz = x1 - x0, z1 - z0
    k = w / 2 / max(1e-6, (dx * dx + dz * dz) ** 0.5)
    nx, nz = -dz * k, dx * k
    return mesh(
        "Ruled line",
        [(x0 - nx, y, z0 - nz), (x1 - nx, y, z1 - nz), (x1 + nx, y, z1 + nz), (x0 + nx, y, z0 + nz)],
        [(0, 1, 2, 3)],
        m,
    )


def inside(p, ring_):
    x, y = p
    hit = False
    for (x0, y0), (x1, y1) in zip(ring_, [*ring_[1:], ring_[0]]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            hit = not hit
    return hit


def off_shore(p):
    """Distance to the nearest coast in chart units, negative on land."""
    x, y = p
    best = 1e9
    for shore, ends in COASTS:
        for (x0, y0), (x1, y1) in zip(shore, shore[1:]):
            dx, dy = x1 - x0, y1 - y0
            t = max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / max(1e-9, dx * dx + dy * dy)))
            best = min(best, ((x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2) ** 0.5)
        if inside(p, [*shore, *ends]):
            return -best
    return best


# Sandbanks in the fairway: middle, half length and breadth, slope, name.
BANKS = [
    (242, 150, 52, 13, 0.35, "Mouse Sand"), (352, 158, 34, 9, -0.2, None), (240, 315, 48, 12, -0.3, "Long Sand"),
    (398, 316, 40, 11, 0.4, "Middle Ground"), (300, 440, 44, 10, 0.1, None), (290, 30, 36, 9, -0.1, None),
]


def bank(cx, cy, a, b, slope, k=1.0, n=40):
    return [(cx + k * a * cos(tau * i / n) * cos(slope) - k * b * sin(tau * i / n) * sin(slope),
             cy + k * a * cos(tau * i / n) * sin(slope) + k * b * sin(tau * i / n) * cos(slope)) for i in range(n)]


def survey(spot, y):
    """What the surveyors put on the sheet: shoal water, fathom lines,
    soundings, the hachured shore and a scale border."""
    dice = Random(1931)
    sheet = lambda p: 3 < p[0] < 573 and 3 < p[1] < 472
    labels = [(px, py + 24, 14 + 4.6 * len(name)) for name, px, py in CHART_LIGHTS]
    clear = lambda p: all((p[0] - px) ** 2 + (p[1] - py) ** 2 > 27**2 for _, px, py in CHART_LIGHTS) and all(
        abs(p[0] - lx) > half or abs(p[1] - ly) > 13 for lx, ly, half in labels)

    def dotted(path, dash, w, m):
        """Short strokes along a line, left out where something is written."""
        for a, b in zip(path, path[1:]):
            span = ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5
            n = max(1, round(span / dash))
            for i in range(n):
                p, q = [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in (i + 0.2, i + 0.72)]
                if sheet(p) and sheet(q) and clear(p):
                    ruled(spot(*p), spot(*q), y - 0.0005, w, m)

    for shore, ends in COASTS:
        # Normals point off the land, smoothed along the shore.
        steps = []
        for i, (px, py) in enumerate(shore):
            (ax, ay), (bx, by) = shore[max(0, i - 2)], shore[min(len(shore) - 1, i + 2)]
            nx, ny = by - ay, ax - bx
            k = (nx * nx + ny * ny) ** 0.5
            nx, ny = nx / k, ny / k
            if off_shore((px + 3 * nx, py + 3 * ny)) < 0:
                nx, ny = -nx, -ny
            steps.append((px, py, nx, ny))
        hold = lambda p: (max(0, min(576, p[0])), max(0, min(475, p[1])))
        lines = {d: [hold((px + nx * d, py + ny * d)) for px, py, nx, ny in steps] for d in (13, 24)}
        for i in range(len(shore) - 1):
            quad = [shore[i], shore[i + 1], lines[13][i + 1], lines[13][i]]
            pts = [spot(*p) for p in quad]
            faces = []
            for a, b, c in ((0, 1, 2), (0, 2, 3)):
                (ax, az), (bx, bz), (cx, cz) = pts[a], pts[b], pts[c]
                turn = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
                if abs(turn) > 1e-7:
                    faces.append((a, b, c) if turn > 0 else (a, c, b))
            if faces:
                mesh("Shoal water", [(x, y - 0.0001, z) for x, z in pts], faces, shallows)
        dotted(lines[13], 3.2, 0.0016, fine_ink)
        dotted(lines[24], 6.5, 0.0013, fine_ink)
        # Hachures fall away from the shore on the land side.
        for (px, py, nx, ny), (qx, qy, _, _) in zip(steps, steps[1:]):
            n = max(1, round(((qx - px) ** 2 + (qy - py) ** 2) ** 0.5 / 3.4))
            for i in range(n):
                a = (px + (qx - px) * i / n, py + (qy - py) * i / n)
                d = dice.uniform(4, 8.5)
                b = (a[0] - nx * d, a[1] - ny * d)
                if sheet(a) and sheet(b):
                    ruled(spot(*a), spot(*b), y - 0.0003, 0.0011, fine_ink)
    for cx, cy, a, b, slope, name in BANKS:
        fan("Shoal water", [spot(*p) for p in bank(cx, cy, a, b, slope)], y - 0.0001, shallows)
        for k, dash, w in ((1.0, 3.2, 0.0016), (1.5, 6.5, 0.0013)):
            loop = bank(cx, cy, a, b, slope, k)
            dotted([*loop, loop[0]], dash, w, fine_ink)
        if name:
            x, z = spot(cx, cy)
            text(name, x, y - 0.0008, z, 0.021, sea_ink, GOUDY, (pi / 2, slope, 0), spacing=1.15)
    # Soundings in fathoms, deeper toward the fairway, shoal over the banks.
    for gy in range(17, 470, 25):
        for gx in range(14 + (gy * 7) % 17, 570, 29):
            p = (gx + dice.uniform(-6, 6), gy + dice.uniform(-6, 6))
            d = off_shore(p)
            if d < 6 or not clear(p) or not (9 < p[0] < 567 and 9 < p[1] < 466):
                continue
            near = min(((p[0] - cx) ** 2 + (1.6 * (p[1] - cy)) ** 2) ** 0.5 / a for cx, cy, a, *_ in BANKS)
            if near < 1.0:
                continue
            depth = min(1 + d / 9, 1 + 7 * (near - 0.9)) * dice.uniform(0.85, 1.15)
            whole = max(1, round(depth))
            x, z = spot(*p)
            text(str(whole), x, y - 0.0006, z, 0.022, fine_ink, GOUDY)
            if whole < 5 and dice.random() < 0.45:
                text(dice.choice("1234"), x + 0.0095, y - 0.0006, z - 0.007, 0.012, fine_ink, GOUDY)
    for name, px, py, size in [("Saltmarsh", 28, 60, 0.019), ("Sea Wall", 44, 412, 0.019), ("The Warren", 528, 44, 0.019), ("Coastguard", 541, 350, 0.017)]:
        x, z = spot(px, py)
        text(name, x, y - 0.0006, z, size, sea_ink, GOUDY)
    # The scale border: minutes of arc, black and white by turns.
    for across, count in ((True, 32), (False, 26)):
        span = 576 if across else 475
        for i in range(count):
            a, b = span * i / count, span * (i + 1) / count
            for edge, out in ((0, -4), (475 if across else 576, 4)):
                e = edge + out
                p, q = ((a, e), (b, e)) if across else ((e, a), (e, b))
                if i % 2:
                    ruled(spot(*p), spot(*q), y - 0.0004, 0.0062, sea_ink)
    corners = [spot(-7, -7), spot(583, -7), spot(583, 482), spot(-7, 482)]
    for a, b in zip(corners, [*corners[1:], corners[0]]):
        ruled(a, b, y - 0.0004, 0.0018, sea_ink)


def pilot_chart():
    """The estuary chart the game opens, hung as a varnished wall sheet."""
    box(0, -0.037, 1.769, 1.817, 0.076, 1.296, panel_dark, 0.011)
    trim(0, -0.084, 1.769, 1.75, 1.238, 0.035, 0.027, brass)
    paper_y = -0.0772
    box(0, -0.0761, 1.769, 1.685, 0.002, 1.17, varnish_paper, 0)
    scale = 1.06 / 475
    left, top = 0.822 - 576 * scale, 1.769 + 0.53

    def spot(x, y):
        return left + x * scale, top - y * scale

    y = paper_y - 0.0004
    # It spent years folded in a chart drawer before anyone framed it.
    for x in (-0.42, 0.0, 0.42):
        ruled((x, 1.189), (x, 2.349), y, 0.0022, crease)
    ruled((-0.84, 1.769), (0.84, 1.769), y, 0.0022, crease)
    for shore, ends in COASTS:
        fan("Coast", [spot(*p) for p in [*shore, *ends]], y - 0.0001, land)
    survey(spot, y - 0.0001)
    # Soundings grid, then the coastlines with an inner shade line.
    for i in range(1, 11):
        if i * 54 < 576:
            ruled(spot(i * 54, 0), spot(i * 54, 475), y - 0.0004, 0.0022, graticule)
        if i * 54 < 475:
            ruled(spot(0, i * 54), spot(576, i * 54), y - 0.0004, 0.0022, graticule)
    for shore, _ in COASTS:
        for a, b in zip(shore, shore[1:]):
            ruled(spot(*a), spot(*b), y - 0.0003, 0.0032, sea_ink)
    corners = [spot(0, 0), spot(576, 0), spot(576, 475), spot(0, 475)]
    for a, b in zip(corners, [*corners[1:], corners[0]]):
        ruled(a, b, y - 0.0004, 0.004, sea_ink)
    for name, px, py in CHART_LIGHTS:
        x, z = spot(px, py)
        ring(x, y - 0.0004, z, 0.0245, 0.0016, sea_ink, front, n=32)
        cyl(x, y - 0.0006, z, 0.0085, 0.0008, light_ink, front, n=16)
        # The magenta flare that marks a light on a pilot's chart.
        mesh("Flare", [(x + 0.006, y - 0.0007, z + 0.006), (x + 0.044, y - 0.0007, z + 0.03), (x + 0.03, y - 0.0007, z + 0.044)],
             [(0, 1, 2)], light_ink)
        text(name, x, y - 0.0008, z - 0.05, 0.034, sea_ink, GOUDY, spacing=1.12)
    # Title block and compass on the margin.
    mid = (left - 0.83) / 2 - 0.004
    for label, z, size, m in [
        ("LOWER", 2.215, 0.058, sea_ink),
        ("ESTUARY", 2.15, 0.058, sea_ink),
        ("Pilotage & Lights", 2.085, 0.032, light_ink),
        ("SURVEYED 1931", 1.42, 0.021, sea_ink),
        ("BEARINGS ARE TRUE", 1.385, 0.021, sea_ink),
        ("FROM LIGHT TO LIGHT", 1.355, 0.021, sea_ink),
        ("LONDON PILOTAGE OFFICE", 1.262, 0.0165, sea_ink),
    ]:
        text(label, mid, y, z, size, m, GOUDY, spacing=1.06)
    for z in (2.045, 1.455, 1.3):
        ruled((mid - 0.12, z), (mid + 0.12, z), y, 0.0016, sea_ink)
    cz = 1.755
    for r, w in ((0.118, 0.0016), (0.104, 0.0008), (0.05, 0.0008)):
        ring(mid, y, cz, r, w, sea_ink, front, n=48)
    for k in range(12):
        a = tau * k / 12
        ruled((mid + 0.104 * sin(a), cz + 0.104 * cos(a)), (mid + (0.09 if k % 3 else 0.08) * sin(a), cz + (0.09 if k % 3 else 0.08) * cos(a)),
              y, 0.0016, sea_ink)
    for k in range(8):
        a = tau * k / 8
        d = 0.097 if k % 2 == 0 else 0.06
        for s, m in ((-1, sea_ink), (1, land)):
            tip = (mid + d * sin(a), cz + d * cos(a))
            wing = (mid + 0.02 * sin(a + s * pi / 8), cz + 0.02 * cos(a + s * pi / 8))
            pts = [(mid, y - 0.0003, cz), (wing[0], y - 0.0003, wing[1]), (tip[0], y - 0.0003, tip[1])]
            mesh("Compass point", pts, [(0, 1, 2) if s > 0 else (0, 2, 1)], m)
    text("N", mid, y, cz + 0.142, 0.036, light_ink, GOUDY)
    # The name board hangs from the bottom rail, clear of the sheet's margin.
    box(0, -0.108, 1.124, 0.803, 0.036, 0.105, panel_dark, 0.004)
    trim(0, -0.127, 1.124, 0.77, 0.076, 0.004, 0.003, aged)
    text("PILOTAGE   /   LIGHTS", 0, -0.1272, 1.122, 0.06, leaf, GOUDY, spacing=1.14)
    board_lamp(2.47, 1.0)
    light((0, -0.284, 2.436), 7.5, "ffd9a1", 1.173, (0, 0, 1.626), 0.076)


MASTERS = [
    ("ARGOSY", "Jno. Penhallow", "1869"),
    ("HALCYON", "Wm. Teague", "1877"),
    ("MERIDIAN", "R. S. Orme", "1884"),
    ("ARGOSY", "Thos. Kerrow", "1896"),
    ("HALCYON", "E. Vane", "1908"),
    ("CALLIOPE", "D. Rhys Morgan", "1919"),
    ("MERIDIAN", "A. J. Sallow", "1927"),
    ("ARGOSY", None, "1936"),
]


def masters_board():
    """Gilt on dark oak: the masters of the line. Someone has painted out the
    last name with the wrong brown."""
    box(0, -0.034, 1.739, 1.36, 0.069, 1.16, panel_dark, 0.012)
    trim(0, -0.075, 1.739, 1.3, 1.1, 0.034, 0.03, panel)
    trim(0, -0.074, 1.739, 1.226, 1.026, 0.006, 0.006, leaf)
    # A scrolled head over the title.
    for s in (-1, 1):
        rail([(s * 0.66, -0.045, 2.32), (s * 0.4, -0.045, 2.345), (s * 0.2, -0.045, 2.41), (s * 0.075, -0.045, 2.425), (s * 0.06, -0.045, 2.375)],
             0.021, panel_dark, bezier=True)
    box(0, -0.045, 2.345, 0.074, 0.06, 0.07, panel_dark, 0.006)
    ball(0, -0.05, 2.41, 0.03, 0.026, 0.03, leaf)
    y = -0.0695
    text("Masters of the Line", 0, y, 2.165, 0.098, leaf, GOUDY)
    ruled((-0.2, 2.095), (0.2, 2.095), y, 0.003, leaf)
    cyl(0, y, 2.095, 0.011, 0.002, leaf, front, n=4)
    for i, (ship, name, year) in enumerate(MASTERS):
        z = 2.03 - i * 0.0935
        text(ship, -0.55, y, z, 0.056, leaf, GOUDY, spacing=1.08, align="LEFT")
        text(year, 0.48, y, z, 0.056, leaf, GOUDY, spacing=1.04)
        if name:
            text(name, 0.04, y, z, 0.056, leaf, GOUDY, spacing=1.02)
        else:
            # Two passes of a wide brush, not square to the board.
            for dx, dz, w, h, a in ((-0.05, 0.004, 0.36, 0.05, 0.02), (0.06, -0.006, 0.33, 0.044, -0.015)):
                box(0.04 + dx, y - 0.0003, z + dz, w, 0.0012, h, painted_out, 0, (0, a, 0))
        if i < len(MASTERS) - 1:
            ruled((-0.55, z - 0.047), (0.55, z - 0.047), y, 0.0009, aged)
    board_lamp(2.53, 0.85)
    light((0, -0.29, 2.496), 5.5, "ffd9a1", 0.8, (0, 0, 1.6), 0.07)


def notice_board(name, sheets):
    """Baize behind a glazing bead, with typed sheets on drawing pins."""
    box(0, -0.039, 1.789, 1.202, 0.085, 1.202, panel_dark, 0.008)
    box(0, -0.085, 1.789, 1.15, 0.01, 1.15, green)
    trim(0, -0.094, 1.789, 1.16, 1.16, 0.016, 0.019, brass)
    text(name, 0, -0.0905, 2.235, 0.084, leaf, GOUDY, spacing=1.2)
    for k in (-1, 0, 1):
        # Each sheet hangs a little out of true, its foot lifting off the baize.
        with group((k * 0.36, -0.0925, 1.8 + 0.08 * cos(k * 7)), rot=(0.018, 0.045 * k + 0.012, 0)):
            m = linen if k else paper
            curl, faces = [], []
            for i in range(9):
                z = 0.14 - 0.48 * i / 8
                lift = 0.0145 * max(0, (i - 4) / 4) ** 2
                # One corner has curled forward in the draught from the quay.
                ear = 0.03 * max(0, (i - 5.5) / 2.5) ** 2
                left, right = (ear, 0) if k < 1 else (0, ear)
                for j, x in enumerate((-0.168, -0.12, 0, 0.12, 0.168)):
                    up = lift * (1 - 0.3 * j / 4) + (left if j == 0 else right if j == 4 else 0) + (0.2 * left if j == 1 else 0.2 * right if j == 3 else 0)
                    curl.append((x * (1 - 0.6 * up), -up, z + 0.35 * up))
                    if i and j:
                        n = len(curl) - 1
                        faces.append((n - 1, n, n - 5, n - 6))
            mesh("Notice", curl, faces, m, True)
            for x in (-0.148, 0.148):
                cyl(x, -0.003, 0.122, 0.0075, 0.004, brass, front, n=16)
            text(["URGENT", "NOTICE", "LONDON"][k + 1], 0, -0.0012, 0.078, 0.047, ink, TYPED)
            ruled((-0.13, 0.05), (0.13, 0.05), -0.001, 0.0016, ink)
            for j, line in enumerate(sheets[k + 1]):
                if line:
                    text(line, -0.142, -0.0014 - 0.0145 * max(0, (0.018 - j * 0.0385 + 0.1) / -0.24) ** 2, 0.018 - j * 0.0385, 0.0262,
                         ink, TYPED, align="LEFT", spacing=1.0)
    box(0, -0.103, 1.172, 1.29, 0.181, 0.049, panel, 0.006)
    board_lamp(2.53, 0.75)
    light((0, -0.29, 2.496), 4.5, "ffd9a1", 0.7, (0, 0, 1.6), 0.07)


def relay_board():
    # Engraved white metal, so the black filling reads against it.
    plate = material("Maker's plate enamel", "a99b7c", 0.5, coat=0.1)
    box(0, -0.126, 1.561, 1.247, 0.219, 0.949, panel, 0.013)
    trim(0, -0.258, 1.561, 1.18, 0.898, 0.017, 0.052, brass)
    box(0, -0.241, 1.561, 1.105, 0.035, 0.843, iron, 0.014)
    text("CABLE   RELAY", 0, -0.2595, 1.895, 0.088, leaf, GOUDY, spacing=1.2)
    for x in (-0.51, 0.51):
        for z in (1.18, 1.94):
            cyl(x, -0.2595, z, 0.012, 0.005, aged, front, n=14)
    for row in range(4):
        for col in range(4):
            x = (col - 1.5) * 0.212
            z = 1.509 + 0.15 * (1.5 - row)
            cyl(x, -0.264, z, 0.06, 0.029, aged, front)
            cyl(x, -0.284, z, 0.053, 0.022, brass, front)
            box(x, -0.301, z, 0.076, 0.029, 0.022, ebony, 0.005, (0, 1.57 * ((row + col) % 2), 0))
            # Copper bus between neighbours, and a number under each switch.
            if col < 3:
                box(x + 0.106, -0.261, z, 0.09, 0.006, 0.008, bronze, 0.002)
    # Binding posts for the lines, a cotton-covered lead to each pair, and
    # the maker's plate between them.
    for side in (-1, 1):
        for i in range(4):
            x = side * (0.17 + 0.085 * i)
            cyl(x, -0.262, 1.182, 0.015, 0.008, ebony, front, n=18)
            cyl(x, -0.274, 1.182, 0.0045, 0.03, brass, front, n=12)
            cyl(x, -0.277, 1.182, 0.0105, 0.009, brass, front, n=18)
        for i in (0, 2):
            x0, x1 = (side * (0.17 + 0.085 * k) for k in (i, i + 1))
            tube([(x0, -0.268, 1.182), ((x0 + x1) / 2, -0.283, 1.152), (x1, -0.268, 1.182)], 0.0032, leaf, bezier=True)
    box(0, -0.2605, 1.182, 0.262, 0.004, 0.062, plate, 0.002)
    text("THAMES CABLE WORKS", 0, -0.2628, 1.193, 0.0212, ink, "Serif-Bold", spacing=1.02)
    text("No. 114     1929", 0, -0.2628, 1.168, 0.0185, ink, "Serif-Bold", spacing=1.02)
    box(0, -0.187, 1.084, 1.444, 0.368, 0.073, panel_dark, 0.006)
    board_lamp(2.22, 0.95, 0.6)
    light((0, -0.6, 2.185), 22, "ffd192", 0.92, (0, -0.2, 1.4), 0.07)


def globe_lamp(y):
    """An opal globe in a brass gallery, on a short rod."""
    lathe(0, y, 2.79, [(0, 0), (0.05, 0), (0.115, 0.05), (0.15, 0.09), (0.15, 0.115), (0, 0.115)], bronze, 40)
    ring(0, y, 2.898, 0.15, 0.007, brass)
    cyl(0, y, 2.72, 0.011, 0.18, brass)
    ball(0, y, 2.7, 0.024, 0.024, 0.02, brass)
    lathe(0, y, 2.595, [(0.105, 0), (0.118, 0.012), (0.116, 0.03), (0.09, 0.045), (0.04, 0.062), (0.014, 0.08), (0, 0.08)], aged, 40)
    with up_close():
        globe = [(0.187 * cos(a), 0.178 * sin(a)) for a in (pi * (i / 26 - 0.5) for i in range(27))]
        lathe(0, y, 2.435, [(max(0, r), z) for r, z in globe], opalescent, n=56)
    for i in range(3):
        a = tau * i / 3
        cyl(0.119 * cos(a), y + 0.119 * sin(a), 2.61, 0.006, 0.02, brass, (0, pi / 2, a), n=10)
    light((0, y, 2.2), 38, "ffd9a7", 0.226)


def panelled_side(side):
    """One long wall: paper over a panelled dado, pilasters and a cornice."""
    mid, length = (NEAR + FAR) / 2, FAR - NEAR
    with group((side * 1.5, mid, 0), rot=(0, 0, -pi / 2 * side)):
        # Along the wall, x = mid - y on one side and y - mid on the other.
        along = [(mid - y) * side for y in PILASTERS]
        box(0, 0.051, 1.46, length, 0.124, 2.92, wallpaper)
        box(0, -0.036, 0.507, length, 0.064, 1.015, panel)
        stops = sorted(along)
        edges = [-length / 2, *stops, length / 2]
        for i, (a, b) in enumerate(zip(edges, edges[1:])):
            a += 0 if i == 0 else 0.082
            b -= 0 if i == len(edges) - 2 else 0.082
            count = max(1, round((b - a) / 0.68))
            w = (b - a) / count
            if w < 0.16:
                continue
            for j in range(count):
                x = a + (j + 0.5) * w
                trim(x, -0.086, 0.55, w - 0.07, 0.72, 0.03, 0.038, panel_dark)
                trim(x, -0.102, 0.55, w - 0.062, 0.728, 0.007, 0.009, panel)
                box(x, -0.078, 0.55, w - 0.17, 0.03, 0.62, panel, 0.013)
        for z, d, h, m in [
            (0.049, 0.13, 0.098, panel_dark),
            (0.116, 0.105, 0.026, panel),
            (0.965, 0.1, 0.034, panel),
            (0.995, 0.13, 0.03, panel_dark),
            (1.028, 0.185, 0.036, panel),
            (2.725, 0.03, 0.05, panel_dark),
            (2.79, 0.08, 0.08, panel_dark),
            (2.845, 0.17, 0.05, panel),
            (2.888, 0.25, 0.04, panel_dark),
            (2.918, 0.31, 0.03, panel),
        ]:
            # Wainscot mouldings die into the pilasters; the cornice runs on.
            box(0, -d / 2 - 0.011, z, length, d, h, m, 0.004)
        box(0, -0.1255, 1.0095, length, 0.002, 0.007, brass, 0)
        for a in along:
            box(a, -0.075, 1.36, 0.129, 0.128, 2.72, panel_dark, 0.008)
            for dx in (-0.034, 0, 0.034):
                box(a + dx, -0.14, 1.86, 0.013, 0.006, 1.5, panel, 0.002)
            box(a, -0.088, 0.1, 0.172, 0.17, 0.2, panel_dark, 0.006)
            box(a, -0.088, 1.028, 0.185, 0.222, 0.044, panel, 0.006)
            box(a, -0.082, 2.62, 0.16, 0.15, 0.05, panel, 0.006)
            box(a, -0.09, 2.68, 0.185, 0.172, 0.07, panel_dark, 0.006)
            box(a, -0.082, 2.588, 0.15, 0.146, 0.009, brass, 0.001)


def floor():
    """Fumed oak boards laid the length of the passage, under the runner."""
    box(0, (3.35 + 10.13) / 2, -0.071, 3.1, 6.78, 0.1, panel_dark, 0)
    dice = Random(77)
    count = 20
    width = 2.9 / count
    for i in range(count):
        x = (i + 0.5 - count / 2) * width
        y = 3.35
        while y < 10.12:
            end = min(10.125, y + dice.uniform(1.5, 2.9))
            if 10.125 - end < 0.5:
                end = 10.125
            box(x, (y + end) / 2, -0.0105, width - 0.0022, end - y - 0.0022, 0.021,
                dice.choice([parquet, parquet, parquet_dark, parquet_pale]), 0.0012)
            y = end


def runner():
    """Red haircord with a woven border, brass-railed at both ends."""
    y0, y1 = 3.52, 9.86
    box(0, (y0 + y1) / 2, 0.004, 1.5, y1 - y0, 0.008, runner_red, 0.003)
    for side in (-1, 1):
        for x, w in ((0.69, 0.012), (0.655, 0.004), (0.722, 0.004)):
            box(side * x, (y0 + y1) / 2, 0.00815, w, y1 - y0 - 0.08, 0.0005, runner_gold, 0)
    for y in (y0 + 0.012, y1 - 0.012):
        box(0, y, 0.0095, 1.53, 0.034, 0.007, brass, 0.003)
        for x in (-0.72, -0.36, 0, 0.36, 0.72):
            cyl(x, y, 0.0132, 0.005, 0.0015, aged, n=10)


def leaf_cast(r0, r1, half):
    """One acanthus leaf of a plaster rose, pointing out from the lamp and
    standing down from the ceiling."""
    rows, cols = 10, 6
    pts, faces = [], []
    for i in range(rows + 1):
        t = i / rows
        w = half * (0.55 + 0.75 * sin(pi * t**0.8)) * (1 - t**5)
        for j in range(cols + 1):
            v = 2 * j / cols - 1
            rise = 0.017 * (1 - v * v) ** 0.7 * (0.35 + 0.65 * sin(pi * min(1, t * 0.95 + 0.12)))
            rib = 0.0035 * max(0, 1 - abs(v) * 4)
            pts.append((r0 + (r1 - r0) * t, w * v, -rise - rib * (1 - t)))
            if i and j:
                k = len(pts) - 1
                faces.append((k - cols - 2, k - cols - 1, k, k - 1))
    mesh("Rose leaf", pts, faces, plaster, True)


def ceiling():
    # Clear of the office doorway's head, which passes through the wall.
    box(0, (3.325 + FAR) / 2, 2.985, 3.12, FAR - 3.325, 0.1, plaster, 0)
    # Plaster beams spring from each pair of pilasters.
    for y in PILASTERS[1:3]:
        # Its parts only meet at their edges, and stop just short of the slab:
        # a face half buried in another bakes black there and draws a dark line
        # along the beam. The ends die into the cornice.
        box(0, y, 2.8785, 2.67, 0.16, 0.053, plaster, 0.008)
        for s in (-1, 1):
            box(0, y + s * 0.098, 2.919, 2.67, 0.044, 0.028, plaster, 0.004)
    for y in LAMPS:
        # A cast rose round each lamp: a cove, a bead, a ring of leaves, a boss.
        with up_close():
            lathe(0, y, 2.9345, [(0.02, -0.031), (0.124, -0.031), (0.136, -0.029), (0.146, -0.022), (0.15, -0.0125), (0.262, -0.0125),
                                 (0.27, -0.021), (0.278, -0.031), (0.292, -0.034), (0.305, -0.028), (0.312, -0.017), (0.324, -0.011),
                                 (0.338, -0.011), (0.345, -0.006), (0.345, 0.004)], plaster, n=72)
            for i in range(16):
                with group((0, y, 2.9225), rot=(0, 0, tau * i / 16)):
                    leaf_cast(0.156, 0.252, 0.021)
                    ball(0.2575, 0.0, 0.0, 0.0065, 0.0065, 0.006, plaster, n=12)
        globe_lamp(y)


def quay_end():
    """The screen across the far end: the quay door, two ribbed sidelights
    and a transom. landing.py builds its weather side."""
    pane = material("Morning", "ffe4ba", 0.7, emit=("ffe3ae", 3))
    box(0, 10.206, 2.62, 3.0, 0.148, 0.63, panel_dark)
    box(0, 10.11, 2.568, 1.519, 0.073, 0.506, pane)
    for x in range(-3, 4):
        box(0.224 * x, 10.063, 2.568, 0.024, 0.04, 0.511, bronze)
    trim(0, 10.075, 2.568, 1.6, 0.58, 0.04, 0.09, panel)
    for side in (-1, 1):
        box(side * 1.0555, 10.18, 1.15, 0.901, 0.094, 2.3, panel_dark)
        box(side * 0.68, 10.09, 1.126, 0.146, 0.22, 2.253, panel_dark, 0.006)
        trim(side * 1.043, 10.09, 1.176, 0.47, 1.947, 0.038, 0.07, panel)
        box(side * 1.043, 10.111, 1.175, 0.391, 0.054, 1.88, pane)
        for z in (0.624, 1.222, 1.797):
            box(side * 1.043, 10.0835, z, 0.386, 0.05, 0.03, bronze)
    # Morning through the reeded glass. It has its own item because it is
    # baked apart: archiveShade.js brings it up in the last half hour.
    with item("daybreak"):
        light((0, 9.953, 2.516), 74, "ffe0c0", 1.49, (0, 6.7, 0.42), 0.384)
        for side in (-1, 1):
            light((side * 1.013, 9.93, 1.31), 44, "ffe0c4", 0.326, (0, 8, 0.689), 1.82)
    box(0, 10.03, 2.232, 1.74, 0.2, 0.166, panel_dark, 0.006)
    box(0, 10.0, 2.325, 1.8, 0.27, 0.024, panel, 0.005)
    trim(0, 9.926, 2.232, 1.2, 0.13, 0.005, 0.005, leaf)
    text("TO THE QUAY", 0, 9.9285, 2.23, 0.104, leaf, GOUDY, spacing=1.3)


def quay_door():
    # Clear of its posts by 10 mm and of the threshold by 8.
    box(0, 10.178, 1.0735, 1.196, 0.1, 2.131, mahogany, 0.006)
    for z in (0.531, 1.583):
        trim(0, 10.12, z, 0.97, 0.806, 0.046, 0.03, mahogany_dark)
        trim(0, 10.104, z, 0.916, 0.769, 0.009, 0.014, brass)
        box(0, 10.122, z, 0.804, 0.04, 0.668, mahogany, 0.016)
    box(0, 10.126, 0.085, 1.1, 0.006, 0.13, brass, 0.002)
    box(0.443, 10.121, 1.062, 0.092, 0.018, 0.29, bronze, 0.004)
    cyl(0.443, 10.09, 1.104, 0.03, 0.05, brass, front)
    cyl(0.443, 10.06, 1.104, 0.02, 0.05, brass, front)
    ball(0.443, 10.004, 1.104, 0.055, 0.044, 0.055, brass)
    cyl(0.443, 10.11, 0.982, 0.021, 0.011, brass, front)
    box(0.443, 10.103, 0.978, 0.007, 0.006, 0.02, black)


def office_reveal():
    """The corridor's side of the office doorway."""
    box(0, 3.36, 2.765, 1.512, 0.07, 0.34, wallpaper)
    for side in (-1, 1):
        box(side * 1.1225, 3.345, 1.461, 0.733, 0.09, 2.922, wallpaper)
        box(side * 1.14, 3.4, 0.507, 0.69, 0.02, 1.015, panel)
        box(side * 0.728, 3.4, 1.29, 0.16, 0.05, 2.58, panel_dark, 0.006)
        box(side * 0.728, 3.43, 1.27, 0.1, 0.012, 2.5, panel, 0.004)
        box(side * 0.728, 3.41, 0.12, 0.18, 0.07, 0.24, panel_dark, 0.006)
    for z, w, d, h, m in [(2.63, 1.66, 0.06, 0.1, panel_dark), (2.7, 1.74, 0.1, 0.04, panel), (2.735, 1.8, 0.14, 0.03, panel_dark)]:
        box(0, 3.375 + d / 2, z, w, d, h, m, 0.005)


def passage():
    with item("hall"):
        floor()
        ceiling()
        runner()
        for side in (-1, 1):
            panelled_side(side)
        quay_end()
        office_reveal()
    with item("gate"):
        quay_door()
    for side in (-1, 1):
        for i, y in enumerate([4.64, 6.91, 9.005]):
            # x runs along the wall, the board faces the centre aisle.
            with group((side * 1.488, y, 0), rot=(0, 0, -pi / 2 * side)):
                if side == 1:
                    name = ("gallery", "chart", "dispatch")[i]
                else:
                    name = ("orders", "sight", "switchboard")[i]
                with item(name):
                    if name == "gallery":
                        masters_board()
                    elif name == "chart":
                        pilot_chart()
                    elif name == "dispatch":
                        notice_board("Wire Office", NOTICES[3:])
                    elif name == "orders":
                        notice_board("Staff Notices", NOTICES[:3])
                    elif name == "switchboard":
                        relay_board()
                    else:
                        with group((0, -0.028, 0)):
                            box(0, 0.017, 1.724, 1.56, 0.022, 1.24, panel_dark, 0)
                            range_board()
