"""Station-specific settings for the shared Blender export kit."""

import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.append(str(HERE.parent / "night_shift"))  # telephone.py

import studio
from rules import Rules


# Glass and what it holds: drawn live, so it needs no baked light and throws
# no solid shadow.
CLEAR = {"borosilicate", "liquid", "bathwater", "stock", "feed0", "feed1", "feed2", "mov-doorglass", "mov-exitglass"}

# The storm doors are seen shut or not at all (they slide into the wall), so
# they take baked light like the room around them.
LEAVES = {"mov-door", "mov-exit"}


class StationRules(Rules):
    emissive = {"Lamp bulb": 6, "Lamp lining": 6, "Locker bulb": 6}
    # Knobs, flasks and feet stand on their surfaces without a dark hem.
    buried = 0.16
    dither = True
    soft_overhead = True
    zoned = {"architecture", "building", "hall", "window", "landing"}

    def in_preview(self, obj, name, p):
        if obj.type == "FONT":
            return False
        if name in ("architecture", "window", "landing"):
            size = np.sort(np.ptp(p, axis=0))
            return size[-1] > 0.129 and size[1] > 0.009
        return super().in_preview(obj, name, p)

    def charted(self, name, mat):
        # Kit's locker door opens, but shut it has to match its neighbours.
        return name in LEAVES or name in ("mov-locker", "mov-lockerfit", "mov-lockerback") or (not name.startswith("mov-") and name not in CLEAR)

    # The inside of Kit's locker door is only seen when it stands open, so it is
    # lit there: swung about its hinge, as apparatus.js swings it.
    moved_charts = frozenset({"mov-locker", "mov-lockerback"})

    def probes(self, name, points):
        if name in ("mov-locker", "mov-lockerback"):
            c, s = np.cos(-1.92), np.sin(-1.92)
            inside = (points[:, 4] < 0.5) | (name == "mov-lockerback")
            x, y = points[inside, 0] + 1.8795, points[inside, 1] + 2.7415
            nx, ny = points[inside, 3], points[inside, 4]
            points[inside, 0], points[inside, 1] = x * c - y * s - 1.8795, x * s + y * c - 2.7415
            points[inside, 3], points[inside, 4] = nx * c - ny * s, nx * s + ny * c
        return points

    def density(self, name):
        # Small things read from a hand's breadth away need finer shadows.
        return {"desk": 200, "architecture": 39, "keypress": 420, "register": 220,
                "extinguisher": 160, "radio": 210, "optics": 210, "door": 110, "lockers": 110, "mov-locker": 150, "mov-lockerback": 110, "mov-door": 105, "mov-exit": 90}.get(name, 61)

    def softness(self, name, mat):
        # A dozen lamps throw every bracket, pipe and shelf on the plaster at
        # once, in as many colours. Kept sharp, they read as stains.
        if name == "architecture" and mat.name == "Plaster salt":
            return 0.045
        # Lamps on the walls throw the pipes up across the ceiling, end on.
        if mat.name == "Plaster salt overhead":
            return 0.3
        # The hood of each red lamp cuts its light off in a hard line.
        return 0.07 if name == "gallery" else 0.0

    def casts_shadow(self, name):
        # The film and the spare lens are not there until they are put in.
        if name in ("negative", "insert", "etch", "buttons"):
            return False
        return name in LEAVES or name == "mov-lockerfit" or (name not in CLEAR and not name.startswith("mov-"))

    def touch_up(self, name, verts, light, materials):
        if name.startswith("mov-") and name not in LEAVES:
            np.maximum(light, np.array([60, 59, 58], dtype=np.uint8), out=light)


RULES = StationRules()


def build(portable=True):
    studio.portable = portable
    studio.fine.update({"desk", "chart", "cabinet", "bell", "lamp"})
    import station
    station.build()


# Checked by art/kit/layout_check.py. Blender coordinates: x east, y north
# (the game's z is -y). The lab, Projection and the open gallery are one
# level joined by two steel doors.
LAYOUT = dict(
    structure={"architecture", "building", "hall", "window", "landing", "gallery"},
    # Parts of one instrument that hold each other, and joinery that is
    # scribed round the skirting or let into a frame.
    ignore=[
        "architecture+door", "architecture+mov-door", "door+mov-door", "door+gallery",
        "mov-door+mov-doorglass", "mov-door+mov-doorwheel", "mov-exit+mov-exitglass", "mov-exit+mov-exitwheel",
        "exit+gallery", "exit+mov-exit", "gallery+mov-exit", "architecture+east", "architecture+west",
        "buttons+oilskins", "liquid+rack", "liquid+glassware", "etch+glassware", "etch+liquid", "borosilicate+etch", "bath+etch", "bathwater+etch", "borosilicate+liquid", "bathwater+borosilicate", "bath+bathwater",
        "borosilicate+feed0", "borosilicate+feed1", "borosilicate+feed2",
        # Bottles on the shelves: glass in one piece, stoppers and labels in another.
        *[g + "+" + p for g in ("borosilicate", "stock") for p in ("west", "east", "window", "gallery")],
        "borosilicate+rack", "borosilicate+glassware", "borosilicate+bath",
        "bath+feed0", "bath+feed1", "bath+feed2", "mov-focus+scope", "fresnel+signal",
        "receiver+telephone", "mov-sealbroken+mov-sealwhole",  # one of the two shows
        "glassware+stock",
        "desk+scope", "desk+rack",  # their plugs are in the island's sockets
        "desk+mov-tray", "desk+wash", "basket+landing", "basket+borosilicate",
        "mov-tune+radio", "mov-shades+telescope",
        "mov-held+polar", "mov-ring+polar", "mov-held+mov-ring",  # the ring and what it grips
        *["cabinet+mov-" + c for c in "ABCDEF"],
    ],
    stowed={"door", "mov-door", "mov-doorglass", "mov-doorwheel", "exit", "mov-exit", "mov-exitglass", "mov-exitwheel"},  # slid open while walking
    ceiling=3.25,
    bounds=(-3.8, -10.0, 3.8, 3.3),
    walk=[
        ("clipboard", 0.12, -1.99), ("bath", -0.95, -0.75), ("receiver", -2.05, 0.32),
        ("tide", -2.12, 1.88), ("telescope", 2.04, 1.48), ("photometry", 2.04, -0.37),
        ("strain viewer", 2.11, -1.55), ("key press", 1.02, -2.4), ("lockers", -2.03, -1.6),
        ("signal lamp", 0.0, -5.4), ("gallery rail", 0.0, -8.6),
    ],
)
