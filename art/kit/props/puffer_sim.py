"""Hangs the down jacket (decor.puffer_jacket) on its hook with a cloth
simulation and keeps the result in data/puffer.npz.

The pattern is a zipped jacket: a flat-ish body, two set-in sleeves and a
stand-up collar in one skin. It is held by the loop at the back of the neck,
falls against the door and settles. The quilting goes on afterwards, in the
pattern's own coordinates, so the channels run round the body and across the
sleeves whatever the cloth did.

    /opt/escape-tools/bin/python art/kit/props/puffer_sim.py [preview.png]
"""
import sys
from math import cos, pi, sin, sqrt, tau
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).parent / "data/puffer.npz"
CHANNEL = 0.052
VOXEL = 0.014
# The sleeve's line in the pattern: shoulder, elbow, cuff (x mirrored).
SLEEVE = np.array([(0.185, 0.0, -0.105), (0.36, -0.006, -0.33), (0.5, -0.03, -0.6)])


def body_at(z):
    """Half width and half depth of the body `z` below the neck."""
    keys = [(-0.075, 0.062, 0.05), (-0.02, 0.07, 0.056), (0.0, 0.085, 0.06), (0.03, 0.15, 0.064), (0.07, 0.21, 0.07), (0.13, 0.232, 0.08),
            (0.3, 0.235, 0.09), (0.66, 0.245, 0.092), (0.7, 0.232, 0.086)]
    z = min(max(z, keys[0][0]), keys[-1][0])
    for a, b in zip(keys, keys[1:]):
        if z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k


def tube(rings):
    n = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + i for i in range(n))]
    return verts, faces


