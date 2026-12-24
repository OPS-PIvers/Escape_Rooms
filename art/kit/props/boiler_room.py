"""A caretaker's basement: the coal boiler, its tools, a workbench with a
hung tool board, stone walls and the odds and ends that collect down there.

Everything is built at the origin, on the floor, front toward -Y, unless its
docstring says otherwise. Hand tools lie on the XY plane with +Y up the wall
and +Z out from it: hang them with `on_wall(x, y, z)`.
"""

from contextlib import nullcontext
from functools import lru_cache
from math import atan2, cos, pi, sin, sqrt, tau
from random import Random

from mathutils import Euler, Vector, geometry, noise

from forms import loft, rrect, sheet
from studio import (
    aged,
    ball,
    bar,
    box,
    brass,
    cyl,
    data,
    group,
    iron,
    item,
    ivory,
    lathe,
    linen,
    mark,
    material,
    mesh,
    obj,
    paper,
    ring,
    steel,
    surface,
    text,
    tube,
    wood,
    woods,
)

casting = material("Boiler casting", "5d5e58", 0.48, 0.4, speckle=20, micro=170)
worn_casting = material("Worn casting", "a8a498", 0.34, 0.6, speckle=26)
section_paint = material("Boiler section enamel", "637f6c", 0.48, 0.1, speckle=16, micro=150)
firelight = material("Banked coals", "ff5a14", 0.7, emit=("ff6a1c", 3.4))
firelight_deep = material("Banked coals, deep", "e03a08", 0.7, emit=("ff4408", 1.5))
fire_hot = material("Coals, white hot", "ffb45c", 0.7, emit=("ffa040", 5.5))
fire_dull = material("Coals, dull red", "7a1c08", 0.8, emit=("b8240a", 0.55))
stovepipe_black = material("Stovepipe black", "1f2021", 0.55, 0.55, speckle=22, micro=160)
gauge_glass = material("Gauge glass", "b9c6c2", 0.08, 0.1, coat=0.7)
gauge_water = material("Gauge glass water", "5d7a78", 0.08, 0.1, coat=0.7)
dial_black = material("Dial black", "161311", 0.6)
dial_red = material("Dial red", "a3241a", 0.55)
wheel_red = material("Valve wheel red", "8a1f17", 0.45, coat=0.25)
tool_steel = material("Tool steel", "85868a", 0.34, 0.86, speckle=26)
saw_steel = material("Saw steel", "94969a", 0.3, 0.88, speckle=12)
outline_white = material("Outline paint", "e8e4d4", 0.75)
peg = material("Tempered hardboard", "6d4a2f", 0.6, speckle=26, micro=170)
peg_hole = material("Peg hole", "150e09", 0.95)
coal_black = material("Broken coal", "2a2b30", 0.44, 0.0, speckle=26, coat=0.12)
coal_dust = material("Coal dust plaster", "1a1a1c", 0.95, speckle=30)
galvanised = material("Galvanised can steel", "8b8f8b", 0.4, 0.82, speckle=14, micro=120)
ash = material("Cold ash plaster", "8d8982", 0.98, speckle=34)
enamel_white = material("White enamelware", "ece8db", 0.22, coat=0.5)
enamel_blue = material("Blue enamelware rim", "27406e", 0.24, coat=0.5)
coffee = material("Cold coffee", "1d0f07", 0.12, coat=0.5)
copper = material("Oiler copper", "9b5a36", 0.32, 0.92, speckle=24)
tin_red = material("Tobacco tin red", "7e2a20", 0.42, 0.2, coat=0.25)
tin_green = material("Coffee tin green", "2f4c3a", 0.42, 0.2, coat=0.25)
vise_blue = material("Vise enamel", "33444b", 0.42, 0.35, speckle=20, micro=150, coat=0.1)
# Field stone with the lime worn off its proud faces: greys, buffs, a rusty one.
fieldstone = [
    material("Fieldstone " + k, v, 0.93, speckle=7, micro=60)
    for k, v in (("grey", "8d887d"), ("buff", "a5967c"), ("ash", "9a9488"), ("blue", "787b7e"), ("tan", "9c8a6e"), ("rust", "93775c"), ("pale", "b3a992"))
]
whitewash_joint = material("Whitewashed joint plaster", "b9b2a2", 0.97, speckle=9, micro=60)
trowelled_joint = material("Trowelled joint plaster", "9a8f78", 0.97, speckle=9, micro=60)
bulb_glass = material("Cellar bulb", "fff0cf", 0.25, emit=("ffcf86", 9))
horn_enamel = material("Horn enamel green", "24382b", 0.3, 0.25, coat=0.5)
horn_inside = material("Horn enamel inside", "a5823f", 0.34, 0.3, coat=0.4)
shellac = material("Record shellac", "121113", 0.2, 0.1, coat=0.5)
record_label = material("Record label", "8c2f24", 0.7)
baize = material("Turntable felt", "31452f", 0.95, speckle=40)
snow = material("Drifted snow", "dfe7f0", 0.8, speckle=5)
bristle = material("Broom bristle", "a8884f", 0.85, speckle=30)

flat = (pi / 2, 0, 0)
side = (0, pi / 2, 0)


# --- Small modelling helpers ------------------------------------------------
def grained(o):
    """Veneer UVs for a carved wooden mesh, along its longest side."""
    geo = o.data
    if geo.materials[0] not in woods:
        return o
    co = [v.co for v in geo.vertices]
    lo = [min(c[i] for c in co) for i in range(3)]
    size = [max(max(c[i] for c in co) - lo[i], 1e-6) for i in range(3)]
    a, b, c = sorted(range(3), key=size.__getitem__, reverse=True)
    rand = Random(round(sum(size) * 1e5))
    du, dv = min(0.48, 0.31 * size[a] + 0.085), min(0.48, 0.48 * (size[b] + size[c]) + 0.016)
    u, v = 0.508 + rand.random() * (0.486 - du), 0.008 + rand.random() * (0.486 - dv)
    layer = geo.uv_layers.new(name="UVMap")
    for loop in geo.loops:
        p = co[loop.vertex_index]
        across = ((p[b] - lo[b]) + (p[c] - lo[c])) / (size[b] + size[c])
        layer.data[loop.index].uv = (u + du * (p[a] - lo[a]) / size[a], v + dv * across)
    return o


def spline(points, n=6, closed=True):
    """A smooth curve through 2D or 3D points (Catmull-Rom)."""
    P = [Vector(p) for p in points]
    count = len(P)
    out = []
    for i in range(count if closed else count - 1):
        def at(k):
            return P[k % count] if closed else P[min(max(k, 0), count - 1)]

        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    if not closed:
        out.append(tuple(P[-1]))
    return out


