"""Starter study: a small room assembled only from kit materials and
Night Shift props. Copy this folder to begin a new baked room.

    python art/kit/export.py --room art/starter --quality 12 --out assets/starter/room.bin

Every prop below comes from art/CATALOG.md. Each one builds at the origin
(or takes its position), so placing it is one `with group(...)` line.
"""

import sys
from math import pi
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE.parent / "night_shift"))

import studio  # noqa: E402
from desk import DESK_CENTRE, base, chair, cup, lamp, panelling, writers_side  # noqa: E402
from hall import coatstand, office_door  # noqa: E402
from quay import crate  # noqa: E402
from room import case, ledgers, sconce  # noqa: E402
from rules import Rules  # noqa: E402
from studio import box, ebony, group, item, light, oak, plaster, wallpaper, wood  # noqa: E402
from telephone import telephone  # noqa: E402
from vault import clock, painting, palm  # noqa: E402

# 6.4 m square, like Night Shift's office, so wall-mounted props line up.
HALF = 3.2
HEIGHT = 3.2

# Full detail for anything the player can walk up to.
studio.fine.update({"desk", "lamp", "phone", "cup", "chair", "clock"})


class Starter(Rules):
    # The bank lamp's shade and bulb glow with the lamp uniform, as in Night Shift.
    emissive = {"Emerald opaline": 5, "Lamp bulb": 6}


RULES = Starter()


def shell():
    """Board floor, ceiling and four papered walls with skirting and a dado rail."""
    # Boards rather than one slab, so the wood grain runs at board scale.
    boards = 32
    width = 2 * HALF / boards
    for i in range(boards):
        x = -HALF + width * (i + 0.5)
        box(x, 0, -0.02, width - 0.003, 2 * HALF, 0.04, oak if i % 3 else wood, 0.0015)
    box(0, 0, HEIGHT + 0.02, 2 * HALF, 2 * HALF, 0.04, plaster)
    for k in range(4):
        # Walls are modelled as the +Y (north) wall, then turned into place.
        with group(rot=(0, 0, k * pi / 2)):
            box(0, HALF + 0.02, HEIGHT / 2, 2 * HALF + 0.04, 0.04, HEIGHT, wallpaper)
            box(0, HALF - 0.015, 0.09, 2 * HALF, 0.03, 0.18, ebony)
            box(0, HALF - 0.012, 0.92, 2 * HALF, 0.024, 0.04, ebony)


def build(portable=True):
    studio.portable = portable
    with item("architecture"):
        shell()
        light((0, 0, HEIGHT - 0.2), 30, "ffdbac", 0.9, (0, 0, 0))

    # North wall: bookcases either side of a painting, two sconces.
    with item("cases"):
        for x in (-2.2, 2.2):
            case(x, 1.16)
    painting(0, 1.85, 1.2, 0.76, "clipper")
    for x in (-1.25, 1.25):
        sconce(x, 1.95)

    # Desk group in the middle of the room, the writer facing the door.
    with writers_side():
        with item("desk"), group((0, DESK_CENTRE, 0)):
            base()
            panelling()
        with item("lamp"), group((-0.671, 1.437, 0.8), rot=(0, 0, 0.253)):
            lamp()
        with item("phone"), group((0.756, 1.359, 0.8), rot=(0, 0, -0.34)):
            telephone(exchange=("STUDY", "100", "EXT."))
        with item("cup"), group((-0.849, 1.136, 0.8), rot=(0, 0, -0.31)):
            cup()
        ledgers(0.45, 1.62, 0.8, 3)
    with item("chair"), group((0, 1.731, 0), rot=(0, 0, -0.045)):
        chair()

    # East wall: longcase clock and a palm.
    with group(rot=(0, 0, -pi / 2)):
        with item("clock"), group((-1.2, 2.9, 0)):
            clock()
        palm(1.6, 2.6, 0.8)

    # West wall: coat stand and a packing crate.
    with group(rot=(0, 0, pi / 2)):
        with item("coat"), group((1.4, 2.75, 0)):
            coatstand()
        crate(-1.5, 2.6, 0.38, 0.7, 0.2, stencil="STUDY", stencil_sub="No. 1")

    # South wall: the way out.
    with group(rot=(0, 0, pi)), item("door"):
        office_door(sign="STUDY")
