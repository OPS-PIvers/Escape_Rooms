"""Museum fittings: display cases, the document case, stanchions, label
stands, a map table with its glass plates, a gallery bench, an archive
cart, flat files, timeline bays, a keypad, exhibit panels, installation
partitions and the old building's oak and stone trim.

Every piece builds at the origin with its front toward -Y, like the rest
of the kit, unless its docstring says it hangs on a wall (then the wall
face is y = 0 and the piece stands on the -Y side). Glass the game draws
itself is modelled in the "Glazing" material, which the exporter skips
(rules.Rules.skipped), so the layout check still sees it.

First used by The Second Copy (art/second_copy/).
"""

from contextlib import nullcontext
from math import atan2, ceil, cos, exp, hypot, pi, sin, tan, tau

import studio
from studio import aged, ball, bar, box, brass, bronze, cyl, ebony, group, item, lathe, light, linen, mark, material, mesh, oak, ring, text, tube, wood

from props import finishes as F

# Glass the game draws live: skipped by the exporter, seen by the layout check.
_glass = None


def glazing():
    global _glass
    if _glass is None:
        _glass = material("Glazing", "dfe9e6", 0.05)
    return _glass


def trim(x, y, z, w, h, b, d, m):
    """Four rails with outside size w by h, in the wall plane (x, z). The
    level ones run on into the uprights as far as both edges are rounded,
    so no slit opens at a corner."""
    soft = min(0.004, b * 0.25)
    for side in (-1, 1):
        box(x + side * (w - b) / 2, y, z, b, d, h, m, soft)
        box(x, y, z + side * (h - b) / 2, w - 2 * b + 4 * soft, d, b, m, soft)


def moulding(x, y, z, w, steps, m_list):
    """A stepped horizontal moulding along x on a +Y wall face at y.
    steps: (dz, depth, height) from the wall face outward."""
    for (dz, d, h), m in zip(steps, m_list):
        box(x, y - d / 2, z + dz, w, d, h, m, 0.004)


# ---- Building trim -------------------------------------------------------


def course(w, z, d, h, m, bevel, ends):
    """One moulding along a wall, d proud of it. Where an end is flagged in
    `ends` another wall's runs into it at an inside corner: it stops at the
    other's face, and the left end's square is filled, so no light is
    baked on faces buried in the neighbour."""
    a, b = (d if e else 0.0 for e in ends)
    box((a - b) / 2, -d / 2, z, w - a - b, d, h, m, bevel)
    if a:
        box(-w / 2 + d / 2, -d / 2, z, d, d, h, m, 0)


def wainscot(w, h=1.05, panel=0.62, m=None, rail=None, ends=(0, 0)):
    """Oak panelled wainscot on a +Y wall face at y = 0, from x = -w/2 to
    w/2: base, raised fielded panels, chair rail and cap. Stands 0.06 m
    proud of the wall. `ends` flags the ends (left, right) that meet
    another wall's wainscot at an inside corner."""
    m = m or oak
    rail = rail or ebony
    # The backing starts inside the base: run to the floor, its light sheet
    # blends the dark down there into the foot of each stile.
    course(w, (0.158 + h) / 2, 0.06, h - 0.158, m, 0.003, ends)
    # Panels start past the corner, behind the neighbour's cap.
    left, right = (0.1 if e else 0.0 for e in ends)
    # Taller than they are wide, so every panel's grain stands upright.
    count = max(1, ceil((w - left - right) / min(panel, h - 0.35) - 0.02))
    pw = (w - left - right) / count
    for i in range(count):
        u = -w / 2 + left + (i + 0.5) * pw
        trim(u, -0.072, 0.18 + (h - 0.3) / 2, pw - 0.05, h - 0.36, 0.03, 0.03, rail)
        trim(u, -0.09, 0.18 + (h - 0.3) / 2, pw - 0.075, h - 0.39, 0.012, 0.014, m)
        box(u, -0.075, 0.18 + (h - 0.3) / 2, pw - 0.15, 0.03, h - 0.48, m, 0.015)
    for z, d, hh, mm in [
        (0.07, 0.11, 0.14, rail),
        (0.155, 0.085, 0.03, m),
        (h - 0.07, 0.095, 0.04, rail),
        (h - 0.03, 0.11, 0.05, m),
        (h + 0.008, 0.125, 0.018, m),
    ]:
        course(w, z, d, hh, mm, 0.004, ends)


def base_moulding(w, m=None, ends=(0, 0)):
    """A stone or timber skirting on a +Y wall face at y = 0."""
    m = m or ebony
    course(w, 0.11, 0.07, 0.22, m, 0.004, ends)
    # The bead along its top stands off the wall.
    a, b = (0.07 if e else 0.0 for e in ends)
    box((a - b) / 2, -0.055, 0.235, w - a - b, 0.03, 0.03, m, 0.006)


def cornice(w, z, m=None, accent=None, ends=(0, 0)):
    """A stepped plaster and oak cornice at height z on a +Y wall face."""
    m = m or oak
    accent = accent or ebony
    for dz, d, h, mm in [
        (-0.18, 0.05, 0.06, accent),
        (-0.12, 0.09, 0.05, m),
        (-0.07, 0.14, 0.035, accent),
        (-0.035, 0.2, 0.05, m),
        (0.0, 0.26, 0.04, accent),
    ]:
        course(w, z + dz, d, h, mm, 0.005, ends)


def pilaster(h, w=0.42, m=None, cap=None, dado=None, back=0.0):
    """A flat pilaster on a +Y wall face: plinth, fluted shaft, capital.
    With `dado` (a height) it stands on a pedestal that tall instead, for
    a wall with wainscot: the wainscot stops against the pedestal's die,
    pedestal_half(w) either side of the centre. `back` runs it that far
    into the wall behind, for a corner where two walls meet at an angle."""
    m = m or F.limestone
    cap = cap or F.limestone_dark

    def slab(z, ww, d, hh, mm, b):
        box(0, (back - d) / 2, z, ww, d + back, hh, mm, b)

    if dado:
        # Pedestal: plinth, die and cap, deeper than the wainscot.
        slab(0.12, w + 0.12, 0.15, 0.24, cap, 0.008)
        slab(dado / 2, w + 0.08, 0.13, dado, cap, 0.006)
        trim(0, -0.133, (0.24 + dado - 0.06) / 2, w - 0.12, dado - 0.42, 0.03, 0.008, m)
        slab(dado - 0.03, w + 0.12, 0.16, 0.06, cap, 0.008)
        slab(dado + 0.025, w + 0.04, 0.12, 0.05, cap, 0.006)
        foot = dado + 0.15
    else:
        slab(0.25, w + 0.1, 0.14, 0.5, cap, 0.008)
        slab(0.52, w + 0.06, 0.17, 0.04, cap, 0.006)
        foot = 0.625
    # The shaft: a core, and its face cut with round-ended flutes.
    top = h - 0.425
    low, high = foot - 0.11, h - 0.31
    box(0, (back - 0.07) / 2, h / 2, w, 0.07 + back, h, m, 0.004)
    _fluted(w, low, high, foot, top, 0.1, m)
    for dz, ww, d, hh in [(-0.3, w + 0.03, 0.12, 0.05), (-0.22, w + 0.08, 0.15, 0.1), (-0.1, w + 0.14, 0.19, 0.06), (-0.04, w + 0.18, 0.22, 0.08)]:
        slab(h + dz, ww, d, hh, cap, 0.006)


def _fluted(w, low, high, foot, top, d, m, flutes=5, deep=0.023):
    """A pilaster's face as one skin, standing d off the wall from z = low
    to high, with round flutes hollowed into it between foot and top."""
    pitch = w / flutes
    r = pitch * 0.36
    turn = [i / 8 * 2 - 1 for i in range(9)]
    xs = [-w / 2]
    for i in range(flutes):
        c = -w / 2 + pitch * (i + 0.5)
        xs += [c + r * sin(t * pi / 2) for t in turn]
    xs.append(w / 2)
    ends = [r * (1 - cos(k * pi / 10)) for k in range(6)]
    run = top - foot - 2 * r
    n = max(1, round(run / 0.12))
    zs = [low, foot - 0.004] + [foot + e for e in ends] + [foot + r + run * k / n for k in range(1, n)] + [top - e for e in ends[::-1]] + [top + 0.004, high]
    # Flats and hollows apart, so the arrises between them stay sharp.
    strips = [[xs[0], xs[1]]]
    for i in range(flutes):
        a = 1 + 9 * i
        strips += [xs[a : a + 9], [xs[a + 8], xs[a + 9]]]
    verts, faces = [], []

    def sheet(rows):
        a, k = len(verts), len(rows[0])
        verts.extend(p for row in rows for p in row)
        faces.extend((a + j * k + i, a + j * k + i + 1, a + (j + 1) * k + i + 1, a + (j + 1) * k + i) for j in range(len(rows) - 1) for i in range(k - 1))

    for n_, strip in enumerate(strips):
        rows = []
        for z in zs:
            # How far into a rounded end this row lies.
            v = max(0.0, foot + r - z, z - (top - r))
            mid = (strip[0] + strip[-1]) / 2
            rows.append([(x, -d + (deep * max(0.0, 1 - ((x - mid) ** 2 + v * v) / (r * r)) ** 0.5 if n_ % 2 else 0.0), z) for x in strip])
        sheet(rows)
    for s in (-1, 1):
        side = [(s * w / 2, -d), (s * w / 2, -0.066)][::s]
        sheet([[(*p, z) for p in side] for z in zs])
    # The stone's bedding runs level across the hollows: a room that lays a
    # stone picture on by which way a face looks would break it up on their
    # curving sides, so the skin carries that picture's coordinates itself
    # (metres times STONE_SPAN, each shaft cut from its own part of the bed).
    global _shafts
    _shafts += 1
    du, dv = 0.05 + _shafts * 0.137 % 0.8, 0.05 + _shafts * 0.311 % 0.5

    def along(x, y):
        # Straight across the front, hollows and all (following their depth
        # would stand still down one side of each and smear the stone into
        # bricks), then on round the corner down the sides.
        return x if abs(x) < w / 2 - 1e-6 else (w / 2 + y + d) * (1 if x > 0 else -1)

    mesh(m.name, verts, faces, m, uv=[(du + along(x, y) * STONE_SPAN, dv + z * STONE_SPAN) for x, y, z in verts])


# A stone picture's coordinates per metre in _fluted's UVs. The room's shader
# multiplies them up again (assets/js/second_copy/view.js: times 8, for 0.62
# repeats a metre).
STONE_SPAN = 0.62 / 8
_shafts = 0


def pedestal_half(w):
    """Half the width of pilaster(dado=...)'s die: where wainscot stops."""
    return (w + 0.08) / 2


# ---- Cases ----------------------------------------------------------------


def _plinth(w, d, h, m, back=None):
    """A recessed kick plinth and a cabinet body with a top moulding. The
    panels on the +Y face stop at height `back`, below a drawer."""
    box(0, 0, 0.05, w - 0.08, d - 0.08, 0.1, ebony, 0.004)
    # The body stops just under the top moulding's face, which caps it.
    box(0, 0, 0.1 + (h - 0.104) / 2, w, d, h - 0.104, m, 0.004)
    for z, grow, hh in [(0.11, 0.02, 0.025), (h - 0.012, 0.03, 0.024)]:
        box(0, 0, z, w + grow, d + grow, hh, ebony, 0.006)
    # Raised panels on the long faces and the ends.
    count = max(1, round(w / 0.55))
    for s in (-1, 1):
        for i in range(count):
            x = -w / 2 + w * (i + 0.5) / count
            with group((x, s * (d / 2), 0), rot=(0, 0, 0 if s < 0 else pi)):
                # A dark moulding, a bead inside it and a fielded panel.
                foot, top = 0.21, back if back and s > 0 else h - 0.09
                zc, tall = (foot + top) / 2, top - foot
                trim(0, -0.009, zc, w / count - 0.08, tall, 0.024, 0.02, ebony)
                trim(0, -0.006, zc, w / count - 0.128, tall - 0.048, 0.012, 0.014, m)
                box(0, -0.004, zc, w / count - 0.2, 0.024, tall - 0.12, m, 0.012)
        with group((s * (w / 2), 0, 0), rot=(0, 0, s * pi / 2)):
            zc = 0.12 + (h - 0.12) / 2
            trim(0, -0.009, zc, d - 0.12, h - 0.3, 0.024, 0.02, ebony)
            trim(0, -0.006, zc, d - 0.168, h - 0.348, 0.012, 0.014, m)
            box(0, -0.004, zc, d - 0.24, 0.024, h - 0.42, m, 0.012)


def vitrine(w=1.6, d=0.8, h=0.9, hood=0.38, lining=None, glow=0.0):
    """An island table case: oak cabinet, felt deck, bronze-framed glass
    hood (the glass is live). `glow` lights the deck from slim strips under
    the hood's top rails, this many watts each side. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h + hood)
    lining = lining or F.case_felt
    _plinth(w, d, h, oak)
    box(0, 0, h + 0.008, w - 0.06, d - 0.06, 0.016, lining, 0.002)
    # Bronze hood frame: posts at the corners, rails top and bottom.
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (w / 2 - 0.012), sy * (d / 2 - 0.012), h + hood / 2, 0.022, 0.022, hood, bronze, 0.003)
    for z in (h + 0.012, h + hood - 0.01):
        for sy in (-1, 1):
            box(0, sy * (d / 2 - 0.012), z, w, 0.024, 0.022, bronze, 0.003)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.012), 0, z, 0.024, d, 0.022, bronze, 0.003)
    g = glazing()
    box(0, 0, h + hood - 0.004, w - 0.04, d - 0.04, 0.008, g, 0)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.016), h + hood / 2, w - 0.04, 0.008, hood - 0.03, g, 0)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.016), 0, h + hood / 2, 0.008, d - 0.04, hood - 0.03, g, 0)
    # A brass lock plate on one end.
    box(w / 2 + 0.002, 0, h - 0.06, 0.006, 0.05, 0.07, brass, 0.002)
    if glow:
        for sy in (-1, 1):
            y, z = sy * (d / 2 - 0.034), h + hood - 0.026
            # In a bronze channel from post to post, its lens underneath.
            # Flush with the channel: from the side, a lens standing below it
            # is a bright line too thin to draw whole.
            box(0, y, z + 0.004, w - 0.046, 0.02, 0.014, bronze, 0.002)
            box(0, y, z - 0.0018, w - 0.09, 0.013, 0.003, studio.opalescent, 0)
            with item("lights"):
                light((0, y - sy * 0.004, z - 0.008), glow, "fff0dc", w * 0.85, (0, -sy * d * 0.1, h), 0.012)


def document_case(drawer="case-drawer", w=1.32, d=0.86, h=0.82, tilt=0.26, glow=0.0):
    """The slant-topped case for a large document: an oak cabinet whose
    glass deck tips toward the viewer at `tilt` radians, a felt bed, a
    low conservation light inside the hood, and a loading drawer in the
    back (item `drawer`) that the game slides out. The front is -Y.
    mark('furniture')."""
    mark("furniture", w=w, d=d, h=h + 0.3)
    _plinth(w, d, h, oak, back=h - 0.22)
    rise = d * 0.9 * sin(tilt)
    with group((0, 0, h + 0.02 + rise / 2), rot=(tilt, 0, 0)):
        # Felt bed and bronze frame round the glass.
        box(0, 0, -0.03, w - 0.1, d * 0.9 / cos(tilt) - 0.08, 0.03, F.document_felt, 0.004)
        for sy in (-1, 1):
            box(0, sy * (d * 0.45 - 0.015), 0.02, w - 0.04, 0.03, 0.05, bronze, 0.004)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.035), 0, 0.02, 0.03, d * 0.9 - 0.01, 0.05, bronze, 0.004)
        box(0, 0, 0.04, w - 0.1, d * 0.9 - 0.06, 0.008, glazing(), 0)
        # Cheeks that follow the slope, standing 2 cm proud of the frame,
        # deep enough below to meet the cabinet at the back.
        drop = (rise + 0.04) * cos(tilt) + 0.03
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.02), -0.012, (0.065 - drop) / 2, 0.04, d * 0.9, 0.065 + drop, oak, 0.004)
            box(sx * (w / 2 - 0.02), -0.012, 0.0675, 0.05, d * 0.9 + 0.01, 0.012, ebony, 0.003)
    # The raised back, panelled on its outer face, with an ebony cap, and
    # a corner post where each cheek meets it.
    top = h + rise + 0.08
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.02), d / 2 - 0.06, (h + top) / 2, 0.04, 0.08, top - h, oak, 0.004)
        # Its own cap, up against the back's.
        box(sx * (w / 2 - 0.02), d / 2 - 0.0775, top, 0.05, 0.055, 0.025, ebony, 0.004)
    box(0, d / 2 - 0.02, (h + top) / 2, w, 0.04, top - h, oak, 0.004)
    trim(0, d / 2 + 0.004, (h + top) / 2, w - 0.12, top - h - 0.07, 0.022, 0.012, ebony)
    box(0, d / 2 + 0.002, (h + top) / 2, w - 0.2, 0.008, top - h - 0.15, oak, 0.006)
    box(0, d / 2 - 0.02, top, w + 0.02, 0.06, 0.025, ebony, 0.004)
    # The loading drawer in the back face, with brass pulls and a lock.
    with item(drawer):
        box(0, d / 2 + 0.012, h - 0.12, w - 0.24, 0.024, 0.13, oak, 0.004)
        trim(0, d / 2 + 0.026, h - 0.12, w - 0.3, 0.1, 0.014, 0.006, ebony)
        for x in (-0.3, 0.3):
            bar((x - 0.05, d / 2 + 0.05, h - 0.12), (x + 0.05, d / 2 + 0.05, h - 0.12), 0.007, brass)
            for e in (-0.05, 0.05):
                cyl(x + e, d / 2 + 0.035, h - 0.12, 0.008, 0.03, brass, rot=(pi / 2, 0, 0), n=12)
        cyl(0, d / 2 + 0.03, h - 0.12, 0.016, 0.012, brass, rot=(pi / 2, 0, 0), n=16)
    if glow:
        light((0, 0.1, h + rise + 0.12), glow, "ffe2b8", 0.4, (0, -0.1, h), 0.1)


def wall_case(w=1.4, h=2.2, d=0.42, shelves=2, light_power=2.2, shelf_m=None, bay_power=0.0):
    """A tall wall case on a +Y wall face at y = 0: oak carcass and
    cornice, glass front (live), felt back and glass shelves, lit from
    the cornice (light_power in watts). With `shelf_m`, solid shelves of
    that material with a lip; with `bay_power`, a hidden strip light
    under each shelf's front edge lighting the bay below."""
    mark("furniture", w=w, d=d, h=h)
    box(0, -d / 2, 0.08, w - 0.06, d - 0.04, 0.16, ebony, 0.004)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.04), -d / 2, h / 2, 0.08, d, h, oak, 0.004)
    box(0, -d / 2, 0.2, w, d, 0.08, oak, 0.004)
    box(0, -d / 2, h - 0.08, w, d, 0.16, oak, 0.004)
    for dz, grow, hh in [(0.0, 0.04, 0.04), (0.03, 0.07, 0.03), (0.055, 0.1, 0.03)]:
        box(0, -d / 2 - grow / 2, h + dz, w + grow, d + grow, hh, ebony if dz else oak, 0.006)
    box(0, -0.015, h / 2, w - 0.16, 0.03, h - 0.4, F.case_felt, 0.002)
    for i in range(shelves):
        z = 0.24 + (h - 0.4) * (i + 1) / (shelves + 1)
        if shelf_m:
            box(0, -d / 2 + 0.02, z - 0.005, w - 0.16, d - 0.08, 0.02, shelf_m, 0.003)
            box(0, -d + 0.07, z - 0.012, w - 0.16, 0.018, 0.034, oak, 0.003)
        else:
            box(0, -d / 2 + 0.02, z, w - 0.18, d - 0.08, 0.01, glazing(), 0)
        if bay_power:
            box(0, -d + 0.1, z - 0.02, w - 0.3, 0.012, 0.006, brass, 0.001)
            light((0, -d + 0.1, z - 0.03), bay_power, "ffe7c4", 0.25, (0, -d / 2 + 0.05, z - 0.5), 0.04)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.1), -0.06, z - 0.01, 0.02, 0.03, 0.02, brass, 0.002)
    box(0, -d + 0.02, h / 2 + 0.02, w - 0.16, 0.008, h - 0.4, glazing(), 0)
    for x in (-w / 2 + 0.085, w / 2 - 0.085):
        box(x, -d + 0.02, h / 2 + 0.02, 0.012, 0.02, h - 0.4, bronze, 0.002)
    light((0, -d / 2, h - 0.2), light_power, "ffe7c4", 0.3, (0, -d / 2, 0.4), 0.06)


# ---- Rope and labels ------------------------------------------------------


def stanchion(x=0.0, y=0.0):
    """A brass rope post with a weighted base and a ball top."""
    with group((x, y, 0)):
        mark("furniture", w=0.3, d=0.3, h=0.95)
        lathe(0, 0, 0, [(0, 0), (0.15, 0), (0.15, 0.015), (0.13, 0.03), (0.06, 0.055), (0.025, 0.08), (0, 0.085)], aged, n=40)
        cyl(0, 0, 0.5, 0.022, 0.84, brass, n=24)
        lathe(0, 0, 0.9, [(0, 0), (0.035, 0.0), (0.04, 0.02), (0.03, 0.035), (0.0, 0.035)], brass, n=24)
        ball(0, 0, 0.955, 0.04, 0.04, 0.04, brass)
        ring(0, 0, 0.88, 0.024, 0.006, brass)


