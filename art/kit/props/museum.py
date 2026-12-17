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

from math import cos, pi, sin, tau

import studio
from studio import aged, ball, bar, box, brass, bronze, cyl, ebony, group, item, lathe, light, linen, mark, material, oak, ring, text, tube, wood

from props import finishes as F

# Glass the game draws live: skipped by the exporter, seen by the layout check.
_glass = None


def glazing():
    global _glass
    if _glass is None:
        _glass = material("Glazing", "dfe9e6", 0.05)
    return _glass


def trim(x, y, z, w, h, b, d, m):
    """Four rails with outside size w by h, in the wall plane (x, z)."""
    for side in (-1, 1):
        box(x + side * (w - b) / 2, y, z, b, d, h, m, min(0.004, b * 0.25))
        box(x, y, z + side * (h - b) / 2, w - 2 * b, d, b, m, min(0.004, b * 0.25))


def moulding(x, y, z, w, steps, m_list):
    """A stepped horizontal moulding along x on a +Y wall face at y.
    steps: (dz, depth, height) from the wall face outward."""
    for (dz, d, h), m in zip(steps, m_list):
        box(x, y - d / 2, z + dz, w, d, h, m, 0.004)


# ---- Building trim -------------------------------------------------------


def wainscot(w, h=1.05, panel=0.62, m=None, rail=None):
    """Oak panelled wainscot on a +Y wall face at y = 0, from x = -w/2 to
    w/2: base, raised fielded panels, chair rail and cap. Stands 0.06 m
    proud of the wall."""
    m = m or oak
    rail = rail or ebony
    box(0, -0.03, h / 2, w, 0.06, h, m, 0.003)
    count = max(1, round(w / panel))
    pw = w / count
    for i in range(count):
        u = -w / 2 + (i + 0.5) * pw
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
        box(0, -d / 2, z, w, d, hh, mm, 0.004)



def base_moulding(w, m=None):
    """A stone or timber skirting on a +Y wall face at y = 0."""
    m = m or ebony
    box(0, -0.035, 0.11, w, 0.07, 0.22, m, 0.004)
    box(0, -0.055, 0.235, w, 0.03, 0.03, m, 0.006)


def cornice(w, z, m=None, accent=None):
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
        box(0, -d / 2, z + dz, w, d, h, mm, 0.005)


def pilaster(h, w=0.42, m=None, cap=None, dado=None):
    """A flat pilaster on a +Y wall face: plinth, fluted shaft, capital.
    With `dado` (a height) it stands on a pedestal that tall instead, for
    a wall with wainscot: the wainscot stops against the pedestal's die,
    pedestal_half(w) either side of the centre."""
    m = m or F.limestone
    cap = cap or F.limestone_dark
    if dado:
        # Pedestal: plinth, die and cap, deeper than the wainscot.
        box(0, -0.075, 0.12, w + 0.12, 0.15, 0.24, cap, 0.008)
        box(0, -0.065, dado / 2, w + 0.08, 0.13, dado, cap, 0.006)
        trim(0, -0.133, (0.24 + dado - 0.06) / 2, w - 0.04, dado - 0.42, 0.025, 0.008, m)
        box(0, -0.08, dado - 0.03, w + 0.12, 0.16, 0.06, cap, 0.008)
        box(0, -0.06, dado + 0.025, w + 0.04, 0.12, 0.05, cap, 0.006)
        foot = dado + 0.15
    else:
        box(0, -0.07, 0.25, w + 0.1, 0.14, 0.5, cap, 0.008)
        box(0, -0.085, 0.52, w + 0.06, 0.17, 0.04, cap, 0.006)
        foot = 0.625
    box(0, -0.05, h / 2, w, 0.1, h, m, 0.006)
    flutes = 5
    top = h - 0.425
    for i in range(flutes):
        x = -w / 2 + w * (i + 0.5) / flutes
        box(x, -0.103, (foot + top) / 2, 0.022, 0.01, top - foot, cap, 0.004)
    for dz, ww, d, hh in [(-0.3, w + 0.03, 0.12, 0.05), (-0.22, w + 0.08, 0.15, 0.1), (-0.1, w + 0.14, 0.19, 0.06), (-0.04, w + 0.18, 0.22, 0.08)]:
        box(0, -d / 2, h + dz, ww, d, hh, cap, 0.006)


def pedestal_half(w):
    """Half the width of pilaster(dado=...)'s die: where wainscot stops."""
    return (w + 0.08) / 2


# ---- Cases ----------------------------------------------------------------