def plate(outline, thick, m, holes=(), bevel=0.0008, crisp=False):
    """A flat piece cut to an outline in the XY plane, from z = 0 to `thick`,
    with eased edges. `holes` are outlines too."""

    def area(p):
        return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))

    loops = []
    for k, p in enumerate([outline, *holes]):
        p = [(q[0], q[1]) for q in p]
        loops.append(p if (area(p) > 0) == (k == 0) else p[::-1])
    bevel = min(bevel, thick * 0.4)

    def inset(p, by):
        out = []
        for i, q in enumerate(p):
            a, b = p[i - 1], p[(i + 1) % len(p)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            length = sqrt(dx * dx + dy * dy) or 1
            out.append((q[0] - dy / length * by, q[1] + dx / length * by))
        return out

    verts, faces, soft = [], [], []
    caps = [inset(p, bevel) for p in loops]
    start = []
    for z in (thick, 0):
        start.append(len(verts))
        for p in caps:
            verts += [(x, y, z) for x, y in p]
    tris = geometry.tessellate_polygon([[Vector((x, y, 0)) for x, y in p] for p in caps])
    flatten = [q for p in caps for q in p]
    for t in tris:
        a, b, c = (flatten[i] for i in t)
        if (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0:
            t = t[::-1]
        faces.append(tuple(start[0] + i for i in t))
        faces.append(tuple(start[1] + i for i in reversed(t)))
        soft += [False, False]
    for p, c in zip(loops, caps):
        rows = [(c, 0), (p, bevel), (p, thick - bevel), (c, thick)]
        base = len(verts)
        for q, z in rows:
            verts += [(x, y, z) for x, y in q]
        n = len(p)
        for r in range(3):
            for i in range(n):
                j = (i + 1) % n
                faces.append((base + r * n + i, base + r * n + j, base + (r + 1) * n + j, base + (r + 1) * n + i))
                soft.append(not crisp)
    o = mesh(m.name, verts, faces, m)
    o.data.polygons.foreach_set("use_smooth", soft)
    o.data.update()
    return grained(o)


def turned_along(sections, m, n=14):
    """A handle: ellipses (y, rx, rz[, x, z]) skinned along Y."""
    rings = []
    for y, rx, rz, *off in sections:
        ox, oz = off or (0, 0)
        rings.append([(ox + rx * cos(k * tau / n), y, oz + rz * sin(k * tau / n)) for k in range(n)])
    return grained(loft(rings, m, name=m.name))


def swept(points, radii, m, n=10):
    """A round section whose radius changes along a curve."""
    P = [Vector(p) for p in points]
    up = Vector((0.31, 0.9, 0.29))
    rings = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = (up - d * up.dot(d)).normalized()
        b = d.cross(a)
        up = a
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        rings.append([tuple(p + (a * cos(k * tau / n) + b * sin(k * tau / n)) * r) for k in range(n)])
    return loft(rings, m, name=m.name)


def painted_line(points, width=0.006, z=0.0006, m=None, closed=True):
    """A brushed outline on a flat board, in the XY plane."""
    P = list(points)
    n = len(P)
    verts, faces = [], []
    for i, p in enumerate(P):
        a = P[i - 1] if closed or i else P[i]
        b = P[(i + 1) % n] if closed or i < n - 1 else P[i]
        dx, dy = b[0] - a[0], b[1] - a[1]
        k = width / 2 / (sqrt(dx * dx + dy * dy) or 1)
        # The brush was never quite the same width twice.
        k *= 0.86 + 0.28 * noise.noise(Vector((p[0] * 31, p[1] * 31, 1.7)))
        verts += [(p[0] - dy * k, p[1] + dx * k, z), (p[0] + dy * k, p[1] - dx * k, z)]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        faces.append((2 * i + 1, 2 * j + 1, 2 * j, 2 * i))
    return mesh("Painted outline", verts, faces, m or outline_white)


def on_wall(x, y, z, turn=0.0):
    """Hang a thing modelled flat on XY from a wall at `y`, facing -Y."""
    return group((x, y, z), rot=(pi / 2, 0, 0) if not turn else (pi / 2, turn, 0))


def coil_grip(length, r=0.012, wire=0.0024, m=steel, turns=9):
    """The sprung-wire grip on a hot door's handle, along X, centred."""
    steps = turns * 10
    tube(
        [((i / steps - 0.5) * length, r * cos(i * tau / 10), r * sin(i * tau / 10)) for i in range(steps + 1)],
        wire, m, res=1,
    )


# --- The boiler ---------------------------------------------------------------
def _arch(w, z0, z1, y, top=0.16, foot=0.02, inset=0.0, n=13):
    """The outline of a boiler section in the XZ plane at depth y."""
    w, z0, z1 = w - 2 * inset, z0 + inset, z1 - inset
    top, foot = max(0.004, top - inset), max(0.003, foot - inset * 0.5)
    pts = []
    for cx, cz, r, a0 in (
        (w / 2 - foot, z0 + foot, foot, -pi / 2),
        (w / 2 - top, z1 - top, top, 0),
        (-w / 2 + top, z1 - top, top, pi / 2),
        (-w / 2 + foot, z0 + foot, foot, pi),
    ):
        pts += [(cx + r * cos(a0 + pi / 2 * i / (n - 1)), y, cz + r * sin(a0 + pi / 2 * i / (n - 1))) for i in range(n)]
    return pts


def _panel(w, h, r, y, inset=0.0, n=6):
    """A rounded rectangle on the XZ plane, centred, at depth y."""
    return [(px, y, pz) for px, pz, _ in rrect(w - 2 * inset, h - 2 * inset, max(0.003, r - inset), n)]


def _corner(cx, y, cz, sx, sz, r, m, steps=8):
    """A quarter disc facing -Y about (cx, cz), toward the signs sx and sz: a
    square lattice bent to the arc, so a larger one can carry a chart of its
    own and a shadow falling across it stays where it falls."""
    ticks = [i / steps for i in range(steps + 1)]
    verts = [(cx + sx * r * u * sqrt(1 - v * v / 2), y, cz + sz * r * v * sqrt(1 - u * u / 2)) for v in ticks for u in ticks]
    n = steps + 1
    faces = [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(steps) for i in range(steps)]
    if sx * sz < 0:
        faces = [f[::-1] for f in faces]
    o = mesh(m.name, verts, faces, m)
    if r > 0.06:
        o["gridded"] = (steps, steps, 120)


def _face(ring_, r, m):
    """Fill a rounded rectangle facing -Y with one large flat face and four
    round corners. A fan from the centre would smear whatever shadow falls
    on the middle across the whole plate."""
    y = ring_[0][1]
    x0, x1 = min(p[0] for p in ring_), max(p[0] for p in ring_)
    z0, z1 = min(p[2] for p in ring_), max(p[2] for p in ring_)

    def quad(a, b, c, d):
        mesh(m.name, [(a, y, c), (b, y, c), (b, y, d), (a, y, d)], [(0, 1, 2, 3)], m)

    quad(x0, x1, z0 + r, z1 - r)
    quad(x0 + r, x1 - r, z1 - r, z1)
    quad(x0 + r, x1 - r, z0, z0 + r)
    for sx, cx in ((-1, x0 + r), (1, x1 - r)):
        for sz, cz in ((-1, z0 + r), (1, z1 - r)):
            _corner(cx, y, cz, sx, sz, r, m)


def cast_door(w, h, r=0.03, m=casting, hinge=-1, rim=0.02, thick=0.022):
    """A cast door on the XZ plane, centred, standing out toward -Y: a rolled
    rim round a sunk panel, two strap hinges and lugs."""
    loft(
        [
            _panel(w, h, r, 0.002),
            _panel(w, h, r, -thick + 0.006),
            _panel(w, h, r, -thick, 0.005),
            _panel(w, h, r, -thick, rim),
            _panel(w, h, r, -thick + 0.007, rim + 0.006),
        ],
        m,
        cap=(False, False),
        name=m.name,
    )
    _face(_panel(w, h, r, -thick + 0.007, rim + 0.006), max(0.003, r - rim - 0.006), m)
    for s in (-1, 1):
        z = s * h * 0.31
        x = hinge * (w / 2 + 0.014)
        cyl(x, -0.012, z, 0.0095, 0.05, m, n=18)
        cyl(x, -0.012, z + 0.029, 0.006, 0.008, worn_casting, n=14)
        loft(
            [
                [(hinge * (w / 2 + 0.016 - t * w * 0.42), -thick - d, z + e * (0.017 - 0.009 * t)) for e, d in ((-1, 0), (-0.8, 0.005), (0.8, 0.005), (1, 0))]
                for t in (0, 0.25, 0.5, 0.75, 1)
            ],
            m, cap=(True, True), smooth=False, name=m.name,
        )


def steam_gauge(r=0.075, face="POUNDS", reading=5, top=30, m=brass):
    """A brass-cased dial facing -Y, centred. The figures are set in type."""
    lathe(0, 0, 0, [(0, 0.0), (r * 0.9, 0.0), (r, -0.006), (r, -0.03), (r * 1.06, -0.034), (r * 1.06, -0.042), (r * 0.98, -0.047), (r * 0.9, -0.044), (r * 0.88, -0.036)], m, 56, (-pi / 2, 0, 0))
    # Turned about X by -90 degrees, +Z runs out of the face toward -Y.
    cyl(0, -0.034, 0, r * 0.9, 0.003, ivory, flat, n=56)
    y = -0.0362

    def turn(v):
        return pi * 1.25 - v / top * pi * 1.5

    for k in range(top + 1):
        a = turn(k)
        long = k % 5 == 0
        q = r * (0.735 if long else 0.765)
        with group((0, y, 0), rot=(0, -a, 0)):
            box(q, 0, 0, r * (0.13 if long else 0.07), 0.0004, 0.0016 if long else 0.0008, dial_black, 0)
    for k in range(0, top + 1, 10):
        a = turn(k)
        text(str(k), r * 0.52 * cos(a), y, r * 0.52 * sin(a), r * 0.2, dial_black, "Sans-Bold")
    text(face, 0, y, -r * 0.36, r * 0.12, dial_black, "Serif-Bold")
    a = turn(15)
    with group((0, y, 0), rot=(0, -a, 0)):
        box(r * 0.77, -0.0002, 0, r * 0.2, 0.0004, 0.003, dial_red, 0)
    with group((0, -0.0385, 0), rot=(0, -turn(reading), 0)):
        plate([(-r * 0.2, -0.0022), (r * 0.62, -0.0009), (r * 0.7, 0), (r * 0.62, 0.0009), (-r * 0.2, 0.0022)], 0.0008, dial_black, bevel=0.0001)
    cyl(0, -0.039, 0, r * 0.07, 0.004, m, flat, n=20)
    # The threaded stem.
    cyl(0, -0.018, -r - 0.014, 0.011, 0.03, m, n=6)


def water_column(h=0.46):
    """The iron column with its gauge glass and three try cocks, standing
    0.05 m off a boiler front at y = 0 on the two pipes that join it to the
    water and the steam. Origin at the foot, on the front."""
    y = -0.075
    lathe(0, y, 0, [(0, 0), (0.019, 0), (0.019, 0.014), (0.024, 0.024), (0.024, h - 0.024), (0.019, h - 0.014), (0.019, h), (0, h)], casting, 32)
    for z, up in ((0, -1), (h, 1)):
        # Out of the column's end, round an elbow and through a flange.
        bend = [(0, y, z), (0, y, z + up * 0.034), (0, y + 0.006, z + up * 0.048), (0, y + 0.02, z + up * 0.054), (0, 0.004, z + up * 0.054)]
        swept(spline(bend, 6, False), 0.0135, casting, 18)
        cyl(0, y, z + up * 0.008, 0.0215, 0.016, casting, n=6)
        cyl(0, y + 0.034, z + up * 0.054, 0.0205, 0.016, casting, flat, n=6)
        lathe(0, 0.001, z + up * 0.054, [(0.012, 0), (0.034, 0), (0.034, 0.008), (0.012, 0.008)], casting, 32, (pi / 2, 0, 0))
        for k in range(4):
            a = k * pi / 2 + pi / 4
            cyl(0.026 * cos(a), -0.009, z + up * 0.054 + 0.026 * sin(a), 0.0045, 0.006, worn_casting, flat, n=6)
    for k in range(3):
        z = h * (0.28 + 0.22 * k)
        with group((-0.021, y, z)):
            cyl(-0.018, 0, 0, 0.0065, 0.036, brass, side, n=16)
            cyl(-0.034, 0, -0.012, 0.005, 0.024, brass, n=14)
            cyl(-0.05, 0, 0, 0.0095, 0.016, dial_black, side, n=18)
    gx = 0.075
    for z, up in ((0.075, 1), (h - 0.075, -1)):
        cyl(gx / 2 + 0.01, y, z, 0.0075, gx - 0.02, brass, side, n=16)
        cyl(gx, y, z, 0.013, 0.034, brass, n=24)
        cyl(gx, y, z + up * 0.024, 0.0155, 0.016, brass, n=6)
        # A four-spoke wheel on each cock.
        with group((gx + 0.036, y, z)):
            cyl(-0.012, 0, 0, 0.0045, 0.03, brass, side, n=14)
            ring(0.004, 0, 0, 0.019, 0.0032, wheel_red, side, n=32)
            for k in range(4):
                a = k * pi / 2 + 0.4
                bar((0.004, 0, 0), (0.004, 0.018 * cos(a), 0.018 * sin(a)), 0.0022, wheel_red, n=8)
    level = h * 0.52
    cyl(gx, y, (0.105 + level) / 2, 0.0068, level - 0.105, gauge_water, n=20)
    cyl(gx, y, (level + h - 0.105) / 2, 0.0068, h - 0.105 - level, gauge_glass, n=20)
    for s in (-1, 1):
        bar((gx + 0.004, y - 0.013, 0.09), (gx + 0.004, y - 0.013, h - 0.09), 0.0021, brass, n=8)
        bar((gx + 0.013, y + s * 0.008, 0.09), (gx + 0.013, y + s * 0.008, h - 0.09), 0.0021, brass, n=8)


def sectional_boiler(w=1.05, d=1.0, h=1.46, name=("HOLLOW COUNTY", "FOUNDRY"), sections=6, fire=True, chain=None):
    """A coal-fired cast-iron sectional steam boiler. Each section is its own
    casting, drawn together by tie rods; the front carries two flue doors,
    a fire door with an open slide damper, an ash door with its draught flap,
    a water column and a steam gauge. The front stands 0.13 m out."""
    mark("furniture", w=w, d=d, h=h)
    z0 = 0.1
    # A brick-high plinth with a chamfer.
    loft([rrect(w + 0.14, d + 0.14, 0.012, 4, z) for z in (0, 0.085)] + [rrect(w + 0.11, d + 0.11, 0.01, 4, z0)], whitewash_joint, name="Plinth")
    y0, y1 = -d / 2, d / 2
    step = (y1 - y0) / sections
    for i in range(sections):
        a, b = y0 + i * step + 0.0015, y0 + (i + 1) * step - 0.0015
        loft(
            [
                _arch(w, z0, h, a, inset=0.02),
                _arch(w, z0, h, a + 0.006, inset=0.007),
                _arch(w, z0, h, a + 0.018),
                _arch(w, z0, h, (a + b) / 2, inset=-0.002),
                _arch(w, z0, h, b - 0.018),
                _arch(w, z0, h, b - 0.006, inset=0.007),
                _arch(w, z0, h, b, inset=0.02),
            ],
            section_paint, name="Boiler section",
        )
        # Bosses where the push nipples join the sections.
        for s in (-1, 1):
            for z in (0.34, 1.16):
                lathe(s * (w / 2), (a + b) / 2, z, [(0.05, -0.004), (0.05, 0.004), (0.044, 0.009), (0.02, 0.009), (0.018, 0.013), (0, 0.013)], section_paint, 32, (0, s * pi / 2, 0))
    # Tie rods down both sides, nutted at the ends.
    for s in (-1, 1):
        for z in (0.5, 1.0):
            x = s * (w / 2 + 0.024)
            bar((x, y0 - 0.03, z), (x, y1 + 0.03, z), 0.008, casting, n=12)
            for y in (y0 + 0.035, y1 - 0.035):
                box(s * (w / 2 + 0.012), y, z, 0.05, 0.026, 0.05, casting, 0.006)
                cyl(x, y + (0.022 if y > 0 else -0.022), z, 0.016, 0.014, worn_casting, flat, n=6)
    # The front casting: a rolled rim round a sunk panel.
    f = y0
    loft(
        [
            _arch(w + 0.02, z0, h + 0.012, f + 0.004),
            _arch(w + 0.02, z0, h + 0.012, f - 0.03),
            _arch(w + 0.02, z0, h + 0.012, f - 0.04, inset=0.008),
            _arch(w + 0.02, z0, h + 0.012, f - 0.04, inset=0.03),
            _arch(w + 0.02, z0, h + 0.012, f - 0.031, inset=0.038),
        ],
        section_paint, cap=(False, False), name="Boiler front",
    )
    # Its face: one flat sheet, arched at the top like the rim.
    lip = _arch(w + 0.02, z0, h + 0.012, f - 0.031, inset=0.038)
    r, low, high = 0.122, z0 + 0.038, h + 0.012 - 0.038
    wide = max(p[0] for p in lip)
    for a, b, c, e in ((-wide, r - wide, low, high - r), (r - wide, wide - r, low, high - r), (wide - r, wide, low, high - r), (r - wide, wide - r, high - r, high)):
        mesh(section_paint.name, [(a, f - 0.031, c), (b, f - 0.031, c), (b, f - 0.031, e), (a, f - 0.031, e)], [(0, 1, 2, 3)], section_paint)
    for s in (-1, 1):
        _corner(s * (wide - r), f - 0.031, high - r, s, 1, r, section_paint, 12)
    face = f - 0.031
    for x in (-0.44, 0.44):
        for z in (0.2, 0.56, 0.94):
            ball(x, face, z, 0.011, 0.007, 0.011, worn_casting)
    # The maker's name, cast proud on a panel.
    with group((0, face, 1.345)):
        loft([_panel(0.62, 0.13, 0.03, 0.002), _panel(0.62, 0.13, 0.03, -0.006), _panel(0.62, 0.13, 0.03, -0.01, 0.005)], casting, cap=(False, True), name=casting.name)
        for line, z, size in ((name[0], 0.024, 0.052), (name[1], -0.034, 0.036)):
            o = text(line, 0, -0.0115, z, size, worn_casting, "Serif-Bold", spacing=1.12)
            o.data.extrude = 0.0014
    # Flue doors, side by side.
    for s in (-1, 1):
        with group((s * 0.183, face, 1.115)):
            cast_door(0.325, 0.235, 0.035, hinge=s)
            for k, word in enumerate(("KEEP FLUES", "CLEAN")):
                o = text(word, 0, -0.0165, 0.03 - k * 0.055, 0.036, worn_casting, "Sans-Bold", spacing=1.05)
                o.data.extrude = 0.0012
            # Turn-button latch in the middle.
            with group((-s * 0.143, -0.024, 0)):
                cyl(0, -0.006, 0, 0.011, 0.016, worn_casting, flat, n=20)
                box(0, -0.014, 0, 0.014, 0.007, 0.05, worn_casting, 0.003)
    # The fire door, its slide damper open on the coals.
    with group((0, face, 0.735)):
        cast_door(0.5, 0.33, 0.045, hinge=-1)
        with group((0.0, -0.012, 0.03)):
            # The damper is an open grille, and the fire is a bed of lumps
            # behind it: white hot low down, dull and crusted on top.
            slots, wide, tall = 6, 0.024, 0.098
            for e in (-1, 1):
                box(0, -0.012, e * (tall / 2 + 0.013), 0.31, 0.02, 0.026, casting, 0.004)
                box(e * 0.1455, -0.012, 0, 0.019, 0.02, tall + 0.01, casting, 0.004)
            for k in range(slots - 1):
                box((k - (slots - 2) / 2) * 0.047, -0.0125, 0, 0.047 - wide, 0.019, tall + 0.01, casting, 0.0035)
            if fire:
                coals = Random(3)
                # In front of the door's sunk panel.
                box(0, -0.0045, 0, 0.27, 0.003, tall, fire_dull, 0)
                for k in range(150):
                    u, v = (k * 0.7548776 + 0.4) % 1, (k * 0.5698403 + 0.4) % 1
                    heat = 1.15 - 1.25 * v + coals.uniform(-0.32, 0.32)
                    m = fire_hot if heat > 0.86 else firelight if heat > 0.5 else firelight_deep if heat > 0.2 else fire_dull if heat > -0.05 else coal_black
                    size = coals.uniform(0.014, 0.024)
                    shape = _lump(coals.randrange(12), m)
                    turn = Euler([coals.uniform(0, tau) for _ in range(3)])
                    x, y, z = (u - 0.5) * 0.262, -0.007 - 0.002 * coals.random(), (v - 0.5) * (tall - 0.004)
                    points = []
                    for p in shape.vertices:
                        q = p.co.copy()
                        q.rotate(turn)
                        points.append((x + q.x * size, y + q.y * size * 0.3, z + q.z * size))
                    mesh(m.name, points, [tuple(f.vertices) for f in shape.polygons], m)
            else:
                box(0, -0.004, 0, 0.27, 0.004, tall, dial_black, 0)
            box(0, -0.021, 0.071, 0.27, 0.008, 0.014, worn_casting, 0.002)
            cyl(0.1, -0.034, 0.071, 0.008, 0.02, worn_casting, flat, n=18)
        with group((0.2, -0.022, -0.085)):
            box(0.0, -0.014, 0, 0.09, 0.012, 0.022, worn_casting, 0.004)
            bar((0.03, -0.018, 0), (0.03, -0.055, 0), 0.006, worn_casting)
            bar((-0.045, -0.055, 0), (0.06, -0.055, 0), 0.005, worn_casting)
            with group((-0.002, -0.055, 0)):
                coil_grip(0.1)
        # The catch it drops into.
        box(0.264, -0.012, -0.085, 0.03, 0.03, 0.05, casting, 0.006)
    # The ash door, with a hinged draught flap on a chain.
    with group((0, face, 0.355)):
        cast_door(0.5, 0.3, 0.035, hinge=-1)
        with group((0, -0.012, -0.01)):
            box(0, -0.006, 0, 0.27, 0.014, 0.13, casting, 0.004)
            if fire:
                box(0, -0.0135, -0.066, 0.24, 0.0012, 0.01, firelight_deep, 0)
            with group((0, -0.014, 0.058), rot=(-0.2, 0, 0)):
                box(0, -0.005, -0.062, 0.26, 0.009, 0.122, casting, 0.004)
                box(0, -0.0105, -0.062, 0.2, 0.004, 0.07, casting, 0.002)
                ring(0, -0.018, -0.105, 0.012, 0.0024, worn_casting, side, n=20)
            # The flap's spindle runs out past the door to a crank for the chain.
            cyl(0.1, -0.016, 0.06, 0.007, 0.48, worn_casting, side, n=14)
            box(0.338, -0.04, 0.06, 0.01, 0.06, 0.014, worn_casting, 0.003)
        with group((0.215, -0.022, 0.0)):
            box(0.012, -0.01, 0, 0.07, 0.01, 0.02, worn_casting, 0.004)
            cyl(0.018, -0.03, 0, 0.011, 0.035, worn_casting, flat, n=20)
    # Its chain runs up to the regulator lever on top.
    # As an item of its own (`chain`) a room can let it cast no baked shadow:
    # links this fine only leave smudges on the castings.
    links = 48
    with item(chain) if chain else nullcontext():
        for k in range(links):
            z = 0.42 + k * (h + 0.0825 - 0.42) / (links - 1)
            with group((0.338 + 0.01 * sin(pi * k / links), face - 0.076 - 0.012 * k / links, z), rot=(0, 0, pi / 2 * (k % 2))):
                ring(0, 0, 0, 0.0125, 0.0021, worn_casting, side, n=14)
        # The last link hangs from a shackle over the lever.
        ring(0.338, face - 0.088, h + 0.102, 0.0115, 0.0023, worn_casting, flat, n=18)
    with group((0.338, y0 + 0.02, h + 0.1)):
        cyl(0, 0.05, -0.05, 0.02, 0.09, casting, n=24)
        lathe(0, 0.05, -0.01, [(0, 0), (0.05, 0), (0.055, 0.01), (0.055, 0.02), (0.03, 0.034), (0, 0.036)], casting, 40)
        bar((0, -0.142, 0.008), (0, 0.17, 0.034), 0.0065, worn_casting)
        cyl(0, 0.15, 0.024, 0.022, 0.03, casting, flat, n=28)
    # A brass plate with the size, between the flue doors and the fire door.
    box(0.0, face - 0.0015, 0.949, 0.19, 0.003, 0.036, brass, 0.001)
    text("NO. 6 W   1926", 0, face - 0.0036, 0.949, 0.019, dial_black, "Sans-Bold")
    for s in (-1, 1):
        ball(s * 0.086, face - 0.003, 0.949, 0.004, 0.0025, 0.004, dial_black)
    # The gauge stands over the front on a siphon loop.
    gz = h + 0.18
    with group((-0.13, y0 + 0.02, gz)):
        steam_gauge()
    tube(spline([(-0.13, y0 + 0.02, gz - 0.1), (-0.13, y0 + 0.02, gz - 0.125), (-0.105, y0 + 0.01, gz - 0.145), (-0.13, y0 - 0.005, gz - 0.165), (-0.155, y0 + 0.01, gz - 0.145), (-0.13, y0 + 0.02, gz - 0.128), (-0.13, y0 + 0.04, gz - 0.16), (-0.13, y0 + 0.04, h - 0.01)], 5, False), 0.0075, casting, res=3)
    with group((0.455, face + 0.004, 0.8)):
        water_column()
    # Pop safety valve.
    with group((-0.33, y0 + 0.28, h - 0.01)):
        lathe(0, 0, 0, [(0, 0), (0.024, 0), (0.024, 0.03), (0.034, 0.035), (0.034, 0.055), (0.027, 0.062), (0.027, 0.13), (0.031, 0.134), (0.031, 0.142), (0.012, 0.155), (0.006, 0.18), (0, 0.18)], brass, 36)
        for k in range(8):
            a = k * tau / 8
            box(0.0268 * cos(a), 0.0268 * sin(a), 0.1, 0.002, 0.007, 0.045, dial_black, 0, (0, 0, a))
        box(0.03, 0, 0.166, 0.11, 0.008, 0.005, brass, 0.0015, (0, -0.12, 0))


def stovepipe(points, r=0.09, joint=0.45):
    """Black sheet-iron flue pipe along a smooth path, with a lapped joint,
    its crimp and three screws every half metre."""
    P = [Vector(p) for p in spline(points, 9, False)]
    swept(P, r, stovepipe_black, 28)
    run = joint * 0.5
    for a, b in zip(P, P[1:]):
        step = (b - a).length
        run += step
        if run >= joint:
            run = 0
            q = (b - a).to_track_quat("Z", "Y").to_euler()
            with group(tuple(b), rot=tuple(q)):
                lathe(0, 0, 0, [(r, -0.03), (r + 0.003, -0.028), (r + 0.003, 0.02), (r + 0.007, 0.024), (r + 0.007, 0.03), (r, 0.034)], stovepipe_black, 40)
                for k in range(3):
                    t = k * tau / 3 + 0.5
                    ball((r + 0.004) * cos(t), (r + 0.004) * sin(t), -0.005, 0.005, 0.005, 0.005, tool_steel)


def valve_wheel(r=0.06, m=None, spokes=5):
    """A cast hand wheel facing -Y on a short stem back to y = 0.05."""
    m = m or wheel_red
    ring(0, 0, 0, r, r * 0.11, m, flat, n=40)
    for k in range(spokes):
        a = k * tau / spokes + 0.3
        swept([(0, 0.004, 0), (r * 0.5 * cos(a), 0.006, r * 0.5 * sin(a)), (r * cos(a), 0, r * sin(a))], [r * 0.09, r * 0.07, r * 0.09], m, 8)
    cyl(0, 0.004, 0, r * 0.2, r * 0.3, m, flat, n=24)
    cyl(0, -0.012, 0, r * 0.1, 0.012, worn_casting, flat, n=6)
    cyl(0, 0.03, 0, r * 0.11, 0.05, brass, flat, n=16)


# --- Coal, ash and fire irons ---------------------------------------------------
@lru_cache(None)
def _lump(seed, m):
    """One broken piece of coal, about 1 across: uneven breaks whose edges
    have been knocked round on the way down the chute."""
    rng = Random(seed)
    pts = []
    count = 11 + seed % 6
    for i in range(count):
        z = 1 - 2 * (i + 0.5) / count
        a = i * 2.399963 + rng.uniform(-0.45, 0.45)
        r = sqrt(1 - z * z)
        k = rng.uniform(0.32, 0.54)
        pts.append(Vector((r * cos(a) * k * 1.15, r * sin(a) * k, z * k * 0.82)))
    import bmesh

    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    hull = bmesh.ops.convex_hull(bm, input=bm.verts)
    for v in [v for v in hull["geom_interior"] if isinstance(v, bmesh.types.BMVert)]:
        bm.verts.remove(v)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.3, verts=bm.verts[:], edges=bm.edges[:])
    broken = bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.045, offset_type="OFFSET", segments=1, affect="EDGES", profile=0.5, clamp_overlap=True)
    for f in broken["faces"]:
        f.smooth = True
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.normal_update()
    geo = data.meshes.new(m.name)
    bm.to_mesh(geo)
    bm.free()
    geo.materials.append(m)
    return geo


