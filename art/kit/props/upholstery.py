"""Soft furnishings: stuffed panels, loose cushions, and the cords and seams
that hold them together.

A real cushion is never flat. Its cover is tight at the seams and pushed out
by the foam between them, it creases a little where people sit, and the
edges of its panels are sewn over a cord. These helpers build all of that
from a plain outline:

    stuffed(name, verts, faces, m)      a cover over flat panels
    cushion(x, y, z, w, d, h, m)        a loose boxed cushion standing on z
    cord(skin, points, m)               a welt sewn along a line on a cover
    stuffed(..., cloth=(pic, size, panels))  a cover cut from patterned cloth

`stuffed` and `cushion` return a Skin, which knows where the finished cover
runs, so a cord laid on it follows every curve and never floats or sinks."""

from math import ceil, cos, exp, floor, pi, sin

from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

from studio import bmesh, group, mesh


class Skin:
    """The finished cover of a stuffed shape, to lay cords and prints on.
    `o` is its Blender object."""

    def __init__(self, bm, normals, o):
        self.verts = [v.co.copy() for v in bm.verts]
        self.normals = [Vector(n) for n in normals]
        self.faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        self.tree = BVHTree.FromPolygons(self.verts, self.faces)
        self.o = o

    def _smooth(self, spot, face):
        f = self.faces[face]
        share = poly_3d_calc([self.verts[i] for i in f], spot)
        n = Vector((0, 0, 0))
        for i, k in zip(f, share):
            n += self.normals[i] * k
        return n.normalized()

    def at(self, p):
        """The nearest place on the cover, and which way it faces there."""
        spot, _, face, _ = self.tree.find_nearest(Vector(p))
        return spot, self._smooth(spot, face)

    def under(self, p, way):
        """Where a line through `p` along `way` meets the cover, coming from
        outside it. Falls back to the nearest place."""
        way = Vector(way).normalized()
        spot, _, face, _ = self.tree.ray_cast(Vector(p) - way * 0.08, way, 0.16)
        return (spot, self._smooth(spot, face)) if spot else self.at(p)


def _gap(p, a, b):
    """How far `p` is from the line between `a` and `b`."""
    along = b - a
    t = (p - a).dot(along) / max(1e-12, along.length_squared)
    return (p - a - along * min(1.0, max(0.0, t))).length


def _finer(bm, longest, hidden=()):
    """Halve every edge over `longest` metres until none is left, but leave
    the faces that look along a `hidden` direction in one piece."""

    def seen(e):
        return any(all(f.normal.dot(h) < 0.9 for h in hidden) for f in e.link_faces)

    bm.normal_update()
    reach = max(e.calc_length() for e in bm.edges)
    while reach > longest * 1.0001:
        # The longest first: halving everything at once leaves slivers.
        reach = max(longest, reach * 0.62)
        cut = [e for e in bm.edges if e.calc_length() > reach and seen(e)]
        if not cut:
            continue
        bmesh.ops.subdivide_edges(bm, edges=cut, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3], quad_method="SHORT_EDGE", ngon_method="BEAUTY")
        bm.normal_update()
    # A face left in one piece is cut to the points along its edges, some of
    # them in one line: triangles with no area, which have no normal.
    empty = [f for f in bm.faces if f.calc_area() < 1e-8]
    if empty:
        bmesh.ops.delete(bm, geom=empty, context="FACES_ONLY")


def _ruled(bm, rows):
    """A line of points where each plane (point, direction) crosses, for shade
    that falls along something: without one its edge runs in teeth."""
    for p, n in rows:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector(p), plane_no=Vector(n))


