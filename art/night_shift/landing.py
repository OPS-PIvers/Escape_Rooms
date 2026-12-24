"""Stage 4: the brick yard, the wet deck, the freight and the watchman's fire.

Local +Y points out to the river. The signals, the bell and the notice
board are in quay.py, the boat in launch.py.
"""

from math import cos, pi, sin, tau
from random import Random

import bpy
from mathutils import Matrix

from pictured import BRICK, MORTAR, PLANK, PLANKS, SPAN, Load, finish, plank
from quay import bell, notice, pier_lamp, signal
from launch import launch
from room import trim
from studio import (
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cyl,
    front,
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
    paper,
    ring,
    steel,
    text,
    tube,
)
from wooden import (
    balk,
    mahogany,
    mahogany_dark,
    pile,
    pine,
    pine_dark,
    rail,
    staves,
    staves_dark,
)

dice = Random(1936)

# London stock brick: yellow-brown clay, blackened high and low by a century
# of coal smoke. Each finish says which pictured bricks it is cut from and how
# they are toned; a few harder reds were always in the load.
def brick(name, tint, looks, rough=0.9, coat=0.0):
    m = finish("Pictured brick " + name, tint, BRICK, rough, coat)
    m["looks"] = looks
    return m


STOCK = [
    brick("stock " + str(i), tint, ".pw" if i % 2 else ".d")
    for i, tint in enumerate([(1.0, 1.0, 1.0), (0.88, 0.88, 0.89), (1.08, 1.07, 1.05), (0.82, 0.83, 0.86)])
]
# The darker half of the load, for where a wall is sooty all over.
MID = [STOCK[1], STOCK[3]]
PALE = [brick("pale", (1.04, 1.04, 1.03), "pw")]
RED = [brick("red", (0.94, 0.94, 0.94), "r")]
SOOT = [brick("soot " + str(i), tint, ".d") for i, tint in enumerate([(0.62, 0.66, 0.74), (0.72, 0.75, 0.82)])]
TARRED = [brick("tarred " + str(i), tint, ".", 0.5, 0.2) for i, tint in enumerate([(0.060, 0.094, 0.180), (0.078, 0.112, 0.196), (0.046, 0.070, 0.128)])]
BED = material("Plaster mortar", "ffffff", 0.95)
BED.diffuse_color = (*MORTAR, 1)
# What shows between the bricks. Not charted (stage.py), so that it takes its
# light where they take theirs, out in the open: the shade it lies in, a
# finger's breadth deep, is in its colour. The plinth was tarred over, joints
# and all.
JOINTS, TARRED_JOINTS = (material("Plaster mortar joints" + name, "ffffff", 0.95) for name in ("", ", tarred"))
JOINTS.diffuse_color = (*(0.63 * c for c in MORTAR), 1)
TARRED_JOINTS.diffuse_color = (*(0.21 * c for c in MORTAR), 1)
BOARDS = [
    finish("Pictured plank " + str(i), tint, PLANK, 0.52, 0.12)
    for i, tint in enumerate([(1.0, 1.0, 1.0), (0.84, 0.84, 0.86), (1.12, 1.10, 1.07), (0.92, 0.90, 0.88)])
]
load = Load(1936)
STONE = [material("Plaster coping " + str(i), c, 0.86) for i, c in enumerate(["7f7b72", "726e66", "8a857a"])]
WEATHERING = material("Plaster coping, plinth", "726e66", 0.86)
PAINT = material("Dock paint", "1c3632", 0.46, coat=0.16)
PAINT_DARK = material("Dock paint, dark", "1e322e", 0.5, coat=0.1)
QUAY_GLASS = material("Quay glass", "ffe2b0", 0.45, emit=("ffd9a0", 1.0))
HOOP = material("Hoop iron", "4a3a30", 0.62, 0.55)
IRON = material("Quay iron", "23282a", 0.5, 0.6)
LEAD = material("Sheet lead", "5b6064", 0.55, 0.35)
SHADE_IN = material("Shade enamel", "efe9da", 0.35, coat=0.3, emit=("ffdca6", 1.1))
LAMP = material("Lantern bulb", "fff2d4", 0.2, emit=("ffdca0", 7))
EMBER = material("Embers", "ff7a2a", 0.9, emit=("ff6a1c", 2.4))
COKE = material("Coke", "1b1817", 0.92)
ASH = material("Ash", "6d675f", 0.96)
SACK = material("Sacking tarpaulin", "7d694c", 0.86)
# Laid rope. The shader draws its strands by the way it runs (archiveShade.js).
ROPE = material("Rope hawser", "8d7650", 0.86)
ROPE_TURNS = material("Rope hawser, turns", "7d6846", 0.86)
MUG = material("Enamel mug glaze", "d8dccf", 0.25, coat=0.4)
BLUE = material("Mug rim glaze", "2c4460", 0.25, coat=0.4)

PITCH = 0.225  # a stretcher and its joint
COURSE = 0.075  # a course and its bed