def lump(x, y, z, size, rng, m=coal_black):
    return obj(m.name, _lump(rng.randrange(12), m), (x, y, z), [rng.uniform(0, tau) for _ in range(3)], [size * rng.uniform(0.75, 1.25) for _ in range(3)])


def coal_heap(w, d, height, count=260, seed=11):
    """Coal tipped into a corner: highest at the back left (-x, +y), over a
    bed of slack. `height(u, v)` gives the pile's top, u and v from 0 to 1."""
    rng = Random(seed)
    nx, ny = 22, 20

    def top(u, v):
        return max(0.01, height(u, v) + 0.03 * noise.noise(Vector((u * 7, v * 7, 2.1))))

    verts = [((i / nx - 0.5) * w, (j / ny - 0.5) * d, top(i / nx, j / ny) - 0.042) for j in range(ny + 1) for i in range(nx + 1)]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh("Coal slack", verts, faces, coal_dust)
    for k in range(count):
        u, v = (k * 0.7548776 + 0.5) % 1, (k * 0.5698403 + 0.5) % 1
        # Mostly nuts, a few cobbles, and every other one no more than fines.
        size = rng.uniform(0.014, 0.034) if k % 2 else 0.038 + 0.1 * rng.random() ** 2.6
        margin = size * 0.62
        x = max(-w / 2 + margin, min(w / 2 - margin, (u - 0.5) * w))
        y = max(-d / 2 + margin, min(d / 2 - margin, (v - 0.5) * d))
        lump(x, y, top(x / w + 0.5, y / d + 0.5) - 0.03 + size * 0.24, size, rng)


