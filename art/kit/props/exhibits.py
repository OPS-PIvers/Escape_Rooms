"""More museum fittings: printed boards and lecterns that set their own
type, rope posts, trunks, a cabinet radio and a console television, a
drum, a cutaway flour mill, a domed capitol, an ore car and the rest of
what a state history gallery stands on its floor.

Every piece builds at the origin with its front toward -Y unless its
docstring says it hangs on a wall (then the wall face is y = 0 and the
piece stands on the -Y side). Finishes come from props.finishes, some of
them named in the room's own list (art/second_copy/local.py): a room that
borrows a piece copies the names it needs.

First used by The Second Copy (art/second_copy/).
"""

from functools import lru_cache
from math import atan2, cos, hypot, pi, sin, tau
from random import Random

import studio
from studio import aged, ball, bar, box, brass, bronze, cyl, ebony, group, item, lathe, light, linen, mark, mesh, oak, ring, tube

from props import finishes as F
from props import museum
from props.museum import trim

LIBERATION = "/usr/share/fonts/truetype/liberation/Liberation%s.ttf"


# ---- Type --------------------------------------------------------------------


@lru_cache(None)
def _face(style):
    from PIL import ImageFont

    return ImageFont.truetype(style if "/" in style else LIBERATION % style, 1000)


@lru_cache(None)
def _scale(style):
    """Blender's width for a line over PIL's, measured once per face."""
    import bpy

    sample = "Hamburgefonstiv quick brown fox 1857"
    o = studio.text(sample, 0, 0, 0, 1.0, studio.ink, style, spacing=1.0)
    bpy.context.view_layer.update()
    wide = o.dimensions.x / max(1e-6, studio.transform.to_scale().x)
    bpy.data.objects.remove(o)
    return wide / (_face(style).getlength(sample) / 1000)


def width(line, size, style):
    return _face(style).getlength(line) / 1000 * size * _scale(style)


def wrap(words, room, size, style):
    """`words` broken into lines no wider than `room`; a newline in the
    text starts a new line, an empty line leaves a gap."""
    out = []
    for para in words.split("\n"):
        line = ""
        for word in para.split():
            trial = (line + " " + word).strip()
            if line and width(trial, size, style) > room:
                out.append(line)
                line = word
            else:
                line = trial
        out.append(line)
    return out


def setting(lines, x, y, z, size, style, m=None, leading=1.36, align="LEFT", rot=None):
    """Lines of type from z (the first line's middle) down; returns the
    height they take."""
    step = size * 0.78 * leading
    drop = 0.0
    for line in lines:
        if line:
            if rot is None:
                studio.text(line, x, y, z - drop, size, m, style, spacing=1.0, align=align)
            else:
                studio.text(line, x, z - drop, y, size, m, style, rot=rot, spacing=1.0, align=align)
            drop += step
        else:
            drop += step * 0.5
    return drop


# ---- Boards and labels -----------------------------------------------------------


def board(w, title, body, kicker="", band=None, top=2.5, size=0.062, title_size=0.105, note="", field=None, measure=False, fit=None):
    """A printed wall board on a +Y wall face at y = 0, its top edge at
    `top`: a coloured band with a small heading (`kicker`), a title and
    left-aligned text wrapped to the board, as tall as its words need.
    With `fit`, the type grows (to 0.1) or shrinks (to 0.044) until the
    board stands about that tall, so a row of boards lines up; what's left
    over goes to the leading. Returns the height; `measure=True` only works
    it out."""
    if fit:
        lo, hi = 0.044, 0.1
        tall = lambda s: board(w, title, body, kicker, band, top, s, title_size, note, field, True)
        for _ in range(12):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if tall(mid) <= fit else (lo, mid)
        size = lo
    field = field or F.board_field
    band = band or ebony
    margin = 0.075
    room = w - 2 * margin
    heads = wrap(title, room, title_size, "Serif-Bold")
    lines = wrap(body, room, size, "Serif-Regular")
    notes = wrap(note, room, size * 0.62, "Sans-Regular") if note else []
    bh = 0.1 if kicker else 0.03
    step = size * 0.78 * 1.36
    leading = 1.36
    if fit:
        # Share the last few centimetres out between the lines.
        short = fit - tall(size)
        rows = sum(1 if line else 0.5 for line in lines)
        leading = min(1.62, 1.36 + max(0, short) / rows / (size * 0.78))
        step = size * 0.78 * leading
    h = bh + 0.075 + len(heads) * title_size * 0.78 * 1.12 + 0.03 + sum(step if line else step * 0.5 for line in lines) + (0.03 + len(notes) * size * 0.62 * 0.78 * 1.4 if notes else 0) + margin * 0.75
    if measure:
        return h
    zc = top - h / 2
    box(0, -0.014, zc, w, 0.028, h, field, 0.002)
    box(0, -0.0285, top - bh / 2, w, 0.003, bh, band, 0)
    trim(0, -0.018, zc, w + 0.018, h + 0.018, 0.011, 0.036, aged)
    y = -0.0286
    x = -w / 2 + margin
    if kicker:
        studio.text(kicker, x, -0.0304, top - bh / 2, 0.05, F.board_field, "Sans-Bold", spacing=1.12, align="LEFT")
    z = top - bh - 0.075 - title_size * 0.2
    z -= setting(heads, x, y, z, title_size, "Serif-Bold", leading=1.12)
    box(x + 0.09, y - 0.0002, z + title_size * 0.32, 0.18, 0.0006, 0.007, band, 0)
    z -= 0.012
    z -= setting(lines, x, y, z, size, "Serif-Regular", leading=leading)
    if notes:
        setting(notes, x, y, z - 0.015, size * 0.62, "Sans-Regular", leading=1.4)
    return h


def caption(w, title, body="", credit="", top=1.42, size=0.04, title_size=0.05):
    """A small printed card under a picture on a +Y wall face: title, a
    line or two, and the picture's credit, left-aligned. Returns its
    height."""
    margin = 0.035
    room = w - 2 * margin
    heads = wrap(title, room, title_size, "Serif-Bold")
    lines = wrap(body, room, size, "Serif-Regular") if body else []
    credits = wrap(credit, room, size * 0.68, "Sans-Regular") if credit else []
    h = 2 * margin * 0.85 + (len(heads) * title_size * 1.14 + len(lines) * size * 1.36 + len(credits) * size * 0.68 * 1.4) * 0.78 + (0.012 if credits else 0)
    zc = top - h / 2
    box(0, -0.007, zc, w, 0.014, h, F.board_field, 0.002)
    x, y = -w / 2 + margin, -0.0144
    z = top - margin * 0.85 - title_size * 0.36
    z -= setting(heads, x, y, z, title_size, "Serif-Bold", leading=1.14)
    z -= setting(lines, x, y, z + title_size * 0.05, size, "Serif-Regular")
    if credits:
        setting(credits, x, y, z - 0.008, size * 0.68, "Sans-Regular", leading=1.4)
    return h


def lectern(w, title, body, size=0.026, title_size=0.04, band=None):
    """A bronze label lectern a metre tall, its card tipped toward the
    reader and set left-aligned; the card grows with its words.
    mark('furniture')."""
    margin = 0.03
    room = w - 2 * margin
    heads = wrap(title, room, title_size, "Serif-Bold")
    lines = wrap(body, room, size, "Serif-Regular")
    h = 0.052 + (len(heads) * title_size * 1.12 + sum(1 if line else 0.5 for line in lines) * size * 1.36) * 0.78 + 0.04
    mark("furniture", w=w, d=0.3, h=1.08)
    lathe(0, 0, 0, [(0, 0), (0.15, 0), (0.15, 0.01), (0.135, 0.02), (0.05, 0.034), (0.026, 0.05), (0, 0.055)], bronze, n=40)
    cyl(0, 0.0, 0.475, 0.019, 0.87, bronze, n=20)
    ring(0, 0, 0.06, 0.02, 0.005, aged, n=20)
    with group((0, -0.012, 0.965), rot=(-0.62, 0, 0)):
        box(0, 0.03, -0.055, 0.09, 0.034, 0.07, bronze, 0.004)
        box(0, 0, 0, w + 0.034, 0.022, h + 0.034, bronze, 0.005)
        box(0, -0.0125, 0, w, 0.004, h, F.board_field, 0.001)
        top = h / 2
        box(0, -0.0147, top - 0.011, w, 0.0006, 0.022, band or bronze, 0)
        z = top - 0.044 - title_size * 0.24
        z -= setting(heads, -w / 2 + margin, -0.0149, z, title_size, "Serif-Bold", leading=1.12)
        setting(lines, -w / 2 + margin, -0.0149, z - 0.002, size, "Serif-Regular")


# ---- Rope posts -----------------------------------------------------------------


def rope_post(x=0.0, y=0.0):
    """A polished brass rope post: a weighted domed foot with a rubber
    foot ring, a fluted collar, a slotted head for the rope's hooks and a
    turned finial."""
    with group((x, y, 0)):
        mark("furniture", w=0.32, d=0.32, h=0.99)
        cyl(0, 0, 0.004, 0.158, 0.008, F.black_plastic, n=48)
        lathe(0, 0, 0.008, [(0, 0), (0.16, 0), (0.162, 0.006), (0.158, 0.014), (0.13, 0.024), (0.085, 0.036), (0.05, 0.052), (0.034, 0.075), (0.03, 0.1), (0, 0.1)], brass, n=64)
        cyl(0, 0, 0.5, 0.0245, 0.82, brass, n=32)
        ring(0, 0, 0.115, 0.027, 0.005, brass, n=32)
        # The head: a collar with four eyes for hooks, and the finial.
        lathe(0, 0, 0.86, [(0, 0), (0.027, 0), (0.033, 0.006), (0.033, 0.034), (0.027, 0.04), (0.03, 0.05), (0.036, 0.056), (0.03, 0.062), (0.016, 0.068), (0.018, 0.076), (0.032, 0.09), (0.0355, 0.106), (0.032, 0.122), (0.018, 0.133), (0, 0.136)], brass, n=40)
        for k in range(4):
            a = k * pi / 2
            ring(0.04 * cos(a), 0.04 * sin(a), 0.876, 0.009, 0.0026, brass, rot=(pi / 2, 0, a), n=16)