def stuffed(name, verts, faces, m, roll=0.016, crown=0.006, soft=0.05, crease=0.0010, every=0.075, seams=(), flat=(), taut=(), seed=0.0, hollow=None, cloth=None):
    """A cover over flat panels. The faces may wind either way.

    roll     how round each real corner is
    crown    how far the foam pushes a panel out in its middle
    soft     how far from a seam it takes to get there
    crease   the depth of the slack in the cloth, wandering
    every    the longest edge left in the mesh: light is worked out at its
             points, so shade falls no softer than this
    seams    planes (point, direction) the cover is sewn through: it is drawn
             in along each
    flat     directions whose panels are left as they are (an underside)
    taut     directions whose panels hardly bulge: the narrow end of a back,
             pulled tight over its board
    hollow   a function of a point giving how much lower it sits, for a seat
             that has been used
    cloth    a patterned cloth to cut the cover from (`printed`): (pic, size,
             panels), instead of plain `m`"""
    bm = bmesh.new()
    points = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([points[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    corners = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.09]
    sewn = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in corners]
    if roll:
        bmesh.ops.bevel(bm, geom=corners, offset=roll, segments=2, affect="EDGES", profile=0.5, clamp_overlap=True)
    planes = [(Vector(p), Vector(n).normalized()) for p, n in seams]
    for p, n in planes:
        # Points on the seam, and either side of it where the cloth turns in.
        for off in (0.0, -0.007, 0.007, -0.022, 0.022):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p + n * off, plane_no=n)
    still = [Vector(f).normalized() for f in flat]
    tight = [Vector(t).normalized() for t in taut]
    _finer(bm, every, still)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()

    def facing(v):
        n = Vector((0, 0, 0))
        for f in v.link_faces:
            n += f.normal * f.calc_area()
        return n.normalized() if n.length > 1e-9 else v.normal

    moved = []
    for v in bm.verts:
        p, n = v.co, facing(v)
        if any(n.dot(f) > 0.7 for f in still):
            moved.append(p.copy())
            continue
        edge = min((_gap(p, a, b) for a, b in sewn), default=1.0) - roll * 0.4
        full = 1 - exp(-max(0.0, edge) / soft)
        out = crown * full * (0.2 if any(n.dot(t) > 0.8 for t in tight) else 1)
        for q, across in planes:
            out -= (crown * 0.75 + 0.0022) * exp(-abs((p - q).dot(across)) / 0.010) * min(1.0, full * 4)
        at = Vector((p.x + seed, p.y - seed * 1.7, p.z + seed * 0.6))
        slack = noise.noise(at * 8.0) + 0.55 * noise.noise(at * 19.0 + Vector((5.1, 0, 2.7)))
        out += crease * slack * min(1.0, full * 1.6)
        if hollow:
            out -= hollow(p) * max(0.0, n.z) ** 2
        moved.append(p + n * out)
    for v, p in zip(bm.verts, moved):
        v.co = p
    bm.normal_update()
    bm.verts.index_update()
    normals = [tuple(facing(v)) for v in bm.verts]
    at, tris = [tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces]
    if cloth and cloth[0]:
        tris = printed(at, normals, tris, *cloth)
    o = None
    if tris:
        o = mesh(name, at, tris, m, True)
        o.data.normals_split_custom_set_from_vertices(normals)
    skin = Skin(bm, normals, o)
    bm.free()
    return skin


def cord(skin, points, m, r=0.0030, closed=False, every=0.03, lift=0.05, name="Welt"):
    """The covered cord sewn along a line of a cover: the line is laid on the
    skin, so it follows its bulges. Only the half that shows is made."""
    points = [Vector(p) for p in points]
    if closed:
        points.append(points[0])
    line = [points[0]]
    for a, b in zip(points, points[1:]):
        k = max(1, round((b - a).length / every))
        line += [a.lerp(b, i / k) for i in range(1, k + 1)]
    if closed:
        line.pop()
    laid = [skin.at(p) for p in line]
    # Over a thin edge the nearest skin can be that of the far side: a point
    # facing against both its neighbours is put back between them.
    for i in range(1, len(laid) - 1):
        (p, up), (q, on) = laid[i - 1], laid[i + 1]
        if laid[i][1].dot(up) < 0 and laid[i][1].dot(on) < 0:
            laid[i] = (p.lerp(q, 0.5), (up + on).normalized())
    n = len(laid)
    # Its two edges are tucked a millimetre into the cover: seen along a
    # rounded corner, a cord laid on top shows the floor under it.
    turns = (-1.45, -0.7, 0.0, 0.7, 1.45)
    verts, normals, faces = [], [], []
    for i, (p, up) in enumerate(laid):
        before = laid[i - 1][0] if i or closed else p
        after = laid[(i + 1) % n][0] if i < n - 1 or closed else p
        on = (after - before).normalized()
        across = on.cross(up).normalized()
        for t in turns:
            way = up * cos(t) + across * sin(t)
            tuck = up * -0.0011 + across * r * sin(t) if abs(t) > 1 else up * r * lift + way * r
            verts.append(tuple(p + tuck))
            normals.append(tuple(way))
    k = len(turns)
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        faces += [(i * k + t, j * k + t, j * k + t + 1, i * k + t + 1) for t in range(k - 1)]
    # Wound to face the way its own points do.
    a, b, c, _ = (Vector(verts[i]) for i in faces[0])
    if (b - a).cross(c - a).dot(Vector(normals[faces[0][0]])) < 0:
        faces = [f[::-1] for f in faces]
    o = mesh(name, verts, faces, m, True)
    o.data.normals_split_custom_set_from_vertices(normals)
    return o


