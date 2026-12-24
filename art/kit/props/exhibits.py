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
from math import atan2, cos, dist, hypot, pi, sin, tan, tau
from random import Random

import studio
import bmesh  # noqa: I001 (importable once studio has loaded bpy)
from studio import aged, ball, bar, box, brass, bronze, cyl, ebony, group, item, light, linen, mark, mesh, oak, ring, tube

from props import finishes as F
from props import museum
from props.museum import trim



def lathe(x, y, z, profile, m, **kw):
    """studio.lathe, its profile turned round if it was drawn from the top
    down, so every turned face looks outward (upward, for a flat disc)."""
    volume = sum((a[0] + b[0]) ** 2 * (b[1] - a[1]) for a, b in zip(profile, profile[1:]))
    if volume < 0 or (volume == 0 and profile[0][0] < profile[-1][0]):
        profile = profile[::-1]
    return studio.lathe(x, y, z, list(profile), m, **kw)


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
    With `fit`, the type grows (to 0.124) or shrinks (to 0.044) until the
    board stands about that tall, so a row of boards lines up; what's left
    over goes to the leading. Returns the height; `measure=True` only works
    it out."""
    if fit:
        lo, hi = 0.044, 0.124
        tall = lambda s: board(w, title, body, kicker, band, top, s, max(title_size, s * 1.5), note, field, True)
        for _ in range(12):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if tall(mid) <= fit else (lo, mid)
        size = lo
        title_size = max(title_size, size * 1.5)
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
        leading = min(1.72, 1.36 + max(0, short) / rows / (size * 0.78))
        step = size * 0.78 * leading
    h = bh + 0.075 + len(heads) * title_size * 0.78 * 1.12 + 0.03 + size * 0.3 + sum(step if line else step * 0.5 for line in lines) + (0.03 + len(notes) * size * 0.62 * 0.78 * 1.4 if notes else 0) + margin * 0.75
    if measure:
        return h
    if fit and h < fit:
        # A last few centimetres go under the text, so the row lines up.
        h = min(fit, h + 0.3)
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
    z -= 0.012 + size * 0.3
    z -= setting(lines, x, y, z, size, "Serif-Regular", leading=leading)
    if notes:
        setting(notes, x, y, z - 0.015, size * 0.62, "Sans-Regular", leading=1.4)
    return h


def caption(w, title, body="", credit="", top=1.42, size=0.04, title_size=0.05, drop=0.022):
    """A small printed card under a picture on a +Y wall face: title, a
    line or two, and the picture's credit, left-aligned. Returns its
    height."""
    # Clear of the frame's own shadow.
    top -= drop
    margin = 0.035
    room = w - 2 * margin
    heads = wrap(title, room, title_size, "Serif-Bold")
    lines = wrap(body, room, size, "Serif-Regular") if body else []
    credits = wrap(credit, room, size * 0.68, "Sans-Regular") if credit else []
    h = 2 * margin * 0.85 + (len(heads) * title_size * 1.14 + len(lines) * size * 1.36 + len(credits) * size * 0.68 * 1.4) * 0.78 + (0.012 if credits else 0)
    # The card is only as wide as its longest line.
    w = 2 * margin + max([width(t, title_size, "Serif-Bold") for t in heads] + [width(t, size, "Serif-Regular") for t in lines] + [width(t, size * 0.68, "Sans-Regular") for t in credits])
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
        # Its cast back: a raised rim, two ribs to the bracket, and the
        # screws that hold the card.
        trim(0, 0.0135, 0, w + 0.03, h + 0.03, 0.016, 0.006, aged)
        for sx in (-1, 1):
            box(sx * w * 0.22, 0.0145, 0, 0.012, 0.009, h, aged, 0.002)
            for sz in (-1, 1):
                lathe(sx * (w / 2 - 0.022), 0.011, sz * (h / 2 - 0.022), [(0, 0.004), (0.006, 0.003), (0.0075, 0)], brass, n=16, rot=(-pi / 2, 0, 0))
        box(0, 0.017, -0.055, w * 0.44, 0.008, 0.016, aged, 0.002)
        box(0, -0.0125, 0, w, 0.004, h, F.board_field, 0.001)
        top = h / 2
        box(0, -0.0147, top - 0.011, w, 0.0006, 0.022, band or bronze, 0)
        z = top - 0.044 - title_size * 0.24
        z -= setting(heads, -w / 2 + margin, -0.0149, z, title_size, "Serif-Bold", leading=1.12)
        setting(lines, -w / 2 + margin, -0.0149, z - 0.002, size, "Serif-Regular")


# ---- Rope posts -----------------------------------------------------------------


def ashlar(x, y, w, d, h, seed=4):
    """A small dressed block of limestone, foot at z = 0: its face pitched
    rough inside a drafted margin, as a mason leaves it."""
    rnd = Random(seed)
    box(x, y + 0.004, h / 2, w, d - 0.008, h, F.limestone, 0.003)
    nx, nz = 16, 10
    fy = y - d / 2 + 0.004
    rows = []
    for j in range(nz + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            edge = min(u, 1 - u) * w, min(v, 1 - v) * h
            m = min(edge)
            out = 0.0 if m < 0.001 else 0.0012 if m < 0.011 else 0.004 + rnd.uniform(0, 0.0055)
            row.append((x - w / 2 + 0.003 + (w - 0.006) * u, fy - 0.0008 - out, 0.003 + (h - 0.006) * v))
        rows.append(row)
    grid(rows, F.limestone, smooth=False)


def trowel(blade=0.13, wide=0.082, m=None):
    """A mason's pointing trowel lying flat, heel at the origin, its blade
    running to -Y and its handle to +Y: a forged steel blade a little
    dished, a cranked tang and a turned ash handle with a steel ferrule."""
    m = m or F.worn_steel
    n = 16
    top, foot = [], []
    for j in range(n + 1):
        t = j / n
        half = wide / 2 * (1 - max(0.0, t - 0.1) / 0.9) ** 0.82 if t > 0.1 else wide / 2 * (0.72 + 2.8 * t)
        y = -blade * t
        row = []
        for i in range(9):
            u = -1 + i / 4
            row.append((half * u, y, 0.0022 + 0.0016 * u * u))
        top.append(row)
        foot.append([(x, y, z - 0.0018) for x, y, z in row])
    grid(top, m)
    grid([r[::-1] for r in foot], m)
    tube([(0, -0.03, 0.004), (0, 0.006, 0.0065), (0, 0.02, 0.022), (0, 0.032, 0.03), (0, 0.044, 0.031)], 0.0036, F.worn_steel, bezier=True)
    lathe(0, 0.04, 0.031, [(0, 0), (0.0072, 0), (0.0082, 0.002), (0.0082, 0.014), (0.0072, 0.016), (0, 0.016)], brass, n=28, rot=(-pi / 2, 0, 0))
    lathe(0, 0.055, 0.031, [(0, 0), (0.0078, 0), (0.0115, 0.02), (0.0128, 0.042), (0.0112, 0.064), (0.0092, 0.076), (0.0118, 0.088), (0.0112, 0.096), (0.006, 0.1), (0, 0.1005)], F.pine_wood, n=32, rot=(-pi / 2, 0, 0))


def ribbon_microphone():
    """A 1940s broadcast microphone on a weighted desk stand, front to -Y,
    about 29 cm tall: a six-sided capsule of pierced steel in two halves
    round a plain band, swung in a fork, with its lead."""
    lathe(0, 0, 0, [(0, 0), (0.07, 0), (0.073, 0.005), (0.071, 0.013), (0.045, 0.021), (0.018, 0.028), (0.011, 0.034), (0, 0.034)], F.cart_grey, n=56)
    ring(0, 0, 0.0145, 0.0708, 0.0016, F.worn_steel, n=56)
    cyl(0, 0, 0.066, 0.0082, 0.07, F.worn_steel, n=24)
    lathe(0, 0, 0.094, [(0, 0), (0.012, 0), (0.014, 0.004), (0.014, 0.014), (0.009, 0.02), (0, 0.02)], F.worn_steel, n=28)
    # The fork.
    zc, half = 0.205, 0.078
    tube([(0, 0, 0.112), (-0.03, 0, 0.114), (-0.05, 0, 0.128), (-0.0535, 0, 0.16), (-0.0535, 0, zc)], 0.0042, F.worn_steel, bezier=True)
    tube([(0, 0, 0.112), (0.03, 0, 0.114), (0.05, 0, 0.128), (0.0535, 0, 0.16), (0.0535, 0, zc)], 0.0042, F.worn_steel, bezier=True)
    for sx in (-1, 1):
        lathe(sx * 0.049, 0, zc, [(0, 0), (0.011, 0), (0.0125, 0.003), (0.0125, 0.008), (0.009, 0.011), (0, 0.011)], F.worn_steel, n=28, rot=(0, sx * pi / 2, 0))
    # The capsule: an octagon in plan, longer than it's wide, its ends
    # drawn in, pierced faces of punched steel over dark cloth.
    plan = lambda k, r: (r * cos(tau * (k + 0.5) / 8) * 1.08, r * sin(tau * (k + 0.5) / 8) * 0.86)
    cup = [(-half - 0.004, 0.0), (-half, 0.026), (-half + 0.014, 0.041), (-0.011, 0.044), (0.011, 0.044), (half - 0.014, 0.041), (half, 0.026), (half + 0.004, 0.0)]
    with group((0, 0, zc)):
        for m, a, b, shrink in ((F.slot_dark, 0, 3, 0.0016), (F.slot_dark, 4, 7, 0.0016), (F.worn_steel, 3, 4, -0.0012)):
            for (z0, r0), (z1, r1) in zip(cup[a:b], cup[a + 1 : b + 1]):
                r0, r1 = max(r0 - shrink, 0.0), max(r1 - shrink, 0.0)
                for k in range(8):
                    grid([[(*plan(k + q / 4, r0), z0) for q in range(0, 5, 4)], [(*plan(k + q / 4, r1), z1) for q in range(0, 5, 4)]], m, smooth=False)
        for (z0, r0), (z1, r1) in zip(cup, cup[1:]):
            for k in range(8):
                p, q = (*plan(k, r0), z0), (*plan(k, r1), z1)
                if r0 > 0 or r1 > 0:
                    bar(p, q, 0.0017, F.worn_steel, n=8)
        for z, r in cup[1:-1]:
            for k in range(8):
                bar((*plan(k, r), z), (*plan(k + 1, r), z), 0.0017, F.worn_steel, n=8)
        # The piercing: close rows of slats across each face.
        for s in (-1, 1):
            for i in range(9):
                z = 0.0155 + i * 0.0056
                r = 0.044 - 0.003 * max(0, (z - 0.011) / (half - 0.025))
                for k in range(8):
                    bar((*plan(k, r - 0.0004), s * z), (*plan(k + 1, r - 0.0004), s * z), 0.0013, F.alu, n=6)
        box(0, -0.0365, 0, 0.034, 0.002, 0.012, brass, 0.0008)
    tube([(0.0, 0.066, 0.006), (0.03, 0.1, 0.0045), (0.09, 0.088, 0.0045), (0.13, 0.06, 0.0045)], 0.0035, F.bakelite, bezier=True)


def rope_post(x=0.0, y=0.0):
    """A bronze and brass rope post: a weighted domed foot with a rubber
    foot ring, a fluted collar, a slotted head for the rope's hooks and a
    turned finial."""
    with group((x, y, 0)):
        mark("furniture", w=0.32, d=0.32, h=0.99)
        cyl(0, 0, 0.004, 0.158, 0.008, F.black_plastic, n=48)
        lathe(0, 0, 0.008, [(0, 0), (0.16, 0), (0.162, 0.006), (0.158, 0.014), (0.13, 0.024), (0.085, 0.036), (0.05, 0.052), (0.034, 0.075), (0.03, 0.1), (0, 0.1)], bronze, n=64)
        cyl(0, 0, 0.5, 0.0245, 0.82, bronze, n=32)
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


def grid(rows, m, name=None, closed=False, uv=None, smooth=True):
    """A smooth sheet through rows of points (all rows one length);
    `closed` joins each row's end to its start."""
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    if uv is None and m in studio.woods:
        # The wood swatch's quadrant, its grain along the longer way.
        J = max(1, len(rows) - 1)
        if J > n:
            uv = [(0.52 + 0.46 * j / J, 0.03 + 0.1 * i / max(1, n - 1)) for j in range(J + 1) for i in range(n)]
        else:
            uv = [(0.52 + 0.46 * i / max(1, n - 1), 0.03 + min(0.12, 0.42 / J) * j) for j in range(len(rows)) for i in range(n)]
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n if closed else n - 1):
            k = (i + 1) % n
            faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return mesh(name or m.name, verts, faces, m, smooth, uv)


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


def tufted_pads(w, d, h, m=None):
    """A bench's leather seat on z = 0, w by d and h high: a row of stuffed
    pads about half a metre long, each pulled down by four buttons."""
    m = m or F.bench_leather
    n = max(3, round(w / 0.52))
    for i in range(n):
        with group((-w / 2 + (i + 0.5) * w / n, 0, 0)):
            _tufted_pad(w / n - 0.004, d, h, m)


def _tufted_pad(w, d, h, m, roll=0.024, crown=0.007, pull=0.01):
    """One stuffed pad: a crowned top drawn in at four buttons, rounded
    over at the edges and corners, on upright sides that bulge a little."""
    buttons = [(sx * w * 0.23, sy * d * 0.2) for sx in (-1, 1) for sy in (-1, 1)]

    def line(size):
        """Stations across: fine over the rolled edges, 2 cm between."""
        half = size / 2 - roll
        edge = [half + roll * sin(k * pi / 12) for k in range(1, 7)]
        n = max(4, round(2 * half / 0.02))
        return [-e for e in edge[::-1]] + [-half + 2 * half * i / n for i in range(n + 1)] + edge

    def place(x, y):
        # The corner's square of stations, bent onto a quarter disc.
        ex, ey = max(0.0, abs(x) - w / 2 + roll) / roll, max(0.0, abs(y) - d / 2 + roll) / roll
        qx, qy = ex * (1 - ey * ey / 2) ** 0.5, ey * (1 - ex * ex / 2) ** 0.5
        px = x if ex == 0 else (w / 2 - roll + qx * roll) * (1 if x > 0 else -1)
        py = y if ey == 0 else (d / 2 - roll + qy * roll) * (1 if y > 0 else -1)
        z = h - crown - roll * (1 - max(0.0, 1 - qx * qx - qy * qy) ** 0.5)
        swell = (1 - (2 * x / w) ** 2) * (1 - (2 * y / d) ** 2)
        z += crown * swell
        for bx, by in buttons:
            rr = (x - bx) ** 2 + (y - by) ** 2
            z -= pull * (0.65 * 2.718 ** (-rr / 0.0009) + 0.35 * 2.718 ** (-rr / 0.006))
        return px, py, z

    xs, ys = line(w), line(d)
    rows = [[place(x, y) for x in xs] for y in ys]
    grid(rows, m)
    rim = rows[0] + [r[-1] for r in rows[1:]] + rows[-1][-2::-1] + [r[0] for r in rows[-2:0:-1]]
    sides = []
    for t in (0.0, 0.2, 0.5, 0.8, 1.0):
        out = 1 + 0.004 * sin(pi * t) - 0.006 * max(0.0, 0.2 - t) / 0.2
        sides.append([(x * out, y * out, z * t) for x, y, z in rim])
    grid(sides, m, closed=True)
    for bx, by in buttons:
        ball(bx, by, place(bx, by)[2] + 0.001, 0.0105, 0.0105, 0.0045, m, n=14)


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
        rows.append([tuple(l), tuple(r), tuple(r + o * t), tuple(l + o * t)])
    return grid(rows, m, closed=True)


# ---- 1862 and the Civil War ----------------------------------------------------------


def listening_bench(w=2.6, d=0.5, h=0.46, drawer="bench-drawer", handsets=5):
    """An oak bench for listening, seat toward -Y: a buttoned leather pad
    on a panelled box, a shallow drawer in its front (its own item, so the
    game can slide it), and at each end and between seats a bronze post
    holding a handset on a coiled lead. mark('seat')."""
    mark("seat", free=True)
    box(0, 0.01, 0.05, w - 0.1, d - 0.12, 0.1, ebony, 0.004)
    # The box, its front built round a dark opening for the drawer.
    half, lo, hi = 0.3125, 0.172, 0.308
    if drawer:
        for sx in (-1, 1):
            box(sx * (w / 2 + half) / 2, 0, 0.23, w / 2 - half, d, 0.28, oak, 0.004)
        for a, b in ((0.09, lo), (hi, 0.37)):
            box(0, 0, (a + b) / 2, 2 * half, d, b - a, oak, 0.002)
        box(0, d / 2 - 0.05, (lo + hi) / 2, 2 * half, 0.1, hi - lo, oak, 0)
        trim(0, d / 2 + 0.001, 0.23, w - 0.08, 0.2, 0.012, 0.01, ebony)
        # A panel either side of the drawer.
        for sx in (-1, 1):
            trim(sx * ((w / 2 - 0.04) + half + 0.04) / 2, -d / 2 - 0.001, 0.23, w / 2 - half - 0.08, 0.2, 0.012, 0.01, ebony)
    else:
        box(0, 0, 0.23, w, d, 0.28, oak, 0.006)
        for sy in (-1, 1):
            trim(0, sy * (d / 2 + 0.001), 0.23, w - 0.08, 0.2, 0.012, 0.01, ebony)
    box(0, 0, 0.382, w + 0.05, d + 0.04, 0.03, oak, 0.008)
    with group((0, 0, 0.394)):
        tufted_pads(w, d - 0.02, 0.093)
    if drawer:
        with item(drawer):
            y = -d / 2 - 0.006
            box(0, y, 0.24, 0.62, 0.02, 0.13, oak, 0.003)
            trim(0, y - 0.011, 0.24, 0.6, 0.11, 0.008, 0.006, ebony)
            for sx in (-1, 1):
                ring(sx * 0.17, y - 0.021, 0.226, 0.024, 0.0042, brass, rot=(pi / 2 - 0.2, 0, 0), n=24)
                lathe(sx * 0.17, y - 0.01, 0.248, [(0, 0), (0.021, 0), (0.02, 0.003), (0.012, 0.005), (0.009, 0.01), (0, 0.011)], brass, n=28, rot=(pi / 2, 0, 0))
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
    # The maker's vent hole in its brass eyelet, and the ring of brass
    # tacks round it that also holds the shell's seam.
    with group((0, 0, h / 2), rot=(0, 0, -pi / 2 - 0.16)):
        lathe(r - 0.001, 0, 0, [(0.0155, 0), (0.0155, 0.003), (0.011, 0.0042), (0.0068, 0.0032), (0.0068, 0.001)], brass, n=32, rot=(0, pi / 2, 0))
        lathe(r - 0.001, 0, 0, [(0.007, 0.0016), (0, 0.0016)], F.slot_dark, n=20, rot=(0, pi / 2, 0))
        for k in range(16):
            a = tau * k / 16
            dy = 0.036 * cos(a)
            ball((r * r - dy * dy) ** 0.5, dy, 0.036 * sin(a), 0.0028, 0.0034, 0.0034, brass, n=10)
        for sz in (-1, 1):
            for k in range(4):
                ball(r, 0, sz * (0.052 + 0.0165 * k), 0.0028, 0.0034, 0.0034, brass, n=10)
    lathe(0, 0, h - 0.004, [(0, 0.0), (r * 0.6, 0.0004), (r - 0.012, 0), (r - 0.004, 0.0015), (r - 0.004, -0.01)], F.drumhead, n=72)
    n = 10
    R = r + 0.016
    for k in range(n):
        a0, a1, a2 = (tau * (k + d) / n for d in (0, 0.5, 1))
        lo, hi = 0.036, h - 0.036
        foot = (R * cos(a1), R * sin(a1), lo)
        tube([(R * cos(a0), R * sin(a0), hi), ((r + 0.006) * cos((a0 + a1) / 2), (r + 0.006) * sin((a0 + a1) / 2), h / 2), foot], 0.0036, F.rope_hemp, bezier=True)
        tube([foot, ((r + 0.006) * cos((a1 + a2) / 2), (r + 0.006) * sin((a1 + a2) / 2), h / 2), (R * cos(a2), R * sin(a2), hi)], 0.0036, F.rope_hemp, bezier=True)
        # A leather ear slid part way down each V, wrapped round both ropes.
        with group((cos(a1), sin(a1), 0), rot=(0, 0, a1 + pi / 2)):
            rows = []
            for z in (0.066, 0.078, 0.092, 0.106, 0.118):
                t = (z - lo) / (h / 2 - lo)
                off = R - 0.01 * t ** 0.75 - 1
                half = R * pi / n * (z - lo) / (hi - lo) + 0.0062
                rows.append([(half * _power(cos(tau * q / 20), 0.55), -off - 0.0056 * _power(sin(tau * q / 20), 0.8), z) for q in range(20)][::-1])
            grid(rows, F.strap, closed=True)
            grid([[(x * 0.8, y + (-(R - 1) - y) * 0.2, z) for x, y, z in row] for row in rows][::-1], F.strap, closed=True)
    for s, yaw in ((-1, 0.35), (1, -0.25)):
        with group((0.02 * s, 0.03 * s, h + 0.008 + 0.004 * (s + 1)), rot=(0, pi / 2, yaw)):
            lathe(0, 0, -0.2, [(0, 0), (0.0095, 0.004), (0.0098, 0.02), (0.008, 0.25), (0.0045, 0.37), (0.0045, 0.378), (0.0075, 0.386), (0.0075, 0.395), (0, 0.404)], F.pine_wood, n=16)


def forage_cap():
    """A Union forage cap, visor toward -Y, on z = 0: a cloth band, a soft
    navy crown that has slumped forward over it in folds, its flat round
    top sunk inside a welt, a leather visor and a chin strap on brass
    buttons."""
    n, steps = 72, 16
    m = F.wool_navy

    def at(t, k, inset=0.0):
        a = tau * k / n
        front = max(0.0, -sin(a))
        r = 0.093 - 0.026 * t ** 1.5 + 0.0035 * sin(pi * min(1, t * 1.6)) - inset
        # Where the front has sunk the cloth lies in soft folds across it,
        # and creases run down from the welt all round.
        r += 0.0052 * front * sin(3.0 * pi * t + 0.4) * min(1, 5 * t) * (1 - t) ** 0.4
        r += (0.0016 * sin(5 * a + 1.1) + 0.0011 * sin(11 * a + 0.3)) * 4 * t * (1 - 0.7 * t)
        rise = 0.028 + t * (0.0575 + 0.0305 * sin(a)) - 0.004 * front * sin(2 * pi * t)
        return (r * cos(a), r * 1.13 * sin(a) - 0.05 * t ** 1.25, rise)

    rows = [[(0.0935 * cos(tau * k / n), 0.0935 * 1.13 * sin(tau * k / n), z) for k in range(n)] for z in (0.0, 0.014, 0.0275)]
    rows += [[at(j / steps, k) for k in range(n)] for j in range(steps + 1)]
    # The top: over the welt, then a disc a little sunk.
    for inset, drop in ((0.0035, 0.0028), (0.007, 0.0042), (0.022, 0.0048), (0.042, 0.0045), (0.0605, 0.004)):
        rows.append([(x, y, z - drop) for x, y, z in (at(1.0, k, inset) for k in range(n))])
    rows.append([tuple(sum(p[i] for p in rows[-1]) / n for i in range(3))] * n)
    grid(rows, m, closed=True)
    tube([at(1.0, k) for k in range(n)], 0.0021, m, closed=True)
    tube([(0.0942 * cos(tau * k / n), 0.0942 * 1.13 * sin(tau * k / n), 0.0278) for k in range(n)], 0.0013, m, closed=True)
    # The visor: a crescent of black leather dipping forward.
    outer, inner = [], []
    for k in range(17):
        a = pi + pi * k / 16
        inner.append((0.094 * cos(a), 0.104 * sin(a), 0.006))
        reach = sin(a - pi)
        outer.append((0.097 * cos(a), 0.104 * sin(a) - 0.052 * reach**0.8, 0.006 - 0.02 * reach))
    mid = [tuple((p[i] + q[i]) / 2 + (0.003 if i == 2 else 0) for i in range(3)) for p, q in zip(inner, outer)]
    under = [(x, y, z - 0.0025) for x, y, z in outer]
    grid([inner, mid, outer], F.visor_leather)
    grid([under, [(x, y, z - 0.0026) for x, y, z in mid], [(x, y, z - 0.0025) for x, y, z in inner]], F.visor_leather)
    grid([outer, under], F.visor_leather)
    tube([(x, y - 0.0004, z - 0.0012) for x, y, z in outer], 0.0019, F.strap)
    strap([(0.0965 * cos(pi + pi * k / 16), 0.108 * sin(pi + pi * k / 16) - 0.001, 0.017) for k in range(17)], 0.012, F.strap, 0.002, up=(0, 0, 1))
    for sx in (-1, 1):
        lathe(sx * 0.0965, -0.004, 0.017, [(0, 0.004), (0.004, 0.0035), (0.0062, 0.0015), (0.0062, 0)], brass, n=20, rot=(0, sx * pi / 2, 0))


def canteen(r=0.095, t=0.055):
    """A soldier's canteen lying on its back: two tin halves pressed in
    rings and sewn into a grey wool cover, a pewter spout with a corked
    stopper, and its cotton sling."""
    prof = [(0, 0.002), (r * 0.6, 0.001), (r * 0.92, 0.012), (r, t * 0.42), (r, t * 0.58)]
    for q in range(25):
        u = 1 - (q + 0.5) / 25
        prof.append((r * 0.985 * u, t * 0.58 + (t * 0.42) * (1 - u ** 3.2) ** 0.75 + 0.0011 * cos(u * 5 * tau) * min(1, 6 * (1 - u))))
    lathe(0, 0, 0, prof + [(0, t)], F.wool_sky, n=56)
    ring(0, 0, t / 2, r + 0.0006, 0.0022, F.wool_sky, n=56)
    # The seam's stitches round the rim.
    for k in range(44):
        a = tau * k / 44
        ball((r + 0.0024) * cos(a), (r + 0.0024) * sin(a), t / 2, 0.0011, 0.0011, 0.0036, F.canvas_khaki, n=6)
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
    sq, flat, puff = 0.22, 0.5, 0.006
    pillow(w, h, d, F.canvas_brown, square=sq, flat=flat, sag=0.2, puff=puff)

    def over(x, y):
        """The bag's own surface at (x, y), for what lies on it."""
        X, Y = min(1, abs(2 * x / w)), min(1, abs(2 * y / h))
        r = min(1.0, (X ** (2 / sq) + Y ** (2 / sq)) ** (sq / 2))
        zz = 0.5 + 0.5 * max(0.0, 1 - r ** (2 / flat)) ** (flat / 2)
        return zz * d + puff * (1 - X * X) * (1 - Y * Y) * max(0.0, zz - 0.5) * 2

    # The flap: a sheet over the lower two thirds, rounded at its corners.
    rows = []
    for j in range(11):
        v = j / 10
        y = h / 2 - 0.012 - v * h * 0.74
        half = (w / 2 - 0.004) * (1 if v < 0.72 else (1 - ((v - 0.72) / 0.28) ** 2 * 0.24))
        rows.append([(x, y, over(x, y) + 0.0035 + 0.0012 * sin(9 * x / w + 5 * v)) for x in (half * (-1 + 2 * i / 24) for i in range(25))])
    grid(rows[::-1], F.canvas_brown)
    for row in (rows[-1],):
        tube([(x, y, z + 0.0004) for x, y, z in row], 0.0016, F.strap)
    strap([(0, y, over(0, y) + (0.0062 if y > -h * 0.25 else 0.0045)) for y in (-h * 0.06, -h * 0.15, -h * 0.24, -h * 0.3, -h * 0.36, -h * 0.41, -h * 0.45)], 0.018, F.strap, 0.0022)
    with group((0, -h * 0.18, over(0, -h * 0.18) + 0.0085)):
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
            studio.text(line, -w / 2 + 0.012, d / 2 - 0.016 - i * d / (len(lines) + 1.4), 0.0062, d / (len(lines) + 1.4) * 1.02, F.iron_gall, hand, rot=(0, 0, 0), align="LEFT")