def coal_shovel(length=0.98, handle=wood):
    """A caretaker's scoop standing on its blade, leaning along +Z. Origin at
    the tip of the blade, the hollow of the pan toward -Y."""
    rows = []
    for i in range(9):
        t = i / 8
        z = 0.33 * t
        half = 0.115 * (0.82 + 0.18 * min(1, t * 2.4)) * (1 - 0.35 * max(0, t - 0.86) / 0.14)
        wall = 0.05 * min(1, t * 1.6)
        rows.append([(half * u, 0.02 * t - wall * abs(u) ** 5 + 0.012 * (1 - u * u) * t, z) for u in (-1, -0.94, -0.8, -0.5, 0, 0.5, 0.8, 0.94, 1)])
    sheet(rows, 0.0022, casting, name=casting.name)
    # Socket, shaft and D grip.
    swept([(0, 0.03, 0.27), (0, 0.032, 0.33), (0, 0.03, 0.41), (0, 0.03, 0.47)], [0.012, 0.021, 0.02, 0.0175], casting, 16)
    top = length - 0.1
    with group((0, 0.03, 0)):
        lathe(0, 0, 0.42, [(0.0155, 0), (0.0165, 0.1), (0.0165, top - 0.6), (0.0155, top - 0.44), (0.0155, top - 0.42)], handle, 24)
        for s in (-1, 1):
            swept(spline([(0, 0, top - 0.03), (s * 0.012, 0, top), (s * 0.045, 0, top + 0.035), (s * 0.052, 0, top + 0.09)], 5, False), 0.007, casting, 10)
        cyl(0, 0, top + 0.088, 0.0145, 0.1, handle, side, n=24)


def poker(length=0.82):
    """A forged poker hanging by its ring, flat on XY, tip down."""
    ring(0, 0, 0.006, 0.02, 0.0045, casting, n=28)
    bar((0, -0.02, 0.006), (0, -length + 0.06, 0.006), 0.0062, casting, n=12)
    swept(spline([(0, -length + 0.06, 0.006), (0, -length + 0.02, 0.006), (0.012, -length, 0.006), (0.032, -length + 0.012, 0.006)], 4, False), [0.0062] * 9 + [0.005, 0.004, 0.003, 0.0015], casting, 10)


def ash_rake(length=0.86):
    """A flat-bladed rake for the ash pit, hanging flat on XY."""
    ring(0, 0, 0.006, 0.02, 0.0045, casting, n=28)
    bar((0, -0.02, 0.006), (0, -length, 0.006), 0.0062, casting, n=12)
    box(0, -length - 0.02, 0.012, 0.17, 0.05, 0.005, casting, 0.0015)
    box(0, -length + 0.004, 0.009, 0.03, 0.03, 0.012, casting, 0.004)


def flue_hook(length=0.34):
    """A thin rod with a small hooked end and a ring: for raking soot out of
    joints. Flat on XY, hook down."""
    ring(0, 0, 0.004, 0.014, 0.003, casting, n=24)
    bar((0, -0.014, 0.004), (0, -length, 0.004), 0.0036, casting, n=10)
    swept([(0, -length, 0.004), (0.002, -length - 0.012, 0.004), (0.014, -length - 0.015, 0.004), (0.026, -length - 0.008, 0.004)], [0.0036, 0.0034, 0.003, 0.0012], casting, 8)


def nail(length=0.06, m=casting):
    """A cut nail driven into a wall at the origin, standing out toward -Y."""
    bar((0, 0.01, 0), (0, -length, 0.008), 0.0028, m, n=8)
    ball(0, -length, 0.008, 0.0065, 0.003, 0.0065, m)


def ash_can(r=0.21, h=0.58, fill=0.72):
    """A ribbed, galvanised ash can with drop handles, two hoops, cold ash
    inside and a scoop hung over the rim. Its lid leans outside at +x."""
    n = 96
    def ribbed(z, rr, rib):
        return [((rr + rib * (0.5 + 0.5 * cos(24 * k * tau / n))) * cos(k * tau / n), (rr + rib * (0.5 + 0.5 * cos(24 * k * tau / n))) * sin(k * tau / n), z) for k in range(n)]

    taper = lambda z: r * (0.9 + 0.1 * z / h)
    rows = [ribbed(z, taper(z), rib) for z, rib in ((0.0, 0), (0.035, 0), (0.05, 0.007), (h * 0.5, 0.007), (h - 0.07, 0.007), (h - 0.055, 0), (h - 0.012, 0))]
    rows += [ribbed(h, taper(h) + 0.008, 0), ribbed(h + 0.006, taper(h) + 0.003, 0), ribbed(h, taper(h) - 0.004, 0)]
    rows += [ribbed(z, taper(z) - 0.004, 0) for z in (h * 0.86, h * fill)]
    loft(rows, galvanised, cap=(True, False), name=galvanised.name)
    for z in (0.02, h - 0.035):
        lathe(0, 0, z, [(taper(z) + 0.001, -0.012), (taper(z) + 0.006, -0.01), (taper(z) + 0.006, 0.01), (taper(z) + 0.001, 0.012)], galvanised, 64)
    # The ash, heaped a little off the middle.
    rings = []
    for q in (1, 0.8, 0.55, 0.3, 0.1):
        rings.append([(q * (taper(h * fill) - 0.005) * cos(k * tau / 24), q * (taper(h * fill) - 0.005) * sin(k * tau / 24), h * fill + 0.07 * (1 - q * q) + 0.014 * noise.noise(Vector((q * 5 * cos(k * tau / 24), q * 5 * sin(k * tau / 24), 0.4)))) for k in range(24)])
    loft(rings, ash, cap=(False, True), name=ash.name)
    rng = Random(3)
    for k in range(9):
        a, q = rng.uniform(0, tau), rng.uniform(0.1, 0.75) * r
        lump(q * cos(a), q * sin(a), h * fill + 0.07 * (1 - (q / r) ** 2), rng.uniform(0.02, 0.045), rng, ash)
    for s in (-1, 1):
        with group((0, s * (taper(h - 0.13) + 0.008), h - 0.13)):
            for e in (-1, 1):
                box(e * 0.05, 0, 0, 0.026, 0.01, 0.034, galvanised, 0.003)
            tube(spline([(-0.05, s * 0.008, 0), (-0.055, s * 0.02, -0.03), (-0.035, s * 0.022, -0.065), (0.035, s * 0.022, -0.065), (0.055, s * 0.02, -0.03), (0.05, s * 0.008, 0)], 4, False), 0.0045, tool_steel, res=2)
    # The scoop hangs inside the rim by its crooked handle.
    with group((-0.09, -(taper(h) - 0.02), h + 0.012), rot=(0.12, 0, 0)):
        sheet([[(0.05 * u, 0.04 * u * u * 0.5, -0.12 - 0.13 * t) for u in (-1, -0.8, -0.4, 0, 0.4, 0.8, 1)] for t in (0, 0.33, 0.66, 1)], 0.0015, galvanised, name=galvanised.name)
        swept(spline([(0, 0.004, -0.13), (0, 0.004, -0.06), (0, 0.0, 0.0), (0, -0.02, 0.014), (0, -0.038, 0.0), (0, -0.04, -0.03)], 4, False), 0.0055, tool_steel, 10)


def ash_can_lid(r=0.225):
    """The can's lid, lying flat, handle up."""
    lathe(0, 0, 0, [(r, 0), (r, 0.022), (r - 0.006, 0.027), (r * 0.8, 0.032), (r * 0.78, 0.038), (r * 0.45, 0.046), (r * 0.43, 0.052), (0, 0.055), (0, 0.052), (r - 0.012, 0.022), (r - 0.004, 0.001), (r, 0)], galvanised, 72)
    tube(spline([(-0.055, 0, 0.05), (-0.05, 0, 0.075), (0, 0, 0.082), (0.05, 0, 0.075), (0.055, 0, 0.05)], 4, False), 0.006, tool_steel)


# --- The bench ------------------------------------------------------------------
def carpenters_bench(w=1.4, d=0.42, h=0.88, m=wood, seed=5):
    """A joiner's bench: a thick planked top with dog holes, an apron with a
    drawer, bolted legs and a slatted shelf. Top at z = h."""
    mark("table", w=w, d=d, h=h)
    rng = Random(seed)
    planks = 3
    pw = d / planks
    for k in range(planks):
        box(0, (k - (planks - 1) / 2) * pw, h - 0.032 + rng.uniform(-0.0012, 0.0008), w, pw - 0.003, 0.062, m, 0.004)
    for x in (-w / 2 + 0.22, w / 2 - 0.45):
        cyl(x, -d / 2 + 0.06, h + 0.0004, 0.0125, 0.0012, peg_hole, n=24)
    for s in (-1, 1):
        for y in (-d / 2 + 0.06, d / 2 - 0.05):
            box(s * (w / 2 - 0.08), y, (h - 0.063) / 2, 0.085, 0.085, h - 0.063, m, 0.005)
            for z in (0.17, h - 0.13):
                lathe(s * (w / 2 - 0.08) , -d / 2 + 0.0165, z, [(0.0, 0.007), (0.011, 0.006), (0.013, 0.001), (0.013, 0.0)], casting, 20, flat)
        box(s * (w / 2 - 0.08), 0, h - 0.13, 0.045, d - 0.15, 0.1, m, 0.004)
        box(s * (w / 2 - 0.08), 0, 0.17, 0.045, d - 0.15, 0.09, m, 0.004)
    # Apron in two parts, with a drawer between them.
    a = w / 2 - 0.1225
    box(-a / 2 - 0.14, -d / 2 + 0.03, h - 0.135, a - 0.28, 0.028, 0.142, m, 0.003)
    box(a / 2 + 0.14, -d / 2 + 0.03, h - 0.135, a - 0.28, 0.028, 0.142, m, 0.003)
    box(0, -d / 2 + 0.024, h - 0.135, 0.545, 0.022, 0.134, m, 0.004)
    with group((0, -d / 2 + 0.013, h - 0.13)):
        # A pressed cup pull.
        grid = [[(0.045 * cos(t), -0.026 * sin(b) * sin(t) ** 0.6 if sin(t) > 0 else 0, -0.014 + 0.028 * cos(b) * (0.4 + 0.6 * sin(t))) for t in [pi * i / 10 for i in range(11)]] for b in [pi / 2 * j / 5 for j in range(6)]]
        sheet(grid, 0.0014, aged, name=aged.name)
        for s in (-1, 1):
            ball(s * 0.05, -0.001, 0.0, 0.0035, 0.002, 0.0035, aged)
    # A lower shelf of four slats.
    for k in range(4):
        box(0, (k - 1.5) * (d - 0.07) / 4, 0.226, w - 0.1, (d - 0.07) / 4 - 0.012, 0.02, m, 0.003)


def bench_vise():
    """A machinist's vise bolted to a bench top: origin on the top, jaws
    opening along Y with the screw's handle toward -Y."""
    lathe(0, 0.02, 0, [(0, 0), (0.072, 0), (0.074, 0.004), (0.074, 0.014), (0.066, 0.02), (0.05, 0.026), (0.046, 0.034), (0, 0.034)], vise_blue, 56)
    for k in range(3):
        a = k * tau / 3 + pi / 2
        cyl(0.061 * cos(a), 0.02 + 0.061 * sin(a), 0.02, 0.0085, 0.012, tool_steel, n=6)
    # Fixed half: a waisted body rising to the jaw, an anvil behind.
    loft(
        [
            rrect(0.07, 0.1, 0.02, 5, 0.03, 0, 0.03),
            rrect(0.062, 0.088, 0.02, 5, 0.052, 0, 0.032),
            rrect(0.08, 0.13, 0.018, 5, 0.075, 0, 0.045),
            rrect(0.084, 0.135, 0.016, 5, 0.098, 0, 0.047),
        ],
        vise_blue, name=vise_blue.name,
    )
    loft([rrect(0.104, 0.034, 0.008, 5, 0.092, 0, 0.0), rrect(0.112, 0.036, 0.008, 5, 0.112, 0, 0.0), rrect(0.112, 0.034, 0.007, 5, 0.132, 0, 0.001), rrect(0.104, 0.028, 0.006, 5, 0.1365, 0, 0.001)], vise_blue, name=vise_blue.name)
    box(0, 0.085, 0.101, 0.062, 0.05, 0.012, tool_steel, 0.003)
    # Slide and moving jaw.
    box(0, -0.075, 0.07, 0.046, 0.15, 0.04, vise_blue, 0.006)
    loft([rrect(0.07, 0.05, 0.014, 5, 0.045, 0, -0.075), rrect(0.086, 0.05, 0.012, 5, 0.075, 0, -0.068), rrect(0.112, 0.036, 0.008, 5, 0.108, 0, -0.052), rrect(0.112, 0.034, 0.007, 5, 0.132, 0, -0.05), rrect(0.104, 0.028, 0.006, 5, 0.1365, 0, -0.05)], vise_blue, name=vise_blue.name)
    for y in (-0.0185, -0.0325):
        box(0, y, 0.123, 0.108, 0.005, 0.023, tool_steel, 0.001)
    # Screw, boss and sliding bar.
    cyl(0, -0.105, 0.07, 0.0115, 0.1, tool_steel, flat, n=24)
    lathe(0, -0.15, 0.07, [(0, 0), (0.019, 0), (0.022, 0.004), (0.022, 0.026), (0.018, 0.03), (0, 0.03)], tool_steel, 32, flat)
    with group((0, -0.166, 0.07), rot=(0, 0.5, 0)):
        bar((-0.03, 0, 0), (0.13, 0, 0), 0.0055, tool_steel, n=16)
        for x in (-0.033, 0.133):
            ball(x, 0, 0, 0.0095, 0.0095, 0.0095, tool_steel)