def velvet_rope(a, b, sag=0.16, z=0.862):
    """A plump velvet rope between two posts at (x, y): brass end caps and
    snap hooks through the posts' eyes, the rope hanging in a catenary."""
    (x0, y0), (x1, y1) = a, b
    ln = hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / ln, (y1 - y0) / ln
    lead = 0.125
    s0, s1 = (x0 + ux * lead, y0 + uy * lead), (x1 - ux * lead, y1 - uy * lead)
    drop0 = 0.05
    pts = []
    n = 24
    for i in range(n + 1):
        t = i / n
        pts.append((s0[0] + (s1[0] - s0[0]) * t, s0[1] + (s1[1] - s0[1]) * t, z - drop0 - sag * 4 * t * (1 - t)))
    tube(pts, 0.0175, F.rope_velvet)
    for (px, py), (sx, sy), nxt in ((a, s0, pts[1]), (b, s1, pts[-2])):
        d = 1 if (px, py) == a else -1
        eye = (px + d * ux * 0.049, py + d * uy * 0.049, z + 0.008)
        end = (sx, sy, z - drop0)
        cap = tuple(end[k] + (nxt[k] - end[k]) * 0.35 for k in range(3))
        bar(end, cap, 0.0215, brass, n=20)
        ball(*end, 0.021, 0.021, 0.021, brass, n=16)
        mid = tuple((eye[k] + end[k]) / 2 + (0.006 if k == 2 else 0) for k in range(3))
        tube([end, mid, eye], 0.0042, brass, bezier=True)
        ring(*eye, 0.011, 0.003, brass, rot=(0, 0, atan2(uy, ux)), n=16)


# ---- Soft shapes ------------------------------------------------------------------


def grid(rows, m, name=None, closed=False, uv=None):
    """A smooth sheet through rows of points (all rows one length);
    `closed` joins each row's end to its start."""
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    if uv is None and m in studio.woods:
        # The wood swatch's quadrant, its grain along each row.
        uv = [(0.52 + 0.46 * i / max(1, n - 1), 0.03 + 0.12 * j) for j in range(len(rows)) for i in range(n)]
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n if closed else n - 1):
            k = (i + 1) % n
            faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return mesh(name or m.name, verts, faces, m, True, uv)


def _power(c, p):
    return (abs(c) ** p) * (1 if c >= 0 else -1)


def pillow(w, d, h, m, square=0.35, flat=0.6, sag=0.0, n=40, rings=14, puff=0.0):
    """A stuffed block (cushion, sack, bag) standing on z = 0: a rounded
    box whose corners soften with `square` (1 = an ellipsoid, towards 0 a
    box) in plan and `flat` up its sides. `sag` spreads the foot, `puff`
    domes the top."""
    rows = []
    for j in range(rings + 1):
        t = -pi / 2 + pi * j / rings
        r = _power(cos(t), flat) if abs(cos(t)) > 1e-6 else 0.0
        zz = 0.5 + 0.5 * _power(sin(t), flat)
        spread = 1 + sag * (1 - zz) ** 2 * 0.3
        row = []
        for i in range(n):
            a = tau * i / n
            x, y = _power(cos(a), square) * w / 2, _power(sin(a), square) * d / 2
            dome = puff * (1 - (2 * x * r / w) ** 2) * (1 - (2 * y * r / d) ** 2) * max(0.0, zz - 0.5) * 2
            row.append((x * r * spread, y * r * spread, zz * h + dome))
        rows.append(row)
    return grid(rows, m, closed=True)


def strap(points, w, m, t=0.003, up=(0, 0, 1)):
    """A flat strap `w` wide along a path, its face toward `up`."""
    from mathutils import Vector

    up = Vector(up)
    left, right = [], []
    n = len(points)
    for i, p in enumerate(points):
        a, b = Vector(points[max(0, i - 1)]), Vector(points[min(n - 1, i + 1)])
        along = (b - a).normalized()
        side = along.cross(up)
        side = side.normalized() if side.length > 1e-6 else Vector((1, 0, 0))
        out = side.cross(along).normalized()
        p = Vector(p)
        left.append((p + side * w / 2, out))
        right.append((p - side * w / 2, out))
    rows = []
    for (l, o), (r, _) in zip(left, right):
        rows.append([tuple(l + o * t), tuple(r + o * t), tuple(r), tuple(l)])
    return grid(rows, m, closed=True)


# ---- 1862 and the Civil War ----------------------------------------------------------


def listening_bench(w=2.6, d=0.5, h=0.46, drawer="bench-drawer", handsets=5):
    """An oak bench for listening, seat toward -Y: a buttoned leather pad
    on a panelled box, a shallow drawer in its front (its own item, so the
    game can slide it), and at each end and between seats a bronze post
    holding a handset on a coiled lead. mark('seat')."""
    mark("seat", free=True)
    box(0, 0.01, 0.05, w - 0.1, d - 0.12, 0.1, ebony, 0.004)
    box(0, 0, 0.23, w, d, 0.28, oak, 0.006)
    for sy in (-1, 1):
        trim(0, sy * (d / 2 + 0.001), 0.23, w - 0.08, 0.2, 0.012, 0.01, ebony)
    box(0, 0, 0.382, w + 0.05, d + 0.04, 0.03, oak, 0.008)
    # The pad, tufted along two rows.
    n = max(3, round(w / 0.52))
    for i in range(n):
        x = -w / 2 + (i + 0.5) * w / n
        with group((x, 0, 0.394)):
            pillow(w / n - 0.004, d - 0.02, 0.085, F.bench_leather, square=0.14, flat=0.32, puff=0.008)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    ball(sx * w / n * 0.23, sy * d * 0.2, 0.0885, 0.011, 0.011, 0.005, F.bench_leather, n=12)
    if drawer:
        with item(drawer):
            y = -d / 2 - 0.006
            box(0, y, 0.24, 0.62, 0.02, 0.13, oak, 0.003)
            trim(0, y - 0.011, 0.24, 0.6, 0.11, 0.008, 0.006, ebony)
            for sx in (-1, 1):
                ring(sx * 0.17, y - 0.02, 0.232, 0.019, 0.0032, brass, rot=(pi / 2 - 0.2, 0, 0), n=24)
                lathe(sx * 0.17, y - 0.01, 0.248, [(0, 0), (0.013, 0), (0.012, 0.004), (0, 0.006)], brass, n=20, rot=(pi / 2, 0, 0))
            box(0, y + 0.2, 0.185, 0.58, 0.38, 0.008, F.pine_wood, 0)
            box(0, y + 0.2, 0.19, 0.56, 0.36, 0.002, F.drawer_baize, 0)
            for sx in (-1, 1):
                box(sx * 0.286, y + 0.2, 0.225, 0.012, 0.38, 0.085, F.pine_wood, 0.001)
            box(0, y + 0.386, 0.225, 0.58, 0.012, 0.085, F.pine_wood, 0.001)
    # Handset posts behind the seat's back edge.
    for i in range(handsets):
        x = -w / 2 + 0.12 + i * (w - 0.24) / max(1, handsets - 1)
        with group((x, d / 2 + 0.075, 0)):
            handset_post(str(i + 1))


def handset_post(label="1", h=0.98):
    """A slim bronze post with a museum listening wand in a cradle and a
    numbered plate, front to -Y."""
    lathe(0, 0, 0, [(0, 0), (0.055, 0), (0.055, 0.008), (0.03, 0.02), (0.014, 0.026), (0, 0.026)], bronze, n=32)
    cyl(0, 0, h / 2, 0.0115, h - 0.02, bronze, n=20)
    with group((0, -0.004, h)):
        box(0, 0, 0.02, 0.085, 0.03, 0.12, bronze, 0.008)
        box(0, -0.0155, 0.052, 0.05, 0.002, 0.034, F.board_field, 0.001)
        studio.text(label, 0, -0.0168, 0.052, 0.034, None, "Sans-Bold")
        # The wand: a flattened baton with an ear cup at its top.
        with group((0, -0.034, -0.002), rot=(0.12, 0, 0)):
            grid(
                [[(rx * cos(tau * k / 20), ry * sin(tau * k / 20), z) for k in range(20)] for rx, ry, z in ((0.0, 0.0, -0.132), (0.013, 0.009, -0.13), (0.0155, 0.011, -0.11), (0.0145, 0.0105, -0.03), (0.015, 0.011, 0.03), (0.021, 0.013, 0.055), (0.027, 0.014, 0.078), (0.021, 0.013, 0.1), (0.008, 0.008, 0.108), (0, 0, 0.109))],
                F.bakelite,
                closed=True,
            )
            cyl(0, -0.014, 0.078, 0.017, 0.004, F.alu, rot=(pi / 2, 0, 0), n=24)
        for sx in (-1, 1):
            tube([(sx * 0.03, -0.014, -0.03), (sx * 0.031, -0.036, -0.034), (sx * 0.02, -0.05, -0.036)], 0.0032, brass, bezier=True)
        # The coiled lead back into the post.
        pts = []
        turns, steps = 14, 14 * 7
        for k in range(steps + 1):
            t = k / steps
            a = turns * tau * t
            cx, cz = 0.0, -0.13 - 0.2 * t
            pts.append((cx + 0.0085 * cos(a), -0.032 + 0.018 * t - 0.03 * sin(pi * t) + 0.0085 * sin(a), cz))
        tube(pts, 0.0021, F.black_plastic)


