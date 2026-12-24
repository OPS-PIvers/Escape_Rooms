"""The library nook behind the swinging bookcase.

x -7.2..-4.23, y -0.6..3.6, 3.6 m high. A reading loft covers the north
end at 1.72 m, reached by a ladder. Under the loft a low storage deck
leaves a crawlspace along the north wall, dark enough to need the torch.
"""

from math import pi
from random import Random

import bpy
from props import books, reading, shelving, tables
from props.boiler_room import tin, tin_red

from classroom import ink_black, wall, floor_boards, chair, HEIGHT
from layout import UV
from studio import (
    aged,
    atlas,
    ball,
    box,
    brass,
    cyl,
    dark,
    group,
    item,
    iron,
    light,
    material,
    ring,
    text,
    up_close,
    wood,
    woods,
    data,
)
from shared import cream, forged, maple, oak, straight

X0, X1 = -7.2, -4.23
Y0, Y1 = -0.6, 3.6
LOFT = 1.72  # loft floor height
LOFT_Y = 2.0  # loft front edge
DECK = 0.7  # storage deck top, the crawlspace ceiling is 0.62
DECK_Y = 2.72
DECK_X = -5.05
LADDER = (-5.975, 1.62)
CATALOGUE = (-5.7, -0.33)
DRAWERS = ["A–B", "C–D", "E–F", "G–H", "I–J", "K", "L", "M", "N–O", "P–Q", "R–S", "T–Z"]
TRUNK = (-6.55, 3.18)
BOARD = (-6.75, 3.25)


def shell():
    floor_boards(X0, -4.0, Y0, Y1, seed=3)
    box((X0 + X1) / 2, (Y0 + Y1) / 2, HEIGHT + 0.03, X1 - X0 + 0.3, Y1 - Y0 + 0.3, 0.06, cream)
    wall(X0, X1, Y1, -1)
    with group(rot=(0, 0, pi)):
        wall(-X1, -X0, -Y0, -1)
    with group(rot=(0, 0, pi / 2)):
        wall(Y0, Y1, -X0, -1)
    with group(rot=(0, 0, -pi / 2)):
        wall(-Y1, -Y0, X1, -1, [(-2.25, -0.95, 0, 2.34)])
    # The passage through the wall, panelled where the bookcase swings.
    for y in (0.95, 2.25):
        box(-4.11, y + (0.01 if y < 1 else -0.01), 1.17, 0.24, 0.02, 2.34, oak, 0.004)
    box(-4.11, 1.6, 2.33, 0.24, 1.3, 0.02, oak, 0.004)


def stacks(x, y, w, rot, seed):
    with group((x, y, 0), rot=(0, 0, rot)):
        shelving.bookcase(w=w, h=2.35, d=0.3, shelves=6, wood=oak, rng=Random(seed), once=[])


