"""Brick and planking cut from the two photographs of the quay.

Tiled whole, a photograph of a wall repeats its few dark red bricks in rows.
So every brick modelled here is given one pictured brick of its own, chosen
afresh, turned about by its mirror image half the time, and never the same as
a neighbour's. Each deck board is one pictured plank from end to end, nails
and all. The shader multiplies the photograph by the finish's colour over the
photograph's own average (assets/js/archiveShade.js), so a finish made here
with BRICK or PLANK for its colour shows the picture as it was taken.
"""

from math import hypot
from pathlib import Path
from random import Random

from studio import material, mesh

# Where the photographs live, for the renders made in Blender.
ARCHIVE = Path(__file__).resolve().parents[2] / "assets" / "archive"

# Average colours of the pictured brick faces and planks (linear light), and
# of the mortar between them. archiveShade.js holds the first two as well.
BRICK = (0.1617, 0.1044, 0.0625)
PLANK = (0.1446, 0.1212, 0.0983)
MORTAR = (0.2418, 0.1997, 0.1591)

# assets/archive/quay_brick.webp: the left-hand 1096 x 2048 pixels of a wall
# in English bond, whose other half repeats it. For each course the pixel rows
# of its bed joints, how far its upright joints sit from even spacing, and its
# bricks from left to right: r red, d burnt dark, p pale, w bloomed white, and k
# for the one with a black knot at its end, which the eye picks out anywhere.
SHEET = (1096, 2048)
COURSES = [
    (1, 88, 2, ".d.d"),
    (88, 172, -1, "..p.rp.."),
    (172, 258, -1, "..dk"),
    (258, 344, 2, "rp.d.r.."),
    (344, 429, 8, "...d"),
    (429, 513, -1, ".....w.."),
    (513, 600, 2, "...d"),
    (600, 684, -1, "..p.r..."),
    (684, 769, 0, ".ddk"),
    (769, 854, -6, "r..d.rw."),
    (854, 941, -9, "...d"),
    (941, 1024, -2, "..r..w.."),
    (1024, 1112, 2, ".d.d"),
    (1112, 1196, -1, "..p.r..."),
    (1196, 1281, 0, ".ddk"),
    (1281, 1367, 2, "rp.d.r.."),
    (1367, 1453, 9, "...d"),
    (1453, 1536, -1, ".....w.."),
    (1536, 1624, 4, "...d"),
    (1624, 1708, -1, "..p.r..d"),
    (1708, 1793, 0, ".dd."),
    (1793, 1879, -6, "r..d.rw."),
    (1879, 1964, -8, "...d"),
    (1964, 2047, -2, ".....w.."),
]
STRETCHER, HEADER = 0.225, 0.1125  # metres from joint to joint


def _cells():
    """Every whole pictured brick: (long, look, twin, u0, v0, u1, v1). Twins
    are the same brick seen again: the picture nearly repeats after every six
    courses."""
    for k, (top, foot, drift, looks) in enumerate(COURSES):
        long = k % 2 == 0
        first, step = (0, 256) if long else (62, 128)
        for j, look in enumerate(looks):
            left = max(0, first + drift + j * step)
            right = first + drift + (j + 1) * step
            yield long, look, (k % 6, j), left / SHEET[0], 1 - foot / SHEET[1], right / SHEET[0], 1 - top / SHEET[1]


CELLS = list(_cells())


class Load:
    """A load of bricks, handed out one at a time."""

    def __init__(self, seed):
        self.dice = Random(seed)
        self.laid = []  # (x, z, twin) of the bricks near enough to compare

    def pick(self, looks, x, z, w):
        """A pictured brick for a place w metres wide centred on (x, z), as
        (u0, v0, u1, v1) from its left foot to its right head."""
        long = w > 0.16
        pool = [c for c in CELLS if c[0] == long and c[1] in looks] or [c for c in CELLS if c[0] == long]
        self.laid = [b for b in self.laid if abs(z - b[1]) < 0.62]
        near = {}
        for a, b, twin in self.laid:
            if abs(a - x) < 0.95:
                gap = hypot(a - x, b - z)
                near[twin] = min(gap, near.get(twin, gap))
        fresh = [c for c in pool if c[2] not in near]
        if not fresh:
            # Every picture of this look is in sight: one of those farthest off.
            far = 0.75 * max(near[c[2]] for c in pool)
            fresh = [c for c in pool if near[c[2]] >= far]
        cell = self.dice.choice(fresh)
        self.laid.append((x, z, cell[2]))
        _, _, _, u0, v0, u1, v1 = cell
        # A cut brick keeps one end of the whole one.
        kept = min(1, w / (STRETCHER if long else HEADER))
        if self.dice.random() < 0.5:
            u1 = u0 + (u1 - u0) * kept
        else:
            u0 = u1 - (u1 - u0) * kept
        if self.dice.random() < 0.5:
            u0, u1 = u1, u0
        return u0, v0, u1, v1


# assets/archive/quay_planks.webp: ten planks running down a sheet two metres
# square that repeats end to end. The left and right edge of each, and the row
# its end joint lies on, as shares of the sheet.
PLANKS = [
    (e0 / 2048, e1 / 2048, joint / 2048)
    for e0, e1, joint in [
        (6, 199, 1541), (211, 403, 1024), (415, 607, 508), (620, 812, 1537), (825, 1017, 512),
        (1029, 1222, 1541), (1235, 1427, 1025), (1439, 1631, 515), (1644, 1836, 1534), (1848, 2041, 514),
    ]
]
SPAN = 2.0  # metres from one end joint to the next, over four joists


def finish(name, tint, base, rough, coat=0.0):
    """A finish that shows one of the photographs, printed darker or lighter."""
    m = material(name, "ffffff", rough, coat=coat)
    m.diffuse_color = (*(b * t for b, t in zip(base, tint)), 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = m.diffuse_color
    return m


def plank(x0, x1, y0, y1, top, thick, m, which, start, flip=(False, False), lean=(0, 0), arris=0.004):
    """A board along X with worn arrises. It shows pictured plank `which` from
    `start` metres past its end joint; flip = (across, end for end)."""
    e0, e1, joint = PLANKS[which]
    if flip[0]:
        e0, e1 = e1, e0
    middle, centre = (y0 + y1) / 2, (x0 + x1) / 2
    verts, uv = [], []
    for inset, z in ((arris, top), (0, top - arris), (0, top - thick)):
        for x, y in ((x0 + inset, y0 + inset), (x1 - inset, y0 + inset), (x1 - inset, y1 - inset), (x0 + inset, y1 - inset)):
            verts.append((x, y, z + (y - middle) * lean[0] + (x - centre) * lean[1]))
            # Down the sheet, clear of the dark line of the joint itself.
            along = min(1, max(0, (start + x - x0) / SPAN)) * 0.994 + 0.003
            along = joint + (1 - along if flip[1] else along)
            uv.append((e0 + (e1 - e0) * (y - y0) / (y1 - y0), (2 - along) / 2))
    faces = [(0, 1, 2, 3)]
    for ring in (0, 4):
        faces += [(ring + i, ring + 4 + i, ring + 4 + (i + 1) % 4, ring + (i + 1) % 4) for i in range(4)]
    return mesh(m.name, verts, faces, m, uv=uv)