def rope(a, b, sag=0.08, z=0.86):
    """A velvet rope hung between two stanchions at (x, y)."""
    (x0, y0), (x1, y1) = a, b
    pts = []
    for i in range(9):
        t = i / 8
        pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - sag * 4 * t * (1 - t)))
    tube(pts, 0.016, F.rope_velvet, bezier=True)
    for x, y in (a, b):
        cyl(x, y, z, 0.02, 0.05, brass, n=12)


def label_stand(lines, w=0.42, title_size=0.03, body_size=0.016):
    """A bronze label lectern, 1 m tall, its plate tipped toward the
    viewer. lines[0] is the title; the rest are set smaller. Text is
    type, not artwork. mark('furniture')."""
    mark("furniture", w=w, d=0.3, h=1.05)
    lathe(0, 0, 0, [(0, 0), (0.13, 0), (0.13, 0.012), (0.11, 0.022), (0.03, 0.04), (0, 0.045)], bronze, n=32)
    cyl(0, 0, 0.465, 0.018, 0.85, bronze, n=16)
    # The plate leans back, its face up toward a standing reader; the post
    # meets a bracket on its back, behind the lower half.
    with group((0, 0, 0.94), rot=(-0.55, 0, 0)):
        box(0, 0.026, -0.06, 0.08, 0.03, 0.06, bronze, 0.003)
        box(0, 0, 0, w + 0.03, 0.022, 0.3, bronze, 0.004)
        box(0, -0.013, 0, w, 0.006, 0.27, F.label_card, 0.001)
        if lines:
            # Type a hair (0.4 mm) proud of the card, as on exhibit_panel:
            # any further and the baker reads the letters as occluders and
            # smudges the card round them.
            text(lines[0], 0, -0.0164, 0.1, title_size, ebony, "Serif-Bold")
            for i, line in enumerate(lines[1:]):
                text(line, 0, -0.0164, 0.055 - i * body_size * 1.55, body_size, ebony, "Serif-Regular")


def exhibit_panel(w, h, title, lines=(), field=None, frame=None, title_size=0.07, body_size=0.032, z=1.5, title_drop=0.12, body_drop=0.25):
    """A framed graphic panel on a +Y wall face at y = 0, centred at
    height z. The field is a flat colour (a placeholder until the
    archival picture for it arrives); the heading and lines are type,
    the heading title_drop and the first line body_drop below the top
    edge (smaller for a small caption)."""
    field = field or F.panel_cream
    frame = frame or ebony
    box(0, -0.02, z, w, 0.04, h, field, 0.003)
    trim(0, -0.035, z, w + 0.05, h + 0.05, 0.035, 0.03, frame)
    trim(0, -0.048, z, w + 0.01, h + 0.01, 0.01, 0.01, aged)
    # Type sits a hair proud of the field, so a picture light above throws
    # no second, shadow copy of every line.
    text(title, 0, -0.0404, z + h / 2 - title_drop, title_size, ebony, "Serif-Bold")
    for i, line in enumerate(lines):
        text(line, 0, -0.0404, z + h / 2 - body_drop - i * body_size * 1.6, body_size, ebony, "Serif-Regular")


def picture_frame(w, h, z=1.5, field=None, mat_m=None, frame=None, image=None):
    """A gilt-and-ebony frame with a cream mat on a +Y wall face, the
    picture area a flat placeholder (field) until its image arrives.
    `image` is (print material, uv) for the picture, as art.get gives."""
    field = field or F.placeholder_print
    mat_m = mat_m or linen
    frame = frame or ebony
    box(0, -0.015, z, w + 0.16, 0.03, h + 0.16, mat_m, 0.002)
    if image:
        # 2 mm proud of the board behind it: closer, the two fight for
        # depth seen from across a room and the board's weave shows through.
        # Its edges stop short of the picture's, or they show as dashes.
        box(0, -0.032, z, w - 0.008, 0.004, h - 0.008, mat_m, 0)
        studio.plane((0, -0.036, z), w, h, image[0], image[1])
    else:
        box(0, -0.032, z, w, 0.004, h, field, 0)
    for dy, grow, b, m in [(-0.04, 0.24, 0.05, frame), (-0.052, 0.2, 0.015, studio.gold), (-0.06, 0.18, 0.01, frame)]:
        trim(0, dy, z, w + grow, h + grow, b, 0.03, m)


def picture_light(w=0.5, power=3.0, tint="ffd9a6"):
    """A brass picture light on a +Y wall face at y = 0, arm down to a
    hood that throws light on the wall below it."""
    box(0, -0.01, 0, 0.08, 0.02, 0.05, brass, 0.004)
    tube([(0, -0.02, 0), (0, -0.12, 0.04), (0, -0.2, 0.02)], 0.008, brass, bezier=True)
    with group((0, -0.2, 0.02)):
        box(0, 0, 0, w, 0.05, 0.03, brass, 0.008)
        cyl(0, -0.005, -0.012, 0.012, w - 0.04, studio.opalescent, rot=(0, pi / 2, 0), n=12)
        for sx in (-1, 1):
            box(sx * w / 2, 0, -0.01, 0.01, 0.06, 0.05, brass, 0.003)
    light((0, -0.18, -0.02), power, tint, w * 0.8, (0, 0.05, -0.8), 0.04)


# ---- The map table and its plates ----------------------------------------


def map_table(w=2.0, d=1.25, h=0.86, bed=None, drawer=None, image=None):
    """An oak map table with a raised lip round a sunken map bed. The
    bed is a flat placeholder until the archival map arrives: `image`,
    (print material, uv) as picture_frame takes it, lays it on the bed,
    its top edge to the far side (+Y). With `drawer`, a shallow drawer
    (that item) slides out of the front apron. mark('furniture')."""
    bed = bed or F.placeholder_map
    mark("furniture", w=w, d=d, h=h)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * (w / 2 - 0.09), sy * (d / 2 - 0.09), 0, [(0, 0), (0.045, 0), (0.05, 0.04), (0.04, 0.09), (0.035, 0.45), (0.045, 0.62), (0.05, 0.7), (0.0, 0.7)], oak, n=24)
    # Apron rails, the front one opened round the drawer.
    az, ah = h - 0.12, 0.12
    box(0, d / 2 - 0.07, az, w - 0.1, 0.04, ah, oak, 0.004)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.07), 0, az, 0.04, d - 0.1, ah, oak, 0.004)
    dw = 0.64
    if drawer:
        side = w / 2 - 0.05 - (dw / 2 + 0.01)
        for sx in (-1, 1):
            box(sx * (dw / 2 + 0.01 + side / 2), -d / 2 + 0.07, az, side, 0.04, ah, oak, 0.004)
        # Runners the drawer slides on.
        for sx in (-1, 1):
            box(sx * (dw / 2 + 0.02), -d / 2 + 0.36, az - ah / 2 + 0.01, 0.03, 0.6, 0.02, oak, 0.002)
        with item(drawer):
            box(0, -d / 2 + 0.06, az, dw - 0.006, 0.022, ah - 0.014, oak, 0.004)
            trim(0, -d / 2 + 0.048, az, dw - 0.06, ah - 0.05, 0.01, 0.004, ebony)
            box(0, -d / 2 + 0.33, az - ah / 2 + 0.016, dw - 0.03, 0.52, 0.01, oak, 0.002)
            for sx in (-1, 1):
                box(sx * (dw / 2 - 0.022), -d / 2 + 0.33, az - 0.01, 0.012, 0.52, ah - 0.04, oak, 0.002)
            box(0, -d / 2 + 0.584, az - 0.01, dw - 0.05, 0.012, ah - 0.04, oak, 0.002)
            box(0, -d / 2 + 0.33, az - ah / 2 + 0.022, dw - 0.06, 0.48, 0.002, F.drawer_baize, 0)
            bar((-0.06, -d / 2 + 0.03, az), (0.06, -d / 2 + 0.03, az), 0.006, brass)
            for e in (-0.06, 0.06):
                cyl(e, -d / 2 + 0.04, az, 0.007, 0.02, brass, rot=(pi / 2, 0, 0), n=12)
    else:
        box(0, -d / 2 + 0.07, az, w - 0.1, 0.04, ah, oak, 0.004)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.05), 0.12, w - 0.2, 0.04, 0.05, oak, 0.004)
    box(0, 0, h - 0.045, w, d, 0.03, oak, 0.006)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.035), h + 0.015, w, 0.07, 0.04, ebony, 0.008)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.035), 0, h + 0.015, 0.07, d - 0.14, 0.04, ebony, 0.008)
    box(0, 0, h - 0.028, w - 0.14, d - 0.14, 0.004, bed, 0)
    if image:
        studio.plane((0, 0, h - 0.0255), w - 0.14, d - 0.14, image[0], image[1], rot=(0, 0, 0))
    # A map keeper's brass rule let into the front lip, cut in centimetres
    # and numbered every ten.
    n = int(w * 0.6 / 0.1)
    with group((0, -d / 2 + 0.03, h + 0.0352)):
        box(0, 0, 0.0006, n * 0.1 + 0.03, 0.034, 0.0022, brass, 0.0006)
        for k in range(n * 10 + 1):
            x = (k / 10 - n / 2) * 0.1
            ln = 0.012 if k % 10 == 0 else 0.0085 if k % 5 == 0 else 0.0055
            box(x, 0.0165 - ln / 2, 0.0018, 0.0011 if k % 10 == 0 else 0.0008, ln, 0.0003, studio.ink, 0)
            if k % 10 == 0:
                text(str(k), x, -0.0072, 0.0021, 0.0125, studio.ink, "Sans-Bold", rot=(0, 0, 0))


def plate(label, w=0.62, d=0.44):
    """One etched glass plate, lying flat: a frosted slab with a bronze
    edge and its treaty set in type on the front edge band."""
    box(0, 0, 0.004, w, d, 0.008, F.plate_glass, 0.002)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.006), 0.0045, w, 0.012, 0.009, bronze, 0.002)
    text(label, 0, -d / 2 + 0.045, 0.0092, 0.028, ebony, "Serif-Bold", rot=(0, 0, 0))


def plate_rack(labels, items, w=0.74, d=0.5, h=0.86):
    """A low oak rack beside the map table holding the plates on slatted
    shelves, one plate per item name. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.02), 0, h / 2, 0.04, d, h, oak, 0.004)
    box(0, d / 2 - 0.01, h / 2, w, 0.02, h, oak, 0.004)
    box(0, 0, h + 0.012, w + 0.03, d + 0.02, 0.024, ebony, 0.005)
    box(0, 0, 0.05, w - 0.08, d - 0.04, 0.1, ebony, 0.004)
    n = len(labels)
    step = (h - 0.2) / n
    for i, (label, name) in enumerate(zip(labels, items)):
        z = 0.14 + i * step
        box(0, 0, z, w - 0.06, d - 0.04, 0.014, oak, 0.003)
        with item(name), group((0, -0.01, z + 0.007)):
            plate(label, w - 0.12, d - 0.1)


# ---- Seating ---------------------------------------------------------------


def gallery_bench(length=1.8, d=0.52, h=0.46):
    """A backless gallery bench: oak frame on turned legs, a buttoned
    leather top. A seat that faces no table, on purpose."""
    with studio.marking(free=True):
        mark("seat", seat=h)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * (length / 2 - 0.08), sy * (d / 2 - 0.07), 0, [(0, 0), (0.03, 0), (0.035, 0.03), (0.026, 0.08), (0.022, 0.25), (0.03, 0.3), (0.034, h - 0.12), (0.0, h - 0.12)], oak, n=20)
    box(0, 0, h - 0.1, length - 0.06, d - 0.06, 0.08, oak, 0.006)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.07), 0.12, length - 0.2, 0.03, 0.03, oak, 0.004)
    box(0, 0, 0.12, 0.03, d - 0.16, 0.03, oak, 0.004)
    from props.exhibits import tufted_pads  # It imports this module.

    with group((0, 0, h - 0.066)):
        tufted_pads(length, d, 0.066)
    box(0, 0, h - 0.072, length + 0.012, d + 0.012, 0.012, ebony, 0.003)


# ---- Storage --------------------------------------------------------------


def archive_cart(w=1.05, d=0.6, h=1.0, shelves=(0.2, 0.55, 0.9)):
    """A grey steel archive cart: three shelves with lips, corner posts,
    a push handle at one end and four casters. Things on it are built
    by the caller on the shelf heights. mark('furniture')."""
    mark("furniture", w=w + 0.2, d=d, h=h + 0.05)
    m = F.cart_grey
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (w / 2 - 0.015), sy * (d / 2 - 0.015), (h + 0.08) / 2, 0.03, 0.03, h - 0.08, m, 0.004)
            # A swivel caster under each post: top plate, swivel, fork
            # and a rubber wheel on an axle.
            with group((sx * (w / 2 - 0.02), sy * (d / 2 - 0.02), 0)):
                box(0, 0, 0.074, 0.05, 0.05, 0.012, F.chrome, 0.002)
                cyl(0, 0, 0.062, 0.014, 0.012, F.chrome, n=16)
                box(0, 0, 0.054, 0.04, 0.036, 0.006, F.chrome, 0.001)
                for fx in (-1, 1):
                    box(fx * 0.019, 0.004, 0.041, 0.004, 0.034, 0.03, F.chrome, 0.001)
                cyl(0, 0.008, 0.032, 0.006, 0.042, F.chrome, rot=(0, pi / 2, 0), n=10)
                cyl(0, 0.008, 0.032, 0.032, 0.026, F.rubber, rot=(0, pi / 2, 0), n=24)
    for z in shelves:
        box(0, 0, z, w, d, 0.02, m, 0.004)
        for sy in (-1, 1):
            box(0, sy * (d / 2 - 0.005), z + 0.02, w, 0.01, 0.03, m, 0.002)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.005), 0, z + 0.02, 0.01, d, 0.03, m, 0.002)
    # Push handle at +x: painted arms, a collar where each holds the grip.
    for sy in (-1, 1):
        bar((w / 2, sy * 0.2, h - 0.08), (w / 2 + 0.14, sy * 0.2, h - 0.04), 0.012, m)
        cyl(w / 2 + 0.14, sy * 0.2, h - 0.04, 0.0195, 0.034, m, rot=(pi / 2, 0, 0), n=20)
    bar((w / 2 + 0.14, -0.22, h - 0.04), (w / 2 + 0.14, 0.22, h - 0.04), 0.016, F.rubber)


def folder(w=0.62, d=0.46, board=None, label="", label_m=None):
    """A closed archival folder lying flat, front edge toward -Y, with a
    typed label on its cover."""
    board = board or F.archival_board
    box(0, 0, 0.006, w, d, 0.012, board, 0.002)
    box(0, 0, 0.0125, w - 0.004, d - 0.004, 0.001, board, 0)
    box(-w / 2 + 0.006, 0, 0.006, 0.012, d - 0.01, 0.0125, ebony, 0.002)
    if label:
        box(0.08, -d / 4, 0.0135, 0.26, 0.07, 0.001, label_m or linen, 0)
        text(label, 0.08, -d / 4, 0.0142, 0.017, ebony, "Sans-Regular", rot=(0, 0, 0))


def flat_file(w=1.3, d=0.95, drawers=8, h=0.9, *, prefix=None):
    """A steel flat-file cabinet of shallow map drawers on a plinth,
    each drawer with a pull and a label holder. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    m = F.cart_grey
    box(0, 0, 0.05, w - 0.06, d - 0.06, 0.1, F.black_plastic, 0.004)
    if prefix:
        # Real runners need an open carcase. Give every drawer a moving
        # group numbered from the top. Plain museum cases stay static.
        for side in (-1, 1):
            box(side*(w/2-.008),.005,h/2+.05,.016,d-.01,h-.1,m,.003)
        box(0,d/2-.009,h/2+.05,w-.032,.018,h-.1,m,.003)
        box(0,0,.119,w-.032,d,.038,m,.003)
        # A dark rail behind the gap over each front, so what lies in the
        # drawers never shows through it.
        for i in range(1, drawers + 1):
            box(0,-d/2+.022,.14+(h-.14)/drawers*i,w-.034,.018,.011,F.black_plastic,0)
    else:
        box(0, 0.01, h / 2 + 0.05, w, d - 0.02, h - 0.1, m, 0.006)
    box(0, 0, h + 0.012, w + 0.02, d + 0.02, 0.025, m, 0.006)
    step = (h - 0.14) / drawers
    for i in range(drawers):
        z = 0.14 + step * (i + 0.5)
        number = drawers - i
        with item(prefix + str(number)) if prefix else nullcontext():
            box(0, -d / 2 + 0.004, z, w - 0.04, 0.012, step - (0.004 if prefix else 0.008), m, 0.003)
            box(0, -d / 2 - 0.006, z, 0.3, 0.015, 0.02, F.chrome, 0.004)
            box(-0.4, -d / 2 - 0.003, z, 0.09, 0.006, 0.035, F.chrome, 0.001)
            box(-0.4, -d / 2 - 0.006, z, 0.08, 0.002, 0.026, linen, 0)
            if prefix:
                text("%02d" % number, -.4, -d/2-.0075, z, .019, F.keycap, "Sans-Bold")
                bottom = z - step/2+.012
                box(0,-.014,bottom,w-.06,d-.055,.008,m,.001)
                for side in (-1,1):
                    box(side*(w/2-.033),-.014,bottom+.027,.007,d-.055,.053,m,.001)
                for j in range(2):
                    dx=(w-.12)*(.25 if j else -.25)
                    box(dx,-.084,bottom+.011,(w-.15)/2,d-.225,.012,F.pages,.001)
                    box(dx,-.14,bottom+.018,(w-.185)/2,d-.35,.001,F.copy_paper,.0002)
                    box(dx,-.288,bottom+.0195,.338,.019,.001,F.poly_blue,0)
                    text("MEDIA   /   %02d" % number,dx,-.317,bottom+.019,.019,F.keycap,"Sans-Bold",rot=(0,0,0))



def wall_phone_shelf(w=0.34, m=None):
    """A small shelf on steel brackets on a +Y wall face at y = 0, 0.95 m
    high, for a staff telephone. `m` is the shelf (default powder-coated
    steel, for back rooms; pass oak for a public space)."""
    m = m or F.shelf_steel
    box(0, -0.13, 0.95, w, 0.26, 0.02, m, 0.003)
    box(0, -0.255, 0.935, w, 0.01, 0.03, m, 0.002)
    for sx in (-1, 1):
        with group((sx * (w / 2 - 0.04), 0, 0.95)):
            box(0, -0.008, -0.1, 0.03, 0.016, 0.2, F.cart_grey, 0.003)
            bar((0, -0.016, -0.18), (0, -0.2, -0.015), 0.008, F.cart_grey)
            for z in (-0.05, -0.15):
                cyl(0, -0.017, z, 0.006, 0.003, F.alu, rot=(pi / 2, 0, 0), n=10)


def archive_shelving(w=1.2, d=0.6, h=2.6, levels=6, seed=1, both=False, start=1):
    """A bay of steel archival shelving, front to -Y: angle uprights with
    slot strips, lipped steel shelves, X bracing at the back, and the
    collection: lidded record cartons, blue-grey document boxes with
    labelled ends and finger holes, stacks of flat map boxes and rolled
    drawings. `both` fills it to be reached from both faces (a
    free-standing range: no bracing). Box numbers count from `start`.
    mark('furniture')."""
    from random import Random

    rnd = Random(seed)
    mark("furniture", w=w, d=d, h=h)
    # Uprights: steel angles at each corner, slots on the front faces.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (w / 2 - 0.018), sy * (d / 2 - 0.018)
            box(x, y + sy * 0.0165, h / 2, 0.036, 0.003, h, F.shelf_steel, 0.001)
            box(x + sx * 0.0165, y, h / 2, 0.003, 0.036, h, F.shelf_steel, 0.001)
            box(x, y + sy * 0.018, h / 2 + 0.02, 0.008, 0.001, h - 0.12, F.slot_dark, 0)
            box(x, y, 0.01, 0.05, 0.05, 0.02, F.black_plastic, 0.003)
    if not both:
        for z0, z1 in ((0.15, h / 2), (h / 2, h - 0.1)):
            for s in (-1, 1):
                bar((-s * (w / 2 - 0.04), d / 2 - 0.01, z0), (s * (w / 2 - 0.04), d / 2 - 0.01, z1), 0.004, F.shelf_steel, n=8)
    step = (h - 0.12) / (levels - 1)
    number = start
    faces = (-1, 1) if both else (-1,)
    for i in range(levels):
        z = 0.12 + i * step
        box(0, 0, z, w - 0.01, d - 0.01, 0.003, F.shelf_steel, 0)
        for sy in (-1, 1):
            box(0, sy * (d / 2 - 0.012), z - 0.012, w - 0.04, 0.003, 0.03, F.shelf_steel, 0.001)
        if i == levels - 1:
            # The top shelf: flat map boxes, too big for anything else.
            for k in range(rnd.randint(2, 4)):
                box(rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), z + 0.03 + k * 0.055, w - 0.1, d - 0.08, 0.05, rnd.choice((F.archive_grey, F.archive_blue)), 0.004)
            continue
        clear = step - 0.05
        kind = rnd.choice(("cartons", "boxes", "boxes", "boxes", "rolls")) if i else "cartons"
        for face in faces:
            depth = d - 0.06 if not both else d / 2 - 0.04
            yc = face * (d / 2 - 0.03 - depth / 2) if both else 0.0
            if kind == "cartons":
                for k in range(3):
                    x = (k - 1) * 0.37
                    m = F.carton_buff
                    with group((x, yc + rnd.uniform(-0.02, 0.01), z + 0.0015), rot=(0, 0, rnd.uniform(-0.03, 0.03) + (pi if face > 0 else 0))):
                        ch = min(0.26, clear - 0.04)
                        box(0, 0, ch / 2, 0.31, min(0.39, depth), ch, m, 0.005)
                        box(0, 0, ch - 0.02, 0.322, min(0.4, depth + 0.01), 0.045, m, 0.005)
                        box(0, -min(0.39, depth) / 2 - 0.001, ch * 0.62, 0.09, 0.002, 0.03, F.slot_dark, 0)
                        box(0, -min(0.39, depth) / 2 - 0.002, ch * 0.35, 0.14, 0.002, 0.07, F.label_card, 0)
                        text("%04d" % (2000 + number * 7), 0, -min(0.39, depth) / 2 - 0.0035, ch * 0.35, 0.028, ebony, "Mono-Regular")
                        number += 1
            elif kind == "boxes":
                n = int((w - 0.08) / 0.135)
                for k in range(n):
                    if rnd.random() < 0.12:
                        continue
                    x = -w / 2 + 0.04 + 0.0675 + k * 0.135
                    bh = min(0.27, clear - 0.03)
                    m = F.archive_blue if rnd.random() < 0.75 else F.archive_grey
                    with group((x, yc, z + 0.0015), rot=(0, 0, (pi if face > 0 else 0) + rnd.uniform(-0.02, 0.02))):
                        bd = min(0.4, depth)
                        box(0, 0, bh / 2, 0.125, bd, bh, m, 0.004)
                        box(0, -bd / 2 - 0.001, bh * 0.62, 0.075, 0.002, 0.05, F.label_card, 0)
                        text("%02d" % (number % 100), 0, -bd / 2 - 0.0025, bh * 0.62, 0.026, ebony, "Mono-Regular")
                        cyl(0, -bd / 2 - 0.001, bh * 0.3, 0.012, 0.003, F.slot_dark, rot=(pi / 2, 0, 0), n=12)
                        number += 1
            else:
                for k in range(rnd.randint(5, 8)):
                    r = rnd.uniform(0.035, 0.05)
                    x = -w / 2 + 0.1 + k * (w - 0.2) / 7
                    # Round ends: the player sees these end-on, close by.
                    with group((x, yc, z + 0.0015 + r), rot=(pi / 2, 0, rnd.uniform(-0.05, 0.05))), studio.up_close():
                        _paper_roll(r, depth - 0.02, F.copy_paper if k % 3 else F.carton_buff)