class Bricks:
    """Bricks sharing a finish and a side of the wall go into one mesh: a
    pillowed face and four bevels each, set proud of a mortar plane."""

    def __init__(self):
        self.parts = {}

    def lay(self, m, x0, x1, z0, z1, y=0.0, ends=()):
        """`ends` lists the edges that turn an outer corner: no joint there."""
        verts, faces, uv = self.parts.setdefault((m, x0 + x1 > 0), ([], [], []))
        # The pictured brick this one shows, joint to joint. A brick on end
        # carries its picture on end.
        across, up = x1 - x0, z1 - z0
        cell = load.pick(m["looks"], (x0 + x1) / 2, (z0 + z1) / 2, max(across, up))
        r = dice.uniform
        proud = r(-0.0016, 0.0016)
        lean = r(-0.0012, 0.0012), r(-0.0012, 0.0012)
        arris = 0.0042
        k = len(verts)
        corners = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        joints = [0.0 if x in ends else 0.0045 for x, _ in corners]

        # No mortar shows round an outer corner, so the picture starts and
        # ends inside its joints there.
        left, right = (0.006 / across if x in ends else 0 for x in (x0, x1))

        def corner(x, depth, z):
            verts.append((x, depth, z))
            s, t = left + (1 - left - right) * (x - x0) / across, (z - z0) / up
            if up > across:
                s, t = t, 1 - s
            uv.append((cell[0] + (cell[2] - cell[0]) * s, cell[1] + (cell[3] - cell[1]) * t))

        for i, (x, z) in enumerate(corners):
            sx, sz = (1 if i in (0, 3) else -1), (1 if i < 2 else -1)
            corner(x + sx * joints[i], y + 0.0095, z + sz * 0.0045)
        chipped = dice.randrange(4) if dice.random() < 0.13 else -1
        for i, (x, z) in enumerate(corners):
            sx, sz = (1 if i in (0, 3) else -1), (1 if i < 2 else -1)
            ex, ez = r(-0.0012, 0.0012), r(-0.001, 0.001)
            depth = y + proud + lean[0] * sx + lean[1] * sz
            if i == chipped:
                ex += r(0.006, 0.016) * sx
                ez += r(0.004, 0.011) * sz
                depth += 0.0015
            corner(x + sx * (joints[i] + arris) + ex, depth, z + sz * (0.0045 + arris) + ez)
        faces.append((k + 4, k + 5, k + 6, k + 7))
        for i in range(4):
            j = (i + 1) % 4
            faces.append((k + i, k + j, k + 4 + j, k + 4 + i))

    def build(self):
        for (m, _), (verts, faces, uv) in self.parts.items():
            mesh(m.name, verts, faces, m, uv=uv)


def clay(z, top, damp=True):
    """Pick a brick: sootier under the coping and near the ground."""
    dark = 0.05 + 0.6 * max(0, 1 - (top - z) / 0.5) + (0.5 * max(0, 1 - (z - 0.375) / 0.55) if damp else 0)
    t = dice.random()
    if t < dark:
        return dice.choice(SOOT)
    t = dice.random()
    return dice.choice(RED if t < 0.045 else PALE if t < 0.12 else STOCK)


def mortar(x0, x1, z0, z1, m=JOINTS, proud=0.0):
    """The bed behind the bricks. Its face has a corner at every joint: lit
    from a chart of its own, it went dark where the bricks round it did not."""
    face = 0.0085 - proud
    box((x0 + x1) / 2, (face + 0.002 + 0.1685) / 2, (z0 + z1) / 2, x1 - x0, 0.1665 - face, z1 - z0, BED, 0)
    across, up = (max(1, round(v)) for v in ((x1 - x0) / (PITCH / 2), (z1 - z0) / COURSE))
    verts = [(x0 + (x1 - x0) * i / across, face, z0 + (z1 - z0) * j / up) for j in range(up + 1) for i in range(across + 1)]
    row = across + 1
    faces = [(k, k + 1, k + row + 1, k + row) for j in range(up) for k in range(j * row, j * row + across)]
    mesh(m.name, verts, faces, m)