def pegboard(w, h, pitch=0.038):
    """Hardboard with punched holes on XZ, front at y = 0, on two battens."""
    box(0, 0.003, 0, w, 0.006, h, peg, 0.001)
    for s in (-1, 1):
        box(s * (w / 2 - 0.05), 0.016, 0, 0.04, 0.02, h - 0.02, wood, 0.002)
        for z in (-h / 2 + 0.05, h / 2 - 0.05):
            ball(s * (w / 2 - 0.05), 0, z, 0.005, 0.002, 0.005, tool_steel)
    nx, nz = int((w - 0.03) / pitch), int((h - 0.03) / pitch)
    verts, faces = [], []
    for i in range(nx + 1):
        for j in range(nz + 1):
            x, z = (i - nx / 2) * pitch, (j - nz / 2) * pitch
            b = len(verts)
            verts += [(x + 0.0032 * cos(k * tau / 6), -0.0004, z + 0.0032 * sin(k * tau / 6)) for k in range(6)]
            faces.append(tuple(range(b, b + 6)))
    mesh("Peg holes", verts, faces, peg_hole)


def peg_hook(x, y):
    """A bent wire hook, out of the board (+Z) and up. On the XY plane."""
    tube([(x, y, 0), (x, y, 0.028), (x, y + 0.012, 0.034)], 0.0022, tool_steel)


# Each hand tool draws itself and returns the outline painted round it.
def claw_hammer():
    turned_along([(0.0, 0.010, 0.008), (0.006, 0.015, 0.012), (0.03, 0.0165, 0.0135), (0.09, 0.015, 0.012), (0.16, 0.0105, 0.009), (0.22, 0.0105, 0.0085), (0.3, 0.0115, 0.009), (0.327, 0.011, 0.0085)], wood, 18)
    y = 0.31
    n = 20
    rings = []
    for x, r, sq in ((-0.054, 0.0115, 0), (-0.052, 0.0135, 0), (-0.038, 0.0135, 0), (-0.034, 0.0105, 0), (-0.02, 0.0105, 0), (-0.015, 0.0135, 1), (0.013, 0.0135, 1), (0.018, 0.012, 1)):
        ring_ = []
        for k in range(n):
            a = k * tau / n
            c, s = cos(a), sin(a)
            q = 1 / max(abs(c), abs(s)) ** (0.8 * sq)
            ring_.append((x, y + r * c * q, r * s * q))
        rings.append(ring_)
    loft(rings, tool_steel, name=tool_steel.name)
    for s in (-1, 1):
        path = [(0.012, 0.31, 0.0065, 0.0112), (0.03, 0.31, 0.0068, 0.0098), (0.05, 0.303, 0.0075, 0.007), (0.066, 0.29, 0.008, 0.0045), (0.078, 0.271, 0.0082, 0.0014)]
        rows = []
        for i, (x, yy, z, t) in enumerate(path):
            half = 0.0062 - 0.0008 * i
            rows.append([(x, yy + t, s * z - half), (x, yy + t, s * z + half), (x, yy - t, s * z + half), (x, yy - t, s * z - half)])
        loft(rows, tool_steel, smooth=False, name=tool_steel.name)
    return spline([(-0.026, 0.0), (0, -0.013), (0.026, 0.0), (0.025, 0.1), (0.021, 0.27), (0.05, 0.277), (0.072, 0.252), (0.092, 0.268), (0.082, 0.31), (0.04, 0.335), (0, 0.342), (-0.06, 0.334), (-0.069, 0.31), (-0.06, 0.287), (-0.022, 0.283), (-0.025, 0.1)], 5)


def hand_saw():
    teeth = 74
    length = 0.56
    lower = []
    for k in range(teeth):
        x = length - (k + 0.5) * length / teeth
        lower += [(x + 0.0034, 0.0032), (x - 0.0028, 0)]
    with group((0.02, 0, 0.012)):
        plate([(0, 0.0045), (length, 0.0045)] + lower, 0.0011, saw_steel, bevel=0.0001, crisp=True)
        _blade(lambda t: 0.004, lambda t: 0.118 - 0.068 * t, length, 0.0011)
    grip = spline([(0.045, 0.012), (0.012, -0.012), (-0.03, -0.022), (-0.052, -0.045), (-0.075, -0.04), (-0.07, -0.012), (-0.088, 0.03), (-0.1, 0.082), (-0.118, 0.118), (-0.1, 0.139), (-0.07, 0.128), (-0.03, 0.134), (0.02, 0.13), (0.055, 0.108), (0.062, 0.07), (0.05, 0.045)], 5)
    hole = spline([(-0.018, 0.022), (-0.043, 0.012), (-0.056, 0.034), (-0.066, 0.078), (-0.058, 0.104), (-0.032, 0.104), (-0.016, 0.08), (-0.01, 0.05)], 5)
    with group((0, 0, 0.0015)):
        plate(grip, 0.022, wood, [hole], bevel=0.005)
        for x, y in ((0.03, 0.04), (0.008, 0.028), (0.035, 0.09), (0.008, 0.108)):
            lathe(x, y, 0.0215, [(0.0065, 0), (0.0062, 0.0014), (0, 0.0018)], brass, 20)
    return spline([(-0.12, 0.12), (-0.106, 0.156), (0.0, 0.15), (0.07, 0.134), (0.32, 0.105), (0.59, 0.066), (0.6, 0.03), (0.59, -0.012), (0.3, -0.012), (0.06, -0.012), (-0.02, -0.036), (-0.055, -0.062), (-0.092, -0.052), (-0.088, -0.012), (-0.104, 0.03), (-0.114, 0.08)], 5)


def adjustable_wrench(length=0.25):
    k = length / 0.25
    body = spline([(-0.004, 0.0), (0.004, 0.0), (0.0125, 0.008), (0.012, 0.03), (0.0105, 0.09), (0.0125, 0.15), (0.017, 0.172), (0.031, 0.19), (0.034, 0.205), (0.02, 0.214), (0.0065, 0.212), (0.004, 0.217), (0.0, 0.244), (-0.008, 0.25), (-0.024, 0.236), (-0.031, 0.214), (-0.026, 0.19), (-0.0165, 0.172), (-0.0125, 0.15), (-0.0105, 0.09), (-0.012, 0.03), (-0.0125, 0.008)], 5)
    hang = [(0.0055 * cos(a * tau / 14), 0.014 + 0.0055 * sin(a * tau / 14)) for a in range(14)]
    with group(scale=(k, k, k)):
        plate(body, 0.0085, tool_steel, [hang], bevel=0.0018)
        with group((0, 0, 0.0015)):
            plate(spline([(0.017, 0.2), (0.033, 0.2), (0.036, 0.215), (0.031, 0.234), (0.023, 0.245), (0.0165, 0.243), (0.016, 0.22)], 4), 0.0055, tool_steel, bevel=0.0012)
        lathe(0.006, 0.187, 0.005, [(0, -0.008), (0.0055, -0.008)] + [(0.0055 + 0.0009 * (j % 2), -0.007 + j * 0.0014) for j in range(11)] + [(0.0055, 0.008), (0, 0.008)], worn_casting, 24, (0, 0.35, 0))
        box(0, 0.09, 0.0086, 0.009, 0.09, 0.0008, casting, 0.0003)
    return [(x * k, y * k) for x, y in spline([(0, -0.011), (0.024, 0.005), (0.021, 0.09), (0.024, 0.155), (0.044, 0.188), (0.046, 0.222), (0.03, 0.257), (0.012, 0.243), (-0.006, 0.262), (-0.034, 0.246), (-0.044, 0.212), (-0.026, 0.165), (-0.021, 0.09), (-0.024, 0.005)], 5)]


def pipe_wrench():
    """A Stillson, 0.36 m, with a red-painted handle."""
    plate(spline([(-0.006, 0), (0.006, 0), (0.0155, 0.01), (0.0145, 0.05), (0.013, 0.14), (0.015, 0.235), (0.021, 0.262), (0.021, 0.287), (-0.02, 0.287), (-0.02, 0.262), (-0.015, 0.235), (-0.013, 0.14), (-0.0145, 0.05), (-0.0155, 0.01)], 5), 0.013, wheel_red, [[(0.006 * cos(a * tau / 14), 0.017 + 0.006 * sin(a * tau / 14)) for a in range(14)]], bevel=0.0025)
    with group((0, 0, 0.0125)):
        plate(spline([(-0.007, 0.05), (0.007, 0.05), (0.0065, 0.14), (0.0075, 0.225), (-0.0075, 0.225), (-0.0065, 0.14)], 5), 0.0012, worn_casting, bevel=0.0004)
    # Heel jaw with teeth, then the hook jaw over it.
    plate([(-0.02, 0.284), (0.021, 0.284)] + [(0.021 - 0.041 * (k + 0.5) / 9 + (0.0016 if j else -0.0016), 0.298 + (0.003 if j else 0)) for k in range(9) for j in (0, 1)], 0.013, tool_steel, bevel=0.0004, crisp=True)
    with group((0, 0, 0.002)):
        plate(spline([(0.012, 0.225), (0.02, 0.225), (0.021, 0.3), (0.024, 0.34), (0.016, 0.361), (-0.008, 0.364), (-0.028, 0.354), (-0.029, 0.341), (-0.012, 0.337), (0.004, 0.334), (0.0125, 0.32), (0.013, 0.29)], 5), 0.009, tool_steel, bevel=0.0012)
    lathe(0.0165, 0.25, 0.0065, [(0, -0.0085), (0.0125, -0.0085)] + [(0.0125 + 0.001 * (j % 2), -0.0075 + j * 0.0015) for j in range(11)] + [(0.0125, 0.0085), (0, 0.0085)], worn_casting, 28, flat)
    return spline([(0, -0.012), (0.027, 0.006), (0.025, 0.14), (0.027, 0.23), (0.042, 0.25), (0.032, 0.28), (0.036, 0.34), (0.022, 0.374), (-0.012, 0.378), (-0.042, 0.362), (-0.038, 0.33), (-0.031, 0.31), (-0.032, 0.26), (-0.027, 0.23), (-0.025, 0.14), (-0.027, 0.006)], 5)


def slip_pliers():
    for s in (-1, 1):
        swept(spline([(s * 0.026, 0.0, 0.006), (s * 0.03, 0.03, 0.006), (s * 0.025, 0.08, 0.006), (s * 0.007, 0.118, 0.006), (-s * 0.006, 0.132, 0.006)], 5, False), [0.0045] + [0.0062] * 12 + [0.0058] * 8, tool_steel, 12)
        with group((0, 0, 0.002 if s > 0 else 0.0062)):
            plate(spline([(-s * 0.012, 0.118), (s * 0.002, 0.112), (s * 0.0135, 0.126), (-s * 0.0005 + s * 0.012, 0.15), (s * 0.0065, 0.176), (s * 0.0005, 0.179), (s * 0.0006, 0.15), (-s * 0.008, 0.138)], 5), 0.0055, tool_steel, bevel=0.0012)
    cyl(0, 0.128, 0.0075, 0.0058, 0.013, worn_casting, n=22)
    return spline([(-0.036, -0.012), (-0.02, -0.006), (-0.018, 0.04), (0, 0.095), (0.018, 0.04), (0.02, -0.006), (0.036, -0.012), (0.042, 0.03), (0.034, 0.085), (0.023, 0.125), (0.018, 0.17), (0, 0.192), (-0.018, 0.17), (-0.023, 0.125), (-0.034, 0.085), (-0.042, 0.03)], 5)


def screwdriver(length=0.2, r=0.0115, m=wood):
    """Hangs tip down: handle at the top."""
    k = length * 0.42
    turned_along([(length, r * 0.55, r * 0.55, 0, r), (length - 0.002, r * 0.85, r * 0.85, 0, r), (length - 0.008, r, r, 0, r), (length - k * 0.5, r * 0.98, r * 0.98, 0, r), (length - k * 0.8, r * 0.68, r * 0.68, 0, r), (length - k * 0.9, r * 0.78, r * 0.78, 0, r), (length - k, r * 0.6, r * 0.6, 0, r)], m, 20)
    turned_along([(length - k + 0.012, r * 0.66, r * 0.66, 0, r), (length - k - 0.012, r * 0.5, r * 0.5, 0, r)], brass, 20)
    turned_along([(length - k - 0.01, r * 0.27, r * 0.27, 0, r), (0.016, r * 0.27, r * 0.27, 0, r), (0.008, r * 0.42, r * 0.16, 0, r), (0.0, r * 0.4, r * 0.05, 0, r)], tool_steel, 14)
    q = r + 0.009
    return spline([(0, -0.012), (q * 0.55, 0.0), (q * 0.55, length - k - 0.02), (q, length - k * 0.7), (q, length - 0.004), (0, length + 0.011), (-q, length - 0.004), (-q, length - k * 0.7), (-q * 0.55, length - k - 0.02), (-q * 0.55, 0.0)], 5)


