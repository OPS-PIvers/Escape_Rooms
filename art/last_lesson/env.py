"""The classroom's reflection probe: six square Cycles renders from the middle
of the room, in the face names and order archiveModel.js::loadProbe reads.

    /tmp/night-shift-tools/bin/python art/last_lesson/env.py

Glossy surfaces (the piano, varnished wainscot, the wastebasket, desk tops)
reflect these, so they must show this room and not another.
"""

import argparse
from math import pi, radians
from pathlib import Path

import stage  # noqa: F401  (adds art/kit to the path and the room settings)
from stage import build
from studio import data, obj, scene

HIDDEN = {"attic-ladder"}

# Blender camera rotations (x, z) in degrees for each cube face.
VIEWS = {
    "desk": (90, 0),  # +Y, north: the chalkboard
    "safe": (90, -90),  # +X, east: the windows
    "exit": (90, 180),  # -Y, south: the door
    "records": (90, 90),  # -X, west: the bookcase
    "ceiling": (180, 0),
    "floor": (0, 0),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("assets/lesson/env"))
    parser.add_argument("--size", type=int, default=192)
    parser.add_argument("--samples", type=int, default=24)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    build(portable=False)
    # Pieces that start out of sight in the game stay out of the reflections.
    for o in data.objects:
        if o.get("piece") in HIDDEN:
            o.hide_render = True
    cam = obj("Probe", data.cameras.new("Probe"), (0, -0.6, 1.5))
    scene.camera = cam
    cam.data.angle = pi / 2
    cam.data.clip_start = 0.01
    scene.render.engine = "CYCLES"
    scene.cycles.samples = args.samples
    scene.render.resolution_x = scene.render.resolution_y = args.size
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88
    for name, (x, z) in VIEWS.items():
        cam.rotation_euler = (radians(x), 0, radians(z))
        scene.render.filepath = str((args.out / f"{name}.webp").resolve())
        bpy_render()


def bpy_render():
    import bpy

    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