def brickwork(x0, x1, top, holes=(), plinth=5, arch=None, inset=0.0):
    """An English-bond wall whose face is the plane y = 0, seen from -Y. At an
    outer corner, inset keeps the mortar bed behind the next face's bricks."""
    bricks = Bricks()
    laid = []
    for course in range(round(top / COURSE)):
        z0 = course * COURSE
        z1 = z0 + COURSE
        spans = [(x0, x1)]
        for a, b, low, high in [*holes, *([arch] if arch else [])]:
            if z0 >= high - 0.01 or z1 <= low + 0.01:
                continue
            spans = [
                part
                for s, e in spans
                for part in ((s, min(e, a)), (max(s, b), e))
                if part[1] - part[0] > 0.02
            ]
        # Stretchers and headers in turn, with the perpends half a header on.
        header = course % 2
        step = PITCH / 2 if header else PITCH
        shift = PITCH / 4 if header else 0
        tarred = course < plinth
        # The plinth stands proud, and so turns a corner that much farther out.
        proud = 0.03 if tarred else 0
        corner = (x0 - proud, x1 + proud) if inset else ()
        above, laid = laid, []
        for s, e in spans:
            # A sliver at either end is cut into the brick beside it.
            first = int((s - shift) // step) - 1
            cuts = [v for v in (shift + (first + j) * step for j in range(int((e - s) / step) + 5)) if s + 0.03 < v < e - 0.03]
            if inset:
                s, e = s - proud, e + proud
            for a, b in zip([s, *cuts], [*cuts, e]):
                m = dice.choice(TARRED) if tarred else clay(z0, top)
                # Sooty bricks that meet read as one black blot, and pale ones
                # among them as holes in it, so neither gets a neighbour.
                near = [other for c, d, other in [*above, *laid[-1:]] if c < b + 0.02 and d > a - 0.02]
                if (m in SOOT and any(o in SOOT or o in PALE for o in near)) or (
                    (m in PALE or m in RED) and any(o in SOOT for o in near)
                ):
                    m = MID[(course * 5 + len(laid) * 3) % len(MID)]
                laid.append((a, b, m))
                bricks.lay(m, a, b, z0, z1, -proud, corner)
    if arch:
        # A flat arch of bricks on end over the opening.
        a, b, low, high = arch
        count = round((b - a) / COURSE)
        w = (b - a) / count
        for i in range(count):
            bricks.lay(clay(low, top, False), a + i * w, a + (i + 1) * w, low, high)
    bricks.build()
    # The bed behind, in rectangles round the openings.
    cuts = [x0 + inset, *[v for a, b, *_ in holes for v in (a, b)], x1 - inset]
    for i in range(0, len(cuts), 2):
        a, b = cuts[i], cuts[i + 1]
        if plinth:
            out = 0.03 if inset else 0
            mortar(a - out, b + out, 0, plinth * COURSE, TARRED_JOINTS, 0.03)
        mortar(a, b, plinth * COURSE, top)
    for a, b, _, high in holes:
        mortar(a, b, high, top)
    if plinth and not inset:
        z = plinth * COURSE
        for i in range(0, len(cuts), 2):
            # Moulded bricks as long as a stretcher, each lit at its own corners.
            a, b = cuts[i], cuts[i + 1]
            count = round((b - a) / PITCH)
            w = (b - a) / count
            for j in range(count):
                box(a + (j + 0.5) * w, -0.008, z + 0.012, w - 0.004, 0.05, 0.026, WEATHERING, 0.006)


def coping(x0, x1, z, depth=0.36, out=0.055):
    """Stone slabs with open joints, throated under the front edge."""
    count = max(1, round((x1 - x0) / 0.88))
    w = (x1 - x0) / count
    for i in range(count):
        x = x0 + (i + 0.5) * w
        m = dice.choice(STONE)
        with group((x, depth / 2 - out, z), rot=(-0.045, dice.uniform(-0.003, 0.003), 0)):
            box(0, 0, 0.04, w - 0.007, depth, 0.08, m, 0.009)
    # The corbel course it sits on.
    bricks = Bricks()
    x = x0
    while x < x1 - 0.02:
        b = min(x1, x + PITCH / 2)
        bricks.lay(dice.choice(SOOT), x, b, z - COURSE, z, -0.026)
        x += PITCH / 2
    bricks.build()
    box((x0 + x1) / 2, 0.02, z - COURSE / 2, x1 - x0, 0.07, COURSE - 0.004, SOOT[1], 0)


def tie_plate(x, z):
    """The cast end of an iron rod that ties the wall to the floors."""
    lathe(
        x, -0.002, z,
        [(0.15, 0), (0.152, 0.012), (0.135, 0.02), (0.05, 0.026), (0.045, 0.04), (0, 0.042)],
        IRON, 28, front,
    )
    for k in range(4):
        box(x, -0.022, z, 0.27, 0.014, 0.022, IRON, 0.003, (0, k * pi / 4, 0))
    cyl(x, -0.05, z, 0.026, 0.026, HOOP, front, n=6)


def downpipe(x, top):
    for z0, z1 in [(0.36, 1.9), (1.9, top - 0.2)]:
        cyl(x, -0.075, (z0 + z1) / 2, 0.042, z1 - z0, PAINT_DARK, n=16)
    for z in [0.62, 1.9, 3.05]:
        cyl(x, -0.075, z, 0.052, 0.075, PAINT_DARK, n=16)
        box(x, -0.03, z, 0.17, 0.012, 0.04, PAINT_DARK, 0.003)
        for s in (-1, 1):
            cyl(x + s * 0.068, -0.038, z, 0.01, 0.01, HOOP, front, n=6)
    tube([(x, -0.075, 0.4), (x, -0.08, 0.2), (x, -0.13, 0.12), (x, -0.2, 0.09)], 0.042, PAINT_DARK, bezier=True)
    # Rainwater head.
    lathe(
        x, -0.09, top - 0.26,
        [(0.042, 0), (0.05, 0.03), (0.1, 0.13), (0.105, 0.2), (0.115, 0.205), (0.115, 0.225), (0.09, 0.225), (0.085, 0.12), (0, 0.1)],
        PAINT_DARK, 4, (0, 0, pi / 4),
    )


def screen():
    """The timber screen the quay door hangs in, matching the corridor side.
    Local -Y faces the river; the brick face is y = 0."""
    for s in (-1, 1):
        # Door posts, clear of the slab, then the outer posts on the brick.
        box(s * 0.675, 0.0, 1.61, 0.14, 0.13, 3.2, PAINT, 0.006)
        box(s * 1.3, 0.005, 1.61, 0.12, 0.12, 3.2, PAINT, 0.006)
        box(s * 0.99, 0.02, 0.118, 0.5, 0.09, 0.236, PAINT, 0.004)
        trim(s * 0.99, -0.03, 0.128, 0.42, 0.15, 0.02, 0.014, PAINT_DARK)
        box(s * 0.99, 0.044, 1.18, 0.5, 0.012, 1.9, QUAY_GLASS, 0)
        for x in (0.756, 1.224):
            box(s * x, 0.012, 1.18, 0.028, 0.07, 1.9, PAINT, 0.004)
        for z in (0.244, 0.86, 1.49, 2.118):
            box(s * 0.99, 0.01, z, 0.5, 0.066, 0.03, PAINT, 0.004)
        box(s * 0.99, 0.02, 2.205, 0.5, 0.09, 0.15, PAINT, 0.004)
    # Transom light over the door.
    box(0, 0.0, 2.235, 1.5, 0.12, 0.13, PAINT, 0.006)
    box(0, 0.02, 2.235, 2.72, 0.08, 0.12, PAINT, 0.004)
    box(0, 0.044, 2.56, 2.48, 0.012, 0.52, QUAY_GLASS, 0)
    for x in (-1.0, -0.66, -0.33, 0, 0.33, 0.66, 1.0):
        box(x, 0.012, 2.56, 0.026, 0.07, 0.52, PAINT, 0.003)
    box(0, 0.0, 2.85, 2.72, 0.11, 0.1, PAINT, 0.006)
    # Fascia with the stage number, a moulded cornice and a lead flashing.
    box(0, -0.032, 3.0, 2.68, 0.1, 0.22, PAINT_DARK, 0.005)
    trim(0, -0.085, 3.0, 2.6, 0.17, 0.008, 0.008, leaf)
    # One size of letter, with the lozenge midway between the two.
    size, gap = 0.092, 0.075
    line = [text(label, 0, -0.0845, 3.0, size, leaf, "Serif-Bold", spacing=1.18) for label in ("LONDON MERCANTILE LINE", "STAGE 4")]
    bpy.context.view_layer.update()
    long, short = (o.dimensions.x for o in line)
    left = -(long + short) / 2 - gap
    for o, x in zip(line, (left + long / 2, left + long + 2 * gap + short / 2)):
        o.matrix_world = o.matrix_world @ Matrix.Translation((x, 0, 0))
    box(left + long + gap, -0.085, 3.0, 0.02, 0.003, 0.02, leaf, 0, (0, pi / 4, 0))
    for z, d, h in [(3.13, 0.17, 0.045), (3.168, 0.23, 0.035)]:
        box(0, 0.05 - d / 2, z, 2.76 + d * 0.3, d, h, PAINT, 0.007)
    box(0, -0.05, 3.192, 2.86, 0.26, 0.012, LEAD, 0.003, (0.06, 0, 0))
    # Stone sill under the sidelights and a worn iron threshold.
    for s in (-1, 1):
        box(s * 0.985, -0.03, 0.012, 0.75, 0.2, 0.05, STONE[0], 0.008)
    box(0, 0.045, -0.013, 1.2, 0.16, 0.032, HOOP, 0.003)


def door_lamp():
    """A swan-neck lamp over the door, on while the office is manned."""
    with group((0, 10.3225, 3.62), rot=(0, 0, pi)):
        lathe(0, 0, 0, [(0.075, 0), (0.075, 0.014), (0.04, 0.03), (0.024, 0.055), (0, 0.055)], PAINT_DARK, 24, front)
        tube(
            [(0, -0.04, 0), (0, -0.2, 0.09), (0, -0.42, 0.13), (0, -0.56, 0.05), (0, -0.585, -0.09)],
            0.016, PAINT_DARK, bezier=True,
        )
        with group((0, -0.585, -0.3)):
            lathe(
                0, 0, 0,
                [(0.235, 0), (0.24, 0.008), (0.2, 0.05), (0.12, 0.105), (0.055, 0.14), (0.045, 0.2), (0.025, 0.225), (0, 0.225)],
                PAINT_DARK, 36,
            )
            lathe(0, 0, 0, [(0.05, 0.128), (0.115, 0.095), (0.195, 0.044), (0.233, 0.002)], SHADE_IN, 36)
            ball(0, 0, 0.045, 0.036, 0.036, 0.05, LAMP)
        light((0, -0.585, -0.31), 34, "ffb873", 0.4, (0, -0.72, -3.6))
        light((0, -0.5, -0.36), 5, "ffb873", 0.12)


def crate(x, y, z, w, angle, stencil="L.M.L.", sub="LONDON", height=0.95):
    """A sawn pine packing case: close boards, battens, strapping."""
    a = w / 2
    h = w * height
    with group((x, y, z), rot=(0, 0, angle)):
        box(0, 0, h / 2 + 0.01, w - 0.07, w - 0.07, h - 0.06, pine_dark, 0)
        for side in range(4):
            with group(rot=(0, 0, side * pi / 2)):
                count = 5
                bw = (w - 0.03) / count
                for j in range(count):
                    bx = (j - (count - 1) / 2) * bw
                    box(bx, -a + 0.012 + dice.uniform(-0.0015, 0.0015), h / 2, bw - 0.005, 0.022, h - 0.012,
                        pine if dice.random() < 0.68 else pine_dark, 0.0035)
                for s in (-1, 1):
                    box(0, -a - 0.011, h / 2 + s * (h / 2 - 0.05), w + 0.044, 0.024, 0.095, pine, 0.004)
                    box(s * (a - 0.045), -a - 0.0105, h / 2, 0.088, 0.022, h - 0.2, pine_dark, 0.004)
                    for dx in (-a + 0.045, -0.18 * w, 0.18 * w, a - 0.045):
                        for dz in (-0.022, 0.022):
                            cyl(dx + dz * 0.3, -a - 0.0238, h / 2 + s * (h / 2 - 0.05) + dz, 0.0045, 0.002, HOOP, front, n=6)
                # Flat iron strap with a tension seal.
                for s in (-1, 1):
                    box(s * w * 0.27, -a - 0.0245, h / 2, 0.02, 0.0016, h + 0.004, HOOP, 0)
                # The shipping mark, stencilled on a clear board of its own, on
                # the ends under the becket.
                mark = {0: 0.5, 1: 0.3, 3: 0.3}.get(side)
                if mark:
                    box(0, -a - 0.0045, h * mark, w * 0.49, 0.013, w * 0.215, pine, 0.002)
                    for sx in (-1, 1):
                        for sz in (-1, 1):
                            cyl(sx * w * 0.225, -a - 0.0112, h * mark + sz * w * 0.085, 0.0035, 0.0015, HOOP, front, n=6)
                    text(stencil, 0, -a - 0.0113, h * mark + w * 0.032, w * 0.112, ink, "Mono-Bold", spacing=1.1)
                    text(sub, 0, -a - 0.0113, h * mark - w * 0.058, w * 0.066, ink, "Mono-Bold", spacing=1.1)
                if side % 2:
                    # Rope beckets on the ends.
                    for s in (-1, 1):
                        ball(s * 0.075, -a - 0.004, h * 0.63, 0.017, 0.014, 0.017, SACK)
                    tube([(-0.075, -a - 0.006, h * 0.63), (-0.05, -a - 0.035, h * 0.55), (0, -a - 0.045, h * 0.52),
                          (0.05, -a - 0.035, h * 0.55), (0.075, -a - 0.006, h * 0.63)], 0.0105, SACK, bezier=True)
        count = 6
        for j in range(count):
            box(0, (j - (count - 1) / 2) * w / count, h - 0.004, w + 0.004, w / count - 0.005, 0.022,
                pine if dice.random() < 0.68 else pine_dark, 0.0035)
        for s in (-1, 1):
            box(s * w * 0.27, 0, h + 0.0078, 0.02, w + 0.05, 0.0016, HOOP, 0)
            box(s * w * 0.27, -0.1 * w, h + 0.0095, 0.026, 0.045, 0.003, HOOP, 0.0008)
    return h + 0.0086


def barrel(x, y, turn=0.0, lid=True):
    """A coopered cask: eighteen staves with open arrises, flat iron hoops
    and a sunk head with its bung."""
    outline = [(0.0, 0.252), (0.06, 0.262), (0.2, 0.284), (0.41, 0.3), (0.62, 0.284), (0.76, 0.262), (0.82, 0.252)]
    count = 18
    with group((x, y, 0), rot=(0, 0, turn)):
        for i in range(count):
            a0, a1 = tau * i / count + 0.007, tau * (i + 1) / count - 0.007
            tilt = dice.uniform(-0.0012, 0.0012)
            m = staves if dice.random() < 0.62 else staves_dark
            verts, uv, faces = [], [], []
            u0, v0 = dice.uniform(0.51, 0.7), dice.uniform(0.01, 0.42)
            for j, (z, r) in enumerate(outline):
                for k, (t, dr) in enumerate([(0, -0.006), (0.08, 0), (0.5, 0.0024), (0.92, 0), (1, -0.006)]):
                    a = a0 + (a1 - a0) * t
                    q = r + dr + tilt
                    verts.append((q * cos(a), q * sin(a), z))
                    uv.append((u0 + 0.31 * z, v0 + 0.055 * t))
                    if j and k:
                        n = len(verts) - 1
                        faces.append((n - 6, n - 5, n, n - 1))
            mesh("Stave", verts, faces, m, True, uv)
            # Croze: the stave's own thickness round the sunk head.
            top = []
            for a in (a0, a1):
                for r, z in ((0.246, 0.82), (0.226, 0.82), (0.226, 0.79)):
                    top.append((r * cos(a), r * sin(a), z))
            mesh("Stave end", top, [(0, 3, 4, 1), (1, 4, 5, 2)], staves_dark, uv=[(u0, v0), (u0, v0 + 0.01), (u0 + 0.01, v0 + 0.01)] * 2)
        lathe(0, 0, 0, [(0.243, 0.0), (0.268, 0.2), (0.283, 0.41), (0.268, 0.62), (0.243, 0.78)], black, 24)
        for z, r, h in [(0.035, 0.2595, 0.042), (0.165, 0.28, 0.036), (0.655, 0.28, 0.036), (0.785, 0.2595, 0.042)]:
            grow = 0.006 if 0.1 < z < 0.7 else 0.004
            low, high = (r - grow / 2, r + grow / 2) if z < 0.41 else (r + grow / 2, r - grow / 2)
            lathe(0, 0, z - h / 2, [(low - 0.004, 0), (low + 0.003, 0), (high + 0.003, h), (high - 0.004, h)], HOOP, 36)
        if lid:
            for j in range(5):
                bx = (j - 2) * 0.0905
                half = (0.226**2 - (abs(bx) - 0.03) ** 2) ** 0.5 if abs(bx) > 0.03 else 0.224
                box(bx, 0, 0.782, 0.0885, 2 * half, 0.018, staves if j % 2 else staves_dark, 0.002)
            cyl(0.02, 0.1, 0.794, 0.024, 0.014, pine, n=14)
            text("RUM", 0, -0.045, 0.7915, 0.075, ink, "Mono-Bold", (0, 0, 0), spacing=1.2)


def brazier(x, y):
    """The night watchman's coke fire, in a pierced iron basket on a tray."""
    with group((x, y, 0)):
        box(0, 0, 0.012, 0.74, 0.74, 0.012, IRON, 0.003)
        for s in (-1, 1):
            box(0, s * 0.364, 0.02, 0.74, 0.012, 0.028, IRON, 0.002)
            box(s * 0.364, 0, 0.02, 0.012, 0.716, 0.028, IRON, 0.002)
        for i in range(3):
            a = tau * i / 3 + 0.3
            tube([(0.2 * cos(a), 0.2 * sin(a), 0.5), (0.2 * cos(a), 0.2 * sin(a), 0.2),
                  (0.255 * cos(a), 0.255 * sin(a), 0.03)], 0.011, IRON)
        for i in range(16):
            a = tau * i / 16
            r0, r1 = 0.165, 0.222
            with group((0, 0, 0), rot=(0, 0, a)):
                bar((r0, 0, 0.27), (r1, 0, 0.71), 0.0075, IRON, 6)
        for z, r in [(0.275, 0.166), (0.42, 0.185), (0.565, 0.204), (0.705, 0.223)]:
            lathe(0, 0, z - 0.012, [(r - 0.004, 0), (r + 0.006, 0), (r + 0.0075, 0.024), (r - 0.0025, 0.024)], IRON, 32)
        # Grate, then coke: glowing in the heart, black on top.
        for j in range(7):
            half = (0.16**2 - ((j - 3) * 0.045) ** 2) ** 0.5
            bar(((j - 3) * 0.045, -half, 0.272), ((j - 3) * 0.045, half, 0.272), 0.006, IRON, 6)
        # The shader makes a piece hotter the deeper it lies, so what shows
        # between the outer crusts is the white heart of the fire.
        lathe(0, 0, 0.28, [(0, 0), (0.1, 0), (0.13, 0.2), (0.135, 0.3), (0.08, 0.34), (0, 0.35)], EMBER, 20)
        golden = pi * (3 - 5**0.5)
        for i in range(210):
            # Rows of coke against the bars, each turned past the last.
            t = (i + 0.5) / 210
            z = 0.288 + 0.375 * t + dice.uniform(-0.012, 0.012)
            r = 0.137 + 0.13 * (z - 0.27) + dice.uniform(-0.014, 0.004)
            a = i * golden + dice.uniform(-0.2, 0.2)
            lump(r * cos(a), r * sin(a), z, dice.uniform(0.021, 0.034), EMBER)
        for i in range(74):
            # The heap on top, domed toward the middle.
            r = 0.17 * ((i + 0.5) / 74) ** 0.5
            a = i * golden
            z = 0.668 - 1.5 * r * r + dice.uniform(-0.01, 0.014)
            lump(r * cos(a), r * sin(a), z, dice.uniform(0.02, 0.034), COKE if dice.random() < 0.14 else EMBER)
        # Ash and dead clinker that have dropped through the grate.
        for i in range(64):
            r, a = 0.31 * dice.random() ** 0.62, dice.random() * tau
            lump(r * cos(a), r * sin(a), 0.0195, dice.uniform(0.004, 0.0135), ASH if dice.random() < 0.72 else COKE)
        # The fire lights the boards over the rim. Under the grate it only
        # glows, so the tray is bright in the middle and barred by the legs.
        light((0, 0, 0.8), 25, "ff8a3c", 0.13)
        light((0, 0, 0.235), 2.4, "ff6a24", 0.05)
        for a in (0.4, 2.5, 4.6):
            light((0.5 * cos(a), 0.5 * sin(a), 0.42), 6, "ff7a30", 0.09, (1.6 * cos(a), 1.6 * sin(a), 0))


def lump(x, y, z, size, m):
    """A broken piece of coke: a knocked-about icosahedron."""
    spin = dice.random() * tau
    verts = []
    for i in range(12):
        if i in (0, 11):
            px, py, pz = 0, 0, 1 if i == 0 else -1
        else:
            a = tau * ((i - 1) % 5 + 0.5 * (i > 5)) / 5 + spin
            pz = 0.447 if i <= 5 else -0.447
            px, py = 0.894 * cos(a), 0.894 * sin(a)
        k = size * dice.uniform(0.68, 1.2)
        verts.append((x + k * px, y + k * py, z + k * pz * 0.85))
    faces = []
    for i in range(5):
        a, b = 1 + i, 1 + (i + 1) % 5
        c, d = 6 + i, 6 + (i + 1) % 5
        faces += [(0, a, b), (a, c, b), (b, c, d), (11, d, c)]
    mesh(m.name, verts, faces, m)


def deck():
    """Planks two metres long on joists half a metre apart, their end joints
    staggered, each a little proud or cupped. The nails are in the picture,
    and stand over the joists because every plank starts on one."""
    box(0, 12.72, -0.14, 8.9, 5.02, 0.17, pile, 0)
    pitch, wide, joist = 0.183, 0.174, SPAN / 4
    r = dice.uniform
    starts, above = [], []
    y = 10.262
    while y < 15.1:
        # No joint beside another, nor two rows off if that can be helped.
        shift = dice.choice([k for k in range(4) if k not in starts[-2:]])
        starts.append(shift)
        x, row = -4.5 - joist * shift - joist / 2, []
        while x < 4.45:
            a, b = max(-4.45, x + 0.003), min(4.45, x + SPAN - 0.003)
            if b - a > 0.02:
                which = dice.choice([k for k in range(len(PLANKS)) if k not in above + row[-1:]])
                row.append(which)
                plank(a, b, y - wide / 2, y + wide / 2, -0.0015 + r(-0.0014, 0.001), 0.038, dice.choice(BOARDS), which,
                      a - x, (dice.random() < 0.5, dice.random() < 0.5), (r(-0.007, 0.007), r(-0.0007, 0.0007)))
            x += SPAN
        above = row
        y += pitch
    # Kerb timber, bolted down, and the fendering below it.
    for a, b in [(-4.45, -1.52), (-1.51, 1.51), (1.52, 4.45)]:
        box((a + b) / 2, 15.215, 0.035, b - a - 0.008, 0.19, 0.17, balk, 0.012)
        for k in range(3):
            cyl(a + (b - a) * (k + 0.5) / 3, 15.215, 0.123, 0.022, 0.014, HOOP, n=6)
    box(0, 15.24, -0.36, 8.9, 0.1, 0.6, pile, 0.01)
    for x in (-3.45, 3.45):
        cyl(x, 15.47, -0.4, 0.15, 2.3, pile, n=24, b=0.02)
        for z in (0.36, 0.6):
            lathe(x, 15.47, z, [(0.15, 0), (0.157, 0), (0.157, 0.05), (0.15, 0.05)], HOOP, 28)
        lathe(x, 15.47, 0.75, [(0.156, 0), (0.158, 0.02), (0.1, 0.055), (0, 0.075)], LEAD, 24)
        # Two turns of mooring rope.
        for z in (0.45, 0.492):
            ring(x, 15.47, z, 0.168, 0.02, ROPE_TURNS, n=28)


def yard():
    """The brick enclosure: back wall with the door, two flank walls."""
    top = 4.125
    with group((0, 10.3225, 0), rot=(0, 0, pi)):
        brickwork(-4.4, 4.4, top, holes=[(-1.36, 1.36, 0, 3.225)], arch=(-1.5, 1.5, 3.225, 3.45))
        coping(-4.45, 4.45, top + 0.003)
        screen()
        for s in (-1, 1):
            tie_plate(s * 2.52, 2.62)
        downpipe(-3.62, top)
    for s in (-1, 1):
        with group((3.93 * s, 12.0, 0), rot=(0, 0, -pi / 2 * s)):
            brickwork(-1.7, 1.7, 3.3)
            coping(-1.7, 1.7, 3.303, depth=0.34)
        # A brick pier ends the flank wall by the water.
        with group((4.08 * s, 13.88, 0)):
            for k in range(4):
                with group(rot=(0, 0, k * pi / 2)), group((0, -0.195, 0)):
                    brickwork(-0.195, 0.195, 3.525, inset=0.009)
            # Its plinth is capped in one piece all round.
            box(0, 0, 5 * COURSE + 0.012, 0.456, 0.456, 0.026, WEATHERING, 0.006)
            box(0, 0, 3.565, 0.5, 0.5, 0.08, STONE[0], 0.01)
            mesh(
                "Pier cap",
                [(-0.22, -0.22, 3.605), (0.22, -0.22, 3.605), (0.22, 0.22, 3.605), (-0.22, 0.22, 3.605), (0, 0, 3.72)],
                [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
                STONE[2],
            )


def rope_rail():
    for side in (-1, 1):
        for a, b in [(0.173, 1.621), (1.645, 3.80)]:
            tube(
                [(side * (a + (b - a) * j / 20), 15.045, 0.802 - 0.2 * sin(j * pi / 20)) for j in range(21)],
                0.0165, ROPE,
            )
        for x in (0.172, 1.633, 3.82):
            cyl(x * side, 15.045, 0.4, 0.024, 0.84, PAINT_DARK, n=14)
            lathe(x * side, 15.045, 0, [(0.075, 0), (0.075, 0.012), (0.036, 0.03), (0.028, 0.07), (0, 0.07)], PAINT_DARK, 18)
            ring(x * side, 15.045, 0.802, 0.026, 0.011, aged)
            ball(x * side, 15.045, 0.84, 0.032, 0.032, 0.032, aged)


def watch_corner():
    """Where the night watchman sits: a low crate, a folded sack, his tea."""
    h = crate(-3.5, 12.3, 0, 0.62, 0.2, "TEA", "CALCUTTA", 0.76)
    with group((-3.5, 12.3, h), rot=(0, 0, 0.2)):
        box(0.03, 0.03, 0.012, 0.4, 0.34, 0.024, SACK, 0.009, (0, 0, 0.12))
        box(0.02, 0.05, 0.034, 0.36, 0.17, 0.02, SACK, 0.008, (0.03, 0, 0.09))
        with group((0.21, -0.2, 0)):
            lathe(0, 0, 0, [(0, 0.001), (0.036, 0.001), (0.039, 0.006), (0.04, 0.08), (0.037, 0.08), (0.036, 0.008), (0, 0.007)], MUG, 28)
            ring(0, 0, 0.08, 0.0385, 0.0018, BLUE)
            cyl(0, 0, 0.062, 0.0365, 0.002, material("Black tea", "2b1206", 0.1), n=24)
            tube([(0.039, 0, 0.066), (0.062, 0, 0.062), (0.066, 0, 0.038), (0.04, 0, 0.018)], 0.0045, MUG, bezier=True)


BERTHS = (3.845, 12.106, 1.602)  # The tender signal board on the west wall.


def quay():
    with group(rot=(0, 0, pi)):
        with item("landing"):
            deck()
            rope_rail()
            # The sky. Its colour and strength follow the hour in the shader,
            # so it stays apart from the lamps, which burn all night.
            light((0, 12.793, 4.64), 700, "abc9ed", 6.819, (0, 12.81, 0), 4.857)
            light((-2.25, 18, 3.25), 520, "ffc58d", 3.72, (1.3, 12.08, 1.356), 1.954)
        with item("yard"):
            yard()
        with item("pier"):
            for side in (-1, 1):
                pier_lamp(side * 3.4, 14.4, PAINT)
            door_lamp()
            # The strip lamp over the signal board burns with the rest.
            with group(BERTHS, rot=(0, 0, -pi / 2)):
                light((0, -0.2, 0.6), 7, "ffcf9a", 1.3, (0, -0.069, -0.2), 0.05)
        with item("gate"):
            # The river side of the door the corridor modelled.
            for z in (0.638, 1.497):
                trim(0, 10.24, z, 1.017, 0.679, 0.024, 0.026, mahogany_dark)
                box(0, 10.232, z, 0.86, 0.02, 0.52, mahogany, 0.008)
            box(0, 10.233, 0.115, 1.1, 0.004, 0.2, brass, 0.001)
            box(0.443, 10.236, 1.062, 0.082, 0.014, 0.26, bronze, 0.003)
            cyl(0.443, 10.262, 1.104, 0.02, 0.05, brass, front)
            # Three butt hinges: the pins stand on the line it turns about.
            for z in (0.3, 1.08, 1.86):
                cyl(-0.5975, 10.234, z, 0.0068, 0.115, brass, n=14)
                for dz in (-0.062, 0.062):
                    ball(-0.5975, 10.234, z + dz, 0.0075, 0.0075, 0.007, brass, n=12)
                box(-0.576, 10.2295, z, 0.036, 0.003, 0.11, brass, 0.001)
            ball(0.443, 10.31, 1.104, 0.05, 0.04, 0.05, brass)
        with item("freight"):
            # A hand's breadth off the brick, so air and light get behind.
            h = crate(-3.31, 11.3, 0, 0.92, -0.06)
            crate(-2.32, 11.24, 0, 0.84, 0.05, sub="ROTTERDAM")
            crate(-3.29, 11.27, h, 0.66, 0.2, "L.M.L.", "OPORTO")
            watch_corner()
            crate(3.29, 11.1, 0, 0.78, -0.129, sub="LEITH")
            barrel(3.02, 13.42, 0.3)
            barrel(3.52, 13.0, 1.4)
        with item("brazier"):
            brazier(-2.2, 12.62)
        with item("berths"), group(BERTHS, rot=(0, 0, -pi / 2)):
            notice(PAINT)
        for i, x in enumerate([-2.456, -0.866, 0.866, 2.456]):
            with item("signal-" + str(i)):
                signal(x, 14.728, PAINT)
        with item("bell"), group((0, 14.894, 0)):
            bell()
        with item("launch"), group((0, 16.396, -0.819)):
            launch()