def pattern():
    n = 48
    rings = []
    for k in range(60):
        z = -0.075 + 0.775 * k / 59
        w, d = body_at(z)
        rings.append([(w * abs(cos(a)) ** 0.8 * (1 if cos(a) > 0 else -1), d * sin(a), -z) for a in (tau * i / n for i in range(n))])
    parts = [tube(rings)]
    for s in (-1, 1):
        rings = []
        for k in range(50):
            f = -0.12 + 1.12 * k / 49
            p, t = along(f)
            across = np.cross(t, (0, 1, 0))
            across /= np.linalg.norm(across)
            up = np.cross(across, t)
            g = max(f, 0)
            r1, r2 = 0.082 - 0.028 * g, 0.068 - 0.018 * g
            rings.append([tuple((p + r1 * cos(a) * across + r2 * sin(a) * up) * (s, 1, 1)) for a in (tau * i / n for i in range(n))])
        parts.append(tube(rings))
    verts, faces = [], []
    for v, f in parts:
        faces += [tuple(i + len(verts) for i in face) for face in f]
        verts += v
    me = bpy.data.meshes.new("jacket")
    me.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new("jacket", me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for kind, setup in (("REMESH", dict(mode="VOXEL", voxel_size=VOXEL)), ("SMOOTH", dict(factor=0.5, iterations=3))):
        mod = ob.modifiers.new(kind, kind)
        for key, value in setup.items():
            setattr(mod, key, value)
        bpy.ops.object.modifier_apply(modifier=kind)
    return ob


def along(f):
    """A point and direction on the sleeve's line, f 0 to 1."""
    legs = np.linalg.norm(np.diff(SLEEVE, axis=0), axis=1)
    s = f * legs.sum()
    k = 0 if s < legs[0] else 1
    d = (SLEEVE[k + 1] - SLEEVE[k]) / legs[k]
    d0, d1 = (SLEEVE[1] - SLEEVE[0]) / legs[0], (SLEEVE[2] - SLEEVE[1]) / legs[1]
    w = min(1, max(0, (s - legs[0]) / 0.08 + 0.5))
    t = d0 * (1 - w) + d1 * w
    return SLEEVE[k] + d * (s - (0 if k == 0 else legs[0])), t / np.linalg.norm(t)


def coordinates(p):
    """Per pattern point: how far down its panel, round it, and how much it
    belongs to a sleeve (negative inside the body, metres from the armhole)."""
    q = p * (1, 1, 1)
    side = np.where(q[:, 0] < 0, -1.0, 1.0)
    m = np.abs(q[:, 0])
    # The armhole: a slanting line from the shoulder down to the underarm.
    a, b = np.array((0.172, -0.035)), np.array((0.205, -0.235))
    d = b - a
    d /= np.linalg.norm(d)
    seam = (m - a[0]) * -d[1] + (q[:, 2] - a[1]) * d[0]
    # Below the underarm the sleeve is what lies outside the gap.
    below = q[:, 2] < b[1]
    seam = np.where(below, m - np.interp(-q[:, 2], (0.235, 0.3, 0.7), (0.205, 0.252, 0.4)), seam)
    total = np.linalg.norm(np.diff(SLEEVE, axis=0), axis=1)
    ab0 = (SLEEVE[1] - SLEEVE[0]) / total[0]
    ab1 = (SLEEVE[2] - SLEEVE[1]) / total[1]
    r = np.c_[m, q[:, 1], q[:, 2]]
    s0 = (r - SLEEVE[0]) @ ab0
    s1 = total[0] + (r - SLEEVE[1]) @ ab1
    w = np.clip((s0 - total[0]) / 0.1 + 0.5, 0, 1)
    down = np.where(seam > 0, s0 * (1 - w) + s1 * w, -q[:, 2])
    round_ = np.where(seam > 0, np.arctan2(q[:, 1], m - np.interp(-q[:, 2], (0.1, 0.33, 0.6), (0.185, 0.36, 0.5))) * 0.07, q[:, 0])
    return down, round_, seam, side


def simulate(ob):
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0.0, 0), rotation=(pi / 2, 0, 0))
    door = bpy.context.object
    door.modifiers.new("Collision", "COLLISION")
    door.collision.thickness_outer = 0.004
    door.collision.cloth_friction = 12
    ob.location = (0, -0.1, 0)
    co = np.array([v.co for v in ob.data.vertices])
    pin = ob.vertex_groups.new(name="pin")
    held = [i for i, p in enumerate(co) if p[2] > 0.028 and p[2] < 0.062 and p[1] > 0.03 and abs(p[0]) < 0.03]
    pin.add(held, 1.0, "REPLACE")
    cloth = ob.modifiers.new("Cloth", "CLOTH")
    s = cloth.settings
    s.quality = 7
    s.mass = 0.25
    s.tension_stiffness = s.compression_stiffness = 40
    s.shear_stiffness = 20
    s.bending_model = "ANGULAR"
    s.bending_stiffness = 14
    s.tension_damping = s.compression_damping = s.shear_damping = 12
    s.bending_damping = 2
    s.air_damping = 3
    s.vertex_group_mass = "pin"
    s.use_pressure = True
    s.uniform_pressure_force = 2.4
    s.pressure_factor = 1
    c = cloth.collision_settings
    c.collision_quality = 2
    c.distance_min = 0.004
    c.use_self_collision = True
    c.self_distance_min = 0.004
    # The loop slides back onto its hook while the cloth falls.
    ob.keyframe_insert("location", frame=1)
    ob.location = (0, -0.048, 0)
    ob.keyframe_insert("location", frame=30)
    scene.frame_end = 110
    cloth.point_cache.frame_end = 110
    for f in range(1, 111):
        scene.frame_set(f)
    deps = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(deps).to_mesh()
    out = np.array([v.co for v in me.vertices]) + np.array(ob.matrix_world.translation)
    faces = [tuple(p.vertices) for p in me.polygons]
    return co, out, faces


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = pattern()
    print(len(ob.data.vertices), "points")
    rest, hung, faces = simulate(ob)
    print("fell to", hung.min(0).round(3), hung.max(0).round(3))
    OUT.parent.mkdir(exist_ok=True)
    quads = np.array([f if len(f) == 4 else (*f, f[-1]) for f in faces], np.uint16)
    np.savez_compressed(OUT, rest=rest.astype("f4").round(5), hung=hung.astype("f4").round(5), faces=quads)
    print(OUT.stat().st_size // 1024, "KB")