def _blade(lower, upper, length, thick, m=saw_steel, nx=28, ny=5):
    """A flat steel blade between two edges, skinned in small squares with a
    light chart of its own: long thin triangles would smear the baked light
    along it."""
    verts, faces = [], []
    for z in (thick, 0):
        for j in range(ny + 1):
            for i in range(nx + 1):
                t = i / nx
                a, b = lower(t), upper(t)
                verts.append((t * length, a + (b - a) * j / ny, z))
    k = nx + 1
    for j in range(ny):
        for i in range(nx):
            q = j * k + i
            faces.append((q, q + 1, q + k + 1, q + k))
    back = len(verts) // 2
    rim = [i for i in range(nx + 1)] + [j * k + nx for j in range(1, ny + 1)] + [ny * k + i for i in range(nx - 1, -1, -1)] + [j * k for j in range(ny - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        faces.append((b, a, a + back, b + back))
    mesh(m.name, verts, faces, m)["gridded"] = (nx, ny, 150)


def try_square():
    box(0.012, 0.075, 0.009, 0.024, 0.15, 0.018, wood, 0.002)
    box(0.0247, 0.075, 0.009, 0.0016, 0.148, 0.0175, brass, 0.0004)
    with group((0.0225, 0, 0.0084)):
        _blade(lambda t: 0.107, lambda t: 0.149, 0.165, 0.0013, nx=12, ny=4)
    for y in (0.116, 0.128, 0.14):
        cyl(0.012, y, 0.0182, 0.0032, 0.0012, brass, n=16)
    return [(-0.011, -0.011), (0.036, -0.011), (0.036, 0.096), (0.198, 0.096), (0.198, 0.16), (-0.011, 0.16), (-0.011, 0.07)]


def bit_brace():
    path = spline([(0, 0.055, 0.022), (0, 0.098, 0.022), (0.012, 0.112, 0.022), (0.068, 0.124, 0.022), (0.078, 0.14, 0.022), (0.078, 0.228, 0.022), (0.068, 0.244, 0.022), (0.012, 0.256, 0.022), (0, 0.27, 0.022), (0, 0.312, 0.022)], 4, False)
    swept(path, 0.0052, tool_steel, 12)
    # The chuck: a steel shell, ringed for grip, closing on two hardened jaws.
    shell = [(0.01, 0.0075), (0.012, 0.0088), (0.021, 0.0122)]
    shell += [(0.0225 + 0.0027 * k + dz, r) for k in range(9) for dz, r in ((0.0, 0.0126), (0.0013, 0.0126), (0.0015, 0.0116), (0.0025, 0.0116))]
    shell += [(0.0472, 0.0126), (0.05, 0.0122), (0.056, 0.009), (0.068, 0.0085)]
    turned_along([(y, r, r, 0, 0.022) for y, r in shell], tool_steel, 28)
    for s in (-1, 1):
        box(s * 0.0033, 0.0045, 0.022, 0.0052, 0.013, 0.0085, casting, 0.0012)
    turned_along([(0.142, 0.008, 0.008, 0.078, 0.022), (0.15, 0.0125, 0.0125, 0.078, 0.022), (0.184, 0.0155, 0.0155, 0.078, 0.022), (0.218, 0.0125, 0.0125, 0.078, 0.022), (0.226, 0.008, 0.008, 0.078, 0.022)], wood, 22)
    turned_along([(0.306, 0.009, 0.009, 0, 0.022), (0.312, 0.02, 0.02, 0, 0.022), (0.324, 0.03, 0.03, 0, 0.022), (0.334, 0.029, 0.029, 0, 0.022), (0.343, 0.018, 0.018, 0, 0.022), (0.346, 0.004, 0.004, 0, 0.022)], wood, 28)
    # Out round the crank on one side and back inside it on the other.
    out = [(0, -0.013), (0.021, -0.002), (0.025, 0.03), (0.024, 0.062), (0.026, 0.088), (0.045, 0.1), (0.082, 0.106), (0.111, 0.13), (0.119, 0.184), (0.111, 0.238), (0.082, 0.263), (0.045, 0.269), (0.024, 0.28), (0.024, 0.296), (0.043, 0.312), (0.044, 0.332), (0.03, 0.353), (0, 0.36)]
    back = [(-0.03, 0.353), (-0.044, 0.332), (-0.043, 0.312), (-0.023, 0.296), (-0.016, 0.272), (-0.005, 0.25), (0.022, 0.239), (0.047, 0.227), (0.052, 0.184), (0.047, 0.142), (0.022, 0.129), (-0.006, 0.117), (-0.021, 0.095), (-0.024, 0.062), (-0.025, 0.03), (-0.021, -0.002)]
    return spline(out + back, 5)


def tool_board(w=1.4, h=0.72):
    """The caretaker's pegboard, front at y = 0, centred on XZ: every tool on
    its hook inside a painted outline."""
    pegboard(w, h)
    rack = [
        # builder, x, y of its origin, turn, hooks (tool frame)
        (hand_saw, -0.5, 0.115, 0.0, [(-0.04, 0.09)]),
        (claw_hammer, -0.6, -0.31, 0.0, [(-0.018, 0.293), (0.018, 0.293)]),
        (lambda: adjustable_wrench(0.25), -0.44, -0.31, 0.0, [(0, 0.016)]),
        (slip_pliers, -0.33, -0.31, 0.0, [(0, 0.098)]),
        (try_square, -0.25, -0.13, 0.0, [(0.06, 0.104)]),
        (pipe_wrench, 0.05, -0.32, 0.0, [(0, 0.018)]),
        (bit_brace, 0.18, -0.31, 0.0, [(0.03, 0.262)]),
        (lambda: screwdriver(0.24, 0.0125), 0.36, -0.29, 0.0, []),
        (lambda: screwdriver(0.2, 0.0115), 0.43, -0.25, 0.0, []),
        (lambda: screwdriver(0.16, 0.01), 0.49, -0.21, 0.0, []),
    ]
    for build, x, y, turn, hooks in rack:
        with on_wall(x, -0.001, y):
            with group((0, 0, 0.0035), rot=(0, 0, turn)):
                line = build()
            with group(rot=(0, 0, turn)):
                painted_line(line)
                for hx, hy in hooks:
                    peg_hook(hx, hy)
    # A slotted rail holds the screwdrivers by their shoulders.
    box(0.425, -0.02, -0.105, 0.21, 0.036, 0.014, wood, 0.002)


def pump_oiler():
    """A copper-bottomed oil can with a long bent spout."""
    lathe(0, 0, 0, [(0, 0), (0.044, 0), (0.046, 0.003), (0.046, 0.05), (0.044, 0.055), (0.034, 0.064), (0.017, 0.078), (0.013, 0.084), (0.013, 0.094), (0, 0.095)], copper, 48)
    ring(0, 0, 0.052, 0.0455, 0.0014, brass, n=48)
    path = spline([(0, 0, 0.09), (0.004, 0, 0.13), (0.03, 0, 0.19), (0.075, 0, 0.225), (0.1, 0, 0.228)], 6, False)
    swept(path, [0.0062 - 0.0044 * i / (len(path) - 1) for i in range(len(path))], copper, 12)
    swept(spline([(-0.044, 0, 0.045), (-0.075, 0, 0.055), (-0.083, 0, 0.035), (-0.07, 0, 0.012), (-0.045, 0, 0.01)], 5, False), 0.004, brass, 10)


def tin(r=0.05, h=0.12, m=tin_green, band=ivory, fill=None, seed=1):
    """An old tin with its lid off, kept for `fill`: "nails", "screws" or None."""
    lathe(0, 0, 0, [(0, 0.002), (r - 0.002, 0.002), (r, 0), (r, 0.004), (r - 0.0008, 0.006), (r - 0.0008, h - 0.004), (r + 0.0006, h - 0.002), (r, h), (r - 0.002, h - 0.001), (r - 0.002, h * 0.5), (0, h * 0.5)], m, 48)
    if band:
        lathe(0, 0, h * 0.5, [(r - 0.0003, -h * 0.2), (r - 0.0001, -h * 0.2), (r - 0.0001, h * 0.2), (r - 0.0003, h * 0.2)], band, 48)
    if fill:
        rng = Random(seed)
        cyl(0, 0, h * 0.72, r - 0.0025, 0.004, casting, n=32)
        for k in range(26 if fill == "nails" else 34):
            a, q = rng.uniform(0, tau), rng.uniform(0, r - 0.012)
            lean = rng.uniform(0.1, 0.5) if fill == "nails" else rng.uniform(0.9, 1.5)
            with group((q * cos(a), q * sin(a), h * (0.74 if fill == "nails" else 0.77) + rng.uniform(0, 0.012)), rot=(lean * cos(a), lean * sin(a), a)):
                size = 0.075 if fill == "nails" else 0.028
                cyl(0, 0, size * 0.2, 0.0014, size, worn_casting, n=6)
                cyl(0, 0, size * 0.7, 0.0036, 0.0016, worn_casting, n=10)


def enamel_mug():
    """A chipped white mug, half full of cold coffee."""
    r, h = 0.041, 0.082
    lathe(0, 0, 0, [(0, 0.003), (r - 0.006, 0.0), (r - 0.002, 0.003), (r, 0.01), (r, h - 0.004), (r + 0.002, h), (r - 0.001, h + 0.001), (r - 0.0025, h - 0.003), (r - 0.0025, 0.012), (r - 0.008, 0.006), (0, 0.006)], enamel_white, 56)
    ring(0, 0, h, r + 0.0004, 0.0019, enamel_blue, n=56)
    cyl(0, 0, h * 0.5, r - 0.003, 0.002, coffee, n=40)
    swept(spline([(r - 0.002, 0, h - 0.014), (r + 0.017, 0, h - 0.012), (r + 0.028, 0, h - 0.03), (r + 0.022, 0, 0.026), (r - 0.002, 0, 0.018)], 6, False), 0.0042, enamel_white, 12)


def paint_can(m=None, r=0.082, h=0.19):
    """A gallon of paint, its lid tapped back on."""
    lathe(0, 0, 0, [(0, 0.003), (r - 0.003, 0.003), (r, 0), (r, 0.006), (r - 0.0015, 0.008), (r - 0.0015, h - 0.008), (r + 0.001, h - 0.004), (r, h), (r - 0.006, h), (r - 0.008, h - 0.005), (r - 0.02, h - 0.006), (r - 0.022, h - 0.002), (0, h - 0.002)], galvanised, 56)
    if m:
        lathe(0, 0, 0, [(r - 0.0009, 0.02), (r - 0.0007, 0.02), (r - 0.0007, h - 0.028), (r - 0.0009, h - 0.028)], m, 56)
    for s in (-1, 1):
        cyl(s * (r + 0.002), 0, h - 0.045, 0.011, 0.007, galvanised, side, n=20)
    tube(spline([(-r - 0.006, 0, h - 0.045), (-r - 0.004, -0.045, h - 0.075), (-0.04, -r - 0.012, h - 0.1), (0.04, -r - 0.012, h - 0.1), (r + 0.004, -0.045, h - 0.075), (r + 0.006, 0, h - 0.045)], 5, False), 0.0016, tool_steel, res=1)


def tool_tote(w=0.5, d=0.21, h=0.27, m=wood):
    """A carpenter's open box with a dowel handle: a level, chisels and a
    folding rule inside."""
    end = [(-d / 2, 0), (d / 2, 0), (d / 2, h * 0.45), (0.028, h - 0.01), (0.012, h), (-0.012, h), (-0.028, h - 0.01), (-d / 2, h * 0.45)]
    for s in (-1, 1):
        with group((s * (w / 2 - 0.009) - 0.009, 0, 0), rot=(pi / 2, 0, pi / 2)):
            plate(end, 0.018, m, bevel=0.002, crisp=True)
    for s in (-1, 1):
        box(0, s * (d / 2 - 0.007), h * 0.215, w - 0.036, 0.014, h * 0.41, m, 0.002)
    box(0, 0, 0.01, w - 0.037, d - 0.03, 0.014, m, 0.002)
    cyl(0, 0, h - 0.028, 0.0135, w - 0.03, m, side, n=24)
    box(-0.02, -0.05, 0.062, 0.4, 0.024, 0.062, wood, 0.002, (0.12, 0, 0))
    for k, x in enumerate((-0.14, -0.09, 0.02)):
        with group((x, 0.035 + 0.012 * k, 0.03), rot=(0.25, 0.2 - 0.18 * k, 0)):
            bar((0, 0, 0), (0, 0, 0.09), 0.005, tool_steel, n=10)
            lathe(0, 0, 0.09, [(0.006, 0), (0.0115, 0.012), (0.0125, 0.05), (0.0145, 0.085), (0.012, 0.096), (0, 0.098)], wood, 24)
    for k in range(4):
        box(0.13, 0.01 + k * 0.006, 0.05, 0.2, 0.0045, 0.018, ivory if k % 2 else record_label, 0.001, (0.1, 0.12, 0))


def folded_rag(w=0.2, d=0.15, m=linen, seed=2):
    """An oily cloth dropped in a loose fold."""
    grids = []
    for layer in range(2):
        grid = []
        for j in range(9):
            row = []
            for i in range(11):
                u, v = i / 10, j / 8
                p = Vector((u * 3.1 + layer * 4, v * 2.7, seed * 1.3))
                z = 0.006 + 0.012 * layer + 0.012 * (noise.noise(p) + 0.6) + 0.02 * noise.noise(p * 0.7) * (u - 0.2)
                edge = 1 + 0.06 * noise.noise(p * 1.7)
                row.append(((u - 0.5) * w * edge * (1 - 0.18 * layer), (v - 0.5) * d * edge * (1 - 0.25 * layer) + 0.012 * layer, max(0.002, z)))
            grid.append(row)
        grids.append(grid)
    for g in grids:
        sheet(g, 0.0018, m, name=m.name, round_edge=False)


# --- The walls ------------------------------------------------------------------
def rubble_wall(length, z0, z1, holes=(), seed=1, stone=None, joint=None, back=0.3, dress=0.0):
    """A coursed rubble wall, its old limewash worn thin: x from 0 to `length`,
    facing -Y. The stones stand up to 3 cm proud of y = 0 and the raked mortar
    lies about 1 cm behind it, coming forward to y = 0 at the ends and round
    the openings. `holes` are (x0, x1, z0, z1) openings; the stones stop
    `dress` short of them, where a casing covers the rest."""
    stone = stone or fieldstone
    joint = joint or whitewash_joint
    rng = Random(seed)
    cuts = sorted({z0, z1, *[z for h in holes for z in h[2:] if z0 < z < z1]})
    # The mortar, pieced round the openings, over a solid core.
    for a, b in zip(cuts, cuts[1:]):
        for p, q in _clear(length, a, b, holes):
            box((p + q) / 2, (back + 0.03) / 2, (a + b) / 2, q - p, back - 0.03, b - a, joint, 0)
            _raked(p, q, a, b, length, z0, z1, holes, seed, joint)
    holes = [(a - dress, b + dress, c - (dress if c > z0 + 0.01 else 0), d + dress) for a, b, c, d in holes]
    cuts = sorted({z0, z1, *[z for h in holes for z in h[2:] if z0 < z < z1]})
    for a, b in zip(cuts, cuts[1:]):
        if b - a < 0.04:
            continue
        rows = max(1, round((b - a) / 0.205))
        shares = [rng.uniform(0.75, 1.3) for _ in range(rows)]
        total = sum(shares)
        z = a
        for s in shares:
            top = z + (b - a) * s / total
            for p, q in _clear(length, z, top, holes):
                x = p
                while x < q - 0.01:
                    w = rng.uniform(0.17, 0.52)
                    if q - (x + w) < 0.16:
                        w = q - x
                        if w > 0.6:
                            w /= 2
                    _stone(x + 0.005, x + w - 0.005, z + 0.004, top - 0.004, rng, stone)
                    x += w
            z = top


def mortar_fillet(x0, x1, top, rise=0.06, reach=0.062, m=None, seed=5):
    """Mortar struck off by trowel into the angle between a door casing, up
    both sides and over its head, and the rubble round it. The casing's outer
    edges are x0, x1 and `top`; it stands `rise` proud of the wall face, which
    is y = 0 with the room toward +Y. The outer edge laps the stones unevenly."""
    m = m or trowelled_joint
    across, step = 9, 0.022

    def run(a, b):
        n = max(2, round(abs(b - a) / step))
        return [a + (b - a) * i / n for i in range(n + 1)]

    # (a point on the casing's edge, the way out from it); mitred at the corners.
    way = [((x0, z), (-1, 0)) for z in run(0.0, top)[:-1]] + [((x0, top), (-1, 1))]
    way += [((x, top), (0, 1)) for x in run(x0, x1)[1:-1]] + [((x1, top), (1, 1))]
    way += [((x1, z), (1, 0)) for z in run(top, 0.0)[1:]]
    verts = []
    for (x, z), (u, v) in way:
        at = Vector((x * 5.0, z * 5.0, seed * 2.3))
        wide = reach * (1 + 0.24 * noise.noise(at) + 0.13 * noise.noise(at * 4.1))
        for i in range(across + 1):
            t = i / across
            # Dished a little by the trowel, and pressed thin at both edges.
            here = Vector(((x + u * t * wide) * 21, (z + v * t * wide) * 21, seed))
            lump = (0.0021 * noise.noise(here) + 0.0011 * noise.noise(here * 2.9)) * sin(pi * min(1.0, 0.12 + t))
            y = rise * (1 - t) ** 1.25 * (1 - 0.1 * sin(pi * t)) - 0.004 * t + lump
            verts.append((x + u * t * wide, y, z + v * t * wide))
    n = across + 1
    faces = [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(len(way) - 1) for i in range(across)]
    mesh("Mortar fillet", verts, faces, m, True)["gridded"] = (across, len(way) - 1, 110)


def _raked(p, q, a, b, length, z0, z1, holes, seed, m, step=0.045):
    """One piece of the mortar face: raked back by hand, never quite flat."""

    def lines(lo, hi, base):
        first, last = int((lo - base) / step) + 1, int((hi - base) / step - 1e-6)
        inner = [base + i * step for i in range(first, last + 1)]
        return [lo, *[t for t in inner if lo + 0.012 < t < hi - 0.012], hi]

    def deep(x, z):
        # How far from anything the mortar has to finish flush against.
        edge = min(x, length - x, z - z0, z1 - z)
        for x0, x1, h0, h1 in holes:
            edge = min(edge, max(x0 - x, x - x1, h0 - z, z - h1))
        t = max(0.0, min(1.0, edge / 0.05))
        at = Vector((x * 6.5, z * 6.5, seed * 3.7))
        return t * t * (3 - 2 * t) * (0.010 + 0.005 * noise.noise(at) + 0.003 * noise.noise(at * 3.1))

    us, vs = lines(p, q, 0.0), lines(a, b, z0)
    verts = [(u, deep(u, v), v) for v in vs for u in us]
    n = len(us)
    faces = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(vs) - 1) for i in range(n - 1)]
    mesh("Raked mortar", verts, faces, m, True)["gridded"] = (n - 1, len(vs) - 1, 74)
    # Its thickness, seen where an opening cuts through the wall.
    for x0, x1, h0, h1 in holes:
        for x in (x0, x1):
            if x in (p, q) and h0 < b - 1e-6 and h1 > a + 1e-6:
                box(x + (0.004 if x == p else -0.004), 0.0155, (a + b) / 2, 0.008, 0.029, b - a, m, 0)
        for z in (h0, h1):
            if z in (a, b) and p < x1 and q > x0:
                box((max(p, x0) + min(q, x1)) / 2, 0.0155, z + (0.004 if z == a else -0.004), min(q, x1) - max(p, x0), 0.029, 0.008, m, 0)


