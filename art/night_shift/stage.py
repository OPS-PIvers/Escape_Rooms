"""Night Shift: the office, cable gallery, landing and launch.

    python art/kit/export.py --room art/night_shift --quality 24 --out assets/archive/office.bin

build() assembles the whole set. RULES carries the export rules that only
make sense for this set's pieces.
"""

import sys
from pathlib import Path

import bpy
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
import playable  # noqa: E402

# Paper slips that sit on the desk. They are lit where they lie in the open.
PAPERS = ("winder", "passes", "telegram", "receipt", "spools", "repair")


# Type printed flat on paper, paint or glass. The bake would smudge the sheet
# round every letter, so it is kept in a piece that casts no shadow.
PRINTED = {"orders", "gallery", "dispatch", "chart", "sight", "switchboard", "hall", "directory"}


def build(portable=True):
    playable.build(portable)
    for obj in bpy.data.objects:
        if obj.type == "FONT" and obj["piece"] in PRINTED:
            obj["piece"] = "lettering"


# Lights the game turns up and down on their own (assets/js/archiveShade.js):
# the desk lamp, and the morning that comes through the quay screen. On the
# quay it is the sky that changes, so there the lanterns and the watchman's
# fire ride in this channel and the sky has the other to itself.
SWITCHED = {"lamp", "daybreak", "pier", "brazier"}


def on_the_wall(points):
    """Read the light of the brick yard on one flat plane before each wall.

    A brick is lit at its corners only. Sampled where they lie, corners that
    sit inside a plate or against a neighbour turn whole bricks black; on one
    plane, a crate or a pipe lays a single soft shadow across them all."""
    x, y, z = (points[:, k].copy() for k in range(3))
    normals = points[:, 3:6].copy()
    side = np.sign(x)
    # The mortar beds, which lie a little behind the faces.
    bed = (np.abs(y + 10.314) < 0.0004) | (np.abs(y + 10.344) < 0.0004)
    # Where one wall runs into another, the corners past the angle are buried.
    # They read their light just short of it.
    back = np.where(z < 3.36, np.clip(x, -3.87, 3.87), x)
    flank = np.clip(y, -13.63, -10.38)
    returned = np.where(np.abs(x) < 4.1, side * np.minimum(np.abs(x), 3.9), x)
    # Distance out from the brick face, the plane, which way it looks, and the
    # place along it.
    walls = [
        (-y - 10.3225, (y > -10.42) & ((np.abs(x) > 1.45) | (z > 3.46) | bed), 1, -10.3225, -1, back),
        (3.93 - np.abs(x), (y > -13.72) & (y < -10.29), 0, 3.93 * side, -side, flank),
        (3.885 - np.abs(x), (y < -13.65) & (np.abs(x) < 4.0), 0, 3.885 * side, -side, y),
        (np.abs(x) - 4.275, (y < -13.65) & (np.abs(x) > 4.2), 0, 4.275 * side, side, y),
        (-y - 14.075, (y < -13.95) & (np.abs(x) > 3.85), 1, -14.075, -1, x),
        (y + 13.685, (y > -13.8) & (y < -13.6) & (np.abs(x) > 3.85), 1, -13.685, 1, returned),
    ]
    best = np.full(len(points), 0.05)
    for out, here, axis, plane, facing, along in walls:
        # At an outer corner two planes are as near: the one it looks out from.
        far = np.abs(out) + 0.01 * (normals[:, axis] * facing < 0.7)
        near = here & (out > -0.0102) & (out < 0.037) & (far < best)
        best[near] = far[near]
        # Clear of the iron plates, and just inside the downpipe.
        plate = (np.hypot(np.abs(x) - 2.52, z - 2.62) < 0.2) & (axis == 1)
        gap = np.where(plate, 0.055, np.where(out > 0.012, 0.0365, 0.024))
        plane, facing = np.broadcast_to(plane, x.shape), np.broadcast_to(facing, x.shape)
        points[near, axis] = (plane + facing * gap)[near]
        points[near, 1 - axis] = along[near]
        points[near, 3:6] = 0
        points[near, 3 + axis] = facing[near]