def _paper_roll(r, length, paper):
    """A roll of drawings wound on a hollow card core, lying along Z and
    centred on the origin, a few loose turns showing at its ends."""
    ln, rc, ri = length / 2, r * 0.44, r * 0.36
    turns = [(rc + (r - rc) * t, 0.0016 * (k % 2)) for k, t in enumerate((0, 0.22, 0.24, 0.5, 0.53, 0.78, 0.8))]
    end = [(q, dz) for q, dz in turns] + [(r - 0.0015, 0), (r, 0.0015)]
    lathe(0, 0, 0, [(q, -ln + dz) for q, dz in end] + [(q, ln - dz) for q, dz in end[::-1]], paper, n=40)
    for s in (-1, 1):
        core = [(ri, s * (ln - 0.06)), (ri, s * (ln + 0.002)), (rc, s * (ln + 0.002)), (rc, s * (ln - 0.004))]
        lathe(0, 0, 0, core if s < 0 else core[::-1], F.carton_buff, n=28)
        cyl(0, 0, s * (ln - 0.06), ri, 0.002, F.slot_dark, n=20)


def dehumidifier():
    """A floor-standing dehumidifier on castors, front to -Y: rounded
    white case, a dark intake grille, a control strip and a carry
    handle. mark('furniture')."""
    mark("furniture", w=0.4, d=0.3, h=0.66)
    box(0, 0, 0.35, 0.38, 0.28, 0.58, F.laminate, 0.02)
    box(0, 0, 0.645, 0.3, 0.2, 0.02, F.laminate, 0.008)
    box(0, -0.141, 0.3, 0.3, 0.004, 0.34, F.slot_dark, 0.002)
    for k in range(14):
        box(0, -0.144, 0.15 + k * 0.022, 0.3, 0.003, 0.006, F.laminate, 0.001)
    box(0, -0.141, 0.56, 0.26, 0.004, 0.05, F.black_plastic, 0.002)
    box(-0.07, -0.144, 0.56, 0.05, 0.003, 0.02, F.screen_dark, 0.001)
    for x in (0.03, 0.07, 0.11):
        cyl(x, -0.144, 0.56, 0.008, 0.004, F.keycap, rot=(pi / 2, 0, 0), n=10)
    box(0, 0.06, 0.672, 0.16, 0.03, 0.025, F.black_plastic, 0.008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(sx * 0.15, sy * 0.1, 0.03, 0.025, 0.02, F.black_plastic, rot=(0, pi / 2, 0), n=12)
            box(sx * 0.15, sy * 0.1, 0.055, 0.04, 0.04, 0.012, F.cart_grey, 0.002)


def notepad(w=0.15, d=0.21):
    """A lined notepad with a pencil, lying flat."""
    box(0, 0, 0.004, w, d, 0.008, F.copy_paper, 0.001)
    box(0, d / 2 - 0.012, 0.0085, w, 0.024, 0.002, F.flag_red, 0.001)
    for i in range(10):
        box(0, d / 2 - 0.045 - i * 0.015, 0.0082, w - 0.02, 0.0012, 0.0002, F.lined_blue, 0)
    bar((w / 2 + 0.02, -d / 2 + 0.03, 0.006), (w / 2 + 0.03, d / 2 - 0.04, 0.006), 0.0035, F.pencil_yellow)


# ---- Doors and keypads -----------------------------------------------------


def keypad(lit=True, digits=False):
    """A wall keypad on a +Y wall face at y = 0, centred at its own
    origin: brushed steel plate, twelve keys, a small display and a red
    status light. digits=True prints the keys."""
    box(0, -0.012, 0, 0.11, 0.024, 0.17, F.alu, 0.006)
    box(0, -0.025, 0.055, 0.08, 0.004, 0.025, F.screen_dark, 0.001)
    for r in range(4):
        for c in range(3):
            box(-0.026 + c * 0.026, -0.027, 0.02 - r * 0.026, 0.02, 0.008, 0.018, F.keycap, 0.003)
            if digits:
                text("123456789*0#"[r * 3 + c], -0.026 + c * 0.026, -0.0312, 0.02 - r * 0.026, 0.0125, F.copy_paper, "Sans-Bold")
    cyl(0.04, -0.026, 0.075, 0.005, 0.004, F.status_red if lit else F.keycap, rot=(pi / 2, 0, 0), n=10)


def push_bar(w, z=1.0, hand=1):
    """A panic bar across a door leaf at height z, on the room face of a
    leaf at y = 0 (the bar stands toward -Y). hand=-1 builds along -x."""
    for x in (0.08, w - 0.08):
        box(hand * x, -0.04, z, 0.05, 0.08, 0.08, F.alu, 0.008)
    box(hand * w / 2, -0.07, z, w - 0.18, 0.04, 0.05, F.alu, 0.01)
    box(hand * w / 2, -0.09, z, w - 0.3, 0.005, 0.03, F.flag_red, 0.002)


def steel_leaf(w, h, push=True, window=False, hand=1):
    """A painted steel fire-door leaf hinged at x = 0, closed along +x
    (along -x with hand=-1), faces at y = +-0.0225, with a push bar on
    the -Y face. Pressed steel in the old pattern: a tall panel over a
    short one, each with a raised field, and a kick plate at the foot."""
    m = F.fire_door
    c = hand * w / 2
    box(c, 0, h / 2, w, 0.045, h, m, 0.003)
    for s in (-1, 1):
        # The lower panel stops under the push bar, the upper starts over it.
        for z0, z1 in ((0.39, 0.92),) + (() if window else ((1.1, h - 0.13),)):
            z, hh, ww = (z0 + z1) / 2, z1 - z0, w - 0.2
            trim(c, s * 0.029, z, ww, hh, 0.03, 0.015, m)
            trim(c, s * 0.0255, z, ww - 0.06, hh - 0.06, 0.016, 0.007, m)
            box(c, s * 0.0265, z, ww - 0.17, 0.01, hh - 0.17, m, 0.005)
        box(c, s * 0.0233, 0.17, w - 0.05, 0.0016, 0.3, F.kick_steel, 0)
        for sx in (-1, 1):
            for z in (0.035, 0.17, 0.305):
                cyl(c + sx * (w / 2 - 0.04), s * 0.0243, z, 0.0045, 0.0016, F.worn_steel, rot=(pi / 2, 0, 0), n=10)
    if window:
        box(c, 0, h * 0.72, 0.12, 0.05, 0.6, F.screen_dark, 0.004)
    for z in (0.25, 1.05, h - 0.25):
        cyl(0.0, -0.024, z, 0.0065, 0.11, F.alu, n=12)
    if push:
        with group((0, -0.0225, 0)):
            push_bar(w, hand=hand)
    box(hand * 0.32, 0.05, h - 0.09, 0.3, 0.055, 0.065, F.alu, 0.01)


def partition(w, h, lines=(), sign_w=1.2, banner=("ANNIVERSARY GALLERIES", "OPENING SOON")):
    """Temporary installation hoarding filling an opening: slate-painted
    board between an oak base and cap, vinyl lettering across the top, a
    padlocked access door at the left and a printed notice (`lines`) at
    the right. Its face is y = 0, standing toward -Y; 0.1 m thick."""
    box(0, 0.05, h / 2, w, 0.1, h, F.hoarding_paint, 0.004)
    # Sheet joints, and the reveal where the board meets the opening.
    for x in [i * 1.22 - w / 2 for i in range(1, int(w / 1.22) + 1)]:
        if -w / 2 + 0.2 < x < w / 2 - 0.2:
            box(x, -0.001, h / 2, 0.004, 0.002, h, F.hoarding_seam, 0)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.02), -0.006, h / 2, 0.04, 0.012, h, F.hoarding_seam, 0.002)
    # Oak skirting and cap rail, like the hall's own joinery.
    box(0, -0.012, 0.08, w - 0.04, 0.024, 0.16, oak, 0.004)
    box(0, -0.014, 0.165, w - 0.04, 0.028, 0.02, ebony, 0.003)
    box(0, -0.015, h - 0.04, w - 0.04, 0.03, 0.08, oak, 0.005)
    # Vinyl lettering near the top.
    if banner:
        text(banner[0], 0, -0.0015, h - 0.34, 0.1, F.label_card, "Serif-Bold", spacing=1.08)
        if len(banner) > 1:
            text(banner[1], 0, -0.0015, h - 0.5, 0.06, F.label_card, "Sans-Bold", spacing=1.15)
        box(0, -0.0012, h - 0.42, min(w - 0.4, 1.3), 0.001, 0.008, F.label_card, 0)
    # The access door: a cut in the board, three hinges, a pull and a
    # hasp with a brass padlock.
    dw, dh, dx = 0.78, 2.02, -w / 2 + 0.16
    for z in (0.18, 0.18 + dh):
        box(dx + dw / 2, -0.001, z, dw, 0.002, 0.005, F.hoarding_seam, 0)
    for x in (dx, dx + dw):
        box(x, -0.001, 0.18 + dh / 2, 0.005, 0.002, dh, F.hoarding_seam, 0)
    for z in (0.45, 1.2, 1.95):
        box(dx + 0.02, -0.004, z, 0.07, 0.006, 0.09, F.alu, 0.002)
        cyl(dx, -0.008, z, 0.008, 0.1, F.alu, n=10)
    hx = dx + dw - 0.1
    box(hx, -0.004, 1.1, 0.04, 0.006, 0.16, F.alu, 0.002)
    for z in (1.04, 1.16):
        box(hx, -0.022, z, 0.02, 0.036, 0.016, F.alu, 0.003)
    box(hx, -0.042, 1.1, 0.02, 0.012, 0.14, F.alu, 0.003)
    box(dx + dw + 0.06, -0.006, 1.1, 0.06, 0.01, 0.05, F.alu, 0.002)
    box(hx + 0.035, -0.05, 1.0, 0.045, 0.02, 0.05, brass, 0.006)
    ring(hx + 0.035, -0.05, 1.035, 0.014, 0.004, F.chrome, rot=(pi / 2, 0, 0), n=16)
    if lines:
        # The printed notice, readable from across the hall.
        left, right = dx + dw + 0.18, w / 2 - 0.1
        sw = min(max(sign_w, 1.5), right - left)
        cx = (left + right) / 2
        sh = 0.24 + 0.1 * len(lines)
        box(cx, -0.006, 1.55, sw, 0.012, sh, F.label_card, 0.002)
        trim(cx, -0.014, 1.55, sw + 0.02, sh + 0.02, 0.012, 0.006, ebony)
        box(cx, -0.0135, 1.55 + sh / 2 - 0.035, sw - 0.06, 0.001, 0.03, F.enamel_red, 0)
        for i, line in enumerate(lines):
            size = 0.075 if i == 0 else 0.048
            text(line, cx, -0.0123, 1.55 + sh / 2 - 0.15 - i * 0.1, size, ebony, "Sans-Bold" if i == 0 else "Sans-Regular")


# ---- Timeline -------------------------------------------------------------


def timeline_bay(date, w=1.05, h=1.6, z=0.75, hook=True, field=None):
    """One bay of a museum timeline on a +Y wall face at y = 0: an oak
    frame round a coloured field, a brass date plate at its foot and a
    brass hook where an object tag hangs. The tag's hook point is at
    (0, -0.06, z + h * 0.62)."""
    field = field or F.timeline_field
    box(0, -0.012, z + h / 2, w, 0.024, h, field, 0.002)
    trim(0, -0.03, z + h / 2, w + 0.06, h + 0.06, 0.05, 0.035, oak)
    trim(0, -0.05, z + h / 2, w - 0.02, h - 0.02, 0.012, 0.01, ebony)
    # The date, big enough to read from the middle of the room: one line,
    # or two for a long one ("ABOUT 12,000 / YEARS AGO").
    words = date.split()
    rows = [date]
    if len(date) > 9 and len(words) > 1:
        cut = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
        rows = [" ".join(words[:cut]), " ".join(words[cut:])]
    size = 0.085 if len(rows) == 1 else 0.06
    plate_h = 0.15 if len(rows) == 1 else 0.19
    box(0, -0.03, z + 0.06 + plate_h / 2, w * 0.82, 0.012, plate_h, brass, 0.004)
    for i, row in enumerate(rows):
        text(row, 0, -0.0364, z + 0.06 + plate_h / 2 + (len(rows) - 1) * 0.037 - i * 0.074, size, ebony, "Serif-Bold")
    if hook:
        hz = z + h * 0.62
        cyl(0, -0.03, hz + 0.05, 0.015, 0.012, brass, rot=(pi / 2, 0, 0), n=16)
        tube([(0, -0.03, hz + 0.05), (0, -0.07, hz + 0.05), (0, -0.075, hz + 0.02)], 0.004, brass)


def object_tag(label, number):
    """A curator's buff object tag hanging from a string loop, its event
    and object number set in type. Origin at the loop."""
    tube([(0, -0.003, 0), (-0.01, -0.003, -0.03), (0, -0.003, -0.05), (0.01, -0.003, -0.03), (0, -0.003, 0)], 0.0015, F.string, bezier=True)
    with group((0, 0, -0.13)):
        box(0, 0, 0, 0.16, 0.003, 0.16, F.tag_buff, 0.002)
        ring(0, -0.002, 0.065, 0.008, 0.0025, F.tag_buff, rot=(pi / 2, 0, 0), n=16)
        for i, line in enumerate(label):
            text(line, 0, -0.0018, 0.02 - i * 0.022, 0.0135, ebony, "Serif-Regular")
        text(number, 0, -0.0018, -0.06, 0.02, F.flag_red, "Sans-Bold")


# ---- Building fittings -----------------------------------------------------


def _round_label(r, z0, z1, half, m):
    """A printed label wrapped round a bottle of radius r, facing -Y."""
    n = 16
    verts = [(r * sin(half * (2 * i / n - 1)), -r * cos(half * (2 * i / n - 1)), z) for z in (z0, z1) for i in range(n + 1)]
    mesh("Round label", verts, [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], m, True)


def _round_text(line, r, z, size, m, font="Sans-Bold"):
    """One line of type round a bottle, letter by letter, facing -Y."""
    from props.exhibits import width  # It imports this module.

    total = sum(width(ch, size, font) if ch != " " else size * 0.28 for ch in line)
    at = -total / 2
    for ch in line:
        w = width(ch, size, font) if ch != " " else size * 0.28
        a = (at + w / 2) / r
        if ch != " ":
            with group((r * sin(a), -r * cos(a), z), rot=(0, 0, a)):
                text(ch, 0, 0, 0, size, m, font)
        at += w


def fire_extinguisher(card=True, back=0.0):
    """A red stored-pressure extinguisher on a wall bracket with its sign
    above, on a +Y wall face at y = 0. card=False leaves off the blank label
    so a room can wrap its own. Hung on wainscot, `back` is how far behind
    its face the plaster lies, which the sign is fixed to.
    mark('furniture')."""
    mark("furniture", w=0.24, d=0.2, h=1.6)
    box(0, -0.01, 1.05, 0.08, 0.02, 0.12, F.cart_grey, 0.003)
    with group((0, -0.1, 0.55)):
        cyl(0, 0, 0.25, 0.075, 0.5, F.enamel_red, n=40)
        lathe(0, 0, 0.5, [(0.075, 0), (0.073, 0.012), (0.064, 0.024), (0.045, 0.033), (0.024, 0.037), (0, 0.038)], F.enamel_red, n=32)
        # The valve: a threaded neck, its body, a gauge toward the reader,
        # the carrying handle and the squeeze lever over it, pinned.
        lathe(0, 0, 0.53, [(0, 0), (0.021, 0), (0.021, 0.012), (0.017, 0.014), (0.017, 0.026), (0.019, 0.028), (0.019, 0.05), (0, 0.052)], F.chrome, n=24)
        lathe(0, -0.018, 0.568, [(0, 0), (0.0135, 0), (0.0145, 0.004), (0.0135, 0.008), (0, 0.008)], F.chrome, n=20, rot=(pi / 2, 0, 0))
        cyl(0, -0.0264, 0.568, 0.0115, 0.0008, F.label_card, rot=(pi / 2, 0, 0), n=20)
        bar((-0.004, -0.0274, 0.562), (0.002, -0.0274, 0.574), 0.0011, F.enamel_red, n=6)
        for (x0, z0, x1, z1) in ((0.0, 0.575, 0.105, 0.581), (-0.006, 0.588, 0.112, 0.622)):
            a = -atan2(z1 - z0, x1 - x0)
            with group(((x0 + x1) / 2, 0, (z0 + z1) / 2), rot=(0, a, 0)):
                box(0, 0, 0, hypot(x1 - x0, z1 - z0), 0.024, 0.006, F.black_plastic, 0.0025)
        cyl(0.0, 0, 0.587, 0.006, 0.03, F.chrome, rot=(pi / 2, 0, 0), n=12)
        studio.ring(-0.002, -0.022, 0.595, 0.011, 0.0014, F.chrome, rot=(pi / 2, 0, 0), n=20)
        if card:
            # The maker's label wraps the bottle.
            _round_label(0.0757, 0.17, 0.36, 1.05, F.label_card)
            _round_label(0.0761, 0.325, 0.36, 1.05, F.black_plastic)
            for k, (line, size) in enumerate((("DRY CHEMICAL", 0.0145), ("PULL THE PIN", 0.013), ("AIM AT THE BASE", 0.013), ("SQUEEZE", 0.013), ("SWEEP", 0.013))):
                _round_text(line, 0.0775, 0.338 if k == 0 else 0.318 - k * 0.028, size, F.label_card if k == 0 else ebony)
        # The hose, clipped to the side, down to its nozzle.
        tube([(-0.018, 0, 0.568), (-0.058, -0.004, 0.572), (-0.092, -0.01, 0.51), (-0.088, -0.012, 0.36), (-0.084, -0.012, 0.21)], 0.0085, F.black_plastic, bezier=True)
        lathe(-0.084, -0.012, 0.12, [(0, 0), (0.0145, 0), (0.0135, 0.02), (0.01, 0.07), (0.01, 0.095), (0, 0.095)], F.black_plastic, n=16)
        studio.ring(0, 0, 0.425, 0.0765, 0.0022, F.cart_grey, n=32)
    box(0, back - 0.006, 1.45, 0.2, 0.012, 0.2, F.enamel_red, 0.002)
    text("FIRE", 0, back - 0.0125, 1.49, 0.045, F.label_card, "Sans-Bold")
    text("EXTINGUISHER", 0, back - 0.0125, 1.42, 0.022, F.label_card, "Sans-Bold")


def step_stool(h=0.42):
    """A round rolling step stool ("kick stool") for reaching top shelves."""
    mark("furniture", w=0.4, d=0.4, h=h)
    # Two steps: a wide skirt whose shoulder is the first tread, and a drum
    # on it carrying the second, so it reads as a stool and not a bin.
    s = h * 0.56
    lathe(0, 0, 0, [(0, 0.0), (0.2, 0.0), (0.2, 0.03), (0.192, s - 0.012), (0.186, s), (0, s)], F.cart_grey, n=40)
    lathe(0, 0, 0, [(0.142, s - 0.004), (0.142, h - 0.016), (0.147, h - 0.012), (0.147, h - 0.003), (0.143, h), (0, h)], F.cart_grey, n=40)
    # Ribbed rubber on both treads, a steel band under the upper one, and
    # the rubber bumper round the foot.
    cyl(0, 0, h + 0.003, 0.138, 0.006, F.black_plastic, n=40)
    for r in (0.03, 0.055, 0.08, 0.105, 0.128):
        ring(0, 0, h + 0.006, r, 0.0032, F.rubber, n=40)
    lathe(0, 0, 0, [(0.143, s - 0.002), (0.143, s + 0.005), (0.183, s + 0.005), (0.185, s - 0.002)], F.black_plastic, n=40)
    for r in (0.153, 0.166, 0.178):
        ring(0, 0, s + 0.005, r, 0.0026, F.rubber, n=48)
    ring(0, 0, h - 0.0075, 0.147, 0.003, F.chrome, n=40)
    ring(0, 0, 0.03, 0.2, 0.014, F.black_plastic)
    for k in range(3):
        a = k * tau / 3
        cyl(0.155 * cos(a), 0.155 * sin(a), 0.09, 0.02, 0.008, F.black_plastic, rot=(pi / 2, 0, a), n=12)


