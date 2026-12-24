"""Night Shift's own timbers, and round timber with grain that runs true.

Other rooms borrow props from this set, so the finishes made here stay out
of the modules they import: a new material would shift their palettes.
"""

from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import studio
from mathutils import Vector
from studio import mesh, timber, woods

# The two faces the game's own papers are set in.
FONTS = Path(__file__).resolve().parent / "fonts"
GOUDY = str(FONTS / "goudy-bookletter-1911.ttf")
TYPED = str(FONTS / "special-elite.ttf")

# The walnut swatch in materials.png averages (.101, .032, .013) linear, far
# redder than most timber. These multipliers move it to other species.
parquet = timber("Fumed oak floor", (1.42, 1.9, 1.95), 0.46, 0.12)
parquet_dark = timber("Fumed oak floor, dark", (1.0, 1.32, 1.34), 0.48, 0.1)
parquet_pale = timber("Fumed oak floor, pale", (1.78, 2.5, 2.6), 0.46, 0.1)
mahogany = timber("Mahogany", (1.42, 0.98, 0.72), 0.27, 0.5)
mahogany_dark = timber("Dark mahogany", (0.62, 0.42, 0.36), 0.31, 0.4)
panel = timber("Oak panelling", (0.92, 1.02, 0.86), 0.4, 0.24)
panel_dark = timber("Oak panelling, dark", (0.46, 0.52, 0.48), 0.38, 0.22)
softwood = [
    timber("Deck board " + str(i), mult, rough, 0.12)
    for i, (mult, rough) in enumerate(
        [
            ((0.66, 1.42, 2.5), 0.5),
            ((0.82, 1.74, 3.0), 0.54),
            ((0.5, 1.1, 1.95), 0.48),
            ((0.74, 1.5, 2.35), 0.52),
            ((0.94, 1.95, 3.3), 0.56),
        ]
    )
]
pile = timber("Tarred pile", (0.22, 0.42, 0.7), 0.42, 0.3)
staves = timber("Barrel oak", (1.05, 1.9, 2.5), 0.56, 0.06)
staves_dark = timber("Barrel oak, dark", (0.76, 1.36, 1.8), 0.56, 0.06)
pine = timber("Crate pine", (2.0, 3.7, 4.7), 0.62, 0.02)
pine_dark = timber("Crate pine, aged", (1.4, 2.6, 3.3), 0.62, 0.02)
varnish = timber("Boat varnish", (1.75, 1.7, 1.3), 0.2, 0.6)
woods.update(
    [
        parquet,
        parquet_dark,
        parquet_pale,
        mahogany,
        mahogany_dark,
        panel,
        panel_dark,
        *softwood,
        pile,
        staves,
        staves_dark,
        pine,
        pine_dark,
        varnish,
    ]
)
_dice = Random(1869)


def _fold(s, low, high):
    """Run back and forth inside the swatch so long timber keeps its scale."""
    span = high - low
    k = (s / span) % 2
    return low + span * (k if k < 1 else 2 - k)


def _path(points, bezier, step):
    pts = [Vector(p) for p in points]
    if not bezier:
        return pts
    # Catmull-Rom through the points, close to Blender's automatic handles.
    out = []
    for i in range(len(pts) - 1):
        a = pts[i - 1] if i else pts[0] * 2 - pts[1]
        b, c = pts[i], pts[i + 1]
        d = pts[i + 2] if i + 2 < len(pts) else c * 2 - b
        count = max(2, int((c - b).length / step))
        for k in range(count):
            t = k / count
            out.append(
                0.5
                * (
                    2 * b
                    + (c - a) * t
                    + (2 * a - 5 * b + 4 * c - d) * t * t
                    + (3 * b - a - 3 * c + d) * t * t * t
                )
            )
    return [*out, pts[-1]]


def rail(points, r, m, bezier=False, n=None, flat=1.0, step=0.03, taper=None):
    """A turned or steamed length of timber along a path.

    studio.tube() builds a Blender curve, whose texture runs over the whole
    print sheet: on a wooden rail that shows the carpet and the chart. This
    sweeps a mesh instead, with the grain along the length. `flat` squashes
    the section vertically, `taper(t)` scales it along the path.
    """
    detailed = not studio.portable or studio.near()
    n = n or (14 if detailed else 8)
    path = _path(points, bezier, step if detailed else step * 2)
    u0, v0 = _dice.random() * 0.4, _dice.random()
    across = max(0.05, min(0.488, 0.48 * tau * r))
    v0 = 0.006 + v0 * (0.488 - across)
    side = None
    verts, uvs, faces = [], [], []
    length = 0.0
    for i, p in enumerate(path):
        ahead = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        ahead.normalize()
        if side is None:
            side = ahead.cross(Vector((0, 0, 1)))
            if side.length < 0.1:
                side = ahead.cross(Vector((0, 1, 0)))
        side = (side - ahead * side.dot(ahead)).normalized()
        up = side.cross(ahead)
        if i:
            length += (p - path[i - 1]).length
        size = r * (taper(i / (len(path) - 1)) if taper else 1)
        u = _fold(u0 + 0.31 * length, 0.508, 0.992)
        for j in range(n + 1):
            a = tau * j / n
            verts.append(p + side * (size * cos(a)) + up * (size * flat * sin(a)))
            uvs.append((u, v0 + across * j / n))
    ring = n + 1
    for i in range(len(path) - 1):
        for j in range(n):
            k = i * ring + j
            faces.append((k, k + ring, k + ring + 1, k + 1))
    # Domed ends.
    for end, inward in ((0, 1), (len(path) - 1, -1)):
        tip = path[end] - (path[end + inward] - path[end]).normalized() * r * 0.35
        centre = len(verts)
        u, _ = uvs[end * ring]
        verts.append(tip)
        uvs.append((u, v0 + across / 2))
        for j in range(n):
            k = end * ring + j
            faces.append((centre, k, k + 1) if inward > 0 else (centre, k + 1, k))
    return mesh(m.name, verts, faces, m, True, uvs)


def plank(a, b, width, thick, m, lift=0.0, twist=0.0, bevel=0.004):
    """A board between two points on the floor plan, top face at `lift`."""
    (x0, y0), (x1, y1) = a, b
    dx, dy = x1 - x0, y1 - y0
    length = (dx * dx + dy * dy) ** 0.5
    angle = 0.0 if abs(dx) > abs(dy) else pi / 2
    return studio.box(
        (x0 + x1) / 2, (y0 + y1) / 2, lift - thick / 2, length, width, thick, m, bevel, (twist, 0, angle)
    )