def _plinth(w, d, h, m):
    """A recessed kick plinth and a cabinet body with a top moulding."""
    box(0, 0, 0.05, w - 0.08, d - 0.08, 0.1, ebony, 0.004)
    box(0, 0, 0.1 + (h - 0.1) / 2, w, d, h - 0.1, m, 0.004)
    for z, grow, hh in [(0.11, 0.02, 0.025), (h - 0.012, 0.03, 0.024)]:
        box(0, 0, z, w + grow, d + grow, hh, ebony, 0.006)
    # Raised panels on the long faces and the ends.
    count = max(1, round(w / 0.55))
    for s in (-1, 1):
        for i in range(count):
            x = -w / 2 + w * (i + 0.5) / count
            with group((x, s * (d / 2), 0), rot=(0, 0, 0 if s < 0 else pi)):
                trim(0, -0.006, 0.12 + (h - 0.12) / 2, w / count - 0.08, h - 0.3, 0.022, 0.014, ebony)
                box(0, -0.005, 0.12 + (h - 0.12) / 2, w / count - 0.15, 0.012, h - 0.37, m, 0.01)
        with group((s * (w / 2), 0, 0), rot=(0, 0, s * pi / 2)):
            trim(0, -0.006, 0.12 + (h - 0.12) / 2, d - 0.12, h - 0.3, 0.022, 0.014, ebony)


def vitrine(w=1.6, d=0.8, h=0.9, hood=0.38, lining=None):
    """An island table case: oak cabinet, felt deck, bronze-framed glass
    hood (the glass is live). mark('furniture')."""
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


def document_case(drawer="case-drawer", w=1.32, d=0.86, h=0.82, tilt=0.26, glow=0.0):
    """The slant-topped case for a large document: an oak cabinet whose
    glass deck tips toward the viewer at `tilt` radians, a felt bed, a
    low conservation light inside the hood, and a loading drawer in the
    back (item `drawer`) that the game slides out. The front is -Y.
    mark('furniture')."""
    mark("furniture", w=w, d=d, h=h + 0.3)
    _plinth(w, d, h, oak)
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
        box(0, -0.032, z, w, 0.004, h, mat_m, 0)
        studio.plane((0, -0.036, z), w, h, image[0], image[1])
    else:
        box(0, -0.032, z, w, 0.004, h, field, 0)
    for dy, grow, b, m in [(-0.04, 0.24, 0.05, frame), (-0.052, 0.2, 0.015, studio.gold), (-0.06, 0.18, 0.01, frame)]:
        trim(0, dy, z, w + grow, h + grow, b, 0.03, m)


def picture_light(w=0.5, power=3.0):
    """A brass picture light on a +Y wall face at y = 0, arm down to a
    hood that throws light on the wall below it."""
    box(0, -0.01, 0, 0.08, 0.02, 0.05, brass, 0.004)
    tube([(0, -0.02, 0), (0, -0.12, 0.04), (0, -0.2, 0.02)], 0.008, brass, bezier=True)
    with group((0, -0.2, 0.02)):
        box(0, 0, 0, w, 0.05, 0.03, brass, 0.008)
        cyl(0, -0.005, -0.012, 0.012, w - 0.04, studio.opalescent, rot=(0, pi / 2, 0), n=12)
        for sx in (-1, 1):
            box(sx * w / 2, 0, -0.01, 0.01, 0.06, 0.05, brass, 0.003)
    light((0, -0.18, -0.02), power, "ffd9a6", w * 0.8, (0, 0.05, -0.8), 0.04)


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
    # A brass ruler along the front lip.
    box(0, -d / 2 + 0.02, h + 0.037, w * 0.7, 0.02, 0.004, brass, 0.001)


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
    box(0, 0, h - 0.035, length, d, 0.07, F.bench_leather, 0.02)
    # Buttons in two rows.
    for i in range(7):
        for j in (-1, 1):
            ball(-length / 2 + length * (i + 0.5) / 7, j * d * 0.2, h + 0.0, 0.014, 0.014, 0.008, F.bench_leather)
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
    # Push handle at +x.
    for sy in (-1, 1):
        bar((w / 2, sy * 0.2, h - 0.08), (w / 2 + 0.14, sy * 0.2, h - 0.04), 0.012, F.chrome)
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


