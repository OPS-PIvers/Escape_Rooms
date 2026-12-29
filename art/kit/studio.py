"""Shared modelling toolkit for baked rooms. Distances are in metres.

Each wall is modelled facing north (+Y), then rotated around the viewer.
A small set of shared meshes and materials keeps the Cycles BVH manageable.
"""

from contextlib import contextmanager
from functools import lru_cache
from math import ceil, cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy  # first: bmesh is only importable once bpy has loaded
import bmesh  # noqa: I001
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parent
# Texture folders searched in order. A room's stage.py adds its own folder.
FOLDERS = [ROOT]
# The game exporter enables this before building the set. The high-detail
# Cycles render and the walkable mesh share the same scale and layout.
portable = False
piece = "building"
# Item names that keep small-radius bevels in the game export: anything the
# player can walk up to or hold. A room's stage.py fills these in.
fine = set()
fine_prefixes = ()
# Bevel segments on those items' boxes: over 3 mm, and up to 3 mm.
edge_segments = (3, 2)
# Bevels up to this radius (metres) are one facet wide, shaded as if round:
# the box's six faces keep their own light and the facet blends from one to
# the next. A small keycap or shelf edge then takes 24 points instead of 216,
# and no facet is left to bake black on its own. 0 leaves them as they were.
soft_edges = 0.0
# Longest stretch of one veneer, in metres. A room that sets it gets its long
# boards and beams mapped in mirrored lengths, instead of one cut of grain
# pulled out over the whole of them.
grain_span = None
close = False
rng = Random(9239)
R = rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
data = bpy.data
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = True
try:
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
except TypeError:  # Distribution builds without OIDN can still export meshes.
    scene.cycles.use_denoising = False
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 4
scene.cycles.sample_clamp_indirect = 4
scene.cycles.blur_glossy = 1
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.cycles.use_light_tree = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.024
scene.render.resolution_percentage = 100
scene.render.threads_mode = "FIXED"
scene.render.threads = 2
scene.render.use_persistent_data = True
scene.world = data.worlds.new("Night")
scene.world.color = (0.006, 0.009, 0.017)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.05
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 25


