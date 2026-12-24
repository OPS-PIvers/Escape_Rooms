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


def board(w, title, body, kicker="", band=None, top=2.5, size=0.062, title_size=0.105, note="", field=None, measure=False):
    """A printed wall board on a +Y wall face at y = 0, its top edge at
    `top`: a coloured band with a small heading (`kicker`), a title and
    left-aligned text wrapped to the board, as tall as its words need.
    Returns the height; `measure=True` only works it out."""
    field = field or F.board_field
    band = band or ebony
    margin = 0.075
    room = w - 2 * margin
    heads = wrap(title, room, title_size, "Serif-Bold")
    lines = wrap(body, room, size, "Serif-Regular")
    notes = wrap(note, room, size * 0.62, "Sans-Regular") if note else []
    bh = 0.1 if kicker else 0.03
    step = size * 0.78 * 1.36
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
    z -= setting(lines, x, y, z, size, "Serif-Regular")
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