def field_drum(r=0.205, h=0.3):
    """A regimental snare drum standing on its foot hoop: a painted shell,
    red counter-hoops, rope drawn in V's through leather ears, a skin
    head, and its sticks laid across."""
    mark("furniture", w=2 * r + 0.04, d=2 * r + 0.04, h=h + 0.05)
    lathe(0, 0, 0.022, [(r, 0), (r, h - 0.044)], F.drum_blue, n=72)
    for z in (0.0, h - 0.044):
        lathe(0, 0, z, [(r - 0.004, 0), (r + 0.011, 0), (r + 0.013, 0.004), (r + 0.013, 0.04), (r + 0.011, 0.044), (r - 0.004, 0.044)], F.drum_red, n=72)
        ring(0, 0, z + 0.022, r + 0.0132, 0.0016, F.banner_gold, n=72)
    lathe(0, 0, h - 0.004, [(0, 0.0), (r * 0.6, 0.0004), (r - 0.012, 0), (r - 0.004, 0.0015), (r - 0.004, -0.01)], F.drumhead, n=72)
    n = 10
    R = r + 0.016
    for k in range(n):
        a0, a1, a2 = (tau * (k + d) / n for d in (0, 0.5, 1))
        lo, hi = 0.036, h - 0.036
        foot = (R * cos(a1), R * sin(a1), lo)
        tube([(R * cos(a0), R * sin(a0), hi), ((r + 0.006) * cos((a0 + a1) / 2), (r + 0.006) * sin((a0 + a1) / 2), h / 2), foot], 0.0036, F.rope_hemp, bezier=True)
        tube([foot, ((r + 0.006) * cos((a1 + a2) / 2), (r + 0.006) * sin((a1 + a2) / 2), h / 2), (R * cos(a2), R * sin(a2), hi)], 0.0036, F.rope_hemp, bezier=True)
        # A leather ear slid part way down each V.
        with group((R * cos(a1) * 1.0, R * sin(a1) * 1.0, h * 0.42), rot=(0, 0, a1 + pi / 2)):
            grid([[(x * s, -0.002 - 0.006 * (1 - x * x), z) for x in (-1, -0.5, 0, 0.5, 1)] for s, z in ((0.007, -0.035), (0.012, -0.02), (0.019, 0.012), (0.022, 0.034))], F.strap)
    for s, yaw in ((-1, 0.35), (1, -0.25)):
        with group((0.02 * s, 0.03 * s, h + 0.008 + 0.004 * (s + 1)), rot=(0, pi / 2, yaw)):
            lathe(0, 0, -0.2, [(0, 0), (0.0095, 0.004), (0.0098, 0.02), (0.008, 0.25), (0.0045, 0.37), (0.0045, 0.378), (0.0075, 0.386), (0.0075, 0.395), (0, 0.404)], F.pine_wood, n=16)


def forage_cap():
    """A Union forage cap, visor toward -Y: a soft navy crown slumped
    forward, a leather visor and chin strap with brass buttons, and a
    brass bugle's place left plain."""
    n = 48
    rows = []
    for t, r, z, fwd in ((0, 0.092, 0.0, 0), (0.1, 0.0935, 0.012, 0), (0.35, 0.092, 0.045, -0.004), (0.6, 0.088, 0.078, -0.018), (0.8, 0.083, 0.1, -0.034), (0.9, 0.0795, 0.108, -0.041)):
        rows.append([(r * cos(tau * k / n), r * 1.12 * sin(tau * k / n) + fwd, z + 0.02 * t * sin(tau * k / n) + 0.0016 * t * sin(7 * tau * k / n)) for k in range(n)])
    # The flat disc of the top, sunk a little inside its welt.
    for r, z in ((0.0765, 0.11), (0.074, 0.106), (0.05, 0.1), (0.02, 0.1), (0.0, 0.1)):
        rows.append([(r * cos(tau * k / n), r * 1.1 * sin(tau * k / n) - 0.042, z + 0.019 * sin(tau * k / n) * (r / 0.08)) for k in range(n)])
    grid(rows, F.wool_navy, closed=True)
    tube([(0.0785 * cos(tau * k / 40), 0.0785 * 1.11 * sin(tau * k / 40) - 0.0415, 0.109 + 0.0195 * sin(tau * k / 40)) for k in range(40)], 0.0021, F.wool_navy, closed=True)
    lathe(0, 0, 0, [(0.0935, 0.0), (0.0955, 0.001), (0.0958, 0.024), (0.0935, 0.025)], F.wool_navy, n=48)
    # The visor: a crescent of black leather dipping forward.
    outer, inner = [], []
    for k in range(17):
        a = pi + pi * k / 16
        inner.append((0.094 * cos(a), 0.104 * sin(a), 0.006))
        reach = sin(a - pi)
        outer.append((0.097 * cos(a), 0.104 * sin(a) - 0.052 * reach**0.8, 0.006 - 0.02 * reach))
    mid = [tuple((p[i] + q[i]) / 2 + (0.003 if i == 2 else 0) for i in range(3)) for p, q in zip(inner, outer)]
    under = [(x, y, z - 0.0025) for x, y, z in outer]
    grid([inner, mid, outer, under, [(x, y, z - 0.0025) for x, y, z in inner]], F.black_plastic)
    strap([(0.0965 * cos(pi + pi * k / 16), 0.108 * sin(pi + pi * k / 16) - 0.001, 0.017) for k in range(17)], 0.012, F.strap, 0.002, up=(0, 0, 1))
    for sx in (-1, 1):
        lathe(sx * 0.0965, -0.004, 0.017, [(0, 0.004), (0.004, 0.0035), (0.0062, 0.0015), (0.0062, 0)], brass, n=20, rot=(0, sx * pi / 2, 0))


def canteen(r=0.095, t=0.055):
    """A soldier's canteen lying on its back: two tin halves under grey
    wool, a pewter spout with a corked stopper, and its cotton sling."""
    lathe(0, 0, 0, [(0, 0.002), (r * 0.6, 0.001), (r * 0.92, 0.012), (r, t * 0.42), (r, t * 0.58), (r * 0.93, t - 0.011), (r * 0.6, t - 0.001), (0, t)], F.wool_sky, n=56)
    ring(0, 0, t / 2, r, 0.0028, F.wool_sky, n=56)
    with group((0, r, t / 2), rot=(-pi / 2, 0, 0)):
        lathe(0, 0, -0.004, [(0.016, 0), (0.016, 0.005), (0.0105, 0.009), (0.0105, 0.028), (0.0125, 0.03), (0.0125, 0.034), (0, 0.034)], F.trade_silver, n=28)
        lathe(0, 0, 0.03, [(0, 0), (0.008, 0), (0.0095, 0.014), (0, 0.015)], F.cardboard, n=20)
        ring(0, 0, 0.05, 0.007, 0.0015, studio.iron, rot=(pi / 2, 0, 0), n=18)
    sling = [(-r - 0.002, 0.0, t / 2), (-r - 0.05, 0.08, 0.02), (-0.09, 0.2, 0.003), (0.0, 0.245, 0.003), (0.1, 0.2, 0.003), (r + 0.05, 0.08, 0.02), (r + 0.002, 0.0, t / 2)]
    strap(_curve(sling, 40), 0.02, F.canvas_khaki, 0.0016)


def _curve(pts, n):
    """Points along a Catmull-Rom curve through `pts`."""
    out = []
    p = [pts[0], *pts, pts[-1]]
    segs = len(pts) - 1
    for i in range(n + 1):
        t = i / n * segs
        k = min(int(t), segs - 1)
        u = t - k
        a, b, c, d = p[k], p[k + 1], p[k + 2], p[k + 3]
        out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u**3) for j in range(len(a))))
    return out


def haversack(w=0.3, d=0.09, h=0.3):
    """A tarred canvas haversack lying on its back, flap toward -Y, its
    strap folded over and its buckle done up."""
    pillow(w, h, d, F.canvas_brown, square=0.22, flat=0.5, sag=0.2, puff=0.006)
    # The flap: a sheet over the lower two thirds, rounded at its corners.
    rows = []
    for j in range(11):
        v = j / 10
        y = h / 2 - 0.012 - v * h * 0.74
        half = (w / 2 - 0.004) * (1 if v < 0.72 else (1 - ((v - 0.72) / 0.28) ** 2 * 0.24))
        rows.append([(half * (-1 + 2 * i / 12), y, d + 0.0065 + 0.006 * cos((-1 + 2 * i / 12) * pi / 2) - 0.018 * (abs(-1 + 2 * i / 12) ** 6) - (0.005 * max(0, v - 0.9) * 10)) for i in range(13)])
    grid(rows[::-1], F.canvas_brown)
    for row in (rows[-1],):
        tube([(x, y, z + 0.0004) for x, y, z in row], 0.0016, F.strap)
    strap([(0, -h * 0.06, d + 0.0135), (0, -h * 0.24, d + 0.0125), (0, -h * 0.36, d + 0.004), (0, -h * 0.43, d * 0.72)], 0.018, F.strap, 0.0022)
    with group((0, -h * 0.27, d + 0.0155)):
        for sx in (-1, 1):
            box(sx * 0.0125, 0, 0, 0.003, 0.022, 0.003, brass, 0.0008)
        for sy in (-1, 1):
            box(0, sy * 0.011, 0, 0.028, 0.003, 0.003, brass, 0.0008)
        bar((0, -0.01, 0.0015), (0, 0.011, 0.002), 0.0011, brass, n=8)
    strap(_curve([(-w / 2 + 0.03, h / 2 - 0.01, d * 0.6), (-w / 2 - 0.03, h / 2 + 0.08, 0.03), (-0.04, h / 2 + 0.15, 0.004), (w * 0.3, h / 2 + 0.11, 0.004), (w / 2 + 0.03, h / 2 + 0.02, 0.03), (w / 2 - 0.03, h / 2 - 0.02, d * 0.6)], 36), 0.03, F.canvas_brown, 0.002)


def tin_cup(r=0.048, h=0.09):
    """A soldered tin cup with a wired rim and a strap handle."""
    lathe(0, 0, 0, [(0, 0), (r - 0.001, 0), (r, 0.002), (r, h), (r - 0.0012, h), (r - 0.0014, 0.003), (0, 0.003)], F.tin, n=48)
    ring(0, 0, h, r, 0.0016, F.tin, n=48)
    strap(_curve([(r, 0, h - 0.008), (r + 0.026, 0, h - 0.012), (r + 0.03, 0, h * 0.5), (r + 0.016, 0, h * 0.24), (r, 0, h * 0.2)], 16), 0.016, F.tin, 0.0012, up=(0, 1, 0))


