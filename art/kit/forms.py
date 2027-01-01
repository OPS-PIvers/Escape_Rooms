"""Shaped solids for modern props: lofts through rounded sections and
thickened curved sheets (moulded seats, chair backs, cloth, bins).

    loft(sections, m)        closed rings, same count each, capped ends
    sheet(grid, thick, m)    an open surface grid thickened into a solid
    rrect(w, d, r)           a rounded rectangle as a ring of points
    routed(outer, inner, t, m)  a board with an opening cut through it

Points are (x, y, z) in the current group(). Winding is fixed so faces
point out whichever way the rows and columns run."""

from math import cos, pi, sin

from mathutils import Vector

from studio import mesh


def spline(points, n=6, closed=True):
    """A smooth curve through 2D or 3D points (Catmull-Rom)."""
    P = [Vector(p) for p in points]
    count = len(P)
    out = []
    for i in range(count if closed else count - 1):
        def at(k):
            return P[k % count] if closed else P[min(max(k, 0), count - 1)]

        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    if not closed:
        out.append(tuple(P[-1]))
    return out


def rrect(w, d, r, n=4, z=0.0, cx=0.0, cy=0.0):
    """Ring of points round a w x d rectangle with corner radius r,
    counter-clockwise seen from +Z, n points per corner."""
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4)
    out = []
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        ox, oy = cx + sx * (w / 2 - r), cy + sy * (d / 2 - r)
        for i in range(n):
            a = k * pi / 2 + (pi / 2) * i / max(1, n - 1)
            out.append((ox + r * cos(a), oy + r * sin(a), z))
    return out


def _centre(pts):
    c = Vector((0, 0, 0))
    for p in pts:
        c += Vector(p)
    return c / len(pts)


def loft(sections, m, cap=(True, True), smooth=True, closed=True, name="Loft"):
    """Skin a run of rings (each a list of points, all the same length).
    Caps close the first and last ring with a fan to its centre."""
    n = len(sections[0])
    verts = [tuple(p) for s in sections for p in s]
    faces = []
    span = n if closed else n - 1
    for k in range(len(sections) - 1):
        for i in range(span):
            a, b = k * n + i, k * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    sides = len(faces)
    for end, on in ((0, cap[0]), (len(sections) - 1, cap[1])):
        if not on:
            continue
        verts.append(tuple(_centre(sections[end])))
        c = len(verts) - 1
        base = end * n
        for i in range(span):
            faces.append((base + i, c, base + (i + 1) % n))
    _orient(verts, faces)
    o = mesh(name, verts, faces, m, smooth)
    if smooth and len(faces) > sides:
        # Caps stay flat, so their edges read crisp against the smooth sides.
        flags = [True] * sides + [False] * (len(faces) - sides)
        o.data.polygons.foreach_set("use_smooth", flags)
        o.data.update()
    return o