def _star(cx, cz, r, y, m):
    """A sewn star facing -Y. `y` is its depth, or a function of x that
    gives it, so the star lies on the folds of its cloth."""
    at = y if callable(y) else lambda x: y
    ring = lambda q: [(cx + q * (r if k % 2 == 0 else r * 0.4) * sin(k * pi / 5), cz + q * (r if k % 2 == 0 else r * 0.4) * cos(k * pi / 5)) for k in range(10)]
    verts = [(x, at(x), z) for x, z in [(cx, cz), *ring(0.5), *ring(1.0)]]
    faces = [(0, 1 + (k + 1) % 10, 1 + k) for k in range(10)]
    faces += [(1 + k, 1 + (k + 1) % 10, 11 + (k + 1) % 10, 11 + k) for k in range(10)]
    mesh(m.name, verts, faces, m)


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
            # The top seven stripes are sewn to the blue field's edge.
            end, start = w / 2 - worn[i * 8 + j], -w / 2 + (canton_w - 0.004 if i < 7 else 0)
            rows.append([(start + (end - start) * k / cols, -0.004 - fold(start + (end - start) * k / cols), z) for k in range(cols + 1)])
        grid(rows[::-1], faded[i % 2])
    rows = [[(-w / 2 + canton_w * k / 40, -0.0058 - fold(-w / 2 + canton_w * k / 40), h / 2 - canton_h * t) for k in range(41)] for t in (0.0, 0.5, 1.0)]
    grid(rows[::-1], F.flag_faded_blue)
    # Thirty-four stars: seven rows of five less one.
    count = 0
    for r in range(7):
        for c in range(5):
            if count >= 34:
                break
            x = -w / 2 + canton_w * (c + 0.5) / 5
            z = h / 2 - canton_h * (r + 0.5) / 7
            _star(x, z, 0.024, lambda a: -0.0078 - fold(a), F.flag_faded_white)
            count += 1
    zt = h / 2 - 8.5 * h / n
    # Painted on, so it throws no shadow on the silk (MARKS).
    with item(museum.MARKS):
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
    box(0, -d / 2 - 0.02, z + h / 2 + 0.075, w + 0.2, d + 0.04, 0.03, oak, 0.008)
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
        # An enamelled number in a brass rim.
        lathe(x, -0.04, zc - sh / 2 - 0.062, [(0.0225, 0.0045), (0.0225, 0.0065), (0.0255, 0.0065), (0.0275, 0.003), (0.0275, 0)], brass, n=36, rot=(pi / 2, 0, 0))
        lathe(x, -0.04, zc - sh / 2 - 0.062, [(0, 0.005), (0.023, 0.005)][::-1], F.board_field, n=36, rot=(pi / 2, 0, 0))
        studio.text(str(i + 1), x, -0.0456, zc - sh / 2 - 0.0625, 0.034, studio.ink, "Serif-Bold")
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
    n = 24

    def arc(k, r=0.0):
        a = pi * k / n
        return (-(d / 2 + r) * cos(a), body + (rise + r) * sin(a) ** 0.92 if 0 < k < n else body)

    # In short lengths, so the curve takes smooth vertex light instead of a
    # light chart to each flat strip.
    rows = [[(-x, *arc(k)) for k in range(n + 1)] for x in columns(-w / 2, w / 2, (-w * 0.34, 0, w * 0.34), 0.05, 0.12)]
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
        grid([a, b, e, c, a], F.pine_wood)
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
    # In cells clear of the plinth, the straps and the lid, or the dark at
    # those edges would run right across each board.
    for k in range(4):
        lo, hi, hi2, lo2 = v[k], v[(k + 1) % 4], v[(k + 1) % 4 + 4], v[k + 4]
        side = columns(0, 1, () if k % 2 else (0.14, 0.86), 0.035, 0.07)
        rows = []
        for t in (0, 0.035, 0.1, 0.22, 0.36, 0.5, 0.64, 0.78, 0.89, 0.96, 1):
            rows.append([tuple((lo[q] + (hi[q] - lo[q]) * c) * (1 - t) + (lo2[q] + (hi2[q] - lo2[q]) * c) * t for q in range(3)) for c in side])
        grid(rows, paint)
    mesh(paint.name, v[4:], [(0, 1, 2, 3)], paint)
    W, D = w + 0.06, d + 0.06
    n = 22
    rise = (h - body - 0.02) if lid == "dome" else 0.03
    prof = lambda k, r=0.0: (-(D / 2 + r) * cos(pi * k / n), body + 0.022 + (rise + r) * sin(pi * k / n) ** 0.75)
    box(0, 0, body + 0.011, W, D, 0.02, paint, 0.003)
    # In short lengths, for smooth vertex light round the curve.
    grid([[(-x, *prof(k)) for k in range(n + 1)] for x in columns(-W / 2, W / 2, (-w * 0.36, 0, w * 0.36), 0.045, 0.12)], paint)
    for x, flip in ((-W / 2, 1), (W / 2, -1)):
        mesh(paint.name, [(x, *prof(k)) for k in range(n + 1)], [tuple(range(n + 1))[::flip]], paint)
    # Iron bands: three over the lid, running down the front in leaves.
    for x in (-w * 0.36, 0, w * 0.36):
        grid([[(x + sx * 0.02, *prof(k, 0.002)) for k in range(n + 1)] for sx in (1, -1)], studio.iron)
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
    # The lock: a bright steel plate on an iron one, its keyhole, and the
    # lid's hasp hooked down over it.
    with group((0, -d / 2 - 0.0125, body * 0.66), rot=(0.05, 0, 0)):
        lathe(0, 0, 0, [(0, 0.003), (0.055, 0.003), (0.06, 0)], studio.iron, n=40, rot=(pi / 2, 0, 0))
        lathe(0, -0.003, 0, [(0, 0.003), (0.041, 0.003), (0.045, 0)], F.worn_steel, n=40, rot=(pi / 2, 0, 0))
        for k in range(4):
            a = pi / 4 + k * pi / 2
            ball(0.05 * cos(a), -0.0032, 0.05 * sin(a), 0.0048, 0.0026, 0.0048, F.worn_steel, n=10)
        lathe(0, -0.006, -0.006, [(0, 0.0006), (0.0075, 0.0006)], F.slot_dark, n=20, rot=(pi / 2, 0, 0))
        box(0, -0.0063, -0.0205, 0.0062, 0.0006, 0.02, F.slot_dark, 0)
        # Hasp and staple.
        box(0, -0.0085, 0.062, 0.03, 0.005, 0.082, studio.iron, 0.002)
        ring(0, -0.012, 0.03, 0.0085, 0.0028, studio.iron, rot=(0, pi / 2, 0), n=20)
    if name:
        with group((0, -d / 2 - 0.0085, body * 0.43), rot=(0.05, 0, 0)):
            # Paint, so it throws no shade on the front it lies on.
            with studio.item(museum.MARKS):
                studio.text(name, 0, -0.0012, 0, 0.066, F.banner_gold, "Serif-Bold", spacing=1.12)
                studio.text(year, 0, -0.0012, -0.06, 0.044, F.banner_gold, "Serif-Bold", spacing=1.2)


def _knot(x, y, z, r, rot=(0, 0, 0)):
    """An overhand knot pulled tight in rope of radius r, about 5 r across."""
    pts = []
    for i in range(42):
        a = tau * i / 42
        k = r * 0.86
        pts.append((k * (sin(a) + 1.55 * sin(2 * a)), k * (cos(a) - 1.55 * cos(2 * a)), -k * 0.95 * sin(3 * a)))
    with group((x, y, z), rot=rot):
        tube(pts, r * 0.86, F.rope_hemp, closed=True)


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
            _knot(sx * (w / 2 + 0.028), sy * d * 0.2, h * 0.7, 0.0085, (0, pi / 2, 0.6 * sy))
        for y in (-d * 0.4, -d * 0.12, d * 0.12, d * 0.4):
            ball(sx * (w / 2 + 0.002), y, h + 0.0185, 0.004, 0.004, 0.0015, studio.iron, n=8)
    for x in (-w * 0.26, w * 0.26):
        r = 0.0075
        loop = [(x, -d / 2 - r, 0.01), (x, -d / 2 - r, h + 0.012), (x, -d / 2 + 0.006, h + 0.018 + r), (x, d / 2 - 0.006, h + 0.018 + r), (x, d / 2 + r, h + 0.012), (x, d / 2 + r, 0.01)]
        tube(loop, r, F.rope_hemp)
        _knot(x, -d / 2 - 0.014, h * 0.78, 0.0085, (pi / 2, 0.5, 0))
        for s, bend in ((-1, 0.012), (1, 0.02)):
            tube([(x + s * 0.008, -d / 2 - 0.014, h * 0.78 - 0.006), (x + s * (0.016 + bend), -d / 2 - 0.013, h * 0.78 - 0.035), (x + s * (0.012 + bend), -d / 2 - 0.007, h * 0.78 - 0.075)], 0.0052, F.rope_hemp, bezier=True)


def gladstone_bag(w=0.52, d=0.24, h=0.33, m=None):
    """A leather travelling bag, front to -Y: soft gusseted sides rising to
    a brass-locked frame, two straps and a rolled handle."""
    m = m or F.tan_leather
    mark("furniture", w=w, d=d, h=h + 0.09)
    # The outline, a squarish oval in even steps, so the leather between
    # the straps has its own light.
    front = [(-0.9 + 1.8 * i / 22) for i in range(22)]
    end = [(-0.878 + 1.756 * i / 8) for i in range(8)]
    oval = [((1 - abs(v) ** 5.26) ** 0.15, v) for v in end] + [(-u, (1 - abs(u) ** 6.67) ** 0.19) for u in front]
    oval += [(-x, -y) for x, y in oval]
    n = len(oval)
    rows = []
    for j in range(15):
        t = j / 14
        z = 0.012 + (h - 0.012) * t
        belly = 1 + 0.05 * sin(pi * min(1, t * 1.3))
        hw = w / 2 * belly * (1 - 0.06 * t**3)
        hd = d / 2 * (1 - 0.72 * t**2.2) * (1 + 0.08 * sin(pi * t))
        row = []
        for u, v in oval:
            a = atan2(v, u)
            x, y = u * hw, v * hd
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
            # The longest leaf on top, the shorter ones nested under it.
            for k in range(4):
                h = 0.0095
                half = 0.3 - k * 0.055
                pts = [(x + half * t, y, r + 0.075 + (3 - k) * h + min(gap, 0.1) * (t * half / 0.3) ** 2) for t in (-1, -0.7, -0.35, 0, 0.35, 0.7, 1)]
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
    # Two iron hounds carry its foot from the front axle.
    for sy in (-1, 1):
        bar((l * 0.32, sy * 0.13, 0.3), (x - 0.07, sy * 0.022, 0.32), 0.012, studio.iron, n=12)
    with group((0, -(w / 2 - 0.0124), deck - 0.085)):
        studio.text(name, 0, -0.0022, -0.0, 0.066, F.banner_gold, "Serif-Bold", spacing=1.4)


def disc(x, y, z, r, m, turn=0.0, uv=(0.55, 0.05, 0.3), n=40):
    """A flat round of timber facing up, its grain running straight across
    (a lathe would bend it into a star)."""
    u0, v0, s = uv
    rows = [[(x + r * f * cos(tau * i / n), y + r * f * sin(tau * i / n), z) for i in range(n)] for f in (1.0, 0.72, 0.4, 0.0)]
    pts = []
    for f in (1.0, 0.72, 0.4, 0.0):
        for i in range(n):
            px, py = f * cos(tau * i / n), f * sin(tau * i / n)
            a, b = px * cos(turn) - py * sin(turn), px * sin(turn) + py * cos(turn)
            pts.append((u0 + s * (a + 1) / 2, v0 + s * (b + 1) / 2))
    return grid(rows, m, closed=True, uv=pts)


def fold(t):
    """0..1..0 for t = 0..1..2: a picture run back and forth has no seam."""
    t %= 2.0
    return 2.0 - t if t > 1 else t


def columns(lo, hi, stops, gap, step):
    """Places from lo to hi, no more than `step` apart and none within `gap`
    of a stop: a plate's vertices kept out from under the straps across it,
    whose dark would spread over the plate between them."""
    edges = sorted({lo, hi} | {s + d for s in stops for d in (-gap, gap) if lo < s + d < hi})
    out = [lo]
    for a, b in zip(edges, edges[1:]):
        parts = 1 if any(abs((a + b) / 2 - s) < 1e-6 for s in stops) else max(1, round((b - a) / step))
        out += [a + (b - a) * k / parts for k in range(1, parts + 1)]
    return out


def broken_rock(r, seed=1, m=None, squash=0.8, faces=20, rough=0.34, worn=0.05, wrap=None):
    """A lump of rock split from the face, about r across its half and
    sitting on z = 0: a block cut by random planes, so every facet is flat
    and meets the next at a crisp edge, `worn` (a share of r) off it.
    `wrap` is (u0, v0, u1, v1, metres), where a photograph of rock lies on
    the finish's picture sheet and how many metres across it is."""
    m = m or F.ore
    rnd = Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.1)
    cuts = [((0, 0, -1), 0.62)]
    for _ in range(faces):
        a, b = rnd.uniform(0, tau), rnd.uniform(-0.85, 1)
        s = (1 - b * b) ** 0.5
        cuts.append(((s * cos(a), s * sin(a), b), rnd.uniform(1 - rough, 1.0)))
    for no, h in cuts:
        out = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=[c * h for c in no], plane_no=no, clear_outer=True)
        edges = [e for e in out["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if len(edges) > 2:
            bmesh.ops.contextual_create(bm, geom=edges)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.02)
    if worn:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=worn, segments=1, affect="EDGES", profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    k = rnd.uniform(1.0, 1.25)
    bmesh.ops.scale(bm, vec=(r * k, r / k ** 0.5, r * squash), verts=bm.verts[:])
    low = min(v.co.z for v in bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, -low), verts=bm.verts[:])
    if wrap:
        # Each facet looks at the picture along its own nearest axis.
        u0, v0, u1, v1, metres = wrap
        tall = metres * (v1 - v0) / (u1 - u0)
        layer = bm.loops.layers.uv.new("UVMap")
        shift = rnd.uniform(0, 2), rnd.uniform(0, 2)
        for f in bm.faces:
            f.normal_update()
            axis = max(range(3), key=lambda q: abs(f.normal[q]))
            i, j = ((1, 2), (0, 2), (0, 1))[axis]
            turn = shift[0] + axis * 0.37 + rnd.uniform(0, 1), shift[1] + axis * 0.61 + rnd.uniform(0, 1)
            for loop in f.loops:
                c = loop.vert.co
                loop[layer].uv = (u0 + (u1 - u0) * fold(c[i] / metres + turn[0]), v0 + (v1 - v0) * fold(c[j] / tall + turn[1]))
    geo = studio.data.meshes.new(m.name)
    bm.to_mesh(geo)
    bm.free()
    geo.materials.append(m)
    return studio.obj(m.name, geo, (0, 0, 0))


def rock(r, seed=1, m=None, squash=0.8, n=10, rough=0.34, wrap=None):
    """One lump of rock about r across its half, sitting on z = 0: water
    worn below a `rough` of 0.3, freshly broken from there."""
    if rough >= 0.3:
        return broken_rock(r, seed, m, squash, 10 + n, rough, 0.05 if r > 0.035 else 0, wrap)
    rnd = Random(seed)
    m = m or F.ore
    planes = []
    for _ in range(19):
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
            k *= 1 + rnd.uniform(-0.022, 0.022) * (0 < j < rings)
            row.append((d[0] * r * k, d[1] * r * k, d[2] * r * k * squash))
        rows.append(row)
        low = min(low, min(p[2] for p in row))
    rows = [[(x, y, z - low) for x, y, z in row] for row in rows]
    rows[0], rows[-1] = [rows[0][0]] * (2 * n), [rows[-1][0]] * (2 * n)
    return grid(rows, m, closed=True, smooth=False)


def ore_heap(w, d, h, seed=3, m=None, lumps=430, dark=None, wrap=None):
    """A heap of ore filling a box w x d, crowned to height h: broken lumps
    of every size bedded close in a dark core. `wrap` as for broken_rock."""
    m, dark = m or F.ore, dark or F.ore_dark
    rnd = Random(seed)
    edge = 0.34 * h

    def top(x, y):
        # A crown that slopes off to just under the lip all round.
        crown = edge + (h - edge) * max(0.0, 1 - (abs(2 * x / w) ** 2.2 + abs(2 * y / d) ** 2.2) * 0.62)
        t = max(0.0, min(1.0, min(w / 2 - abs(x), d / 2 - abs(y)) / 0.15))
        return 0.045 + (crown - 0.045) * (1 - (1 - t) ** 1.6)

    nx, ny = 22, 12
    rows = [[(-w / 2 + w * i / nx, -d / 2 + d * j / ny, top(-w / 2 + w * i / nx, -d / 2 + d * j / ny) * 0.86 + rnd.uniform(-0.014, 0.014) if 0 < i < nx and 0 < j < ny else 0.03) for i in range(nx + 1)] for j in range(ny + 1)]
    uv = None
    if wrap:
        u0, v0, u1, v1, _ = wrap
        uv = [(u0 + (u1 - u0) * fold(i / 6), v0 + (v1 - v0) * fold(j / 6)) for j in range(ny + 1) for i in range(nx + 1)]
    grid(rows, dark, uv=uv)
    # On a jittered grid, so none of the core lies bare; the biggest on top.
    across = round((lumps * w / d) ** 0.5)
    down = round(lumps / across)
    # A row of fines all round the lip first, so no gap shows inside it.
    run = 2 * (w + d)
    for k in range(int(run / 0.034)):
        s = (k + rnd.uniform(-0.3, 0.3)) * 0.034 % run
        r = rnd.uniform(0.013, 0.024)
        q = r * 0.95
        x, y = (s - w / 2, -d / 2 + q) if s < w else (w / 2 - q, s - w - d / 2) if s < w + d else (w * 1.5 + d - s, d / 2 - q) if s < 2 * w + d else (-w / 2 + q, run - s - d / 2)
        x, y = max(-w / 2 + q, min(w / 2 - q, x)), max(-d / 2 + q, min(d / 2 - q, y))
        with group((x, y, 0.036 - r * 0.6 + rnd.uniform(-0.006, 0.01)), rot=(rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(0, tau))):
            rock(r, seed * 1000 + k, dark if rnd.random() < 0.4 else m, n=3, wrap=wrap)
    # A second row of small stuff on the slope just inside the fines.
    for k in range(int(run / 0.04)):
        s = (k + rnd.uniform(-0.4, 0.4)) * 0.04 % run
        r = rnd.uniform(0.017, 0.03)
        q = rnd.uniform(0.045, 0.1)
        x, y = (s - w / 2, -d / 2 + q) if s < w else (w / 2 - q, s - w - d / 2) if s < w + d else (w * 1.5 + d - s, d / 2 - q) if s < 2 * w + d else (-w / 2 + q, run - s - d / 2)
        x, y = max(-w / 2 + q, min(w / 2 - q, x)), max(-d / 2 + q, min(d / 2 - q, y))
        with group((x, y, top(x, y) * 0.9 - r * 0.45), rot=(rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(0, tau))):
            rock(r, seed * 3000 + k, dark if rnd.random() < 0.35 else m, n=3, wrap=wrap)
    for k in range(across * down):
        x = (((k % across) + rnd.uniform(0.1, 0.9)) / across - 0.5) * w * 0.96
        y = (((k // across) + rnd.uniform(0.1, 0.9)) / down - 0.5) * d * 0.96
        r = (0.026 + 0.045 * rnd.random() ** 3) * min(1, d / 0.6)
        # Small stuff packs the edges, held in by the sides.
        rim = min(w / 2 - abs(x), d / 2 - abs(y))
        r = min(r, 0.024 + 0.35 * rim)
        x, y = (max(-q / 2 + r * 1.05, min(q / 2 - r * 1.05, v)) for q, v in ((w, x), (d, y)))
        with group((x, y, top(x, y) * 0.9 - r * 0.5), rot=(rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(0, tau))):
            rock(r, seed * 100 + k, dark if rnd.random() < 0.3 else m, n=3 if r < 0.045 else 8, wrap=wrap)


def mine_car(l=1.45, w=0.82, h=0.98, track=2.3, **ore):
    """A steel mine car heaped with ore on a short length of track, long
    side to -Y: a riveted tub flaring to its lip, a wooden underframe,
    flanged wheels, link couplings and a brake lever. `ore` goes to
    ore_heap. mark('furniture')."""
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
                lathe(0, 0, 0, [(0, -0.05), (0.036, -0.05), (0.042, -0.03), (0.05, -0.012), (0.11, -0.006), (0.128, -0.026), (r, -0.028), (r, 0.03), (r + 0.024, 0.034), (r + 0.024, 0.046), (0, 0.046)], F.worn_steel, n=56, rot=(-pi / 2, 0, 0))
                # Five cast spokes standing off the web, the axle's nut.
                for k in range(5):
                    a = tau * k / 5
                    with group((0, 0, 0), rot=(0, a, 0)):
                        box(0, -0.021, 0.084, 0.03, 0.026, 0.092, F.worn_steel, 0.005)
                        box(0.052, -0.0095, 0.072, 0.03, 0.004, 0.042, F.slot_dark, 0.001)
                lathe(0, 0, 0, [(0, -0.082), (0.02, -0.082), (0.022, -0.078), (0.022, -0.05)], studio.iron, n=6, rot=(-pi / 2, 0, 0))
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
    for k in range(4):
        (x0, y0), (x1, y1) = a[k], a[(k + 1) % 4]
        (u0, v0), (u1, v1) = b[k], b[(k + 1) % 4]
        # Small cells, clear of the straps and the lip, for smooth light.
        across = columns(0, 1, (0.224, 0.776) if k % 2 else (0.151, 0.5, 0.849), 0.05, 0.09)
        rows = []
        for t in (0, 0.1, 0.28, 0.46, 0.64, 0.8, 0.91, 1):
            rows.append([((x0 + (x1 - x0) * c) * (1 - t) + (u0 + (u1 - u0) * c) * t, (y0 + (y1 - y0) * c) * (1 - t) + (v0 + (v1 - v0) * c) * t, z0 + (z1 - z0) * t) for c in across])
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
        with item(museum.MARKS):
            studio.text("47", 0, -0.004, 0, 0.2, F.enamel_white, "Sans-Bold")
    # The brake: a lever pivoted on the frame, its lower arm pressing an
    # iron shoe on the wheel's tread.
    by = -gauge / 2 - 0.115
    px, pz = l * 0.06, zf + 0.02
    box(px, by + 0.03, pz, 0.05, 0.05, 0.05, studio.iron, 0.004)
    lathe(px, by, pz, [(0, 0.012), (0.018, 0.012), (0.018, -0.03), (0, -0.03)], studio.iron, n=20, rot=(pi / 2, 0, 0))
    bar((px - 0.02, by, pz - 0.012), (l * 0.47, by - 0.05, z1 - 0.16), 0.0125, studio.iron)
    bar((l * 0.47, by - 0.05, z1 - 0.16), (l * 0.54, by - 0.058, z1 + 0.02), 0.0125, studio.iron)
    bar((l * 0.52, by - 0.0555, z1 - 0.03), (l * 0.568, by - 0.061, z1 + 0.09), 0.0175, F.tie_wood)
    shoe_x = l * 0.26 - r - 0.017
    bar((px, by, pz - 0.01), (shoe_x, by + 0.05, zc + 0.012), 0.0105, studio.iron)
    box(shoe_x, -gauge / 2, zc + 0.01, 0.028, 0.055, 0.12, studio.iron, 0.006)
    with group((0, 0, z1 - 0.052)):
        ore_heap(l - 0.045, w - 0.045, 0.25, **ore)


def carbide_lamp():
    """A miner's brass carbide cap lamp, standing on its base: a water
    chamber over a carbide cup, a polished reflector and its burner."""
    lathe(0, 0, 0, [(0, 0), (0.019, 0), (0.0205, 0.003), (0.0205, 0.034), (0.022, 0.036), (0.022, 0.041), (0.0205, 0.043), (0.021, 0.062), (0.016, 0.071), (0.006, 0.075), (0.006, 0.083), (0, 0.084)], brass, n=40)
    ring(0, 0, 0.02, 0.0208, 0.0009, brass, n=32)
    lathe(0, -0.021, 0.052, [(0.004, 0.0), (0.012, 0.004), (0.024, 0.013), (0.034, 0.027), (0.0355, 0.0275), (0.0355, 0.0265), (0.0245, 0.0115), (0.012, 0.002), (0.004, -0.001)], F.trade_silver, n=48, rot=(pi / 2, 0, 0))
    lathe(0, -0.021, 0.052, [(0, 0.016), (0.003, 0.015), (0.0035, 0.0), (0, 0)], F.enamel_white, n=16, rot=(pi / 2, 0, 0))
    strap([(-0.012, 0.0205, 0.012), (-0.012, 0.034, 0.02), (-0.012, 0.034, 0.05), (-0.012, 0.0205, 0.058)], 0.012, F.worn_steel, 0.0015, up=(0, 1, 0))
    # The milled grip round the carbide cup, the water valve's arm on top
    # with its knob, and the filler cap beside it.
    for k in range(30):
        a = tau * k / 30
        with group((0.0208 * cos(a), 0.0208 * sin(a), 0.012), rot=(0, 0, a)):
            box(0, 0, 0, 0.0016, 0.0021, 0.014, brass, 0.0004)
    bar((0, 0, 0.0855), (0.017, 0.004, 0.0868), 0.0017, brass, n=10)
    lathe(0.0172, 0.004, 0.0845, [(0, 0), (0.0034, 0), (0.0038, 0.002), (0.0034, 0.0045), (0, 0.005)], brass, n=16)
    with group((-0.0125, 0.0085, 0.0715), rot=(-0.5, -0.45, 0)):
        lathe(0, 0, 0, [(0, 0), (0.0068, 0), (0.0068, 0.003), (0.004, 0.0045), (0, 0.005)], brass, n=20)
    # The sparking wheel on the reflector's rim.
    with group((0.024, -0.047, 0.037), rot=(pi / 2, 0, 0)):
        lathe(0, 0, 0, [(0, 0), (0.0045, 0), (0.0045, 0.003), (0, 0.003)], F.worn_steel, n=14)


def specimen(r, seed=1, m=None, squash=0.78, wrap=None, detail=4, rough=1.0, cuts=11, worn=0.0):
    """One hand specimen of rock about r across its half, on z = 0. With
    `rough` over 0.5 it is freshly broken: flat faces that meet in sharp,
    chipped edges, stepped where a flake came away; `worn` (0 to 1) rubs
    those edges back, for a stone the ice carried. Under 0.5 it is a cobble
    rolled round. `wrap` lays a photograph of rock over it, as for
    broken_rock; `detail` 5 is for a hero piece."""
    from mathutils import Vector, noise

    m = m or F.ore
    rnd = Random(seed)
    broken = rough > 0.5
    planes = []
    tries = 0
    while len(planes) < (cuts if broken else 13):
        a, b = rnd.uniform(0, tau), rnd.uniform(-1, 1)
        s = (1 - b * b) ** 0.5
        no = Vector((s * cos(a), s * sin(a), b))
        tries += 1
        # Breaks spread round the stone, so no side is left a dome.
        if broken and tries < 400 and any(no.dot(q) > 0.62 for q, _ in planes):
            continue
        planes.append((no, rnd.uniform(0.62, 0.9) if broken else rnd.uniform(0.72, 0.98)))
    off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), rnd.uniform(0, 50)))
    long = rnd.uniform(1.05, 1.22)

    def face_of(d):
        """The two cutting planes nearest the surface along d, nearest
        first, as (d.n / h, index)."""
        q = sorted(((d.dot(no) / h, k) for k, (no, h) in enumerate(planes)), reverse=True)
        return q[0], q[1]

    def out(d):
        """How far the surface stands along the unit direction d."""
        if not broken:
            total = sum((d.dot(no) / h) ** 5 for no, h in planes if d.dot(no) > 0)
            k = 1 / max(0.8, total) ** 0.2
            k *= 1 + rough * (0.05 * noise.fractal(d * 2.1 + off, 0.9, 2.1, 4) + 0.017 * noise.noise(d * 15 + off))
            return k
        (q0, k0), (q1, _) = face_of(d)
        k = 1 / max(0.95, q0)
        # Edges rubbed back, by hand's breadth where the ice wore them.
        near = max(0.0, 1 - (q0 - q1) / (0.05 + 0.3 * worn))
        k *= 1 - (0.012 + 0.07 * worn) * near**2
        # Each break its own grain: low swells, and here and there a step
        # where a flake came off.
        own = off + Vector((k0 * 3.7, k0 * 1.9, 0))
        flake = noise.noise(d * 2.6 + own)
        k *= 1 - 0.035 * max(0.0, min(1.0, (flake - 0.12) / 0.03)) - 0.03 * max(0.0, min(1.0, (-flake - 0.24) / 0.03))
        k *= 1 + rough * (0.022 * noise.fractal(d * 3.4 + own, 0.9, 2.1, 4) + 0.011 * noise.noise(d * 13 + own) - 0.012 * max(0.0, 0.16 - abs(noise.noise(d * 5.2 + own))) / 0.16)
        return k

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1.0)
    dirs = [v.co.normalized() for v in bm.verts]
    if broken:
        # Slide the points nearest an edge onto it, so breaks meet in
        # clean lines instead of a zigzag.
        step = 1.15 / 2 ** (detail - 1) * 0.62
        for i, d in enumerate(dirs):
            for _ in range(3):
                (q0, a), (q1, b) = face_of(d)
                across = planes[a][0] / planes[a][1] - planes[b][0] / planes[b][1]
                across -= d * across.dot(d)
                g = across.length
                if g < 1e-5 or (q0 - q1) / g > step:
                    break
                d = (d - across * ((q0 - q1) / g**2)).normalized()
            dirs[i] = d
    base = []
    for v, d in zip(bm.verts, dirs):
        k = out(d) * r
        v.co = Vector((d.x * k * long, d.y * k / long**0.5, d.z * k * squash))
        base.append(v.co.z)
    low = min(base) + r * (0.24 if broken else 0.1) * squash
    for v in bm.verts:
        # Sits on a broad foot, not a point.
        v.co.z = max(v.co.z, low) - low
    if broken and worn < 0.6:
        # Shade each break by itself: part the mesh where the faces meet.
        side = {f: face_of(sum((dirs[v.index] for v in f.verts), Vector()).normalized())[0][1] for f in bm.faces}
        bmesh.ops.split_edges(bm, edges=[e for e in bm.edges if len(e.link_faces) == 2 and side[e.link_faces[0]] != side[e.link_faces[1]]])
    if wrap:
        u0, v0, u1, v1, metres = wrap
        tall = metres * (v1 - v0) / (u1 - u0)
        layer = bm.loops.layers.uv.new("UVMap")
        shift = rnd.uniform(0, 2), rnd.uniform(0, 2)
        for f in bm.faces:
            f.normal_update()
            axis = max(range(3), key=lambda q: abs(f.normal[q]))
            i, j = ((1, 2), (0, 2), (0, 1))[axis]
            for loop in f.loops:
                c = loop.vert.co
                loop[layer].uv = (u0 + (u1 - u0) * fold(c[i] / metres + shift[0] + axis * 0.37), v0 + (v1 - v0) * fold(c[j] / tall + shift[1] + axis * 0.61))
    for f in bm.faces:
        f.smooth = True
    geo = studio.data.meshes.new("Specimen")
    bm.to_mesh(geo)
    bm.free()
    geo.materials.append(m)
    return studio.obj("Specimen", geo, (0, 0, 0))