def hardtack(s=0.076, t=0.013):
    """An army cracker: a square of hardtack pricked in rows."""
    box(0, 0, t / 2, s, s, t, F.drumhead, 0.004)
    for i in range(4):
        for j in range(4):
            cyl(s * (i - 1.5) / 4.6, s * (j - 1.5) / 4.6, t, 0.0016, 0.0008, F.strap, n=8)


def folded_letter(w=0.17, d=0.11, hand=None, lines=()):
    """A letter that has been folded in three and opened again, written in
    ink; lies flat, its creases lifting it a few millimetres."""
    rows = []
    for j in range(13):
        v = j / 12
        lift = 0.0045 * abs(sin(v * 3 * pi)) ** 0.8 + 0.0006
        rows.append([(-w / 2 + w * i / 8, d / 2 - v * d, lift) for i in range(9)])
    grid(rows[::-1], F.pages)
    if lines and hand:
        for i, line in enumerate(lines):
            studio.text(line, -w / 2 + 0.012, d / 2 - 0.016 - i * d / (len(lines) + 1.4), 0.0062, d / (len(lines) + 1.4) * 0.95, F.strap, hand, rot=(0, 0, 0), align="LEFT")


def _star(cx, cz, r, y, m):
    pts = [(cx + (r if k % 2 == 0 else r * 0.4) * sin(k * pi / 5), y, cz + (r if k % 2 == 0 else r * 0.4) * cos(k * pi / 5)) for k in range(10)]
    mesh(m.name, [(cx, y, cz), *pts], [(0, 1 + (k + 1) % 10, 1 + k) for k in range(10)], m)


def regimental_flag(w=1.5, h=1.32, seed=62):
    """A replica of a national colour carried by a Minnesota regiment, hung
    flat on a +Y wall at y = 0, centred: thirteen stripes with the
    regiment's name on one of them and thirty-four stars, the silk worn
    ragged along its fly edge."""
    rnd = Random(seed)
    n = 13
    fold = lambda x: 0.004 * sin(x * 13.0) + 0.003 * sin(x * 29.0 + 1.3)
    faded = (F.flag_faded_red, F.flag_faded_white)
    cols = 44
    # How far the fly edge has worn away down the flag: a slow wander, small
    # tears, and one long rent through the middle stripes.
    steps = n * 8
    wander, worn = 0.03, []
    for k in range(steps + 1):
        wander = min(0.085, max(0.008, wander + rnd.uniform(-0.014, 0.014)))
        rent = 0.11 * max(0.0, 1 - abs(k - steps * 0.62) / 7) ** 1.4
        worn.append(wander + rent + 0.012 * rnd.random())
    canton_w, canton_h = w * 0.4, h * 7 / n
    for i in range(n):
        rows = []
        for j in range(9):
            z = h / 2 - (i + j / 8) * h / n
            end, start = w / 2 - worn[i * 8 + j], -w / 2
            rows.append([(start + (end - start) * k / cols, -0.004 - fold(start + (end - start) * k / cols), z) for k in range(cols + 1)])
        grid(rows[::-1], faded[i % 2])
    rows = [[(-w / 2 + canton_w * k / 14, -0.0055 - fold(-w / 2 + canton_w * k / 14), h / 2 - canton_h * t) for k in range(15)] for t in (0.0, 0.5, 1.0)]
    grid(rows[::-1], F.flag_faded_blue)
    # Thirty-four stars: seven rows of five less one.
    count = 0
    for r in range(7):
        for c in range(5):
            if count >= 34:
                break
            x = -w / 2 + canton_w * (c + 0.5) / 5
            z = h / 2 - canton_h * (r + 0.5) / 7
            _star(x, z, 0.024, -0.0062 - fold(x), F.flag_faded_white)
            count += 1
    zt = h / 2 - 8.5 * h / n
    studio.text("1st  REGt  MINNESOTA  VOLs", -0.03, -0.0145, zt, 0.082, F.flag_gold, "Serif-Bold", spacing=1.12)
    # The sleeve along the hoist and the mount's stitches.
    box(-w / 2 + 0.012, -0.006, 0, 0.03, 0.008, h, F.flag_faded_white, 0.003)


def wall_vitrine(w=1.9, h=1.75, d=0.12, z=1.72, lining=None, power=5.0):
    """A shallow oak display case on a +Y wall face at y = 0, centred at
    height z: a lined back for a flag or textile, a lit head behind the
    frame, and glass the game draws live. Builds only the case; put the
    object at y = -0.03 on the same frame."""
    lining = lining or F.archival_board
    box(0, -0.006, z, w, 0.012, h, lining, 0)
    for sx in (-1, 1):
        box(sx * (w / 2 + 0.03), -d / 2, z, 0.06, d, h + 0.12, oak, 0.006)
        box(sx * (w / 2 + 0.03), -d - 0.004, z, 0.036, 0.012, h + 0.07, ebony, 0.003)
    for sz in (-1, 1):
        box(0, -d / 2, z + sz * (h / 2 + 0.03), w, d, 0.06, oak, 0.006)
        box(0, -d - 0.004, z + sz * (h / 2 + 0.03), w + 0.06, 0.012, 0.036, ebony, 0.003)
    box(0, -d / 2, z + h / 2 + 0.075, w + 0.2, d + 0.05, 0.03, oak, 0.008)
    box(0, -d + 0.012, z, w, 0.006, h, museum.glazing(), 0)
    with item("lights"):
        light((0, -d + 0.03, z + h / 2 - 0.03), power, "ffe9cd", 0.05, (0, -0.02, z - h * 0.25), w * 0.8)


def cause_board(w=3.5, h=1.15, slots=8, z=1.72, titles=("CAUSES", "EFFECTS")):
    """An oak puzzle board on a +Y wall at y = 0: `slots` brass-lipped
    pockets in one line, a bronze arrow between each pair, and a numbered
    plate under every pocket. The game hangs its cards in the pockets.
    Returns the pockets' centres (x, z) and their size."""
    box(0, -0.018, z, w, 0.036, h, oak, 0.005)
    box(0, -0.0375, z, w - 0.1, 0.004, h - 0.1, F.pocket_felt, 0)
    trim(0, -0.034, z, w + 0.03, h + 0.03, 0.05, 0.07, ebony)
    pitch = (w - 0.2) / slots
    sw, sh = pitch - 0.075, h - 0.5
    out = []
    zc = z - 0.03
    for i in range(slots):
        x = -w / 2 + 0.1 + (i + 0.5) * pitch
        out.append((x, zc))
        box(x, -0.041, zc, sw, 0.004, sh, F.slot_board, 0)
        box(x, -0.05, zc - sh / 2 - 0.004, sw + 0.02, 0.02, 0.012, brass, 0.002)
        box(x, -0.0585, zc - sh / 2 + 0.006, sw + 0.02, 0.003, 0.02, brass, 0.001)
        for sx in (-1, 1):
            box(x + sx * (sw / 2 + 0.005), -0.048, zc, 0.009, 0.016, sh, brass, 0.002)
        lathe(x, -0.04, zc - sh / 2 - 0.062, [(0, 0.006), (0.024, 0.006), (0.0265, 0.003), (0.0265, 0)], brass, n=36, rot=(pi / 2, 0, 0))
        studio.text(str(i + 1), x, -0.0466, zc - sh / 2 - 0.0625, 0.036, None, "Serif-Bold")
        if i:
            with group((x - pitch / 2, -0.043, zc), scale=(1.45, 1, 1.9)):
                box(-0.008, 0, 0, 0.022, 0.006, 0.01, brass, 0.001)
                mesh(brass.name, [(0.003, -0.003, 0.02), (0.003, -0.003, -0.02), (0.02, -0.003, 0), (0.003, 0.003, 0.02), (0.003, 0.003, -0.02), (0.02, 0.003, 0)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], brass)
    return out, (sw, sh)


# ---- Rail, trunks and industry --------------------------------------------------------


def _corner_irons(w, d, h, m, s=0.045):
    """Pressed corner caps on a trunk body w x d standing on z = 0."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            for z in (0.001, h):
                sz = 1 if z < h / 2 else -1
                x, y = sx * w / 2, sy * d / 2
                box(x - sx * s / 2, y + sy * 0.0008, z + sz * s / 2, s, 0.003, s, m, 0.0012)
                box(x + sx * 0.0008, y - sy * s / 2, z + sz * s / 2, 0.003, s, s, m, 0.0012)
                ball(x - sx * s * 0.3, y + sy * 0.0025, z + sz * s * 0.3, 0.0045, 0.0025, 0.0045, m, n=10)


def _hasp(y, z, m=None):
    m = m or brass
    box(0, y - 0.003, z, 0.075, 0.006, 0.085, m, 0.002)
    box(0, y - 0.008, z + 0.02, 0.034, 0.007, 0.075, m, 0.002)
    lathe(0, y - 0.006, z - 0.018, [(0, 0.006), (0.009, 0.005), (0.011, 0)], m, n=20, rot=(pi / 2, 0, 0))


def _side_handle(x, z, m, s=1):
    """A leather loop handle on a trunk's end at x (s its outward sign)."""
    for sy in (-1, 1):
        box(x + s * 0.004, sy * 0.075, z, 0.008, 0.032, 0.036, brass, 0.002)
    strap(_curve([(x + s * 0.008, -0.075, z), (x + s * 0.026, -0.05, z - 0.02), (x + s * 0.03, 0, z - 0.028), (x + s * 0.026, 0.05, z - 0.02), (x + s * 0.008, 0.075, z)], 14), 0.024, m, 0.004, up=(1, 0, 0))


