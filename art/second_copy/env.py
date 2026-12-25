"""The museum's reflection probe: six square Cycles renders from the
north end of the hall, looking into the rotunda, in the face names and
order archiveModel.js::loadProbe reads.

    /opt/escape-tools/bin/python art/second_copy/env.py

Polished stone, oak, brass and the case glass reflect these, so they must
show this building and not another room. Re-run after big model changes.
"""

import argparse
from math import pi, radians
from pathlib import Path

import stage  # noqa: F401  (adds art/kit to the path and the room settings)
from stage import build
from studio import data, obj, scene

HIDDEN = set()

# Blender camera rotations (x, z) in degrees for each cube face.
VIEWS = {
    "desk": (90, 0),  # +Y, north: the rotunda
    "safe": (90, -90),  # +X, east: the east galleries' doorways
    "exit": (90, 180),  # -Y, south: the hall and the fire doors
    "records": (90, 90),  # -X, west: Gallery III's side
    "ceiling": (180, 0),
    "floor": (0, 0),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("assets/second_copy/env"))
    parser.add_argument("--size", type=int, default=256)
    parser.add_argument("--samples", type=int, default=48)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    build(portable=False)
    # Pieces that start out of sight in the game stay out of the reflections.
    for o in data.objects:
        if o.get("piece") in HIDDEN:
            o.hide_render = True
    cam = obj("Probe", data.cameras.new("Probe"), (0, 20.0, 1.6))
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
