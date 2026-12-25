"""The Second Copy: a state history museum's historic wing after it closes
early on a field-trip day: the hall, the rotunda with its timeline, six
galleries of Minnesota's history and collections storage.

    /opt/escape-tools/bin/python art/kit/layout_check.py --room art/second_copy --map /tmp/second_copy-plan.png
    /opt/escape-tools/bin/python art/kit/export.py --room art/second_copy --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/second_copy/room.bin
    /opt/escape-tools/bin/python art/kit/compact.py assets/second_copy/room.bin

build() models the whole set; RULES carries the export rules for its
pieces. Measurements are in shared.py. While working on one room, set
SECOND_COPY_ONLY (say "g5" or "hall,rotunda") to build and bake just that
part, with half the light texels: about two minutes instead of fifteen.
"""

import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE.parent / "night_shift"))
sys.path.insert(0, str(HERE))

import studio  # noqa: E402
import local  # noqa: E402,F401  (this room's finishes, before the kit's props)
from rules import Rules  # noqa: E402
from props import museum  # noqa: E402

PARTS = ("hall", "rotunda", "g1", "g2", "g3", "g4", "g5", "g6", "storage")
ONLY = tuple(p for p in os.environ.get("SECOND_COPY_ONLY", "").split(",") if p)

# Pieces the game moves, opens or lets the player pick up.
DRAWERS = {
    # name: how far the light samples move with it, along (x, y).
    "map-drawer": (0, 0.6),
    "case-drawer": (-0.6, 0),
    "relief-drawer": (0, -0.3),
    "bench-drawer": (0, 0.36),
    "mail-drawer": (-0.3, 0),
    "log-drawer": (-0.4, 0),
}
MOVING = {"store-door", "exit-door", "folder-left", "folder-right", "strongbox-lid", "hall-clock-hour", "hall-clock-minute", *DRAWERS}
NEEDLES = {f"gate-needle-{k}" for k in ("north", "south", "east")}
MOVING |= NEEDLES
studio.fine.update(
    MOVING
    | {
        "keypad",
        "case",
        "case-card",
        "map-table",
        "plate-rack",
        "cart",
        "phone",
        "notepad",
        "rotation-card",
        "tray",
        "convention-model",
        "fire-doors",
        "relief-table",
        "gate-north",
        "gate-south",
        "gate-east",
        "vial",
        "diorama",
        "diorama-mirror",
        "canoe",
        "tools-case",
        "counter",
        "ledger",
        "counter-goods",
        "strongbox",
        "price-board",
        "fort-model",
        "voyageur-canoe",
        "case-note",
        "work-order",
        "guard-clipboard",
        "wet-floor",
        "cart-board",
        "delegate-desk",
        "delegate-chair",
        "listen-bench",
        "cause-board",
        "kit-case",
        "flag-case",
        "rail-map",
        "mill-case",
        "ore-case",
        "mine-car",
        "baggage-wagon",
        "crosscut-saw",
        "radio",
        "radio-dial",
        "tv",
        "tv-screen",
        "tv-knob",
        "log-board",
        "log-desk",
        "capitol-case",
        "guest-book",
        "suffrage-banner",
        "hall-clock",
        "hall-clock-hour",
        "hall-clock-minute",
        "wing-map",
        "guide-rack",
        "door-bench-east",
        "door-bench-west",
        "door-extinguisher",
    }
)
# Nine rooms in one file: small edges get one facet, larger ones two.
studio.edge_segments = (2, 1)
studio.fine_prefixes = ("bay-", "label-", "panel-", "listen-", "trunk-", "frame-")


# Finishes view.js lays the banded stone picture over (kind 0.3).
STONE = {name: 0.3 for name in ("Kasota limestone slate", "Mankato stone slate", "Kasota floor slate")}


WAINSCOT = {museum.oak.name, museum.ebony.name}