def steamer_trunk(w=0.84, d=0.5, h=0.5, field=None, metal=None):
    """A flat-topped steamer trunk, its lid shut, front to -Y: painted
    canvas, bent-wood slats, iron-bound edges, a hasp and side handles."""
    field = field or F.canvas_green
    metal = metal or brass
    mark("furniture", w=w, d=d, h=h)
    split = h * 0.72
    box(0, 0, split / 2 + 0.002, w, d, split - 0.004, field, 0.006)
    box(0, 0, (split + h) / 2 + 0.001, w, d, h - split - 0.002, field, 0.008)
    for z0, z1 in ((0.0, split), (split, h)):
        for z in (z0 + 0.012, z1 - 0.012):
            for sy in (-1, 1):
                box(0, sy * (d / 2 + 0.001), z, w + 0.004, 0.005, 0.024, metal, 0.001)
            for sx in (-1, 1):
                box(sx * (w / 2 + 0.001), 0, z, 0.005, d + 0.004, 0.024, metal, 0.001)
    # Slats up the front and back and over the lid.
    for k in range(3):
        x = (k - 1) * w * 0.34
        for sy in (-1, 1):
            if k == 1 and sy < 0:
                continue
            box(x, sy * (d / 2 + 0.008), h / 2, 0.05, 0.016, h - 0.06, F.pine_wood, 0.005)
        box(x, 0, h + 0.008, 0.05, d + 0.02, 0.016, F.pine_wood, 0.005)
        for y in (-d * 0.4, -d * 0.13, d * 0.13, d * 0.4):
            ball(x, y, h + 0.0165, 0.0055, 0.0055, 0.0025, metal, n=10)
        if k != 1:
            for z in (0.07, 0.16, 0.27, h - 0.07):
                ball(x, -d / 2 - 0.0165, z, 0.0055, 0.0025, 0.0055, metal, n=10)
    _corner_irons(w, d, h, metal)
    _hasp(-d / 2 - 0.004, split - 0.012, metal)
    for sx in (-1, 1):
        ring(sx * w * 0.235, -d / 2 - 0.012, split + 0.005, 0.014, 0.003, metal, rot=(pi / 2, 0, 0), n=20)
        _side_handle(sx * w / 2, h * 0.42, F.strap, sx)


def dome_trunk(w=0.86, d=0.52, h=0.6, field=None):
    """A barrel-topped trunk sheathed in embossed tin, front to -Y, with
    oak slats bent over its lid and iron rollers under it."""
    field = field or F.tin
    mark("furniture", w=w, d=d, h=h)
    body = h * 0.58
    rise = h - body
    box(0, 0, 0.03 + (body - 0.03) / 2, w, d, body - 0.034, field, 0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(sx * (w / 2 - 0.09), sy * (d / 2 - 0.07), 0.016, 0.016, 0.05, studio.iron, rot=(0, pi / 2, 0), n=20)
    n = 18

    def arc(k, r=0.0):
        a = pi * k / n
        return (-(d / 2 + r) * cos(a), body + (rise + r) * sin(a) ** 0.92 if 0 < k < n else body)

    rows = [[(x, *arc(k)) for k in range(n + 1)] for x in (-w / 2, w / 2)]
    grid(rows, field)
    for x, flip in ((-w / 2, 1), (w / 2, -1)):
        ends = [(x, *arc(k)) for k in range(n + 1)]
        mesh(field.name, ends, [tuple(range(n + 1))[::flip]], field)
        tube([(x, *arc(k, 0.002)) for k in range(n + 1)], 0.008, F.tin if field is not F.tin else studio.iron)
    # A diamond of embossing between the slats: small domes in rows.
    for i in range(12):
        for j in range(5):
            x = -w / 2 + 0.06 + i * (w - 0.12) / 11
            ball(x, -d / 2 - 0.0015, 0.09 + j * (body - 0.15) / 4 + (0.014 if i % 2 else 0), 0.009, 0.0045, 0.009, field, n=8)
    for x in (-w * 0.34, 0, w * 0.34):
        rows = []
        for r in (0.004, 0.017):
            for sx in (-1, 1):
                rows.append([(x + sx * 0.026, *arc(k, r)) for k in range(n + 1)])
        a, b, c, e = rows
        grid([a, c, e, b, a], F.pine_wood)
        for sy in (-1, 1):
            box(x, sy * (d / 2 + 0.008), 0.03 + (body - 0.06) / 2, 0.052, 0.014, body - 0.05, F.pine_wood, 0.004)
    for z in (0.045, body - 0.012, body + 0.016):
        for sy in (-1, 1):
            box(0, sy * (d / 2 + 0.002), z, w + 0.006, 0.006, 0.026, studio.iron, 0.001)
        for sx in (-1, 1):
            box(sx * (w / 2 + 0.002), 0, z, 0.006, d + 0.006, 0.026, studio.iron, 0.001)
    _hasp(-d / 2 - 0.016, body - 0.004)
    for sx in (-1, 1):
        _side_handle(sx * (w / 2 + 0.002), body * 0.55, F.strap, sx)


def emigrant_chest(w=0.98, d=0.54, h=0.52, paint=None, name="", year="", lid="dome"):
    """A Scandinavian emigrant chest, front to -Y: painted pine on a
    plinth, hand-forged iron bands and corner straps, a big lock plate,
    and the owner's name and year lettered on the front."""
    paint = paint or F.trunk_blue
    mark("furniture", w=w, d=d, h=h)
    body = h * 0.7
    box(0, 0, 0.035, w + 0.03, d + 0.03, 0.07, paint, 0.006)
    # Sides splay outward a touch, as chests were built to.
    v = []
    for z, g in ((0.07, 0.0), (body, 0.018)):
        v += [(-w / 2 - g, -d / 2 - g, z), (w / 2 + g, -d / 2 - g, z), (w / 2 + g, d / 2 + g, z), (-w / 2 - g, d / 2 + g, z)]
    mesh(paint.name, v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], paint)
    W, D = w + 0.06, d + 0.06
    n = 14
    rise = (h - body - 0.02) if lid == "dome" else 0.03
    prof = lambda k, r=0.0: (-(D / 2 + r) * cos(pi * k / n), body + 0.022 + (rise + r) * sin(pi * k / n) ** 0.75)
    box(0, 0, body + 0.011, W, D, 0.02, paint, 0.003)
    grid([[(x, *prof(k)) for k in range(n + 1)] for x in (-W / 2, W / 2)], paint)
    for x, flip in ((-W / 2, 1), (W / 2, -1)):
        mesh(paint.name, [(x, *prof(k)) for k in range(n + 1)], [tuple(range(n + 1))[::flip]], paint)
    # Iron bands: three over the lid, running down the front in leaves.
    for x in (-w * 0.36, 0, w * 0.36):
        grid([[(x + sx * 0.02, *prof(k, 0.002)) for k in range(n + 1)] for sx in (-1, 1)], studio.iron)
        if x:
            box(x, -d / 2 - 0.012, body * 0.62, 0.038, 0.008, body * 0.66, studio.iron, 0.002, rot=(0.05, 0, 0))
            ball(x, -d / 2 - 0.008, body * 0.27, 0.032, 0.005, 0.032, studio.iron, n=20)
        for k in range(2, n - 1, 3):
            y, z = prof(k, 0.004)
            ball(x, y, z, 0.006, 0.006, 0.004, studio.iron, n=8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (w / 2 + 0.006) - sx * 0.03, sy * (d / 2 + 0.011), body * 0.55, 0.07, 0.006, 0.034, studio.iron, 0.002, rot=(-sy * 0.05, 0, 0))
        ring(sx * (w / 2 + 0.03), 0, body * 0.55, 0.05, 0.008, studio.iron, rot=(pi / 2 - 0.1, 0, pi / 2), n=28)
        box(sx * (w / 2 + 0.013), 0, body * 0.55 + 0.05, 0.012, 0.05, 0.04, studio.iron, 0.003)
    lathe(0, -d / 2 - 0.013, body * 0.72, [(0, 0.004), (0.042, 0.004), (0.05, 0)], studio.iron, n=32, rot=(pi / 2 + 0.05, 0, 0))
    box(0, -d / 2 - 0.0185, body * 0.72 - 0.004, 0.006, 0.002, 0.022, F.slot_dark, 0)
    if name:
        with group((0, -d / 2 - 0.0085, body * 0.36), rot=(0.05, 0, 0)):
            studio.text(name, 0, -0.0012, 0, 0.074, F.banner_gold, "Serif-Bold", spacing=1.12)
            studio.text(year, 0, -0.0012, -0.075, 0.056, F.banner_gold, "Serif-Bold", spacing=1.2)


def plank_box(w=0.72, d=0.42, h=0.36, m=None):
    """A home-made travelling box of pine boards, front to -Y: battens on
    its ends, rope handles knotted through them and a rope tied round."""
    m = m or F.pine_wood
    mark("furniture", w=w, d=d, h=h)
    rnd = Random(9)
    for i in range(3):
        z = h * (i + 0.5) / 3
        for sy in (-1, 1):
            box(rnd.uniform(-0.002, 0.002), sy * (d / 2 - 0.009), z, w, 0.018, h / 3 - 0.003, m, 0.002)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.009), 0, z, 0.018, d - 0.036, h / 3 - 0.003, m, 0.002)
    for i in range(4):
        box(0, d * (i - 1.5) / 4, h + 0.009, w + 0.03, d / 4 - 0.003, 0.018, m, 0.002)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (w / 2 + 0.01), sy * d * 0.32, h / 2, 0.02, 0.055, h - 0.01, m, 0.003)
        pts = _curve([(sx * (w / 2 + 0.02), -d * 0.2, h * 0.7), (sx * (w / 2 + 0.05), -d * 0.12, h * 0.6), (sx * (w / 2 + 0.056), 0, h * 0.55), (sx * (w / 2 + 0.05), d * 0.12, h * 0.6), (sx * (w / 2 + 0.02), d * 0.2, h * 0.7)], 16)
        tube(pts, 0.0085, F.rope_hemp)
        for sy in (-1, 1):
            ball(sx * (w / 2 + 0.026), sy * d * 0.2, h * 0.7, 0.015, 0.015, 0.015, F.rope_hemp, n=12)
        for y in (-d * 0.4, -d * 0.12, d * 0.12, d * 0.4):
            ball(sx * (w / 2 + 0.002), y, h + 0.0185, 0.004, 0.004, 0.0015, studio.iron, n=8)
    for x in (-w * 0.26, w * 0.26):
        r = 0.0075
        loop = [(x, -d / 2 - r, 0.01), (x, -d / 2 - r, h + 0.012), (x, -d / 2 + 0.006, h + 0.018 + r), (x, d / 2 - 0.006, h + 0.018 + r), (x, d / 2 + r, h + 0.012), (x, d / 2 + r, 0.01)]
        tube(loop, r, F.rope_hemp)
        ball(x, -d / 2 - 0.013, h * 0.78, 0.017, 0.013, 0.015, F.rope_hemp, n=12)