def printed(verts, normals, faces, pic, size, panels):
    """Cut a cover from patterned cloth. `pic` is (material, (u0, v0, u1, v1)),
    one repeat of `size` metres at its real scale. panels: (way, right, up,
    corner), one for each piece the cover is sewn from: the direction it
    faces, how the cloth lies on it, and the point where a repeat starts.
    Every face goes to the panel it faces most, cut where the picture starts
    again. The pattern is the cover itself, so nothing can poke through it.
    Returns the faces no panel took."""
    mat, (u0, v0, u1, v1) = pic
    panels = [tuple(Vector(v) for v in panel) for panel in panels]
    ways = [w.normalized() for w, *_ in panels]
    left, made, spots, uvs, facing, index = [], [], [], [], [], {}

    def cut(ring, axis, at, keep):
        """The part of a ring of (a, b, point, normal) on one side of a line."""
        out = []
        for one, two in zip(ring, ring[1:] + ring[:1]):
            d1, d2 = (one[axis] - at) * keep, (two[axis] - at) * keep
            if d1 >= 0:
                out.append(one)
            if d1 * d2 < 0:
                t = d1 / (d1 - d2)
                out.append(tuple(x + (y - x) * t for x, y in zip(one[:2], two[:2])) + (one[2].lerp(two[2], t), one[3].lerp(two[3], t)))
        return out

    for face in faces:
        pts = [Vector(verts[i]) for i in face]
        n = (pts[1] - pts[0]).cross(pts[2] - pts[0]).normalized()
        k = max(range(len(ways)), key=lambda i: n.dot(ways[i]))
        if n.dot(ways[k]) < 0.3:
            left.append(face)
            continue
        _, right, up, corner = panels[k]
        ring = [((p - corner).dot(right) / size[0], (p - corner).dot(up) / size[1], p, Vector(normals[i])) for p, i in zip(pts, face)]
        cells = [range(floor(min(r[c] for r in ring) + 1e-6), max(floor(min(r[c] for r in ring) + 1e-6) + 1, ceil(max(r[c] for r in ring) - 1e-6))) for c in (0, 1)]
        for i in cells[0]:
            for j in cells[1]:
                part = ring
                for axis, at, keep in ((0, i, 1), (0, i + 1, -1), (1, j, 1), (1, j + 1, -1)):
                    # Only where it really crosses: the outermost lines keep all.
                    if keep > 0 and at > cells[axis][0] or keep < 0 and at < cells[axis][-1] + 1:
                        part = cut(part, axis, at, keep)
                if len(part) < 3:
                    continue
                one = []
                for a, b, p, way in part:
                    spot = (u0 + (u1 - u0) * min(1, max(0, a - i)), v0 + (v1 - v0) * min(1, max(0, b - j)))
                    key = tuple(round(c, 5) for c in p) + tuple(round(c, 5) for c in spot)
                    if key not in index:
                        index[key] = len(spots)
                        spots.append(tuple(p))
                        uvs.append(spot)
                        facing.append(tuple(way.normalized()))
                    if index[key] not in one:
                        one.append(index[key])
                for t in range(1, len(one) - 1):
                    tri = (one[0], one[t], one[t + 1])
                    p, q, r = (Vector(spots[x]) for x in tri)
                    if (q - p).cross(r - p).length > 2e-8:
                        made.append(tri)
    if made:
        o = mesh("Print", spots, made, mat, True, uv=uvs)
        o.data.normals_split_custom_set_from_vertices(facing)
    return left