class SecondCopy(Rules):
    emissive = {"Exit green": 4, "Exit lettering": 4, "Phone screen": 4, "Status red": 4}
    # Kind 6: the canoe hulls' bark, which view.js shades with the bark
    # picture (assets/second_copy/bark.webp, written by atlas.py); 6.2:
    # the two city photographs (cities.webp); 6.3: the pictures on the
    # second sheet (pictures2.webp); 6.45: beaver fur, shaded
    # with the tiling fur picture (fur.webp) along museum.fur_uv's UVs.
    kinds = {"Art": 2, "Canoe bark golden": 6, "Canoe bark tan": 6, "Canoe bark umber": 6, "Canoe bark dark": 6, "Canoe bark white": 6, "City photographs": 6.2, "Art second sheet": 6.3, "Ice front": 2, "Tundra picture": 6.3, "Strata picture": 6.3, "Granite picture": 6.3, "Warm granite picture": 6.3, "Taconite picture": 6.3, "Turf picture": 6.3, "Foliage picture": 6.3, "Dark foliage picture": 6.3, "Masonry picture": 6.3, "Pine bark picture": 6.3, "Birch bark picture": 6.3, "Ore picture": 6.3, "Dark ore picture": 6.3, "Beaver pelt velvet": 6.45, **STONE}
    zoned = {"building", "floor", "lights", "track-heads", "furniture", "dome", "dome-ribs"}
    # Glass the game draws live, and the walls' masonry cores (shell.py).
    skipped = {"Glazing", "Masonry core"}
    # Light bounces for real between stone, oak and plaster, each wall
    # lending its colour to what stands near it.
    atlas_width = 4096
    bounced = True
    print_image = HERE.parents[1] / "assets/second_copy/materials.webp"
    haze = 0.0015
    contact = 0.5
    unbury = "every edge"
    merge_finishes = True
    welded = frozenset({"building"})

    def casts_shadow(self, name):
        return name not in MOVING and name not in ("lights", "sky-glass", "dome-ribs", "motto", "floor-boss", "guard-clipboard", museum.MARKS)

    def probes(self, name, points):
        # Light each drawer where it slides out to, not shut in its table.
        if name in DRAWERS:
            points[:, 0] += DRAWERS[name][0]
            points[:, 1] += DRAWERS[name][1]
        if name == "strongbox-lid":
            # Light the lid's underside where it swings open to (view.js
            # pivots.box: about its back hinge, 1.85 rad), so its baize
            # isn't black; its top keeps the light of the shut box.
            import numpy as np

            a = -1.85
            c, s_ = np.cos(a), np.sin(a)
            hy, hz = 14.25 + 0.2 + 0.002, 0.285
            under = points[:, 5] < -0.5
            y, z = points[under, 1] - hy, points[under, 2] - hz
            points[under, 1], points[under, 2] = hy + y * c - z * s_, hz + y * s_ + z * c
            ny, nz = points[under, 4].copy(), points[under, 5].copy()
            points[under, 4], points[under, 5] = ny * c - nz * s_, ny * s_ + nz * c
        return points

    def charted(self, name, mat):
        # Light-atlas samples are not moved by probes(), so the drawers
        # keep vertex light, which is sampled where they slide out to.
        return name not in DRAWERS and name not in ("strongbox-lid", "sun-blinds")

    def density(self, name):
        return self.texels(name) * (0.5 if ONLY else 1)

    def density_on(self, name, mat):
        # The sun's bars and the lamps' pools fall on the plaster walls, and
        # the wainscot's rails and panels leave narrow strips between them.
        if name == "building":
            finish = mat.name.split(".")[0]
            if finish.endswith("plaster") and finish[:7] != "Ceiling":
                return 2 * self.density(name)
            if finish in WAINSCOT:
                return 2.5 * self.density(name)
            if mat.name.split(".")[0] in STONE:
                return 2 * self.density(name)
        # What lies under the floorboards is only seen in their joints.
        if name == "floor" and mat.name.split(".")[0] == museum.ebony.name:
            return 6
        return self.density(name)

    def softness(self, name, mat):
        # The sun's edges run slantwise over the plaster: spread over a texel
        # and a half they read as soft light, not as a flight of steps.
        # So do they on a printed board and on the fire doors.
        if name.startswith(("panel-", "hall-frame", "hall-photo")) or name == "fire-doors":
            return 0.05
        return 0.05 if name == "building" and mat.name.split(".")[0].endswith("plaster") else 0.0

    def texels(self, name):
        # A big building: the shell gets fewer texels than the things the
        # player handles up close.
        if name == "building":
            return 15
        if name == "floor":
            return 31
        if name in ("dome", "dome-ribs"):
            return 40
        if name in studio.fine or name.startswith(studio.fine_prefixes):
            return 50
        return 36