def _clear(length, a, b, holes):
    spans = [(0.0, length)]
    for x0, x1, h0, h1 in holes:
        if h0 < b - 1e-6 and h1 > a + 1e-6:
            spans = [t for p, q in spans for t in ((p, min(q, x0)), (max(p, x1), q)) if t[1] - t[0] > 0.02]
    return spans


def _stone(x0, x1, z0, z1, rng, tints):
    w, h = x1 - x0, z1 - z0
    nx, nz = max(4, round(w / 0.036)), max(4, round(h / 0.036))
    lip = min(rng.uniform(0.012, 0.02), w * 0.16, h * 0.16)
    us = [0, lip * 0.35, lip] + [lip + (w - 2 * lip) * i / nx for i in range(1, nx)] + [w - lip, w - lip * 0.35, w]
    vs = [0, lip * 0.35, lip] + [lip + (h - 2 * lip) * i / nz for i in range(1, nz)] + [h - lip, h - lip * 0.35, h]
    proud = rng.uniform(0.013, 0.021)
    crown = rng.uniform(0.002, 0.006)
    tilt_x, tilt_z = rng.uniform(-0.018, 0.018), rng.uniform(-0.03, 0.03)
    shift = Vector((rng.uniform(0, 90), rng.uniform(0, 90), 0))
    # Each corner worn or knocked round by a different amount.
    round_ = [min(rng.choice((0.03, 0.045, 0.06, 0.085)) * rng.uniform(0.8, 1.2), w * 0.45, h * 0.45) for _ in range(4)]
    # Nor is any side quite level or plumb.
    skew = [rng.uniform(-0.013, 0.003) for _ in range(8)]
    verts = []
    for j, v in enumerate(vs):
        for i, u in enumerate(us):
            ex, ez = min(u, w - u), min(v, h - v)
            r = round_[(u > w / 2) + 2 * (v > h / 2)]
            du = dv = 0.0
            if ex < r and ez < r:
                # The square corner of the grid drawn in to a true arc.
                a, b = 1 - ex / r, 1 - ez / r
                du = (a - a * sqrt(1 - b * b / 2)) * r * (1 if u < w / 2 else -1)
                dv = (b - b * sqrt(1 - a * a / 2)) * r * (1 if v < h / 2 else -1)
            p = Vector((u, v, 0)) * 6 + shift
            # Broad hollows, and the ridges where the mason's pick broke it.
            wave = noise.noise(p) * 0.005 + (abs(noise.noise(p * 1.9 + Vector((0, 0, 4)))) - 0.2) * 0.008 + noise.noise(p * 4.3) * 0.0022
            t = min(1.0, min(ex, ez) / lip)
            full = (1 - (2 * u / w - 1) ** 4) * (1 - (2 * v / h - 1) ** 4)
            y = 0.02 - (0.02 + proud + wave + crown * full + (u - w / 2) * tilt_x + (v - h / 2) * tilt_z) * sqrt(1 - (1 - t) ** 2)
            near = 1 - min(1.0, min(ex, ez) / 0.05)
            wob_x = (noise.noise(p * 0.9 + Vector((3, 7, 0))) * 0.008 + noise.noise(p * 2.7 + Vector((9, 1, 0))) * 0.004) * near
            wob_z = (noise.noise(p * 0.9 + Vector((5, 2, 8))) * 0.008 + noise.noise(p * 2.7 + Vector((1, 4, 6))) * 0.004) * near
            a, b = u / w, v / h
            sx = -(skew[0] * (1 - b) + skew[1] * b) * (1 - a) + (skew[2] * (1 - b) + skew[3] * b) * a
            sz = -(skew[4] * (1 - a) + skew[5] * a) * (1 - b) + (skew[6] * (1 - a) + skew[7] * a) * b
            verts.append((x0 + u + du + sx + wob_x, max(y, -0.0295), z0 + v + dv + sz + wob_z))
    n = len(us)
    faces = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(vs) - 1) for i in range(n - 1)]
    mesh("Stone", verts, faces, rng.choice(tints), True)["gridded"] = (n - 1, len(vs) - 1, 84)


# --- Light, music and weather ---------------------------------------------------
def pull_bulb(drop=0.35, glass=bulb_glass):
    """A bare bulb on a twisted cord from a ceiling at z = 0, with a pull
    chain. The glass can be a switched material."""
    lathe(0, 0, 0, [(0, 0), (0.036, 0), (0.036, -0.006), (0.03, -0.016), (0.012, -0.02), (0, -0.02)], enamel_white, 40)
    for k in range(2):
        tube([(0.0024 * cos(i * 0.9 + k * pi), 0.0024 * sin(i * 0.9 + k * pi), -0.018 - (drop - 0.018) * i / 40) for i in range(41)], 0.0021, dial_black, res=1)
    z = -drop
    lathe(0, 0, z, [(0, 0.004), (0.008, 0.002), (0.0115, -0.006), (0.017, -0.012), (0.0185, -0.016), (0.0185, -0.05), (0.02, -0.052), (0.02, -0.058), (0.0165, -0.06)], brass, 40)
    lathe(0, 0, z - 0.058, [(0.0135, 0), (0.014, -0.012), (0.018, -0.026), (0.0265, -0.042), (0.0305, -0.058), (0.0292, -0.074), (0.022, -0.087), (0.01, -0.0935), (0, -0.0945)], glass, 48)
    # Ball chain with a turned drop.
    for k in range(34):
        ball(0.024, 0, z - 0.032 - k * 0.0072, 0.0025, 0.0025, 0.0025, worn_casting)
    bar((0.024, 0, z - 0.03), (0.024, 0, z - 0.032 - 34 * 0.0072), 0.0013, worn_casting, n=8)
    cyl(0.0205, 0, z - 0.032, 0.0035, 0.007, brass, side, n=14)
    lathe(0.024, 0, z - 0.032 - 34 * 0.0072, [(0, 0.002), (0.004, -0.002), (0.006, -0.016), (0.0045, -0.024), (0, -0.026)], enamel_white, 20)