def flat_file(w=1.3, d=0.95, drawers=8, h=0.9):
    """A steel flat-file cabinet of shallow map drawers on a plinth,
    each drawer with a pull and a label holder. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    m = F.cart_grey
    box(0, 0, 0.05, w - 0.06, d - 0.06, 0.1, F.black_plastic, 0.004)
    box(0, 0.01, h / 2 + 0.05, w, d - 0.02, h - 0.1, m, 0.006)
    box(0, 0, h + 0.012, w + 0.02, d + 0.02, 0.025, m, 0.006)
    step = (h - 0.14) / drawers
    for i in range(drawers):
        z = 0.14 + step * (i + 0.5)
        box(0, -d / 2 + 0.004, z, w - 0.04, 0.012, step - 0.008, m, 0.003)
        box(0, -d / 2 - 0.006, z, 0.3, 0.015, 0.02, F.chrome, 0.004)
        box(-0.4, -d / 2 - 0.003, z, 0.09, 0.006, 0.035, F.chrome, 0.001)
        box(-0.4, -d / 2 - 0.006, z, 0.08, 0.002, 0.026, linen, 0)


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
                        cyl(0, 0, 0, r, depth - 0.02, F.copy_paper if k % 3 else F.carton_buff, n=40)
                        cyl(0, 0, 0, r * 0.3, depth - 0.018, F.slot_dark, n=20)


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


def keypad(lit=True):
    """A wall keypad on a +Y wall face at y = 0, centred at its own
    origin: brushed steel plate, twelve keys, a small display and a red
    status light."""
    box(0, -0.012, 0, 0.11, 0.024, 0.17, F.alu, 0.006)
    box(0, -0.025, 0.055, 0.08, 0.004, 0.025, F.screen_dark, 0.001)
    for r in range(4):
        for c in range(3):
            box(-0.026 + c * 0.026, -0.027, 0.02 - r * 0.026, 0.02, 0.008, 0.018, F.keycap, 0.003)
    cyl(0.04, -0.026, 0.075, 0.005, 0.004, F.status_red if lit else F.keycap, rot=(pi / 2, 0, 0), n=10)


def push_bar(w, z=1.0, hand=1):
    """A panic bar across a door leaf at height z, on the room face of a
    leaf at y = 0 (the bar stands toward -Y). hand=-1 builds along -x."""
    for x in (0.08, w - 0.08):
        box(hand * x, -0.04, z, 0.05, 0.08, 0.08, F.alu, 0.008)
    box(hand * w / 2, -0.07, z, w - 0.18, 0.04, 0.05, F.alu, 0.01)
    box(hand * w / 2, -0.09, z, w - 0.3, 0.005, 0.03, F.status_red, 0.002)


def steel_leaf(w, h, push=True, window=False, hand=1):
    """A painted steel fire-door leaf hinged at x = 0, closed along +x
    (along -x with hand=-1), faces at y = +-0.0225, with a push bar on
    the -Y face."""
    m = F.fire_door
    c = hand * w / 2
    box(c, 0, h / 2, w, 0.045, h, m, 0.003)
    for s in (-1, 1):
        trim(c, s * 0.024, h * 0.55, w - 0.16, h * 0.72, 0.012, 0.004, m)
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


def fire_extinguisher():
    """A red stored-pressure extinguisher on a wall bracket with its sign
    above, on a +Y wall face at y = 0. mark('furniture')."""
    mark("furniture", w=0.24, d=0.2, h=1.6)
    box(0, -0.01, 1.05, 0.08, 0.02, 0.12, F.cart_grey, 0.003)
    with group((0, -0.1, 0.55)):
        cyl(0, 0, 0.25, 0.075, 0.5, F.enamel_red, n=24)
        ball(0, 0, 0.5, 0.075, 0.075, 0.03, F.enamel_red, n=16)
        cyl(0, 0, 0.55, 0.022, 0.06, F.chrome, n=12)
        box(0.04, 0, 0.6, 0.1, 0.025, 0.012, F.black_plastic, 0.003)
        box(0, -0.076, 0.28, 0.1, 0.002, 0.14, F.label_card, 0)
        tube([(-0.02, 0, 0.56), (-0.09, 0, 0.5), (-0.085, -0.02, 0.2)], 0.008, F.black_plastic, bezier=True)
    box(0, -0.006, 1.45, 0.2, 0.012, 0.2, F.enamel_red, 0.002)
    text("FIRE", 0, -0.0125, 1.49, 0.045, F.label_card, "Sans-Bold")
    text("EXTINGUISHER", 0, -0.0125, 1.42, 0.022, F.label_card, "Sans-Bold")


def step_stool(h=0.42):
    """A round rolling step stool ("kick stool") for reaching top shelves."""
    mark("furniture", w=0.4, d=0.4, h=h)
    lathe(0, 0, 0, [(0, 0.0), (0.2, 0.0), (0.2, 0.03), (0.14, h - 0.02), (0.15, h - 0.02), (0.15, h), (0, h)], F.cart_grey, n=32)
    # Ribbed rubber tread, and the rubber bumper round the foot that
    # makes it read as a kick stool rather than a bin.
    cyl(0, 0, h + 0.004, 0.142, 0.008, F.black_plastic, n=32)
    for r in (0.04, 0.075, 0.11):
        ring(0, 0, h + 0.009, r, 0.005, F.black_plastic)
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
        box(x, y, leg_top + 0.08, 0.1, 0.1, 0.16, oak, 0.004)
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
        long = [(t, skin(t, long_u - 0.003, side, 0.0012)) for t in ts if -0.86 < t < 0.86]
        with item(MARKS):
            tube([p for _, p in long], 0.0028, F.spruce_gum, res=1)
            t = -0.85
            while t < 0.85:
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
    box(-0.04, 0, 0.01, 0.06, 0.006, 0.016, studio.steel, 0.001)
    for i in range(6):
        ring(-0.014 + i * 0.006, 0, 0.011, 0.0095, 0.0018, F.spruce_root, rot=(0, pi / 2, 0), n=12)


def awl():
    """A bone-handled awl for piercing bark, lying along x."""
    lathe(0, 0, 0, [(0, 0), (0.008, 0.0), (0.009, 0.02), (0.007, 0.07), (0.004, 0.075), (0.0, 0.076)], F.bone, n=16, rot=(0, pi / 2, 0))
    cyl(-0.03, 0, 0, 0.0018, 0.06, studio.steel, rot=(0, pi / 2, 0), n=8)


# The piece that bark_panel's lenticels and stitches go in.
MARKS = "bark-marks"


def bark_panel(w=0.8, h=0.34, picture=False):
    """A sewn birch bark sample, standing in the x-z plane (face toward
    -y, back at y = 0) on a thin oak mount: two sheets of white outer
    bark with their dark lenticels, each curling at its free edge the way
    bark rolls, lapped in the middle and sewn with split spruce root in
    a running stitch, the seam sealed with gum. picture=True gives the
    inner-face sheet the canoe's bark finish (F.canoe_bark) with UVs into
    a room's bark picture, in place of its modelled lenticels."""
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
        if picture and face is F.birch_bark:
            uv = [(0.3 + (x - x0) / 1.5, 0.2 + z / 0.75) for x, _, z in verts]
            studio.mesh("Bark sheet", verts, faces, F.canoe_bark, True, uv=uv)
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
        for k in range(0 if picture and face is F.birch_bark else 34):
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


