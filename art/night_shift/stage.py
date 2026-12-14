"""Night Shift: the office, cable gallery, landing and launch.

    python art/kit/export.py --room art/night_shift --quality 24 --out assets/archive/office.bin

build() assembles the whole set. RULES carries the export rules that only
make sense for this set's pieces.
"""

import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))

import studio  # noqa: E402
from rules import Rules  # noqa: E402

studio.FOLDERS.append(HERE)
studio.fine.update(
    {
        "phone",
        "receiver",
        "spectacles",
        "lenses",
        "pen",
        "inkwell",
        "stamp",
        "cup",
        "saucer",
        "lamp",
        "winder",
        "gate-key",
        "office-key",
        # Everything the player examines, opens or leans over.
        "daybooks",
        "register",
        "old-register",
        "orders",
        "dispatch",
        "letter",
        "ledger",
        "map",
        "painting",
        "chart",
        "receipt",
        "passes",
        "telegram",
        "times",
        "directory",
        "repair",
        "desk",
        "safe",
        "cabinet",
        "clock",
        "clock-hatch",
        "pendulum",
        "hour",
        "minute",
        "trunk",
        "trunk-lid",
        "spools",
        "bell",
        "ship",
        "switchboard",
        "sight",
        "office-door",
        "gate",
        "chair",
        "sideboard",
        "sideboard-door-0",
        "sideboard-door-1",
        "cupboard",
        "lining",
        "claim",
        "cases",
        "west-case",
        "ladder",
        *(f"signal-{i}" for i in range(4)),
    }
)
# Drawers and card trays are generated per index.
studio.fine_prefixes = ("file-", "desk-", "cards-")

from desk import DESK_OFFSET  # noqa: E402
from playable import build  # noqa: E402

# Paper slips that sit on the desk. They are lit where they lie in the open.
PAPERS = ("winder", "passes", "telegram", "receipt", "spools", "repair")


class NightShift(Rules):
    kinds = {"Art": 2, "Thames at night": 3}
    emissive = {"Emerald opaline": 5, "Lamp bulb": 6, "Frosted amber": 7, "Morning": 8}
    zoned = {"architecture", "books", "cases", "hall", "building", "window", "landing", "freight"}

    def in_preview(self, obj, name, p):
        """Draw whole silhouettes, deferring small trim on software WebGL."""
        if name in {
            "letter",
            "register",
            "old-register",
            "winder",
            "office-key",
            "gate-key",
            "ship",
            "sight",
        }:
            return True
        if obj.type == "FONT":
            return name.startswith("file-")
        size = np.sort(np.ptp(p, axis=0))
        if name in ("books", "logs") and (size[-1] < 0.12 or size[0] < 0.005 and size[1] < 0.04):
            return False
        if name in ("chair", "architecture", "window", "coat", "landing", "freight"):
            return size[-1] > 0.129 and size[1] > 0.009
        return size[-1] > 0.057 or (size[1] > 0.03 and size[0] > 0.017)

    def charted(self, name, mat):
        return (
            name not in ("books", "logs", "letter", "cards", "gate", "office-door", "lining", "claim")
            and not name.startswith("sideboard-door")
            and not name.startswith(("file-", "cards-", "desk-"))
            and mat.name != "Thames at night"
        )

    def density(self, name):
        return 124 if name in ("desk", "sideboard") else 39 if name in ("hall", "architecture") else 61

    def casts_shadow(self, name):
        # Shade concealed objects in their exposed position. Otherwise a letter
        # would leave a black rectangle when lifted off the cargo form. The
        # baize false floor and cupboard doors swing aside the same way.
        return name not in ("letter", "trunk-lid", "register", "lenses", "lining") and not (
            name.startswith("sideboard-door")
        )

    def probes(self, name, points):
        # A drawer would keep its night-dark interior after moving into the light.
        if name.startswith("desk-"):
            points[points[:, 1] < DESK_OFFSET - 1.044, 1] += 0.39
        if name in PAPERS:
            # Use the pool of light just outside the front rail for paper.
            points[:, 1] += 0.531
        if name.startswith("cards-"):
            points[:, 0] += 0.398
        if name == "office-key":
            points[:, 0] -= 0.409
        return points

    def touch_up(self, name, verts, light, materials):
        # The outsides of the pedestals are baked closed. A tray that slides
        # clear of the rail picks up reflected daylight from the window behind
        # the writer. It must light the printed marks and the sheet equally.
        if name in PAPERS:
            np.maximum(light, np.array([60, 59, 58], dtype=np.uint8), out=light)
        if name == "phone":
            # The edges of the enamel disc are hidden by the finger wheel.
            # Account for diffuse bounce through the ten openings.
            surface = verts[:, 8] == materials.find("Dial enamel")
            light[surface] = np.maximum(light[surface], [76, 72, 65])


RULES = NightShift()
__all__ = ["build", "RULES"]
