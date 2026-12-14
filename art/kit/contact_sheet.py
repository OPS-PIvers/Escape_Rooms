"""Render one thumbnail per reusable prop for art/CATALOG.md.

Each prop is built alone in an empty scene, framed on its own bounds and
rendered with Cycles. ImageMagick then tiles the thumbnails into one sheet.
A room lists its props in catalog.py as PROPS = [(label, builder[, view])].

    /tmp/night-shift-tools/bin/python art/kit/contact_sheet.py \
        --room art/night_shift --out art/catalog [--only "desk lamp,chair"]
"""

import argparse
import shutil
import subprocess
from math import radians
from pathlib import Path

import importlib
import sys

import bpy
import studio
from mathutils import Vector
from studio import data, scene



def clear():
    for o in list(data.objects):
        data.objects.remove(o, do_unlink=True)


def bounds():
    lo = Vector((1e9,) * 3)
    hi = Vector((-1e9,) * 3)
    for o in data.objects:
        if o.type not in {"MESH", "CURVE", "FONT"}:
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    return lo, hi


def stage():
    cam = studio.obj("Camera", data.cameras.new("Camera"), (0, 0, 0))
    cam.data.angle = radians(30)
    cam.data.clip_start = 0.001
    scene.camera = cam
    key = data.lights.new("Key", "SUN")
    key.energy = 3.2
    key.angle = radians(12)
    fill = data.lights.new("Fill", "SUN")
    fill.energy = 0.9
    return cam, key, fill


def shoot(label, build, out, size, samples, view=(0.62, -1.0, 0.55)):
    clear()
    studio.transform = studio.Matrix.Identity(4)
    build()
    bpy.context.view_layer.update()
    lo, hi = bounds()
    if lo.x > hi.x:
        print(f"skip {label}: nothing built", flush=True)
        return None
    centre = (lo + hi) / 2
    radius = max((hi - lo).length / 2, 0.02)
    cam, key, fill = stage()
    view = Vector(view).normalized()
    cam.location = centre + view * radius / 0.25
    cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_end = radius * 20
    studio.obj("Key", key, (0, 0, 0), (radians(50), radians(10), radians(35)))
    studio.obj("Fill", fill, (0, 0, 0), (radians(70), 0, radians(-130)))
    scene.world.color = (0.16, 0.15, 0.14)
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.cycles.samples = samples
    path = out / f"{label.replace(' ', '_')}.webp"
    scene.render.filepath = str(path.resolve())
    bpy.ops.render.render(write_still=True)
    dims = hi - lo
    print(f"{label}: {dims.x:.2f} x {dims.y:.2f} x {dims.z:.2f} m", flush=True)
    return path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--room", type=Path, required=True, help="Folder holding stage.py and catalog.py")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", default="")
    parser.add_argument("--size", type=int, default=192)
    parser.add_argument("--samples", type=int, default=24)
    args = parser.parse_args()
    sys.path.insert(0, str(args.room.resolve()))
    importlib.import_module("stage")
    props = importlib.import_module("catalog").PROPS
    shots = args.out / "shots"
    shots.mkdir(parents=True, exist_ok=True)
    only = {s.strip() for s in args.only.split(",") if s.strip()}
    studio.portable = False
    scene.render.threads = 8
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 84
    done = []
    for label, build, *view in props:
        if only and label not in only:
            continue
        path = shoot(label, build, shots, args.size, args.samples, *view)
        if path:
            done.append((label, path))
    if only:
        return
    tiles = []
    for label, path in done:
        tiles += ["-label", label, str(path)]
    subprocess.run(
        [*(["magick", "montage"] if shutil.which("magick") else ["montage"]), *tiles, "-tile", "6x", "-geometry", "+6+6",
         "-background", "#1b1714", "-fill", "#e8dcc4", "-pointsize", "15",
         "-quality", "86", str(args.out / "contact_sheet.webp")],
        check=True,
    )


if __name__ == "__main__":
    main()
