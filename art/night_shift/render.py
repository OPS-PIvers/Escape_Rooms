"""Optional Cycles cover, reflection probes and self-contained Blender source.

The game camera is free to move. These small square renders supply material
reflections, never the screen background during play. There is a set of six for
each space, by night: the office, the passage, and Stage 4, whose sky is left
transparent because the game draws it by the hour.
"""

import argparse
from math import cos, pi, radians, sin
from pathlib import Path

import stage  # noqa: F401  (adds art/kit to the path and the room settings)
import bpy
from mathutils import Vector
from room import EYE, trim
from stage import build
from studio import (
    aged,
    ball,
    bar,
    box,
    brass,
    cyl,
    data,
    ebony,
    front,
    group,
    ink,
    iron,
    item,
    leaf,
    material,
    obj,
    plane,
    print_mat,
    ring,
    scene,
    shader,
    text,
)

VIEWS = {
    "desk": (90, 0),
    "safe": (90, -90),
    "exit": (90, 180),
    "records": (90, 90),
    "ceiling": (180, 0),
    "floor": (0, 0),
}
# File prefix: where the six pictures are taken (archiveShade.js::boxed).
PROBES = {"": (0, 0, EYE), "hall-": (0, -6.75, EYE), "quay-": (0, -12.5, EYE)}


def reference_props():
    # Static counterparts of web-only props for the editor and reflections.
    with item("Sterling - closed preview"), group(rot=(0, 0, -pi / 2)):
        box(0, 2.193, 0.877, 1.193, 0.106, 1.214, iron, 0.018)
        for d in [0, 0.018, 0.068]:
            trim(0, 2.134, 0.877, 1.144 - d, 1.16 - d, 0.004, 0.005, brass)
        text("S T E R L I N G", 0, 2.13, 1.257, 0.083, leaf, "Serif-Bold")
        text("SAFE  &  LOCK  CO.", 0, 2.13, 1.18, 0.023, leaf, "Serif-Regular", spacing=1.19)
        for r, y, m in [
            (0.241, 2.107, ink),
            (0.223, 2.086, aged),
            (0.209, 2.065, brass),
            (0.199, 2.044, ebony),
            (0.127, 2.024, brass),
            (0.095, 2.002, aged),
            (0.085, 1.99, ebony),
        ]:
            cyl(0.048, y, 0.845, r, 0.021, m, front)
        for i in range(12):
            a = pi * i / 6
            text(
                str(i or 12),
                0.048 + 0.159 * sin(a),
                2.031,
                0.845 + 0.159 * cos(a),
                0.041,
                leaf,
                "Serif-Bold",
            )
        ring(0.048, 1.975, 0.845, 0.085, 0.007, brass, front)
        cyl(0.41, 2.076, 0.844, 0.059, 0.149, brass, front)
        for i in range(3):
            a = i * 2 * pi / 3 - 0.25
            end = (0.41 + 0.151 * sin(a), 2, 0.844 + 0.151 * cos(a))
            bar((0.41, 2, 0.844), end, 0.012, brass)
            ball(*end, 0.026, 0.026, 0.026, brass)
    with item("Waterfront - still preview"), group(rot=(0, 0, pi)):
        panorama = print_mat("Dawn", "dawn.png", bright=1.54)
        plane((0, 33, 4.177), 53, 20.3, panorama)
        river = material("River", "364955", 0.218, 0.38, micro=91)
        plane((0, 23, -0.693), 48, 22, river, rot=(0, 0, 0))
        glass = material("Signal glass", "1f3635", 0.17, 0.37, coat=0.72)
        for x in [-2.456, -0.866, 0.866, 2.456]:
            cyl(x, 14.728, 1.292, 0.164, 0.38, glass)


def camera_cover(cam):
    # From the visitor's side, so the desk props face the director's chair.
    cam.location = (-1.75, -0.55, 1.42)
    cam.rotation_euler = (
        (Vector((-0.6, 1.42, 1.18)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    cam.data.angle = radians(81)
    for o in data.objects:
        if o.get("piece") != "window":
            continue
        if o.type == "LIGHT":
            # Clear of the glazing bars and square to them, or it burns out
            # their edges.
            o.location.y -= 0.12
            o.rotation_euler = Vector((0, -1, -0.02)).to_track_quat("-Z", "Y").to_euler()
        elif o.active_material.name == "Thames at night":
            # Stand the ship where this camera looks.
            o.location.x += 0.72
    # At this size a lamp mirrored in the panes reads as a stain on them.
    for n in data.materials["Glazing"].node_tree.nodes:
        if n.type == "MIX_SHADER":
            n.inputs[0].default_value = 0


def save_project(path):
    license_file = Path("/usr/share/doc/fonts-liberation/copyright")
    data.texts.new("Liberation fonts - license").write(license_file.read_text())
    data.texts.new("About Night Shift").write(
        "One Blender unit = one metre. The physical models are grouped by interaction.\n"
        "The runtime animates the doors, mechanisms, drawer contents, lights and launch.\n"
        "The number plates, dial and water in the game are rendered in Three.js.\n"
        "Preview collections are excluded from the compact web export.\n"
    )
    for screen in data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.region_3d.view_perspective = "CAMERA"
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
    scene.render.filepath = "//night-shift.webp"
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def render():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("assets/archive"))
    parser.add_argument("--cover", action="store_true")
    parser.add_argument("--env", action="store_true")
    parser.add_argument("--width", type=int, default=2304)
    parser.add_argument("--samples", type=int, default=32)
    parser.add_argument("--size", type=int, default=256, help="Pixels along a reflection picture")
    parser.add_argument("--save", type=Path, help="Write the packed set as an editable .blend")
    args = parser.parse_args()
    if not (args.cover or args.env or args.save):
        parser.error("Select --cover, --env or --save.")
    args.out.mkdir(parents=True, exist_ok=True)
    cam = obj("Cover", data.cameras.new("Cover"), (0, 0, EYE))
    scene.camera = cam
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.clip_start = 0.01
    scene.cycles.adaptive_min_samples = 4
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 94
    build(portable=False)
    reference_props()
    camera_cover(cam)
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width * 5 / 8)
    scene.cycles.samples = args.samples
    print(f"{len(data.objects)} objects", flush=True)
    if args.save:
        save_project(args.save)
    if args.cover:
        scene.render.filepath = str((args.out / "desk.webp").resolve())
        bpy.ops.render.render(write_still=True)
    if args.env:
        probes(cam, args.out / "env", args.size)


def probes(cam, out, size):
    out.mkdir(exist_ok=True)
    cam.data.angle = pi / 2
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.cycles.samples = 48
    scene.render.image_settings.quality = 88
    for o in data.objects:
        # Neither the morning nor the launch has come yet.
        if o.get("piece") in ("daybreak", "launch"):
            o.hide_render = True
    # From the passage the quay's glass is dark until dawn.
    pane = shader(data.materials["Morning"])
    pane.inputs["Emission Strength"].default_value = 0
    pane.inputs["Base Color"].default_value = (0.012, 0.018, 0.034, 1)
    for prefix, spot in PROBES.items():
        cam.location = spot
        if prefix == "quay-":
            for o in data.objects:
                sky = o.type == "LIGHT" and o.get("piece") == "landing"
                if sky or o.get("piece") == "Waterfront - still preview":
                    o.hide_render = True
            scene.render.film_transparent = True
            scene.render.image_settings.color_mode = "RGBA"
        for name, (x, z) in VIEWS.items():
            cam.rotation_euler = (radians(x), 0, radians(z))
            scene.render.filepath = str((out / f"{prefix}{name}.webp").resolve())
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    render()
