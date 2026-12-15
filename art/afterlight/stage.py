"""Station-specific settings for the shared Blender export kit."""

import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))

import studio
from rules import Rules


class StationRules(Rules):
    emissive = {"Lamp bulb": 6}
    zoned = {"architecture", "building", "hall", "window", "landing"}

    def in_preview(self, obj, name, p):
        if obj.type == "FONT":
            return False
        if name in ("architecture", "window", "landing"):
            size = np.sort(np.ptp(p, axis=0))
            return size[-1] > 0.129 and size[1] > 0.009
        return super().in_preview(obj, name, p)

    def charted(self, name, mat):
        return not name.startswith("mov-")

    def density(self, name):
        if name.startswith("boat-"):
            return 22
        return 124 if name == "desk" else 39 if name == "architecture" else 61

    def casts_shadow(self, name):
        return name not in {"borosilicate","boat-glass","boat-nell","boat-crew","boat-packet","boat-rescue","feed0","feed1","feed2"} and not name.startswith("mov-")

    def touch_up(self, name, verts, light, materials):
        if name.startswith("mov-"):
            np.maximum(light, np.array([60, 59, 58], dtype=np.uint8), out=light)


RULES = StationRules()


def build(portable=True):
    studio.portable = portable
    studio.fine.update({"desk", "chart", "cabinet", "bell", "lamp"})
    import station
    station.build()
