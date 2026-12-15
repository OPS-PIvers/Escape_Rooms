"""The library nook behind the swinging bookcase.

x -7.2..-4.23, y -0.6..3.6, 3.6 m high. A reading loft covers the north
end at 1.72 m, reached by a ladder. Under the loft a low storage deck
leaves a crawlspace along the north wall, dark enough to need the torch.
"""

from math import pi, tau

from classroom import ink_black, wall, floor_boards, book_cloth, chair, HEIGHT
from layout import UV
from studio import (
    aged,
    atlas,
    bar,
    box,
    brass,
    cyl,
    dark,
    ebony,
    group,
    item,
    iron,
    lathe,
    light,
    linen,
    material,
    opalescent,
    paper,
    plane,
    ring,
    text,
    up_close,
    wood,
)
from shared import cream, maple, oak

X0, X1 = -7.2, -4.23
Y0, Y1 = -0.6, 3.6
LOFT = 1.72  # loft floor height
LOFT_Y = 2.0  # loft front edge
DECK = 0.7  # storage deck top, the crawlspace ceiling is 0.62
DECK_Y = 2.72
DECK_X = -5.05
LADDER = (-5.975, 1.62)
CATALOGUE = (-5.7, -0.36)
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


def shelving(x, y, w, h, depth=0.3, rot=0, rows=5, seed=0):
    """Fixed library shelving built facing -Y in its own frame."""
    with group((x, y, 0), rot=(0, 0, rot)):
        for s in (-1, 1):
            box(s * (w / 2 - 0.015), 0, h / 2, 0.03, depth, h, oak, 0.005)
        box(0, depth / 2 - 0.005, h / 2, w, 0.01, h, oak, 0.002)
        box(0, -0.01, h + 0.025, w + 0.04, depth + 0.03, 0.05, oak, 0.008)
        u0, v0, u1, v1 = UV["spines"]
        pitch = (h - 0.12) / rows
        for k in range(rows):
            z = 0.1 + k * pitch
            box(0, 0, z, w - 0.03, depth - 0.02, 0.022, oak, 0.004)
            bh = min(0.34, pitch - 0.06)
            row = (k + seed) % 8
            a = (seed * 0.27 + k * 0.13) % 0.6
            vv0 = v0 + (v1 - v0) * row / 8
            plane((0, -0.04, z + 0.011 + bh / 2), w - 0.06, bh, atlas, (u0 + (u1 - u0) * a, vv0, u0 + (u1 - u0) * (a + 0.4 * w / 1.3), vv0 + (v1 - v0) / 8))
            box(0, 0.05, z + 0.011 + bh / 2, w - 0.06, 0.16, bh, dark)


def loft():
    with item("loft"):
        w = X1 - X0
        cx = (X0 + X1) / 2
        d = Y1 - LOFT_Y
        box(cx, LOFT_Y + d / 2, LOFT - 0.03, w, d, 0.06, oak)
        n = int(w / 0.14)
        for i in range(n):
            box(X0 + (i + 0.5) * w / n, LOFT_Y + d / 2, LOFT - 0.005, w / n - 0.004, d, 0.012, maple, 0.002)
        for i in range(6):
            box(X0 + 0.1 + i * (w - 0.2) / 5, LOFT_Y + d / 2, LOFT - 0.13, 0.06, d, 0.16, oak, 0.006)
        box(cx, LOFT_Y + 0.03, LOFT - 0.12, w, 0.06, 0.2, oak, 0.008)
        # Posts down to the floor at the front corners and middle.
        for x in (X0 + 0.06, -5.0, X1 - 0.06):
            box(x, LOFT_Y + 0.05, LOFT / 2, 0.09, 0.09, LOFT, oak, 0.008)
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
        # A lantern hanging under the roof beam over the loft.
        with group((-5.3, 3.0, HEIGHT)):
            bar((0, 0, -0.02), (0, 0, -0.5), 0.005, iron, n=6)
            cyl(0, 0, -0.54, 0.05, 0.03, aged, n=16)
            cyl(0, 0, -0.63, 0.04, 0.14, opalescent, n=16)
        light((-5.3, 3.0, HEIGHT - 0.65), 9, "ffcd8c", 0.08)


def ladder():
    from records import ladder as library_ladder

    with item("ladder"), up_close(), group((LADDER[0], LADDER[1], 0), scale=(0.8, 0.8, 0.8)):
        library_ladder()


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
        for i, (x, y, w2, h2) in enumerate(((-5.35, 3.0, 0.4, 0.3), (-5.35, 3.35, 0.35, 0.28), (-7.0, 2.85, 0.3, 0.25))):
            box(x, y, DECK + h2 / 2, w2, 0.32, h2, cardboard, 0.01)
            box(x, y, DECK + h2 + 0.002, w2 * 0.98, 0.02, 0.004, tape, 0)
        # Under the deck: dust, a forgotten tin, the loose board.
        box(-5.6, 3.3, 0.04, 0.16, 0.12, 0.08, aged, 0.006)
    with item("floorboard"), up_close():
        box(BOARD[0], BOARD[1], 0.006, 0.13, 0.62, 0.016, maple, 0.002)
        box(BOARD[0], BOARD[1] + 0.26, 0.016, 0.02, 0.02, 0.006, iron, 0.002)


cardboard = material("Cardboard", "8a6a44", 0.88, speckle=30)
tape = material("Paper tape", "b89a64", 0.7)