def specimen_card(title, line="", w=0.16, h=0.052, lean=0.75):
    """A small folded label card standing on z = 0, its face to -Y."""
    with group((0, 0, 0)):
        with group((0, 0.5 * h * cos(lean), 0.5 * h * sin(lean)), rot=(lean, 0, 0)):
            box(0, 0, 0, w, h, 0.0016, F.label_card, 0.0004)
            studio.text(title, 0, h * (0.16 if line else 0), 0.0011, h * 0.33, ebony, "Serif-Bold", rot=(0, 0, 0))
            if line:
                studio.text(line, 0, -h * 0.24, 0.0011, h * 0.25, ebony, "Serif-Regular", rot=(0, 0, 0))


def pellet_dish(r=0.06, seed=4, m=None):
    """A white dish heaped with taconite pellets, each about 12 mm."""
    m = m or F.ore_dark
    rnd = Random(seed)
    lathe(0, 0, 0, [(0, 0), (r * 0.62, 0), (r * 0.66, 0.003), (r * 0.9, 0.012), (r, 0.022), (r * 0.985, 0.0232), (r * 0.88, 0.0145), (r * 0.62, 0.0065), (0, 0.006)], F.enamel_white, n=48)
    placed = []
    for ring_, (z, reach) in enumerate(((0.0125, 0.8), (0.0205, 0.72), (0.0275, 0.42))):
        tries = 0
        while tries < 900:
            tries += 1
            a, q = rnd.uniform(0, tau), r * reach * rnd.random() ** 0.5
            x, y = q * cos(a), q * sin(a)
            zz = z + (0.0035 if ring_ == 0 else 0) * (q / r) ** 2
            if all((x - X) ** 2 + (y - Y) ** 2 + (zz - Z) ** 2 > 0.0106**2 for X, Y, Z in placed):
                placed.append((x, y, zz))
                s = rnd.uniform(0.0053, 0.0064)
                ball(x, y, zz, s, s * rnd.uniform(0.9, 1.0), s * rnd.uniform(0.86, 1.0), m, n=12)


def quill(a, b, w=0.021, m=None):
    """A goose quill from its cut nib at `a` to its tip at `b`: a bare
    barrel, then a vane curving over, split in places, wide on one side."""
    from mathutils import Vector

    m = m or linen
    a, b = Vector(a), Vector(b)
    along = b - a
    side = along.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(along).normalized()
    L = along.length

    def spine(t):
        return a + along * t + up * (0.085 * L * sin(pi * t) * (0.4 + t))

    tube([tuple(spine(t)) for t in (0, 0.02, 0.06, 0.15, 0.3, 0.5, 0.7, 0.85, 0.95)], 0.0013, linen)
    bar(tuple(a), tuple(spine(0.035)), 0.0011, studio.black, n=8)
    for s, wide in ((-1, 1.0), (1, 0.62)):
        rows = []
        n = 30
        for i in range(n + 1):
            t = 0.27 + 0.73 * i / n
            q = (t - 0.27) / 0.73
            reach = w * wide * (min(1.0, q / 0.16) ** 0.6) * (1 - q**5) ** 0.5
            # Barbs part here and there.
            if i in ((9, 17, 24) if s < 0 else (13, 21)):
                reach *= 0.6
            row = []
            for k in range(4):
                f = k / 3
                # The barbs sweep toward the tip and cup downward.
                p = spine(min(1.0, t + 0.1 * f * (1 - q))) + side * s * reach * f - up * (0.006 * f * f)
                row.append(tuple(p))
            rows.append(row)
        grid(rows if s < 0 else rows[::-1], m)
        grid([[(x, y, z - 0.0006) for x, y, z in row] for row in (rows[::-1] if s < 0 else rows)], m)


def pine_log(r=0.22, l=1.9, seed=1, stamp="", bark=None, wrap=None):
    """A peeled-ended sawlog lying along x, resting on z = 0: furrowed
    bark, growth rings at each sawn end, and a mill's log mark struck in
    its near end. `wrap` is where a photograph of bark, its grain upright,
    lies on `bark`'s picture sheet (u0, v0, u1, v1); the furrows are then
    the picture's and the log is only lumpy."""
    rnd = Random(seed)
    n, m = (56, 20) if wrap else (96, 34)
    fur = [rnd.uniform(0, tau) for _ in range(4)]
    rows = []
    # Limb scars, healed over: each a low swelling on the trunk.
    knots = [(rnd.uniform(-0.42, 0.42) * l, rnd.uniform(0, tau), rnd.uniform(0.011, 0.02)) for _ in range(6)]
    roll, bow = 0.61 * seed, 0.007 * (1 if seed % 8 else -1)
    for j in range(m + 1):
        x = -l / 2 + l * j / m
        taper = 1 - 0.05 * j / m
        lean = bow * sin(pi * j / m)
        row = []
        for i in range(n):
            a = tau * i / n
            # Long plates of bark between deep, wandering furrows.
            wave = sin(17 * a + 1.9 * sin(6.0 * x + fur[0]) + fur[1]) * 0.6 + sin(29 * a + 2.4 * sin(4.1 * x + fur[2]) + fur[3]) * 0.4
            ridge = min(1.0, max(0.0, 0.62 + 1.15 * wave))
            if wrap:
                swell = sin(3 * a + 2.1 * x + fur[0]) + 0.7 * sin(5 * a - 3.4 * x + fur[1])
                k = (r - 0.012) * taper + 0.004 * swell + 0.0035 * rnd.random()
                for kx, ka, kh in knots:
                    da = (a - ka + pi) % tau - pi
                    k += kh * 2.718281828 ** (-((x - kx) ** 2 + (r * da) ** 2) / 0.0042)
            else:
                k = (r - 0.02) * taper + 0.02 * ridge + 0.004 * rnd.random()
            row.append((x, k * cos(a) + lean, r + k * sin(a)))
        rows.append(row)
    uv = None
    if wrap:
        u0, v0, u1, v1 = wrap
        # Round the log and back again, so the bark closes without a seam.
        uv = [(u0 + (u1 - u0) * fold(2 * i / n + roll), v0 + (v1 - v0) * (j / m if seed % 8 else 1 - j / m)) for j in range(m + 1) for i in range(n)]
    grid(rows, bark or F.bark_pine, closed=True, uv=uv)
    for x, s in ((-l / 2, -1), (l / 2, 1)):
        k = 1.0 if s < 0 else 0.95
        # The saw's cut, right through the bark: a rough rim of it round
        # the wood, both faces cut from the bark's own last ring.
        rim = rows[0 if s < 0 else -1]
        heart = 0.965 * min(hypot(y, z - r) for _, y, z in rim)

        def inward(t):
            """t = 1 at the bark's outside, 0 where the wood begins."""
            out = []
            for _, y, z in rim:
                k_ = t + (1 - t) * heart / hypot(y, z - r)
                out.append((x, y * k_, r + (z - r) * k_))
            return out

        wood_ = [[(x, y * t, r + (z - r) * t) for _, y, z in inward(0)] for t in (1, 0.8, 0.55, 0.3, 0.01)]
        for face, m_ in (([inward(1), inward(0.5), inward(0)], F.bark_pine), (wood_, F.log_end)):
            grid(face if s > 0 else face[::-1], m_, closed=True)
        q = 0
        rr = 0.012
        while rr < r * k * 0.8:
            lathe(x + s * 0.0004, 0, r, [(rr, 0), (rr + 0.0016, 0)], F.pine_ring, n=56, rot=(0, s * pi / 2, 0))
            rr += 0.008 + 0.012 * rnd.random() * (1 + q * 0.05)
            q += 1
        # Checks where the end has dried.
        for _ in range(3):
            a = rnd.uniform(0, tau)
            bar((x, 0.02 * cos(a), r + 0.02 * sin(a)), (x, r * 0.7 * cos(a + 0.05), r + r * 0.7 * sin(a + 0.05)), 0.0013, F.pine_ring, n=6)
        if stamp:
            with group((x + s * 0.0016, 0, r), rot=(0, 0, s * pi / 2)):
                studio.text(stamp, r * 0.28, 0, r * 0.3, 0.085, F.strap, "Sans-Bold")


def log_rack(l=2.0, bark=None, wrap=None):
    """Three pine sawlogs chained in a pyramid on two bunks, long side to
    -Y. mark('furniture')."""
    mark("furniture", w=l, d=1.05, h=0.98)
    for x in (-l * 0.3, l * 0.3):
        box(x, 0, 0.06, 0.16, 1.05, 0.12, F.tie_wood, 0.01)
        for sy in (-1, 1):
            mesh(F.tie_wood.name, [(x - 0.06, sy * 0.52, 0.12), (x + 0.06, sy * 0.52, 0.12), (x + 0.06, sy * 0.4, 0.12), (x - 0.06, sy * 0.4, 0.12), (x + 0.06, sy * 0.52, 0.24), (x - 0.06, sy * 0.52, 0.24)], [(0, 1, 4, 5), (1, 2, 4), (0, 5, 3), (2, 3, 5, 4), (0, 3, 2, 1)] if sy < 0 else [(5, 4, 1, 0), (4, 2, 1), (3, 5, 0), (4, 5, 3, 2), (1, 2, 3, 0)], F.tie_wood, uv=[(0.6, 0.1), (0.7, 0.1), (0.7, 0.2), (0.6, 0.2), (0.7, 0.3), (0.6, 0.3)])
    for (y, z), r, seed, stamp in (((-0.215, 0.12), 0.212, 4, "M+L"), ((0.215, 0.12), 0.208, 8, "B-W"), ((0.0, 0.12 + 0.368), 0.205, 12, "X3")):
        with group((0.03 * (seed - 8) / 4, y, z)):
            pine_log(r, l - 0.1, seed, stamp, bark, wrap)
    # A binding chain drawn taut over the pile, ringed to the bunk's side.
    x = -l * 0.3 + 0.11
    piles = ((-0.215, 0.332, 0.212), (0.215, 0.328, 0.208), (0.0, 0.693, 0.205))
    lift = 0.0135
    around = [(cy + (r + lift) * cos(tau * i / 180), cz + (r + lift) * sin(tau * i / 180)) for cy, cz, r in piles for i in range(180)]
    _chain([(x, y, z) for y, z in _taut((-0.43, 0.075), (0.43, 0.075), around)])
    for sy in (-1, 1):
        ring(x - 0.004, sy * 0.43, 0.062, 0.024, 0.0065, studio.iron, rot=(0, pi / 2, 0), n=28)
        lathe(x - 0.031, sy * 0.43, 0.082, [(0.02, 0), (0.02, 0.004), (0.012, 0.009), (0, 0.01)], studio.iron, n=20, rot=(0, pi / 2, 0))
        bar((x - 0.03, sy * 0.43, 0.084), (x - 0.002, sy * 0.43, 0.084), 0.0062, studio.iron)


def _taut(p, q, around):
    """A line pulled tight from p over a set of points to q, all in one
    plane as (across, height): their convex hull's upper side."""
    pts = sorted(set([p, q, *[a for a in around if a[1] >= min(p[1], q[1])]]))
    hull = []
    for c in pts:
        while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (c[1] - hull[-2][1]) - (hull[-1][1] - hull[-2][1]) * (c[0] - hull[-2][0]) >= 0:
            hull.pop()
        hull.append(c)
    # The hull's ends may bulge past p and q: follow it down to them.
    return [p, *[h for h in hull if h not in (p, q)], q]


def _chain(path, m=None, half=0.031, wide=0.0155, wire=0.0052):
    """A forged chain along a path of points, its links turned a quarter
    each and threaded through one another."""
    m = m or studio.iron
    pitch = 2 * (half - wire)
    seg = [dist(a, b) for a, b in zip(path, path[1:])]
    total = sum(seg)
    count = round(total / pitch)
    step = total / count

    def at(s):
        for (a, b), d in zip(zip(path, path[1:]), seg):
            if s <= d or b is path[-1]:
                t = min(1.0, s / d)
                return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
            s -= d

    straight = half - wide
    loop = [(wide * cos(a), straight + wide * sin(a)) for a in [pi * i / 6 for i in range(7)]]
    loop += [(-u, -v) for u, v in loop]
    for k in range(count):
        p, q = at(k * step), at((k + 1) * step)
        c = tuple((p[i] + q[i]) / 2 for i in range(3))
        a = atan2(q[2] - p[2], q[1] - p[1])
        with group(c, rot=(a, 0, 0)):
            with group((0, 0, 0), rot=(0, (k % 2) * pi / 2, 0)):
                tube([(u, v, 0) for u, v in loop], wire, m, closed=True)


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
    lathe(0, 0, 0, [(r * 0.905, 0), (r * 0.905, h), (r * 0.86, h), (r * 0.86, h - 0.025), (r * 0.3, h - 0.025)], F.barrel_oak, n=48)
    disc(0, 0, h - 0.0245, r * 0.862, F.barrel_oak, turn=0.4)
    for k in (-1, 0, 1):
        box(k * r * 0.42, 0, h - 0.0242, 0.0025, 1.7 * r * (1 - 0.1 * abs(k)), 0.0006, F.slot_dark, 0, rot=(0, 0, 0))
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


def flour_sack(w=0.34, d=0.2, h=0.52, brand="FLOUR", m=None, seed=1):
    """A stuffed cotton flour sack standing up, slumped a little on its
    foot: soft folds run in from its corners, its mouth is folded flat and
    sewn across with string, and it is printed on the -Y side."""
    m = m or F.burlap
    rnd = Random(seed)
    p = [rnd.uniform(0, tau) for _ in range(5)]
    n, rings, full = 72, 26, h - 0.035
    lean, tilt = rnd.uniform(0.045, 0.06), rnd.choice((-1, 1)) * rnd.uniform(0.018, 0.026)

    def slumped(x, y, z):
        """The top third lolls back and one ear of the seam sits low."""
        t = max(0.0, z / h - 0.52) / 0.48
        return (x + tilt * 0.5 * t * t, y + lean * t * t, z - tilt * (x / (w / 2)) * t * t - 0.35 * lean * t**3)

    rows = []
    for j in range(rings + 1):
        v = j / rings
        # Its girth from the foot up: full low down, drawn in to the seam.
        swell = _power(sin(pi * min(1.0, 0.07 + v * 0.62)), 0.5)
        flat = max(0.0, (v - 0.62) / 0.38) ** 1.7
        foot = min(1.0, v / 0.09) ** 0.5
        row = []
        for i in range(n):
            a = tau * i / n
            cx, sy = _power(cos(a), 0.4), _power(sin(a), 0.4 + 0.5 * flat)
            x = cx * w / 2 * (0.9 + 0.1 * swell) * (0.55 + 0.45 * foot)
            y = sy * (d / 2 * swell * (1 - flat) + 0.0035 * flat) * (0.5 + 0.5 * foot)
            # Folds: fanning down from the seam's corners, and a slump low down.
            side = abs(cx) ** 2
            fan = sin(9 * (v + 0.5 * abs(cx)) * 2.2 + p[0] + (p[1] if x > 0 else 0)) * side * max(0.0, v - 0.45) * 0.016
            slump = sin(v * 34 + 2.2 * sin(a + p[2]) + p[3]) * 0.0042 * max(0.0, 1 - abs(v - 0.2) / 0.2)
            dent = 0.004 * sin(3 * a + p[4]) * sin(v * 7 + p[1]) * (1 - flat)
            k = 1 + (fan + slump + dent) / (0.5 * d) * (1 - 0.7 * flat)
            row.append(slumped(x * (1 + 0.25 * (k - 1)), y * k + 0.003 * sin(x * 60 + p[0]) * flat, v * full))
        rows.append(row)
    grid(rows, m, closed=True)
    grid([[(q[0] * 0.02, q[1] * 0.02, 0.0) for q in rows[0]], rows[0]], m, closed=True)
    # The mouth: a double hem, rippled by the stitching, ears at its ends.
    hem = []
    for j, (z, t) in enumerate(((full - 0.004, 0.004), (full + 0.012, 0.0048), (full + 0.03, 0.0042), (h, 0.0012))):
        loop = []
        for i in range(29):
            x = -w * 0.462 + w * 0.924 * i / 28
            loop.append((x * (1 + 0.012 * j), -t + 0.003 * sin(x * 60 + p[0]) + 0.0016 * sin(x * 150 + j), z + 0.005 * (abs(2 * x / w) ** 6) * j))
        hem.append([slumped(*q) for q in loop + [(x, y + 2 * t, z) for x, y, z in loop[::-1]]])
    grid(hem, m, closed=True)
    for i in range(22):
        x = -w * 0.44 + w * 0.88 * i / 21
        y = 0.003 * sin(x * 60 + p[0])
        bar(slumped(x - 0.005, y - 0.0056, full + 0.017), slumped(x + 0.004, y - 0.0056, full + 0.019), 0.0013, F.rope_hemp, n=6)
    y = -d * 0.468 - 0.003
    ring(0, y + 0.002, h * 0.42, 0.098, 0.0024, F.band_3, rot=(pi / 2, 0, 0), n=48)
    studio.text(brand, 0, y - 0.0012, h * 0.42, 0.062, F.band_3, "Serif-Bold")
    studio.text("98 LBS.", 0, y - 0.0012, h * 0.42 - 0.05, 0.03, studio.ink, "Serif-Bold")


def pin_map(w, h, image, z=2.0, lines=(), lamp_item="map-lamp"):
    """A large framed wall map on a +Y wall at y = 0, centred at height z:
    a cork-edged mount in an oak frame, and beside it a brass plate with a
    lamp for each entry of `lines` (each a named item, so the game can
    light it). Returns the map face's y."""
    box(0, -0.012, z, w + 0.1, 0.024, h + 0.1, F.cork, 0.002)
    trim(0, -0.026, z, w + 0.2, h + 0.2, 0.055, 0.055, oak)
    trim(0, -0.03, z, w + 0.09, h + 0.09, 0.014, 0.05, ebony)
    material, uv = image
    studio.plane((0, -0.0255, z), w, h, material, uv)
    # A brass mount holds each corner of the sheet, one screw through it.
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz, leg = sx * (w / 2 + 0.004), z + sz * (h / 2 + 0.004), 0.062
            pts = [(cx, cz), (cx - sx * leg, cz), (cx, cz - sz * leg)]
            verts = [(px, yy, pz) for yy in (-0.0275, -0.0245) for px, pz in pts]
            faces = [(0, 1, 2), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
            mesh("Corner mount", verts, faces if sx * sz > 0 else [f[::-1] for f in faces], brass)
            lathe(cx - sx * 0.018, -0.0274, cz - sz * 0.018, [(0.0055, 0), (0.005, 0.0015), (0, 0.0022)], bronze, n=20, rot=(pi / 2, 0, 0))
    if lines:
        x = w / 2 + 0.29
        ph = 0.2 + 0.19 * len(lines)
        box(x, -0.008, z, 0.3, 0.016, ph, oak, 0.004)
        box(x, -0.0175, z, 0.27, 0.004, ph - 0.03, bronze, 0.001)
        for i, name in enumerate(lines):
            zz = z + ph / 2 - 0.14 - i * 0.19
            lathe(x, -0.019, zz + 0.035, [(0.03, 0), (0.03, 0.006), (0.024, 0.012), (0.021, 0.012), (0.021, 0.0)], brass, n=36, rot=(pi / 2, 0, 0))
            for k, part in enumerate(name.split("\n")):
                studio.text(part, x, -0.0198, zz - 0.022 - k * 0.027, 0.03, F.board_field, "Sans-Bold")
    return -0.0255


def wall_drawer(w=0.74, d=0.25, h=0.23, drawer="wall-drawer", title="MAIL"):
    """A small oak cabinet hung on a +Y wall at y = 0, its foot at z = 0:
    one deep drawer (item `drawer`) with a brass name plate and two ring
    pulls, on a pair of shaped brackets. The drawer slides out toward -Y;
    its baize floor is at z = 0.044, centred on y = -d / 2 - 0.003."""
    mark("furniture", w=w, d=d, h=h)
    box(0, -d / 2, h - 0.011, w + 0.04, d + 0.016, 0.022, oak, 0.005)
    box(0, -d / 2 + 0.002, 0.011, w, d - 0.004, 0.022, oak, 0.004)
    box(0, -0.007, h / 2, w - 0.02, 0.014, h - 0.03, oak, 0.002)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.011), -d / 2 + 0.002, h / 2, 0.022, d - 0.004, h - 0.03, oak, 0.003)
        # Brackets: a quarter-round web under a short rail.
        x = sx * (w / 2 - 0.1)
        rows = []
        for sy in (-1, 1):
            rows.append([(x + sy * 0.013, 0, 0)] + [(x + sy * 0.013, -0.18 * cos(a), -0.15 * sin(a) - 0.002) for a in (i * pi / 16 for i in range(9))])
        n = len(rows[0])
        faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        verts = rows[0] + rows[1]
        # Its grain runs up it, from the swatch's quadrant.
        mesh("Bracket", verts, [f[::-1] for f in faces], oak, uv=[(0.55 + 2.2 * -z_, 0.05 + 1.1 * (-y_) + 0.4 * (x_ - x)) for x_, y_, z_ in verts])
    box(0, -0.014, -0.052, w - 0.24, 0.022, 0.1, oak, 0.003)
    with item(drawer):
        fw, fh = w - 0.05, h - 0.05
        y = -d - 0.004
        box(0, y, h / 2, fw, 0.02, fh, oak, 0.003)
        trim(0, y - 0.011, h / 2, fw - 0.02, fh - 0.02, 0.009, 0.006, ebony)
        box(0, y - 0.012, h / 2 + 0.028, 0.24, 0.004, 0.066, brass, 0.0015)
        studio.text(title, 0, y - 0.0146, h / 2 + 0.028, 0.046, ebony, "Serif-Bold", spacing=1.25)
        for sx in (-1, 1):
            ring(sx * 0.22, y - 0.02, h / 2 - 0.006, 0.02, 0.0032, brass, rot=(pi / 2 - 0.2, 0, 0), n=24)
            lathe(sx * 0.22, y - 0.01, h / 2 + 0.012, [(0, 0), (0.013, 0), (0.012, 0.004), (0, 0.006)], brass, n=20, rot=(pi / 2, 0, 0))
        dd = d - 0.03
        box(0, y + dd / 2 + 0.008, 0.037, fw - 0.02, dd, 0.009, F.pine_wood, 0)
        box(0, y + dd / 2 + 0.008, 0.043, fw - 0.044, dd - 0.02, 0.002, F.drawer_baize, 0)
        for sx in (-1, 1):
            box(sx * (fw / 2 - 0.016), y + dd / 2 + 0.008, 0.085, 0.012, dd, 0.1, F.pine_wood, 0.001)
        box(0, y + dd + 0.002, 0.085, fw - 0.02, 0.012, 0.1, F.pine_wood, 0.001)