def sheet(grid, thick, m, smooth=True, name="Sheet", *, facing=None, round_edge=False):
    """Thicken an open surface (rows of points) into a closed solid: the
    grid is one face, an offset copy `thick` behind it the other, and
    strips close the edges. `facing` gives the grid's own normals where its
    outline crowds the points too close to work them out; `round_edge`
    turns the edge on a half round instead of cutting it square."""
    rows, cols = len(grid), len(grid[0])
    P = [[Vector(p) for p in row] for row in grid]

    def normal(i, j):
        if facing:
            return Vector(facing[i][j]).normalized()
        du = P[i][min(j + 1, cols - 1)] - P[i][max(j - 1, 0)]
        dv = P[min(i + 1, rows - 1)][j] - P[max(i - 1, 0)][j]
        n = du.cross(dv)
        return n.normalized() if n.length > 1e-9 else Vector((0, 0, 1))

    back = [[P[i][j] - normal(i, j) * thick for j in range(cols)] for i in range(rows)]
    verts = [tuple(p) for row in P for p in row] + [tuple(p) for row in back for p in row]
    off = rows * cols

    def at(i, j, b=0):
        return b * off + i * cols + j

    faces = []
    for i in range(rows - 1):
        for j in range(cols - 1):
            faces.append((at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)))
            faces.append((at(i, j, 1), at(i + 1, j, 1), at(i + 1, j + 1, 1), at(i, j + 1, 1)))
    ring = [(0, j) for j in range(cols)] + [(i, cols - 1) for i in range(1, rows)]
    ring += [(rows - 1, j) for j in range(cols - 2, -1, -1)] + [(i, 0) for i in range(rows - 2, 0, -1)]
    # The edge's own points between the two faces: none for a square cut.
    turns = [[at(i, j)] for i, j in ring]
    if round_edge:
        for k, (i, j) in enumerate(ring):
            a, b = (P[y][x] for y, x in (ring[k - 1], ring[(k + 1) % len(ring)]))
            n = normal(i, j)
            out = (b - a).cross(n).normalized()
            middle = (P[i][j] + back[i][j]) / 2
            if out.dot(P[i][j] - P[rows // 2][cols // 2]) < 0:
                out = -out
            for angle in (pi / 6, pi / 3, pi / 2, 2 * pi / 3, 5 * pi / 6):
                turns[k].append(len(verts))
                verts.append(tuple(middle + n * (cos(angle) * thick / 2) + out * (sin(angle) * thick / 2)))
    for k, (i, j) in enumerate(ring):
        turns[k].append(at(i, j, 1))
    for k in range(len(ring)):
        p, q = turns[k], turns[(k + 1) % len(ring)]
        for t in range(len(p) - 1):
            faces.append((p[t], p[t + 1], q[t + 1], q[t]))
    _orient(verts, faces)
    return mesh(name, verts, faces, m, smooth)


def routed(outer, inner, thick, m, ease=0.003, name="Routed board", uv=None):
    """An upright board in the y-z plane, `thick` along x about x = 0, with an
    opening cut clean through it. outer, inner: rings of (y, z), the same
    count and both the same way round. All its edges are eased over by
    `ease`. uv(y, z) lays a timber's grain on it."""
    n, half = len(outer), thick / 2

    def out_of(ring, i):
        (ay, az), (by, bz) = ring[i - 1], ring[(i + 1) % n]
        d = Vector((0, bz - az, ay - by))
        return d.normalized()

    # Round the board's section: over its front face, its outside, its back
    # and through the opening. (ring, across the board, let in from the edge)
    walk = [(inner, -half, -ease, 0), (outer, -half, ease, 0), (outer, -half + ease, 0, 1), (outer, half - ease, 0, 1),
            (outer, half, ease, 0), (inner, half, -ease, 0), (inner, half - ease, 0, -1), (inner, -half + ease, 0, -1)]
    verts, normals, uvs, faces = [], [], [], []
    for ring, x, let, side in walk:
        for i, (y, z) in enumerate(ring):
            d = out_of(ring, i)
            verts.append((x, y - d.y * let, z - d.z * let))
            normals.append(tuple(d * side) if side else (1.0 if x > 0 else -1.0, 0.0, 0.0))
            uvs.append(uv(y, z) if uv else (0.0, 0.0))
    k = len(walk)
    for a in range(k):
        b = (a + 1) % k
        faces += [(a * n + i, a * n + (i + 1) % n, b * n + (i + 1) % n, b * n + i) for i in range(n)]
    _orient(verts, faces)
    o = mesh(name, verts, faces, m, True, uv=uvs if uv else None)
    o.data.normals_split_custom_set_from_vertices(normals)
    return o


def _orient(verts, faces):
    """Make the winding consistent across shared edges, then flip the
    whole set if it points inward (signed volume below zero)."""
    edges = {}
    for fi, f in enumerate(faces):
        for k in range(len(f)):
            edges.setdefault(frozenset((f[k], f[(k + 1) % len(f)])), []).append(fi)
    seen = [False] * len(faces)
    for start in range(len(faces)):
        if seen[start]:
            continue
        seen[start] = True
        stack = [start]
        while stack:
            fi = stack.pop()
            f = faces[fi]
            for k in range(len(f)):
                a, b = f[k], f[(k + 1) % len(f)]
                for gi in edges[frozenset((a, b))]:
                    if seen[gi]:
                        continue
                    g = faces[gi]
                    # A neighbour wound the same way runs the shared edge b -> a.
                    same = any(g[t] == a and g[(t + 1) % len(g)] == b for t in range(len(g)))
                    if same:
                        faces[gi] = tuple(reversed(g))
                    seen[gi] = True
                    stack.append(gi)
    vol = 0.0
    for f in faces:
        p0 = Vector(verts[f[0]])
        for t in range(1, len(f) - 1):
            vol += p0.dot(Vector(verts[f[t]]).cross(Vector(verts[f[t + 1]])))
    if vol < 0:
        faces[:] = [tuple(reversed(f)) for f in faces]