def catalogue():
    """A small oak card catalogue on legs against the south wall,
    three columns of four drawers, each with a brass label frame."""
    x, y = CATALOGUE
    with group((x, y, 0), rot=(0, 0, pi)):
        # Local -Y faces into the nook (north) after the turn.
        w, d, h = 0.78, 0.46, 0.62
        z0 = 0.62
        with item("catalogue"):
            box(0, 0, z0 + h / 2, w, d, h, oak, 0.008)
            box(0, 0, z0 + h + 0.02, w + 0.04, d + 0.04, 0.04, oak, 0.01)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    lathe(sx * (w / 2 - 0.05), sy * (d / 2 - 0.05), 0, [(0, 0), (0.025, 0), (0.03, 0.1), (0.022, 0.4), (0.03, 0.55), (0.035, z0), (0, z0)], oak, 16)
            box(0, 0, z0 - 0.02, w, d, 0.04, oak, 0.006)
        for k, label in enumerate(DRAWERS):
            col = k // 4
            row = 3 - k % 4
            dx = (col - 1) * 0.25
            dz = z0 + 0.08 + row * 0.15
            with item(f"drawer-{k}"):
                box(dx, -d / 2 + 0.14, dz, 0.23, 0.3, 0.13, oak, 0.004)
                box(dx, -d / 2 - 0.004, dz, 0.235, 0.012, 0.135, oak, 0.004)
                with up_close():
                    box(dx, -d / 2 - 0.012, dz + 0.03, 0.08, 0.004, 0.035, brass, 0.002)
                    box(dx, -d / 2 - 0.013, dz + 0.03, 0.068, 0.002, 0.026, linen, 0)
                    text(label, dx, -d / 2 - 0.0145, dz + 0.03, 0.017, ink_black, "Serif-Bold")
                    lathe(dx, -d / 2 - 0.03, dz - 0.025, [(0, 0), (0.012, 0), (0.014, 0.01), (0.006, 0.02), (0, 0.02)], brass, 16, (pi / 2, 0, 0))


def reading_table():
    with item("table"), group((-5.7, 0.78, 0)):
        box(0, 0, 0.74, 1.3, 0.75, 0.04, oak, 0.01)
        box(0, 0, 0.68, 1.2, 0.65, 0.08, oak, 0.006)
        for sx in (-1, 1):
            for sy in (-1, 1):
                lathe(sx * 0.58, sy * 0.3, 0, [(0, 0), (0.03, 0), (0.035, 0.08), (0.025, 0.3), (0.035, 0.5), (0.03, 0.66), (0, 0.66)], oak, 16)
        # An open dictionary and a stack of returned slips.
        with up_close():
            box(-0.2, -0.05, 0.775, 0.26, 0.36, 0.03, paper, 0.004)
            box(0.07, -0.05, 0.775, 0.26, 0.36, 0.03, paper, 0.004)
            box(-0.065, -0.05, 0.765, 0.56, 0.38, 0.012, book_cloth[2], 0.004)
            text("D", -0.2, 0.08, 0.792, 0.03, ink_black, "Serif-Bold", (0, 0, 0))
    for x, y, rot in ((-6.55, 0.8, pi / 2 - 0.06), (-4.9, 0.74, -pi / 2 + 0.08)):
        with item("table-chairs"), group((x, y, 0), rot=(0, 0, rot)):
            chair()
    # Hanging lamp over the table.
    with item("nook-lamp"):
        bar((-5.7, 0.78, HEIGHT - 0.02), (-5.7, 0.78, 2.6), 0.006, brass, n=8)
        lathe(-5.7, 0.78, 2.45, [(0, 0), (0.2, 0), (0.18, 0.04), (0.1, 0.12), (0.04, 0.16), (0, 0.17)], green_enamel, 32)
        lathe(-5.7, 0.78, 2.44, [(0, 0), (0.05, 0), (0.05, 0.05), (0, 0.05)], opalescent, 16)
    light((-5.7, 0.78, 2.38), 26, "ffd09a", 0.1)


green_enamel = material("Green enamel", "1f4a3a", 0.3, coat=0.4)


def oculus():
    """Round window high in the west wall; moonlight falls on the table."""
    with item("oculus"), group((X0 + 0.06, 0.9, 2.9), rot=(0, 0, pi / 2)):
        ring(0, 0, 0, 0.34, 0.04, oak, (pi / 2, 0, 0))
        ring(0, -0.02, 0, 0.3, 0.015, cream, (pi / 2, 0, 0))
        box(0, -0.01, 0, 0.58, 0.02, 0.02, cream, 0.004)
        box(0, -0.01, 0, 0.02, 0.02, 0.58, cream, 0.004)
    light((X0 - 0.5, 0.9, 3.0), 30, "9fb6e8", 0.6, (-5.5, 0.8, 0.8), 0.6)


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
        # A rolled banner, stacked readers and a broken globe stand.
        cyl(-4.9, 3.3, LOFT + 0.06, 0.06, 1.1, linen, (0, pi / 2, 0.2), n=16)
        for i in range(5):
            box(-5.35, 2.5, LOFT + 0.025 + i * 0.05, 0.26 - 0.01 * i, 0.19, 0.045, book_cloth[i % 6], 0.004)
        for i in range(3):
            box(-4.65, 2.75, LOFT + 0.15 + i * 0.3, 0.42, 0.42, 0.28, cardboard, 0.01)


def build():
    with item("nook"):
        shell()
    # Shelving on the west and south walls.
    with item("shelves"):
        shelving(X0 + 0.17, 0.6, 2.3, 2.3, rot=pi / 2, rows=6, seed=1)
        shelving(-4.75, Y0 + 0.17, 0.8, 2.3, rot=pi, rows=6, seed=4)
        shelving(-6.7, Y0 + 0.17, 0.9, 2.3, rot=pi, rows=6, seed=6)
    loft()
    ladder()
    deck()
    catalogue()
    reading_table()
    oculus()
    trunk()
    loft_clutter()