def newspaper(w, h, title, motto, dateline, columns, body=0.0125):
    """A newspaper's front page as set type, flat on a +Y wall face at
    y = 0 and centred on the origin: masthead, motto, a ruled dateline and
    its columns (each a list of (heading, text))."""
    box(0, -0.001, 0, w, 0.002, h, F.newsprint, 0)
    y = -0.0024
    top = h / 2
    size = min(0.105, 0.105 * w / 0.6)
    while width(title, size, "Serif-Bold") > w * 0.86:
        size *= 0.97
    studio.text(title, 0, y, top - 0.055, size, None, "Serif-Bold", spacing=1.05)
    studio.text(motto, 0, y, top - 0.106, 0.0185, None, "Serif-Italic")
    for zz, t in ((top - 0.1215, 0.0024), (top - 0.1258, 0.0013), (top - 0.1475, 0.0018)):
        box(0, y + 0.0004, zz, w - 0.05, 0.0004, t, studio.ink, 0)
    studio.text(dateline, 0, y, top - 0.1375, 0.0135, None, "Serif-Bold", spacing=1.1)
    n = len(columns)
    cw = (w - 0.06) / n
    foot = -h / 2 + 0.03
    for c, col in enumerate(columns):
        x = -w / 2 + 0.03 + c * cw + 0.006
        if c:
            box(x - 0.006, y + 0.0004, (top - 0.155 + foot) / 2, 0.0014, 0.0004, top - 0.155 - foot, F.rule_soft, 0)
        z = top - 0.17
        for heading, text in col:
            for line in wrap(heading, cw - 0.012, body * 1.45, "Serif-Bold") if heading else ():
                studio.text(line, x + (cw - 0.012) / 2, y, z, body * 1.45, None, "Serif-Bold")
                z -= body * 1.3
            z -= body * 0.15
            for line in wrap(text, (cw - 0.02) / 1.05, body, "Serif-Regular"):
                if z < foot + body * 0.5:
                    break
                studio.text(line, x, y, z, body, None, "Serif-Regular", align="LEFT")
                z -= body * 0.99
            z -= body * 0.7
            if z > foot + 0.02:
                box(x + (cw - 0.012) / 2, y + 0.0004, z + body * 0.3, cw * 0.3, 0.0004, 0.0016, F.rule_soft, 0)
                z -= body * 0.9


def _courses(p, q, z0, z1, picture, span=0.16, n=10):
    """An upright face of coursed stone from p to q (its front to the right
    of that way), from z0 to z1: a photograph of masonry, (finish, (u0, v0,
    u1, v1)), `span` metres of wall across it."""
    m, (u0, v0, u1, v1) = picture
    L = hypot(q[0] - p[0], q[1] - p[1])
    tall = span * 0.33
    k = max(1, round((z1 - z0) / 0.03))
    rows, uv = [], []
    for j in range(k + 1):
        z = z0 + (z1 - z0) * j / k
        rows.append([(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, z) for i in range(n + 1)])
        uv += [(u0 + (u1 - u0) * fold(L * i / n / span), v0 + (v1 - v0) * fold((z - z0) / tall)) for i in range(n + 1)]
    grid(rows, m, uv=uv, smooth=False)


def _mill_turbine(x, y, z, top):
    """A turbine as the mills had them, about 10 cm across: a brass runner
    of curved buckets between two rings, turning inside a cage of iron
    gates under a domed cover, on a shaft that rises to `top`."""
    iron = studio.iron
    with group((x, y, z)):
        lathe(0, 0, 0, [(0, 0), (0.047, 0), (0.047, 0.004), (0.012, 0.004), (0.01, 0.007), (0, 0.007)], F.worn_steel, n=40)
        # Gates, a set of upright vanes all leaning one way.
        for k in range(16):
            a = tau * k / 16
            if sin(a) < -0.6:
                # Left out in front, to show the runner.
                continue
            with group((0.043 * cos(a), 0.043 * sin(a), 0.0185), rot=(0, 0, a + 0.9)):
                box(0, 0, 0, 0.011, 0.0013, 0.029, F.worn_steel, 0)
        # The runner's buckets.
        for zz in (0.0065, 0.031):
            ring(0, 0, zz, 0.032, 0.0016, brass, n=40, rot=(0, 0, 0))
        for k in range(12):
            a = tau * k / 12
            rows = []
            for j in range(5):
                t = j / 4
                rows.append([((0.011 + 0.021 * i / 4) * cos(a + 0.55 * (i / 4) ** 2 + 0.35 * t), (0.011 + 0.021 * i / 4) * sin(a + 0.55 * (i / 4) ** 2 + 0.35 * t), 0.0065 + 0.0245 * t) for i in range(5)])
            grid(rows, brass)
            grid([[(px * 0.995, py * 0.995, pz) for px, py, pz in row] for row in rows[::-1]], brass)
        lathe(0, 0, 0.033, [(0.005, 0.017), (0.012, 0.016), (0.03, 0.009), (0.046, 0.004), (0.049, 0.004), (0.049, 0), (0.005, 0)][::-1], F.worn_steel, n=40)
        for k in range(8):
            a = tau * (k + 0.5) / 8
            lathe(0.0465 * cos(a), 0.0465 * sin(a), 0.037, [(0, 0), (0.0022, 0), (0.0022, 0.0018), (0, 0.0018)], iron, n=8)
        bar((0, 0, 0.004), (0, 0, top - z), 0.0045, iron)