# ---- Gallery I: the relief table, the canoe and its tools ---------------------


def relief_table(w=1.86, d=1.96, h=0.86, bed_w=1.62, bed_d=1.72, bed_z=0.8, drawer=None, drawer_x=0.0):
    """An oak table for a relief model: a deep tray sunk in a wide rim
    (the model goes in at bed_z, bed_w by bed_d), six turned legs, a deep
    apron for selector plates (selector_plate) and, with `drawer`, a
    shallow drawer (that item) in the front apron at drawer_x, under the
    tray. The front is -Y. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    leg_top = h - 0.2
    legs = [(sx * (w / 2 - 0.1), sy * (d / 2 - 0.1)) for sx in (-1, 1) for sy in (-1, 0, 1)]
    for x, y in legs:
        lathe(x, y, 0, [(0, 0), (0.05, 0), (0.055, 0.04), (0.042, 0.1), (0.036, 0.3), (0.046, leg_top - 0.16), (0.055, leg_top - 0.08), (0.05, leg_top), (0.0, leg_top)], oak, n=24)
        # Its square head stops under the tray, clear of the model's bed.
        head = bed_z - 0.022 - leg_top
        box(x, y, leg_top + head / 2, 0.1, 0.1, head, oak, 0.004)
    # Stretchers near the floor, a shelf-rail on each long side.
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.1), 0, 0.14, 0.04, d - 0.2, 0.05, oak, 0.004)
    box(0, 0, 0.14, w - 0.2, 0.04, 0.05, oak, 0.004)
    # The apron, 16 cm deep, the front one cut round the drawer.
    az, ah = h - 0.12, 0.16
    dw, dz0, dz1 = 0.5, h - 0.19, h - 0.095
    box(0, d / 2 - 0.02, az, w - 0.02, 0.04, ah, oak, 0.004)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.02), 0, az, 0.04, d - 0.02, ah, oak, 0.004)
    if drawer:
        x0, x1 = drawer_x - dw / 2 - 0.005, drawer_x + dw / 2 + 0.005
        for a, b in ((-w / 2 + 0.01, x0), (x1, w / 2 - 0.01)):
            box((a + b) / 2, -d / 2 + 0.02, az, b - a, 0.04, ah, oak, 0.004)
        box(drawer_x, -d / 2 + 0.02, (dz1 + 0.005 + h - 0.04) / 2, x1 - x0, 0.04, h - 0.04 - dz1 - 0.005, oak, 0.004)
        box(drawer_x, -d / 2 + 0.02, (az - ah / 2 + dz0 - 0.005) / 2, x1 - x0, 0.04, dz0 - 0.005 - (az - ah / 2), oak, 0.004)
        # Runners under the tray.
        for sx in (-1, 1):
            box(drawer_x + sx * (dw / 2 + 0.015), -d / 2 + 0.3, dz0 - 0.005, 0.03, 0.52, 0.02, oak, 0.002)
        with item(drawer):
            box(drawer_x, -d / 2 + 0.012, (dz0 + dz1) / 2, dw - 0.006, 0.024, dz1 - dz0 - 0.004, oak, 0.004)
            trim(drawer_x, -d / 2 - 0.001, (dz0 + dz1) / 2, dw - 0.05, dz1 - dz0 - 0.03, 0.01, 0.004, ebony)
            box(drawer_x, -d / 2 + 0.26, dz0 + 0.006, dw - 0.03, 0.48, 0.01, oak, 0.002)
            for sx in (-1, 1):
                box(drawer_x + sx * (dw / 2 - 0.02), -d / 2 + 0.26, (dz0 + dz1) / 2 - 0.004, 0.012, 0.48, dz1 - dz0 - 0.02, oak, 0.002)
            box(drawer_x, -d / 2 + 0.494, (dz0 + dz1) / 2 - 0.004, dw - 0.04, 0.012, dz1 - dz0 - 0.02, oak, 0.002)
            box(drawer_x, -d / 2 + 0.26, dz0 + 0.0115, dw - 0.05, 0.46, 0.002, F.drawer_baize, 0)
            bar((drawer_x - 0.05, -d / 2 - 0.02, (dz0 + dz1) / 2), (drawer_x + 0.05, -d / 2 - 0.02, (dz0 + dz1) / 2), 0.005, brass)
            for e in (-0.05, 0.05):
                cyl(drawer_x + e, -d / 2 - 0.01, (dz0 + dz1) / 2, 0.006, 0.02, brass, rot=(pi / 2, 0, 0), n=12)
    else:
        box(0, -d / 2 + 0.02, az, w - 0.02, 0.04, ah, oak, 0.004)
    # The tray the model sits in, and the rim round it.
    box(0, 0, bed_z - 0.014, bed_w + 0.02, bed_d + 0.02, 0.012, oak, 0.002)
    rim = ((w - bed_w) / 2, (d - bed_d) / 2)
    for sy in (-1, 1):
        box(0, sy * (d - rim[1]) / 2, h - 0.025, w, rim[1], 0.05, oak, 0.006)
    for sx in (-1, 1):
        box(sx * (w - rim[0]) / 2, 0, h - 0.025, rim[0], bed_d, 0.05, oak, 0.006)
    # Tray walls down to the bed, and a brass lip round its edge.
    wall_h = h - 0.05 - (bed_z - 0.008)
    for sy in (-1, 1):
        box(0, sy * (bed_d / 2 + 0.01), bed_z - 0.008 + wall_h / 2, bed_w + 0.04, 0.02, wall_h, oak, 0.002)
        box(0, sy * (bed_d / 2 + 0.006), h - 0.002, bed_w + 0.028, 0.012, 0.006, brass, 0.0015)
    for sx in (-1, 1):
        box(sx * (bed_w / 2 + 0.01), 0, bed_z - 0.008 + wall_h / 2, 0.02, bed_d, wall_h, oak, 0.002)
        box(sx * (bed_w / 2 + 0.006), 0, h - 0.002, 0.012, bed_d + 0.004, 0.006, brass, 0.0015)
    # An ebony moulding round the outside of the rim.
    for sy in (-1, 1):
        box(0, sy * (d / 2 + 0.006), h - 0.018, w + 0.024, 0.012, 0.036, ebony, 0.005)
    for sx in (-1, 1):
        box(sx * (w / 2 + 0.006), 0, h - 0.018, 0.012, d, 0.036, ebony, 0.005)


def selector_plate(labels, pointer, w=0.32, h=None):
    """A brass selector plate on a +Y face at y = 0 (an apron or a
    wall): three settings lettered across the top, two lines each, and
    a needle (item `pointer`) pivoting at the bottom centre, SELECT_PIVOT
    above the bottom edge, built pointing straight up at the middle
    setting. The needle and knob stay clear of the lettering. The game
    turns it about the plate's normal: -SELECT_ANGLE for the left
    setting, +SELECT_ANGLE for the right."""
    h = h or SELECT_H
    box(0, -0.0025, 0, w, 0.005, h, brass, 0.0015)
    trim(0, -0.0055, 0, w - 0.008, h - 0.008, 0.005, 0.0015, studio.aged)
    cz = -h / 2 + SELECT_PIVOT
    for i, label in enumerate(labels):
        x = (i - 1) * w / 3
        lines = label.split("\n")
        for k, line in enumerate(lines):
            text(line, x, -0.0057, h / 2 - 0.025 - k * 0.0185, 0.0155, ebony, "Sans-Bold", spacing=1.08)
        # A tick where the needle points for this setting.
        a = (i - 1) * SELECT_ANGLE
        r0, r1 = 0.05, 0.058
        bar((r0 * sin(a), -0.0058, cz + r0 * cos(a)), (r1 * sin(a), -0.0058, cz + r1 * cos(a)), 0.0012, ebony, n=6)
    cyl(0, -0.006, cz, 0.009, 0.004, studio.aged, rot=(pi / 2, 0, 0), n=20)
    with item(pointer):
        cyl(0, -0.0095, cz, 0.006, 0.004, brass, rot=(pi / 2, 0, 0), n=16)
        mesh_pts = [(-0.004, -0.0105, cz), (0.004, -0.0105, cz), (0.0008, -0.0105, cz + 0.047), (-0.0008, -0.0105, cz + 0.047)]
        studio.mesh("Needle", mesh_pts, [(0, 1, 2, 3)], ebony)
        box(0, -0.0102, cz + 0.024, 0.0045, 0.0014, 0.042, ebony, 0)
        # A knurled brass knob over the hub, to turn it by.
        lathe(0, -0.0115, cz, [(0, 0), (0.0095, 0), (0.0105, 0.003), (0.0105, 0.013), (0.0085, 0.017), (0, 0.018)], brass, n=24, rot=(pi / 2, 0, 0))
        for k in range(14):
            a = tau * k / 14
            x, z = 0.0106 * cos(a), cz + 0.0106 * sin(a)
            bar((x, -0.0145, z), (x, -0.0235, z), 0.0008, studio.aged, n=4)


SELECT_H = 0.15
SELECT_PIVOT = 0.02
SELECT_ANGLE = 0.62


def vial_stand():
    """A small brass stand on a table rim holding a stoppered glass vial
    of water and a dropper. mark('furniture')."""
    mark("furniture", w=0.1, d=0.08, h=0.13)
    box(0, 0, 0.004, 0.09, 0.07, 0.008, brass, 0.002)
    ring(0, 0, 0.05, 0.016, 0.0025, brass, n=24)
    for sx in (-1, 1):
        bar((sx * 0.03, 0, 0.008), (sx * 0.018, 0, 0.05), 0.0025, brass, n=8)
    lathe(0, 0, 0.012, [(0, 0), (0.012, 0), (0.013, 0.004), (0.013, 0.08), (0.01, 0.086), (0.0075, 0.09), (0.0075, 0.098), (0.0, 0.098)], F.plate_glass, n=24)
    lathe(0, 0, 0.012, [(0, 0.002), (0.0115, 0.002), (0.0115, 0.055), (0, 0.055)], F.meltwater, n=24)
    lathe(0, 0, 0.108, [(0, 0), (0.0085, 0), (0.0095, 0.012), (0.0, 0.014)], F.spruce_root, n=16)


def _sheathing(verts, faces, rows, ts, us, along, side):
    """The canoe's inside: split cedar sheathing laid lengthwise in strips
    about 6 cm wide, each strip of pieces about 1.2 m long with staggered
    butt joints, every piece its own cut of the wood swatch."""
    from random import Random

    rnd = Random(77 + side)
    pieces = {}
    for f in faces:
        i, j = min(q // rows for q in f), min(q % rows for q in f)
        strip = j // 2
        s_mid = (along[j][i] + along[j][i + 1]) / 2
        piece = int((s_mid + strip * 0.43) / 1.2)
        pieces.setdefault((strip, piece), []).append(f)
    for faces_ in pieces.values():
        used = sorted({q for f in faces_ for q in f})
        remap = {q: n for n, q in enumerate(used)}
        s0 = min(along[q % rows][q // rows] for q in used)
        u0 = min(us[q % rows] for q in used)
        du = min(0.488, 0.31 * 1.25 + 0.085)
        u_ = 0.506 + rnd.random() * (0.488 - du)
        v_ = 0.006 + rnd.random() * 0.4
        uv = [(min(0.994, u_ + 0.31 * (along[q % rows][q // rows] - s0)), v_ + 0.9 * (us[q % rows] - u0)) for q in used]
        studio.mesh("Canoe sheathing", [verts[q] for q in used], [tuple(remap[q] for q in f) for f in faces_], F.cedar_sheathing, True, uv=uv)


def birchbark_canoe(length=4.6, beam=0.86, depth=0.32, rise=0.3, grain=True):
    """An Anishinaabe birchbark canoe, built at the origin along x with
    its keel at z = 0: the bark hull sewn in panels with spruce root and
    sealed with spruce gum, cedar sheathing, ribs and gunwales lashed in
    groups, three thwarts, and ends that sweep up. grain=False leaves out
    the modelled lenticel streaks, for a room that shades the hull's bark
    finishes (F.canoe_*) with a bark picture instead. mark('furniture')."""
    from random import Random

    mark("furniture", w=length, d=beam, h=depth + rise)
    ribs = [-0.82 + i * 1.64 / 30 for i in range(1, 30)]
    # Gore seams on the sides, and the cross seam that joins the two
    # sheets of the bottom.
    # Closer together toward the ends, where the bark has to bend most.
    seams = (-0.88, -0.75, -0.48, -0.16, 0.16, 0.48, 0.75, 0.88)
    bottom_seam = 0.04
    long_u = 0.5

    def half_beam(t):
        # Full amidships, fining to a sharp entry at each end.
        return beam / 2 * max(0.0, 1 - t * t) ** 0.85

    def sheer(t):
        return depth + rise * abs(t) ** 4

    def keel(t):
        return 0.035 * t ** 4

    def stem_out(u):
        # The end's outline, out from the plain hull: the head curls back
        # inboard, the middle of the stem sweeps out, and the forefoot
        # rounds in under the water line.
        # Kept modest, so the end stays a sewn stem, not a flat fan.
        return 0.06 * sin(pi * u) ** 0.8 - 0.06 * u ** 3 - 0.035 * (1 - u) ** 4

    def point(t, u, side, inset=0.0):
        b = max(0.0, half_beam(t) - inset)
        zg, zk = sheer(t), keel(t) + inset
        a = u * pi / 2
        y = side * b * cos(a) ** 0.6
        z = zg - (zg - zk) * sin(a) ** 1.3
        x = t * length / 2 + (1 if t > 0 else -1) * abs(t) ** 6 * stem_out(u)
        return (x, y, z)

    def outward(t, u, side):
        # The hull's outer normal, from the plain surface either side.
        e = 0.004
        a, b = point(t - e, u, side), point(t + e, u, side)
        c, d = point(t, min(1.0, u + e), side), point(t, max(0.0, u - e), side)
        tx, ty, tz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        ux, uy, uz = c[0] - d[0], c[1] - d[1], c[2] - d[2]
        nx, ny, nz = ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux
        ln = (nx * nx + ny * ny + nz * nz) ** 0.5 or 1.0
        nx, ny, nz = nx / ln, ny / ln, nz / ln
        x, y, z = point(t, u, side)
        if ny * y + nz * (z - depth) < 0 and abs(ny) + abs(nz) > 1e-6:
            nx, ny, nz = -nx, -ny, -nz
        return nx, ny, nz

    def panel(t, u):
        # Which sheet of bark this point is on: the side panels between
        # the gore seams above the long seam, the two bottom sheets below.
        if u < long_u:
            return sum(1 for c in seams if t > c)
        return 10 + (t > bottom_seam)

    def proud(t, u):
        # How far the bark stands off the plain hull: each sheet laps over
        # its neighbour (the side panels over the bottom sheet, alternate
        # panels over the next), the ribs press it out in low ridges, and
        # a hand-built hull is never quite true.
        k = panel(t, u)
        lap = 0.0012 * (k % 2) + (0.0018 if k < 10 else 0.0)
        lap *= min(1.0, max(0.0, (0.985 - abs(t)) / 0.06))
        rib = 0.0
        for r in ribs:
            d = abs(t - r) * length / 2
            if d < 0.034:
                rib = max(rib, cos(pi / 2 * d / 0.034) ** 2)
        rib *= 0.0048 * min(1.0, u / 0.12) * min(1.0, max(0.0, (0.9 - abs(t)) / 0.08))
        wave = (0.0016 * (1 + sin(t * 23 + u * 3.1)) + 0.0008 * (1 + sin(t * 61 - u * 7.0))) * sin(pi * u) * (1 - t * t)
        return lap + rib + wave

    def skin(t, u, side, lift=0.0):
        x, y, z = point(t, u, side)
        nx, ny, nz = outward(t, u, side)
        d = proud(t, u) + lift
        return (x + nx * d, y + ny * d, z + nz * d)

    # A fine grid, with extra rows at each rib and each seam so the
    # ridges and the lapped edges stay crisp under vertex light.
    ts = {round(-1 + 2 * i / 140, 5) for i in range(141)}
    for r in ribs:
        ts.update(round(r + o / (length / 2), 5) for o in (-0.034, -0.017, 0.0, 0.017, 0.034))
    for c in seams + (bottom_seam,):
        ts.update((round(c - 0.0012, 5), round(c + 0.0012, 5)))
    ts = sorted(ts)
    us = sorted({j / 24 for j in range(25)} | {long_u - 0.006, long_u + 0.006})
    # The hull's own bark finishes, so a room can give them the bark
    # picture (canoe_bark) without touching the loose bark samples.
    tones = (F.canoe_bark, F.canoe_umber, F.canoe_tan, F.canoe_dark, F.canoe_bark, F.canoe_umber, F.canoe_tan)
    bottom = {10: F.canoe_umber, 11: F.canoe_tan}

    def bark(t, u, side):
        k = panel(t, u)
        if k >= 10:
            return bottom[k]
        return tones[(k + (3 if side > 0 else 0)) % len(tones)]

    rows = len(us)
    for side in (-1, 1):
        for flip in (False, True):
            if flip:
                verts = [point(t, u, side, 0.006) for t in ts for u in us]
            else:
                verts = [skin(t, u, side) for t in ts for u in us]
            groups = {}
            for i in range(len(ts) - 1):
                tm = (ts[i] + ts[i + 1]) / 2
                for j in range(rows - 1):
                    a, b = i * rows + j, (i + 1) * rows + j
                    f = (a, b, b + 1, a + 1)
                    if (side < 0) != flip:
                        f = f[::-1]
                    um = (us[j] + us[j + 1]) / 2
                    m_ = F.cedar if flip else bark(tm, um, side)
                    key = (m_.name, None if flip else panel(tm, um))
                    groups.setdefault(key, (m_, []))[1].append(f)
            # Distance along the skin from the hull's west end, row by row,
            # so the picture keeps its scale where the ends sweep up.
            along = []
            for j in range(rows):
                d, acc = None, [0.0]
                for i in range(1, len(ts)):
                    a, b = verts[(i - 1) * rows + j], verts[i * rows + j]
                    acc.append(acc[-1] + sum((b[q] - a[q]) ** 2 for q in range(3)) ** 0.5)
                along.append(acc)
            if flip:
                _sheathing(verts, groups[(F.cedar.name, None)][1], rows, ts, us, along, side)
                continue
            for (_, k), (m_, faces) in groups.items():
                # Each sheet its own mesh, so it can take its own window of
                # the bark picture: x along the grain (the picture is 1.5 m
                # of bark across), u round the hull as v. The seam between
                # sheets hides the break.
                used = sorted({q for f in faces for q in f})
                remap = {q: n_ for n_, q in enumerate(used)}
                i0 = min(q // rows for q in used)
                dist = {q: along[q % rows][q // rows] - along[q % rows][i0] for q in used}
                span = max(dist.values()) / 1.5
                scale = min(1.0, 1.0 / span) / 1.5
                start = ((k * 0.29 + (0.5 if side > 0 else 0.0)) % 1.0) * max(0.0, 1 - span)
                uv = [(min(1.0, max(0.0, start + dist[q] * scale)), us[q % rows]) for q in used]
                studio.mesh("Canoe hull", [verts[q] for q in used], [tuple(remap[q] for q in f) for f in faces], m_, True, uv=uv)
        # The gore seams, sewn with root: the long seam where the side
        # panels meet the bottom sheet, each panel's end seam and the
        # bottom's cross seam, in paired stitches you can count.
        long = [(t, skin(t, long_u - 0.003, side, 0.0012)) for t in ts if -0.98 < t < 0.98]
        with item(MARKS):
            tube([p for _, p in long], 0.0028, F.spruce_gum, res=1)
            t = -0.97
            while t < 0.97:
                for du in (-0.026, 0.02):
                    a, b = skin(t, long_u + du, side, 0.0012), skin(t, long_u + du * 0.25, side, 0.0012)
                    tube([a, b], 0.0024, F.spruce_root, res=0)
                t += 0.024 / (length / 2)
            for c in seams + (bottom_seam,):
                lo, hi = (0.03, long_u - 0.01) if c != bottom_seam else (long_u + 0.01, 0.985)
                u = lo
                while u < hi:
                    a, b = skin(c - 0.012, u, side, 0.0014), skin(c + 0.007, u, side, 0.0014)
                    tube([a, b], 0.0024, F.spruce_root, res=0)
                    u += 0.026
        # The bark's grain: dark lenticel streaks running along the hull,
        # laid on the skin a hair proud of it, cut short wherever a rib or
        # a seam would bury them.
        rnd = Random(41 + side)
        verts, faces = [], []
        for k in range(1500 if grain else 0):
            t = -0.9 + 1.8 * rnd.random()
            u = 0.04 + 0.93 * rnd.random()
            dt = (0.012 + 0.1 * rnd.random() ** 2.5) / (length / 2)
            du = 0.003 + 0.005 * rnd.random() ** 2
            steps = max(1, int(dt * length / 2 / 0.006))
            for s_ in range(steps):
                t0 = t - dt / 2 + dt * s_ / steps
                t1 = t0 + dt / steps
                q = [skin(t0, u - du / 2, side, 0.0007), skin(t1, u - du / 2, side, 0.0007), skin(t1, u + du / 2, side, 0.0007), skin(t0, u + du / 2, side, 0.0007)]
                base = len(verts)
                verts += q
                f = (base, base + 1, base + 2, base + 3)
                faces.append(f[::-1] if side < 0 else f)
        # In MARKS, so a room can keep the streaks from shadowing the
        # vertex-lit hull they sit a hair above.
        if faces:
            with item(MARKS):
                studio.mesh("Canoe bark grain", verts, faces, F.bark_streak, False)
        # Two old repairs on each side: a small sheet of bark sewn over a
        # tear and gummed round its edge.
        for t0, u0, wt, wu in ((-0.3 + 0.5 * (side > 0), 0.62, 0.05, 0.11), (0.38 - 0.7 * (side > 0), 0.3, 0.04, 0.1)):
            gt, gu = 6, 5
            pv = []
            for a in range(gt + 1):
                for b in range(gu + 1):
                    pv.append(skin(t0 + wt * (a / gt - 0.5), u0 + wu * (b / gu - 0.5), side, 0.0022))
            pf = []
            for a in range(gt):
                for b in range(gu):
                    f = (a * (gu + 1) + b, (a + 1) * (gu + 1) + b, (a + 1) * (gu + 1) + b + 1, a * (gu + 1) + b + 1)
                    pf.append(f[::-1] if side < 0 else f)
            ring_ = [(t0 + wt * (a / gt - 0.5), u0 - wu / 2) for a in range(gt + 1)] + [(t0 + wt / 2, u0 + wu * (b / gu - 0.5)) for b in range(1, gu + 1)]
            ring_ += [(t0 + wt * (a / gt - 0.5), u0 + wu / 2) for a in range(gt - 1, -1, -1)] + [(t0 - wt / 2, u0 + wu * (b / gu - 0.5)) for b in range(gu - 1, -1, -1)]
            with item(MARKS):
                studio.mesh("Canoe bark patch", pv, pf, F.birch_tan, True)
                # Whipped round its edge with root, a stitch every 1.5 cm.
                for a_, b_ in ring_:
                    ca, cb = a_ - t0, b_ - u0
                    tube([skin(t0 + ca * 1.12, u0 + cb * 1.12, side, 0.0026), skin(t0 + ca * 0.85, u0 + cb * 0.85, side, 0.0026)], 0.0016, F.spruce_root, res=0)
        # The stems: bark folded over the stem piece and bound with root in
        # a tight wrap from the forefoot to the head.
        for end in (-1, 1):
            pts = []
            turns = 34
            for q in range(turns * 6 + 1):
                u = 0.04 + 0.84 * q / (turns * 6)
                x, _, z = point(end * 0.995, u, 1)
                ang = tau * q / 6
                pts.append((x - end * 0.008 + end * 0.008 * cos(ang), 0.014 * sin(ang), z))
            if side > 0:
                tube(pts, 0.003, F.spruce_root, res=0)
    # The gunwale caps and gunwales, lashed with spruce root in groups.
    for side in (-1, 1):
        # Run on up the sweep of each end and close in on the stem piece,
        # the rails' spacing shrinking with the hull, rather than stopping
        # short as cut rods.
        rail = [t for t in ts if -0.972 < t < 0.972][::2]
        top = [(point(t, 0, side), min(1.0, half_beam(t) / 0.09)) for t in rail]
        tube([(x, y + side * 0.008 * f, z - 0.006) for (x, y, z), f in top], 0.011, F.cedar)
        tube([(x, y - side * 0.012 * f, z - 0.008) for (x, y, z), f in top], 0.010, F.cedar)
        tube([(x, y - side * 0.002 * f, z + 0.004) for (x, y, z), f in top], 0.008, F.cedar)
        k = 0
        while True:
            t0 = -0.92 + k * 0.105
            if t0 > 0.86:
                break
            pts = []
            turns, steps = 7, 6
            for q in range(turns * steps + 1):
                t = t0 + 0.07 * q / (turns * steps)
                x, y, z = point(t, 0, side)
                a = tau * q / steps
                pts.append((x, y - side * 0.002 + 0.024 * cos(a), z - 0.004 + 0.02 * sin(a)))
            tube(pts, 0.0022, F.spruce_root, res=0)
            k += 1
        # The rail ends bound tight where they close on the stem.
        for t0 in (-0.968, 0.934):
            f = min(1.0, half_beam(t0 + 0.017) / 0.09)
            pts = []
            for q in range(10 * 6 + 1):
                t = t0 + 0.034 * q / 60
                x, y, z = point(t, 0, side)
                a = tau * q / 6
                pts.append((x, y - side * 0.002 * f + 0.022 * cos(a), z - 0.003 + 0.019 * sin(a)))
            tube(pts, 0.0022, F.spruce_root, res=0)
    # Spruce gum over the gore seams.
    for t in seams:
        for side in (-1, 1):
            pts = [skin(t, u, side, 0.0016) for u in us if u <= long_u]
            with item(MARKS):
                tube(pts, 0.0034, F.spruce_gum, res=1)
    for t in (-1, 1):
        stem = [point(t * 0.985, u, 1) for u in us]
        tube([(x, 0, z) for x, y, z in stem], 0.012, F.spruce_gum)
    # Ribs across the inside.
    for i in range(1, 30):
        t = -0.82 + i * 1.64 / 30
        pts = [point(t, u, -1, 0.012) for u in us] + [point(t, u, 1, 0.012) for u in us[::-1]][1:]
        tube(pts, 0.0045, F.cedar, res=1)
    # A cedar headboard near each end, and behind it the shavings a builder
    # stuffs into the narrow space to hold the bark in shape.
    for end in (-1, 1):
        t = end * 0.875
        k = 11
        for off, flip in ((-end * 0.005, end < 0), (end * 0.005, end > 0)):
            rows = []
            for j in range(9):
                u = 0.1 + 0.88 * j / 8
                x, y, z = point(t, u, 1, 0.014)
                rows.append([(x + off, -y + 2 * y * i / (k - 1), z) for i in range(k)])
            verts = [p for row in rows for p in row]
            faces = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(8) for i in range(k - 1)]
            studio.mesh("Canoe headboard", verts, [f[::-1] if flip else f for f in faces], F.cedar, False)
        x, y, z = point(t, 0.1, 1, 0.014)
        box(x, 0, z + 0.001, 0.014, 2 * y, 0.004, F.cedar, 0.001)
        rows = []
        for i in range(8):
            q = end * (0.88 + 0.095 * i / 7)
            x, y, z = point(q, 0.09, 1, 0.004)
            rows.append([(x, -y + 2 * y * j / 6, z - 0.012 + 0.012 * sin(pi * j / 6) + 0.004 * sin(17 * i + 5 * j)) for j in range(7)])
        verts = [p for row in rows for p in row]
        faces = [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(7) for j in range(6)]
        studio.mesh("Canoe shavings", verts, [f if end > 0 else f[::-1] for f in faces], F.cedar, True)
    # Three thwarts.
    for t in (-0.42, 0.0, 0.42):
        x, y, z = point(t, 0, 1)
        box(x, 0, z - 0.03, 0.055, 2 * y - 0.01, 0.018, F.cedar, 0.004)


def canoe_stand(length=4.6, beam=0.86, h=0.42, plinth=(5.0, 1.15, 0.14)):
    """A low carpeted plinth with two padded oak trestles for a canoe:
    the canoe's keel sits at z = plinth height + h. mark('furniture')."""
    pw, pd, ph = plinth
    mark("furniture", w=pw, d=pd, h=ph + h)
    box(0, 0, ph / 2, pw, pd, ph, wood, 0.006)
    box(0, 0, ph + 0.003, pw - 0.06, pd - 0.06, 0.006, F.plinth_felt, 0.002)
    for x in (-length * 0.26, length * 0.26):
        for sy in (-1, 1):
            bar((x, sy * 0.22, ph), (x, sy * 0.07, ph + h - 0.04), 0.022, oak, n=12)
        box(x, 0, ph + h - 0.025, 0.07, 0.32, 0.05, oak, 0.006)
        box(x, 0, ph + h - 0.002, 0.08, 0.24, 0.006, F.case_felt, 0.002)
        box(x, 0, ph + 0.12, 0.04, 0.4, 0.03, oak, 0.004)