class NightShift(Rules):
    kinds = {"Art": 2, "Thames at night": 3}
    # 5 opaline shade, 6 bulb, 7 lit office glass, 8 glass facing the morning.
    # 8 and up are drawn in archiveShade.js.
    emissive = {
        "Emerald opaline": 5,
        "Lamp bulb": 6,
        "Frosted amber": 7,
        "Morning": 8,
        "Embers": 9,
        "Quay glass": 9.4,
        "Lantern": 9.6,
        "Milk glass": 9.7,
        "Parchment lamp": 9.8,
    }
    switched = SWITCHED
    # Light bounces for real: off the lit desk, the red runner, the floor.
    bounced = True
    print_image = HERE.parent / "kit" / "materials.png"
    haze = 0.0008
    contact = 0.45
    zoned = {"architecture", "books", "cases", "hall", "building", "window", "landing", "freight", "yard", "lettering"}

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
        if name in ("chair", "architecture", "window", "coat", "landing", "freight", "yard", "pier"):
            return size[-1] > 0.129 and size[1] > 0.009
        return size[-1] > 0.057 or (size[1] > 0.03 and size[0] > 0.017)

    def charted(self, name, mat):
        return (
            name not in ("books", "logs", "letter", "cards", "gate", "office-door", "lining", "claim")
            and not name.startswith("sideboard-door")
            and not name.startswith(("file-", "cards-", "desk-"))
            and mat.name != "Thames at night"
            and not mat.name.startswith(("Plaster mortar joints", "Plaster coping, plinth"))
        )

    def density(self, name):
        return 124 if name in ("desk", "sideboard") else 39 if name in ("hall", "architecture") else 61

    def casts_shadow(self, name):
        # Shade concealed objects in their exposed position. Otherwise a letter
        # would leave a black rectangle when lifted off the cargo form. The
        # baize false floor and cupboard doors swing aside the same way.
        # The silk's pale stripes are printed on the paper they lie on, and the
        # clock's hands turn, so neither may mark what is behind it.
        return name not in ("hour", "minute", "letter", "trunk-lid", "register", "lenses", "lining", "stripes", "lettering") and not (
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
        if name == "yard":
            on_the_wall(points)
        if name in ("gate", "office-door"):
            # Baked shut, the edge of a door is black. Light it as part of the
            # side that shows when it stands open.
            # Both doors hang on their +X edge and swing away from the office:
            # that edge turns to face back, the other one faces on.
            edge = np.abs(points[:, 3]) > 0.7
            out = np.where(points[:, 3] > 0, 1, -1)
            points[edge, 3:6] = np.stack([0 * out, out, 0 * out], 1)[edge]
            # The corners of the slab carry its light, and shut they are buried
            # in the frame. Read them clear of the posts and the threshold.
            middle = -10.178 if name == "gate" else -3.084
            rim = edge | (np.abs(points[:, 0]) > 0.5) | (points[:, 2] < 0.12) | (points[:, 2] > 2.05 if name == "gate" else points[:, 2] > 2.3)
            points[rim, 0] = np.clip(points[rim, 0], -0.46, 0.46)
            points[rim, 2] = np.clip(points[rim, 2], 0.2, 1.95 if name == "gate" else 2.2)
            facing = np.where(edge, out, np.where(np.abs(points[:, 4]) > 0.5, np.sign(points[:, 4]), np.sign(points[:, 1] - middle)))
            points[rim, 1] = (middle + facing * 0.26)[rim]
        if name == "hall":
            # The ceiling beams are let into the cornice, where it is black. Their
            # edges run on from there, so the corners read the light in the open.
            x, y, z = points[:, 0], points[:, 1], points[:, 2]
            beam = (np.abs(y + 5.68) < 0.13) | (np.abs(y + 8.06) < 0.13)
            beam &= (np.abs(np.abs(x) - 1.33) < 0.012) & (z > 2.84)
            points[beam, 0] *= 0.84
            points[beam, 2] = np.minimum(z[beam], 2.918)
        if name == "exit-frame":
            # The doorway's own depth, which the door hides while it is shut.
            jamb = (np.abs(points[:, 3]) > 0.7) & (np.abs(points[:, 0]) < 0.7) & (points[:, 1] < -2.98)
            back = points[:, 1] < -3.12
            points[jamb, 0] *= 0.82
            points[jamb, 2] = np.clip(points[jamb, 2], 0.12, 2.2)
            points[jamb, 1] = np.where(back, -3.22, -2.92)[jamb]
        if name == "switchboard":
            points[:, :3] += points[:, 3:6] * 0.03
        if name == "coat":
            # Cloth lies on cloth: read the light a hand's thickness off it,
            # or every tuck bakes as a black smudge.
            points[:, :3] += points[:, 3:6] * 0.035
        if name == "clock":
            # The arbor stands on the middle of the dial.
            dial = (np.abs(points[:, 2] - 2.26) < 0.3) & (points[:, 3] < -0.9)
            points[dial, 0] -= 0.05
        return points

    def touch_up_switched(self, name, verts, light):
        """The lanterns lay the stacked crates on the wall behind them in one
        hard bar. Most of it is filled in by light off the wet boards."""
        if name != "yard":
            return
        x, y, z = verts[:, 0], verts[:, 1], verts[:, 2]
        behind = (np.abs(x) > 1.6) & (np.abs(y + 10.32) < 0.06) & (z > 0.3) & (z < 2.4)
        for side in (behind & (x > 0), behind & (x < 0)):
            if side.sum() < 400:
                continue  # a batch with none of the brickwork in it
            real = (light[side] / 255.0) ** 4
            real += 0.7 * np.maximum(0, np.percentile(real, 70) - real)
            light[side] = np.minimum(255, 255 * real**0.25).astype(np.uint8)

    def touch_up(self, name, verts, light, materials):
        # The outsides of the pedestals are baked closed. A tray that slides
        # clear of the rail picks up reflected daylight from the window behind
        # the writer. It must light the printed marks and the sheet equally.
        if name in PAPERS:
            np.maximum(light, np.array([60, 59, 58], dtype=np.uint8), out=light)
        if name == "yard":
            # Open sky reaches in behind the crates and the downpipe, so the
            # shade there is deep but never a hole.
            # Stored light is the fourth root of the real thing.
            real = (light / 255.0) ** 4
            soft = 0.55 * np.median(real, axis=0)
            light[:] = np.minimum(255, 255 * (0.80 * real + soft) ** 0.25).astype(np.uint8)
        if name == "gate":
            # Its hanging edge folds back into the doorway, out of the way of
            # the last globe.
            edge = np.abs(verts[:, 3]) > 0.7
            light[edge] = (light[edge] * 0.8).astype(np.uint8)
        if name == "palm":
            # Leaves let some light through, so their shaded side isn't black.
            np.maximum(light, np.array([84, 84, 66], dtype=np.uint8), out=light)
        if name == "phone":
            # The edges of the enamel disc are hidden by the finger wheel.
            # Account for diffuse bounce through the ten openings.
            surface = verts[:, 8] == materials.find("Dial enamel")
            light[surface] = np.maximum(light[surface], [76, 72, 65])


RULES = NightShift()

# art/kit/layout_check.py: Blender's plan axes, metres. The quay runs to
# negative y. The launch lies in the river, below the deck's edge.
_files = [f"{a}-{i}" for a in ("file", "cards") for i in range(0, 1250, 50)]
LAYOUT = dict(
    structure={"architecture", "building", "hall", "exit-frame", "window", "landing", "yard"},
    # Lights only, the pale stripes on the wallpaper, and printed type.
    skip={"daybreak", "stripes", "lettering"},
    ignore=[
        # Joinery scribed round the skirting, and the safe let into the wall.
        "architecture+cases", "architecture+west-case", "cases+west-case",
        "architecture+cabinet", "architecture+parcels", "architecture+safe",
        # Feet standing in the pile of the rug.
        "architecture+desk", "architecture+chair", "architecture+coat", "architecture+sideboard",
        # Two halves of one thing: a lid on its case, lenses in their frame,
        # a cup in its saucer, hands on their arbor, a receiver on its cradle.
        "trunk+trunk-lid", "lining+trunk", "lenses+spectacles", "cup+saucer", "phone+receiver",
        "clock+clock-hatch", "clock+hour", "clock+minute", "clock+pendulum", "clock+office-key",
        "gate-key+safe", "cupboard+sideboard",
        # Things shut away in the drawer that holds them.
        *[f"cabinet+{n}" for n in _files],
        *[f"desk+desk-{a}-{b}" for a in (0, 1) for b in (0, 1, 2)],
        "desk-1-1+spools",
    ],
    # Shown standing open while the walkways are measured.
    stowed={"office-door", "gate"},
    ceiling=3.54,
    bounds=(-4.4, -15.1, 4.4, 3.2),
    walk=[
        ("desk front", 0.0, -1.1), ("clock", 1.3, -1.25), ("safe", 1.3, -0.1),
        ("card cabinet", -1.47, 0.0), ("window", -0.82, 2.37), ("office door", 0.0, -2.6),
        ("masters board", 0.0, -4.6), ("survey rose", 0.0, -6.0), ("relay", 0.2, -9.0),
        ("quay door", 0.0, -11.0), ("signal board", -2.4, -12.3), ("signals", 0.9, -13.7),
        ("bell", 0.0, -13.7), ("tide table", 2.7, -13.6),
    ],
    levels={
        # Stage 4 has no ceiling, so its lamps stand taller than the office.
        "open air": dict(floor=0, ceiling=9, reachable=False, bounds=(-4.45, -15.7, 4.45, -10.3), pieces={"pier"}),
        "river": dict(floor=-1.6, ceiling=1.6, reachable=False, bounds=(-4, -17.6, 4, -15.4), pieces={"launch"}),
    },
)
__all__ = ["build", "RULES", "LAYOUT"]