def makak(w=0.16, d=0.11, h=0.12):
    """A birchbark makak (lidded container), its rim sewn with spruce
    root: an oval in plan, w by d."""
    r = w / 2
    with group((0, 0, 0), scale=(1, d / w, 1)):
        lathe(0, 0, 0, [(0, 0), (r * 0.94, 0), (r, h * 0.12), (r, h * 0.86), (r * 0.98, h), (0, h)], F.birch_bark, n=28)
        ring(0, 0, h - 0.008, r + 0.001, 0.003, F.spruce_root, n=28)
        lathe(0, 0, h, [(0, 0), (r * 1.03, 0), (r * 1.04, 0.012), (r * 0.9, 0.018), (0, 0.02)], F.birch_inner, n=28)


def pitch_cake():
    """A lump of spruce gum pitch on a scrap of bark."""
    box(0, 0, 0.002, 0.09, 0.06, 0.004, F.birch_bark, 0.001)
    ball(0, 0, 0.012, 0.05, 0.04, 0.022, F.spruce_gum, n=16)


def diorama_window(w, h, depth, sill, backdrop=None, image=None, light_power=9.0, wall_t=0.3):
    """A habitat diorama let into a +Y wall: the opening (w by h, its sill
    at `sill`) is in the wall face at y = 0 and the recess runs back to
    y = depth behind it. Builds the oak architrave and label sill on the
    room side, the glass (live), the recess's lined sides and ceiling, a
    curved backdrop (a cyclorama: flat `backdrop` colour until its picture
    arrives; `image` is (material, uv) for it, mapped across the whole
    curve) and a hidden light over the opening. The scene inside is the
    room's own. mark('furniture') for the sill."""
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
        box(sx * (w / 2 + 0.01), (wall_t + depth) / 2, (sill + top + 0.3) / 2 - 0.1, 0.02, depth - wall_t, h + 0.5, lining, 0)
    box(0, (wall_t + depth) / 2, top + 0.31, w + 0.04, depth - wall_t, 0.02, lining, 0)
    box(0, (wall_t + depth) / 2, sill - 0.12, w + 0.04, depth - wall_t, 0.02, lining, 0)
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
        studio.mesh("Backdrop", verts, faces, mat, True, uv=[(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v) for u, v in uvs])
    else:
        studio.mesh("Backdrop", verts, faces, m, True)
    # The hidden lights, in the header, washing the scene and backdrop.
    for x in (-w / 4, w / 4):
        light((x, wall_t + 0.15, top + 0.2), light_power, "e9f1ff", 0.5, (x * 0.6, depth * 0.75, sill), 0.1)