def loft():
    with item("loft"):
        w = X1 - X0
        cx = (X0 + X1) / 2
        d = Y1 - LOFT_Y
        box(cx, LOFT_Y + d / 2, LOFT - 0.03, w, d, 0.06, oak)
        n = int(w / 0.14)
        for i in range(n):
            box(X0 + (i + 0.5) * w / n, LOFT_Y + d / 2, LOFT - 0.005, w / n - 0.004, d, 0.012, maple, 0.002)
        for i in range(5):
            # Hung behind the edge beam.
            box(X0 + 0.1 + i * (w - 0.2) / 5, LOFT_Y + 0.055 + (d - 0.055) / 2, LOFT - 0.13, 0.06, d - 0.055, 0.16, oak, 0.006)
        straight(box(cx, LOFT_Y + 0.03, LOFT - 0.12, w, 0.06, 0.2, oak, 0.008))
        # Posts down to the floor at the front, but none in the way in from
        # the bookcase door. That end hangs from a girder that runs back over
        # a post beside the door to the far wall.
        for x in (X0 + 0.06, -5.0):
            box(x, LOFT_Y + 0.05, LOFT / 2, 0.09, 0.09, LOFT, oak, 0.008)
        x = X1 - 0.05
        box(x, LOFT_Y + 0.055 + (d - 0.055) / 2, LOFT - 0.15, 0.09, d - 0.055, 0.2, oak, 0.006)
        box(x, 2.335, (LOFT - 0.25) / 2, 0.09, 0.09, LOFT - 0.25, oak, 0.008)
        # The iron stirrup that carries the beam.
        box(x - 0.01, LOFT_Y - 0.0025, LOFT - 0.135, 0.045, 0.005, 0.17, forged, 0.0015)
        box(x - 0.01, LOFT_Y + 0.0275, LOFT - 0.2225, 0.045, 0.065, 0.005, forged, 0.0015)
        for dz in (-0.035, 0.035):
            ball(x - 0.01, LOFT_Y - 0.005, LOFT - 0.125 + dz, 0.0085, 0.005, 0.0085, forged)
        # Railing with a gap at the ladder.
        gap = (LADDER[0] - 0.34, LADDER[0] + 0.34)
        for a, b in ((X0, gap[0]), (gap[1], X1)):
            box((a + b) / 2, LOFT_Y + 0.04, LOFT + 0.92, b - a, 0.06, 0.05, oak, 0.01)
            box((a + b) / 2, LOFT_Y + 0.04, LOFT + 0.08, b - a, 0.05, 0.04, oak, 0.006)
            k = max(1, int((b - a) / 0.14))
            for i in range(k + 1):
                x = a + 0.03 + i * (b - a - 0.06) / k
                cyl(x, LOFT_Y + 0.04, LOFT + 0.5, 0.014, 0.8, oak, n=10)
            for x in (a + 0.04, b - 0.04):
                box(x, LOFT_Y + 0.04, LOFT + 0.48, 0.07, 0.07, 0.96, oak, 0.008)
    # A barn lantern, wired for a bulb, hanging over the loft. Its globe
    # encloses the light, so it casts no shadow (stage.py).
    with item("loft-lantern"), up_close():
        with group((-5.3, 2.95, HEIGHT), rot=(0, 0, 0.35)):
            reading.barn_lantern(0.56)
        light((-5.3, 2.95, HEIGHT - 0.41), 28, "ffcd8c", 0.09)


def ladder():
    from records import ladder as library_ladder

    before = set(data.objects)
    with item("ladder"), up_close(), group((LADDER[0], LADDER[1], 0), scale=(0.8, 0.8, 0.8)):
        library_ladder()
    wood_rails(set(data.objects) - before)


