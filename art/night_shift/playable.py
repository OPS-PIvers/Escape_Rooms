"""Assemble the set, including parts that move independently during play."""

from math import pi

import bpy
import hall
import studio
from desk import furniture, writers_side
from landing import quay
from records import west
from room import architecture, trim
from studio import (
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cyl,
    data,
    ebony,
    front,
    gold,
    green,
    group,
    ink,
    item,
    linen,
    paper,
    ring,
    steel,
    text,
    wood,
)
from vault import east


def key():
    bar((-0.041, 0, 0), (0.084, 0, 0), 0.004, brass)
    for i in [-1, 1]:
        ring(-0.056, i * 0.013, 0, 0.014, 0.0036, gold)
        box(0.067 + i * 0.01, -0.009, 0, 0.008, 0.017, 0.006, brass)
    ring(-0.075, 0, 0, 0.011, 0.0034, brass)
    for u in [-0.037, -0.03, 0.047, 0.079]:
        cyl(u, 0, 0, 0.007, 0.004, gold, (0, pi / 2, 0))


def slip(width, height, label, m=linen, lines=None):
    """A slip of paper: a heading, and typed `lines` or a hint of writing."""
    box(0, 0, 0, width, height, 0.003, m)
    text(
        label,
        0,
        height * 0.27,
        0.0017,
        min(0.034, width * 1.3 / len(label)),
        ink,
        "Mono-Bold",
        (0, 0, 0),
    )
    for i, line in enumerate(lines or ()):
        size = min(height * 0.085, width * 1.42 / max(map(len, lines)))
        text(line, -width * 0.42, height * (0.09 - 0.105 * i), 0.0017, size, ink, "Mono-Regular", (0, 0, 0), align="LEFT")
    for i in range(0 if lines else 5):
        box(
            -width * 0.075,
            0.025 - i * height * 0.12,
            0.0019,
            width * (0.59 + 0.15 * (i % 2)),
            0.002,
            0.00035,
            aged,
            0,
        )


def desk_clues():
    with item("telegram"), group((-0.823, 1.191, 0.501), rot=(0, 0, 0.154)):
        slip(0.261, 0.175, "HAMBURG   TEL.", paper)
    with item("desk-1-0"), group((0.797, 1.239, 0.182), rot=(0, 0, -0.07)):
        box(0, 0, 0, 0.273, 0.182, 0.03, green)
        box(0, 0, 0.015, 0.267, 0.177, 0.004, linen)
    with item("winder"), group((0.794, 1.239, 0.216), rot=(0, 0, -0.431), scale=(1.18,) * 3):
        cyl(0.03, 0, 0, 0.012, 0.107, brass, (0, pi / 2, 0))
        cyl(0.079, 0, 0, 0.015, 0.013, gold, (0, pi / 2, 0))
        for sign in [-1, 1]:
            ring(-0.044, sign * 0.022, 0, 0.028, 0.006, brass)
            box(-0.043, sign * 0.012, 0, 0.045, 0.016, 0.012, gold)
    with item("receipt"), group((-0.78, 1.238, 0.164), rot=(0, 0, -0.144)):
        slip(0.189, 0.23, "WAGES", linen)
    with item("repair"), group((0.78, 1.173, 0.497), rot=(0, 0, 0.173)):
        slip(0.248, 0.167, "HOROLOGIST")
    with item("spools"), group((0.823, 1.194, 0.332)):
        for x, m in [(-0.114, bronze), (0.009, steel), (0.12, black)]:
            cyl(x, 0, 0, 0.048, 0.027, m)
            ring(x, 0, 0.018, 0.029, 0.003, aged)
            cyl(x, 0, 0.017, 0.008, 0.024, brass)
    with item("passes"), group((-0.805, 1.214, 0.329), rot=(0, 0, -0.139)):
        for i in range(3):
            box(0, i * 0.032, i * 0.005, 0.208, 0.104, 0.004, paper)
        text("ARGOSY", 0, 0.071, 0.013, 0.034, ink, "Serif-Bold", (0, 0, 0))


def corridor_face():
    """The other side of the office door: a panel, and the name on the glass."""
    from wooden import GOUDY

    y = 3.127
    trim(0, y + 0.008, 0.656, 0.961, 0.866, 0.046, 0.03, ebony)
    trim(0, y + 0.024, 0.656, 0.896, 0.812, 0.008, 0.01, brass)
    box(0, y + 0.004, 0.656, 0.78, 0.022, 0.69, wood, 0.012)
    trim(0, y + 0.008, 1.958, 1.042, 0.766, 0.046, 0.034, ebony)
    trim(0, y + 0.018, 1.958, 0.97, 0.69, 0.012, 0.02, brass)
    box(0, y + 0.004, 1.958, 0.954, 0.012, 0.67, data.materials["Frosted amber"], 0)
    for label, z, size in (("DIRECTOR", 2.03, 0.105), ("PRIVATE", 1.885, 0.066)):
        text(label, 0, y + 0.0114, z, size, ink, GOUDY, (pi / 2, 0, pi), spacing=1.22)
    box(0.533, y + 0.006, 1.06, 0.09, 0.014, 0.29, brass, 0.004)
    cyl(0.533, y + 0.03, 1.101, 0.024, 0.05, brass, front)
    ball(0.533, y + 0.078, 1.101, 0.046, 0.038, 0.046, brass)
    cyl(0.533, y + 0.014, 0.98, 0.02, 0.008, aged, front)


def clues():
    with writers_side():
        desk_clues()
    # This key is on the inside of the lower clock cupboard.
    with group(rot=(0, 0, -pi / 2)):
        with item("office-key"), group((1.95, 2.605, 0), rot=(0, 0, -0.34)):
            with group((0, -0.131, 0.407), rot=(pi / 2, pi / 2, 0)):
                key()
            box(0, -0.116, 0.48, 0.016, 0.057, 0.013, aged)
    with group(rot=(0, 0, pi)):
        with item("office-door"):
            with group((0, hall.WALL, 0)):
                hall.office_door(None, wired=False)
            corridor_face()
        with item("times"), group((-1.956, 2.482, 0.916), rot=(0, 0, 0.06)):
            slip(0.23, 0.212, "WINTER TIME", paper, [
                "LISBON      G.M.T.", "LONDON      G.M.T.", "ROTTERDAM   + 20 MIN", "HAMBURG     + 1 HR", "PORT SAID   + 2 HR",
            ])
        with item("directory"), group((-1.112, 3.187, 1.43)):
            box(0, 0, 0, 0.331, 0.025, 0.522, ebony)
            box(0, -0.016, 0, 0.293, 0.008, 0.485, paper)
            text("EXCHANGE", 0, -0.022, 0.166, 0.054, ink, "Serif-Bold")
            for i, title in enumerate(["DESK   100", "TIME   261", "CABLE  313", "PORT   647"]):
                text(title, 0, -0.022, 0.071 - i * 0.061, 0.043, ink, "Mono-Regular")


def build(portable=True):
    studio.portable = portable
    architecture()
    furniture()
    east()
    west()
    hall.south()
    clues()
    quay()
    bpy.context.view_layer.update()