def gladstone_bag(w=0.52, d=0.24, h=0.33, m=None):
    """A leather travelling bag, front to -Y: soft gusseted sides rising to
    a brass-locked frame, two straps and a rolled handle."""
    m = m or F.tan_leather
    mark("furniture", w=w, d=d, h=h + 0.09)
    n = 40
    rows = []
    for j in range(15):
        t = j / 14
        z = 0.012 + (h - 0.012) * t
        belly = 1 + 0.05 * sin(pi * min(1, t * 1.3))
        hw = w / 2 * belly * (1 - 0.06 * t**3)
        hd = d / 2 * (1 - 0.72 * t**2.2) * (1 + 0.08 * sin(pi * t))
        row = []
        for i in range(n):
            a = tau * i / n
            x, y = _power(cos(a), 0.3) * hw, _power(sin(a), 0.38) * hd
            # The end gussets fold in as the frame closes.
            x -= (0.035 * t**1.5) * (1 if x > 0 else -1) * max(0.0, 1 - (abs(y) / max(hd, 1e-3)) ** 2) * (abs(x) > hw * 0.9)
            row.append((x, y, z + 0.004 * sin(3 * a) * (1 - t)))
        rows.append(row)
    rows.insert(0, [(x * 0.96, y * 0.94, 0.004) for x, y, _ in rows[0]])
    rows.insert(0, [(0, 0, 0.004)] * n)
    grid(rows, m, closed=True)
    box(0, 0, h + 0.004, w * 0.93, d * 0.3, 0.022, m, 0.008)
    for sy in (-1, 1):
        box(0, sy * d * 0.155, h + 0.006, w * 0.95, 0.007, 0.024, brass, 0.002)
    box(0, 0, h + 0.018, 0.06, d * 0.36, 0.008, brass, 0.002)
    for sx in (-1, 1):
        x = sx * w * 0.29
        pts = [(x, -d * 0.5, 0.03), (x, -d * 0.535, h * 0.32), (x, -d * 0.48, h * 0.62), (x, -d * 0.3, h * 0.88), (x, -d * 0.17, h + 0.02), (x, 0, h + 0.022), (x, d * 0.17, h + 0.02), (x, d * 0.3, h * 0.88), (x, d * 0.48, h * 0.62), (x, d * 0.535, h * 0.32), (x, d * 0.5, 0.03)]
        strap(_curve(pts, 40), 0.03, F.strap, 0.004)
        for dz in (-0.013, 0.013):
            box(x, -d * 0.5 - 0.006, h * 0.6 + dz, 0.042, 0.004, 0.004, brass, 0.001)
        for dx in (-0.019, 0.019):
            box(x + dx, -d * 0.5 - 0.006, h * 0.6, 0.004, 0.004, 0.03, brass, 0.001)
        ring(sx * 0.085, 0, h + 0.03, 0.014, 0.0028, brass, rot=(pi / 2, 0, pi / 2), n=20)
    tube(_curve([(-0.085, 0, h + 0.04), (-0.07, 0, h + 0.075), (0, 0, h + 0.09), (0.07, 0, h + 0.075), (0.085, 0, h + 0.04)], 20), 0.011, m)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * w * 0.42, sy * d * 0.36, 0, [(0, 0), (0.008, 0), (0.009, 0.006), (0, 0.012)], brass, n=16)


def cart_wheel(r=0.36, t=0.05, spokes=12, m=None, tyre=None):
    """A wooden wheel with an iron tyre, standing in the x-z plane with its
    hub at the origin, its axle along y."""
    m = m or F.enamel_red
    rot = (pi / 2, 0, 0)
    lathe(0, 0, 0, [(r - 0.045, -t / 2), (r - 0.008, -t / 2), (r - 0.008, t / 2), (r - 0.045, t / 2), (r - 0.05, t / 2 - 0.006), (r - 0.05, -t / 2 + 0.006), (r - 0.045, -t / 2)], m, n=64, rot=rot)
    lathe(0, 0, 0, [(r - 0.009, -t / 2 - 0.002), (r, -t / 2), (r, t / 2), (r - 0.009, t / 2 + 0.002)], tyre or studio.iron, n=64, rot=rot)
    lathe(0, 0, 0, [(0, -0.085), (0.03, -0.085), (0.036, -0.075), (0.04, -0.045), (0.056, -0.03), (0.06, 0), (0.056, 0.03), (0.04, 0.045), (0.034, 0.06), (0, 0.06)], m, n=40, rot=rot)
    for z in (-0.034, 0.034, -0.07):
        ring(0, z, 0, 0.042 if abs(z) > 0.05 else 0.056, 0.004, studio.iron, rot=rot, n=32)
    for k in range(spokes):
        a = tau * k / spokes
        with group((0, 0, 0), rot=(0, a, 0)):
            lathe(0, 0, 0.05, [(0.016, 0), (0.0145, 0.05), (0.011, r * 0.45), (0.0135, r - 0.1)], m, n=12)


def baggage_wagon(l=2.5, w=1.05, deck=0.78, name="BAGGAGE"):
    """A depot baggage wagon, long side to -Y: a slatted deck between
    raised end racks, a sill of heavy oak, spoked wheels (the front pair
    smaller) on iron axles, springs, and a pull tongue folded up."""
    mark("furniture", w=l, d=w, h=deck + 0.7)
    green, red = F.enamel_green, F.enamel_red
    # Deck boards across, on two long sills and four cross-bearers.
    for sy in (-1, 1):
        box(0, sy * (w / 2 - 0.05), deck - 0.085, l, 0.075, 0.11, green, 0.006)
        for sx in (-1, 1):
            box(sx * (l * 0.25 + 0.09), sy * (w / 2 - 0.0105), deck - 0.085, l / 2 - 0.29, 0.006, 0.012, F.banner_gold, 0)
    for x in (-l * 0.42, -l * 0.15, l * 0.15, l * 0.42):
        box(x, 0, deck - 0.09, 0.07, w - 0.16, 0.08, green, 0.004)
    n = 17
    for i in range(n):
        box(-l / 2 + (i + 0.5) * l / n, 0, deck - 0.013, l / n - 0.008, w, 0.026, F.wagon_deck, 0.004)
    # End racks: stakes, rails and an iron hoop.
    for sx in (-1, 1):
        x = sx * (l / 2 - 0.04)
        for y in (-w * 0.44, -w * 0.15, w * 0.15, w * 0.44):
            box(x, y, deck + 0.33, 0.035, 0.05, 0.68, green, 0.005)
            ball(x + sx * 0.019, y, deck + 0.08, 0.004, 0.009, 0.009, studio.iron, n=10)
        for z in (0.16, 0.38, 0.62):
            box(x - sx * 0.028, 0, deck + z, 0.022, w - 0.04, 0.07, green, 0.005)
    # Gear: fifth wheel, axles, springs, wheels.
    for x, r in ((-l * 0.3, 0.38), (l * 0.32, 0.28)):
        bar((x, -w / 2 + 0.02, r), (x, w / 2 - 0.02, r), 0.02, studio.iron, n=16)
        box(x, 0, r + 0.03, 0.09, w - 0.36, 0.07, green, 0.006)
        gap = deck - 0.14 - (r + 0.065)
        for sy in (-1, 1):
            y = sy * (w / 2 - 0.23)
            for k in range(4):
                h = 0.012
                half = 0.3 - k * 0.055
                pts = [(x + half * t, y, r + 0.075 + k * h + min(gap, 0.1) * t * t * (half / 0.3)) for t in (-1, -0.7, -0.35, 0, 0.35, 0.7, 1)]
                strap(pts, 0.05, studio.iron, 0.009)
            box(x, y, r + 0.07 + gap / 2, 0.06, 0.05, max(0.03, gap - 0.05), green, 0.004)
            with group((x, sy * (w / 2 + 0.03), r), rot=(0, 0.2 * sy, 0) if sy < 0 else (0, 0.35, pi)):
                cart_wheel(r, 0.045, 12, red)
    cyl(l * 0.32, 0, deck - 0.165, 0.2, 0.02, studio.iron, n=40)
    # The tongue, folded upright against the front rack.
    x = l / 2 + 0.09
    bar((x - 0.03, 0, 0.32), (x + 0.015, 0, 1.32), 0.021, oak, n=16)
    bar((x + 0.013, -0.17, 1.31), (x + 0.013, 0.17, 1.31), 0.0165, studio.iron, n=16)
    box(x - 0.05, 0, 0.32, 0.12, 0.06, 0.05, studio.iron, 0.004)
    with group((0, -(w / 2 - 0.0124), deck - 0.085)):
        studio.text(name, 0, -0.0022, -0.0, 0.066, F.banner_gold, "Serif-Bold", spacing=1.4)


def rock(r, seed=1, m=None, squash=0.8, n=10, rough=0.28):
    """One broken lump of rock about r across its half, sitting on z = 0."""
    rnd = Random(seed)
    m = m or F.ore
    planes = []
    for _ in range(11):
        a, b = rnd.uniform(0, tau), rnd.uniform(-1, 1)
        s = (1 - b * b) ** 0.5
        planes.append(((s * cos(a), s * sin(a), b), rnd.uniform(1 - rough, 1.0)))
    rows, rings = [], n
    low = 0
    for j in range(rings + 1):
        t = -pi / 2 + pi * j / rings
        row = []
        for i in range(2 * n):
            a = tau * i / (2 * n)
            d = (cos(t) * cos(a), cos(t) * sin(a), sin(t))
            k = 1.15
            for (px, py, pz), h in planes:
                dot = d[0] * px + d[1] * py + d[2] * pz
                if dot > 1e-3:
                    k = min(k, h / dot)
            k *= 1 + rnd.uniform(-0.012, 0.012) * (0 < j < rings)
            row.append((d[0] * r * k, d[1] * r * k, d[2] * r * k * squash))
        rows.append(row)
        low = min(low, min(p[2] for p in row))
    rows = [[(x, y, z - low) for x, y, z in row] for row in rows]
    rows[0], rows[-1] = [rows[0][0]] * (2 * n), [rows[-1][0]] * (2 * n)
    return grid(rows, m, closed=True)