def mill_model(w=1.18, d=0.4, h=0.56, picture=None):
    """A cutaway model of a Minneapolis flour mill, open to -Y, standing on
    z = 0 about 1.3 x 0.56 m with its ground: limestone walls six floors
    high, each floor named, a turbine in a pit cut open below, line shafts
    and belts, rollers, purifiers, bolting reels and bins above, a mill race
    at one side, a box car of wheat at the other, and the river running by
    in front. `picture` is a photograph of coursed stone for its walls
    (finish, (u0, v0, u1, v1))."""
    stone, trim_m, wood = F.limestone, F.limestone_dark, F.pine_wood
    picture = picture or (stone, (0, 0, 1, 1))
    base = 0.09
    x0, x1 = -w / 2 + 0.16, w / 2 - 0.12
    W, xm = x1 - x0, (x0 + x1) / 2
    y0, y1 = -0.1, d - 0.12
    D, ym = y1 - y0, (y0 + y1) / 2
    floors = 6
    fh = h / (floors + 0.6)
    t = 0.014
    # Back and side walls with windows; the front is cut away in steps.
    holes = []
    for f in range(floors):
        for k in range(9):
            holes.append((x0 + (k + 0.5) * W / 9, base + f * fh + fh * 0.55))
    box(xm, y1, base + h * 0.46, W, t, h * 0.92, stone, 0.001)
    for hx, hz in holes:
        box(hx, y1 - t / 2 - 0.001, hz, 0.034, 0.003, fh * 0.52, F.model_window, 0)
        box(hx, y1 + t / 2 + 0.001, hz, 0.034, 0.003, fh * 0.52, F.slot_dark, 0)
        for s in (-1, 1):
            box(hx, y1 + s * (t / 2 + 0.0024), hz - fh * 0.28, 0.042, 0.005, 0.005, trim_m, 0)
    for x, s in ((x0, -1), (x1, 1)):
        box(x, ym, base + h * 0.46, t, D, h * 0.92, stone, 0.001)
        for f in range(floors):
            for k in range(3):
                yy = y0 + (k + 0.5) * D / 3
                box(x + s * (t / 2 + 0.001), yy, base + f * fh + fh * 0.55, 0.003, 0.034, fh * 0.52, F.slot_dark, 0)
                box(x - s * (t / 2 + 0.001), yy, base + f * fh + fh * 0.55, 0.003, 0.034, fh * 0.52, F.model_window, 0)
    # The roof: a low gable, half of it lifted away to show the top floor.
    zr = base + h * 0.92
    for s, y in ((1, y1 - D * 0.24),):
        with group((xm, y, zr + 0.022), rot=(-0.18, 0, 0)):
            box(0, 0, 0, W + 0.04, D * 0.56, 0.008, F.slate_roof, 0.001)
    box(xm, y1 + 0.004, zr, W + 0.03, 0.03, 0.012, trim_m, 0.001)
    # What carries it: a gable of stone at each end, a ridge beam on posts
    # along the cut, and rafters.
    cut, top_ = y1 - 0.186, zr + 0.0355
    under = lambda y: zr + 0.022 - 0.0042 - (y - (y1 - D * 0.24)) * tan(0.18)
    for x in (x0, x1):
        side = [(y1, zr - 0.002), (cut, zr - 0.002), (cut, under(cut)), (y1, under(y1))]
        verts = [(x + s * t / 2, y, z) for s in (-1, 1) for y, z in side]
        mesh("Mill gable", verts, [(1, 2, 3, 0), (7, 6, 5, 4), (5, 6, 2, 1), (4, 5, 1, 0), (6, 7, 3, 2)], stone, False)
    box(xm, cut + 0.004, under(cut + 0.004) - 0.0065, W - t, 0.009, 0.013, F.barrel_oak, 0.001)
    for k in range(6):
        x = x0 + (k + 0.5) * W / 6
        lo_ = base + 6 * fh
        box(x, cut + 0.004, (lo_ + under(cut + 0.004) - 0.013) / 2, 0.007, 0.007, under(cut + 0.004) - 0.013 - lo_, F.barrel_oak, 0)
    for k in range(13):
        x = x0 + (k + 0.5) * W / 13
        a, b = cut + 0.009, y1 - 0.008
        bar((x, a, under(a) - 0.003), (x, b, under(b) - 0.003), 0.003, F.barrel_oak, n=6)
    # The end walls' courses, outside.
    _courses((x0 - t / 2 - 0.0006, y1), (x0 - t / 2 - 0.0006, y0), base, base + h * 0.92, picture)
    _courses((x1 + t / 2 + 0.0006, y0), (x1 + t / 2 + 0.0006, y1), base, base + h * 0.92, picture)
    # Broken stone edges where the front was cut.
    for x in (x0, x1):
        for k in range(7):
            box(x, y0 + 0.002, base + (k + 0.5) * h * 0.92 / 7, t + 0.004 * (k % 2), 0.008, h * 0.92 / 7 - 0.004, trim_m, 0.001)
    # Floors, posts and beams.
    for f in range(floors + 1):
        z = base + f * fh
        if f:
            box(xm, ym, z - 0.003, W - t, D - t, 0.006, wood, 0)
        if f < floors:
            for k in range(6):
                x = x0 + (k + 0.5) * W / 6
                for y in (y0 + 0.02, ym + 0.04):
                    box(x, y, z + fh / 2, 0.007, 0.007, fh, F.barrel_oak, 0)
        if f:
            for y in (y0 + 0.02, ym + 0.04):
                box(xm, y, z - 0.011, W - t, 0.009, 0.01, F.barrel_oak, 0)
    # What each floor did, on a small plate at the end of its beam.
    for f, name in enumerate(("PACKING", "ROLLERS", "PURIFIERS", "SIFTING REELS", "WHEAT BINS", "DUST COLLECTORS")):
        pw = width(name, 0.0132, "Sans-Bold") * 1.05 + 0.014
        z = base + (f + 1) * fh - 0.0085 if f < floors - 1 else zr - 0.006
        px = x1 - t - 0.004 - pw / 2
        # Proud of the floor's edge, which would hide it from above.
        box(px, y0 - 0.001, z, pw, 0.003, 0.0178, F.label_card, 0.0004)
        studio.text(name, px, y0 - 0.003, z, 0.0132, studio.black, "Sans-Bold")
    # Power: the turbine in its pit under the floor, bevel gears, the line
    # shaft along the ground floor, belts up through the building.
    tx, ty = x0 + 0.09, y0 + 0.03
    lathe(tx, ty, base + fh * 0.66, [(0.006, 0), (0.027, 0.0), (0.018, 0.012), (0.006, 0.012)], brass, n=28)
    shaft_y, shaft_z = y0 + 0.055, base + fh * 0.8
    bar((tx + 0.02, ty, base + fh * 0.72), (tx + 0.05, ty, base + fh * 0.72), 0.004, studio.iron)
    lathe(tx + 0.02, ty, base + fh * 0.72, [(0.005, 0), (0.016, 0), (0.024, 0.012), (0.005, 0.012)], brass, n=28, rot=(0, -pi / 2, 0))
    for f in range(floors - 1):
        bar((x0 + 0.02, shaft_y, shaft_z + f * fh), (x1 - 0.02, shaft_y, shaft_z + f * fh), 0.0032, studio.iron)
        for k in range(5):
            x = x0 + (k + 0.62) * W / 5.4
            lathe(x, shaft_y, shaft_z + f * fh, [(0.003, -0.006), (0.016, -0.006), (0.0165, 0), (0.016, 0.006), (0.003, 0.006)], F.enamel_red, n=24, rot=(0, pi / 2, 0))
    for f in range(floors - 2):
        x = x0 + 0.055 + (f % 2) * 0.02
        for s in (-1, 1):
            box(x, shaft_y + s * 0.0165, shaft_z + (f + 0.5) * fh, 0.011, 0.0014, fh, F.strap, 0)
        lathe(x, shaft_y, shaft_z + f * fh, [(0.003, -0.008), (0.0172, -0.008), (0.0172, 0.008), (0.003, 0.008)], F.enamel_red, n=24, rot=(0, pi / 2, 0))
    # First floor: packing. Barrels, sacks, a chute.
    rnd = Random(1881)
    for k in range(13):
        x, y = x0 + 0.13 + (k % 7) * 0.042 + rnd.uniform(-0.004, 0.004), y0 + 0.02 + (k // 7) * 0.045
        lathe(x + 0.12, y + 0.05, base + 0.001, [(0, 0), (0.012, 0), (0.0145, 0.014), (0.0145, 0.02), (0.012, 0.034), (0.0105, 0.034), (0.0105, 0.031), (0, 0.031)], F.barrel_oak, n=20)
    for k in range(9):
        with group((x1 - 0.2 + (k % 5) * 0.034, y0 + 0.03 + (k // 5) * 0.036, base + 0.001), rot=(0, 0, rnd.uniform(-0.3, 0.3))):
            pillow(0.026, 0.017, 0.04, F.burlap, n=12, rings=6)
    # Second floor: roller stands in a row.
    z2 = base + fh
    for k in range(7):
        x = x0 + 0.075 + (k + 0.4) * (W - 0.12) / 7
        box(x, y0 + 0.09, z2 + 0.018, 0.046, 0.034, 0.036, F.enamel_green, 0.003)
        for s in (-1, 1):
            cyl(x + s * 0.011, y0 + 0.07, z2 + 0.03, 0.0085, 0.006, brass, rot=(pi / 2, 0, 0), n=20)
        mesh(wood.name, [(x - 0.022, y0 + 0.075, z2 + 0.056), (x + 0.022, y0 + 0.075, z2 + 0.056), (x + 0.022, y0 + 0.107, z2 + 0.056), (x - 0.022, y0 + 0.107, z2 + 0.056), (x - 0.009, y0 + 0.085, z2 + 0.036), (x + 0.009, y0 + 0.085, z2 + 0.036), (x + 0.009, y0 + 0.097, z2 + 0.036), (x - 0.009, y0 + 0.097, z2 + 0.036)], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], F.barrel_oak, uv=[(0.6, 0.1), (0.65, 0.1), (0.65, 0.13), (0.6, 0.13)] * 2)
    # Third: purifiers. Fourth: bolting reels. Fifth: bins with hoppers.
    z3, z4, z5 = (base + i * fh for i in (2, 3, 4))
    for k in range(5):
        x = x0 + 0.1 + (k + 0.4) * (W - 0.14) / 5
        box(x, y0 + 0.1, z3 + 0.024, 0.078, 0.052, 0.036, F.barrel_oak, 0.002)
        box(x, y0 + 0.0735, z3 + 0.026, 0.06, 0.002, 0.02, F.slot_dark, 0)
        for sx in (-1, 1):
            box(x + sx * 0.032, y0 + 0.1, z3 + 0.004, 0.006, 0.05, 0.008, studio.iron, 0)
        lathe(x + 0.02, y0 + 0.1, z3 + 0.042, [(0, 0), (0.009, 0), (0.009, 0.016), (0, 0.016)], F.tin, n=16)
    for k in range(4):
        x = x0 + 0.12 + (k + 0.45) * (W - 0.16) / 4
        for y in (y0 + 0.055, y0 + 0.12):
            lathe(x, y, z4 + 0.034, [(0, -0.05), (0.017, -0.05), (0.018, -0.046), (0.017, -0.044), (0.017, 0.044), (0.018, 0.046), (0.017, 0.05), (0, 0.05)], F.burlap, n=6, rot=(0, pi / 2, 0))
            for q in range(-2, 3):
                lathe(x + q * 0.022, y, z4 + 0.034, [(0.0175, -0.0016), (0.0188, 0), (0.0175, 0.0016)], F.barrel_oak, n=6, rot=(0, pi / 2, 0))
            for sx in (-1, 1):
                box(x + sx * 0.054, y, z4 + 0.02, 0.005, 0.028, 0.04, F.barrel_oak, 0)
    for k in range(5):
        x = x0 + 0.1 + (k + 0.42) * (W - 0.14) / 5
        box(x, y0 + 0.1, z5 + 0.048, 0.092, 0.08, 0.05, wood, 0.001)
        for q in range(3):
            box(x, y0 + 0.0585, z5 + 0.032 + q * 0.016, 0.094, 0.003, 0.003, F.barrel_oak, 0)
        lathe(x, y0 + 0.1, z5 + 0.0, [(0.006, 0.0), (0.03, 0.024)], F.tin, n=4)
    # Top: dust collectors and the elevator heads; legs down through it all.
    z6 = base + 5 * fh
    for k in range(4):
        x = x0 + 0.12 + (k + 0.4) * (W - 0.2) / 4
        lathe(x, y0 + 0.11, z6 + 0.004, [(0.004, 0), (0.026, 0.036), (0.026, 0.056), (0.012, 0.06), (0.012, 0.07), (0, 0.07)], F.tin, n=24)
    for x in (x0 + 0.03, x1 - 0.045, x1 - 0.075):
        box(x, y0 + 0.13, base + h * 0.47, 0.011, 0.02, h * 0.92, F.barrel_oak, 0.001)
        box(x, y0 + 0.13, base + h * 0.945, 0.03, 0.034, 0.03, F.barrel_oak, 0.004)
    # Spouts slanting from floor to floor.
    for a, b in (((0.2, z5), (0.27, z4 + 0.055)), ((0.45, z5), (0.4, z4 + 0.055)), ((0.62, z4), (0.55, z3 + 0.06)), ((0.33, z4), (0.38, z3 + 0.06)), ((0.24, z3), (0.3, z2 + 0.056)), ((0.7, z3), (0.66, z2 + 0.056)), ((0.5, z2), (0.44, base + 0.05))):
        bar((x0 + a[0] * W, y0 + 0.075, a[1]), (x0 + b[0] * W, y0 + 0.075, b[1]), 0.0042, F.tin, n=10)
    # The ground the mill stands on, in blocks round the turbine's pit.
    gx0, gx1, gy = 0.045 - (w + 0.17) / 2, 0.045 + (w + 0.17) / 2, -0.11
    p0, p1, pb = tx - 0.082, tx + 0.082, 0.03
    lid = 0.016
    box((gx0 + p0) / 2, (gy + 0.35) / 2, base / 2, p0 - gx0, 0.35 - gy, base, F.model_ground, 0)
    box((p1 + gx1) / 2, (gy + 0.35) / 2, base / 2, gx1 - p1, 0.35 - gy, base, F.model_ground, 0)
    box(tx, (pb + 0.35) / 2, base / 2, p1 - p0, 0.35 - pb, base, F.model_ground, 0)
    box(tx, (gy + pb) / 2, base - lid / 2, p1 - p0, pb - gy, lid, F.barrel_oak, 0)
    # The river wall, coped, and the pit's own walls.
    front = gy - 0.003
    _courses((gx0, front), (p0, front), 0, base - 0.008, picture, n=8)
    _courses((p1, front), (gx1, front), 0, base - 0.008, picture, n=36)
    for a, b in ((gx0, p0), (p1, gx1)):
        n = max(1, round((b - a) / 0.09))
        for k in range(n):
            box(a + (k + 0.5) * (b - a) / n, gy + 0.004, base - 0.003, (b - a) / n - 0.0012, 0.022, 0.012, trim_m, 0.0015)
    box(tx, gy + 0.002, base - 0.005, p1 - p0 + 0.03, 0.02, 0.018, trim_m, 0.0015)
    studio.text("TURBINE", tx, gy - 0.0085, base - 0.005, 0.0105, studio.black, "Sans-Bold")
    _courses((p0 + 0.0006, gy), (p0 + 0.0006, pb), 0, base - lid, picture, n=6)
    _courses((p1 - 0.0006, pb), (p1 - 0.0006, gy), 0, base - lid, picture, n=6)
    _courses((p0, pb - 0.0006), (p1, pb - 0.0006), 0, base - lid, picture, n=6)
    _mill_turbine(tx, ty - 0.028, 0.0145, base - lid)
    bar((tx, ty - 0.028, base - lid - 0.002), (tx, ty, base + fh * 0.72), 0.0045, studio.iron)
    # The iron pipe that brings the race's water down to it.
    tube([(p0 - 0.02, ty + 0.012, 0.064), (p0 + 0.012, ty + 0.01, 0.06), (tx - 0.04, ty - 0.01, 0.036)], 0.0125, F.worn_steel)
    for q in (0.0, 0.45):
        ring(p0 + 0.006 + q * 0.03, ty + 0.0105 - q * 0.004, 0.0615 - q * 0.009, 0.0135, 0.0018, studio.iron, n=24, rot=(0, pi / 2 + 0.25, 0))
    studio.light((tx + 0.03, gy + 0.02, base - lid - 0.008), 0.16, "ffe3b8", 0.02)
    # The race: water in from the river side, held between stone curbs.
    race = (x0 - 0.128, x0 - 0.042, ym - 0.25, ym + 0.19)
    resin_water(lambda x, y: True, *race, F.water_glass, base + 0.011, 0.007, 0.03, 3)
    box(x0 - 0.085, ym - 0.252, base + 0.012, 0.114, 0.012, 0.034, trim_m, 0.002)
    for sx in (-1, 1):
        box(x0 - 0.085 + sx * 0.05, ym - 0.03, base + 0.01, 0.014, 0.46, 0.03, trim_m, 0.002)
    # The river: dark water from the wall to a rough near bank, white where
    # the spent water boils out from under the turbine and runs off down it.
    near, level = -0.235, 0.0135

    def wave(x, y, k=1.0, q=0.0):
        x, y = x * k, y * k
        return 0.5 * sin(x * 33 + 2.7 * sin(y * 21 + q) + q) + 0.3 * sin(y * 55 - x * 27 + 2 * q) + 0.2 * sin(x * 91 + y * 67 + q)

    def bank(x, y):
        return -0.2 + 0.007 * wave(x, 0.0, 0.7, 1.0) + 0.0025 * wave(x, y, 2.0) - y

    def spray(x, y):
        t = (x - tx) / 0.72
        if t < -0.09 or t > 1:
            return -1.0
        run = max(0.0, t)
        middle = -0.122 - 0.02 * run - 0.012 * run * sin(6 * run)
        reach = 0.014 + 0.024 * run ** 0.6
        off = abs(y - middle) / reach
        streak = 0.5 * sin((y - middle) * 620 + 2.4 * sin(x * 23) + 1.3 * sin(x * 61)) + 0.32 * sin(x * 118 + 340 * y) + 0.24 * sin(x * 47 - 510 * y + 1.0)
        boil = 0.9 * max(0.0, 1 - hypot(x - tx, (y + 0.112) * 1.6) / 0.05)
        return 1.7 * boil + 0.5 * streak + 0.1 - 2.6 * run - 0.75 * off**2 + 0.35 * (1 - run)

    def under(x, y):
        a = 0.016 * sin(x * 160 + 40 * sin(y * 40)) + 0.012 * sin(x * 60 - y * 320)
        return (0.6 * a, a, 1.0)

    def ground(x, y):
        up = bank(x, y)
        return level + (0.3 * up if up < 0 else 0.011 * min(1.0, up / 0.014) ** 0.7 + 0.0012 * wave(x, y, 3.0))

    span = gx1 - gx0
    cut_sheet(
        "Mill river",
        [gx0 + span * i / 330 for i in range(331)],
        [near + (gy - near) * j / 42 for j in range(43)],
        ground,
        [
            dict(m=F.enamel_white, field=lambda x, y: min(spray(x, y), -bank(x, y) * 40), level=level + 0.0004, normal=under),
            dict(m=F.model_shallow, field=lambda x, y: min(spray(x, y) + 0.5, -bank(x, y) * 40), level=level, normal=under),
            dict(m=F.model_river, field=lambda x, y: -bank(x, y) - 0.008, level=level, normal=under),
            dict(m=F.model_shallow, field=lambda x, y: -bank(x, y), level=level, normal=under),
            dict(m=F.model_ground),
        ],
    )
    # On into the pit, all white water.
    box(tx, (gy + pb) / 2, level - 0.004, p1 - p0, pb - gy, 0.008, F.model_shallow, 0)
    # The sawn edge of the ground, water and all.
    rows = [[(x, near, z) for x, z in ((gx0 + span * i / 90, 0.0 if low else (level if bank(gx0 + span * i / 90, near) < 0 else ground(gx0 + span * i / 90, near))) for i in range(91))] for low in (True, False)]
    grid(rows, F.model_edge)
    for x, turn in ((gx0, -1), (gx1, 1)):
        rows = [[(x, near + (gy - near) * i / 16, 0.0 if low else max(level, ground(x, near + (gy - near) * i / 16))) for i in range(17)] for low in (True, False)]
        grid(rows if turn > 0 else rows[::-1], F.model_edge)
    # Ledges of broken limestone in the shallows, and brush on the bank.
    rf = Random(1881)
    for k in range(46):
        x = gx0 + 0.02 + (k + rf.uniform(-0.45, 0.45)) * (span - 0.04) / 45
        y = next(near + q * 0.002 for q in range(60) if bank(x, near + q * 0.002) < 0)
        r = rf.uniform(0.004, 0.0115)
        with group((x, y + rf.uniform(-0.004, 0.012), level - r * 0.45), rot=(0, 0, rf.uniform(0, 6))):
            rock(r, 700 + k, F.model_granite if k % 3 else F.limestone_dark, n=5)
    brush = Casting("Mill bank")
    for k in range(60):
        x = rf.uniform(gx0 + 0.01, gx1 - 0.01)
        y = rf.uniform(near + 0.006, near + 0.024)
        if bank(x, y) > 0.004:
            r = rf.uniform(0.0035, 0.0075)
            brush.tuft(x, y, ground(x, y) + r * 0.4, r, r * 0.9, F.model_tree if k % 3 else F.model_tree_dark, rf, 7, 4)
    brush.emit()
    # A box car of wheat at the east door on its siding.
    cx = x1 + 0.085
    for s in (-1, 1):
        box(cx + s * 0.02, 0.125, base + 0.004, 0.004, 0.43, 0.005, F.rail_steel, 0)
    for k in range(12):
        box(cx, 0.125 - 0.2 + k * 0.4 / 11, base + 0.001, 0.066, 0.012, 0.004, F.tie_wood, 0)
    _box_car(cx, 0.1, base + 0.0065)


def _box_car(x, y, z):
    """A wooden box car, 26 cm long along Y, its wheels' treads at z: a
    body of upright boards with end posts and a sliding door on each side,
    a peaked roof with its running board, ladders, sills with truss rods,
    two trucks, couplers and a brake wheel."""
    red, dark, iron = F.trunk_red, F.slot_dark, studio.iron
    L, W, H = 0.25, 0.06, 0.062
    zf = z + 0.02
    with group((x, y, 0)):
        box(0, 0, zf + 0.003, W, L, 0.006, F.tie_wood, 0.0008)
        box(0, 0, zf + 0.006 + H / 2, W - 0.003, L - 0.004, H, dark, 0)
        # Boards, a hair apart.
        n = 40
        for s in (-1, 1):
            for k in range(n):
                yy = -L / 2 + (k + 0.5) * L / n
                box(s * (W / 2 - 0.001), yy, zf + 0.006 + H / 2, 0.0022, L / n - 0.0009, H, red, 0)
            for k in range(9):
                box(-W / 2 + (k + 0.5) * W / 9, s * (L / 2 - 0.001), zf + 0.006 + H / 2, W / 9 - 0.0009, 0.0022, H, red, 0)
            # The door on its rail, its posts and cross braces.
            box(s * (W / 2 + 0.0018), 0.004, zf + 0.006 + H / 2 - 0.001, 0.0024, 0.05, H - 0.008, red, 0.0004)
            for dy in (-0.022, 0.03):
                box(s * (W / 2 + 0.0034), dy, zf + 0.006 + H / 2 - 0.001, 0.0014, 0.0035, H - 0.008, red, 0)
            for dz in (0.006, H - 0.012):
                box(s * (W / 2 + 0.0034), 0.004, zf + 0.006 + dz, 0.0014, 0.05, 0.0035, red, 0)
            bar((s * (W / 2 + 0.0034), -0.019, zf + 0.012), (s * (W / 2 + 0.0034), 0.027, zf + H - 0.008), 0.0011, red, n=6)
            box(s * (W / 2 + 0.003), 0.018, zf + 0.005 + H, 0.0024, 0.088, 0.003, iron, 0)
            # A ladder at one corner of each side.
            for k in range(6):
                bar((s * (W / 2 + 0.0022), -s * (L / 2 - 0.004), zf + 0.01 + k * 0.0105), (s * (W / 2 + 0.0022), -s * (L / 2 - 0.018), zf + 0.01 + k * 0.0105), 0.0007, iron, n=6)
            # Truss rods under the sills.
            bar((s * 0.018, -0.07, z + 0.017), (s * 0.018, -0.03, z + 0.0105), 0.0008, iron, n=6)
            bar((s * 0.018, -0.03, z + 0.0105), (s * 0.018, 0.03, z + 0.0105), 0.0008, iron, n=6)
            bar((s * 0.018, 0.03, z + 0.0105), (s * 0.018, 0.07, z + 0.017), 0.0008, iron, n=6)
            box(0, s * (L / 2 + 0.006), zf + 0.001, 0.007, 0.014, 0.006, iron, 0.001)
        # A low peaked roof over the ends, with its running board.
        zr = zf + 0.006 + H
        o, e = W / 2 + 0.003, L / 2 + 0.004
        mesh(dark.name, [(-o, -e, zr), (0, -e, zr + 0.009), (o, -e, zr), (-o, e, zr), (0, e, zr + 0.009), (o, e, zr), (-o, -e, zr - 0.002), (o, -e, zr - 0.002), (-o, e, zr - 0.002), (o, e, zr - 0.002)], [(0, 1, 4, 3), (1, 2, 5, 4), (6, 7, 2, 1, 0), (9, 8, 3, 4, 5), (6, 0, 3, 8), (2, 7, 9, 5)], F.model_roof)
        box(0, 0, zr + 0.0115, 0.011, L + 0.012, 0.0018, F.tie_wood, 0)
        bar((W / 2 - 0.012, L / 2 + 0.002, zf + 0.03), (W / 2 - 0.012, L / 2 + 0.002, zr + 0.016), 0.0008, iron, n=6)
        ring(W / 2 - 0.012, L / 2 + 0.002, zr + 0.016, 0.0052, 0.0009, iron, n=16)
        # Trucks: side frames and four wheels each.
        for ty in (-0.082, 0.082):
            for s in (-1, 1):
                box(s * 0.0265, ty, z + 0.0105, 0.003, 0.044, 0.004, iron, 0.0006)
                box(s * 0.0265, ty, z + 0.0125, 0.0042, 0.012, 0.0085, iron, 0.0006)
                for dy in (-0.0165, 0.0165):
                    lathe(s * 0.02, ty + dy, z + 0.0085, [(0, -0.0026), (0.0022, -0.0026), (0.0035, -0.001), (0.0068, -0.001), (0.0085, -0.0026), (0.0085, 0.0014), (0.0102, 0.0016), (0.0102, 0.0026), (0, 0.0026)], F.worn_steel, n=18, rot=(0, -s * pi / 2, 0))
            for dy in (-0.0165, 0.0165):
                bar((-0.022, ty + dy, z + 0.0085), (0.022, ty + dy, z + 0.0085), 0.0014, iron, n=6)


# ---- Miniatures ----------------------------------------------------------------


class Casting:
    """Many small parts of a scale model gathered into one smooth mesh a
    finish, so a wood of trees or a hall of figures is a few objects. at()
    says where the next parts stand: a place, a turn and a scale."""

    def __init__(self, name="Miniature"):
        self.name, self.sets = name, {}
        # Finishes that are a picture: {finish name: (u0, v0, u1, v1, metres
        # across)}, laid over the parts from above and from the side.
        self.wraps = {}
        self.at()

    def at(self, x=0.0, y=0.0, z=0.0, yaw=0.0, scale=1.0):
        self.frame = (x, y, z, cos(yaw), sin(yaw), scale)

    def _put(self, m, pts, faces):
        verts, all_faces = self.sets.setdefault(m.name, (m, [], []))[1:]
        x, y, z, c, s, k = self.frame
        base = len(verts)
        verts += [(x + k * (a * c - b * s), y + k * (a * s + b * c), z + k * h) for a, b, h in pts]
        all_faces += [tuple(base + i for i in f) for f in faces]

    def loft(self, rows, m, caps=True):
        """A closed tube through rows of points, each row going round
        counter-clockwise seen from the far end (from above, for one that
        rises)."""
        n = len(rows[0])
        faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)]
        if caps:
            faces += [tuple(range(n))[::-1], tuple(range((len(rows) - 1) * n, len(rows) * n))]
        self._put(m, [p for row in rows for p in row], faces)

    def turned(self, sections, m, n=10):
        """Upright ellipses: (z, half width, half depth, y of the middle)."""
        self.loft([[(a * cos(tau * i / n), dy + b * sin(tau * i / n), z) for i in range(n)] for z, a, b, dy in sections], m)

    def tuft(self, x, y, z, w, h, m, rnd, n=9, rows=6):
        """A ragged ball of foam, w across its half and h tall in half."""
        pts = [(x, y, z - h * rnd.uniform(0.7, 0.9))]
        for j in range(1, rows):
            a = -pi / 2 + pi * j / rows
            for i in range(n):
                t = tau * (i + 0.5 * (j % 2) + rnd.uniform(-0.25, 0.25)) / n
                k = rnd.choice((0.74, 0.86, 1.0, 1.12)) * rnd.uniform(0.95, 1.05)
                pts.append((x + w * k * cos(a) * cos(t), y + w * k * cos(a) * sin(t), z + h * k * sin(a)))
        pts.append((x, y, z + h * rnd.uniform(0.85, 1.05)))
        at = lambda j, i: 1 + (j - 1) * n + i % n
        faces = [(0, at(1, i + 1), at(1, i)) for i in range(n)]
        for j in range(1, rows - 1):
            for i in range(n):
                q = (at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i))
                faces += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        faces += [(at(rows - 1, i), at(rows - 1, i + 1), len(pts) - 1) for i in range(n)]
        self._put(m, pts, faces)

    def limb(self, pts, radii, m, n=7):
        """A tapering tube through a few points."""
        rows = []
        for j, p in enumerate(pts):
            a, b = pts[max(0, j - 1)], pts[min(len(pts) - 1, j + 1)]
            d = [b[k] - a[k] for k in range(3)]
            ln = hypot(*d) or 1.0
            d = [v / ln for v in d]
            up = (0, 0, 1) if abs(d[2]) < 0.9 else (0, 1, 0)
            u = (d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0])
            ln = hypot(*u)
            u = [v / ln for v in u]
            v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
            rows.append([tuple(p[k] + radii[j] * (u[k] * cos(tau * i / n) + v[k] * sin(tau * i / n)) for k in range(3)) for i in range(n)])
        self.loft(rows, m)

    def blob(self, x, y, z, a, b, c, m, n=9, rings=6):
        pts = [(x, y, z - c)]
        for j in range(1, rings):
            t = -pi / 2 + pi * j / rings
            pts += [(x + a * cos(t) * cos(tau * i / n), y + b * cos(t) * sin(tau * i / n), z + c * sin(t)) for i in range(n)]
        pts.append((x, y, z + c))
        ring_ = lambda j, i: 1 + (j - 1) * n + i % n
        faces = [(0, ring_(1, i + 1), ring_(1, i)) for i in range(n)]
        faces += [(ring_(j, i), ring_(j, i + 1), ring_(j + 1, i + 1), ring_(j + 1, i)) for j in range(1, rings - 1) for i in range(n)]
        faces += [(ring_(rings - 1, i), ring_(rings - 1, i + 1), len(pts) - 1) for i in range(n)]
        self._put(m, pts, faces)

    def block(self, x, y, z, w, d, h, m):
        pts = [(x + sx * w / 2, y + sy * d / 2, z + sz * h / 2) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        # Each face has its own corners, so the block's edges stay sharp.
        for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self._put(m, [pts[k] for k in f], [(0, 1, 2, 3)])

    def crumb(self, x, y, z, r, m, rnd):
        """One crumb of ground foam: a small six-cornered lump, shaded
        round, any way up."""
        a, b = rnd.uniform(0, tau), rnd.uniform(0, tau)
        ca, sa, cb, sb = cos(a), sin(a), cos(b), sin(b)
        pts = []
        for px, py, pz in ((1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
            k = r * rnd.uniform(0.62, 1.2)
            px, pz = px * cb + pz * sb, -px * sb + pz * cb
            pts.append((x + k * (px * ca - py * sa), y + k * (px * sa + py * ca), z + k * pz))
        self._put(m, pts, [f for i in range(4) for f in ((i, (i + 1) % 4, 4), ((i + 1) % 4, i, 5))])

    def emit(self):
        for m, verts, faces in self.sets.values():
            uv = None
            if m in studio.woods:
                uv = [(0.55 + 0.4 * ((a * 3.1 + h) % 1.0), 0.05 + 0.4 * ((b * 3.7 + h * 0.3) % 1.0)) for a, b, h in verts]
            if m.name in self.wraps:
                u0, v0, u1, v1, span = self.wraps[m.name]
                uv = [(u0 + (u1 - u0) * fold((a + 0.6 * h) / span), v0 + (v1 - v0) * fold((b + 0.9 * h) / (span * 2))) for a, b, h in verts]
            mesh(f"{self.name} {m.name}", verts, faces, m, True, uv)


def model_tree(cast, x, y, z, h, spread, rnd, leaf, dark, bark, crumbs=90, conifer=False):
    """A model maker's tree, h tall and `spread` across its half, put in a
    Casting: a forked trunk, and a crown of ground-foam crumbs in clumps
    over a dark heart (an elm's vase, or a pine's tiers)."""
    cast.at(x, y, z)
    lean = rnd.uniform(-0.06, 0.06) * h, rnd.uniform(-0.06, 0.06) * h
    if conifer:
        cast.limb([(0, 0, -0.02 * h), (lean[0] * 0.5, lean[1] * 0.5, 0.5 * h), (lean[0], lean[1], 0.97 * h)], (0.03 * h, 0.02 * h, 0.004 * h), bark, 5)
        r = spread
        cast.turned([(0.2 * h, r * 0.5, r * 0.5, 0), (0.5 * h, r * 0.34, r * 0.34, 0), (0.9 * h, r * 0.05, r * 0.05, 0)], dark, 7)
        for k in range(crumbs):
            t = 1 - (1 - (k + rnd.random()) / crumbs) ** 0.62
            tier = 1 - 0.32 * ((t * 6) % 1.0)
            reach = r * (1 - t) ** 0.9 * tier * rnd.uniform(0.72, 1.05) + 0.004 * h
            a = rnd.uniform(0, tau)
            cast.crumb(lean[0] * t + reach * cos(a), lean[1] * t + reach * sin(a), (0.14 + 0.85 * t) * h - 0.05 * reach, (0.12 + 0.1 * rnd.random()) * r * (1.15 - t), dark if rnd.random() < 0.6 else leaf, rnd)
        return
    fork = rnd.uniform(0.24, 0.34) * h
    cast.limb([(0, 0, -0.02 * h), (0, 0, 0.05 * h), (lean[0] * 0.4, lean[1] * 0.4, fork)], (0.052 * h, 0.034 * h, 0.028 * h), bark, 6)
    clumps = []
    count = rnd.choice((4, 5, 5, 6))
    turn = rnd.uniform(0, tau)
    for k in range(count):
        a = turn + tau * k / count + rnd.uniform(-0.3, 0.3)
        out = spread * rnd.uniform(0.42, 0.62)
        high = h * rnd.uniform(0.56, 0.74)
        c = (lean[0] + out * cos(a), lean[1] + out * sin(a), high)
        clumps.append((*c, spread * rnd.uniform(0.44, 0.58)))
        cast.limb([(lean[0] * 0.4, lean[1] * 0.4, fork * 0.96), (c[0] * 0.5, c[1] * 0.5, (fork + high) * 0.5), c], (0.02 * h, 0.013 * h, 0.006 * h), bark, 5)
    clumps.append((lean[0], lean[1], h * 0.8, spread * rnd.uniform(0.5, 0.62)))
    if crumbs < 60:
        # Seen by the hundred: each clump one ragged tuft of foam, its
        # surface torn in and out so it catches the light like leaves.
        for k, (cx, cy, cz, r) in enumerate(clumps):
            cast.tuft(cx, cy, cz, r * 1.12, r * 0.92, leaf if k % 3 else dark, rnd, 8, 5)
            for _ in range(1):
                a, b = rnd.uniform(0, tau), rnd.uniform(-0.3, 0.9)
                q = (1 - b * b) ** 0.5
                cast.tuft(cx + 0.8 * r * q * cos(a), cy + 0.8 * r * q * sin(a), cz + 0.7 * r * b, r * 0.6, r * 0.5, leaf, rnd, 6, 4)
        return
    total = sum(c[3] ** 2 for c in clumps)
    for cx, cy, cz, r in clumps:
        cast.blob(cx, cy, cz, r * 0.7, r * 0.7, r * 0.58, dark, 7, 5)
        for _ in range(round(crumbs * r * r / total)):
            a, b = rnd.uniform(0, tau), rnd.uniform(-0.75, 1.0)
            q = (1 - b * b) ** 0.5
            f = r * rnd.uniform(0.66, 0.98)
            cast.crumb(cx + f * q * cos(a), cy + f * q * sin(a), cz + f * b * 0.86, r * rnd.uniform(0.2, 0.36), dark if b < -0.35 or rnd.random() < 0.12 else leaf, rnd)


def model_figure(cast, x, y, z, yaw, h, rnd, coat, trousers, hair, shirt, skin, seated=False, wood=None, hat=None):
    """A painted figure h tall standing (or seated on a small chair), front
    toward -Y before `yaw`, put in a Casting: a frock coat, arms bent as
    if to speak or resting on a desk, a shirt front, hair and perhaps a
    beard. Faces are left plain."""
    cast.at(x, y, z, yaw, h)
    drop = 0.225 if seated else 0.0
    lean = rnd.uniform(-0.012, 0.012)
    body = [(0.5, 0.098, 0.078, 0.004), (0.6, 0.087, 0.066, 0), (0.7, 0.1, 0.074, -0.004), (0.775, 0.116, 0.07, 0), (0.818, 0.106, 0.056, 0.003), (0.842, 0.05, 0.042, 0.002), (0.875, 0.032, 0.032, -0.004)]
    if seated:
        body = [(0.47, 0.11, 0.1, 0.0), *body[1:]]
    else:
        body = [(0.27, 0.118, 0.096, 0.012), (0.4, 0.106, 0.088, 0.008), *body]
    cast.turned([(zz - drop, a, b, dy + lean * (zz - 0.5)) for zz, a, b, dy in body], coat, 11)
    # A shirt front and a dark cravat.
    f = -0.0745
    cast._put(shirt, [(-0.03, f + 0.012, 0.822 - drop), (0, f - 0.004, 0.66 - drop), (0.03, f + 0.012, 0.822 - drop), (0, f - 0.004, 0.815 - drop)], [(0, 1, 3), (3, 1, 2)])
    cast.blob(0, f + 0.016, 0.838 - drop, 0.026, 0.012, 0.011, hair, 7, 4)
    if seated:
        for s in (-1, 1):
            cast.limb([(s * 0.045, 0.02, 0.262), (s * 0.055, -0.19, 0.268), (s * 0.056, -0.21, 0.23), (s * 0.055, -0.2, 0.035)], (0.052, 0.045, 0.042, 0.03), trousers, 7)
            cast.limb([(s * 0.055, -0.19, 0.02), (s * 0.062, -0.265, 0.014)], (0.028, 0.021), hair, 6)
    else:
        for s in (-1, 1):
            cast.limb([(s * 0.045, 0, 0.36), (s * 0.05, -0.006, 0.2), (s * 0.053, 0.0, 0.03)], (0.05, 0.043, 0.034), trousers, 7)
            cast.limb([(s * 0.053, 0.014, 0.018), (s * 0.064, -0.075, 0.014)], (0.028, 0.02), hair, 6)
    raised = -1 if rnd.random() < 0.5 else 1
    for s in (-1, 1):
        sh, el = (s * 0.112, 0.004, 0.785 - drop), (s * 0.158, 0.018, 0.625 - drop)
        if seated:
            hand = (s * rnd.uniform(0.045, 0.1), -0.2, 0.625 - drop + rnd.uniform(-0.01, 0.03))
        elif s == raised:
            hand = (s * 0.17, -0.15, 0.71)
        else:
            hand = (s * 0.125, -0.045, 0.47)
        cast.limb([sh, el, hand], (0.042, 0.035, 0.026), coat, 7)
        cast.blob(*hand, 0.022, 0.026, 0.02, skin, 6, 4)
    hz = 0.935 - drop
    cast.blob(0, -0.008, hz, 0.05, 0.06, 0.068, skin, 10, 7)
    cast.blob(0, 0.01, hz + 0.02, 0.055, 0.06, 0.056, hair, 10, 6)
    if rnd.random() < 0.45:
        cast.blob(0, -0.04, hz - 0.045, 0.034, 0.03, 0.036, hair, 8, 5)
    if hat:
        cast.turned([(hz + 0.042, 0.088, 0.094, 0), (hz + 0.05, 0.088, 0.094, 0)], hat, 12)
        cast.turned([(hz + 0.048, 0.056, 0.062, 0), (hz + 0.15, 0.06, 0.066, 0)], hat, 12)
    if seated and wood:
        cast.block(0, 0.012, 0.205, 0.24, 0.23, 0.022, wood)
        cast.block(0, 0.125, 0.5, 0.21, 0.016, 0.05, wood)
        for s in (-1, 1):
            cast.block(s * 0.1, 0.118, 0.26, 0.024, 0.022, 0.53, wood)
            cast.block(s * 0.1, -0.09, 0.1, 0.024, 0.022, 0.2, wood)


def shaded(name, verts, normals, faces, m, uv=None):
    """A mesh lit by the normals given, one a corner, so that where one
    finish is cut against another no crease shows."""
    geo = studio.surface(name, verts, faces, m, True, uv)
    geo.normals_split_custom_set_from_vertices(normals)
    return studio.obj(name, geo, (0, 0, 0))


def _clip(poly, k, above):
    """The part of a polygon whose points' k-th value is over 0 (or not)."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = p[k], q[k]
        if (a > 0) == above:
            out.append(p)
        if (a > 0) != (b > 0):
            t = a / (a - b)
            out.append(tuple(u + t * (v - u) for u, v in zip(p, q)))
    return out


def cut_sheet(name, xs, ys, z, layers):
    """A scale model's ground, painted: a surface z(x, y) on a grid, each
    part in the finish of the first of `layers` whose field is over 0
    there (the last needs none), cut along clean lines where one gives way
    to the next. A layer is a dict: `m`, `field`, and perhaps `uv(x, y, z)`,
    `level` (its own height, for water) and `normal(x, y)`."""
    from functools import lru_cache

    e = 0.4 * min(xs[1] - xs[0], ys[1] - ys[0])
    height = lru_cache(None)(z)

    def slope(x, y):
        gx = (height(x + e, y) - height(x - e, y)) / (2 * e)
        gy = (height(x, y + e) - height(x, y - e)) / (2 * e)
        k = (gx * gx + gy * gy + 1) ** 0.5
        return (-gx / k, -gy / k, 1 / k)

    nodes = [[(x, y, height(x, y), *(la["field"](x, y) for la in layers[:-1])) for x in xs] for y in ys]
    own = [[next((k for k in range(len(layers) - 1) if p[3 + k] > 0), len(layers) - 1) for p in row] for row in nodes]
    parts = [[] for _ in layers]
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            a, b, c, d = nodes[j][i], nodes[j][i + 1], nodes[j + 1][i + 1], nodes[j + 1][i]
            kinds = {own[j][i], own[j][i + 1], own[j + 1][i + 1], own[j + 1][i]}
            for poly in ([a, b, c], [a, c, d]):
                if len(kinds) == 1:
                    parts[min(kinds)].append(poly)
                    continue
                for k in range(len(layers) - 1):
                    part = _clip(poly, 3 + k, True)
                    if len(part) > 2:
                        parts[k].append(part)
                    poly = _clip(poly, 3 + k, False)
                    if len(poly) < 3:
                        break
                else:
                    parts[-1].append(poly)
    for la, polys in zip(layers, parts):
        index, verts, uvs, normals, faces = {}, [], [], [], []
        for poly in polys:
            f = []
            for p in poly:
                key = (round(p[0], 5), round(p[1], 5))
                if key not in index:
                    index[key] = len(verts)
                    v = (p[0], p[1], la.get("level", p[2]))
                    verts.append(v)
                    normals.append(la.get("normal", slope)(p[0], p[1]))
                    if "uv" in la:
                        uvs.append(la["uv"](*v))
                if not f or f[-1] != index[key]:
                    f.append(index[key])
            if f[0] == f[-1]:
                f.pop()
            # Fans, so every piece is a triangle and lights alike.
            faces += [(f[0], f[k], f[k + 1]) for k in range(1, len(f) - 1)]
        if faces:
            shaded(name, verts, normals, faces, la["m"], uvs or None)


def resin_water(inside, x0, x1, y0, y1, m, level=0.0, step=0.008, ripple=0.05, seed=5):
    """Poured resin over the ground of a scale model: a surface on a grid
    of `step`, laid wherever inside(x, y) is true at any corner of a cell
    (run it on under the banks), that keeps the light with small ripples
    (`ripple` is their slope)."""
    rnd = Random(seed)
    waves = [(rnd.uniform(0, tau), step * rnd.uniform(4.5, 11), rnd.uniform(0, tau)) for _ in range(7)]
    amp = [ripple * ln / tau / 2.6 for _, ln, _ in waves]

    def z(x, y):
        return level + sum(a * sin(tau * (x * cos(t) + y * sin(t)) / ln + p) for a, (t, ln, p) in zip(amp, waves))

    nx, ny = max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step))
    at = lambda i, j: (x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny)
    wet = [[inside(*at(i, j)) for i in range(nx + 1)] for j in range(ny + 1)]
    index, verts, faces = {}, [], []
    for j in range(ny):
        for i in range(nx):
            if not (wet[j][i] or wet[j][i + 1] or wet[j + 1][i] or wet[j + 1][i + 1]):
                continue
            f = []
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                if (a, b) not in index:
                    index[a, b] = len(verts)
                    x, y = at(a, b)
                    verts.append((x, y, z(x, y)))
                f.append(index[a, b])
            faces.append(tuple(f))
    return mesh(m.name, verts, faces, m, True)


# ---- Living rooms and studios, 1930s to 1970s ----------------------------------


def cabinet_radio(w=0.68, d=0.36, h=1.04, dial="radio-dial"):
    """A 1930s floor radio, front to -Y: a walnut cabinet with a stepped
    top and fluted corner columns, grille cloth behind three tall bars, a
    lit round tuning dial over a row of knobs. The dial and its tuning
    knob are the item `dial`; the needle is the game's. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    wood, dark = F.walnut_cabinet, ebony
    f = -d / 2
    box(0, 0.01, 0.045, w + 0.03, d - 0.02, 0.09, dark, 0.012)
    box(0, 0.012, 0.09 + (h - 0.17) / 2, w - 0.02, d - 0.03, h - 0.17, wood, 0.01)
    # Stepped top with a waterfall front.
    for k, (g, t) in enumerate(((0.03, 0.03), (0.0, 0.026), (-0.06, 0.022))):
        z = h - 0.08 + sum((0.03, 0.026, 0.022)[:k])
        box(0, 0.006, z + t / 2, w + g, d + g * 0.5, t, wood if k != 1 else dark, 0.011)
    # Corner columns, fluted.
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.045)
        box(x, f + 0.018, 0.52, 0.085, 0.03, h - 0.24, wood, 0.012)
        for k in range(4):
            bar((x - 0.024 + k * 0.016, f + 0.003, 0.17), (x - 0.024 + k * 0.016, f + 0.003, 0.87), 0.0052, dark, n=10)
        box(x, f + 0.016, 0.115, 0.096, 0.04, 0.05, dark, 0.006)
        box(x, f + 0.016, 0.915, 0.096, 0.04, 0.035, dark, 0.006)
    gw = w - 0.2
    # The grille: cloth, a moulded arch, three bars that bend together.
    z0, z1 = 0.13, 0.55
    box(0, f + 0.024, (z0 + z1) / 2, gw, 0.004, z1 - z0, F.grille_cloth, 0)
    for z in (z0, z1):
        box(0, f + 0.012, z, gw + 0.03, 0.026, 0.026, dark, 0.006)
    for k in (-1, 0, 1):
        x = k * gw * 0.25
        pts = [(x * (1 - 0.75 * max(0, (t - 0.55) / 0.45) ** 2), f + 0.012, z0 + (z1 - z0) * t) for t in [i / 14 for i in range(15)]]
        strap(pts, 0.03, wood, 0.014, up=(0, -1, 0))
    for z in (0.235, 0.34):
        box(0, f + 0.013, z, gw, 0.012, 0.011, dark, 0.004)
    # The face: burled panel, the dial, knobs.
    box(0, f + 0.012, 0.735, gw + 0.02, 0.02, 0.33, F.walnut_burl, 0.005)
    trim(0, f + 0.002, 0.735, gw + 0.02, 0.33, 0.01, 0.012, dark)
    with item(dial):
        rot = (pi / 2, 0, 0)
        lathe(0, f + 0.002, 0.79, [(0.094, 0), (0.094, 0.008), (0.084, 0.014), (0.078, 0.012), (0.078, 0.0)], brass, n=56, rot=rot)
        lathe(0, f + 0.0005, 0.79, [(0, 0.003), (0.079, 0.003)], F.dial_glow, n=48, rot=rot)
        for k in range(12):
            a = pi * 1.25 - k * pi * 1.5 / 11
            r0 = 0.058
            bar((r0 * cos(a), f - 0.0032, 0.79 + r0 * sin(a)), (0.07 * cos(a), f - 0.0032, 0.79 + 0.07 * sin(a)), 0.0009, studio.ink, n=6)
            if k % 2 == 0:
                studio.text(str(55 + (k // 2) * 21), 0.0445 * cos(a), f - 0.0034, 0.79 + 0.0445 * sin(a), 0.0175, studio.ink, "Sans-Bold")
        studio.text("KILOCYCLES", 0, f - 0.0034, 0.7345, 0.0118, studio.ink, "Sans-Bold")
        lathe(0, f - 0.002, 0.64, [(0.03, 0), (0.03, 0.01), (0.024, 0.026), (0.0, 0.028)], F.bakelite, n=36, rot=rot)
        for k in range(18):
            a = tau * k / 18
            ball(0.0285 * cos(a), f - 0.012, 0.64 + 0.0285 * sin(a), 0.003, 0.009, 0.003, F.bakelite, n=8)
    for x, name in ((-0.145, "TONE"), (0.145, "VOLUME")):
        lathe(x, f - 0.002, 0.64, [(0.021, 0), (0.021, 0.008), (0.017, 0.02), (0, 0.021)], F.bakelite, n=28, rot=(pi / 2, 0, 0))
        studio.text(name, x, f + 0.0012, 0.603, 0.0125, F.banner_gold, "Sans-Bold", spacing=1.2)
    studio.text("TUNING", 0, f + 0.0012, 0.592, 0.0125, F.banner_gold, "Sans-Bold", spacing=1.2)
    light((0, f - 0.04, 0.79), 0.35, "ffce8a", 0.03, (0, f - 0.4, 0.72), 1.7)


def club_chair(m=None, w=0.86, d=0.86):
    """A deep 1930s club chair in mohair plush, seat toward -Y: rolled
    arms, a loose cushion, a channelled back, walnut feet. mark('seat')."""
    m = m or F.mohair
    mark("seat", free=True)
    for sx in (-1, 1):
        for y in (-d / 2 + 0.08, d / 2 - 0.08):
            lathe(sx * (w / 2 - 0.09), y, 0, [(0, 0), (0.02, 0), (0.032, 0.05), (0.034, 0.075), (0, 0.075)], F.walnut_cabinet, n=20)
    with group((0, 0.0, 0.07)):
        pillow(w - 0.1, d - 0.06, 0.24, m, square=0.12, flat=0.22)
    # Seat cushion, piped.
    cw = w - 0.36
    with group((0, -0.09, 0.3)):
        pillow(cw, d - 0.24, 0.17, m, square=0.16, flat=0.36, puff=0.03)
        for z in (0.028, 0.142):
            pts = []
            for i in range(44):
                a = tau * i / 44
                pts.append((_power(cos(a), 0.16) * (cw / 2 - 0.004), _power(sin(a), 0.16) * ((d - 0.24) / 2 - 0.004), z))
            tube(pts, 0.0065, F.mohair_dark, closed=True)
    # Arms: a rolled profile swept front to back, into the back's shell.
    rear = d / 2 - 0.1
    for sx in (-1, 1):
        prof = []
        for i in range(27):
            a = -pi * 0.32 + (pi * 1.42) * i / 26
            prof.append((0.095 * cos(a) + 0.012, 0.525 + 0.085 * sin(a)))
        prof = [(0.088, 0.1), (0.09, 0.3)] + prof + [(-0.07, 0.42), (-0.072, 0.28), (-0.072, 0.1)]
        rows = []
        for j in range(9):
            t = j / 8
            y = -d / 2 + 0.015 + (rear + d / 2) * t
            swell = 1 + 0.03 * sin(pi * t)
            rows.append([(sx * (w / 2 - 0.115 + p * swell), y, z - 0.012 * t) for p, z in prof])
        if sx > 0:
            rows.reverse()
        grid(rows, m, closed=True)
        # The roll's far end, closed where the back's shoulder leaves it bare.
        end = [(sx * (w / 2 - 0.115 + p), rear, z - 0.012) for p, z in prof[2:-3]]
        fan = [(i, i + 1, len(end)) for i in range(len(end) - 1)]
        mesh(m.name, [*end, (sx * (w / 2 - 0.103), rear + 0.02, 0.52)], fan if sx < 0 else [f[::-1] for f in fan], m, True)
        front = [(sx * (w / 2 - 0.115 + p), -d / 2 + 0.015, z) for p, z in prof]
        cx = sx * (w / 2 - 0.107)
        verts = front + [(cx, -d / 2 - 0.006, 0.3), (cx, -d / 2 - 0.008, 0.52)]
        n = len(front)
        faces = []
        for i in range(n):
            k = (i + 1) % n
            c = n + (1 if (front[i][2] + front[k][2]) / 2 > 0.4 else 0)
            faces.append((i, k, c) if sx > 0 else (k, i, c))
            j = (k + 1) % n
            c2 = n + (1 if (front[k][2] + front[j][2]) / 2 > 0.4 else 0)
            if c2 != c:
                faces.append((k, c2, c) if sx > 0 else (k, c, c2))
        mesh(m.name, verts, faces, m, True)
        tube(front, 0.0065, F.mohair_dark, closed=True)
        lathe(cx, -d / 2 - 0.004, 0.532, [(0, 0.011), (0.011, 0.009), (0.017, 0.002), (0.018, -0.004)], m, n=24, rot=(pi / 2, 0, 0))
    _channel_back(w, d, m)


def _channel_back(w, d, m, n=5, foot=0.09, crest=0.87):
    """The back of a club chair, one stuffed skin: a flat outside back that
    closes the arms' ends, narrowing above them to `n` upright channels
    that run up the front and over a soft arched crest."""
    ease = lambda t: t * t * (3 - 2 * t) if 0 < t < 1 else float(t >= 1)
    wide, slim = w / 2 + 0.004, (w - 0.2) / 2
    half = lambda z: wide + (slim - wide) * ease((z - 0.615) / 0.15)
    lean = lambda z: 0.2 * max(0.0, z - 0.32) ** 1.12
    rear, front = d / 2, d / 2 - 0.2
    across, up, over = 90, 22, 12
    cols = []
    for i in range(across + 1):
        u = -1 + 2 * i / across
        # Points gather toward the edges, where the stuffing turns.
        u = sin(u * pi / 2 * 0.92) / sin(pi / 2 * 0.92)
        k = (u + 1) / 2 * n
        valley = 1 - abs(sin(pi * k)) ** 0.55 if 0.5 < k < n - 0.5 else 0.0
        edge = (1 - abs(u) ** 7) ** 0.5
        top = crest - 0.075 * abs(u) ** 2.4 - 0.014 * valley - 0.045 * (1 - edge)
        col = []
        for j in range(up + 1):
            t = j / up
            z = foot + (top - 0.085 - foot) * t
            show = ease((z - 0.42) / 0.1)
            y = front + (rear - front) * 0.5 * (1 - edge) + 0.03 * valley * show - 0.018 * show * sin(pi * min(1, max(0, (z - 0.42) / (top - 0.42)))) * edge
            col.append((u * half(z), y + lean(z), z))
        y0, y1 = col[-1][1] - lean(col[-1][2]), rear - (rear - front) * 0.5 * (1 - edge) - 0.02 * edge * ease((top - 0.5) / 0.2)
        for j in range(1, over):
            a = pi * j / over
            z = top - 0.085 + 0.085 * edge * sin(a) ** 0.85
            y = (y0 + y1) / 2 - (y1 - y0) / 2 * cos(a)
            col.append((u * half(top - 0.085) * (1 - 0.012 * sin(a)), y + lean(top - 0.085) + 0.2 * (z - top + 0.085), z))
        for j in range(up + 1):
            z = top - 0.085 + (foot - top + 0.085) * j / up
            y = rear - (rear - front) * 0.5 * (1 - edge) - 0.02 * edge * ease((z - 0.5) / 0.2)
            col.append((u * half(z), y + lean(z), z))
        cols.append(col)
    rows = [list(r) for r in zip(*cols)]
    grid(rows, m)
    # The two side edges, sewn shut.
    for col, flip in ((cols[0], False), (cols[-1], True)):
        half_n = len(col) // 2
        verts = col
        faces = []
        for j in range(half_n):
            q = (j, j + 1, len(col) - 2 - j, len(col) - 1 - j)
            if q[1] < q[2]:
                faces.append(q[::-1] if not flip else q)
        mesh(m.name, verts, faces, m, True)


def tripod_table(r=0.23, h=0.56):
    """A small round occasional table on a turned stem and three feet."""
    mark("table", w=2 * r, d=2 * r, h=h, round=True)
    m = F.walnut_cabinet
    lathe(0, 0, h - 0.024, [(0, 0), (r - 0.012, 0), (r, 0.008), (r, 0.018), (r - 0.006, 0.024), (r * 0.6, 0.024)], m, n=56)
    disc(0, 0, h - 0.0005, r * 0.985, m)
    lathe(0, 0, 0.12, [(0.03, 0), (0.036, 0.03), (0.02, 0.08), (0.017, 0.2), (0.028, 0.32), (0.04, h - 0.15), (0, h - 0.144)], m, n=32)
    # Three snake feet: each a flattened bar, deep where it joins the
    # column and thin at the ankle, ending in a pad.
    for k in range(3):
        rows = []
        for i in range(15):
            t = i / 14
            out = 0.012 + 0.19 * t
            z = 0.185 - 0.17 * (t * t * (3 - 2 * t)) ** 0.9
            deep = 0.026 - 0.015 * min(1.0, t / 0.75) + 0.004 * max(0.0, t - 0.8) / 0.2
            wide = 0.0135 - 0.003 * min(1.0, t / 0.7) + 0.006 * max(0.0, t - 0.8) / 0.2
            rows.append([(out + 0.35 * deep * sin(tau * q / 14), wide * cos(tau * q / 14), max(0.0, z + deep * sin(tau * q / 14))) for q in range(14)])
        rows.append([(rows[-1][0][0] + 0.004, 0, 0.012)] * 14)
        with group((0, 0, 0), rot=(0, 0, tau * k / 3 + 0.5)):
            grid(rows, m, closed=True)


def windsor_chair():
    """A plain bow-backed Windsor side chair, seat toward -Y."""
    m = F.walnut_cabinet
    mark("seat", free=True)
    # The seat: one thick plank, shield-shaped and saddled, so its grain
    # runs straight from front to back.
    n = 56
    edge = lambda a: (_power(cos(a), 0.86) * (0.205 - 0.012 * sin(a)), _power(sin(a), 0.82) * 0.2)

    def saddle(x, y):
        q = min(1.0, hypot(x / 0.17, (y - 0.02) / 0.16))
        return -0.013 * (1 - q * q) + 0.006 * max(0.0, -y / 0.2) * max(0.0, 1 - (x / 0.05) ** 2)

    rows = [[(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q, z) for i in range(n)] for q, z in ((0.05, 0.432), (0.8, 0.432), (0.93, 0.44), (0.995, 0.456), (1.0, 0.464), (0.985, 0.47))]
    for q in (0.93, 0.82, 0.68, 0.52, 0.34, 0.17, 0.0):
        rows.append([(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q, 0.472 + saddle(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q)) for i in range(n)])
    grid(rows, m, closed=True, uv=[(0.53 + 0.42 * (p[1] / 0.42 + 0.5), 0.04 + 0.4 * (p[0] / 0.42 + 0.5)) for row in rows for p in row])
    # Turned legs, splayed, with stretchers let into their swellings.
    leg = [(0, 0), (0.0095, 0), (0.0115, 0.02), (0.0155, 0.1), (0.0185, 0.17), (0.0165, 0.215), (0.0115, 0.232), (0.0115, 0.238), (0.0165, 0.246), (0.0165, 0.254), (0.0115, 0.262), (0.0115, 0.268), (0.0165, 0.29), (0.0185, 0.325), (0.0145, 0.4), (0.0125, 0.45), (0, 0.45)]
    at = lambda x, y, z: (x * (1 - 0.38 * z / 0.445), y * (1 - 0.38 * z / 0.445), z)
    feet = [(-0.2, -0.19), (0.2, -0.19), (-0.19, 0.2), (0.19, 0.2)]
    for x, y in feet:
        lean = hypot(x, y) * 0.38 / 0.445
        with group((x, y, 0), rot=(0, atan2(-lean, 1), atan2(y, x))):
            lathe(0, 0, 0, leg, m, n=24)
    stretcher = [(0, 0), (0.0075, 0), (0.0095, 0.25), (0.0125, 0.5), (0.0095, 0.75), (0.0075, 1), (0, 1)]
    sides = []
    for sx in (-1, 1):
        a, b = at(sx * 0.2, -0.19, 0.17), at(sx * 0.19, 0.2, 0.17)
        ln = dist(a, b)
        with group(a, rot=(-pi / 2, 0, atan2(-(b[0] - a[0]), b[1] - a[1]))):
            lathe(0, 0, 0, [(r, z * ln) for r, z in stretcher], m, n=18)
        sides.append(tuple((a[q] + b[q]) / 2 for q in range(3)))
    with group(sides[0], rot=(0, pi / 2, 0)):
        lathe(0, 0, 0, [(r, z * dist(*sides)) for r, z in stretcher], m, n=18)
    # The bow: one steamed stick, both feet let into the seat, widening as
    # it rises and leaning back.
    def bow(a):
        s = max(0.0, sin(a))
        spread = _power(cos(a), 0.72) * (0.142 + 0.05 * s**0.5)
        rise = s**0.62
        return (spread, 0.112 + 0.115 * rise, 0.455 + 0.5 * rise)

    n, k = 44, 12
    path = [bow(pi * i / n) for i in range(n + 1)]
    rows = []
    for i, p in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(n, i + 1)]
        ln = dist(a, b)
        t = tuple((b[q] - a[q]) / ln for q in range(3))
        # Across the bow's own plane, and out of it.
        out = (0.0, 0.975, -0.224)
        side = (t[1] * out[2] - t[2] * out[1], t[2] * out[0] - t[0] * out[2], t[0] * out[1] - t[1] * out[0])
        sl = hypot(*side)
        side = tuple(q / sl for q in side)
        rows.append([tuple(p[q] + 0.0105 * cos(tau * j / k) * side[q] + 0.0095 * sin(tau * j / k) * out[q] for q in range(3)) for j in range(k)])
    grid(rows[::-1], m, closed=True)
    # Seven spindles, fanned from the seat to the bow.
    for q in range(-3, 4):
        foot = (q * 0.036, 0.142 - 0.0026 * q * q, 0.458)
        i = min(range(n + 1), key=lambda i: abs(path[i][0] - q * 0.05) + (1.0 if path[i][2] < 0.7 else 0.0))
        bar(foot, path[i], 0.0053, m, n=12)


def captains_chair(wood=None, seat=0.46):
    """An oak captain's chair on a swivel, front toward -Y: a dished
    saddle seat, turned spindles under a bent arm bow with a raised
    crest, and four arched feet on casters. mark('seat')."""
    wood = wood or F.walnut_cabinet
    mark("seat", free=True)
    # Feet, column and screw.
    for k in range(4):
        a = pi / 4 + k * pi / 2
        ca, sa = cos(a), sin(a)
        rows = []
        for j in range(13):
            t = j / 12
            r = 0.03 + 0.25 * t
            z = 0.235 - 0.15 * t ** 1.7 - 0.012 * sin(pi * t)
            hh, hw = 0.042 - 0.018 * t, 0.021 - 0.005 * t
            rows.append([(r * ca - v * hw * sa, r * sa + v * hw * ca, z + q * hh) for v, q in ((-0.7, -1), (0.7, -1), (1, -0.7), (1, 0.7), (0.7, 1), (-0.7, 1), (-1, 0.7), (-1, -0.7))])
        grid(rows, wood, closed=True)
        mesh(wood.name, rows[-1], [tuple(range(8))], wood, uv=[(0.6 + 0.02 * v, 0.2 + 0.02 * q) for v, q in ((-0.7, -1), (0.7, -1), (1, -0.7), (1, 0.7), (0.7, 1), (-0.7, 1), (-1, 0.7), (-1, -0.7))])
        r = 0.268
        lathe(r * ca, r * sa, 0.05, [(0, 0), (0.011, 0), (0.011, 0.034), (0, 0.034)], studio.iron, n=16)
        with group((r * ca, r * sa, 0.026), rot=(0, 0, a + 0.7 * k)):
            cyl(0, 0, 0, 0.026, 0.02, F.rubber, rot=(0, pi / 2, 0), n=24)
            for sx in (-1, 1):
                box(sx * 0.0135, 0, 0.014, 0.003, 0.02, 0.034, studio.iron, 0.001)
    lathe(0, 0, 0.17, [(0, 0), (0.034, 0), (0.045, 0.014), (0.045, 0.06), (0.036, 0.09), (0.028, 0.12), (0, 0.12)], wood, n=32)
    cyl(0, 0, 0.33, 0.014, 0.12, studio.iron, n=20)
    box(0, 0, seat - 0.05, 0.24, 0.24, 0.022, studio.iron, 0.004)
    # The saddle: dished either side of a low pommel.
    n, rings = 56, 9
    edge = lambda a: (_power(cos(a), 0.72) * 0.225, _power(sin(a), 0.72) * 0.212 + 0.004)

    def dish(x, y):
        r = min(1.0, hypot(x / 0.2, (y - 0.03) / 0.185))
        return -0.017 * (1 - r * r) + 0.011 * max(0.0, -y / 0.2) * max(0.0, 1 - (x / 0.055) ** 2)

    rows = [[(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q, seat - 0.036) for i in range(n)] for q in (0.05, 0.9)]
    rows += [[(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q, seat + z) for i in range(n)] for q, z in ((0.985, -0.03), (1.0, -0.018), (0.995, -0.006))]
    for j in range(rings):
        q = 0.965 * (1 - j / rings)
        rows.append([(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q, seat + dish(edge(tau * i / n)[0] * q, edge(tau * i / n)[1] * q)) for i in range(n)])
    rows.append([(0.004 * cos(tau * i / n), 0.004 * sin(tau * i / n), seat + dish(0, 0)) for i in range(n)])
    flat = [(0.545 + 0.4 * (p[0] / 0.45 + 0.5), 0.04 + 0.4 * (p[1] / 0.44 + 0.5)) for row in rows for p in row]
    grid(rows, wood, closed=True, uv=flat)
    # The bow: a flat arm bent round the back, hands at its ends.
    bow_z = seat + 0.235
    plan = []
    for i in range(41):
        t = -1 + 2 * i / 40
        a = t * 0.5 * pi
        if abs(t) > 0.62:
            q = (abs(t) - 0.62) / 0.38
            s = 1 if t > 0 else -1
            a0 = 0.62 * 0.5 * pi
            plan.append((s * (0.262 * sin(a0) + 0.036 * q), 0.03 + 0.225 * cos(a0) - 0.29 * q, abs(t)))
        else:
            plan.append((0.262 * sin(a), 0.03 + 0.225 * cos(a), abs(t)))
    rows = []
    for i, (x, y, t) in enumerate(plan):
        p, q = plan[max(0, i - 1)], plan[min(len(plan) - 1, i + 1)]
        ln = hypot(q[0] - p[0], q[1] - p[1])
        nx, ny = (q[1] - p[1]) / ln, -(q[0] - p[0]) / ln
        hand = max(0.0, (t - 0.72) / 0.28)
        hw = 0.026 + 0.017 * sin(pi * min(1, hand) * 0.62) if t < 0.999 else 0.03
        hh = 0.0125
        rows.append([(x + nx * u * hw, y + ny * u * hw, bow_z + v * hh) for u, v in ((-0.8, -1), (0.8, -1), (1, -0.5), (1, 0.5), (0.8, 1), (-0.8, 1), (-1, 0.5), (-1, -0.5))])
    grid(rows[::-1], wood, closed=True)
    for row, turn in ((rows[0], 1), (rows[-1], -1)):
        mesh(wood.name, row, [tuple(range(8))[::turn]], wood, uv=[(0.6 + 0.02 * u, 0.2 + 0.008 * v) for u, v in ((-0.8, -1), (0.8, -1), (1, -0.5), (1, 0.5), (0.8, 1), (-0.8, 1), (-1, 0.5), (-1, -0.5))])
    # The raised crest on the bow's back, leaning, its top a long arch.
    rows = []
    for i in range(29):
        t = -1 + 2 * i / 28
        a = t * 0.56 * 0.5 * pi
        x, y = 0.262 * sin(a), 0.03 + 0.225 * cos(a)
        ox, oy = sin(a), cos(a)
        rise = 0.125 * (1 - abs(t) ** 3.2) + 0.012
        row = []
        for off, zz in ((-0.013, 0.0), (-0.012, rise * 0.5), (-0.008, rise * 0.93), (0.0, rise), (0.008, rise * 0.93), (0.012, rise * 0.5), (0.013, 0.0)):
            out = off + 0.018 * (zz / 0.137) ** 1.2
            row.append((x + ox * out, y + oy * out, bow_z + 0.01 + zz))
        rows.append(row)
    grid(rows[::-1], wood, uv=[(0.52 + 0.46 * i / 28, 0.05 + 0.05 * k) for i in range(29) for k in range(7)])
    # Spindles, leaning out from the seat to the bow.
    turned = [(0.0065, 0), (0.0075, 0.01), (0.0105, 0.055), (0.0072, 0.075), (0.0115, 0.083), (0.0072, 0.091), (0.0085, 0.1), (0.013, 0.135), (0.0085, 0.17), (0.0072, 0.182), (0.011, 0.19), (0.0072, 0.198), (0.0068, 0.24)]
    for t in (-0.9, -0.74, -0.56, -0.38, -0.19, 0, 0.19, 0.38, 0.56, 0.74, 0.9):
        i = min(range(41), key=lambda i: abs(-1 + 2 * i / 40 - t))
        x, y, _ = plan[i]
        fx, fy = x * 0.8, (y - 0.03) * 0.82 + 0.008
        p, q = (fx, fy, seat - 0.008), (x, y, bow_z - 0.006)
        ln = dist(p, q)
        tilt = atan2(hypot(q[0] - p[0], q[1] - p[1]), q[2] - p[2])
        with group(p, rot=(0, tilt, atan2(q[1] - p[1], q[0] - p[0]))):
            lathe(0, 0, 0, [(r, z * ln / 0.24) for r, z in turned], wood, n=18)


def floor_lamp(h=1.62, watts=9.0):
    """A turned brass floor lamp with a pleated silk shade, lit."""
    mark("furniture", w=0.42, d=0.42, h=h, round=True)
    lathe(0, 0, 0, [(0, 0), (0.14, 0), (0.145, 0.01), (0.12, 0.022), (0.05, 0.034), (0.026, 0.06), (0.016, 0.09), (0.013, 0.12), (0.013, 0.6), (0.022, 0.62), (0.026, 0.64), (0.016, 0.67), (0.012, 0.7), (0.012, h - 0.36), (0.02, h - 0.34), (0.014, h - 0.31), (0, h - 0.3)], aged, n=40)
    n = 60
    z0, z1, r0, r1 = h - 0.31, h, 0.225, 0.125
    outer, inner = [], []
    for j in range(7):
        t = j / 6
        r = r0 + (r1 - r0) * (1 - (1 - t) ** 1.6)
        outer.append([((r + 0.0028 * (-1) ** i) * cos(tau * i / n), (r + 0.0028 * (-1) ** i) * sin(tau * i / n), z0 + (z1 - z0) * t) for i in range(n)])
        inner.append([((r - 0.004) * cos(tau * i / n), (r - 0.004) * sin(tau * i / n), z0 + (z1 - z0) * t) for i in range(n)])
    grid(outer, F.silk_shade, closed=True)
    grid(inner[::-1], F.silk_shade, closed=True)
    for r, z in ((r0, z0), (r1, z1)):
        ring(0, 0, z, r, 0.0045, F.mohair_dark, n=48)
    for i in range(72):
        a = tau * i / 72
        bar((r0 * cos(a), r0 * sin(a), z0), (r0 * cos(a), r0 * sin(a), z0 - 0.034), 0.0021, F.mohair_dark, n=5)
    light((0, 0, z0 + 0.05), watts, "ffd49a", 0.06)
    light((0, 0, z1 + 0.02), watts * 0.4, "ffd49a", 0.05, (0, 0, z1 + 1), 1.4)


def braided_rug(a=1.25, b=0.95, colours=None):
    """An oval rag rug: one braid coiled out from the middle, its colour
    changing every few turns, flat on z = 0."""
    colours = colours or (F.rug_a, F.rug_b, F.rug_c, F.rug_b)
    pitch = 0.034
    core = a - b
    # The sewn underside shows dark in the gaps between turns, never floor.
    edge = [(core + (b - 0.03) * cos(t), (b - 0.03) * sin(t)) for t in (-pi / 2 + pi * i / 24 for i in range(25))]
    edge += [(-x, -y) for x, y in edge]
    grid([[(x * k, y * k, 0.0035) for x, y in edge] for k in (1, 0.8, 0.6, 0.4, 0.2, 0.001)][::-1], F.rug_under, closed=True)
    turns = int(b / pitch)
    for k in range(turns):
        r = (k + 0.6) * pitch
        n = max(24, int((2 * pi * r + 4 * core) / 0.05))
        pts = []
        for i in range(n):
            s = (2 * pi * r + 4 * core) * i / n
            # A stadium: two straights and two half rounds.
            if s < 2 * core:
                p = (-core + s, -r)
            elif s < 2 * core + pi * r:
                t = (s - 2 * core) / r - pi / 2
                p = (core + r * cos(t), r * sin(t))
            elif s < 4 * core + pi * r:
                p = (core - (s - 2 * core - pi * r), r)
            else:
                t = (s - 4 * core - pi * r) / r + pi / 2
                p = (-core + r * cos(t), r * sin(t))
            pts.append((p[0], p[1], 0.008 + 0.0025 * (-1) ** i))
        m = colours[(k // 3) % len(colours)]
        rows = []
        for i, (x, y, z) in enumerate(pts):
            q, p = pts[(i + 1) % n], pts[i - 1]
            dx, dy = q[0] - p[0], q[1] - p[1]
            ln = hypot(dx, dy) or 1
            nx, ny = dy / ln, -dx / ln
            w = pitch * 0.52 * (1 + 0.1 * (-1) ** i)
            rows.append([(x + nx * w * c, y + ny * w * c, z * 0.2 + 0.0135 * (1 - c * c) ** 0.5 + 0.0015 * (-1) ** (i + (c > 0))) for c in (-1, -0.6, 0, 0.6, 1)])
        rows.append(rows[0])
        grid(rows, m)


def shag_rug(w=2.0, d=1.5, seed=70, m=None, dark=None, step=0.0165):
    """A deep shag rug, flat on z = 0: yarn tufts about `step` apart, each
    its own blunt strand, flopping over in drifts the way a walked-on pile
    does, over a darker woven back."""
    m, dark = m or F.shag, dark or m or F.shag
    rnd = Random(seed)
    rows = []
    for j in range(13):
        v = -1 + j / 6
        rows.append([((-1 + i / 9) * (w / 2 - 0.02) * (1 - 0.03 * v**8), v * (d / 2 - 0.02), 0.004 if 0 < i < 18 and 0 < j < 12 else 0.001) for i in range(19)])
    grid(rows, dark)
    verts, faces = [], []
    nx, ny = int(w / step), int(d / (step * 0.87))
    p = [rnd.uniform(0, tau) for _ in range(4)]
    for j in range(ny):
        for i in range(nx):
            x = ((i + 0.5 * (j % 2) + rnd.uniform(-0.3, 0.3)) / nx - 0.5) * (w - 0.03) + 0.004
            y = ((j + 0.5 + rnd.uniform(-0.3, 0.3)) / ny - 0.5) * (d - 0.03)
            # Rounded corners.
            cx, cy = max(0.0, abs(x) - w / 2 + 0.09), max(0.0, abs(y) - d / 2 + 0.09)
            if hypot(cx, cy) > 0.088:
                continue
            # The pile's lay drifts across the rug; the rim flops outward.
            lay = 2.2 * sin(2.1 * x + p[0]) + 1.9 * sin(2.9 * y + 1.3 * x + p[1]) + rnd.gauss(0, 0.75)
            lean = 0.62 + 0.28 * sin(3.7 * x + p[2]) * sin(4.3 * y + p[3]) + rnd.uniform(-0.2, 0.25)
            rim = min(w / 2 - abs(x), d / 2 - abs(y))
            if rim < 0.035:
                lay = (0 if x > 0 else pi) if w / 2 - abs(x) < d / 2 - abs(y) else (pi / 2 if y > 0 else -pi / 2)
                lay += rnd.gauss(0, 0.5)
                lean = 1.15
            length = rnd.uniform(0.034, 0.05)
            r = rnd.uniform(0.0044, 0.0056)
            twist = rnd.uniform(0, tau)
            base = len(verts)
            dx, dy = cos(lay), sin(lay)
            # Three rings of three up a strand that rises, then flops over:
            # each ring lies square to the strand there.
            for t, tip, rr in ((0.0, 0.25, 1.0), (0.5, 0.9, 1.05), (1.0, 1.5, 0.85)):
                out = length * sin(lean) * t**1.5
                up = length * cos(lean) * (t * 1.7 - 0.7 * t * t) + 0.003
                bend = lean * tip
                for q in range(3):
                    a = twist + q * tau / 3
                    u, v = r * rr * cos(a), r * rr * sin(a)
                    side = out + u * cos(bend)
                    verts.append((x + dx * side - dy * v, y + dy * side + dx * v, max(0.0015, up - u * sin(bend))))
            for q in range(3):
                k = (q + 1) % 3
                faces.append((base + q, base + k, base + 3 + k, base + 3 + q))
                faces.append((base + 3 + q, base + 3 + k, base + 6 + k, base + 6 + q))
            faces.append((base + 6, base + 7, base + 8))
    return mesh("Shag pile", verts, faces, m, True)


def console_television(w=1.12, d=0.44, h=0.82, screen="tv-screen", knob="tv-knob"):
    """A 1960s console television, front to -Y: a walnut lowboy on tapered
    legs, a bulging picture tube in a gilt mask, a speaker panel in woven
    cloth, a channel dial (item `knob`) and rabbit-ear aerial. The glass is
    item `screen`; the game lights it. mark('furniture')."""
    mark("furniture", w=w, d=d, h=h)
    wood = F.walnut_cabinet
    f = -d / 2
    leg = 0.2
    for sx in (-1, 1):
        for y in (f + 0.07, d / 2 - 0.07):
            with group((sx * (w / 2 - 0.1), y, leg), rot=(0.09 if y > 0 else -0.09, -sx * 0.1, 0)):
                lathe(0, 0, -leg, [(0, 0), (0.0115, 0), (0.012, 0.022), (0.024, leg + 0.01), (0, leg + 0.01)], wood, n=20)
                lathe(0, 0, -leg, [(0.0125, 0), (0.013, 0.03), (0, 0.03)], brass, n=20)
    zc = (leg + h) / 2
    H = h - leg
    # The case: four boards round a recessed face.
    box(0, 0, h - 0.014, w, d, 0.028, wood, 0.005)
    box(0, 0, leg + 0.014, w, d, 0.028, wood, 0.005)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.013), 0, zc, 0.026, d, H - 0.05, wood, 0.004)
    box(0, 0.02, zc, w - 0.05, d - 0.05, H - 0.055, F.slot_dark, 0)
    y = f + 0.02
    tw = w * 0.62
    cx = -w / 2 + 0.03 + tw / 2
    # The tube mask and the glass.
    box(cx, y, zc, tw - 0.01, 0.012, H - 0.066, F.tv_mask, 0.004)
    sw, sh = tw - 0.09, H - 0.15
    frame_m = brass
    with item(screen):
        rows = []
        for j in range(25):
            v = -1 + j / 12
            row = []
            for i in range(33):
                u = -1 + i / 16
                k = 1 - 0.06 * v * v
                l = 1 - 0.06 * u * u
                row.append((cx + u * sw / 2 * k, y - 0.008 - 0.03 * (1 - u * u) * (1 - v * v), zc + v * sh / 2 * l))
            rows.append(row)
        grid(rows, F.tv_glass, name="tv-glass", uv=[(i / 32, j / 24) for j in range(25) for i in range(33)])
    pts = []
    for i in range(64):
        a = tau * i / 64
        pts.append((cx + _power(cos(a), 0.28) * (sw / 2 + 0.004), y - 0.01, zc + _power(sin(a), 0.28) * (sh / 2 + 0.004)))
    tube(pts, 0.0065, frame_m, closed=True)
    # Speaker cloth, slats and the controls.
    sx0, sx1 = cx + tw / 2 + 0.008, w / 2 - 0.032
    sc, spw = (sx0 + sx1) / 2, sx1 - sx0
    box(sc, y, leg + 0.03 + 0.15, spw, 0.012, 0.29, F.grille_cloth, 0)
    for k in range(7):
        box(sc, y - 0.01, leg + 0.055 + k * 0.042, spw, 0.012, 0.009, wood, 0.002)
    top = h - 0.034
    box(sc, y, (leg + 0.33 + top) / 2, spw, 0.014, top - leg - 0.34, F.tv_mask, 0.003)
    rot = (pi / 2, 0, 0)
    kz = top - 0.11
    lathe(sc, y - 0.0075, kz, [(0.082, 0), (0.082, 0.002), (0, 0.002)], F.worn_steel, n=56, rot=rot)
    for k in range(12):
        a = pi / 2 - tau * k / 12
        studio.text(str(k + 2), sc + 0.067 * cos(a), y - 0.0102, kz + 0.067 * sin(a), 0.019, studio.ink, "Sans-Bold")
    with item(knob):
        lathe(sc, y - 0.0095, kz, [(0.052, 0), (0.052, 0.01), (0.047, 0.022), (0, 0.024)], F.bakelite, n=48, rot=rot)
        lathe(sc, y - 0.0095, kz, [(0.036, 0.0235), (0.036, 0.026), (0, 0.026)], brass, n=40, rot=rot)
        box(sc, y - 0.041, kz, 0.013, 0.014, 0.064, F.bakelite, 0.004)
        box(sc, y - 0.0484, kz + 0.02, 0.003, 0.001, 0.018, F.enamel_white, 0)
        # The pointer on its skirt, close by the numbers, so it reads right
        # from above too.
        mesh(F.enamel_white.name, [(sc - 0.0042, y - 0.0205, kz + 0.0385), (sc + 0.0042, y - 0.0205, kz + 0.0385), (sc, y - 0.0145, kz + 0.0545), (sc, y - 0.0095, kz + 0.04)], [(0, 1, 2), (0, 2, 3), (2, 1, 3)], F.enamel_white)
    for k in (-1, 0, 1):
        lathe(sc + k * 0.055, y - 0.006, leg + 0.365, [(0.013, 0), (0.013, 0.008), (0.01, 0.014), (0, 0.015)], brass, n=24, rot=rot)
    # Rabbit ears.
    with group((-w * 0.12, 0.03, h)):
        lathe(0, 0, 0, [(0, 0), (0.055, 0), (0.055, 0.01), (0.03, 0.035), (0.013, 0.045), (0, 0.047)], F.bakelite, n=36)
        for sx, lean in ((-1, 0.62), (1, 0.42)):
            tip = (sx * 0.56 * sin(lean) * 1.1, 0.03, 0.04 + 0.56 * cos(lean))
            bar((sx * 0.008, 0, 0.042), tuple(0.5 * (a + b) for a, b in zip((sx * 0.008, 0, 0.042), tip)), 0.0034, F.worn_steel, n=10)
            bar((sx * 0.008, 0, 0.042), tip, 0.0021, F.worn_steel, n=8)
            ball(*tip, 0.006, 0.006, 0.006, F.worn_steel, n=12)


def beanbag(r=0.44, h=0.62, m=None, seed=7):
    """A vinyl beanbag slumped into a seat facing -Y: six panels, piped
    along the seams, gathered under a button."""
    m = m or F.vinyl_orange
    mark("seat", free=True)
    rows = []
    n = 72
    shape = _curve([(0.0, 0.0, 0.0), (0.7, 0.0, 0.0), (0.96, 0.0, 0.03), (1.06, 0.0, 0.16), (1.04, 0.0, 0.32), (0.93, 0.0, 0.52), (0.72, 0.0, 0.72), (0.42, 0.0, 0.88), (0.17, 0.0, 0.97), (0.0, 0.0, 1.0)], 26)

    def place(k, t, a):
        seam = 1 - 0.022 * abs(cos(3 * a)) ** 20
        wr = 1 + 0.02 * sin(9 * a + 7 * t) * sin(5 * t + 3 * a) + 0.012 * sin(17 * a) * max(0.0, t - 0.6)
        x = r * k * cos(a) * seam * wr
        y = r * k * sin(a) * seam * wr + 0.15 * t * t
        dent = max(0.0, 1 - ((x / (r * 0.72)) ** 2 + ((y + 0.13) / (r * 0.7)) ** 2)) ** 0.8
        return x, y, max(0.0, h * t - 0.2 * dent * t)

    for k, _, t in shape:
        rows.append([place(k, t, tau * i / n) for i in range(n)])
    grid(rows, m, closed=True)
    for j in range(6):
        # Piping, half sunk in each seam, from the floor to the button.
        run = [place(k, t, pi * j / 3) for k, _, t in shape if t > 0.02 and k > 0.03]
        tube(run, 0.0048, m)
    # The covered button where its panels meet, sewn down on the peak.
    dent = max(0.0, 1 - (0.28 / (r * 0.7)) ** 2) ** 0.8
    lathe(0, 0.15, h - 0.2 * dent - 0.012, [(0, 0.017), (0.012, 0.016), (0.021, 0.012), (0.025, 0.005), (0.025, -0.004)], m, n=28)


def pole_lamp(h=2.05, watts=5.0):
    """A 1960s floor lamp: three spun cones on a brass pole, lit."""
    mark("furniture", w=0.34, d=0.34, h=h, round=True)
    # A weighted foot on a rubber ring, turned down from a dome to a collar.
    cyl(0, 0, 0.004, 0.146, 0.008, F.black_plastic, n=48)
    lathe(0, 0, 0.008, [(0, 0), (0.15, 0), (0.153, 0.005), (0.15, 0.013), (0.125, 0.021), (0.08, 0.03), (0.04, 0.041), (0.022, 0.058), (0.018, 0.075), (0, 0.075)], brass, n=64)
    bar((0, 0, 0.07), (0, 0, h), 0.0105, brass, n=20)
    ball(0, 0, h, 0.016, 0.016, 0.016, brass, n=20)
    for k, (z, a, m) in enumerate(((h - 0.14, 1.85, F.vinyl_orange), (h - 0.44, 0.85, F.enamel_white), (h - 0.74, 0.0, F.enamel_green))):
        d = (cos(a), sin(a))
        bar((0, 0, z), (d[0] * 0.07, d[1] * 0.07, z), 0.006, brass, n=12)
        with group((d[0] * 0.085, d[1] * 0.085, z), rot=(0, 0, a + pi / 2)):
            with group((0, 0, 0), rot=(0.65, 0, 0)):
                rot = (pi / 2, 0, 0)
                lathe(0, 0.03, 0, [(0, -0.012), (0.02, -0.01), (0.026, 0.0), (0.034, 0.05), (0.066, 0.17), (0.0645, 0.17), (0.032, 0.05), (0.022, 0.01), (0, 0.006)], m, n=40, rot=rot)
                ball(0, -0.1, 0, 0.026, 0.032, 0.026, studio.opalescent, n=20)
        light((d[0] * 0.24, d[1] * 0.24, z - 0.12), watts, "ffd9a4", 0.04, (d[0] * 1.0, d[1] * 1.0, z - 0.9), 1.5)


def starburst_clock(r=0.3):
    """A 1960s sunburst wall clock on a +Y wall at y = 0: brass and walnut
    rays round a small dial, hands at ten past ten."""
    rot = (pi / 2, 0, 0)
    for k in range(24):
        a = tau * k / 24
        ln = r if k % 2 == 0 else r * 0.74
        with group((0, -0.02, 0), rot=(0, -a, 0)):
            box((0.09 + ln) / 2, 0, 0, ln - 0.09, 0.005 if k % 2 else 0.009, 0.008 if k % 2 else 0.018, brass if k % 2 else F.walnut_cabinet, 0.002)
            if k % 2 == 0:
                ball(ln, 0, 0, 0.011, 0.008, 0.011, brass, n=16)
    lathe(0, 0, 0, [(0.1, 0), (0.1, 0.028), (0.094, 0.036), (0.088, 0.03), (0, 0.03)], brass, n=56, rot=rot)
    lathe(0, 0, 0, [(0, 0.031), (0.088, 0.031)], F.enamel_white, n=48, rot=rot)
    for k in range(12):
        a = tau * k / 12
        with group((0.072 * sin(a), -0.0315, 0.072 * cos(a)), rot=(0, a, 0)):
            box(0, 0, 0, 0.004, 0.0008, 0.016 if k % 3 == 0 else 0.009, studio.ink, 0)
    for a, ln, t in ((-1.02, 0.045, 0.006), (1.05, 0.066, 0.004)):
        with group((0, -0.0335, 0), rot=(0, a, 0)):
            box(0, 0, ln / 2 - 0.006, t, 0.001, ln, studio.black, 0)
    lathe(0, 0, 0, [(0.007, 0.03), (0.007, 0.037), (0, 0.038)], brass, n=16, rot=rot)


def on_air(name="on-air"):
    """A studio warning light on a +Y wall at y = 0: a steel box with a lit
    red glass front lettered ON AIR (item `name`)."""
    box(0, -0.055, 0, 0.56, 0.11, 0.2, studio.black, 0.012)
    trim(0, -0.112, 0, 0.55, 0.19, 0.018, 0.014, F.worn_steel)
    with item(name):
        box(0, -0.111, 0, 0.512, 0.004, 0.152, F.on_air_glass, 0)
        studio.text("ON AIR", 0, -0.1145, 0, 0.125, F.on_air_type, "Sans-Bold", spacing=1.08)


def program_log(w=2.3, h=1.2, rows=6, z=1.72):
    """A radio station's program log as a wall board, on a +Y wall at
    y = 0: ruled rows with a brass rail for each entry. Returns the rows'
    centre heights, top first; the game hangs the entries."""
    box(0, -0.016, z, w, 0.032, h, F.log_green, 0.003)
    trim(0, -0.02, z, w + 0.05, h + 0.05, 0.032, 0.044, oak)
    top = z + h / 2 - 0.2
    step = (h - 0.25) / rows
    out = []
    for i in range(rows):
        zz = top - (i + 0.5) * step
        out.append(zz)
        box(-w / 2 + 0.15, -0.0325, zz, 0.2, 0.002, step * 0.72, F.board_field, 0)
        studio.text(str(i + 1), -w / 2 + 0.15, -0.0345, zz, step * 0.62, None, "Serif-Bold")
        box(0.1, -0.0325, zz, w - 0.36, 0.002, step * 0.78, F.slot_dark, 0)
        for s in (-1, 1):
            box(0.1, -0.036, zz + s * step * 0.43, w - 0.34, 0.01, 0.011, brass, 0.002)
    return out


def capitol(w=1.3, lawn=None, wrap=None):
    """A model of Minnesota's State Capitol, front to -Y, on z = 0: about
    1.3 m wide, 0.72 m deep over its terrace and 0.76 m tall. White marble
    over a grey granite foot, three pavilions, an arcade and gallery over
    the front steps with six statues and the golden horses above them, a
    colonnaded drum and a tall ribbed dome under a lantern, on a lawn with
    walks and young elms. `lawn` and `wrap` (u0, v0, u1, v1) lay a
    photograph of turf over the grass."""
    s = w / 1.3
    marble, granite, gold = F.model_marble, F.model_granite, F.model_gold
    with group((0, 0, 0), scale=(s, s, s)):
        # Terrace and lawn, the grass a flocked sheet in small cells.
        box(0, 0, 0.0085, 1.44, 0.84, 0.017, F.tie_wood, 0.003)
        rnd = Random(1905)
        nx, ny = 72, 42
        rows = [[(-0.715 + 1.43 * i / nx, -0.415 + 0.83 * j / ny, 0.0172 if i in (0, nx) or j in (0, ny) else 0.0185 + rnd.uniform(0, 0.0007)) for i in range(nx + 1)] for j in range(ny + 1)]
        uv = None
        if wrap:
            u0, v0, u1, v1 = wrap
            uv = [(u0 + (u1 - u0) * (0.02 + 0.96 * j / ny), v0 + (v1 - v0) * (0.02 + 0.96 * i / nx)) for j in range(ny + 1) for i in range(nx + 1)]
        grid(rows, lawn or F.model_lawn, uv=uv)
        # Walks: up to the steps, across the front and round the wings.
        for x, y, ww, dd in ((0, -0.372, 0.15, 0.085), (-0.385, -0.345, 0.62, 0.018), (0.385, -0.345, 0.62, 0.018), (-0.686, 0.03, 0.018, 0.732), (0.686, 0.03, 0.018, 0.732)):
            box(x, y, 0.0185, ww, dd, 0.0032, granite, 0.0006)
        box(0, -0.02, 0.027, 1.3, 0.62, 0.018, granite, 0.003)
        z0 = 0.036

        def window(x, z, y, w_=0.017, h_=0.036, arch=False, rot=None):
            box(x, y, z, w_, 0.002, h_, F.model_glass, 0)
            box(x, y - 0.0016, z + h_ / 2 + 0.0035, w_ + 0.009, 0.004, 0.0035, marble, 0)
            box(x, y - 0.0016, z - h_ / 2 - 0.002, w_ + 0.007, 0.004, 0.003, marble, 0)
            if arch:
                lathe(x, y + 0.001, z + h_ / 2, [(0, 0.0014), (w_ / 2, 0.0014), (w_ / 2, 0)], F.model_glass, n=20, rot=(pi / 2, 0, 0))

        def block(x0, x1, y0, y1, height, bays, face=-1, roof=True):
            """A wing: granite basement, two storeys of marble, cornice and
            balustrade; windows on its front and back."""
            cx, cy, W, D = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
            box(cx, cy, z0 + 0.024, W + 0.01, D + 0.01, 0.048, granite, 0.002)
            box(cx, cy, z0 + 0.048 + (height - 0.048) / 2, W, D, height - 0.048, marble, 0.001)
            zt = z0 + height
            box(cx, cy, zt, W + 0.022, D + 0.022, 0.009, marble, 0.002)
            box(cx, cy, z0 + 0.052, W + 0.012, D + 0.012, 0.006, marble, 0.001)
            for sy, y in ((-1, y0), (1, y1)):
                box(cx, y + sy * 0.004, zt + 0.021, W + 0.004, 0.006, 0.004, marble, 0)
                n = int(W / 0.0125)
                for k in range(n):
                    box(x0 + (k + 0.5) * W / n, y + sy * 0.004, zt + 0.012, 0.0045, 0.004, 0.014, marble, 0)
            for sx, x in ((-1, x0), (1, x1)):
                box(x + sx * 0.004, cy, zt + 0.021, 0.006, D + 0.004, 0.004, marble, 0)
                n = int(D / 0.0125)
                for k in range(n):
                    box(x + sx * 0.004, y0 + (k + 0.5) * D / n, zt + 0.012, 0.004, 0.0045, 0.014, marble, 0)
            for k in range(bays):
                x = x0 + (k + 0.5) * W / bays
                for y, sgn in ((y0 - 0.001, 1), (y1 + 0.001, -1)):
                    with group((x, y, 0), rot=(0, 0, 0 if sgn > 0 else pi)):
                        window(0, z0 + 0.026, -0.005, 0.014, 0.02)
                        window(0, z0 + 0.088, 0, 0.019, 0.044)
                        window(0, z0 + 0.147, 0, 0.018, 0.034)
                for q in (0,):
                    # Pilasters between bays, front and back.
                    for y, sgn in ((y0, -1), (y1, 1)):
                        if k:
                            box(x0 + k * W / bays, y + sgn * 0.002, z0 + 0.114, 0.007, 0.006, height - 0.066, marble, 0.001)
            return zt

        top = block(-0.44, 0.44, -0.115, 0.115, 0.19, 15)
        for sx in (-1, 1):
            x0, x1 = (0.44, 0.63) if sx > 0 else (-0.63, -0.44)
            block(x0, x1, -0.165, 0.165, 0.2, 5)
            # A shallow dome over each end pavilion.
            lathe(sx * 0.535, 0, z0 + 0.2, [(0.062, 0), (0.062, 0.012), (0.056, 0.016), (0.048, 0.03), (0.028, 0.044), (0.008, 0.05), (0.006, 0.058), (0, 0.06)], marble, n=40)
            for k in range(4):
                for sy in (-1, 1):
                    window_x = sx * 0.6321
                    box(window_x, sy * (0.03 + 0.07 * (k % 2)), z0 + (0.088 if k < 2 else 0.147), 0.002, 0.018, 0.04, F.model_glass, 0)
        # The middle: the chamber block behind, the front pavilion.
        block(-0.12, 0.12, 0.115, 0.29, 0.2, 5)
        P0, P1, FY = -0.185, 0.185, -0.2
        box(0, (FY - 0.115) / 2, z0 + 0.024, P1 - P0 + 0.01, -0.115 - FY + 0.01, 0.048, granite, 0.002)
        box(0, (FY + 0.03 - 0.115) / 2, z0 + 0.12, P1 - P0, -0.115 - FY - 0.03, 0.15, marble, 0.001)
        # Seven arches over the steps: piers, and the wall over them.
        n = 7
        bay = (P1 - P0) / n
        for k in range(n + 1):
            x = P0 + k * bay
            box(x, FY + 0.012, z0 + 0.077, 0.013, 0.024, 0.058, marble, 0.001)
            box(x, FY + 0.0135, z0 + 0.119, 0.013, 0.025, 0.03, marble, 0)
        for k in range(n):
            x = P0 + (k + 0.5) * bay
            r = bay / 2 - 0.0065
            pts, m_ = [], 14
            for i in range(m_ + 1):
                a = pi * i / m_
                pts.append((x + r * cos(a), z0 + 0.1 + r * sin(a)))
            hi = z0 + 0.134
            rows = [[(px, FY, pz) for px, pz in pts], [(x + bay / 2 * (1 - 2 * i / m_), FY, hi) for i in range(m_ + 1)]]
            grid(rows, marble, smooth=False)
            grid([[(px, FY, pz) for px, pz in pts], [(px, FY + 0.03, pz) for px, pz in pts]][::-1], marble)
            box(x, FY + 0.0305, z0 + 0.082, 0.024, 0.002, 0.066, F.model_glass, 0)
        box(0, FY + 0.004, z0 + 0.136, P1 - P0 + 0.016, 0.03, 0.006, marble, 0.001)
        # The gallery of paired columns above.
        for k in range(n + 1):
            x = P0 + 0.004 + k * (P1 - P0 - 0.008) / n
            for q in (-0.0042, 0.0042):
                lathe(x + q, FY + 0.009, z0 + 0.139, [(0.0038, 0), (0.0038, 0.002), (0.0029, 0.003), (0.0025, 0.038), (0.0037, 0.041), (0.0037, 0.043), (0, 0.043)], marble, n=12)
        for k in range(n):
            x = P0 + (k + 0.5) * bay
            box(x, FY + 0.0295, z0 + 0.158, 0.022, 0.002, 0.036, F.model_glass, 0)
        zt = z0 + 0.186
        box(0, -0.15, zt, P1 - P0 + 0.024, 0.115, 0.011, marble, 0.002)
        box(0, -0.146, zt + 0.018, P1 - P0, 0.1, 0.028, marble, 0.002)
        for k in range(6):
            # Six statues on the cornice.
            x = P0 + 0.032 + k * (P1 - P0 - 0.064) / 5
            lathe(x, FY - 0.002, zt + 0.0055, [(0, 0), (0.0062, 0), (0.0062, 0.005), (0.0048, 0.006), (0.0055, 0.014), (0.0042, 0.02), (0.005, 0.025), (0.0022, 0.0285), (0.003, 0.032), (0, 0.0365)], marble, n=14)
        # Steps, spreading.
        for k in range(12):
            box(0, FY - 0.005 - 0.0115 * k, (z0 + 0.044 - k * 0.0036) / 2 + 0.008, 0.3 + 0.008 * k, 0.0125, z0 + 0.03 - k * 0.0036, granite, 0)
        for sx in (-1, 1):
            box(sx * 0.206, FY - 0.045, z0 + 0.012, 0.02, 0.1, 0.05, granite, 0.002)
            lathe(sx * 0.206, FY - 0.085, z0 + 0.036, [(0.008, 0), (0.0045, 0.008), (0.003, 0.03), (0.0055, 0.034), (0.0055, 0.044), (0, 0.047)], F.worn_steel, n=14)
        # The golden horses, on their own plinth before the dome.
        box(0, -0.162, zt + 0.042, 0.098, 0.046, 0.022, marble, 0.002)
        quadriga(0, -0.163, zt + 0.053, gold)
        # Drum, colonnade, dome, lantern.
        zb = z0 + 0.2
        box(0, 0.005, zb + 0.014, 0.265, 0.25, 0.05, marble, 0.003)
        lathe(0, 0.005, zb + 0.038, [(0.122, 0), (0.122, 0.018), (0.117, 0.02), (0.117, 0.03), (0, 0.03)], marble, n=64)
        for k in range(12):
            a = tau * k / 12 + pi / 12
            for da in (-0.052, 0.052):
                lathe(0.105 * cos(a + da), 0.005 + 0.105 * sin(a + da), zb + 0.068, [(0.0056, 0), (0.0056, 0.003), (0.0042, 0.005), (0.0037, 0.062), (0.0055, 0.067), (0.0055, 0.07), (0, 0.07)], marble, n=14)
            b = tau * k / 12
            with group((0.0862 * cos(b), 0.005 + 0.0862 * sin(b), zb + 0.1), rot=(0, 0, b + pi / 2)):
                box(0, 0, 0, 0.019, 0.003, 0.042, F.model_glass, 0)
                box(0, -0.002, 0.025, 0.027, 0.005, 0.0045, marble, 0)
        lathe(0, 0.005, zb + 0.068, [(0.086, 0), (0.086, 0.07), (0.114, 0.07), (0.117, 0.075), (0.117, 0.081), (0.106, 0.084), (0.102, 0.086), (0.102, 0.112), (0.108, 0.115), (0.108, 0.12), (0.1, 0.122)], marble, n=72)
        for k in range(24):
            b = tau * k / 24
            with group((0.1022 * cos(b), 0.005 + 0.1022 * sin(b), zb + 0.167), rot=(0, 0, b + pi / 2)):
                box(0, 0, 0, 0.0095, 0.002, 0.015, F.model_glass, 0)
        zd = zb + 0.19
        prof = [(0.1, 0.0)] + [(0.0995 * cos(t) ** 0.86, 0.152 * sin(t)) for t in [pi / 2 * i / 22 for i in range(1, 20)]]
        lathe(0, 0.005, zd, prof, marble, n=72)
        for k in range(12):
            a = tau * k / 12 + pi / 12
            tube([((r + 0.0012) * cos(a), 0.005 + (r + 0.0012) * sin(a), zd + z) for r, z in prof], 0.0024, marble)
            b = tau * k / 12
            for t, size in ((0.3, 0.006), (0.62, 0.0045)):
                r = 0.0995 * cos(t) ** 0.86
                ball(r * cos(b), 0.005 + r * sin(b), zd + 0.152 * sin(t), size, size, size * 1.15, F.model_glass, n=12)
        zl = zd + 0.148
        lathe(0, 0.005, zl, [(0.021, 0), (0.025, 0.004), (0.025, 0.008), (0.0165, 0.01), (0.0165, 0.03)], marble, n=40)
        for k in range(8):
            a = tau * k / 8
            lathe(0.0205 * cos(a), 0.005 + 0.0205 * sin(a), zl + 0.008, [(0.0018, 0), (0.0015, 0.026), (0, 0.026)], marble, n=10)
        lathe(0, 0.005, zl + 0.032, [(0.025, 0), (0.025, 0.004), (0.019, 0.007), (0.012, 0.02), (0.004, 0.027), (0.003, 0.034), (0, 0.034)], marble, n=40)
        ball(0, 0.005, zl + 0.071, 0.0065, 0.0065, 0.0065, gold, n=20)
        bar((0, 0.005, zl + 0.075), (0, 0.005, zl + 0.092), 0.001, gold, n=8)
        # Elms on the lawn, either side of the walks.
        cast = Casting("Capitol elms")
        for sx in (-1, 1):
            for k in range(7):
                x, y = sx * (0.13 + 0.083 * k + rnd.uniform(-0.008, 0.008)), -0.388 + rnd.uniform(-0.006, 0.006)
                model_tree(cast, x, y, 0.018, rnd.uniform(0.066, 0.086), rnd.uniform(0.022, 0.029), rnd, F.model_tree, F.model_tree_dark, F.tie_wood, 150)
            for k in range(4):
                model_tree(cast, sx * 0.665 + sx * rnd.uniform(-0.004, 0.004), -0.24 + 0.17 * k, 0.018, rnd.uniform(0.07, 0.09), rnd.uniform(0.02, 0.024), rnd, F.model_tree, F.model_tree_dark, F.tie_wood, 130)
        cast.emit()


def quadriga(x, y, z, m):
    """Four horses abreast before a chariot, a driver and two leading
    figures, about 9 cm wide, facing -Y."""
    for k in range(4):
        hx = x + (k - 1.5) * 0.0165
        with group((hx, y - 0.008, z), rot=(0, 0, (k - 1.5) * 0.09)):
            ball(0, 0, 0.0195, 0.0048, 0.0125, 0.0058, m, n=14)
            ball(0, -0.01, 0.021, 0.0044, 0.0052, 0.0066, m, n=12)
            bar((0, -0.012, 0.0225), (0, -0.0185, 0.034), 0.0029, m, n=10)
            bar((0, -0.0175, 0.0345), (0, -0.0245, 0.0295), 0.0021, m, n=10)
            for sx, ly, lift in ((-1, -0.0105, 0.0), (1, -0.0105, 0.006), (-1, 0.0095, 0.0), (1, 0.0095, 0.0)):
                a = (sx * 0.0026, ly, 0.0165)
                b = (sx * 0.0027, ly - 0.0045 * (lift > 0) - 0.001, 0.0085 + lift)
                c = (sx * 0.0027, ly - 0.001, 0.0 + lift * 0.8)
                bar(a, b, 0.0015, m, n=8)
                bar(b, c, 0.0012, m, n=8)
            tube([(0, 0.012, 0.022), (0, 0.0165, 0.019), (0, 0.0175, 0.01)], 0.0013, m)
    for sx in (-1, 1):
        with group((x + sx * 0.041, y - 0.012, z)):
            lathe(0, 0, 0, [(0, 0), (0.0052, 0), (0.0036, 0.013), (0.0044, 0.022), (0.0018, 0.0255), (0.0028, 0.029), (0, 0.032)], m, n=14)
            bar((-sx * 0.002, 0, 0.021), (-sx * 0.012, -0.006, 0.027), 0.0012, m, n=8)
    lathe(x, y + 0.017, z + 0.007, [(0, 0), (0.0092, 0.0), (0.0105, 0.013), (0.0092, 0.013), (0.008, 0.003), (0, 0.003)], m, n=24)
    for sx in (-1, 1):
        ring(x + sx * 0.0115, y + 0.019, z + 0.0075, 0.0068, 0.0011, m, rot=(0, pi / 2, 0), n=24)
    lathe(x, y + 0.017, z + 0.009, [(0, 0), (0.0042, 0), (0.0032, 0.016), (0.0045, 0.025), (0.0018, 0.029), (0.0028, 0.033), (0, 0.0365)], m, n=14)
    bar((x + 0.003, y + 0.015, z + 0.033), (x + 0.011, y + 0.009, z + 0.043), 0.0012, m, n=8)


def guest_book(h=0.98, entries=(), hand=None):
    """An oak stand with a big open guest book and a pen on a chain, for a
    visitor at -Y; `entries` are written down its two pages in `hand`.
    mark('furniture')."""
    mark("furniture", w=0.62, d=0.46, h=h + 0.1)
    box(0, 0, 0.03, 0.46, 0.36, 0.06, ebony, 0.01)
    box(0, 0, 0.09, 0.34, 0.26, 0.06, oak, 0.012)
    # The turned post: a torus foot, a long tapering column and a small
    # moulded capital, each curve cut in fine steps.
    bead = lambda z, r0, r1, half: [(r0 + (r1 - r0) * sin(pi * i / 8), z - half * cos(pi * i / 8)) for i in range(9)]
    top = h - 0.15
    post = [(0.05, 0.0)] + bead(0.024, 0.052, 0.068, 0.022) + [(0.046, 0.054), (0.044, 0.062)]
    post += [(0.044 + 0.009 * sin(pi * i / 12) - 0.004 * i / 12, 0.07 + (top - 0.2) * i / 12) for i in range(13)]
    post += bead(top - 0.112, 0.041, 0.052, 0.012) + [(0.042, top - 0.09)]
    post += [(0.042 + 0.026 * (i / 8) ** 2.2, top - 0.088 + 0.062 * i / 8) for i in range(9)] + [(0.071, top - 0.024), (0.071, top - 0.004), (0, top - 0.004)]
    lathe(0, 0, 0.12, post, oak, n=48)
    with group((0, 0, h), rot=(0.32, 0, 0)):
        box(0, 0, 0, 0.66, 0.44, 0.026, oak, 0.007)
        box(0, -0.215, 0.022, 0.62, 0.016, 0.026, oak, 0.004)
        # The book: covers, two page blocks curving into the gutter.
        box(0, 0.012, 0.0165, 0.56, 0.385, 0.007, F.book_cover, 0.003)
        for sx in (-1, 1):
            rows = []
            for j in range(2):
                row = []
                for i in range(13):
                    t = i / 12
                    row.append((sx * 0.268 * t, 0.012 + (-1 + 2 * j) * 0.18, 0.02 + 0.021 * (1 - (1 - t) ** 3.2) * (1 - 0.35 * t) + 0.003))
                rows.append(row)
            grid(rows if sx > 0 else rows[::-1], F.pages, uv=None)
            edge = rows[0]
            grid([[(x, y, 0.02) for x, y, z in edge], edge] if sx > 0 else [edge, [(x, y, 0.02) for x, y, z in edge]], F.pages)
            box(sx * 0.268, 0.012, 0.0275, 0.002, 0.36, 0.013, F.pages, 0)
            for k in range(9):
                yy = 0.155 - k * 0.035
                pts = []
                for i in range(9):
                    t = 0.12 + 0.82 * i / 8
                    pts.append((sx * 0.268 * t, 0.0234 + 0.021 * (1 - (1 - t) ** 3.2) * (1 - 0.35 * t)))
                rows = [[(x, yy + dy, z) for x, z in pts] for dy in (-0.0005, 0.0005)]
                grid(rows if sx > 0 else rows[::-1], F.rule_blue)
        # One entry to every second line, each in its own size and slant.
        for k, line in enumerate(entries):
            sx, row = (-1, k) if k < 4 else (1, k - 4)
            size = min(0.021, 0.215 / max(0.001, width(line, 1.0, hand))) * (1 - 0.06 * (k * 5 % 3))
            studio.text(line, -0.25 if sx < 0 else 0.03, 0.138 - row * 0.07, 0.0396, size, F.iron_gall if k % 3 else studio.ink, hand, rot=(0, 0, 0.012 * (k % 3 - 1)), align="LEFT")
        # The pen, lying on the slope beside it.
        lathe(0.306, -0.02, 0.0188, [(0, 0), (0.004, 0), (0.0055, 0.03), (0.0055, 0.12), (0, 0.13)], studio.black, n=14, rot=(-pi / 2, 0, 0))


def cloth_banner(w=0.74, h=1.45, bands=(), lines=(), z=2.05, top_m=None):
    """A cloth banner hung from a crossbar on a brass pole with a weighted
    foot, front to -Y: vertical `bands` of colour and lines of lettering
    (text, height below the top, size, finish). mark('furniture')."""
    mark("furniture", w=w, d=0.4, h=z + 0.1)
    lathe(0, 0.04, 0, [(0, 0), (0.17, 0), (0.17, 0.02), (0.04, 0.045), (0.02, 0.06), (0, 0.06)], aged, n=44)
    bar((0, 0.04, 0.04), (0, 0.04, z + 0.07), 0.013, aged, n=20)
    lathe(0, 0.04, z + 0.06, [(0.012, 0), (0.022, 0.012), (0.024, 0.03), (0.012, 0.055), (0, 0.075)], brass, n=24)
    bar((-w / 2 - 0.05, 0.02, z), (w / 2 + 0.05, 0.02, z), 0.0115, oak, n=16)
    for sx in (-1, 1):
        ball(sx * (w / 2 + 0.06), 0.02, z, 0.018, 0.018, 0.018, brass, n=16)
    fold = lambda x, t: 0.011 * t * sin(x / w * 13) + 0.006 * t * sin(x / w * 27 + 1)
    at = 0.0
    n = sum(b for _, b in bands)
    for strip, (m, share) in enumerate(bands):
        x0, x1 = -w / 2 + w * at / n, -w / 2 + w * (at + share) / n
        at += share
        if at < n:
            x1 += 0.003  # Each strip laps the next, so no light shows between.
        k = max(2, int((x1 - x0) / 0.02))
        # And lies a hair behind it, so the two never share a plane.
        lap = 0.0013 * (strip % 2)
        rows = []
        for j in range(15):
            t = j / 14
            rows.append([(x0 + (x1 - x0) * i / k, 0.004 + lap + fold(x0 + (x1 - x0) * i / k, t), z + 0.012 - h * t) for i in range(k + 1)])
        grid(rows[::-1], m)
        grid([[(x, y + 0.004, zz) for x, y, zz in row] for row in rows], m)
    for text_, below, size, m in lines:
        # Letters lie a hair off the cloth: their own piece, which a room
        # keeps from casting shadow so they don't smudge it.
        total = width(text_, size, "Serif-Bold")
        x = -total / 2
        t = below / h
        for ch in text_:
            cw = width(ch, size, "Serif-Bold") if ch != " " else size * 0.28
            if ch != " ":
                near = min(fold(x + cw * q / 8, tt) for q in range(9) for tt in (t, t - size / h / 2, t + size / h / 2))
                with item(museum.MARKS):
                    studio.text(ch, x + cw / 2, 0.0025 + near, z - below, size, m, "Serif-Bold")
            x += cw


# The widths between vee_panelling's grooves, in turn.
VEE_GROOVES = (0.1, 0.14, 0.1664)


def vee_panelling(w, h):
    """Sheets of 1970s walnut panelling on a +Y wall at y = 0, foot at
    z = 0: boards of three widths, repeating every 16 inches (VEE_GROOVES,
    from x = -w/2), as the real sheets were scored to be nailed over
    studs, and a cap strip. The boards butt: 7 mm grooves break into dashes
    from across a room, so the room's shader rules them
    (assets/js/second_copy/view.js, `joints`)."""
    x, k = -w / 2, 0
    while x < w / 2 - 0.001:
        b = min(w / 2 - x, VEE_GROOVES[k % 3])
        box(x + b / 2, -0.008, h / 2, b, 0.012, h, F.panel_walnut, 0)
        x, k = x + b, k + 1
    box(0, -0.001, h / 2, w, 0.002, h, F.slot_dark, 0)
    box(0, -0.012, h + 0.01, w + 0.02, 0.026, 0.028, F.panel_walnut, 0.004)
    box(0, -0.012, 0.045, w, 0.022, 0.09, F.panel_walnut, 0.003)


# ---- Floors, desks and small signs ----------------------------------------------


def wet_floor_sign(h=0.62):
    """A yellow folding wet-floor sign, one face to -Y, with a crew's slip
    under a bulldog clip on it. mark('furniture')."""
    mark("furniture", w=0.32, d=0.34, h=h)
    yellow = F.safety_yellow
    lean = 0.22
    for s in (-1, 1):
        with group((0, 0, h), rot=(0, 0, 0 if s < 0 else pi)):
            with group((0, 0, 0), rot=(-lean, 0, 0)):
                rows = []
                for j in range(9):
                    t = j / 8
                    w = 0.15 + 0.15 * t
                    r = 0.03 if j == 0 else 0
                    rows.append([(x * (w / 2 - r) / 5, -0.004 - 0.006 * (1 - (x / 5) ** 4), -(h / cos(lean)) * t) for x in range(-5, 6)])
                grid(rows[::-1], yellow)
                grid([[(x, 0.004, z) for x, _, z in row] for row in rows], yellow)
                for sx in (-1, 1):
                    edge = [(sx * (0.075 + 0.075 * j / 8), -0.003, -(h / cos(lean)) * j / 8) for j in range(9)]
                    tube(edge, 0.0065, yellow)
                z = -h * 0.36
                # A walker slipping: head, body, limbs as a pictogram.
                ball(0.028, -0.0112, z + 0.062, 0.0125, 0.0012, 0.0125, studio.black, n=20)
                for a, b, r in (((0.016, 0.045), (-0.014, 0.0), 0.0085), ((-0.014, 0.0), (-0.052, 0.012), 0.0062), ((-0.014, 0.0), (-0.034, -0.034), 0.0062), ((0.014, 0.04), (0.046, 0.022), 0.005), ((0.012, 0.042), (-0.02, 0.056), 0.005)):
                    bar((a[0], -0.0105, z + a[1]), (b[0], -0.0105, z + b[1]), r, studio.black, n=12)
                studio.text("CAUTION", 0, -0.0112, z - 0.075, 0.042, studio.black, "Sans-Bold")
                studio.text("WET FLOOR", 0, -0.0112, z - 0.117, 0.036, studio.black, "Sans-Bold")
                if s < 0:
                    with item("floor-slip"):
                        box(0.0, -0.0135, z - 0.205, 0.105, 0.0012, 0.128, F.copy_paper, 0)
                        box(0.0, -0.016, z - 0.142, 0.032, 0.008, 0.014, studio.iron, 0.002)
                        studio.text("FLOOR CARE", 0, -0.0145, z - 0.163, 0.0125, studio.ink, "Sans-Bold")
                        for k in range(5):
                            box(-0.004 * (k % 2), -0.0145, z - 0.182 - k * 0.015, 0.078 - 0.012 * (k % 3), 0.0003, 0.002, studio.ink, 0)
    bar((-0.08, 0, h), (0.08, 0, h), 0.009, yellow, n=16)


def clipboard(title, lines, w=0.23, h=0.32, hand=None):
    """A brown clipboard hung on a hook on a +Y wall at y = 0, its top at
    z = 0: a printed heading and handwritten lines."""
    cyl(0, -0.008, 0.012, 0.004, 0.03, studio.iron, rot=(pi / 2, 0, 0), n=12)
    box(0, -0.012, -h / 2, w, 0.004, h, F.hardboard, 0.004)
    box(0.002, -0.0147, -h / 2 - 0.014, w - 0.022, 0.0012, h - 0.05, F.copy_paper, 0)
    box(0, -0.0175, -0.026, 0.11, 0.006, 0.026, F.worn_steel, 0.003)
    bar((-0.05, -0.021, -0.016), (0.05, -0.021, -0.016), 0.004, F.worn_steel, n=12)
    x = -w / 2 + 0.024
    studio.text(title, x, -0.0156, -0.062, 0.0165, studio.ink, "Sans-Bold", align="LEFT")
    for k, line in enumerate(lines):
        z = -0.09 - k * 0.026
        box(0, -0.0155, z - 0.011, w - 0.05, 0.0002, 0.0006, F.rule_blue, 0)
        studio.text(line, x, -0.0157, z, 0.0165, F.pen_blue, hand or "Serif-Italic", align="LEFT")


def whiteboard(w, h, title, rows, columns, hand, z=1.6):
    """A small dry-erase board on a +Y wall at y = 0: a printed heading, a
    ruled grid and entries in marker. `columns` are the x offsets (from
    the left) where each entry starts; a pen tray along the foot."""
    box(0, -0.008, z, w, 0.016, h, F.enamel_white, 0.002)
    trim(0, -0.012, z, w + 0.024, h + 0.024, 0.016, 0.022, F.alu)
    box(0, -0.03, z - h / 2 - 0.014, w * 0.6, 0.05, 0.008, F.alu, 0.002)
    for k, m in enumerate((studio.black, F.flag_red)):
        bar((-0.12 + k * 0.17, -0.034, z - h / 2 - 0.0025), (0.0 + k * 0.17, -0.034, z - h / 2 - 0.0025), 0.0075, m, n=14)
    left = -w / 2
    studio.text(title, left + 0.03, -0.0166, z + h / 2 - 0.05, 0.036, studio.ink, "Sans-Bold", align="LEFT")
    step = (h - 0.12) / len(rows)
    for r, row in enumerate(rows):
        zz = z + h / 2 - 0.1 - (r + 0.5) * step
        box(0, -0.0163, zz + step / 2, w - 0.04, 0.0004, 0.0022, F.rule_soft, 0)
        for x, entry in zip(columns, row):
            studio.text(entry, left + x, -0.0166, zz, min(0.036, step * 0.62), F.pen_blue if r else studio.ink, hand if r else "Sans-Bold", align="LEFT")


def delegate_desk(w=1.16, d=0.68, h=0.76):
    """An 1850s legislator's writing desk, sitter at -Y: turned walnut
    legs, a drawer, a gallery of turned spindles round the back, a sloped
    baize writing slope, an inkstand with a quill, a brass candlestick, a
    stack of foolscap and folded papers. mark('table')."""
    mark("table", w=w, d=d, h=h)
    wood = F.walnut_cabinet
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * (w / 2 - 0.05), sy * (d / 2 - 0.05), 0, [(0, 0), (0.016, 0), (0.019, 0.05), (0.028, 0.09), (0.018, 0.12), (0.022, 0.2), (0.031, 0.45), (0.022, 0.53), (0.033, 0.57), (0.033, h - 0.02), (0, h - 0.02)], wood, n=28)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.05), h - 0.08, w - 0.11, 0.024, 0.11, wood, 0.003)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.05), 0, h - 0.08, 0.024, d - 0.11, 0.11, wood, 0.003)
    trim(0, -d / 2 + 0.037, h - 0.08, 0.5, 0.085, 0.008, 0.006, ebony)
    ball(0, -d / 2 + 0.03, h - 0.08, 0.013, 0.013, 0.013, brass, n=20)
    box(0, 0, h - 0.012, w, d, 0.024, wood, 0.006)
    # The gallery: a rail on spindles round three sides.
    for (a, b) in (((-w / 2 + 0.03, d / 2 - 0.02), (w / 2 - 0.03, d / 2 - 0.02)), ((-w / 2 + 0.03, 0.05), (-w / 2 + 0.03, d / 2 - 0.02)), ((w / 2 - 0.03, 0.05), (w / 2 - 0.03, d / 2 - 0.02))):
        bar((a[0], a[1], h + 0.085), (b[0], b[1], h + 0.085), 0.008, wood, n=14)
        n = max(3, int(hypot(b[0] - a[0], b[1] - a[1]) / 0.075))
        for k in range(n + 1):
            x, y = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
            lathe(x, y, h, [(0, 0), (0.0065, 0), (0.0045, 0.012), (0.0085, 0.035), (0.004, 0.06), (0.006, 0.08), (0, 0.082)], wood, n=12)
    with group((-0.03, -0.1, h), rot=(0.13, 0, 0)):
        box(0, 0.0, 0.026, 0.62, 0.4, 0.014, wood, 0.003)
        # The box it closes: cheeks and a back down to the desk's top, set
        # in a little under the lid.
        for sx in (-1, 1):
            t = tan(0.13)
            x0, x1 = sorted((sx * 0.284, sx * 0.296))
            low = lambda y: -y * t + 0.001
            v = [(x, y, z) for x in (x0, x1) for y, z in ((-0.185, low(-0.185) - 0.004), (0.185, low(0.185)), (0.185, 0.0195), (-0.185, 0.0195))]
            mesh(wood.name, v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], wood, uv=[(0.6 + y * 0.3, 0.1 + z) for x, y, z in v])
        box(0, 0.18, (0.0195 - 0.18 * t) / 2, 0.57, 0.012, 0.0195 + 0.18 * t, wood, 0)
        box(0, 0.0, 0.0335, 0.57, 0.35, 0.002, F.drawer_baize, 0)
        with group((-0.06, -0.01, 0.0352), rot=(0, 0, 0.09)):
            box(0, 0, 0.0015, 0.21, 0.31, 0.003, F.pages, 0)
            for k in range(11):
                box(-0.006 * (k % 3), 0.115 - k * 0.022, 0.0032, 0.16 - 0.014 * (k % 3), 0.0022, 0.0002, F.walnut_ink, 0)
        with group((0.18, 0.05, 0.0352), rot=(0, 0, -0.35)):
            for k in range(3):
                box(0.004 * k, 0.003 * k, 0.003 + k * 0.006, 0.15, 0.075, 0.0055, F.pages, 0.001)
            box(0.004, 0.003, 0.0195, 0.007, 0.08, 0.001, F.flag_red, 0)
    box(-0.03, -0.21, h + 0.006, 0.62, 0.012, 0.012, wood, 0.002)
    # Inkstand and quill.
    with group((0.36, 0.17, h)):
        box(0, 0, 0.008, 0.2, 0.11, 0.016, F.worn_steel, 0.005)
        for x in (-0.05, 0.05):
            lathe(x, 0, 0.016, [(0, 0), (0.026, 0), (0.027, 0.032), (0.018, 0.038), (0.018, 0.044), (0.021, 0.046), (0.021, 0.05), (0, 0.05)], F.enamel_white if x < 0 else studio.black, n=28)
        quill((0.05, 0, 0.05), (0.13, 0.07, 0.27))
    # Candlestick.
    lathe(-0.42, 0.15, h, [(0, 0), (0.052, 0), (0.054, 0.006), (0.03, 0.016), (0.011, 0.03), (0.016, 0.05), (0.009, 0.07), (0.011, 0.12), (0.02, 0.134), (0.022, 0.142), (0.011, 0.146), (0.011, 0.15), (0, 0.15)], brass, n=36)
    lathe(-0.42, 0.15, h + 0.146, [(0, 0), (0.0098, 0), (0.0098, 0.085), (0.007, 0.09), (0, 0.088)], F.board_field, n=20)
    bar((-0.42, 0.15, h + 0.232), (-0.4195, 0.1505, h + 0.244), 0.0009, studio.black, n=6)