def wood_rails(objects):
    """Keep a curve's wood grain inside the atlas's timber quadrant.

    Curve bevels unwrap over the whole 0..1 square. Night Shift's atlas hides
    that, but this room's atlas has book spines there, which showed as
    spines painted down the ladder rails. Bake each wooden curve to a mesh
    and squeeze its UVs into the timber quadrant that block() uses."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    for o in objects:
        if o.type != "CURVE" or o.data.materials[0] not in woods:
            continue
        geo = data.meshes.new_from_object(o.evaluated_get(graph))
        for loop in geo.uv_layers.active.data if geo.uv_layers else []:
            u, v = loop.uv
            loop.uv = (0.506 + 0.488 * min(max(u, 0.0), 1.0), 0.006 + 0.488 * min(max(v, 0.0), 1.0))
        geo.transform(o.matrix_world)
        mesh_o = data.objects.new(o.name, geo)
        for c in o.users_collection:
            c.objects.link(mesh_o)
        for k in o.keys():
            mesh_o[k] = o[k]
        data.objects.remove(o)


def deck():
    """Low storage deck under the loft. Crates and boxed readers above it,
    a crawlspace below, and one loose floorboard in the far corner."""
    with item("deck"):
        w = DECK_X - X0
        cx = (X0 + DECK_X) / 2
        d = Y1 - DECK_Y
        box(cx, DECK_Y + d / 2, DECK - 0.04, w, d, 0.06, wood, 0.004)
        box(cx, DECK_Y + 0.02, DECK - 0.08, w, 0.04, 0.08, oak, 0.006)
        for x in (DECK_X - 0.04, X0 + 0.06, (X0 + DECK_X) / 2):
            box(x, DECK_Y + 0.04, (DECK - 0.07) / 2, 0.06, 0.06, DECK - 0.07, oak, 0.006)
        # Boxes of old readers on the deck, up to the loft joists.
        from quay import crate

        crate(-6.7, 3.15, DECK, 0.62, 0.05, stencil="READERS", stencil_sub="GRADE 4")
        crate(-5.9, 3.2, DECK, 0.55, -0.08, stencil="PRIMERS", stencil_sub="1938")
        for x, y, w2, h2, turn in ((-5.32, 2.98, 0.4, 0.3, 0.04), (-5.33, 3.36, 0.36, 0.28, -0.03)):
            with group((x, y, DECK), rot=(0, 0, turn)):
                reading.carton(w2, 0.32, h2)
        # Under the deck: dust, a forgotten tin, the loose board.
        with up_close(), group((-5.6, 3.3, 0)):
            tin(0.055, 0.135, tin_red, fill=None)
    with item("floorboard"), up_close():
        box(BOARD[0], BOARD[1], 0.006, 0.13, 0.62, 0.016, maple, 0.002)
        box(BOARD[0], BOARD[1] + 0.26, 0.016, 0.02, 0.02, 0.006, iron, 0.002)



def catalogue():
    with item("catalogue"), group((*CATALOGUE, 0), rot=(0, 0, pi)):
        shelving.card_catalogue(DRAWERS, oak, ink_black)


# The reading table stands east of the loft ladder, clear of the walkway
# to its foot and of the way in from the bookcase door. One reader sits at
# its east end, facing west towards the oculus.
TABLE = (-5.2, 0.47)


def reading_table():
    tx, ty = TABLE
    with item("table"), group((tx, ty, 0)):
        tables.reading_table(0.96, 0.5, oak)
        # The open dictionary. The printed spread is in schoolwork.js.
        with up_close(), group((-0.065, -0.05, 0.76)):
            reading.open_book()
            reading.ribbon_marker()
    for x, y, rot in ((tx + 0.7, ty, -pi / 2 + 0.08),):
        with item("table-chairs"), group((x, y, 0), rot=(0, 0, rot)):
            chair()
    # Hanging lamp over the table.
    with item("nook-lamp"):
        with up_close(), group((tx, ty, HEIGHT)):
            reading.enamel_pendant(HEIGHT - 2.43)
    light((tx, ty, 2.4), 64, "ffd3a2", 0.09)


def sconce():
    """A brass wall lamp under the loft, on the same switch as the rest."""
    from room import sconce as wall_sconce

    with item("nook-sconce"), up_close(), group((-4.607, Y1 - 3.1395, 0)):
        wall_sconce(0, 1.28)
    light((-4.607, Y1 - 0.21, 1.41), 15, "ffd3a2", 0.06)


def oculus():
    """Round window high in the west wall; moonlight falls on the table."""
    with item("oculus"), group((X0 + 0.06, 0.9, 2.9), rot=(0, 0, pi / 2)):
        ring(0, 0, 0, 0.34, 0.04, oak, (pi / 2, 0, 0))
        ring(0, -0.02, 0, 0.3, 0.015, cream, (pi / 2, 0, 0))
        box(0, -0.01, 0, 0.58, 0.02, 0.02, cream, 0.004)
        box(0, -0.01, 0, 0.02, 0.02, 0.58, cream, 0.004)
    light((X0 - 0.5, 0.9, 3.0), 60, "9fb6e8", 0.6, (-5.5, 0.8, 0.8), 0.6)


def trunk():
    x, y = TRUNK
    with item("trunk"), up_close(), group((x, y, LOFT), rot=(0, 0, 0.04)):
        box(0, 0, 0.19, 0.8, 0.46, 0.38, steamer, 0.01)
        for s in (-1, 1):
            box(s * 0.28, 0, 0.19, 0.04, 0.47, 0.39, oak, 0.004)
            box(s * 0.405, 0, 0.19, 0.012, 0.3, 0.06, iron, 0.003)
        box(0, 0, 0.02, 0.82, 0.48, 0.04, oak, 0.004)
        text("R. L.", 0, -0.236, 0.24, 0.05, paint_white, "Serif-Bold")
    with item("trunk-lid"), up_close(), group((x, y, LOFT), rot=(0, 0, 0.04)):
        box(0, 0, 0.42, 0.8, 0.46, 0.08, steamer, 0.012)
        for s in (-1, 1):
            box(s * 0.28, 0, 0.42, 0.04, 0.47, 0.085, oak, 0.004)
        box(0, -0.235, 0.39, 0.06, 0.012, 0.08, brass, 0.004)
        cyl(0, -0.245, 0.36, 0.018, 0.012, brass, (pi / 2, 0, 0), n=16)


steamer = material("Green canvas", "3c4a3a", 0.8, speckle=40, micro=200)
paint_white = material("Stencil white", "d8d0bc", 0.8)


def loft_clutter():
    with item("loft-clutter"):
        # A low case of the oldest books against the back wall.
        with group((-5.42, 3.6 - 0.165, LOFT)):
            shelving.bookcase(w=1.02, h=0.98, d=0.28, shelves=3, wood=oak, rng=Random(8), bound=True, once=[])
            with up_close():
                with group((-0.3, 0.0, 0.98), rot=(0, 0, 0.06)):
                    reading.tied_magazines(11, seed=5)
                with group((0.3, -0.115, 0.98), rot=(0, 0, 0.1)):
                    books.flat(0, 3, 0.2, Random(3), ("LIVES OF THE EXPLORERS", "BIRDS & TREES", "WORLD ATLAS"))
        # Old wall maps stood in the corner, and two cartons.
        with up_close():
            for x, y, lean, slant, tall in ((-4.33, 3.43, -0.08, 0.02, 1.12), (-4.42, 3.44, -0.07, -0.03, 1.24), (-4.51, 3.42, -0.1, 0.035, 1.02), (-4.36, 3.33, -0.12, 0.05, 0.94)):
                with group((x, y, LOFT + 0.003), rot=(lean, slant, 0)):
                    reading.rolled_map(tall, 0.031)
        for z, turn, h in ((0, 0.05, 0.3), (0.302, -0.09, 0.26)):
            with group((-4.62, 2.74, LOFT + z), rot=(0, 0, turn - pi / 2)):
                reading.carton(0.42, 0.42, h)
        # The place where Ruth read: a cushion, a blanket, and the last pile
        # she carried up.
        with up_close():
            with group((-5.36, 2.62, LOFT + 0.001), rot=(0, 0, 0.25)):
                reading.cushion()
            with group((-5.4, 2.99, LOFT + 0.001), rot=(0, 0, -0.08)):
                reading.folded_blanket(0.42, 0.26)
            with group((-4.98, 2.36, LOFT + 0.001), rot=(0, 0, 2.7)):
                books.flat(0, 4, 0.2, Random(11), ("THE NORTHERN SKY", "TWICE-TOLD TALES", "KNOTS & RIGGING", "LITTLE WOMEN"))
            with group((-5.02, 2.72, LOFT + 0.001), rot=(0, 0, 0.7)):
                reading.tied_magazines(13)


def build():
    with item("nook"):
        shell()
    # Shelving on the west and south walls.
    with item("shelves"):
        stacks(X0 + 0.22, 0.78, 1.85, pi / 2, 1)
        stacks(-4.75, Y0 + 0.22, 0.8, pi, 4)
        stacks(-6.6, Y0 + 0.22, 0.81, pi, 6)
    loft()
    ladder()
    deck()
    catalogue()
    reading_table()
    sconce()
    oculus()
    trunk()
    loft_clutter()
