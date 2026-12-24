"""Hangs an oilskin coat by its loop with a cloth simulation and keeps the
result in data/coat.npz (after art/kit/props/puffer_sim.py, whose sleeve line
and pinning it follows).

The pattern is a long A-line coat with set-in sleeves and a stand collar. It
is one skin, open at the hem, cuffs and neck, and undone for a hand's length
at the throat. It falls from the hook against the wall and settles.

    /opt/escape-tools/bin/python art/afterlight/coat_sim.py [preview.png]
"""
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).parent / "data/coat.npz"
VOXEL = 0.019
LENGTH = 1.04
OPEN = 0.17
BEND = 40
SLEEVE = np.array([(0.170, 0.0, -0.10), (0.312, -0.012, -0.355), (0.392, -0.050, -0.630)])


def body_at(z):
    """Half width and half depth of the body `z` below the neck."""
    keys = [(-0.085, 0.074, 0.062), (-0.02, 0.074, 0.060), (0.0, 0.084, 0.060), (0.03, 0.142, 0.066), (0.07, 0.195, 0.074),
            (0.14, 0.212, 0.090), (0.34, 0.200, 0.105), (0.7, 0.240, 0.125), (LENGTH + 0.03, 0.285, 0.145)]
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


def pattern():
    n = 64
    rings = []
    for k in range(80):
        z = -0.085 + (LENGTH + 0.115) * k / 79
        w, d = body_at(z)
        rings.append([(w * abs(cos(a)) ** 0.8 * (1 if cos(a) > 0 else -1), d * sin(a), -z) for a in (tau * i / n for i in range(n))])
    parts = [tube(rings)]
    for s in (-1, 1):
        rings = []
        for k in range(56):
            f = -0.12 + 1.16 * k / 55
            p, t = along(f)
            across = np.cross(t, (0, 1, 0))
            across /= np.linalg.norm(across)
            up = np.cross(across, t)
            g = max(f, 0)
            r1, r2 = 0.088 - 0.022 * g, 0.074 - 0.012 * g
            rings.append([tuple((p + r1 * cos(a) * across + r2 * sin(a) * up) * (s, 1, 1)) for a in (tau * i / n for i in range(n))])
        parts.append(tube(rings))
    verts, faces = [], []
    for v, f in parts:
        faces += [tuple(i + len(verts) for i in face) for face in f]
        verts += v
    me = bpy.data.meshes.new("coat")
    me.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new("coat", me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    for kind, setup in (("REMESH", dict(mode="VOXEL", voxel_size=VOXEL)), ("SMOOTH", dict(factor=0.5, iterations=2))):
        mod = ob.modifiers.new(kind, kind)
        for key, value in setup.items():
            setattr(mod, key, value)
        bpy.ops.object.modifier_apply(modifier=kind)
    # Open it up: hem, cuffs, neck and the throat of the front.
    co = np.array([v.co for v in ob.data.vertices])
    faces = [tuple(p.vertices) for p in ob.data.polygons]
    end, way = along(1.0)
    kept = []
    for f in faces:
        c = co[list(f)].mean(axis=0)
        m = np.array((abs(c[0]), c[1], c[2]))
        if c[2] < -LENGTH or c[2] > 0.066:
            continue
        if (m - end) @ way > 0 and m[0] > 0.31 and c[2] > -0.80 and c[2] < -0.55:
            continue
        if c[1] < 0 and c[2] > -OPEN and abs(c[0]) < VOXEL * 0.62:
            continue
        kept.append(f)
    used = sorted({i for f in kept for i in f})
    at = {v: i for i, v in enumerate(used)}
    # The cuts follow the grid: pull their edges onto the true line.
    count = {}
    for f in kept:
        for a, b in zip(f, f[1:] + f[:1]):
            e = (min(a, b), max(a, b))
            count[e] = count.get(e, 0) + 1
    for i in {i for e, k in count.items() if k == 1 for i in e}:
        x, y, z = co[i]
        side = 1 if x >= 0 else -1
        if z < -LENGTH + 0.04:
            co[i, 2] = -LENGTH
        elif z > 0.045:
            co[i, 2] = 0.066
        elif abs(x) > 0.2:
            m = np.array((abs(x), y, z))
            m -= way * ((m - end) @ way)
            co[i] = (m[0] * side, m[1], m[2])
    out = bpy.data.meshes.new("coat")
    out.from_pydata(co[used].tolist(), [], [tuple(at[i] for i in f) for f in kept])
    ob.data = out
    return ob


def simulate(ob):
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0.0, 0), rotation=(pi / 2, 0, 0))
    wall = bpy.context.object
    wall.modifiers.new("Collision", "COLLISION")
    wall.collision.thickness_outer = 0.004
    wall.collision.cloth_friction = 9
    ob.location = (0, -0.16, 0)
    co = np.array([v.co for v in ob.data.vertices])
    pin = ob.vertex_groups.new(name="pin")
    held = [i for i, p in enumerate(co) if 0.030 < p[2] < 0.058 and p[1] > 0.02 and abs(p[0]) < 0.024]
    print(len(held), "held")
    pin.add(held, 1.0, "REPLACE")
    cloth = ob.modifiers.new("Cloth", "CLOTH")
    s = cloth.settings
    s.quality = 7
    s.mass = 0.30
    s.tension_stiffness = s.compression_stiffness = 45
    s.shear_stiffness = 16
    s.bending_model = "ANGULAR"
    s.bending_stiffness = BEND
    s.tension_damping = s.compression_damping = s.shear_damping = 10
    s.bending_damping = 1.2
    s.air_damping = 2
    s.vertex_group_mass = "pin"
    # A breath of pressure keeps the proofed cloth from falling in on itself.
    s.use_pressure = True
    s.uniform_pressure_force = 0.9
    s.pressure_factor = 1
    c = cloth.collision_settings
    c.collision_quality = 2
    c.distance_min = 0.004
    c.use_self_collision = True
    c.self_distance_min = 0.005
    c.self_friction = 6
    ob.keyframe_insert("location", frame=1)
    ob.location = (0, -0.075, 0)
    ob.keyframe_insert("location", frame=34)
    scene.frame_end = 120
    cloth.point_cache.frame_end = 120
    for f in range(1, 121):
        scene.frame_set(f)
    deps = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(deps).to_mesh()
    out = np.array([v.co for v in me.vertices]) + np.array(ob.matrix_world.translation)
    faces = [tuple(p.vertices) for p in me.polygons]
    return co, out, faces


def preview(points, faces, path):
    """A quick grey render from the front and three quarters."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new("p")
    me.from_pydata(points.tolist(), [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    for k, turn in enumerate((0, 0.8)):
        ob = bpy.data.objects.new("p", me)
        ob.location.x = k * 0.95
        ob.rotation_euler.z = turn
        mod = ob.modifiers.new("s", "SUBSURF")
        mod.levels = mod.render_levels = 1
        bpy.context.collection.objects.link(ob)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3
    sun.rotation_euler = (0.9, 0.2, -0.7)
    bpy.context.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.9
    cam.location = (0.5, -3, -0.5)
    cam.rotation_euler = (pi / 2, 0, 0)
    bpy.context.collection.objects.link(cam)
    scene = bpy.context.scene
    scene.camera = cam
    scene.world = bpy.data.worlds.new("w")
    scene.world.color = (0.25, 0.25, 0.27)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.render.resolution_x, scene.render.resolution_y = 1100, 760
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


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
    if len(sys.argv) > 1:
        preview(hung, faces, sys.argv[-1])