def ore_heap(w, d, h, seed=3, m=None, lumps=46):
    """A heap of ore filling a box w x d, crowned to height h: a smooth
    core with broken lumps bedded in it."""
    m = m or F.ore
    rnd = Random(seed)
    top = lambda x, y: h * max(0.0, 1 - (abs(2 * x / w) ** 2.2 + abs(2 * y / d) ** 2.2) * 0.62)
    nx, ny = 22, 14
    rows = [[(-w / 2 + w * i / nx, -d / 2 + d * j / ny, top(-w / 2 + w * i / nx, -d / 2 + d * j / ny) * 0.92 + rnd.uniform(-0.008, 0.008)) for i in range(nx + 1)] for j in range(ny + 1)]
    grid(rows, m)
    for k in range(lumps):
        x, y = rnd.uniform(-0.47, 0.47) * w, rnd.uniform(-0.46, 0.46) * d
        r = rnd.uniform(0.022, 0.062) * min(1, d / 0.6)
        with group((x, y, top(x, y) * 0.92 - r * 0.45), rot=(rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), rnd.uniform(0, tau))):
            rock(r, seed * 100 + k, F.ore_dark if rnd.random() < 0.3 else m, n=6)


def mine_car(l=1.45, w=0.82, h=0.98, track=2.3):
    """A steel mine car heaped with ore on a short length of track, long
    side to -Y: a riveted tub flaring to its lip, a wooden underframe,
    flanged wheels, link couplings and a brake lever. mark('furniture')."""
    mark("furniture", w=track, d=1.05, h=h + 0.18)
    gauge = 0.6
    # Track: ties, rails on plates with spikes.
    for i in range(5):
        x = -track / 2 + (i + 0.5) * track / 5
        box(x, 0, 0.035, 0.16, 1.0, 0.07, F.tie_wood, 0.008)
        for sy in (-1, 1):
            y = sy * gauge / 2
            box(x, y, 0.074, 0.12, 0.11, 0.008, studio.iron, 0.001)
            for d in (-1, 1):
                box(x + 0.03 * d, y + d * 0.04, 0.083, 0.016, 0.022, 0.014, studio.iron, 0.002)
    for sy in (-1, 1):
        y = sy * gauge / 2
        prof = [(-0.036, 0.078), (0.036, 0.078), (0.036, 0.084), (0.006, 0.09), (0.006, 0.12), (0.018, 0.126), (0.018, 0.138), (0.012, 0.142), (-0.012, 0.142), (-0.018, 0.138), (-0.018, 0.126), (-0.006, 0.12), (-0.006, 0.09), (-0.036, 0.084)]
        rows = [[(x, y + a, z) for a, z in prof] for x in (-track / 2, track / 2)]
        grid(rows, F.rail_steel, closed=True)
        for x, flip in ((-track / 2, -1), (track / 2, 1)):
            mesh(F.rail_steel.name, [(x, y + a, z) for a, z in prof], [tuple(range(len(prof)))[::flip]], F.rail_steel)
    # Wheels and axles.
    r = 0.155
    zc = 0.142 + r
    rot = (pi / 2, 0, 0)
    for x in (-l * 0.26, l * 0.26):
        bar((x, -gauge / 2 - 0.09, zc), (x, gauge / 2 + 0.09, zc), 0.022, studio.iron, n=16)
        for sy in (-1, 1):
            with group((x, sy * gauge / 2, zc), rot=(0, 0, 0 if sy < 0 else pi)):
                lathe(0, 0, 0, [(0, -0.05), (0.036, -0.05), (0.042, -0.03), (0.05, -0.012), (0.11, -0.006), (0.128, -0.026), (r, -0.028), (r, 0.03), (r + 0.024, 0.034), (r + 0.024, 0.046), (0, 0.046)], F.worn_steel, n=56, rot=rot)
                for k in range(5):
                    a = tau * k / 5
                    with group((0, 0, 0), rot=(0, a, 0)):
                        box(0, -0.018, 0.078, 0.024, 0.018, 0.085, F.worn_steel, 0.004)
    # Underframe.
    zf = zc + 0.06
    for sy in (-1, 1):
        box(0, sy * 0.2, zf + 0.04, l + 0.1, 0.09, 0.1, F.tie_wood, 0.008)
        for x in (-l * 0.26, l * 0.26):
            box(x, sy * 0.2, zc + 0.012, 0.1, 0.1, 0.09, studio.iron, 0.006)
    for sx in (-1, 1):
        box(sx * (l / 2 + 0.03), 0, zf + 0.04, 0.07, 0.56, 0.12, F.tie_wood, 0.008)
        box(sx * (l / 2 + 0.07), 0, zf + 0.04, 0.012, 0.16, 0.14, studio.iron, 0.003)
        ring(sx * (l / 2 + 0.115), 0, zf + 0.04, 0.036, 0.0095, studio.iron, rot=(pi / 2, 0, 0), n=28)
        ring(sx * (l / 2 + 0.165), 0, zf + 0.025, 0.036, 0.0095, studio.iron, rot=(0, 0.35 * sx, 0), n=28)
    # The tub: four flared plates, a rolled lip, straps and rivets.
    z0, z1 = zf + 0.09, h
    g = 0.075
    a = [(-l / 2 + g, -w / 2 + g), (l / 2 - g, -w / 2 + g), (l / 2 - g, w / 2 - g), (-l / 2 + g, w / 2 - g)]
    b = [(-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2)]
    steel = F.tub_steel
    n = 10
    for k in range(4):
        (x0, y0), (x1, y1) = a[k], a[(k + 1) % 4]
        (u0, v0), (u1, v1) = b[k], b[(k + 1) % 4]
        rows = []
        for j in range(5):
            t = j / 4
            rows.append([((x0 + (x1 - x0) * i / n) * (1 - t) + (u0 + (u1 - u0) * i / n) * t, (y0 + (y1 - y0) * i / n) * (1 - t) + (v0 + (v1 - v0) * i / n) * t, z0 + (z1 - z0) * t) for i in range(n + 1)])
        grid(rows, steel)
        grid([[(x * 0.975, y * 0.965, z) for x, y, z in row] for row in rows][::-1], F.ore_dark)
    box(0, 0, z0 - 0.004, l - 2 * g, w - 2 * g, 0.012, steel, 0.002)
    for sy in (-1, 1):
        box(0, sy * (w / 2 + 0.006), z1 - 0.02, l + 0.05, 0.022, 0.05, studio.iron, 0.005)
        for x in (-l * 0.36, 0, l * 0.36):
            with group((x * 0.97, sy * (w / 2 - g / 2 + 0.006), (z0 + z1) / 2), rot=(-sy * atan2(g, z1 - z0), 0, 0)):
                box(0, 0, 0, 0.06, 0.012, hypot(g, z1 - z0) - 0.03, studio.iron, 0.002)
                for q in range(5):
                    ball(0, sy * 0.0075, -0.19 + q * 0.095, 0.0095, 0.006, 0.0095, studio.iron, n=12)
    for sx in (-1, 1):
        box(sx * (l / 2 + 0.006), 0, z1 - 0.02, 0.022, w, 0.05, studio.iron, 0.005)
        for y in (-w * 0.3, w * 0.3):
            with group((sx * (l / 2 - g / 2 + 0.006), y * 0.92, (z0 + z1) / 2), rot=(0, sx * atan2(g, z1 - z0), 0)):
                box(0, 0, 0, 0.012, 0.06, hypot(g, z1 - z0) - 0.03, studio.iron, 0.002)
                for q in range(5):
                    ball(sx * 0.0075, 0, -0.19 + q * 0.095, 0.006, 0.0095, 0.0095, studio.iron, n=12)
    # A number painted on the side, and a brake lever.
    with group((-l * 0.18, -w / 2 + g * 0.42, z0 + (z1 - z0) * 0.55), rot=(atan2(g, z1 - z0), 0, 0)):
        studio.text("47", 0, -0.004, 0, 0.2, F.enamel_white, "Sans-Bold")
    bar((l * 0.3, -gauge / 2 - 0.13, zc), (l * 0.47, -gauge / 2 - 0.2, z1 - 0.12), 0.013, studio.iron)
    bar((l * 0.47, -gauge / 2 - 0.2, z1 - 0.13), (l * 0.5, -gauge / 2 - 0.212, z1 + 0.03), 0.018, F.tie_wood)
    with group((0, 0, z1 - 0.07)):
        ore_heap(l - 0.07, w - 0.07, 0.24)


def carbide_lamp():
    """A miner's brass carbide cap lamp, standing on its base: a water
    chamber over a carbide cup, a polished reflector and its burner."""
    lathe(0, 0, 0, [(0, 0), (0.019, 0), (0.0205, 0.003), (0.0205, 0.034), (0.022, 0.036), (0.022, 0.041), (0.0205, 0.043), (0.021, 0.062), (0.016, 0.071), (0.006, 0.075), (0.006, 0.083), (0, 0.084)], brass, n=40)
    ring(0, 0, 0.02, 0.0208, 0.0009, brass, n=32)
    lathe(0, -0.021, 0.052, [(0.004, 0.0), (0.012, 0.004), (0.024, 0.013), (0.034, 0.027), (0.0355, 0.0275), (0.0355, 0.0265), (0.0245, 0.0115), (0.012, 0.002), (0.004, -0.001)], F.trade_silver, n=48, rot=(pi / 2, 0, 0))
    lathe(0, -0.021, 0.052, [(0, 0.016), (0.003, 0.015), (0.0035, 0.0), (0, 0)], F.enamel_white, n=16, rot=(pi / 2, 0, 0))
    strap([(-0.012, 0.0205, 0.012), (-0.012, 0.034, 0.02), (-0.012, 0.034, 0.05), (-0.012, 0.0205, 0.058)], 0.012, F.worn_steel, 0.0015, up=(0, 1, 0))
    box(0.0, 0.0, 0.0835, 0.024, 0.004, 0.008, brass, 0.001)