def crooked_knife():
    """A crooked knife (a carver's draw knife), handle along x: a curved
    steel blade lashed to a bent wooden handle with a thumb rest."""
    tube([(0.0, 0, 0.012), (0.06, 0, 0.014), (0.11, 0, 0.012), (0.14, 0, 0.022)], 0.008, F.cedar, bezier=True)
    from props.exhibits import grid

    # The blade runs straight out of the lashing and hooks up at its tip,
    # bevelled to its edge along one side.
    rows = []
    for k in range(13):
        t = k / 12
        a = max(0.0, t - 0.45) / 0.55
        x = 0.004 - 0.078 * t + 0.016 * a * a
        z = 0.006 + 0.024 * a**1.7
        half = 0.0075 * (1 - 0.55 * max(0.0, t - 0.8) / 0.2)
        rows.append([(x, -half, z), (x, half * 0.4, z + 0.0014), (x, half, z + 0.0014), (x, half, z - 0.0006), (x, -half * 0.9, z - 0.0008)])
    grid(rows, studio.steel, closed=True)
    grid(rows[::-1], studio.steel, closed=True)
    for i in range(6):
        ring(-0.014 + i * 0.006, 0, 0.011, 0.0095, 0.0018, F.spruce_root, rot=(0, pi / 2, 0), n=12)


def awl():
    """A bone-handled awl for piercing bark, lying along x."""
    lathe(0, 0, 0, [(0, 0), (0.008, 0.0), (0.009, 0.02), (0.007, 0.07), (0.004, 0.075), (0.0, 0.076)], F.bone, n=16, rot=(0, pi / 2, 0))
    cyl(-0.03, 0, 0, 0.0018, 0.06, studio.steel, rot=(0, pi / 2, 0), n=8)


# The piece that bark_panel's lenticels and stitches go in.
MARKS = "bark-marks"


def bark_panel(w=0.8, h=0.34, picture=False, outer=None):
    """A sewn birch bark sample, standing in the x-z plane (face toward
    -y, back at y = 0) on a thin oak mount: two sheets of white outer
    bark with their dark lenticels, each curling at its free edge the way
    bark rolls, lapped in the middle and sewn with split spruce root in
    a running stitch, the seam sealed with gum. picture=True gives the
    sheets the canoe's bark finishes (F.canoe_bark, F.canoe_white) with UVs
    into a room's bark picture, in place of the modelled lenticels. `outer`
    gives the white sheet a picture of its own instead: its finish and a
    function from metres along and up the bark to UVs."""
    from random import Random

    box(0, -0.004, h / 2, w + 0.06, 0.008, h + 0.06, oak, 0.002)
    lap = 0.12 * w
    rnd = Random(7)

    def ripple(x, z):
        # Bark never lies flat: low waves along the grain, always toward
        # the room, the same under both sheets so the lap stays parallel.
        return 0.0016 * (1 + sin(z * 23 + x * 6)) + 0.0008 * (1 + sin(x * 41 + z * 5))

    # The left sheet shows the white outer bark; the right is turned to
    # show the warm inner face that goes outside on a canoe.
    for x0, x1, base, free, face, back_m in ((-w / 2, lap / 2, -0.012, -w / 2, F.birch_white, F.birch_inner), (-lap / 2, w / 2, -0.0165, w / 2, F.birch_bark, F.birch_white)):

        def y_at(x, z):
            # Rolls up off the mount toward the free edge, as dry bark does.
            t = max(0.0, 1 - abs(x - free) / (0.4 * (x1 - x0)))
            return base - ripple(x, z) - 0.055 * t ** 2.2 * (1 + 0.15 * sin(z * 9))

        # Under 160 faces, so the sheet gets a light chart: vertex light
        # smudges round the lenticels.
        nx, nz = 16, 9
        xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
        zs = [h * j / nz for j in range(nz + 1)]
        verts = [(x, y_at(x, z), z) for z in zs for x in xs]
        row = nx + 1
        faces = [(j * row + i, j * row + i + 1, (j + 1) * row + i + 1, (j + 1) * row + i) for j in range(nz) for i in range(nx)]
        if picture:
            # A different stretch of the picture for each sheet, the grain
            # of the white one turned end for end.
            inner = face is F.birch_bark
            uv = [(0.3 + (x - x0) / 1.5, 0.2 + z / 0.75) if inner else (0.92 - (x - x0) / 1.1, 0.95 - z / 0.6) for x, _, z in verts]
            if outer and not inner:
                uv = [outer[1](x - x0, z) for x, _, z in verts]
            studio.mesh("Bark sheet", verts, faces, F.canoe_bark if inner else outer[0] if outer else F.canoe_white, True, uv=uv)
        else:
            studio.mesh("Bark sheet", verts, faces, face, True)
        # The back, so the curl shows the other face from the side, and
        # the sheet's cut edges, 2.5 mm thick.
        back = [(x, y + 0.0025, z) for x, y, z in verts]
        studio.mesh("Bark sheet back", back, [f[::-1] for f in faces], back_m, True)
        both = verts + back
        m = len(verts)
        ring = [i for i in range(row)] + [j * row + nx for j in range(1, nz + 1)] + [nz * row + i for i in range(nx - 1, -1, -1)] + [j * row for j in range(nz - 1, -1, -1)]
        edges = [(ring[k + 1], ring[k], m + ring[k], m + ring[k + 1]) for k in range(len(ring) - 1)]
        studio.mesh("Bark edge", both, edges, F.birch_inner, False)
        # Lenticels: dark dashes across the grain, of every length, each
        # set on the nearest point of the bark under it so none is buried.
        flat0, flat1 = (x0 + 0.03, x1 - lap - 0.02) if free == x0 else (x0 + lap + 0.02, x1 - 0.03)
        for k in range(0 if picture else 34):
            z = 0.02 + (h - 0.04) * rnd.random()
            span = 0.006 + 0.04 * rnd.random() ** 2.5
            cx = flat0 + 0.015 + rnd.random() * (flat1 - flat0 - span - 0.03) + span / 2
            y = min(y_at(cx + d * span / 2, z) for d in (-1, -0.5, 0, 0.5, 1))
            # Their own piece (MARKS), which a room can keep from casting
            # shadow: marks this thin would smudge the bark's light.
            with item(MARKS):
                box(cx, y - 0.0005, z, span, 0.001, 0.001 + 0.0022 * rnd.random(), F.lenticel, 0)
    for k in range(10):
        z = 0.025 + (h - 0.05) * (k + 0.5) / 10
        for x in (-lap / 2 + 0.012, lap / 2 - 0.012):
            with item(MARKS):
                box(x, -0.0165 - ripple(x, z) - 0.0009, z, 0.004, 0.0016, 0.018, F.spruce_root, 0.0006)
    gx = lap / 2 - 0.002
    tube([(gx, -0.0165 - ripple(gx, z) - 0.0024, z) for z in [0.01 + (h - 0.02) * q / 12 for q in range(13)]], 0.0028, F.spruce_gum, res=1)


def gunwale_sample(length=1.0):
    """A maker's sample of a canoe's sheer, lying along x for a wall
    mount (back at y = 0): inwale and outwale of split cedar with the
    bark edge sandwiched between, rib ends tucked under the inwale, and
    the whole bound with split spruce root in groups, on two brass
    brackets."""
    # Two brass L-brackets screwed to the case's back, the gunwale resting
    # in them.
    # Between the rib ends, clear of them.
    for x in (-0.32 * length, 0.32 * length):
        box(x, -0.003, -0.012, 0.03, 0.006, 0.07, brass, 0.001)
        box(x, -0.031, -0.044, 0.03, 0.056, 0.006, brass, 0.001)
        box(x, -0.057, -0.036, 0.03, 0.004, 0.022, brass, 0.001)
        for dz in (-0.03, 0.01):
            cyl(x, -0.0065, dz, 0.004, 0.002, studio.aged, rot=(pi / 2, 0, 0), n=12)
    L = length / 2
    box(0, -0.034, 0.0, length, 0.016, 0.02, F.cedar, 0.002)
    box(0, -0.056, -0.002, length, 0.014, 0.018, F.cedar, 0.002)
    box(0, -0.045, -0.018, length - 0.04, 0.004, 0.045, F.birch_bark, 0.0005)
    # Rib ends: flat split-cedar strips tucked up under the inwale,
    # standing against the mount behind the bark, cut square. Each split
    # by hand: its own width, length, lean and bend.
    from random import Random

    rnd = Random(31)
    for k in range(6):
        x0 = -L + 0.1 + k * (length - 0.2) / 5 + rnd.uniform(-0.012, 0.012)
        long_ = rnd.uniform(0.15, 0.23)
        wide = rnd.uniform(0.017, 0.025)
        lean = rnd.uniform(-0.006, 0.006)
        bow = rnd.uniform(0.028, 0.045)
        front, back = [], []
        n = 10
        for q in range(n + 1):
            t = q / n
            # A flat strip, a little narrower toward its square-cut end.
            half = wide * (1 - 0.15 * t)
            thick = 0.0045 * (1 - 0.3 * t)
            x = x0 + lean * t * t
            y = -0.038 - bow * t ** 2
            z = -0.004 - long_ * t
            front.append([(x - half, y, z), (x + half, y, z)])
            back.append([(x - half, y + thick, z), (x + half, y + thick, z)])
        verts = [p for row in front for p in row] + [p for row in back for p in row]
        m = 2 * (n + 1)
        faces = [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(n)]
        sides = [(2 * q, 2 * q + 2, m + 2 * q + 2, m + 2 * q) for q in range(n)]
        sides += [(2 * q + 3, 2 * q + 1, m + 2 * q + 1, m + 2 * q + 3) for q in range(n)]
        studio.mesh("Rib end", verts, [f[::-1] for f in faces] + [tuple(m + i for i in f) for f in faces] + sides, F.cedar, True)
    for g in range(5):
        x0 = -L + 0.1 + g * (length - 0.2) / 4 - 0.035
        pts = []
        for q in range(8 * 8 + 1):
            a = tau * q / 8
            pts.append((x0 + 0.07 * q / 64, -0.045 + 0.022 * cos(a), -0.001 + 0.018 * sin(a)))
        tube(pts, 0.0018, F.spruce_root, res=0)


def rib_bundle(n=4, length=0.62):
    """Split cedar ribs, bent to the hull's curve and tied in a bundle
    to hold their shape while they dry, lying along x."""
    for k in range(n):
        dy = (k - (n - 1) / 2) * 0.03
        pts = []
        for q in range(9):
            t = q / 8 - 0.5
            pts.append((t * length, dy, 0.012 + 0.12 * (1 - 4 * t * t) * (1 - 0.08 * k)))
        tube(pts, 0.006, F.cedar, res=1)
    for x in (-0.3 * length, 0.3 * length):
        z = 0.012 + 0.12 * (1 - 4 * (x / length) ** 2)
        ring(x, 0, z - 0.004, 0.055, 0.0025, F.spruce_root, rot=(0, pi / 2, 0), n=16)


def root_coil(r=0.06, turns=6):
    """A coil of split spruce root, lying flat."""
    pts = []
    for q in range(turns * 16 + 1):
        a = tau * q / 16
        rr = r * (0.55 + 0.45 * q / (turns * 16))
        pts.append((rr * cos(a), rr * sin(a), 0.004 + 0.0025 * sin(a * 3.0) + 0.006 * (q % 32 > 16) * (q / (turns * 16))))
    tube(pts, 0.0045, F.spruce_root)
    # A second, looser layer lying over the first, and a loose end.
    pts = [(r * 0.8 * cos(tau * q / 16 + 0.5), r * 0.8 * sin(tau * q / 16 + 0.5), 0.012 + 0.002 * sin(q)) for q in range(2 * 16 + 1)]
    pts.append((r * 1.4, r * 0.3, 0.004))
    tube(pts, 0.004, F.spruce_root)


def _folded_makak(w, d, h):
    n, rows_ = 48, 7

    def wall(a, t, out=0.0):
        # A squared oval at the foot, a plain one at the mouth.
        p = 5.0 - 2.8 * t
        k = (abs(cos(a)) ** p + abs(sin(a)) ** p) ** (-1 / p)
        grow = 0.9 + 0.1 * t + 0.02 * sin(pi * t)
        return (w / 2 * grow + out) * k * cos(a), (d / 2 * grow + out) * k * sin(a), h * t

    start = -pi / 2 + 0.16
    verts, uv = [], []
    for j in range(rows_ + 1):
        for i in range(n + 1):
            a = start + tau * i / n
            x, y, z = wall(a, j / rows_, 0.0014 * (i == n))
            verts.append((x, y, z))
            uv.append((0.52 + 0.3 * i / n * (w + d) / 0.27, 0.16 + z / 0.75))
    faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(rows_) for i in range(n)]
    studio.mesh(F.canoe_tan.name, verts, faces, F.canoe_tan, True, uv=uv)
    # The seam up the front: the lapped end, in running stitches.
    for k in range(max(4, int(h / 0.013))):
        t = 0.08 + 0.78 * (k + 0.5) / max(4, int(h / 0.013))
        a = start + 0.05
        (x0, y0, z), (x1, y1, _) = wall(a - 0.14, t, 0.0012), wall(a + 0.05, t, 0.0012)
        tube([(x0, y0, z), ((x0 + x1) / 2, (y0 + y1) / 2 - 0.0016, z + 0.0008), (x1, y1, z + 0.0016)], 0.0009, F.spruce_root, res=1)
    # The rim: a split hoop outside the bark, wrapped all the way round.
    hoop = [wall(tau * i / 40, 0.93, 0.0018) for i in range(40)]
    tube(hoop, 0.0032, F.cedar, closed=True, res=1)
    wraps = max(18, int((w + d) * 1.57 / 0.0105))
    for k in range(wraps):
        a = tau * (k + 0.5) / wraps
        (x0, y0, z0), (x1, y1, z1) = wall(a, 0.885, 0.001), wall(a, 0.965, 0.001)
        xm, ym, zm = wall(a + 0.02, 0.925, 0.0062)
        tube([(x0, y0, z0), (xm, ym, zm), (x1, y1, z1)], 0.0011, F.spruce_root, res=1)
    # The lid: a disc of bark let down over the mouth, a hoop on its edge
    # and a loop of root to lift it by.
    rim = [wall(tau * i / n, 1.0, 0.0035) for i in range(n)]
    top = []
    for f, up in ((1.0, 0.0), (1.0, 0.0045), (0.72, 0.007), (0.4, 0.0085)):
        top += [(x * f, y * f, h + up) for x, y, _ in rim]
    top.append((0.0, 0.0, h + 0.009))
    lid = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]
    lid += [(3 * n + i, 3 * n + (i + 1) % n, 4 * n) for i in range(n)]
    studio.mesh(F.canoe_bark.name, top, lid, F.canoe_bark, True, uv=[(0.3 + x / 1.5, 0.6 + y / 0.75) for x, y, _ in top])
    tube([(x, y, h + 0.0035) for x, y, _ in (wall(tau * i / 40, 1.0, 0.004) for i in range(40))], 0.0017, F.spruce_root, closed=True, res=1)
    tube([(-0.014, 0, h + 0.006), (-0.012, 0, h + 0.017), (0, 0, h + 0.022), (0.012, 0, h + 0.017), (0.014, 0, h + 0.006)], 0.0016, F.spruce_root, bezier=True)