def _outline(w, d, r, turn=3):
    """A rounded rectangle's points, anticlockwise from its +x, +y corner."""
    out = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        cx, cy = sx * (w / 2 - r), sy * (d / 2 - r)
        for i in range(turn + 1):
            a = q * pi / 2 + pi / 2 * i / turn
            out.append((cx + r * cos(a), cy + r * sin(a)))
    return out


def cushion(x, y, z, w, d, h, m, roll=0.014, crown=0.012, corner=0.030, crease=0.0012, every=0.065, sat=0.0, sides=0.004, welt=0.0026,
            foot=True, rot=(0, 0, 0), name="Cushion", seed=None, rows=()):
    """A loose boxed cushion standing on z: a top panel pushed up by its foam,
    a boxed border that bellies out, a cord round the top seam and, with
    `foot`, another round the bottom. `sat` is how deep the hollow is that
    people have left in it. rows: distances in from its sides that get a
    line of points, for the shade of a back or an arm that stands on it.
    rot turns it about the middle of its underside."""
    seed = x * 3.1 + y * 5.3 + z if seed is None else seed
    ring = _outline(w, d, corner)
    n = len(ring)
    verts = [(a, b, 0.0) for a, b in ring] + [(a, b, h) for a, b in ring]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    lines = [((s * (w / 2 - r), s * (d / 2 - r), 0), way) for r in rows for s in (-1, 1) for way in ((1, 0, 0), (0, 1, 0))]

    def hollow(p):
        # One sitter's hollow for every half metre or so of seat.
        many = max(1, round(w / 0.62))
        u = ((p.x + w / 2) / w * many) % 1 - 0.5
        return sat * exp(-((u * w / many) / 0.17) ** 2 - ((p.y - 0.03 * d) / 0.17) ** 2)

    with group((x, y, z), rot):
        skin = _boxed(name, verts, faces, m, h, roll, crown, sides, crease, every, seed, hollow if sat else None, lines)
        if welt:
            edge = [(a, b, h) for a, b in ring]
            cord(skin, edge, m, welt, closed=True, every=0.05)
            if foot:
                cord(skin, [(a, b, 0.0) for a, b in ring], m, welt, closed=True, every=0.05)
    return skin


def _boxed(name, verts, faces, m, h, roll, crown, sides, crease, every, seed, hollow, rows=()):
    """`stuffed`, with the top panel's own crown and the border's: the round
    corners of a cushion's outline are not seams."""
    bm = bmesh.new()
    points = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([points[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
    sewn = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in rims]
    bmesh.ops.bevel(bm, geom=rims, offset=roll, segments=3, affect="EDGES", profile=0.5, clamp_overlap=True)
    _ruled(bm, rows)
    _finer(bm, every, [Vector((0, 0, -1))])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    lifted = []
    for v in bm.verts:
        p = v.co
        edge = max(0.0, min(_gap(p, a, b) for a, b in sewn) - roll * 0.6)
        at = Vector((p.x + seed, p.y - seed * 1.7, p.z + seed * 0.6))
        slack = noise.noise(at * 8.0) + 0.5 * noise.noise(at * 19.0 + Vector((5.1, 0, 2.7)))
        up = v.normal
        if up.z < -0.7:
            lifted.append(p.copy())
            continue
        top = max(0.0, up.z) ** 2
        out = top * crown * (1 - exp(-edge / 0.09)) + (1 - top) * sides * (1 - exp(-edge / 0.03))
        out += crease * slack * min(1.0, edge / 0.03)
        if hollow:
            out -= top * hollow(p)
        lifted.append(p + up * out)
    for v, p in zip(bm.verts, lifted):
        v.co = p
    bm.normal_update()
    bm.verts.index_update()
    normals = []
    for v in bm.verts:
        n = Vector((0, 0, 0))
        for f in v.link_faces:
            n += f.normal * f.calc_area()
        normals.append(tuple(n.normalized()))
    o = mesh(name, [tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], m, True)
    o.data.normals_split_custom_set_from_vertices(normals)
    skin = Skin(bm, normals, o)
    bm.free()
    return skin