def color(s):
    if not isinstance(s, str):
        return s

    def lin(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(lin(int(s[i : i + 2], 16) / 255) for i in (0, 2, 4))


def node(mat, name, **values):
    n = mat.node_tree.nodes.new("ShaderNode" + name)
    for k, v in values.items():
        setattr(n, k, v)
    return n


def wire(mat, output, socket):
    mat.node_tree.links.new(output, socket)


def shader(mat):
    return mat.node_tree.nodes.get("Principled BSDF")


def noise(mat, scale, detail=3, coords="Object"):
    n = node(mat, "TexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = 0.67
    wire(mat, node(mat, "TexCoord").outputs[coords], n.inputs[0])
    return n.outputs[0]


def bump(mat, tex, amount, distance):
    n = node(mat, "Bump")
    n.inputs["Strength"].default_value = amount
    n.inputs["Distance"].default_value = distance
    wire(mat, tex, n.inputs["Height"])
    wire(mat, n.outputs[0], shader(mat).inputs["Normal"])


def mix(mat, tex, low, high):
    n = node(mat, "MixRGB")
    n.inputs[1].default_value = (*color(low), 1)
    n.inputs[2].default_value = (*color(high), 1)
    wire(mat, tex, n.inputs[0])
    return n.outputs[0]


def material(name, base, rough=0.46, metal=0, *, speckle=0, micro=0, emit=None, coat=0, velvet=0):
    mat = data.materials.new(name)
    mat["surface"] = [rough, metal, coat]
    mat.use_nodes = True
    bs = shader(mat)
    mat.diffuse_color = (*color(base), 1.0)
    for k, v in [
        ("Base Color", mat.diffuse_color),
        ("Roughness", rough),
        ("Metallic", metal),
        ("Coat Weight", coat),
        ("Coat Roughness", 0.23),
        ("Sheen Weight", velvet),
        ("Sheen Tint", (*color(base), 1)),
    ]:
        bs.inputs[k].default_value = v
    if emit:
        bs.inputs["Emission Color"].default_value = (*color(emit[0]), 1)
        bs.inputs["Emission Strength"].default_value = emit[1]
    if speckle:
        n = noise(mat, speckle, 5)
        wire(
            mat,
            mix(mat, n, tuple(v * 0.26 for v in color(base)), tuple(v * 1.6 for v in color(base))),
            bs.inputs["Base Color"],
        )
        wire(
            mat,
            mix(mat, n, (max(rough - 0.17, 0.07),) * 3, (min(0.99, rough + 0.18),) * 3),
            bs.inputs["Roughness"],
        )
    if micro:
        bump(mat, noise(mat, micro), 0.26, 0.00023)
    return mat


def texture(mat, file):
    n = node(mat, "TexImage")
    path = next((d / file for d in FOLDERS if (d / file).exists()), ROOT / file)
    n.image = data.images.load(str(path), check_existing=True)
    return n.outputs[0]


def print_mat(name, file, *, bright=0, rough=0.65):
    m = material(name, "ffffff", rough)
    rgb = texture(m, file)
    bs = shader(m)
    if bright:
        bs.inputs["Base Color"].default_value = (0, 0, 0, 1)
        bs.inputs["Specular IOR Level"].default_value = 0
        wire(m, rgb, bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = bright
    else:
        wire(m, rgb, bs.inputs["Base Color"])
    return m


def timber(name, mult, rough, coat):
    m = material(name, "794224", rough, coat=coat)
    m["wood"] = mult
    base = texture(m, "materials.png")
    bs = shader(m)
    k = node(m, "MixRGB", blend_type="MULTIPLY")
    k.inputs[0].default_value = 1
    k.inputs[2].default_value = (*mult, 1)
    wire(m, base, k.inputs[1])
    wire(m, k.outputs[0], bs.inputs["Base Color"])
    bump(m, base, 0.26, 0.0013)
    wire(m, mix(m, noise(m, 17, 5), (rough - 0.14,) * 3, (rough + 0.14,) * 3), bs.inputs["Roughness"])
    return m


wood = timber("Walnut", (0.87, 0.8, 0.7), 0.41, 0.24)
ebony = timber("Dark walnut", (0.29, 0.29, 0.31), 0.35, 0.24)
oak = timber("Oak", (1.32, 1.22, 1.15), 0.42, 0.12)
flame = timber("French polish", (1.05, 0.76, 0.57), 0.3, 0.44)
woods = {wood, ebony, oak, flame}
brass = material("Brass", "c28f4d", 0.31, 0.93, speckle=33, micro=450)
gold = material("Gold leaf", "ebbd6c", 0.25, 0.85, speckle=26)
aged = material("Patina", "866440", 0.41, 0.82, speckle=32, micro=285)
steel = material("Steel", "9f9990", 0.25, 0.94, speckle=16)
bronze = material("Bronze", "51321e", 0.36, 0.81, speckle=32)
black = material("Black lacquer", "161412", 0.25, 0.18, coat=0.4)
iron = material("Cast iron", "293032", 0.42, 0.67, speckle=24, micro=190)
ink = material("Ink", "231d17")
paper = material("Parchment", "d5bf96", 0.63, speckle=24, micro=550)
ivory = material("Ivory", "e9dcb8", 0.38)
linen = material("White stock", "f3e4c5", 0.72, speckle=92)
leaf = material("Foil", "e1b465", 0.36, 0.52)
hide = material("Oxhide", "582819", 0.46, speckle=13, micro=235, coat=0.07)
green = material("Bottle green leather", "173b34", 0.53, speckle=17, micro=424)
dark = material("Darkness", "0e0b09", 0.84)
wallpaper = material("Teal grasscloth", "28504e", 0.82, speckle=3, micro=130)
plaster = material("Aged plaster", "887058", 0.85, speckle=4, micro=45)
silk = material("Green velvet", "12352e", 0.7, speckle=7, velvet=0.45)
opalescent = material("Milk glass", "fbe5be", 0.35, emit=("ffcd80", 4.3), coat=0.3)
atlas = print_mat("Art", "materials.png")
artUV = {
    "carpet": (0.002, 0.002, 0.498, 0.498),
    "chart": (0.504, 0.504, 0.996, 0.996),
    "clipper": (0.003, 0.503, 0.497, 0.997),
}

transform = Matrix.Identity(4)


@contextmanager
def item(name):
    """Group related meshes so the player can move or inspect a whole object."""
    global piece
    prev = piece
    piece = name
    try:
        yield
    finally:
        piece = prev


@contextmanager
def up_close():
    """Keep full detail for anything modelled inside, whatever piece holds it."""
    global close
    prev = close
    close = True
    try:
        yield
    finally:
        close = prev


# Layout facts for art/kit/layout_check.py: seats, tables, screens and doors
# record where they stand as they are built. Nothing here reaches the
# export. Each entry: kind, the transform of the builder's origin (local
# -Y is its front), the item it belongs to, and the builder's numbers.
marks = []


def mark(kind, **info):
    """Note a layout fact at the current origin: mark("seat"),
    mark("table", w=1.8, d=0.6, h=0.74), mark("screen", w=1.9),
    mark("door", ...). See layout_check.py for what each kind needs."""
    marks.append(dict(kind=kind, matrix=transform.copy(), piece=piece, **{**info, **mark_extra}))


@contextmanager
def marking(**info):
    """Add info (e.g. free=True for a seat that faces no table) to every
    mark made inside."""
    global mark_extra
    prev = mark_extra
    mark_extra = {**prev, **info}
    try:
        yield
    finally:
        mark_extra = prev


mark_extra = {}


def near():
    return close or piece in fine or piece.startswith(fine_prefixes)


@contextmanager
def group(pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    global transform
    prev = transform
    transform = prev @ Matrix.LocRotScale(Vector(pos), Euler(rot), Vector(scale))
    try:
        yield
    finally:
        transform = prev


_side = None


def alone(o):
    """`o` with its modifiers and type worked out, on a side scene of its own.
    The main scene's depsgraph would redo everything built so far."""
    global _side
    if _side is None:
        _side = data.scenes.new("Aside")
    _side.collection.objects.link(o)
    layer = _side.view_layers[0]
    layer.update()
    done = data.meshes.new_from_object(o.evaluated_get(layer.depsgraph))
    size = tuple(o.evaluated_get(layer.depsgraph).dimensions)
    _side.collection.objects.unlink(o)
    return done, size


def obj(name, model, pos, rot=(0, 0, 0), scale=(1, 1, 1)):
    o = data.objects.new(name, model)
    if piece not in data.collections:
        scene.collection.children.link(data.collections.new(piece))
    data.collections[piece].objects.link(o)
    o["piece"] = piece
    o.matrix_world = transform @ Matrix.LocRotScale(Vector(pos), Euler(rot), Vector(scale))
    return o


_blank = {}


def made_of(m):
    """An empty mesh that already wears `m`. Appending a material makes Blender
    look through every object in the file; copying a mesh that has it doesn't.
    The name sorts last, because Blender files names in order from the end."""
    if m not in _blank:
        _blank[m] = data.meshes.new("zz")
        _blank[m].materials.append(m)
    return _blank[m].copy()


def surface(name, verts, faces, mat, smooth=False, uv=None):
    geo = made_of(mat)
    geo.from_pydata(verts, [], faces)
    if smooth:
        geo.polygons.foreach_set("use_smooth", [True] * len(faces))
    if uv:
        layer = geo.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", [k for f in faces for i in f for k in uv[i]])
    geo.update()
    return geo


def mesh(name, verts, faces, mat, smooth=False, uv=None):
    return obj(name, surface(name, verts, faces, mat, smooth, uv), (0, 0, 0))


def plane(pos, w, h, mat, uv=(0, 0, 1, 1), rot=(pi / 2, 0, 0)):
    a, b, c, d = uv
    with group(pos, rot):
        return mesh(
            "Print",
            [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)],
            [(0, 1, 2, 3)],
            mat,
            uv=[(a, b), (c, b), (c, d), (a, d)],
        )


def _in_order(bm):
    """Its faces by place. Cutting a board leaves them in an order that
    changes from run to run, and each draws its grain from the same dice."""
    spot = lambda f: tuple(round(k, 5) for k in (*f.calc_center_median(), *f.normal))
    return sorted(bm.faces, key=spot)


def _long_grain(bm, uv, dims, lengths, rand):
    """Map a long board's sides in lengths, each one the mirror of the last,
    so the figure runs on across the joins."""
    a = dims.index(max(dims))
    du = min(0.488, 0.31 * dims[a] / lengths + 0.085)
    place = {}
    for face in _in_order(bm):
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        if axis == a:
            continue
        b = 3 - axis - a
        dv = min(0.488, 0.48 * dims[b] + 0.016)
        key = (axis, face.normal[axis] > 0)
        if key not in place:
            place[key] = 0.506 + rand.random() * (0.488 - du), 0.006 + rand.random() * (0.488 - dv)
        u, v = place[key]
        part = int(min(lengths - 1, max(0, (face.calc_center_median()[a] / dims[a] + 0.5) * lengths)))
        for loop in face.loops:
            co = loop.vert.co
            t = (co[a] / dims[a] + 0.5) * lengths - part
            loop[uv].uv = (u + du * (1 - t if part % 2 else t), v + dv * (co[b] / dims[b] + 0.5))


@lru_cache(None)
def block(w, d, h, m, bevel, variant, detailed, along=None):
    geo = made_of(m)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts[:])
    if bevel and (detailed or (bevel > 0.003 and min(w, d, h) > 0.009)):
        bmesh.ops.bevel(
            bm,
            geom=bm.edges[:],
            offset=min(bevel, min(w, d, h) * 0.45),
            segments=edge_segments[0 if bevel > 0.003 else 1] if detailed and bevel > soft_edges else 1,
            affect="EDGES",
            profile=0.5,
        )
        bm.normal_update()
    reach = max((w, d, h))
    lengths = ceil(reach / grain_span) if grain_span and m in woods else 1
    if lengths > 1:
        run = (w, d, h).index(reach)
        normal = tuple(float(i == run) for i in range(3))
        for k in range(1, lengths):
            at = tuple((k / lengths - 0.5) * reach if i == run else 0.0 for i in range(3))
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=at, plane_no=normal)
    if m in woods:
        # Box map along the longest edge of each face. Offset adjacent panels
        # to give them different cuts from the same sheet of walnut veneer.
        dims = (w, d, h)
        uv = bm.loops.layers.uv.new()
        rand = Random(variant)
        for face in _in_order(bm) if lengths > 1 else bm.faces:
            axis = max(range(3), key=lambda i: abs(face.normal[i]))
            a, b = sorted((i for i in range(3) if i != axis), key=dims.__getitem__, reverse=True)
            if lengths > 1 and dims[a] == reach:
                continue
            if b == along:
                a, b = b, a
            du = min(0.488, 0.31 * dims[a] + 0.085)
            dv = min(0.488, 0.48 * dims[b] + 0.016)
            u = 0.506 + rand.random() * (0.488 - du)
            v = 0.006 + rand.random() * (0.488 - dv)
            for loop in face.loops:
                co = loop.vert.co
                loop[uv].uv = (u + du * (co[a] / dims[a] + 0.5), v + dv * (co[b] / dims[b] + 0.5))
        if lengths > 1:
            _long_grain(bm, uv, dims, lengths, rand)
    bm.to_mesh(geo)
    bm.free()
    if bevel and bevel <= soft_edges and len(geo.vertices) == 24:
        # Every point lies on just one of the six faces: give it that face's
        # own normal, on the facets as well.
        half = (w / 2, d / 2, h / 2)
        normals = []
        for v in geo.vertices:
            axis = min(range(3), key=lambda i: half[i] - abs(v.co[i]))
            normals.append([(1.0 if v.co[i] > 0 else -1.0) if i == axis else 0.0 for i in range(3)])
        geo.polygons.foreach_set("use_smooth", [True] * len(geo.polygons))
        geo.normals_split_custom_set_from_vertices(normals)
    return geo


def box(x, y, z, w, d, h, m, b=0.002, rot=(0, 0, 0), along=None):
    """A bevelled box. A timber's grain follows each face's longer edge, or
    the axis `along` (0, 1 or 2) on the faces that have it."""
    variant = rng.randrange(8) if m in woods else 0
    return obj(m.name, block(w, d, h, m, b, variant, not portable or near(), along), (x, y, z), rot)


@lru_cache(None)
def turned(profile, m, n, span):
    pts = []
    faces = []
    for r, z in profile:
        for i in range(n + 1):
            a = span * i / n
            pts.append((r * cos(a), r * sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(n):
            k = j * (n + 1) + i
            faces.append((k, k + 1, k + n + 2, k + n + 1))
    uv = None
    if m in woods:
        uv = [
            (0.505 + 0.49 * j / len(profile), 0.011 + 0.478 * i / n)
            for j in range(len(profile))
            for i in range(n + 1)
        ]
    geo = surface(m.name, pts, faces, m, True, uv)
    # Flat horizontal lids and undersides.
    for j, ((_, z), (_, z1)) in enumerate(zip(profile, profile[1:])):
        if z == z1:
            for i in range(n):
                geo.polygons[j * n + i].use_smooth = False
    return geo


def lathe(x, y, z, profile, m, n=40, rot=(0, 0, 0), span=tau):
    if portable:
        r = max(a for a, _ in profile)
        if near():
            n = min(n, 12 if r < 0.003 else 24 if r < 0.014 else 48 if r < 0.04 else 72)
        else:
            n = min(n, 8 if r < 0.01 else 12 if r < 0.03 else 18 if r < 0.07 else 32)
    return obj(m.name, turned(tuple(profile), m, n, span), (x, y, z), rot)


def cyl(x, y, z, r, h, m, rot=(0, 0, 0), b=0.0008, n=32):
    v = min(b, h * 0.34, r * 0.3)
    a = h * 0.5
    if portable and b < 0.002 and (not near() or r < 0.005):
        return lathe(x, y, z, [(0, -a), (r, -a), (r, a), (0, a)], m, n, rot)
    return lathe(x, y, z, [(0, -a), (r - v, -a), (r, -a + v), (r, a - v), (r - v, a), (0, a)], m, n, rot)


def ball(x, y, z, w, d, h, m, rot=(0, 0, 0), n=24):
    if portable:
        n = min(n, 8 if max(w, d, h) < 0.015 else 16)
    steps = max(n // 2, 6)
    profile = [(cos(i * pi / steps - pi / 2), sin(i * pi / steps - pi / 2)) for i in range(steps + 1)]
    return obj(m.name, turned(tuple(profile), m, n, tau), (x, y, z), rot, (w, d, h))


def tube(points, r, m, closed=False, bezier=False, res=2, steps=None):
    path = data.curves.new(m.name, "CURVE")
    path.dimensions = "3D"
    # `steps` is for a long cord, whose curve would otherwise show its corners.
    path.resolution_u = steps or (3 if portable and not near() else 6)
    path.bevel_depth = r
    # Round cords and handles: an octagon at distance, full profile up close.
    path.bevel_resolution = (res if near() else 1) if portable else res
    path.use_fill_caps = True
    s = path.splines.new("BEZIER" if bezier else "POLY")
    if bezier:
        s.bezier_points.add(len(points) - 1)
        for pt, co in zip(s.bezier_points, points):
            pt.co = co
            pt.handle_left_type = "AUTO"
            pt.handle_right_type = "AUTO"
    else:
        s.points.add(len(points) - 1)
        s.points.foreach_set("co", [a for pt in points for a in (*pt, 1.0)])
    s.use_cyclic_u = closed
    path.materials.append(m)
    return obj(m.name, path, (0, 0, 0))


def ring(x, y, z, r, minor, m, rot=(0, 0, 0), n=48):
    count = (7 if near() else 5) if portable else 10
    profile = [
        (r + minor * cos(i * tau / count), minor * sin(i * tau / count)) for i in range(count + 1)
    ]
    return lathe(x, y, z, profile, m, n, rot)


def bar(a, b, r, m, n=16):
    v = Vector(b) - Vector(a)
    return cyl(*((Vector(a) + Vector(b)) / 2), r, v.length, m, v.to_track_quat("Z", "Y").to_euler(), n=n)


front = (pi / 2, 0, 0)


@lru_cache(None)
def font(style):
    # A Liberation style ("Serif-Bold"), or the full path of a font file.
    if style.endswith((".ttf", ".otf", ".woff")):
        return data.fonts.load(style)
    return data.fonts.load("/usr/share/fonts/truetype/liberation/Liberation" + style + ".ttf")


def text(label, x, y, z, size, m, style="Serif-Regular", rot=front, spacing=1.05, depth=0.0002, align="CENTER", raised=0.0):
    """Type centred on (x, z), or with align="LEFT" starting at x. Letters
    for a sign can be `raised`: solid, that thick, their backs at y."""
    f = data.curves.new(label, "FONT")
    f.body = label
    f.font = font(style)
    f.space_character = spacing
    f.align_x = align
    f.align_y = "CENTER"
    f.resolution_u = 2 if portable and not raised else 4
    f.size = size
    f.extrude = raised / 2 if raised else 0 if portable else depth
    f.materials.append(m)
    if raised:
        return obj(label, f, (x, y - raised / 2, z), rot)
    return obj(label, f, (x, y, z), rot)


def light(pos, power, tint="ffd39e", size=0.3, target=None, height=None):
    src = data.lights.new("Practical", "AREA" if target is not None else "POINT")
    src.energy = power
    src.color = color(tint)
    rot = (0, 0, 0)
    if target is not None:
        src.shape = "RECTANGLE" if height else "DISK"
        src.size = size
        if height:
            src.size_y = height
        rot = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    else:
        src.shadow_soft_size = size
    return obj("Light", src, pos, rot)