def makak(w=0.16, d=0.11, h=0.12, picture=False):
    """A birchbark makak (lidded container), its rim sewn with spruce
    root, w by d in plan. picture=True folds it from a room's bark picture
    (F.canoe_tan, as birchbark_canoe): four-square at the foot and oval at
    the mouth, as a folded sheet makes it, its front seam and its rim hoop
    lashed with split root, under a lid of the same bark."""
    if picture:
        _folded_makak(w, d, h)
        return
    r = w / 2
    with group((0, 0, 0), scale=(1, d / w, 1)):
        lathe(0, 0, 0, [(0, 0), (r * 0.94, 0), (r, h * 0.12), (r, h * 0.86), (r * 0.98, h), (0, h)], F.birch_bark, n=28)
        ring(0, 0, h - 0.008, r + 0.001, 0.003, F.spruce_root, n=28)
        lathe(0, 0, h, [(0, 0), (r * 1.03, 0), (r * 1.04, 0.012), (r * 0.9, 0.018), (0, 0.02)], F.birch_inner, n=28)


def bark_roll(r=0.045, length=0.26, outer=None, at=(0.0, 0.0), turns=4):
    """Birch bark rolled for storing, lying along x on z = 0, its white
    outer side out and its lenticels along the roll: a spiral, so its free
    edge laps over itself and the coils show at both ends, tied with split
    root. `outer` as bark_panel's, starting `at` that many metres into it."""
    n = 40
    drop, wall = 0.0022, 0.0021
    # The free edge lies on the shoulder that faces the room.
    turn0 = 2.75

    def ring_at(a, inset=0.0):
        # The skin steps in by one thickness over a full turn.
        rr = r - drop * (a / tau) - inset
        return rr * cos(turn0 + a), r + rr * sin(turn0 + a)

    rows = []
    for i in range(n + 1):
        a = tau * i / n
        y, z = ring_at(a)
        rows.append([(-length / 2 + length * j / 4, y, z) for j in range(5)])
    verts = [p for row in rows for p in row]
    faces = [(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(n) for j in range(4)]
    m = outer[0] if outer else F.birch_white
    studio.mesh(m.name, verts, faces, m, True, uv=[outer[1](at[0] + x + length / 2, at[1] + r * tau * i / n) for i, row in enumerate(rows) for x, _, _ in row] if outer else None)
    # The cut edge where the skin laps over its other end.
    (y0, z0), (y1, z1) = ring_at(0.0), ring_at(tau)
    studio.mesh("Bark edge", [(-length / 2, y0, z0), (length / 2, y0, z0), (length / 2, y1, z1), (-length / 2, y1, z1)], [(0, 1, 2, 3)], F.birch_inner)
    # The ends: pale coils with dark between them.
    for s in (-1, 1):
        x = s * (length / 2 - 0.0015)
        disc = [(x, *ring_at(tau * i / n, 0.0004)) for i in range(n)]
        studio.mesh("Bark coils", disc + [(x, 0.0, r)], [(i, (i + 1) % n, n) if s > 0 else ((i + 1) % n, i, n) for i in range(n)], F.slot_dark)
        coil = []
        for i in range(turns * n + 1):
            a = tau * i / n
            rr = r - (r * 0.72) * i / (turns * n)
            y, z = rr * cos(turn0 + a), r + rr * sin(turn0 + a)
            yi, zi = (rr - wall) * cos(turn0 + a), r + (rr - wall) * sin(turn0 + a)
            coil += [(s * length / 2, y, z), (s * length / 2, yi, zi)]
        studio.mesh("Bark coils", coil, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[:: -s] for i in range(turns * n)], F.birch_inner)
    for x in (-0.27 * length, 0.27 * length):
        ring(x, 0, r, r + 0.0006, 0.002, F.spruce_root, rot=(0, pi / 2, 0), n=28)
        # Its knot, on top.
        ball(x, -r * 0.45, r * 1.9, 0.0045, 0.0038, 0.003, F.spruce_root, n=12)


def pitch_cake(outer=None):
    """Spruce gum on a curled scrap of birch bark (`outer`: bark_panel's): one lump boiled down
    with fat and charcoal, ready for a seam, and tears of the raw amber
    gum it's made from."""
    rows = [[(-0.085 + 0.17 * i / 14, -0.052 + 0.104 * j / 8 + 0.004 * sin(i * 0.9), 0.0015 + 0.017 * (abs(i - 7) / 7) ** 2.6 + 0.0012 * sin(j * 1.3 + i)) for i in range(15)] for j in range(9)]
    studio.mesh("Bark scrap", [p for row in rows for p in row], [(j * 15 + i, j * 15 + i + 1, j * 15 + i + 16, j * 15 + i + 15) for j in range(8) for i in range(14)], outer[0] if outer else F.birch_white, True, uv=[outer[1](x + 0.2, y + 0.26) for row in rows for x, y, _ in row] if outer else None)
    under = [(x, y, z - 0.0022) for row in rows for x, y, z in row]
    studio.mesh("Bark scrap under", under, [(j * 15 + i + 15, j * 15 + i + 16, j * 15 + i + 1, j * 15 + i) for j in range(8) for i in range(14)], F.birch_inner, True)
    ball(-0.024, 0.006, 0.0165, 0.034, 0.029, 0.0165, F.spruce_gum, n=24)
    for x, y, r in ((0.032, 0.018, 0.0125), (0.046, -0.008, 0.0095), (0.026, -0.018, 0.0105), (0.054, 0.016, 0.0075), (0.014, -0.034, 0.007)):
        ball(x, y, 0.003 + r * 0.8, r, r * 0.86, r * 0.92, F.gum_amber, n=18)


def diorama_window(w, h, depth, sill, backdrop=None, image=None, light_power=9.0, wall_t=0.3, reflect=0.0, foot=None):
    """A habitat diorama let into a +Y wall: the opening (w by h, its sill
    at `sill`) is in the wall face at y = 0 and the recess runs back to
    y = depth behind it. Builds the oak architrave and label sill on the
    room side, the glass (live), the recess's lined sides and ceiling, a
    curved backdrop (a cyclorama: flat `backdrop` colour until its picture
    arrives; `image` is (material, uv) for it, mapped across the whole
    curve) and a hidden light over the opening. `reflect` hangs the same
    backdrop upside down that far below the sill, for a scene with water
    in it. `foot` gives the scene's height over the sill where it meets the
    curve, at x and y: the painting then starts there, so none of it is lit
    from under the ground. The scene inside is the room's own. mark('furniture') for the
    sill."""
    top = sill + h
    # Room side: a deep oak architrave with an ebony bead, and a sloped
    # label sill under the glass.
    for sx in (-1, 1):
        box(sx * (w / 2 + 0.07), -0.03, (sill + top + 0.14) / 2, 0.14, 0.06, h + 0.14, oak, 0.006)
        box(sx * (w / 2 + 0.005), -0.062, (sill + top) / 2, 0.012, 0.01, h, ebony, 0.002)
    box(0, -0.03, top + 0.09, w + 0.28, 0.06, 0.18, oak, 0.006)
    for dz, grow, dd, hh in ((0.19, 0.34, 0.08, 0.04), (0.23, 0.38, 0.1, 0.03)):
        box(0, -dd / 2, top + dz, w + grow, dd, hh, ebony if dz > 0.2 else oak, 0.005)
    box(0, -0.005 - 0.03, top + 0.002, w, 0.01, 0.012, ebony, 0.002)
    with group((0, 0, sill)):
        mark("furniture", w=w + 0.28, d=0.3, h=sill)
        box(0, -0.13, -0.02, w + 0.28, 0.26, 0.04, oak, 0.008)
        box(0, -0.25, -0.05, w + 0.3, 0.03, 0.1, ebony, 0.006)
    # The glass, live, set back in the opening.
    box(0, 0.06, (sill + top) / 2, w, 0.008, h, glazing(), 0)
    # The recess: sides, ceiling and a floor under the scene, dark.
    lining = F.case_felt
    for sx in (-1, 1):
        box(sx * (w / 2 + 0.01), (wall_t + depth) / 2, (sill + top + 0.3) / 2 - 0.1 - reflect / 2, 0.02, depth - wall_t, h + 0.5 + reflect, lining, 0)
    box(0, (wall_t + depth) / 2, top + 0.31, w + 0.04, depth - wall_t, 0.02, lining, 0)
    box(0, (wall_t + depth) / 2, sill - 0.12 - reflect, w + 0.04, depth - wall_t, 0.02, lining, 0)
    # The cyclorama: flat across the back, curving forward at each end to
    # the sides, from below the scene to above the opening.
    m = backdrop or F.diorama_sky
    n = 40
    verts, faces, uvs = [], [], []
    z0, z1 = sill - 0.1, top + 0.3
    for i in range(n + 1):
        a = pi * i / n
        x = -w / 2 * cos(a)
        y = wall_t + 0.05 + (depth - wall_t - 0.08) * abs(sin(a)) ** 0.3
        verts += [(x, y, z0), (x, y, z1)]
        uvs += [(i / n, 0.0), (i / n, 1.0)]
    for i in range(n):
        k = 2 * i
        faces.append((k, k + 2, k + 3, k + 1))
    if image:
        mat, (u0, v0, u1, v1) = image
        uv = [(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v) for u, v in uvs]
        if foot:
            # Each strip an upright of its own, from the lower of
            # its two feet; the scene runs on behind.
            cut, at, tiles = [], [], []
            for i in range(n):
                (xa, ya, _), (xb, yb, _) = verts[2 * i], verts[2 * i + 2]
                low = max(z0, sill + min(foot(xa, ya), foot(xb, yb), foot((xa + xb) / 2, (ya + yb) / 2)) - 0.001)
                f = (low - z0) / (z1 - z0)
                tiles.append(tuple(range(4 * i, 4 * i + 4)))
                cut += [(xa, ya, low), (xb, yb, low), (xb, yb, z1), (xa, ya, z1)]
                at += [(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v) for u, v in ((i / n, f), ((i + 1) / n, f), ((i + 1) / n, 1.0), (i / n, 1.0))]
            studio.mesh("Backdrop", cut, tiles, mat, True, uv=at)
        else:
            studio.mesh("Backdrop", verts, faces, mat, True, uv=uv)
        if reflect:
            # Turned over about the sill's level and cut off at `reflect`:
            # from the sill down, for above it the two would share one
            # surface and the upside-down one show through in patches.
            a, t = 0.1 / (z1 - z0), (reflect + 0.1) / (z1 - z0)
            under = [(x, y, sill if z == z0 else sill - reflect) for x, y, z in verts]
            studio.mesh("Backdrop below", under, [f[::-1] for f in faces], mat, True, uv=[(u0 + (u1 - u0) * u, v0 + (v1 - v0) * (t if v else a)) for u, v in uvs])
    else:
        studio.mesh("Backdrop", verts, faces, m, True)
    # The hidden lights, in the header, washing the scene and backdrop.
    for x in (-w / 4, w / 4):
        light((x, wall_t + 0.15, top + 0.2), light_power, "e9f1ff", 0.5, (x * 0.6, depth * 0.75, sill), 0.1)


# ---- The fur trade (Gallery II) ------------------------------------------------
# A trading post's counter and shelves and the goods traded across them,
# beaver pelts, a strongbox, a voyageur canoe's trestles and cargo.


def _nail(x, y, z, r=0.0045):
    """A hand-forged nail head on a -Y face at y."""
    cyl(x, y - 0.0012, z, r, 0.0024, studio.iron, rot=(pi / 2, 0, 0), b=0.0006, n=8)


def trade_counter(w=3.4, d=0.72, h=0.96, seed=3):
    """A trading post's plank counter: two wide boards on top, overhanging
    the customer's side (-Y) by 16 cm, a front of nailed upright boards
    between a top rail and a kick rail, boarded ends and an open back with
    a low shelf for the trader. mark('furniture')."""
    from random import Random

    rnd = Random(seed)
    mark("furniture", w=w, d=d, h=h)
    pine = F.rough_pine
    yf, yb = -d / 2 + 0.16, d / 2 - 0.04
    top = 0.045
    # The top: two boards, a hair apart and not quite level.
    for y0, y1 in ((-d / 2, -0.002), (0.002, d / 2)):
        box(0, (y0 + y1) / 2, h - top / 2 + rnd.uniform(-0.001, 0.001), w, y1 - y0, top, pine, 0.006)
    # Cleats under the top at the ends and middle.
    for x in (-w / 2 + 0.06, 0.0, w / 2 - 0.06):
        box(x, (yf + yb) / 2, h - top - 0.02, 0.05, yb - yf, 0.04, pine, 0.004)
    # Front: upright boards, nailed to the rails behind. They butt: gaps of
    # a few millimetres break into dashes from across a room, so the room's
    # shader rules them (assets/js/second_copy/view.js, `joints`).
    n = max(3, round((w - 0.06) / 0.2))
    bw = (w - 0.06) / n
    z0, z1 = 0.0, h - top - 0.004
    for i in range(n):
        x = -w / 2 + 0.03 + bw * (i + 0.5)
        dy = rnd.uniform(-0.0015, 0.0015)
        box(x, yf + dy, (z0 + z1) / 2, bw, 0.022, z1 - z0, pine, 0)
        for z in (0.09, z1 - 0.07):
            for sx in (-1, 1):
                _nail(x + sx * bw * 0.25, yf + dy - 0.011, z)
    # The rails the boards hang on, inside, and the shelf behind. A tar
    # paper lining stops the light between the boards.
    box(0, yf + 0.0135, (z0 + z1) / 2, w - 0.08, 0.002, z1 - z0 - 0.01, F.slot_dark, 0)
    for z in (0.09, z1 - 0.07):
        box(0, yf + 0.036, z, w - 0.08, 0.04, 0.08, pine, 0.004)
    box(0, (yf + yb) / 2 + 0.03, 0.32, w - 0.1, yb - yf - 0.04, 0.025, pine, 0.003)
    box(0, (yf + yb) / 2, 0.02, w - 0.06, yb - yf, 0.04, pine, 0.003)
    # Ends, boarded front to back.
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.016), (yf + yb) / 2, (z0 + z1) / 2, 0.032, yb - yf + 0.02, z1 - z0, pine, 0.004)
    # A kick board along the boards' feet, scuffed by boots.
    box(0, yf - 0.021, 0.034, w - 0.02, 0.02, 0.066, pine, 0.004)
    # Back posts.
    for x in (-w / 2 + 0.06, 0.0, w / 2 - 0.06):
        box(x, yb - 0.025, (z0 + z1) / 2, 0.06, 0.05, z1 - z0, pine, 0.004)
    # Wear: the top's front edge worn pale where arms and goods slid.
    box(0, -d / 2 + 0.05, h + 0.0002, w * 0.7, 0.09, 0.0004, F.rough_pine, 0)