def pine_log(r=0.22, l=1.9, seed=1, stamp=""):
    """A peeled-ended sawlog lying along x, resting on z = 0: furrowed
    bark, growth rings at each sawn end, and a mill's log mark struck in
    its near end."""
    rnd = Random(seed)
    n, m = 60, 26
    fur = [rnd.uniform(0, tau) for _ in range(4)]
    rows = []
    for j in range(m + 1):
        x = -l / 2 + l * j / m
        taper = 1 - 0.05 * j / m
        row = []
        for i in range(n):
            a = tau * i / n
            ridge = 0.5 + 0.5 * sin(13 * a + 1.6 * sin(5.0 * x + fur[0]) + fur[1]) * sin(23 * a + 2.0 * sin(3.1 * x + fur[2]) + fur[3])
            k = (r - 0.012) * taper + 0.013 * ridge + 0.003 * rnd.random()
            row.append((x, k * cos(a), r + k * sin(a)))
        rows.append(row)
    grid(rows, F.bark_pine, closed=True)
    for x, s in ((-l / 2, -1), (l / 2, 1)):
        k = 1.0 if s < 0 else 0.95
        prof = [(0, 0.004), (r * k * 0.88, 0.004), (r * k * 0.9, 0.0)]
        lathe(x, 0, r, prof, F.log_end, n=56, rot=(0, s * pi / 2, 0))
        q = 0
        rr = 0.012
        while rr < r * k * 0.87:
            lathe(x + s * 0.0044, 0, r, [(rr, 0), (rr + 0.0016, 0)], F.pine_ring, n=56, rot=(0, s * pi / 2, 0))
            rr += 0.008 + 0.012 * rnd.random() * (1 + q * 0.05)
            q += 1
        # Checks where the end has dried.
        for _ in range(3):
            a = rnd.uniform(0, tau)
            bar((x + s * 0.0045, 0.02 * cos(a), r + 0.02 * sin(a)), (x + s * 0.0045, r * 0.7 * cos(a + 0.05), r + r * 0.7 * sin(a + 0.05)), 0.0013, F.pine_ring, n=6)
        if stamp:
            with group((x + s * 0.0062, 0, r), rot=(0, 0, s * pi / 2)):
                studio.text(stamp, r * 0.28, 0, r * 0.3, 0.085, F.strap, "Sans-Bold")


def log_rack(l=2.0):
    """Three pine sawlogs chained in a pyramid on two bunks, long side to
    -Y. mark('furniture')."""
    mark("furniture", w=l, d=1.05, h=0.98)
    for x in (-l * 0.3, l * 0.3):
        box(x, 0, 0.06, 0.16, 1.05, 0.12, F.tie_wood, 0.01)
        for sy in (-1, 1):
            mesh(F.tie_wood.name, [(x - 0.06, sy * 0.52, 0.12), (x + 0.06, sy * 0.52, 0.12), (x + 0.06, sy * 0.4, 0.12), (x - 0.06, sy * 0.4, 0.12), (x + 0.06, sy * 0.52, 0.24), (x - 0.06, sy * 0.52, 0.24)], [(0, 1, 4, 5), (1, 2, 4), (0, 5, 3), (2, 3, 5, 4), (0, 3, 2, 1)] if sy < 0 else [(5, 4, 1, 0), (4, 2, 1), (3, 5, 0), (4, 5, 3, 2), (1, 2, 3, 0)], F.tie_wood, uv=[(0.6, 0.1), (0.7, 0.1), (0.7, 0.2), (0.6, 0.2), (0.7, 0.3), (0.6, 0.3)])
    for (y, z), r, seed, stamp in (((-0.215, 0.12), 0.212, 4, "M\u25c7L"), ((0.215, 0.12), 0.208, 8, "B-W"), ((0.0, 0.12 + 0.368), 0.205, 12, "X3")):
        with group((0.03 * (seed - 8) / 4, y, z)):
            pine_log(r, l - 0.1, seed, stamp)
    # A chain over the pile, links alternating.
    path = _curve([(-0.38, -0.47, 0.13), (-0.38, -0.43, 0.36), (-0.38, -0.2, 0.68), (-0.38, 0.0, 0.905), (-0.38, 0.2, 0.68), (-0.38, 0.43, 0.36), (-0.38, 0.47, 0.13)], 44)
    for k, (p, q) in enumerate(zip(path, path[1:])):
        c = tuple((p[i] + q[i]) / 2 for i in range(3))
        a = atan2(q[2] - p[2], q[1] - p[1])
        with group(c, rot=(a, 0, 0)):
            with group((0, 0, 0), rot=(0, (k % 2) * pi / 2, 0)):
                tube([(0.011 * cos(t * tau / 12), 0.024 * sin(t * tau / 12), 0) for t in range(12)], 0.0042, studio.iron, closed=True)


def crosscut_saw(l=1.75):
    """A two-man crosscut saw hung flat on a +Y wall at y = 0, centred: a
    bellied blade with cutters and rakers, and a turned grip at each end."""
    n = 150
    top, low = [], []
    for i in range(n + 1):
        t = -1 + 2 * i / n
        x = t * l / 2
        back = 0.055 - 0.028 * t * t
        belly = -0.075 + 0.075 * t * t
        k = i % 6
        tooth = (0.0, 0.017, 0.0, 0.017, 0.0, 0.011)[k]
        top.append((x, -0.03, back))
        low.append((x, -0.03, belly - tooth))
    grid([[(x, -0.0315, z) for x, _, z in low], [(x, -0.0315, z) for x, _, z in top], [(x, -0.0285, z) for x, _, z in top], [(x, -0.0285, z) for x, _, z in low]], F.worn_steel, closed=False)
    for sx in (-1, 1):
        x = sx * (l / 2 - 0.02)
        lathe(x, -0.03, -0.09, [(0, 0), (0.013, 0.004), (0.017, 0.04), (0.0145, 0.09), (0.018, 0.16), (0.0155, 0.27), (0.019, 0.31), (0, 0.32)], F.pine_wood, n=24)
        lathe(x, -0.03, 0.0, [(0.0185, -0.02), (0.0205, -0.018), (0.0205, 0.028), (0.0185, 0.03)], studio.iron, n=24)
        bar((sx * l * 0.3, 0, -0.005), (sx * l * 0.3, -0.045, 0.0), 0.007, studio.iron)


def flour_barrel(r=0.24, h=0.72, brand=("MILL CITY", "BEST PATENT", "196 LBS.")):
    """A flour barrel, brand to -Y: bellied staves, hickory hoops, a
    sunk head, and the mill's brand lettered on the side."""
    mark("furniture", w=2 * r + 0.04, d=2 * r + 0.04, h=h)
    n, m = 20, 10
    bulge = lambda t: r * (0.9 + 0.1 * sin(pi * t) ** 0.8)
    for k in range(n):
        a0, a1 = tau * k / n + 0.006, tau * (k + 1) / n - 0.006
        rows = []
        for j in range(m + 1):
            t = j / m
            R = bulge(t)
            rows.append([(R * cos(a0 + (a1 - a0) * i / 3), R * sin(a0 + (a1 - a0) * i / 3), h * t) for i in range(4)])
        grid(rows, F.barrel_oak, uv=[(0.52 + 0.45 * j / m, 0.02 + ((k * 7) % 19) * 0.024 + 0.006 * i) for j in range(m + 1) for i in range(4)])
    lathe(0, 0, 0, [(r * 0.905, 0), (r * 0.905, h), (r * 0.86, h), (r * 0.86, h - 0.025), (0, h - 0.025)], F.barrel_oak, n=48)
    for t in (0.035, 0.1, 0.27, 0.73, 0.9, 0.965):
        R = bulge(t)
        lathe(0, 0, h * t, [(R + 0.001, -0.016), (R + 0.006, -0.014), (R + 0.006, 0.014), (R + 0.001, 0.016)], F.willow, n=48)
    for i, line in enumerate(brand):
        size = (0.066, 0.045, 0.05)[i]
        R = bulge(0.5) + 0.0022
        zz = h * 0.6 - i * 0.075
        # Letter by letter round the staves.
        total = width(line, size, "Serif-Bold") * 1.08
        x = -total / 2
        for ch in line:
            cw = width(ch, size, "Serif-Bold") * 1.08 if ch != " " else size * 0.3
            a = -pi / 2 + (x + cw / 2) / R
            if ch != " ":
                with group((R * cos(a), R * sin(a), zz), rot=(0, 0, a + pi / 2)):
                    studio.text(ch, 0, 0, 0, size, F.band_3 if i != 1 else studio.ink, "Serif-Bold")
            x += cw


def flour_sack(w=0.34, d=0.2, h=0.52, brand="FLOUR", m=None):
    """A stuffed cotton flour sack standing up, its mouth sewn shut with
    two ears, printed on the -Y side."""
    m = m or F.burlap
    pillow(w, d, h, m, square=0.42, flat=0.5, sag=0.35, puff=0.0)
    for sx in (-1, 1):
        pillow_at = (sx * w * 0.33, 0, h - 0.03)
        with group(pillow_at, rot=(0, sx * 0.5, 0)):
            pillow(0.05, 0.04, 0.075, m, square=0.8, flat=0.8, n=16, rings=8)
    pts = [(-w * 0.3 + w * 0.6 * i / 16, 0.006 * (-1) ** i, h + 0.003) for i in range(17)]
    tube(pts, 0.0024, F.rope_hemp)
    y = -d / 2 - 0.004
    ring(0, y + 0.001, h * 0.5, 0.098, 0.0024, F.band_3, rot=(pi / 2, 0, 0), n=48)
    studio.text(brand, 0, y - 0.0012, h * 0.5, 0.062, F.band_3, "Serif-Bold")
    studio.text("98 LBS.", 0, y - 0.0012, h * 0.5 - 0.05, 0.03, studio.ink, "Serif-Bold")