def gramophone(case=wood, label="Grade 7"):
    """A table gramophone with a petalled horn, a 78 on the turntable and the
    crank at its right (+X). The horn's mouth looks to -Y."""
    w = 0.36
    grained(loft([rrect(w + 0.03, w + 0.03, 0.012, 4, 0), rrect(w + 0.03, w + 0.03, 0.012, 4, 0.016), rrect(w + 0.012, w + 0.012, 0.01, 4, 0.024)], case, name=case.name))
    box(0, 0, 0.088, w - 0.006, w - 0.006, 0.13, case, 0.004)
    for k in range(4):
        with group(rot=(0, 0, k * pi / 2)):
            box(0, -w / 2 + 0.001, 0.088, w - 0.09, 0.006, 0.078, case, 0.0025)
            for s in (-1, 1):
                cyl(s * (w / 2 - 0.013), -w / 2 + 0.013, 0.088, 0.0125, 0.128, case, n=24)
    box(0, 0, 0.158, w + 0.022, w + 0.022, 0.016, case, 0.006)
    top = 0.166
    # Turntable, felt, record.
    c = (-0.02, -0.03)
    cyl(*c, top + 0.008, 0.128, 0.01, worn_casting, n=72)
    cyl(*c, top + 0.0145, 0.126, 0.004, baize, n=72)
    grooves = [(0.0, 0.0018), (0.036, 0.0018), (0.0365, 0.0014)]
    for k in range(16):
        q = 0.042 + k * 0.0049
        grooves += [(q, 0.0019), (q + 0.0024, 0.0014)]
    lathe(*c, top + 0.0166, [(0, 0)] + [(0.1245, 0), (0.1248, 0.0009), (0.122, 0.0019)] + list(reversed(grooves)), shellac, 72)
    cyl(*c, top + 0.0189, 0.0355, 0.0007, record_label, n=48)
    cyl(*c, top + 0.021, 0.0032, 0.007, steel, n=16)
    with group((c[0], c[1], top + 0.0194), rot=(0, 0, 0.7)):
        text(label, 0, 0.018, 0, 0.0115, ivory, "Serif-Italic", rot=(0, 0, 0))
        text("June 1947", 0, -0.02, 0, 0.0088, ivory, "Serif-Italic", rot=(0, 0, 0))
    # The bracket at the back, and the horn's elbow.
    bx, by = 0.105, 0.135
    lathe(bx, by, top, [(0, 0), (0.03, 0), (0.03, 0.006), (0.018, 0.012), (0.015, 0.02), (0.015, 0.075), (0.019, 0.08), (0.019, 0.095), (0, 0.095)], brass, 40)
    # Tone arm out over the record, with its sound box on edge.
    needle = (c[0] + 0.062, c[1] + 0.045)
    arm = spline([(bx, by, top + 0.08), (bx - 0.004, by - 0.03, top + 0.088), (bx - 0.02, by - 0.075, top + 0.082), (needle[0] + 0.008, needle[1] + 0.012, top + 0.062)], 6, False)
    swept(arm, [0.0125 - 0.005 * i / (len(arm) - 1) for i in range(len(arm))], brass, 16)
    with group((needle[0], needle[1], top + 0.05), rot=(0, 0.1, 0.6)):
        cyl(0, 0, 0, 0.026, 0.011, brass, flat, n=44)
        cyl(0, -0.0062, 0, 0.0215, 0.0016, ivory, flat, n=44)
        cyl(0, -0.0072, 0, 0.0045, 0.002, brass, flat, n=16)
        bar((0, -0.007, 0), (0, -0.007, -0.026), 0.0013, steel, n=8)
        bar((0, -0.007, -0.024), (0, -0.001, -0.0325), 0.0009, steel, n=6)
    # The horn: a neck, then a bell of nine petals.
    neck = spline([(bx, by, top + 0.09), (bx, by + 0.012, top + 0.15), (bx - 0.006, by + 0.012, top + 0.215), (bx - 0.02, by - 0.02, top + 0.275)], 6, False)
    swept(neck, [0.0135 + 0.0085 * (i / (len(neck) - 1)) ** 1.5 for i in range(len(neck))], horn_enamel, 20)
    with group(neck[-1], rot=(0.92, 0, 0.12)):
        petals, n = 9, 108
        profile = [(0.0, 0.0215), (0.05, 0.029), (0.1, 0.04), (0.15, 0.056), (0.195, 0.08), (0.23, 0.108), (0.256, 0.138), (0.272, 0.166), (0.28, 0.186)]

        def bell(z, r, by_=0.0):
            t = (r - 0.0215) / 0.165
            out = []
            for k in range(n):
                a = k * tau / n
                leaf = abs(sin(petals * a / 2))
                flare = 1 + 0.105 * t * (leaf ** 0.7 - 0.6)
                out.append(((r * flare - by_) * cos(a), (r * flare - by_) * sin(a), z + 0.02 * t * t * (leaf - 0.5)))
            return out

        # An open flare turns inside out in `loft`, so it is the outer skin
        # that needs its faces turned back.
        outside = loft([bell(z, r) for z, r in profile], horn_enamel, cap=(False, False), name=horn_enamel.name)
        outside.data.flip_normals()
        loft([bell(z + 0.0004, r, 0.0024) for z, r in profile], horn_inside, cap=(False, False), name=horn_inside.name)
        rim = bell(*profile[-1])
        tube(rim, 0.0021, brass, closed=True, res=1)
    # Crank.
    with group((w / 2 + 0.012, 0.02, 0.095)):
        cyl(-0.006, 0, 0, 0.013, 0.012, brass, side, n=28)
        swept(spline([(-0.01, 0, 0), (0.024, 0, 0), (0.036, 0, -0.008), (0.036, 0.02, -0.066), (0.044, 0.022, -0.074), (0.056, 0.022, -0.074)], 4, False), 0.0046, steel, 12)
        with group((0.078, 0.022, -0.074), rot=(0, pi / 2, 0)):
            lathe(0, 0, -0.024, [(0, 0), (0.0095, 0.001), (0.0125, 0.012), (0.0115, 0.036), (0.008, 0.046), (0, 0.047)], case, 28)


def drifted_snow(w=0.86, reach=0.15, height=0.045, seed=4):
    """Snow blown in under a door: x across the sill, y from 0 (the door)
    out toward +Y, feathering to nothing in crumbs and single grains."""
    nx, ny = 168, 20
    verts = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            # One smooth wedge, deepest where the gap is widest, that thins
            # away toward both jambs. Only the toe of it frays.
            lobes = 0.72 + 0.62 * noise.noise(Vector((u * 2.3 + seed, 0, 0))) + 0.2 * noise.noise(Vector((u * 5.1, 2, seed)))
            sides = min(1.0, sin(pi * u) * 1.9) ** 0.7
            fray = 0.26 * noise.noise(Vector((u * 13, 9, seed))) + 0.22 * noise.noise(Vector((u * 31, 4, seed))) + 0.09 * noise.noise(Vector((u * 71, 2, seed)))
            out = reach * max(0.12, lobes) * (0.16 + 0.84 * sides) * (1 + fray * v**5)
            top = height * (0.55 + 0.75 * max(0.0, 0.5 + noise.noise(Vector((u * 2.1, 5, seed))))) * sides
            # The toe wanders sideways too, so it doesn't fray into a comb.
            x, y = (u - 0.5) * w + 0.012 * v**2 * noise.noise(Vector((u * 24, v * 2.2, seed + 3))), v * out
            slope = (1 - v) ** 1.35 * (1 + 0.35 * v)
            crust = 0.0035 * noise.noise(Vector((x * 17, y * 17, seed))) + 0.0014 * noise.noise(Vector((x * 55, y * 55, seed)))
            z = top * slope + (crust + 0.0018) * (1 - v**3)
            verts.append((x, y, max(0.0006, z) if v < 1 and 0 < i < nx else -0.001))
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh("Snow", verts, faces, snow, True)
    rng = Random(seed)
    # Loose grains stay finer than the floor's light chart can blacken.
    for k in range(90):
        u = 0.5 + 0.46 * rng.uniform(-1, 1)
        far = reach * (0.55 + 0.8 * rng.random() ** 2) * min(1, sin(pi * u) * 2)
        size = rng.choice((0.0007, 0.0009, 0.0012)) * rng.uniform(0.8, 1.3)
        ball((u - 0.5) * w, far, size * 0.3, size, size * rng.uniform(0.7, 1.1), size * 0.6, snow)


def floor_drain(r=0.11):
    """A cast grate set flush in a concrete floor at z = 0."""
    lathe(0, 0, 0, [(r + 0.018, 0), (r + 0.016, 0.003), (r + 0.002, 0.003), (r, 0.0015), (0, 0.0015)], casting, 56)
    for k in range(-3, 4):
        half = sqrt(max(0.0, (r * 0.86) ** 2 - (k * r * 0.25) ** 2))
        box(0, k * r * 0.25, 0.0018, half * 2, r * 0.1, 0.0008, peg_hole, 0)


def push_broom(length=1.32, m=wood):
    """A wide floor broom standing on its bristles, handle up along +Z."""
    grained(loft([rrect(0.36, 0.062, 0.012, 4, z) for z in (0.075, 0.108)] + [rrect(0.34, 0.044, 0.012, 4, 0.115)], m, name=m.name))
    rng = Random(8)
    for i in range(30):
        for j in range(5):
            x, y = (i - 14.5) * 0.0118, (j - 2) * 0.0108
            bar((x, y, 0.08), (x + rng.uniform(-0.009, 0.009), y + rng.uniform(-0.007, 0.007), rng.uniform(0, 0.004)), 0.0034, bristle, n=5)
    swept([(0, 0.0, 0.1), (0, 0.0, 0.16)], [0.02, 0.0165], casting, 18)
    lathe(0, 0, 0.13, [(0.0135, 0), (0.014, length * 0.4), (0.0135, length - 0.16), (0.011, length - 0.14), (0, length - 0.137)], m, 20)


def balance_scale():
    """A shop balance: beam, two brass pans on chains, a drawer of weights in
    its base. Origin under the pillar."""
    box(0, 0, 0.022, 0.26, 0.12, 0.044, wood, 0.004)
    box(0, -0.061, 0.022, 0.12, 0.004, 0.028, wood, 0.0015)
    ball(0, -0.067, 0.022, 0.006, 0.006, 0.006, brass)
    lathe(0, 0, 0.044, [(0, 0), (0.03, 0), (0.03, 0.005), (0.016, 0.014), (0.0085, 0.026), (0.0075, 0.12), (0.0095, 0.125), (0.0075, 0.13), (0.0065, 0.262), (0.011, 0.27), (0.009, 0.285), (0, 0.292)], brass, 36)
    beam = 0.315
    with group((0, -0.012, beam), rot=(0, 0.025, 0)):
        with group((0, 0, 0), rot=(pi / 2, 0, 0)):
            plate(spline([(-0.165, 0.002), (-0.09, 0.012), (0, 0.02), (0.09, 0.012), (0.165, 0.002), (0.165, -0.004), (0.09, -0.002), (0, -0.008), (-0.09, -0.002), (-0.165, -0.004)], 5), 0.004, brass, bevel=0.0008)
            plate([(-0.002, -0.005), (0.002, -0.005), (0.0006, -0.13), (-0.0006, -0.13)], 0.0018, brass, bevel=0.0002)
        cyl(0, 0.004, 0, 0.007, 0.024, brass, flat, n=24)
        for s in (-1, 1):
            ring(s * 0.162, -0.002, -0.008, 0.007, 0.0014, brass, flat, n=20)
    for s in (-1, 1):
        x, z = s * 0.162, beam - 0.016 - s * 0.004
        for k in range(3):
            a = k * tau / 3 + 0.4
            tube([(x, -0.014, z), (x + 0.03 * cos(a), -0.014 + 0.03 * sin(a), z - 0.075), (x + 0.058 * cos(a), -0.014 + 0.058 * sin(a), z - 0.165)], 0.0011, brass, res=1)
        lathe(x, -0.014, z - 0.19, [(0, 0), (0.03, 0.002), (0.052, 0.012), (0.063, 0.025), (0.0645, 0.0265), (0.0615, 0.0265), (0.05, 0.014), (0.03, 0.0045), (0, 0.0028)], brass, 48)
    for k, (r, h) in enumerate(((0.013, 0.026), (0.0105, 0.02), (0.008, 0.015))):
        with group((0.057 + 0.029 * k, 0.03, 0.0438)):
            lathe(0, 0, 0, [(0, 0), (r, 0), (r, h), (r * 0.4, h + 0.003), (r * 0.35, h + 0.006), (r * 0.6, h + 0.01), (0, h + 0.012)], brass, 28)