def trade_shelves(w=3.2, h=2.3, d=0.42, levels=(0.3, 0.78, 1.24, 1.7), pegs=0):
    """Open plank shelving on a +Y wall face at y = 0: a back of upright
    boards, uprights every metre or so, plank shelves on cleats and a
    crown board. `pegs` adds that many turned pegs under the crown for
    hanging goods. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    pine = F.rough_pine
    n = max(3, round(w / 0.22))
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n
        box(x, -0.012, h / 2, w / n - 0.005, 0.022, h, pine, 0.002)
    bays = max(1, round(w / 1.1))
    for i in range(bays + 1):
        x = -w / 2 + 0.02 + (w - 0.04) * i / bays
        box(x, -d / 2, h / 2, 0.04, d - 0.02, h, pine, 0.004)
    for z in levels:
        box(0, -d / 2 - 0.005, z, w - 0.02, d - 0.03, 0.03, pine, 0.003)
        box(0, -d + 0.03, z - 0.03, w - 0.06, 0.03, 0.03, pine, 0.003)
    box(0, -(d + 0.03) / 2, h - 0.02, w + 0.06, d + 0.03, 0.04, pine, 0.004)
    box(0, -d - 0.004, h - 0.07, w + 0.06, 0.03, 0.1, pine, 0.004)
    for i in range(pegs):
        x = -w / 2 + w * (i + 0.5) / pegs
        cyl(x, -d - 0.05, h - 0.08, 0.012, 0.08, oak, rot=(pi / 2, 0, 0), n=12)


def cloth_bolt(m, w=0.6, d=0.3, h=0.1, list_m=None, layers=5, seed=1):
    """A bolt of wool cloth folded flat, its white selvedge (the list)
    near one end. Lies on its face at z = 0, the folds toward -Y."""
    from random import Random

    rnd = Random(seed)
    list_m = list_m or F.stroud_list
    t = h / layers
    for i in range(layers):
        ww = w - rnd.uniform(0, 0.014)
        with group((rnd.uniform(-0.005, 0.005), rnd.uniform(-0.005, 0.005), t * i)):
            _folded_layer(ww, d, t * 1.03, _runs(ww, m, [(w / 2 - 0.035, 0.02, list_m)]), seed * 17 + i, rnd.uniform(-0.01, 0.01))


def _folded_layer(w, d, t, bands, seed, lean=0.0):
    """One fold of heavy cloth, w along X, its rounded fold toward -Y,
    sagging and waving a little as wool does. `bands` is (x0, x1, finish)
    runs along X, so a woven stripe goes right round the fold."""
    from random import Random

    rnd = Random(seed)
    p1, p2, p3 = (rnd.uniform(0, 6.28) for _ in range(3))
    ring = []
    # A flattened loop: over the top to the fold, round it, back under.
    for k in range(5):
        ring.append((d / 2 - (d - t * 0.5) * k / 4, 1.0))
    for k in range(1, 7):
        a = pi / 2 + pi * k / 7
        ring.append((-d / 2 + t * 0.5 + t * 0.5 * cos(a), sin(a)))
    for k in range(5):
        ring.append((-d / 2 + t * 0.5 + (d - t * 0.5) * k / 4, -1.0))
    n = len(ring)
    for x0, x1, m in bands:
        steps = max(1, round((x1 - x0) / 0.035))
        verts, faces = [], []
        for i in range(steps + 1):
            x = x0 + (x1 - x0) * i / steps
            end = 1 - 0.22 * max(0.0, abs(2 * x / w) - 0.86) / 0.14
            wave = 0.0022 * sin(x * 19 + p1) + 0.0016 * sin(x * 43 + p2)
            for y, side in ring:
                bulge = 0.0025 * sin(x * 14 + p3) * (1 if y < 0 else 0)
                verts.append((x, y - bulge + lean * x, t / 2 + side * t * 0.49 * end + wave * (0.4 + 0.6 * (side > 0))))
        for i in range(steps):
            for j in range(n - 1):
                q = i * n + j
                faces.append((q, q + 1, q + n + 1, q + n))
        studio.mesh("Folded cloth", verts, faces, m, True)
        for x_end, sign in ((x0, -1), (x1, 1)):
            if abs(abs(x_end) - w / 2) < 1e-6:
                k = 0 if sign < 0 else steps
                loop = verts[k * n:(k + 1) * n]
                f = tuple(range(n))
                studio.mesh("Folded cloth end", loop, [f[::-1] if sign < 0 else f], m, True)


def _runs(w, field, stripes):
    """(x0, x1, finish) runs along a cloth w wide from its stripes, given
    as (x, width, finish) in order."""
    out, x = [], -w / 2
    for at, bw, m in sorted(stripes, key=lambda q: q[0]):
        out += [(x, at - bw / 2, field), (at - bw / 2, at + bw / 2, m)]
        x = at + bw / 2
    return out + [(x, w / 2, field)]


def folded_blanket(w=0.56, d=0.38, h=0.07, field=None, stripes=None, points=3, seed=1):
    """A point blanket folded in four: thick cream wool, its bands of
    green, red, yellow and indigo woven round one end, and the short
    points (its size mark) on top near the other."""
    from random import Random

    field = field or F.blanket_white
    stripes = stripes or (F.blanket_green, F.blanket_red, F.blanket_yellow, F.blanket_indigo)
    rnd = Random(seed + round(w * 1000))
    bands, x = [], w / 2 - 0.05
    for i, m in enumerate(stripes):
        bw = 0.03 if i in (0, 3) else 0.022
        bands.append((x, bw, m))
        x -= bw + 0.012
    layers = 3
    t = h / layers
    for i in range(layers):
        dx = rnd.uniform(-0.004, 0.004)
        with group((dx, rnd.uniform(-0.006, 0.006), t * i)):
            ww = w - rnd.uniform(0, 0.01)
            _folded_layer(ww, d, t * 1.03, _runs(ww, field, bands), seed * 31 + i, rnd.uniform(-0.012, 0.012))
    for i in range(points):
        box(-w / 2 + 0.05 + i * 0.016, -d / 2 + 0.08, h + 0.0016, 0.006, 0.07, 0.0012, F.blanket_indigo, 0)


def copper_kettle(r=0.13, h=0.15, bail=0.9):
    """A trade kettle of sheet copper: a round belly, a rolled rim, two
    riveted ears and an iron bail laid over to one side (bail, radians
    from upright), tinned bright inside. Sits on its base at z = 0."""
    cu = F.copper
    outside = [
        (0.0, 0.0), (r * 0.7, 0.0), (r * 0.86, 0.006), (r * 0.94, 0.02), (r * 0.985, h * 0.2), (r, h * 0.38), (r * 0.995, h * 0.55),
        (r * 0.97, h * 0.72), (r * 0.93, h * 0.86), (r * 0.915, h * 0.94), (r * 0.94, h * 0.965), (r * 0.965, h - 0.002), (r * 0.96, h + 0.003), (r * 0.935, h + 0.003),
    ]
    inside = [(r * 0.935, h + 0.003), (r * 0.9, h - 0.004), (r * 0.9, h * 0.88), (r * 0.955, h * 0.7), (r * 0.975, h * 0.4), (r * 0.92, 0.024), (r * 0.6, 0.008), (0.0, 0.008)]
    lathe(0, 0, 0, outside, cu, n=48)
    lathe(0, 0, 0, inside, F.tinned, n=48)
    # A band of darker tarnish where the hand and the fire have been.
    lathe(0, 0, 0, [(r * 0.71, -0.0004), (r * 0.866, 0.0056), (r * 0.947, 0.02), (r * 0.972, h * 0.12)], F.copper_dark, n=48)
    ear_z = h * 0.86
    for sx in (-1, 1):
        box(sx * r * 0.93, 0, ear_z, 0.008, 0.03, 0.04, cu, 0.002)
        for dz in (-0.01, 0.01):
            ball(sx * r * 0.94, 0, ear_z + dz, 0.006, 0.006, 0.006, cu, n=8)
    pts = []
    for i in range(13):
        a = pi * i / 12
        x, z = -cos(a) * r * 0.97, sin(a) * r * 0.75
        pts.append((x, -sin(bail) * z, ear_z + 0.012 + cos(bail) * z))
    tube(pts, 0.0028, studio.iron, bezier=False)


def trade_silver(w=0.42, d=0.28, seed=5):
    """A shallow felt-lined tray of trade silver: ring brooches, two arm
    bands and a row of small cone ear bobs. Sits at z = 0."""
    from random import Random

    rnd = Random(seed)
    mark("furniture", w=w, d=d, h=0.04)
    box(0, 0, 0.006, w, d, 0.012, oak, 0.003)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.008), 0.018, w, 0.016, 0.024, oak, 0.003)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.008), 0, 0.018, 0.016, d - 0.032, 0.024, oak, 0.003)
    box(0, 0, 0.0135, w - 0.03, d - 0.03, 0.003, F.case_felt, 0)
    ag = F.trade_silver
    z = 0.017
    for i in range(6):
        x = -w / 2 + 0.06 + (i % 3) * 0.07
        y = 0.05 - (i // 3) * 0.075
        rr = rnd.uniform(0.02, 0.03)
        ring(x, y, z, rr, 0.0016, ag, n=32)
        # The pin across, its tip resting on the far side.
        a = rnd.uniform(0, pi)
        bar((x - cos(a) * rr, y - sin(a) * rr, z + 0.001), (x + cos(a) * rr, y + sin(a) * rr, z + 0.0015), 0.0011, ag, n=6)
    for k, (x, y) in enumerate(((0.1, 0.045), (0.12, -0.045))):
        with group((x, y, z), rot=(0, 0, 0.3 * k)):
            lathe(0, 0, 0, [(0.044, 0.0), (0.046, 0.0), (0.046, 0.028), (0.044, 0.028), (0.044, 0.0)], ag, n=40)
    for i in range(5):
        x = -w / 2 + 0.05 + i * 0.03
        lathe(x, -d / 2 + 0.04, z, [(0.0, 0.0), (0.006, 0.0), (0.002, 0.022), (0.0, 0.022)], ag, n=12)


# Fur pictures tile every FUR_TILE metres. UVs are stored 0..1 (export
# clips them), so a pelt's fur side is mapped flat across FUR_SPAN metres
# and the room's shader repeats the picture FUR_SPAN / FUR_TILE times.
FUR_TILE = 0.3
FUR_SPAN = 2.4


def fur_uv(verts, seed=0, tile=FUR_TILE, axes=(0, 1), spine=None, mirror=False):
    """UVs for a fur side, projected along the third axis onto `axes`
    (XY by default), one picture repeat every `tile` metres (FUR_TILE or
    more) with the hair running down the second axis. A seed shifts the
    picture so neighbouring pelts don't match; `spine` (a fraction across
    the picture) puts that column of it at the pelt's middle instead, for
    a picture with a darker band down it."""
    from random import Random

    rnd = Random(seed)
    unit = FUR_TILE / FUR_SPAN / tile
    du = rnd.uniform(0, FUR_TILE / FUR_SPAN) if spine is None else spine * FUR_TILE / FUR_SPAN
    dv = rnd.uniform(0, FUR_TILE / FUR_SPAN)
    a, b = axes
    su = -unit if mirror else unit
    return [(0.5 + du + p[a] * su, 0.5 + dv + p[b] * unit) for p in verts]


def beaver_pelt(rx=0.3, ry=0.34, hoop=True, fur_up=True, seed=1):
    """A beaver pelt stretched oval on a willow hoop, laced to it all the
    way round, lying in the XY plane at z = 0 with the fur up (or the
    dried skin up). Without a hoop, a dry flat pelt as it was packed."""
    from random import Random

    rnd = Random(seed)
    nr, na = 6, 48
    # Packed pelts dried out of shape: rougher edges than hooped ones.
    amp = 1.0 if hoop else 2.2
    wobble = [1 + amp * (0.035 * sin(3 * a + seed) + 0.02 * rnd.uniform(-1, 1)) for a in range(na)]
    wobble = [(wobble[i - 1] + 2 * wobble[i] + wobble[(i + 1) % na]) / 4 for i in range(na)]

    def surface(side):
        verts, faces = [(0.0, 0.0, side * 0.006 + (0.012 if hoop else 0.005))], []
        for j in range(1, nr + 1):
            f = j / nr
            for i in range(na):
                a = 2 * pi * i / na
                e = 1 + (wobble[i] - 1) * f
                dome = (0.012 if hoop else 0.005) * (1 - f * f) + side * 0.006 * (1 - f ** 4)
                verts.append((rx * f * e * cos(a), ry * f * e * sin(a), dome))
        for i in range(na):
            faces.append((0, 1 + i, 1 + (i + 1) % na) if side > 0 else (0, 1 + (i + 1) % na, 1 + i))
        for j in range(nr - 1):
            for i in range(na):
                a0, a1 = 1 + j * na + i, 1 + j * na + (i + 1) % na
                b0, b1 = a0 + na, a1 + na
                faces.append((a0, b0, b1, a1) if side > 0 else (a0, a1, b1, b0))
        return verts, faces

    up, down = (F.beaver, F.beaver_skin) if fur_up else (F.beaver_skin, F.beaver)
    v, f = surface(1)
    # One repeat of the fur across the pelt, its darker band down the
    # middle like the back of the animal (prompt 14's picture has one at
    # its middle column), so no stripes repeat across it.
    fur = dict(tile=max(FUR_TILE, 2.2 * rx), spine=0.5, mirror=seed % 2 == 1)
    studio.mesh("Pelt", v, f, up, True, uv=fur_uv(v, seed, **fur) if fur_up else None)
    v, f = surface(-1)
    studio.mesh("Pelt", v, f, down, True, uv=None if fur_up else fur_uv(v, seed, **fur))
    if hoop:
        gap = 0.05
        pts = []
        for i in range(na + 1):
            a = 2 * pi * i / na
            pts.append(((rx + gap) * cos(a), (ry + gap) * sin(a), 0.004))
        tube(pts, 0.007, F.willow, closed=True)
        for i in range(0, na, 2):
            a = 2 * pi * i / na
            e = wobble[i]
            bar((rx * e * 0.97 * cos(a), ry * e * 0.97 * sin(a), 0.006), ((rx + gap) * cos(a + 0.05), (ry + gap) * sin(a + 0.05), 0.006), 0.0012, F.sinew, n=5)


def number_drum(faces, r=0.0245, w=0.03, size=0.0235, font="Sans-Bold", tilt=0.28):
    """One wheel of a number lock, turning on local X and read from -Y: a
    white drum with its numbers round the rim, between two milled brass
    flanges. `faces` are the three words in sight, from the one below the
    window's middle to the one above, and `tilt` turns the middle one up
    toward someone standing over a low lock."""
    brass = studio.brass
    cyl(0, 0, 0, r, w, F.enamel_white, rot=(0, pi / 2, 0), n=40)
    for sx in (-1, 1):
        cyl(sx * (w / 2 + 0.0025), 0, 0, r + 0.003, 0.005, brass, rot=(0, pi / 2, 0), n=40)
    for near, face in zip((-1, 0, 1), faces):
        a = near * 0.72 + tilt
        with group((0, -(r + 0.0007) * cos(a), (r + 0.0007) * sin(a)), rot=(-a, 0, 0)):
            text(face, 0, 0, 0, size, ebony, font)


def strongbox(w=0.6, d=0.4, h=0.36, lid=False, digits=(0, 0, 0)):
    """An iron-bound oak strongbox with a brass lock of three number
    wheels under its hasp. Builds the body (lid=False) or the lid
    (lid=True): the game opens the lid about its back top edge, at
    (y = d/2, z = h - LID_H). Front toward -Y. mark('furniture') on the
    body. The sides are boarded, a few planks each, which also gives the
    set's per-vertex light points all over them; the inside is lined in
    green baize."""
    lh = STRONGBOX_LID
    hb = h - lh
    iron = studio.iron
    baize = F.drawer_baize
    if not lid:
        mark("furniture", w=w, d=d, h=h)
        t = 0.022
        rows = 3
        ph = hb / rows
        # Front and back: three boards each, a hair apart.
        for sy in (-1, 1):
            for r in range(rows):
                box(0, sy * (d / 2 - t / 2), ph * (r + 0.5), w - 0.002, t, ph - 0.003, oak, 0.003)
            # Baize on the inside face, in panels.
            for k in range(3):
                box((k - 1) * (w - 2 * t) / 3, sy * (d / 2 - t - 0.001), hb / 2 + 0.0145, (w - 2 * t) / 3, 0.002, hb - 0.033, baize, 0)
        for sx in (-1, 1):
            for r in range(rows):
                box(sx * (w / 2 - t / 2), 0, ph * (r + 0.5), t, d - 2 * t, ph - 0.003, oak, 0.003)
            for k in range(2):
                box(sx * (w / 2 - t - 0.001), (k - 0.5) * (d - 2 * t) / 2, hb / 2 + 0.0145, 0.002, (d - 2 * t) / 2, hb - 0.033, baize, 0)
        # The floor, and its baize in a grid of pieces.
        box(0, 0, 0.015, w - 2 * t, d - 2 * t, 0.03, oak, 0.002)
        for i in range(3):
            for j in range(2):
                box((i - 1) * (w - 2 * t) / 3, (j - 0.5) * (d - 2 * t) / 2, 0.031, (w - 2 * t) / 3, (d - 2 * t) / 2, 0.002, baize, 0)
        # Bands up the front and back, and round the foot.
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * w * 0.3, sy * (d / 2 + 0.002), hb / 2, 0.04, 0.004, hb, iron, 0.0015)
        for sy in (-1, 1):
            box(0, sy * (d / 2 + 0.0025), 0.024, w + 0.01, 0.005, 0.034, iron, 0.0015)
        for sx in (-1, 1):
            box(sx * (w / 2 + 0.0025), 0, 0.024, 0.005, d, 0.034, iron, 0.0015)
        # Corner angles: two thin plates each, outside the boards.
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * (w / 2 - 0.02), sy * (d / 2 + 0.0035), hb / 2, 0.05, 0.003, hb, iron, 0.001)
                box(sx * (w / 2 + 0.0035), sy * (d / 2 - 0.02), hb / 2, 0.003, 0.05, hb, iron, 0.001)
                for z in (0.05, hb / 2, hb - 0.04):
                    ball(sx * (w / 2 - 0.025), sy * (d / 2 + 0.006), z, 0.008, 0.004, 0.008, iron, n=8)
        # Rivets on the front and back bands.
        for sx in (-1, 1):
            for sy in (-1, 1):
                for z in (0.06, hb / 2 - 0.03, hb / 2 + 0.03, hb - 0.03):
                    ball(sx * w * 0.3, sy * (d / 2 + 0.0045), z, 0.008, 0.004, 0.008, iron, n=8)
        # Drop handles at the ends, on pinned plates.
        for sx in (-1, 1):
            box(sx * (w / 2 + 0.003), 0, hb * 0.62, 0.006, 0.11, 0.06, iron, 0.002)
            for sy in (-1, 1):
                ball(sx * (w / 2 + 0.007), sy * 0.04, hb * 0.62 + 0.018, 0.006, 0.008, 0.008, iron, n=8)
            pts = [(sx * (w / 2 + 0.008), -0.05, hb * 0.62)]
            for i in range(1, 8):
                a = pi * i / 8
                pts.append((sx * (w / 2 + 0.014), -0.05 * cos(a), hb * 0.62 - 0.055 * sin(a)))
            pts.append((sx * (w / 2 + 0.008), 0.05, hb * 0.62))
            tube(pts, 0.005, iron)
        # The lock: a brass plate with a raised bezel and three number
        # wheels showing through their windows.
        lz = hb - 0.075
        box(0, -d / 2 - 0.005, lz, 0.17, 0.01, 0.09, iron, 0.003)
        # (The hasp passes through a gap in its upper edge.)
        box(0, -d / 2 - 0.0115, lz - 0.041, 0.166, 0.003, 0.005, brass, 0.001)
        for sx in (-1, 1):
            box(sx * 0.0535, -d / 2 - 0.0115, lz + 0.041, 0.059, 0.003, 0.005, brass, 0.001)
        for sx in (-1, 1):
            box(sx * 0.0815, -d / 2 - 0.0115, lz, 0.005, 0.003, 0.087, brass, 0.001)
        for k, dig in enumerate(digits):
            with group(((k - 1) * 0.046, -d / 2 + 0.008, lz - 0.004)):
                number_drum([str((dig - near) % 10) for near in (-1, 0, 1)])
        for sx in (-1, 1):
            for sz in (-1, 1):
                ball(sx * 0.075, -d / 2 - 0.0105, lz + sz * 0.035, 0.006, 0.003, 0.006, brass, n=8)
        # The staple the hasp drops over.
        box(0, -d / 2 - 0.014, lz + 0.0245, 0.022, 0.01, 0.006, iron, 0.002)
        return
    # The lid: two boards, overhanging a little, banded over the top and
    # down the back in strap hinges, its hasp hanging down over the lock.
    for sy in (-1, 1):
        box(0, sy * (d + 0.008) / 4, hb + lh / 2, w + 0.008, (d + 0.008) / 2 - 0.002, lh, oak, 0.008)
    for sx in (-1, 1):
        box(sx * w * 0.3, 0, hb + lh / 2 + 0.001, 0.04, d + 0.012, lh + 0.002, iron, 0.002)
        box(sx * w * 0.3, d / 2 + 0.007, hb - 0.035, 0.04, 0.004, 0.08, iron, 0.002)
        cyl(sx * w * 0.3, d / 2 + 0.008, hb + 0.004, 0.007, 0.05, iron, rot=(0, pi / 2, 0), n=12)
        for y in (-d / 2 + 0.04, -d / 6, d / 6, d / 2 - 0.04):
            ball(sx * w * 0.3, y, hb + lh + 0.002, 0.008, 0.008, 0.004, iron, n=8)
    box(0, -d / 2 - 0.0115, hb + lh / 2, 0.056, 0.016, lh, iron, 0.002)
    box(0, -d / 2 - 0.0165, hb - 0.022, 0.04, 0.006, 0.05, iron, 0.002)
    box(0, -d / 2 - 0.0195, hb - 0.03, 0.014, 0.004, 0.018, F.case_felt, 0)
    # Baize under the lid, seen when it opens, in pieces.
    for i in range(3):
        box((i - 1) * (w - 0.05) / 3, 0, hb - 0.0015, (w - 0.05) / 3, d - 0.05, 0.003, baize, 0)


STRONGBOX_LID = 0.075


def trestle(span=0.95, h=0.62, spread=0.5, pad=True):
    """A sawhorse: a squared beam on four splayed legs with braces, padded
    with a folded blanket where a canoe rests. The beam runs along Y.
    mark('furniture')."""
    mark("furniture", w=spread + 0.1, d=span, h=h)
    pine = F.rough_pine
    box(0, 0, h - 0.045, 0.09, span, 0.09, pine, 0.005)
    for sy in (-1, 1):
        y = sy * (span / 2 - 0.12)
        for sx in (-1, 1):
            # Each leg sawn off flat to the floor.
            bar((sx * 0.03, y, h - 0.07), (sx * spread / 2, y + sy * 0.06, 0.026), 0.026, pine, n=8)
            box(sx * spread / 2, y + sy * 0.06, 0.013, 0.052, 0.052, 0.026, pine, 0.004)
        box(0, y + sy * 0.02, h * 0.35, spread * 0.62, 0.025, 0.08, pine, 0.003)
    if pad:
        box(0, 0, h + 0.012, 0.16, span * 0.5, 0.024, F.blanket_red, 0.008)


def _pillow_point(xn, yn, zn, p):
    """Push a point of the unit cube out (or in) to the superellipsoid
    |x|^p + |y|^p + |z|^p = 1."""
    r = (abs(xn) ** p + abs(yn) ** p + abs(zn) ** p) ** (1 / p)
    return xn / r, yn / r, zn / r


def pillow(w, d, h, m, p=5.0, n=8, wrinkle=0.0, seed=1, flat=True, fur=False, ragged=0.0):
    """A soft, bulging block w x d x h standing on z = 0: a rounded box
    with vertices all over it (the set is lit per vertex), its faces
    gently wrinkled. For bales, bundles and packs. fur=True gives it fur
    UVs (fur_uv), each face projected straight on so the sides don't
    smear; ragged pushes its outline in and out, like a dried hide."""
    verts, faces, uvs = [], [], []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        for sgn in (-1, 1):
            base = len(verts)
            for j in range(n + 1):
                for i in range(n + 1):
                    q = [0.0, 0.0, 0.0]
                    q[a] = sgn
                    q[b] = -1 + 2 * i / n
                    q[c] = -1 + 2 * j / n
                    x, y, z = _pillow_point(*q, p)
                    k = 1.0
                    if wrinkle:
                        k += wrinkle * (sin(9 * x + 4 * y + seed) * sin(7 * z - 5 * x + 2 * seed) + 0.5 * sin(17 * y + 13 * z + seed))
                    zz = z * h / 2 * k + h / 2
                    if flat:
                        zz = max(0.0, zz)
                    r = k
                    if ragged:
                        t = atan2(y, x)
                        r *= 1 + ragged * (0.6 * sin(3 * t + seed) + 0.4 * sin(5 * t + 2.3 * seed) + 0.25 * sin(11 * t + seed * 0.7))
                    verts.append((x * w / 2 * r, y * d / 2 * r, zz))
            if fur:
                # Project each face along its own axis: the top and bottom
                # onto XY, the sides onto their upright plane with the hair
                # running along the edge, as a packed pelt's edge hair lies.
                axes = (0, 1) if a == 2 else ((2, 1) if a == 0 else (2, 0))
                uvs += fur_uv(verts[base:], seed + a, axes=axes)
            for j in range(n):
                for i in range(n):
                    v = base + j * (n + 1) + i
                    quad = (v, v + 1, v + n + 2, v + n + 1)
                    faces.append(quad if sgn > 0 else quad[::-1])
    studio.mesh("Pillow", verts, faces, m, True, uv=uvs if fur else None)
    return verts


def _cord_loop(w, d, h, p, axis, at, r, m, lift=0.004):
    """A cord tied round a pillow: a loop across it at x = at (axis 0) or
    y = at (axis 1), following the surface."""
    pts = []
    half = (w / 2, d / 2, h / 2)
    an = at / half[axis]
    for i in range(41):
        t = 2 * pi * i / 40
        cs, sn = cos(t), sin(t)
        mm = ((1 - abs(an) ** p) / (abs(cs) ** p + abs(sn) ** p)) ** (1 / p)
        other = 1 - axis
        q = [0.0, 0.0, 0.0]
        q[axis] = at
        q[other] = (mm * cs) * (half[other] + lift)
        q[2] = max(0.002, (mm * sn) * (half[2] + lift) + h / 2)
        pts.append(tuple(q))
    tube(pts, r, m, closed=True)


def _taut_loop(points, axis, at, r, m, reach=0.045):
    """A cord pulled tight round a pile of (x, y, z) points: a loop across
    it at x = at (axis 0) or y = at (axis 1), straight between the places
    that stand proudest near there."""
    other = 1 - axis
    near = sorted({(round(p[other], 4), round(p[2], 4)) for p in points if abs(p[axis] - at) < reach})

    def side(run):
        out = []
        for q in run:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (q[1] - out[-2][1]) <= (out[-1][1] - out[-2][1]) * (q[0] - out[-2][0]):
                out.pop()
            out.append(q)
        return out[:-1]

    hull = side(near) + side(near[::-1])
    cu, cv = (sum(q[k] for q in hull) / len(hull) for k in (0, 1))
    loop = []
    for (u0, v0), (u1, v1) in zip(hull, hull[1:] + hull[:1]):
        n = max(1, round(hypot(u1 - u0, v1 - v0) / 0.02))
        for i in range(n):
            u, v = u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n
            k = hypot(u - cu, (v - cv) * 3) or 1
            u, v = u + (u - cu) / k * r, max(r * 0.6, v + (v - cv) * 3 / k * r)
            loop.append((at, u, v) if axis == 0 else (u, at, v))
    tube(loop, r, m, closed=True)


def fur_bale(w=0.6, d=0.42, h=0.34, mark_text="N.W.Co.", seed=1):
    """A pièce: a pressed bale of pelts, about 90 lb, wrapped in canvas and
    corded both ways, its company mark painted on top. The canvas bulges
    and wrinkles; the cords follow it. Sits at z = 0."""
    p = 4.0
    pillow(w, d, h, F.bale_canvas, p=p, n=10, wrinkle=0.025, seed=seed)
    for x in (-w * 0.27, w * 0.27):
        _cord_loop(w, d, h, p, 0, x, 0.007, F.bale_rope)
    _cord_loop(w, d, h, p, 1, 0.0, 0.007, F.bale_rope)
    # The knot on top, where the cords cross.
    for x in (-w * 0.27, w * 0.27):
        ball(x, 0, h + 0.006, 0.03, 0.026, 0.016, F.bale_rope, n=10)
    if mark_text:
        text(mark_text, 0, -d * 0.24, h + 0.0012, 0.045, studio.ink, "Serif-Bold", rot=(0, 0, 0))


def pelt_pack(w=0.5, d=0.36, layers=7, seed=3):
    """A trader's pack of dried, flattened beaver pelts (plews), folded
    square, fur to fur and skin to skin, their edges showing, and tied
    across both ways with rawhide. Sits at z = 0."""
    from random import Random

    rnd = Random(seed)
    th = 0.016
    outside = []
    for i in range(layers):
        # Fur layers, and between them the skin sides, drawn in a little,
        # so the pack's edges show mostly fur. Each a ragged dried hide.
        fur = i % 2 == 0
        m = F.beaver if fur else F.beaver_skin
        inset = 0.0 if fur else 0.03
        ox, oy, turn = rnd.uniform(-0.015, 0.015), rnd.uniform(-0.015, 0.015), rnd.uniform(-0.08, 0.08)
        with group((ox, oy, i * th), rot=(0, 0, turn)):
            hide = pillow(w - inset + rnd.uniform(-0.02, 0.02), d - inset + rnd.uniform(-0.02, 0.02), th * 1.12, m, p=3.2, n=10, wrinkle=0.04, seed=seed + i, fur=fur, ragged=0.05)
        outside += [(ox + px * cos(turn) - py * sin(turn), oy + px * sin(turn) + py * cos(turn), i * th + pz) for px, py, pz in hide]
    # The long cord first, the short ones over it.
    _taut_loop(outside, 1, 0.0, 0.0045, F.rawhide)
    for x in (-w * 0.22, w * 0.22):
        _taut_loop([(px, py, pz + 0.004) for px, py, pz in outside], 0, x, 0.0045, F.rawhide)


def _shoe_half(z, length, width):
    """Half the snowshoe's width at height z."""
    t = 2 * z / length
    if abs(t) >= 1:
        return 0.0
    return width / 2 * (1 - t * t) ** 0.5 * (1 if z > 0 else 1 - 0.75 * (-t) ** 1.6)