def plate_browser(w=1.04, d=0.5, slots=5, h=0.4):
    """An oak browser for big glass plates stood on edge, its open front
    to -Y: a trough on feet with felt-lined dividers and a tall slatted
    back, set far enough behind the last plate for it to lean clear.
    Returns nothing; the game stands the plates in it, `slots` of them at
    y = -d/2 + 0.075 + i * step (step = (d - 0.13) / (slots - 1)), their
    feet at z = 0.13, leaning back 0.07. mark('furniture')."""
    mark("furniture", w=w, d=d + 0.16, h=1.24)
    back = d / 2 + 0.05
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.018)
        box(x, 0.04, h / 2 + 0.03, 0.036, d + 0.08, h - 0.06, oak, 0.005)
        box(x, back, 0.62, 0.036, 0.06, 1.2, oak, 0.005)
        for y in (-d / 2 + 0.05, back - 0.02):
            box(x, y, 0.02, 0.05, 0.07, 0.04, ebony, 0.006)
    box(0, 0, 0.1, w - 0.07, d - 0.02, 0.03, oak, 0.003)
    box(0, 0, 0.1165, w - 0.08, d - 0.03, 0.003, F.case_felt, 0)
    box(0, -d / 2 + 0.014, 0.155, w - 0.07, 0.022, 0.12, oak, 0.004)
    for z in (0.3, 0.62, 0.94, 1.19):
        box(0, back, z, w - 0.07, 0.022, 0.06, oak, 0.004)
    step = (d - 0.13) / max(1, slots - 1)
    for i in range(slots + 1):
        y = -d / 2 + 0.075 + (i - 0.5) * step
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.05), y, 0.2, 0.03, 0.012, 0.17, oak, 0.003)