RULES = SecondCopy()

# art/kit/layout_check.py: the plan frame, metres. Walk points are places a
# player must be able to reach along a 0.9 m wide path.
LAYOUT = dict(
    structure={"building", "floor"},
    skip={"lights", "track-heads"},
    # The bark's lenticels and stitches and the banner's letters are their
    # own piece only so they cast no shadow; they sit on their objects.
    # The clock's dial is let into its stone surround.
    ignore=["building+hall-clock", "bark-marks+flag-case", "bark-marks+mine-car", "bark-marks+canoe", "bark-marks+tools-case", "bark-marks+voyageur-canoe", "bark-marks+suffrage-banner", "bark-marks+trunk-1", "building+diorama-mirror", "diorama+diorama-mirror"],
    ceiling=10.6,
    # The glacier diorama is a lined box behind the north wall; its lake's
    # reflection hangs below the sill inside it, under the floor line.
    spans={"diorama": (-0.45, 3.0), "diorama-mirror": (-0.45, 3.0)},
    bounds=(-13.2, -0.6, 13.2, 46.4),
    walk=[
        ("fire doors", 0.0, 1.2),
        ("wing map", 2.86, 1.3),
        ("guide rack", -2.86, 1.3),
        ("city photographs west", -3.0, 1.9),
        ("city photographs east", 3.0, 1.9),
        ("hall middle", 2.0, 12.0),
        ("hall north", 0.0, 22.6),
        ("vestibule", 0.0, 24.8),
        ("rotunda south", 0.0, 27.4),
        ("timeline west", -3.6, 34.0),
        ("timeline east", 3.6, 34.0),
        ("store door", 0.0, 36.2),
        ("storage", 0.0, 39.0),
        ("cart", -0.8, 42.6),
        ("stair door", 2.2, 44.2),
        ("gallery door", -5.2, 4.0),
        ("case front", -8.0, 4.0),
        ("case back", -11.0, 4.0),
        ("map table", -7.6, 3.1),
        ("model", -7.6, 5.4),
        ("g1 door", -5.2, 20.0),
        ("relief east", -7.15, 20.0),
        ("relief west", -10.05, 20.0),
        ("relief north", -8.6, 21.5),
        ("relief south", -8.6, 18.55),
        ("diorama", -9.1, 22.9),
        ("biomes", -11.9, 20.0),
        ("tools case", -5.85, 22.8),
        ("canoe end", -5.6, 17.3),
        ("g2 door", -5.2, 12.0),
        ("counter", -10.2, 13.3),
        ("strongbox", -8.15, 13.55),
        ("price board", -7.45, 15.0),
        ("fort model west", -9.3, 12.1),
        ("fort model east", -6.7, 12.1),
        ("voyageur canoe", -9.0, 11.0),
        ("portage map", -11.9, 11.85),
        ("scott", -5.6, 15.0),
        ("fort picture", -5.1, 9.5),
        ("g4 door", 5.2, 20.0),
        ("accounts", 8.4, 22.75),
        ("listening bench", 8.5, 20.8),
        ("card board", 11.2, 20.6),
        ("kit case north", 9.1, 19.3),
        ("battle map", 9.6, 17.15),
        ("g5 door", 5.2, 12.0),
        ("platform west", 6.4, 11.4),
        ("platform north", 8.4, 14.75),
        ("platform east", 10.3, 11.4),
        ("rail map", 11.5, 12.6),
        ("mill", 11.0, 10.4),
        ("log pile", 6.2, 14.4),
        ("g6 door", 5.2, 4.0),
        ("capitol west", 6.4, 4.0),
        ("capitol east", 9.2, 4.0),
        ("radio", 10.4, 6.6),
        ("television", 10.3, 2.2),
        ("program log", 10.7, 3.4),
        ("votes", 7.4, 6.6),
        ("guest book", 6.3, 5.5),
    ],
)


def build(portable=True):
    studio.portable = portable
    import furnish
    import shell

    parts = ONLY or PARTS
    shell.build(parts)
    furnish.build(parts)