def snowshoe(length=1.05, width=0.3):
    """A bear-paw-and-tail snowshoe hung flat on a wall: a bent ash frame,
    two crossbars, and a rawhide web, tail down. In the XZ plane at
    y = 0, toe up, its middle at the origin; hangs from a +Y wall face."""
    pts = []
    for i in range(49):
        t = 2 * pi * i / 48
        x = width / 2 * sin(t)
        z = length / 2 * cos(t)
        # The tail: narrow the lower half toward a point.
        if z < 0:
            x *= 1 - 0.75 * (-z / (length / 2)) ** 1.6
        pts.append((x, -0.012, z))
    tube(pts, 0.009, F.cedar, closed=True)
    for z in (length * 0.18, -length * 0.12):
        hw = width / 2 * (1 - (0.75 * (max(0, -z) / (length / 2)) ** 1.6)) * (1 - (z / (length / 2)) ** 2) ** 0.5
        box(0, -0.012, z, hw * 2, 0.012, 0.018, F.cedar, 0.003)
    # The web: a lattice of rawhide, fine in the toe and tail, coarse
    # under the foot.
    for k in range(-5, 6):
        off = k * width / 11
        for sgn in (-1, 1):
            a = (off - sgn * width, -0.012, -length * 0.45)
            b = (off + sgn * width, -0.012, length * 0.45)
            # Cut where it meets the frame, and lashed round it there.
            seg = []
            for i in range(241):
                f = i / 240
                x = a[0] + (b[0] - a[0]) * f
                z = a[2] + (b[2] - a[2]) * f
                if abs(x) < _shoe_half(z, length, width) - 0.001:
                    seg.append((x, -0.012, z))
                elif len(seg) > 1:
                    break
            if len(seg) > 1:
                studio.bar(seg[0], seg[-1], 0.0016, F.rawhide, n=5)
                for x, _, z in (seg[0], seg[-1]):
                    ball(x, -0.012, z, 0.0108, 0.0108, 0.0045, F.rawhide, n=10)
    # The toe hole and the binding.
    box(0, -0.016, length * 0.1, 0.11, 0.008, 0.02, F.rawhide, 0.003)


def paddle(length=1.75, blade=0.62, bw=0.12, painted=True):
    """A voyageur's paddle along +X from its grip at x = 0: a narrow
    blade with a red-painted tip. Lies flat (blade in XY)."""
    shaft = length - blade
    cyl(shaft / 2, 0, 0, 0.016, shaft, F.cedar, rot=(0, pi / 2, 0), n=12)
    box(0.02, 0, 0, 0.05, 0.05, 0.028, F.cedar, 0.012)
    with group((shaft + blade / 2, 0, 0)):
        ball(0, 0, 0, blade, bw, 0.016, F.cedar, n=24)
        if painted:
            with group((blade * 0.36, 0, 0)):
                ball(0, 0, 0, blade * 0.28, bw * 0.86, 0.0172, F.vermilion, n=24)


def open_ledger(w=0.52, d=0.36, left=(), right=(), hand=None, rule_n=22, seed=2):
    """An account book lying open: leather boards, a thick page block, two
    pages ruled in blue with red money columns, each page dipping a little
    toward the gutter. left/right are the lines written on each page, top
    down, in the `hand` font file (a path) or italic type; a line given as
    (words, amount) ends at the money column with the amount in it. Spine
    along Y."""
    hand = hand or "Serif-Italic"
    studio.mark("furniture", w=w, d=d, h=0.05)
    hide = studio.hide
    # Boards a good margin bigger than the pages, so the binding shows.
    box(0, 0, 0.0035, w + 0.04, d + 0.03, 0.007, hide, 0.003)
    box(0, 0, 0.007, 0.034, d + 0.03, 0.014, hide, 0.005)
    for sy in (-1, 1):
        box(0, sy * (d / 2 + 0.008), 0.0075, 0.05, 0.016, 0.008, hide, 0.003)
    pw = w / 2 - 0.004
    # Each half of the page block is a wedge: thin at the gutter, rising
    # toward the fore-edge, the way a heavy book lies open. The top page
    # lies on the wedge.
    tilt, g = 0.04, 0.016
    for sx in (-1, 1):
        x0, x1 = sx * 0.004, sx * (0.004 + pw * cos(tilt))
        zo = g + pw * sin(tilt)
        verts = [(x0, -d / 2, 0.005), (x1, -d / 2, 0.005), (x1, d / 2, 0.005), (x0, d / 2, 0.005),
                 (x0, -d / 2, g), (x1, -d / 2, zo), (x1, d / 2, zo), (x0, d / 2, g)]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if sx < 0:
            faces = [f[::-1] for f in faces]
        studio.mesh("Page block", verts, faces, studio.paper)
        with group((x0, 0, g + 0.0002), rot=(0, -sx * tilt, 0)):
            with group((sx * pw / 2, 0, 0.0)):
                box(0, 0, 0.0006, pw, d, 0.0012, studio.paper, 0)
                for i in range(rule_n):
                    y = d / 2 - 0.045 - i * (d - 0.06) / rule_n
                    box(0, y, 0.00125, pw - 0.02, 0.0011, 0.0001, F.ledger_rule, 0)
                for x in (-pw / 2 + 0.03, pw / 2 - 0.055, pw / 2 - 0.03):
                    box(x, -0.008, 0.0013, 0.0011, d - 0.04, 0.0002, F.ledger_red, 0)
                lines = left if sx < 0 else right
                step = (d - 0.06) / rule_n
                for i, line in enumerate(lines):
                    if not line:
                        continue
                    # Written on the rule below, as a hand does.
                    y = d / 2 - 0.045 - (i + 0.67) * step
                    if isinstance(line, tuple):
                        # (words, amount): the words end at the money
                        # column, the amount sits in it.
                        words, amount = line
                        text(words, pw / 2 - 0.064, y, 0.0014, step * 0.8, F.iron_gall, hand, rot=(0, 0, 0), align="RIGHT")
                        if amount:
                            text(amount, pw / 2 - 0.0425, y, 0.0014, step * 0.8, F.iron_gall, hand, rot=(0, 0, 0))
                    else:
                        text(line, -pw / 2 + 0.034, y, 0.0014, step * 0.8, F.iron_gall, hand, rot=(0, 0, 0), align="LEFT")
    # The leaves swell beside the gutter, then roll down into the binding.
    roll = [(0.024, 0.0011), (0.019, 0.0021), (0.014, 0.0033), (0.0095, 0.0038), (0.006, 0.003), (0.003, 0.0012), (0.001, -0.0006)]
    across = [(-x, z) for x, z in roll] + [(0.0, -0.0012)] + roll[::-1]
    rows = [[(x, y, g + abs(x) * tan(tilt) + z) for x, z in across] for y in (-d / 2 + 0.0004 + (d - 0.0008) * j / 8 for j in range(9))]
    n = len(across)
    faces = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(8) for i in range(n - 1)]
    studio.mesh("Page gutter", [p for row in rows for p in row], faces, studio.paper, True)


def chalk_board(w, h, title, rows, z=1.6, hand="Sans-Bold", ghosts=(), seed=4):
    """A price board on a +Y wall face at y = 0: a blackboard in a plank
    frame hung from a nail, its title and rows chalked on, each row a
    little off level as a hand writes. Each row is (item, price), the
    price set right. `hand` is a Liberation style or a font file path;
    `ghosts` are (words, x, z) half-erased older chalk, fainter, under
    the rest. mark('furniture')."""
    from random import Random

    rnd = Random(seed)
    studio.mark("furniture", w=w + 0.1, d=0.05, h=h + 0.1)
    with group((0, 0, z)):
        box(0, -0.012, 0, w, 0.02, h, F.blackboard, 0.002)
        for sz in (-1, 1):
            box(0, -0.022, sz * (h / 2 + 0.025), w + 0.1, 0.03, 0.05, F.rough_pine, 0.004)
        for sx in (-1, 1):
            box(sx * (w / 2 + 0.025), -0.022, 0, 0.05, 0.03, h + 0.1, F.rough_pine, 0.004)
        # A chalk ledge along the bottom rail, with a stub of chalk.
        box(0, -0.05, -h / 2 - 0.045, w * 0.8, 0.045, 0.012, F.rough_pine, 0.003)
        cyl(w * 0.22, -0.055, -h / 2 - 0.033, 0.0055, 0.045, F.chalk, rot=(0, pi / 2, 0.2), n=8)
        cyl(0, -0.03, h / 2 + 0.12, 0.004, 0.03, studio.iron, rot=(pi / 2, 0, 0), n=8)
        bar((-w * 0.3, -0.035, h / 2 + 0.05), (0, -0.034, h / 2 + 0.12), 0.0015, F.bale_rope, n=5)
        bar((w * 0.3, -0.035, h / 2 + 0.05), (0, -0.034, h / 2 + 0.12), 0.0015, F.bale_rope, n=5)
        y = -0.0224
        for words, gx, gz in ghosts:
            text(words, gx, y + 0.0001, gz, 0.05, F.chalk_ghost, hand, rot=(pi / 2, rnd.uniform(-0.04, 0.04), 0), align="LEFT")
        text(title, 0, y, h / 2 - 0.09, 0.07, F.chalk, hand, rot=(pi / 2, rnd.uniform(-0.015, 0.015), 0))
        # An underline, a little crooked.
        box(0, y, h / 2 - 0.145, w * 0.66, 0.0004, 0.004, F.chalk, 0, rot=(0, 0.012, 0))
        step = (h - 0.24) / max(1, len(rows))
        for i, (name, price) in enumerate(rows):
            zz = h / 2 - 0.22 - i * step + rnd.uniform(-0.004, 0.004)
            tilt = rnd.uniform(-0.025, 0.025)
            text(name, -w / 2 + 0.07, y, zz, step * 0.62, F.chalk, hand, rot=(pi / 2, tilt, 0), align="LEFT")
            text(str(price), w / 2 - 0.1, y, zz, step * 0.7, F.chalk, hand, rot=(pi / 2, tilt, 0))


def trade_axe(haft=0.42):
    """A trade axe lying on its side: a forged iron head with a poll and
    eye, its bit ground bright, on a short hickory haft along +X. Lies
    flat at z = 0."""
    hw = 0.022
    cyl(haft / 2, 0, hw, 0.014, haft, F.cedar, rot=(0, pi / 2, 0), n=12)
    with group((haft - 0.03, 0, hw)):
        # One forging: the square poll, the swelling round the eye, then a
        # blade that thins and flares to the bit.
        prof = [(0.044, 0.021, 0.014), (0.03, 0.022, 0.0165), (0.016, 0.022, 0.018), (0.0, 0.0225, 0.0205), (-0.016, 0.0215, 0.0185), (-0.032, 0.0205, 0.0125), (-0.055, 0.0235, 0.009), (-0.08, 0.0295, 0.0065), (-0.102, 0.037, 0.0042), (-0.117, 0.043, 0.0024)]
        ring = [(-1, -1), (-0.5, -1), (0, -1), (0.5, -1), (1, -1), (1, 1), (0.5, 1), (0, 1), (-0.5, 1), (-1, 1)]

        def section(y, half, thick, bow=0.0):
            return [(u * half, y - bow * (1 - u * u), v * thick) for u, v in ring]

        rows = [section(*p) for p in prof]
        n = len(ring)
        verts = [p for row in rows for p in row]
        faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)]
        studio.mesh("Axe head", verts, faces + [tuple(range(n))[::-1]], F.worn_steel, True)
        # The ground edge, curved, a finger wide.
        rows = [section(-0.1165, 0.043, 0.0028), section(-0.125, 0.0455, 0.0015, 0.003), section(-0.132, 0.047, 0.0004, 0.006)]
        verts = [p for row in rows for p in row]
        faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)]
        studio.mesh("Axe bit", verts, faces + [tuple(range(2 * n, 3 * n))], studio.steel, True)
        # The haft's end, wedged in the eye.
        cyl(0.0255, 0, 0, 0.0125, 0.012, F.cedar, rot=(0, pi / 2, 0), n=16)


def steel_trap(seed=1):
    """A double-spring steel trap set open: a flat cross frame, two toothless
    jaws laid back either side, a round pan on its post between them, a wide
    leaf spring folded back on itself at each end, and a chain with a ring.
    Lies at z = 0, 0.44 m along X."""
    iron, bright = F.trap_iron, F.worn_steel
    box(0, 0, 0.003, 0.19, 0.02, 0.006, iron, 0.0015)
    box(0, 0, 0.0036, 0.02, 0.17, 0.006, iron, 0.0015)
    for sy in (-1, 1):
        # A jaw: flat bar on edge, bowed out from hinge to hinge.
        rows = []
        for i in range(29):
            a = pi * i / 28
            c, s_ = cos(a), sin(a) ** 0.72
            x, y = 0.082 * c, sy * (0.006 + 0.084 * s_)
            nx, ny = 0.6 * c, sy * (0.35 + 0.65 * s_)
            k = (nx * nx + ny * ny) ** 0.5
            nx, ny = nx / k * 0.0032, ny / k * 0.0032
            rows.append([(x - nx, y - ny, 0.0065), (x + nx, y + ny, 0.0065), (x + nx, y + ny, 0.0195), (x - nx, y - ny, 0.0195)])
        verts = [p for row in rows for p in row]
        faces = [(j * 4 + i, j * 4 + (i + 1) % 4, (j + 1) * 4 + (i + 1) % 4, (j + 1) * 4 + i) for j in range(28) for i in range(4)]
        studio.mesh("Trap jaw", verts, faces if sy < 0 else [f[::-1] for f in faces], iron)
    # The pan, dished, on its post, and the dog that holds it.
    cyl(0, 0, 0.01, 0.005, 0.012, iron, n=12)
    lathe(0, 0, 0.016, [(0, 0.0012), (0.022, 0.0016), (0.0285, 0.0034), (0.0285, 0.0012), (0, -0.0012)][::-1], bright, n=36)
    bar((0.006, -0.02, 0.0145), (0.012, -0.084, 0.0185), 0.0028, iron, n=8)
    for sx in (-1, 1):
        # The hinge post, then the spring: one broad strip bent back on
        # itself, an eye at each end round the post.
        box(sx * 0.086, 0, 0.014, 0.007, 0.028, 0.026, iron, 0.0015)
        path = [(0.1, 0.007), (0.15, 0.0075), (0.196, 0.008), (0.21, 0.011), (0.2155, 0.017), (0.21, 0.0235), (0.196, 0.0265), (0.15, 0.027), (0.1, 0.0235)]
        rows = []
        for i, (x, z) in enumerate(path):
            (xa, za), (xb, zb) = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            k = hypot(xb - xa, zb - za)
            nx, nz = (zb - za) / k * 0.0016, -(xb - xa) / k * 0.0016
            half = 0.0085 + 0.0045 * min(1, abs(x - 0.1) / 0.09)
            rows.append([(sx * (x + nx), -half, z + nz), (sx * (x + nx), half, z + nz), (sx * (x - nx), half, z - nz), (sx * (x - nx), -half, z - nz)])
        verts = [p for row in rows for p in row]
        n = len(rows)
        faces = [(j * 4 + i, j * 4 + (i + 1) % 4, (j + 1) * 4 + (i + 1) % 4, (j + 1) * 4 + i) for j in range(n - 1) for i in range(4)]
        studio.mesh("Trap spring", verts, faces if sx > 0 else [f[::-1] for f in faces], bright, True)
        for z in (0.0075, 0.0235):
            ring(sx * 0.088, 0, z, 0.0135, 0.0032, bright, n=24)
    # The chain lies along the frame's front and ends in its ring.
    for k in range(13):
        a = k / 12
        x, y = 0.02 + 0.2 * a, -0.108 - 0.018 * sin(a * 5.2)
        with group((x, y, 0.004), rot=(0, 0, 0.45 * cos(a * 5.2) * -1)):
            ring(0, 0, 0, 0.0092, 0.0022, iron, rot=((pi / 2) * (k % 2) * 0.85, 0, 0), n=14)
    ring(0.238, -0.1, 0.0035, 0.019, 0.0036, iron, n=28)


def tobacco_carrot(length=0.34, r=0.032):
    """A twist of trade tobacco: cured leaf rolled hard and twisted like
    rope into a long spindle, tied near both ends. Lies along +X with its
    middle at the origin, resting on z = 0."""
    n, seg = 46, 24
    verts, faces = [], []
    for i in range(n + 1):
        t = i / n
        body = min(1.0, t / 0.16, (1 - t) / 0.16)
        rr = r * (0.2 + 0.8 * sin(body * pi / 2) ** 0.8) * (1 - 0.12 * t)
        for tie in (0.12, 0.88):
            rr *= 1 - 0.34 * exp(-(((t - tie) / 0.02) ** 2))
        for j in range(seg):
            a = 2 * pi * j / seg
            # Four strands lying side by side round the twist.
            q = abs(sin(2 * (a - t * 13.0)))
            k = rr * (0.8 + 0.24 * q**0.55)
            verts.append((-length / 2 + length * t, k * cos(a), r + k * sin(a)))
    for i in range(n):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    faces += [tuple(range(seg))[::-1], tuple(n * seg + j for j in range(seg))]
    studio.mesh("Tobacco twist", verts, faces, F.tobacco, True)
    for t in (0.12, 0.88):
        for d in (-0.004, 0.0, 0.004):
            studio.ring(-length / 2 + length * t + d, 0, r, r * 0.52, 0.0021, F.bale_rope, rot=(0, pi / 2, 0), n=20)


def bead_hank(m, length=0.22, strands=8, seed=1):
    """A hank of glass trade beads: strands looped over a peg, hanging
    down -Z from the origin."""
    from random import Random

    rnd = Random(seed)
    for i in range(strands):
        dx = (i - strands / 2) * 0.004
        lo = length * rnd.uniform(0.9, 1.05)
        pts = [(dx, 0.0, 0.0), (dx + 0.01, -0.006, -lo * 0.5), (dx + 0.004, -0.004, -lo), (dx - 0.008, 0.002, -lo * 0.5), (dx, 0.0, 0.0)]
        tube(pts, 0.0022, m, bezier=True)
    cyl(0, 0, -0.004, 0.006, 0.014, F.bale_rope, rot=(0, pi / 2, 0), n=8)