def timeline_bay(date, w=1.05, h=1.75, z=1.2, hook=True, field=None):
    """One bay of a museum timeline on a +Y wall at y = 0: the date in
    pale letters on a dark band across its head, an oak frame round a
    coloured field, a brass-edged mount with a hook where an object tag
    hangs, and a ledge along the foot for an object. The hook's point is
    at (0, -0.075, z + h - 0.5) and the ledge's top at z + 0.182."""
    field = field or F.timeline_field
    box(0, -0.012, z + h / 2, w, 0.024, h, field, 0.002)
    trim(0, -0.03, z + h / 2, w + 0.06, h + 0.06, 0.05, 0.035, oak)
    trim(0, -0.05, z + h / 2, w - 0.02, h - 0.02, 0.012, 0.01, ebony)
    # The date band, readable across the room.
    band = 0.36
    zb = z + h - 0.03 - band / 2
    box(0, -0.028, zb, w - 0.06, 0.01, band, F.date_band, 0.002)
    for s in (-1, 1):
        box(0, -0.0345, zb + s * (band / 2 - 0.014), w - 0.1, 0.002, 0.006, F.banner_gold, 0)
    words = date.split()
    rows = [date]
    if len(date) > 5 and len(words) > 1:
        cut = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - len(" ".join(words[i:]))))
        rows = [" ".join(words[:cut]), " ".join(words[cut:])]
    size = 0.3 if len(rows) == 1 else min(0.152, 0.84 / max(width(r, 1.0, "Serif-Bold") for r in rows))
    for i, row in enumerate(rows):
        studio.text(row, 0, -0.0338, zb + ((len(rows) - 1) / 2 - i) * 0.142, size, F.board_field, "Serif-Bold", spacing=1.02)
    if hook:
        hz = z + h - 0.5
        # The mount: where the tag will hang, drawn as a pale outline.
        mw, mh = 0.54, 0.55
        box(0, -0.026, hz - 0.18, mw, 0.005, mh, F.bay_mount, 0.002)
        trim(0, -0.03, hz - 0.18, mw + 0.014, mh + 0.014, 0.009, 0.007, brass)
        cyl(0, -0.032, hz + 0.05, 0.026, 0.014, brass, rot=(pi / 2, 0, 0), n=24)
        tube([(0, -0.032, hz + 0.05), (0, -0.07, hz + 0.052), (0, -0.079, hz + 0.03), (0, -0.075, hz + 0.012)], 0.007, brass)
    # The ledge, on two small brackets.
    zl = z + 0.17
    box(0, -0.1, zl, w - 0.12, 0.17, 0.024, oak, 0.005)
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.16), -0.07, zl - 0.045, 0.024, 0.1, 0.07, oak, 0.006)
