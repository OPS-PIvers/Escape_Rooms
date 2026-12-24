"""Architectural millwork, fittings, bookcases and window."""

from random import Random

from mathutils import Vector

import studio
from studio import (
    R,
    aged,
    artUV,
    atlas,
    ball,
    bar,
    box,
    brass,
    bronze,
    cos,
    cyl,
    data,
    ebony,
    flame,
    front,
    group,
    hide,
    ink,
    iron,
    item,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    node,
    oak,
    obj,
    opalescent,
    paper,
    pi,
    plane,
    plaster,
    print_mat,
    ring,
    rng,
    shader,
    silk,
    sin,
    tau,
    text,
    up_close,
    tube,
    wallpaper,
    wire,
    wood,
)

WALL = 3.20
# Where a wall lamp stands so that its rose touches the boards.
ON_WALL = WALL - 0.0195
CEILING = 3.44
EYE = 1.32


def trim(x, y, z, w, h, b, d, m):
    """Four rails, outside dimensions w by h."""
    for side in [-1, 1]:
        box(x + side * (w - b) / 2, y, z, b, d, h, m, min(0.004, b * 0.25))
        box(x, y, z + side * (h - b) / 2, w - b * 2, d, b, m, min(0.004, b * 0.25))


def sconce(x, z, y=3.12):
    with group((x, y, z)):
        for y, r, h, m in [
            (0, 0.106, 0.038, ebony),
            (-0.025, 0.083, 0.023, brass),
            (-0.045, 0.066, 0.022, bronze),
        ]:
            cyl(0, y, -0.11, r, h, m, front)
        tube(
            [(0, -0.04, -0.11), (0, -0.11, -0.145), (0, -0.18, -0.13), (0, -0.192, -0.04)],
            0.012,
            brass,
            bezier=True,
        )
        lathe(
            0,
            -0.192,
            -0.123,
            [
                (0, 0),
                (0.018, 0.008),
                (0.013, 0.033),
                (0.029, 0.048),
                (0.032, 0.074),
                (0.063, 0.089),
                (0.075, 0.095),
                (0.077, 0.111),
                (0.058, 0.122),
            ],
            brass,
        )
        # Ribbed, amber milk glass with a metal gallery.
        cyl(0, -0.192, 0.135, 0.062, 0.30, opalescent, n=24)
        for i in range(8):
            a = tau * i / 8
            cyl(0.062 * cos(a), -0.192 + 0.062 * sin(a), 0.135, 0.0025, 0.3, brass, n=10)
        for h in [-0.003, 0.018, 0.254, 0.275]:
            ring(0, -0.192, h, 0.064, 0.004, brass)
        lathe(
            0,
            -0.192,
            0.272,
            [
                (0.069, 0),
                (0.072, 0.01),
                (0.061, 0.016),
                (0.042, 0.019),
                (0.018, 0.034),
                (0.012, 0.036),
                (0.008, 0.049),
                (0, 0.058),
            ],
            brass,
        )
        for p in [(0.095, -0.18, 0.15), (-0.095, -0.18, 0.15)]:
            light(p, 3.3, "ffbd71", 0.07)
        light((0, -0.30, 0.08), 7, "ffbf7c", 0.10)
        light((0, -0.164, 0.35), 3.5, "ffcf8e", 0.10)


def wainscot(x, w, wood=wood, ebony=ebony, flame=flame):
    box(x, 3.17, 0.49, w, 0.06, 0.98, wood)
    count = round(w / 0.57)
    for i in range(count):
        u = x - w / 2 + (i + 0.5) * w / count
        trim(u, 3.124, 0.54, w / count - 0.045, 0.69, 0.025, 0.035, ebony)
        trim(u, 3.101, 0.54, w / count - 0.065, 0.667, 0.013, 0.014, wood)
        box(u, 3.132, 0.54, w / count - 0.139, 0.03, 0.59, wood, 0.014)
    for z, d, h, m in [
        (0.055, 0.18, 0.11, ebony),
        (0.123, 0.13, 0.033, wood),
        (0.147, 0.105, 0.025, wood),
        (0.926, 0.114, 0.03, ebony),
        (0.96, 0.13, 0.054, wood),
        (0.995, 0.178, 0.028, flame),
        (0.944, 0.14, 0.005, brass),
    ]:
        box(x, 3.2 - d / 2, z, w, d, h, m, 0.004)


def parquet_floor():
    """Fumed-oak herringbone inside a banded border of straight boards."""
    from wooden import panel_dark, parquet, parquet_dark, parquet_pale

    dice = Random(41)
    # Dark solid subfloor, seen only in the joints. It lies just under the
    # blocks: a deep joint is a black line that breaks into dots far off.
    box(0, 0, -0.0508, 6.5, 6.5, 0.1, panel_dark, 0)
    finishes = [parquet, parquet, parquet, parquet_dark, parquet_pale]
    inner = 2.86
    for k in range(4):
        with group(rot=(0, 0, k * pi / 2)):
            box(0, inner + 0.006, -0.0031, 2 * inner + 0.012 * (1 + k % 2), 0.0115, 0.006, ebony, 0)
            for row, width in enumerate((0.105, 0.105, 0.115)):
                y = inner + 0.0135 + sum((0.105, 0.105, 0.115)[:row]) + width / 2
                x = -y + width / 2 * (1 if k % 2 else -1)
                stop = y - width / 2 * (1 if k % 2 else -1)
                while x < stop - 0.01:
                    end = min(stop, x + dice.uniform(0.8, 1.7))
                    if stop - end < 0.3:
                        end = stop
                    box((x + end) / 2, y, -0.003, end - x - 0.0012, width - 0.0012, 0.006, dice.choice(finishes), 0)
                    x = end
    # Blocks at 45 degrees; the border trims the ones that cross it.
    long, wide = 0.36, 0.09
    blocks = []
    for i in range(-96, 97):
        for j in range(-8, 9):
            # One block lies along the row, the next stands across its end.
            x0, y0 = i * wide + 2 * long * j, i * wide
            blocks += [(x0, y0, long, wide), (x0 + long, y0 + wide - long, wide, long)]
    c = 2**-0.5
    gap = 0.0006
    for x0, y0, w, h in blocks:
        corners = [
            (x0 + gap, y0 + gap),
            (x0 + w - gap, y0 + gap),
            (x0 + w - gap, y0 + h - gap),
            (x0 + gap, y0 + h - gap),
        ]
        pts = [((x - y) * c, (x + y) * c) for x, y in corners]
        if min(abs(x) for x, _ in pts) > inner or min(abs(y) for _, y in pts) > inner:
            continue
        if all(abs(x) < 1.46 and -2.36 < y < 1.86 for x, y in pts):
            continue  # under the rug
        # Texture along the length of the block, before it is trimmed.
        u0, v0 = dice.uniform(0.508, 0.78), dice.uniform(0.01, 0.42)
        lengthwise = w > h
        uv = [
            (u0 + 0.6 * ((x - x0) if lengthwise else (y - y0)), v0 + 0.72 * ((y - y0) if lengthwise else (x - x0)))
            for x, y in corners
        ]
        shape = [(*p, *t) for p, t in zip(pts, uv)]
        for axis in (0, 1):
            for sign in (1, -1):
                clipped = []
                for q, r in zip(shape, [*shape[1:], shape[0]]):
                    dq, dr = inner - sign * q[axis], inner - sign * r[axis]
                    if dq >= 0:
                        clipped.append(q)
                    if dq * dr < 0:
                        t = dq / (dq - dr)
                        clipped.append(tuple(m + (o - m) * t for m, o in zip(q, r)))
                shape = clipped
                if not shape:
                    break
            if not shape:
                break
        if len(shape) < 3:
            continue
        mesh(
            "Parquet",
            [(x, y, 0.0) for x, y, *_ in shape],
            [tuple(range(len(shape)))],
            dice.choice(finishes),
            uv=[(u, v) for *_, u, v in shape],
        )


def shell():
    from wooden import panel, panel_dark

    # The joinery is oak, to stand apart from the walnut bookcases.
    wood, ebony = panel, panel_dark
    stripe = material("Teal grasscloth stripe", "17322f", 0.6)
    parquet_floor()
    with group((0, -0.25, 0), rot=(0, 0, 0.012)):
        box(0, 0, 0.004, 3.13, 4.4, 0.008, hide)
        plane((0, 0, 0.0085), 4.4, 3.13, atlas, artUV["carpet"], (0, 0, pi / 2))
        for side in [-1, 1]:
            for i in range(200):
                x = -1.55 + i * 0.0156
                box(
                    x,
                    side * 2.22,
                    0.004,
                    0.009,
                    R(0.038, 0.062),
                    0.004,
                    paper,
                    0.001,
                    (0, 0, R(-0.10, 0.10)),
                )
    box(0, 0, CEILING + 0.05, 6.55, 6.55, 0.1, plaster)
    # Coffers and stepped crown mouldings.
    for a in [-2.2, -1.1, 0, 1.1, 2.2]:
        for axis in range(2):
            with group((0, 0, -axis * 0.00065), rot=(0, 0, axis * pi / 2)):
                box(a, 0, 3.40, 0.135, 6.3, 0.08, wood, 0.01)
                box(a, 0, 3.362, 0.094, 6.3, 0.036, ebony, 0.006)
                for s in [-0.083, 0.083]:
                    box(a + s, 0, 3.416, 0.04, 6.3, 0.055, wood, 0.005)
                    box(a + s, 0, 3.387, 0.014, 6.3, 0.009, brass)
    # Layered suspended opal bowl.
    lathe(
        0,
        0,
        2.73,
        [(0, 0), (0.11, 0.024), (0.218, 0.076), (0.32, 0.136), (0.374, 0.19), (0.396, 0.236)],
        opalescent,
        n=80,
    )
    lathe(
        0,
        0,
        2.954,
        [
            (0.39, 0),
            (0.414, 0.005),
            (0.424, 0.028),
            (0.402, 0.035),
            (0.401, 0.069),
            (0.411, 0.072),
            (0.407, 0.086),
            (0.354, 0.087),
        ],
        brass,
        n=80,
    )
    lathe(
        0,
        0,
        2.65,
        [(0, 0), (0.024, 0.023), (0.017, 0.041), (0.033, 0.06), (0.073, 0.073), (0.104, 0.093)],
        brass,
    )
    cyl(0, 0, 3.18, 0.025, 0.38, brass)
    cyl(0, 0, 3.33, 0.24, 0.09, bronze, n=64)
    for i in range(8):
        a = tau * i / 8
        bar((0.4 * cos(a), 0.4 * sin(a), 3.026), (0.181 * cos(a), 0.181 * sin(a), 3.303), 0.006, brass)
        tube(
            [
                (r * cos(a), r * sin(a), z)
                for r, z in [
                    (0, 2.72),
                    (0.1, 2.746),
                    (0.218, 2.8),
                    (0.32, 2.86),
                    (0.38, 2.914),
                    (0.41, 2.975),
                ]
            ],
            0.006,
            brass,
            bezier=True,
        )
    light((0, 0, 2.685), 37, "ffdbac", 1.08, (0, 0, 0))
    for i in range(4):
        with group(rot=(0, 0, -i * pi / 2)):
            opening = [1.4, 0, 0.68, 0][i]
            if opening:
                for side in [-1, 1]:
                    mid = side * (3.2 + opening) / 2
                    box(mid, 3.25, 1.75, 3.2 - opening, 0.10, 3.50, wallpaper)
                    wainscot(mid, 3.2 - opening, panel, panel_dark, panel)
                if i == 0:
                    wainscot(0, 2.8, panel, panel_dark, panel)
                box(0, 3.25, 3.21, opening * 2, 0.1, 0.52, wallpaper)
            else:
                box(0, 3.25, 1.75, 6.4, 0.10, 3.5, wallpaper)
                wainscot(0, 6.4, panel, panel_dark, panel)
            for j in range(49):
                x = -3 + j * 0.125
                if abs(x) < opening + 0.02:
                    continue
                # Fine silk stripes between the timber pilasters. They are left
                # out of the shadows: a 4 mm bead would darken a whole texel.
                with item("stripes"):
                    box(x, 3.1995, 2.03, 0.0045, 0.0026, 2.06, stripe, 0)
            for side in (-1, 1):
                box(side * 3.1, 3.105, 1.69, 0.175, 0.172, 3.38, wood, 0.01)
                box(side * 2.982, 3.11, 1.69, 0.067, 0.12, 3.38, ebony, 0.005)
            for z, d, h, m in [
                (3.325, 0.4, 0.18, wood),
                (3.215, 0.28, 0.068, ebony),
                (3.153, 0.206, 0.08, wood),
                (3.096, 0.118, 0.06, wood),
                (3.038, 0.1, 0.065, ebony),
                (3.016, 0.13, 0.012, brass),
                (3.24, 0.31, 0.012, brass),
                (3.32, 0.458, 0.062, ebony),
                (3.385, 0.558, 0.056, wood),
            ]:
                box(0, 3.2 - d / 2, z, 6.4, d, h, m, 0.005)
            for j in range(-31, 32):
                box(j * 0.097, 3.061, 3.16, 0.053, 0.06, 0.082, wood, 0.004)


threads = Random(1905)
bullion = material("Bullion braided", "8f6c34", 0.62, coat=0.12)


def tassel(x, y, z):
    """A cord tassel hanging from (x, y, z): a covered bead, a bound neck and a
    skirt of loose threads, no two of a length."""
    ball(x, y, z - 0.016, 0.0165, 0.0165, 0.0175, bullion, n=20)
    for k in range(3):
        ring(x, y, z - 0.037 - 0.0045 * k, 0.0105, 0.0032, bullion, n=20)
    lathe(x, y, z - 0.142, [(0.0215, 0.0), (0.0165, 0.045), (0.009, 0.1)], bullion, 20)
    for row, (count, top, foot) in enumerate(((30, 0.0105, 0.0265), (18, 0.008, 0.017))):
        for i in range(count):
            a = tau * (i + 0.5 * row) / count + threads.uniform(-0.05, 0.05)
            r = foot + threads.uniform(-0.003, 0.003)
            end = z - 0.152 - threads.uniform(0, 0.016)
            mid = 0.45 * top + 0.62 * r
            tube([(x + top * cos(a), y + top * sin(a), z - 0.045), (x + mid * cos(a), y + mid * sin(a), z - 0.092),
                  (x + r * cos(a), y + r * sin(a), end)], 0.0021, bullion)


def laid_cord(points, r, m):
    """Three strands twisted into one cord along a smooth line of points."""
    path = []
    ends = [points[0], *points, points[-1]]
    for a, b, c, d in zip(ends, ends[1:], ends[2:], ends[3:]):
        for k in range(24):
            t = k / 24
            path.append(Vector([0.5 * (2 * q + (s - p) * t + (2 * p - 5 * q + 4 * s - u) * t * t + (3 * q - p - 3 * s + u) * t**3)
                                for p, q, s, u in zip(a, b, c, d)]))
    path.append(Vector(points[-1]))
    strands = [[], [], []]
    side, turn = Vector((0.31, 0.17, 0.93)), 0.0
    for k, p in enumerate(path):
        along = (path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]).normalized()
        side = (side - along * side.dot(along)).normalized()
        other = along.cross(side)
        if k:
            turn += (p - path[k - 1]).length / r * 0.95
        for i in range(3):
            a = turn + i * tau / 3
            strands[i].append(tuple(p + (side * cos(a) + other * sin(a)) * r * 0.5))
    for line in strands:
        tube(line, r * 0.55, m)


def curtain(side):
    # Velvet gathers interpolate between a broad top, a tied waist and the hem.
    # The heading is sewn into pleats and hung from rings on the pole.
    verts = []
    faces = []
    rows, cols = 48, 92
    for j in range(rows + 1):
        t = j / rows
        pinch = abs(t - 0.4)
        w = 0.149 + 0.437 * (min(1, pinch * 1.89) ** 0.66)
        for i in range(cols + 1):
            u = i / cols
            x = side * (1.455 - u * w)
            head = max(0, (t - 0.9) / 0.1)
            y = (
                2.92
                + (0.036 + 0.019 * pinch) * (1 - 0.45 * head) * sin(u * tau * 5.2 + 0.6 * sin(5 * t) + 0.3 * u)
                + 0.009 * sin(u * 61 + 3 * t) * (1 - head)
            )
            z = 0.085 + 2.937 * t - 0.082 * max(0, (t - 0.5) / 0.5) ** 1.4 + 0.018 * sin(29 * u) * (1 - t) ** 8
            verts.append((x, y, z))
            if i * j:
                k = j * (cols + 1) + i
                faces.append((k - cols - 2, k - cols - 1, k, k - 1))
    mesh("Velvet drape", verts, [tuple(reversed(f)) for f in faces] if side > 0 else faces, silk, True)
    for i in [cols - 4, cols - 1]:
        tube([(v[0], v[1] - 0.005, v[2]) for v in verts[i :: cols + 1]], 0.004, aged)
    # A stitched band along the heading, and a ring and hook to each pleat.
    top = verts[-cols - 1 :]
    for drop in (0.012, 0.074):
        tube([(x, y - 0.0025, z - drop) for x, y, z in top[::2]], 0.0016, bullion)
    for k in range(8):
        x, y, z = top[round((k + 0.5) / 8 * cols)]
        ring(x, 2.92, 2.9835, 0.0335, 0.0042, brass, (0, pi / 2, 0), n=28)
        tube([(x, 2.92, 2.951), (x, 2.9 + 0.3 * (y - 2.92), 2.936), (x, y - 0.004, z - 0.03)], 0.0022, brass)
    # The cords come back to a brass hook on the wall, whipped where they meet.
    cyl(side * 1.525, 3.193, 1.352, 0.027, 0.014, brass, front, n=28)
    cyl(side * 1.525, 3.07, 1.352, 0.0065, 0.24, brass, front, n=14)
    ball(side * 1.525, 2.948, 1.352, 0.0155, 0.013, 0.0155, brass)
    ring(side * 1.525, 2.978, 1.35, 0.021, 0.0085, brass, front)
    cyl(side * 1.512, 2.96, 1.342, 0.0235, 0.03, aged, (0, pi / 2, 0), n=20)
    for dz in [0, 0.02, 0.04]:
        laid_cord(
            [
                (side * 1.516, 2.962, 1.326 + dz * 0.75),
                (side * 1.468, 2.868, 1.275 + dz * 0.9),
                (side * 1.4, 2.826, 1.24 + dz),
                (side * 1.332, 2.828, 1.234 + dz),
                (side * 1.29, 2.862, 1.243 + dz),
                (side * 1.28, 2.925, 1.255 + dz),
                (side * 1.295, 2.992, 1.27 + dz),
            ],
            0.0105,
            bullion,
        )
    laid_cord([(side * 1.326, 2.83, 1.245), (side * 1.288, 2.812, 1.15), (side * 1.29, 2.818, 1.07), (side * 1.295, 2.83, 1.0)], 0.0058, bullion)
    with up_close():
        tassel(side * 1.295, 2.83, 1.01)


def window():
    # Modelled against the +Y wall; this group puts the wall foot at the origin.
    with group((0, -WALL, 0)):
        # A separate backplate sits behind the reflecting glazing and real mullions.
        thames = print_mat("Thames at night", "thames.png", bright=1.78)
        shader(thames).inputs["Emission Strength"].default_value = 1.86
        bs = shader(thames)
        tint = node(thames, "MixRGB", blend_type="MULTIPLY")
        tint.inputs[0].default_value = 1
        tint.inputs[2].default_value = (0.58, 0.82, 1.12, 1)
        wire(thames, bs.inputs["Emission Color"].links[0].from_socket, tint.inputs[1])
        wire(thames, tint.outputs[0], bs.inputs["Emission Color"])
        if studio.portable:
            # The game works the view out from the line of sight. It stands
            # this further off and larger (archiveModel.js), so that no edge
            # of it shows through the opening.
            plane((0, 3.19, 1.962), 2.76, 2.0, thames)
        else:
            # The picture shows Tower Bridge, miles upstream of these docks, on
            # its right-hand side. Until thames_wide.webp comes, crop it out,
            # with the far bank at eye level.
            far = plane((-0.26, 4.16, 2.14), 4.05, 2.78, thames)
            for point in far.data.uv_layers.active.data:
                u, v = point.uv
                point.uv = (u * 0.71, 0.246 + v * 0.71)
        glass = material("Glazing", "e7efef", 0.115)
        bs = shader(glass)
        bs.inputs["Transmission Weight"].default_value = 1
        bs.inputs["IOR"].default_value = 1.43
        glass.surface_render_method = "DITHERED"
        # A thin reflection layer without multiple refractive interfaces.
        out = glass.node_tree.nodes.get("Material Output")
        combine = node(glass, "MixShader")
        combine.inputs[0].default_value = 0.036
        wire(glass, node(glass, "BsdfTransparent").outputs[0], combine.inputs[1])
        reflection = node(glass, "BsdfAnisotropic")
        reflection.inputs["Roughness"].default_value = 0.113
        wire(glass, reflection.outputs[0], combine.inputs[2])
        wire(glass, combine.outputs[0], out.inputs[0])
        plane((0, 3.168, 1.985), 2.78, 2.0, glass)
        # The lining runs right through the wall, past the glass.
        trim(0, 3.163, 1.962, 2.85, 2.089, 0.081, 0.286, wood)
        trim(0, 3, 1.962, 2.895, 2.126, 0.029, 0.047, ebony)
        for x in [-0.52, 0.52]:
            box(x, 3.115, 1.986, 0.047, 0.119, 1.994, ebony)
            box(x, 3.054, 1.986, 0.026, 0.022, 1.994, wood)
        for z in [1.198, 2.32]:
            box(0, 3.10, z, 2.72, 0.097, 0.046, ebony)
            box(0, 3.049, z, 2.72, 0.018, 0.019, wood)
        # The board is let in between the curtains, not through them.
        box(0, 3, 0.98, 2.32, 0.41, 0.064, flame, 0.012)
        box(0, 3, 0.931, 2.25, 0.35, 0.043, wood, 0.009)
        cyl(0, 2.92, 3, 0.022, 3.06, brass, (0, pi / 2, 0))
        for side in (-1, 1):
            ball(side * 1.545, 2.92, 3, 0.036, 0.033, 0.033, brass)
            ring(side * 1.522, 2.92, 3, 0.026, 0.006, aged, (0, pi / 2, 0))
        for side in (-1, 1):
            curtain(side)
            with up_close():
                sconce(side * 1.63, 2.03, ON_WALL)
        light((0, 3.029, 2.05), 87, "83bcff", 2.16, (0.1, -0.8, 0.88), 1.92)
        light((0.8, 3.02, 2.712), 30, "9bcfff", 0.36, (-1.98, -2, 0.11))


bindings = [
    material("Leather " + c, c, 0.47, speckle=30, micro=390)
    for c in [
        "572823",
        "1a342c",
        "6f4322",
        "463328",
        "202531",
        "261c18",
        "592926",
        "284440",
        "723326",
        "5c492d",
    ]
]
titles = [
    "ATLAS",
    "PILOT",
    "TIDES",
    "1917",
    "LEDGER",
    "THE SEA",
    "PORTS",
    "LONDON",
    "1914",
    "LOG",
    "1922",
    "WEST",
    "VOL. III",
    "OCEAN",
    "EAST",
    "SHIPS",
]


def spine_patch(r, z0, z1, reach, m, n=10):
    """A strip pasted round a book's back, `reach` radians either side."""
    pts, faces = [], []
    for i in range(n + 1):
        a = reach * (2 * i / n - 1)
        pts += [(r * sin(a), 0.002 - r * cos(a), z0), (r * sin(a), 0.002 - r * cos(a), z1)]
        if i:
            k = 2 * i
            faces.append((k - 2, k, k + 1, k - 1))
    return mesh(m.name, pts, faces, m, True)


def curl(o, r, y):
    """Lay flat type or a flat ornament round a book's back."""
    flat = studio.transform.inverted() @ o.matrix_world
    geo = data.meshes.new_from_object(o)
    for v in geo.vertices:
        p = flat @ v.co
        a = p.x / r
        v.co = (r * sin(a), y - r * cos(a), p.z)
    name = o.name
    data.objects.remove(o)
    return obj(name, geo, (0, 0, 0))


def volume(w, d, h, m, title=None):
    # Origin at the foot of the spine, with the page block extending away.
    box(0, d * 0.51, h * 0.5, w - 0.006, d - 0.015, h - 0.008, paper, 0.002)
    for side in (-1, 1):
        box(side * (w - 0.004) * 0.5, d * 0.5, h * 0.5, 0.004, d, h, m, 0.001)
    cyl(0, 0.002, h / 2, w / 2, h, m, n=16)
    for a in [0.075, 0.14, 0.70, 0.86, 0.917]:
        r = w / 2 + 0.0009
        cyl(0, 0.002, h * a, r, 0.0035, m if a == 0.14 or a == 0.86 else leaf, n=16)
    # A leather label pasted round the spine between gilt rules. The title is
    # tooled on it only where it can be set large enough to read.
    rng.randrange(8)  # Keeps the draws, and so the rest of the set, in order.
    size = min(h * 0.052, w * 0.98 / (0.62 * len(title))) if title else 0
    label = title if size > 0.0098 else None
    if label or w > 0.05:
        spine_patch(w / 2 + 0.0008, h * 0.735, h * 0.825, 1.12, ebony)
        for z in (0.742, 0.818):
            spine_patch(w / 2 + 0.0012, h * z - 0.0009, h * z + 0.0009, 1.12, leaf)
    if label:
        curl(text(label, 0, 0, h * 0.779, size, leaf, "Serif-Bold", depth=0.0001), w / 2 + 0.0013, 0.002)
    if w > 0.041:
        curl(box(0, 0, h * 0.37, 0.0125, 0.001, 0.0125, leaf, 0, (0, pi / 4, 0)), w / 2 + 0.0008, 0.002)


# The live shader draws the cut leaves on this one (archiveModel.js, grainOf).
leaves = material("Page edges", "cdb68a", 0.7, speckle=24, micro=550)


def corner(sx, y, z0, z1, leg, m):
    """Triangular leather corner over the fore-edge corner of a board."""
    x = sx * 0.0005
    a, b, c = (x, y, 0), (x - sx * leg, y, 0), (x, y + leg, 0)
    if sx < 0:
        b, c = c, b
    # Bottom face clockwise from above, top anticlockwise, then the sides.
    verts = [(*p[:2], z0) for p in (a, b, c)] + [(*p[:2], z1) for p in (a, b, c)]
    faces = [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    return mesh("Corner", verts, faces, m)


def ledger_book(w, d, h, m):
    """A bound ledger lying flat: spine toward +y, fore-edge toward -y.

    Boards overhang the text block, the quarter-leather spine is rounded
    with raised bands, and leather corners guard the fore-edge.
    """
    board = min(0.0036, h * 0.075)
    square = 0.0032
    joint = d / 2 - 0.005
    # Text block, softened at the edges and set back from the boards.
    block_d = joint - (-d / 2 + square)
    box(0, (joint - d / 2 + square) / 2, h / 2, w - 2 * square, block_d, h - 2 * board + 0.0006, leaves, 0.0016)
    for z in (board / 2, h - board / 2):
        box(0, (joint - d / 2) / 2, z, w, joint + d / 2, board, m, 0.0011)
        for sx in (-1, 1):
            with group((sx * w / 2, -d / 2, 0)):
                corner(sx, -0.0005, z - board / 2 - 0.0003, z + board / 2 + 0.0004, 0.034, hide)
    # Rounded back: a cylinder along the spine, flattened so it bulges
    # about 7 mm beyond the joint.
    r = h / 2
    bulge = min(1.0, 0.0072 / r)
    with group((0, joint - 0.0012, h / 2), scale=(1, bulge, 1)):
        cyl(0, 0, 0, r, w + 0.0012, hide, rot=(0, pi / 2, 0), n=36)
        for sx in (-1, 1):
            for t in (0.034, 0.052):
                cyl(sx * (w / 2 - t), 0, 0, r * 1.045, 0.0048, hide, rot=(0, pi / 2, 0), n=36)


def ledgers(x, y, z, n, scale=1):
    # The random draws keep their order so the rest of the set is unchanged.
    with group((x, y, z), scale=(scale, scale, scale)), up_close():
        level = 0
        for i in range(n):
            w = R(0.27, 0.35)
            d = R(0.195, 0.235)
            h = R(0.042, 0.065)
            m = rng.choice(bindings)
            with group((R(-0.017, 0.017), R(-0.023, 0.023), level), rot=(0, 0, R(-0.14, 0.14))):
                ledger_book(w, d, h, m)
            level += h
    return level * scale


def model_ship(plate="S.S.    ARGOSY"):
    """Clinker hull, stays, curved sails and the carved foot of the Argosy."""
    box(0, 0, 0.012, 0.51, 0.139, 0.024, ebony, 0.005)
    box(0, 0, 0.025, 0.48, 0.128, 0.004, brass)
    box(0, -0.071, 0.014, 0.176, 0.006, 0.021, aged)
    text(plate, 0, -0.075, 0.014, 0.019, linen, "Serif-Bold", spacing=1.13)
    for x in [-0.17, 0.154]:
        cyl(x, 0, 0.043, 0.008, 0.042, brass)
        cyl(x, 0, 0.03, 0.015, 0.004, aged)
    ribs = [
        (-0.295, 0.027, 0.115),
        (-0.256, 0.054, 0.104),
        (-0.166, 0.067, 0.097),
        (-0.028, 0.072, 0.096),
        (0.125, 0.066, 0.097),
        (0.237, 0.04, 0.105),
        (0.318, 0.002, 0.126),
    ]
    for side in [-1, 1]:
        for j in range(4):
            verts = []
            for x, w, h in ribs:
                for f in [j / 4, (j + 1) / 4]:
                    z = 0.041 + 0.275 * max(0, abs(x) - 0.18)
                    verts.append((x, side * w * (0.32 + 0.68 * sin(f * 1.57)), z + f * (h - z)))
            mesh(
                "Plank",
                verts,
                [(k, k + 1, k + 3, k + 2) for k in range(0, len(verts) - 2, 2)],
                hide if j < 3 else ebony,
                True,
            )
            if j in (2, 3):
                tube(verts[1::2], 0.00176, leaf)
        for j in range(11):
            x = -0.206 + j * 0.041
            w = 0.071 - 0.57 * max(0, abs(x) - 0.068) ** 2
            cyl(x, side * w, 0.088, 0.0047, 0.004, aged, front)
            cyl(x, side * (w + 0.0025), 0.088, 0.0032, 0.002, ink, front)
    for j in range(len(ribs) - 1):
        x, w, h = ribs[j]
        a, b, c = ribs[j + 1]
        mesh("Deck", [(x, -w, h), (a, -b, c), (a, b, c), (x, w, h)], [(0, 1, 2, 3)], hide)
    box(-0.244, 0, 0.11, 0.076, 0.084, 0.022, hide, 0.002)
    box(-0.244, 0, 0.122, 0.084, 0.087, 0.004, aged)
    bar((0.232, -0.002, 0.101), (0.394, -0.002, 0.152), 0.003, oak)
    masts = [(-0.18, 0.269), (-0.028, 0.323), (0.14, 0.294)]
    tube([(-0.296, 0, 0.117), *((x, 0, h - 0.004) for x, h in masts), (0.394, 0, 0.152)], 0.00078, ink)
    for x, h in masts:
        bar((x, 0, 0.092), (x, 0, h), 0.0032, hide)
        for side in [-1, 1]:
            bar((x, 0, h - 0.019), (x + side * 0.071, -0.058, 0.099), 0.0007, aged)
            bar((x, 0, h - 0.081), (x + side * 0.05, -0.058, 0.099), 0.00066, aged)
        for j in range(3):
            w = 0.073 - 0.01 * j
            z0 = 0.118 + j * (h - 0.128) / 3
            z1 = z0 + (h - 0.159) / 3
            bar((x - w - 0.009, -0.009, z1), (x + w + 0.009, -0.009, z1), 0.0021, oak)
            rows, cols = 5, 6
            verts = []
            for row in range(rows + 1):
                t = row / rows
                for col in range(cols + 1):
                    u = col / cols * 2 - 1
                    verts.append(
                        (
                            x + w * u * (1 - 0.14 * t) + 0.008 * (1 - t),
                            -0.011 - 0.016 * sin(pi * t) * (1 - u * u) - 0.018 * (1 - t) - 0.017 * u,
                            z0 + t * (z1 - z0) + 0.006 * (1 - t) * (1 - u * u),
                        )
                    )
            faces = []
            for row in range(rows):
                for col in range(cols):
                    a = row * (cols + 1) + col
                    faces.append((a, a + 1, a + cols + 2, a + cols + 1))
            mesh("Canvas", verts, faces, linen, True)
            tube(verts[: cols + 1], 0.0008, aged)
    mesh(
        "Jib",
        [(0.158, -0.013, 0.273), (0.211, -0.034, 0.126), (0.349, -0.017, 0.139)],
        [(0, 1, 2)],
        linen,
    )
    mesh("Pennant", [(-0.029, 0, 0.323), (-0.03, 0, 0.301), (-0.123, 0, 0.319)], [(0, 1, 2)], hide)


def steamship(plate="S.S.  ARGOSY"):
    """Builder's model of the company steamer: raised forecastle, bridge and
    poop, one funnel, two masts with their derricks. Bow toward +X."""
    from wooden import GOUDY, mahogany_dark, varnish

    hull = material("Model hull lacquer", "15171a", 0.3, coat=0.35)
    boot = material("Model boot lacquer", "6d2219", 0.4, coat=0.2)
    white = material("Model ivory", "ece4d0", 0.4, coat=0.2)
    buff = material("Model funnel lacquer", "b8863c", 0.4, coat=0.25)
    glassy = material("Model ports lacquer", "24323a", 0.12, coat=0.5)
    box(0, 0, 0.012, 0.7, 0.139, 0.024, mahogany_dark, 0.005)
    box(0, 0, 0.0255, 0.67, 0.115, 0.003, mahogany_dark, 0.001)
    box(0, -0.0705, 0.013, 0.176, 0.003, 0.019, brass, 0.0005)
    text(plate, 0, -0.0726, 0.0125, 0.0165, ink, GOUDY, spacing=1.08)
    for x in (-0.17, 0.17):
        lathe(x, 0, 0.026, [(0.014, 0), (0.014, 0.003), (0.0055, 0.008), (0.005, 0.02), (0.01, 0.026)], brass, 20)

    def section(x):
        """Half breadth at the deck, keel height, sheer height."""
        t = x / 0.33
        w = 0.0425 * max(0, 1 - abs(t) ** (3.4 if t > 0 else 4.2)) ** 0.62
        sheer = 0.112 + 0.016 * t * t + 0.004 * t
        return max(w, 0.0008), 0.05, sheer

    xs = [-0.33 + 0.66 * k / 48 for k in range(49)]
    levels = [0, 0.1, 0.3, 0.42, 0.7, 1.0]
    for side in (-1, 1):
        pts = []
        for x in xs:
            w, keel, top = section(x)
            fine = 0.35 + 0.65 * max(0, 1 - abs(x / 0.33) ** 2.2)
            for f in levels:
                b = w * (min(1, (f / 0.3) ** 0.5) * (fine + (1 - fine) * f) if f else 0.06)
                rake = (0.012 * f if x > 0.3 else -0.014 * f if x < -0.3 else 0)
                pts.append((x + rake, side * b, keel + f * (top - keel)))
        n = len(levels)
        for low, high, m in ((0, 3, boot), (3, 5, hull)):
            faces = []
            for k in range(len(xs) - 1):
                for f in range(low, high):
                    q = k * n + f
                    quad = (q, q + n, q + n + 1, q + 1)
                    faces.append(quad if side < 0 else tuple(reversed(quad)))
            mesh("Model hull", pts, faces, m, True)
        tube([(p[0], p[1] * 1.01, p[2] - 0.0045) for p in pts[n - 1 :: n]], 0.0007, white)
        for k in range(17):
            x = -0.24 + 0.03 * k
            w, keel, top = section(x)
            cyl(x, side * (w * 0.995), top - 0.013, 0.0019, 0.0016, brass, front, n=10)
    deck = []
    for x in xs:
        w, _, top = section(x)
        deck += [(x, -w * 0.97, top - 0.002), (x, w * 0.97, top - 0.002)]
    mesh("Model deck", deck, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(len(xs) - 1)], varnish,
         uv=[(0.52 + 0.6 * (x + 0.35), 0.2 + y) for x, y, _ in deck])

    def house(x0, x1, w, z, h, m=white, top=None):
        """A deckhouse with an overhanging varnished roof and its windows."""
        box((x0 + x1) / 2, 0, z + h / 2, x1 - x0, w, h, m, 0.0012)
        box((x0 + x1) / 2, 0, z + h + 0.0008, x1 - x0 + 0.006, w + 0.007, 0.0018, top or varnish, 0.0004)
        count = int((x1 - x0) / 0.0085)
        for k in range(count):
            x = x0 + (k + 0.5) * (x1 - x0) / count
            for side in (-1, 1):
                box(x, side * (w / 2 + 0.0003), z + h * 0.58, 0.0036, 0.0008, h * 0.34, glassy, 0)

    def rails(x0, x1, z, half=None):
        for side in (-1, 1):
            run = [x0 + (x1 - x0) * k / 12 for k in range(13)]
            line = [(x, side * (half or section(x)[0] * 0.96)) for x in run]
            for lift in (0.0045, 0.0085):
                tube([(x, y, z(x) + lift) for x, y in line], 0.00032, brass)
            for x, y in line:
                bar((x, y, z(x) - 0.002), (x, y, z(x) + 0.0086), 0.0004, brass, 6)

    sheer = lambda x: section(x)[2]
    # Raised ends, then the bridge island with the engine casing.
    for x0, x1 in ((0.235, 0.318), (-0.318, -0.25)):
        run = [x0 + (x1 - x0) * k / 8 for k in range(9)]
        pts = []
        for x in run:
            w, _, top = section(x)
            pts += [(x, -w, top - 0.003), (x, -w, top + 0.011), (x, w, top + 0.011), (x, w, top - 0.003)]
        faces = []
        for k in range(8):
            q = 4 * k
            faces += [(q, q + 4, q + 5, q + 1), (q + 1, q + 5, q + 6, q + 2), (q + 2, q + 6, q + 7, q + 3)]
        faces += [(0, 1, 2, 3), (35, 34, 33, 32)]
        mesh("Raised deck", pts, faces, hull)
        rails(x0 + 0.004, x1 - 0.01, lambda x: sheer(x) + 0.011)
    house(-0.03, 0.082, 0.066, 0.111, 0.015)
    house(-0.022, 0.074, 0.054, 0.1275, 0.014)
    house(0.036, 0.07, 0.05, 0.143, 0.0125)
    box(0.053, 0, 0.1575, 0.03, 0.076, 0.0016, varnish, 0.0004)
    house(-0.082, -0.045, 0.042, 0.111, 0.012)
    house(-0.296, -0.262, 0.032, 0.137, 0.01)
    rails(-0.028, 0.08, lambda x: 0.1285, 0.034)
    rails(0.034, 0.072, lambda x: 0.1582, 0.037)
    rails(0.09, 0.23, sheer)
    rails(-0.245, -0.09, sheer)
    # Funnel, raked, buff with a black top and brass steam pipes.
    with group((-0.002, 0, 0.142), rot=(0, -0.07, 0)):
        for z, h, m in ((0, 0.046, buff), (0.046, 0.017, hull)):
            lathe(0, 0, z, [(0.0135, 0), (0.0135, h)], m, 28)
        lathe(0, 0, 0.06, [(0.0135, 0.003), (0.0145, 0.003), (0.0145, 0.005), (0.0118, 0.005), (0.0118, 0), (0, 0)], hull, 28)
        ring(0, 0, 0.044, 0.0137, 0.0008, brass, n=28)
        for y in (-0.0135, 0.0135):
            bar((0.008, y, 0.0), (0.008, y, 0.062), 0.0011, brass, 8)
        for s in (-1, 1):
            for x in (-0.045, 0.04):
                bar((0, s * 0.013, 0.045), (x, s * 0.024, 0.002), 0.00028, aged, 5)
    # Ventilator cowls and boats in their davits.
    for x, y in ((-0.02, 0.019), (-0.02, -0.019), (0.022, 0.02), (0.022, -0.02), (-0.062, 0.012), (0.12, 0.014), (-0.12, 0.014)):
        z = 0.142 if -0.03 < x < 0.03 else 0.124 if x < 0 else 0.113
        cyl(x, y, z + 0.006, 0.0025, 0.014, white, n=12)
        ball(x + 0.0012, y, z + 0.0145, 0.0048, 0.0044, 0.0044, white, n=14)
        cyl(x + 0.0054, y, z + 0.0147, 0.0036, 0.0008, boot, (0, pi / 2, 0), n=14)
    for x in (-0.008, 0.02, 0.048 - 0.095):
        for s in (-1, 1):
            y, z = s * 0.033, 0.1495 if x > -0.03 else 0.13
            ball(x, y, z, 0.0125, 0.0042, 0.0045, white, n=16)
            box(x, y, z + 0.0026, 0.02, 0.0062, 0.0018, linen, 0.0004)
            for dx in (-0.009, 0.009):
                tube([(x + dx, y - s * 0.0045, z - 0.008), (x + dx, y - s * 0.0045, z + 0.006), (x + dx, y + s * 0.001, z + 0.0105), (x + dx, y + s * 0.0025, z + 0.005)], 0.00055, hull, bezier=True)
    # Hatches, winches, masts and derricks.
    for x in (0.115, 0.185, -0.115, -0.2):
        z = sheer(x)
        box(x, 0, z + 0.002, 0.036, 0.036, 0.007, white, 0.0006)
        box(x, 0, z + 0.0062, 0.034, 0.034, 0.0018, hide, 0.0008)
        for k in (-1, 0, 1):
            box(x + k * 0.011, 0, z + 0.0074, 0.0012, 0.035, 0.0006, varnish, 0)
    for x, top in ((0.15, 0.292), (-0.158, 0.284)):
        z = sheer(x)
        lathe(x, 0, z - 0.002, [(0.0034, 0), (0.0032, 0.09), (0.0016, top - z)], varnish, 14)
        for h in (0.1, 0.128):
            cyl(x, 0, z + h, 0.0052, 0.0022, brass, n=14)
        box(x, 0, z + 0.092, 0.003, 0.034, 0.0022, varnish, 0.0004)
        for d in (-1, 1):
            cyl(x + d * 0.013, 0, z + 0.004, 0.0045, 0.016, aged, front, n=12)
            for s in (-1, 1):
                foot, head = (x + d * 0.004, s * 0.008, z + 0.012), (x + d * 0.056, s * 0.011, z + 0.066)
                bar(foot, head, 0.0014, varnish, 8)
                bar(head, (x, s * 0.013, z + 0.092), 0.00028, aged, 5)
                bar(head, (x + d * 0.05, s * 0.006, z + 0.012), 0.00028, aged, 5)
        for s in (-1, 1):
            for dx in (-0.024, 0, 0.024):
                w, _, h = section(x + dx)
                bar((x, 0, z + 0.128), (x + dx, s * w * 0.95, h), 0.0003, ink, 5)
    tube([(0.322, 0, 0.142), (0.15, 0, 0.286), (-0.158, 0, 0.279), (-0.322, 0, 0.142)], 0.0003, ink)
    bar((0.315, 0, 0.137), (0.319, 0, 0.158), 0.0007, varnish, 8)
    bar((-0.318, 0, 0.137), (-0.324, 0, 0.162), 0.0007, varnish, 8)
    mesh("House flag", [(-0.324, 0, 0.161), (-0.322, 0, 0.149), (-0.343, 0.004, 0.147), (-0.345, 0.004, 0.159)], [(0, 1, 2, 3)], boot)
    # Rudder and screw.
    box(-0.336, 0, 0.066, 0.012, 0.002, 0.03, boot, 0.0005)
    for k in range(4):
        with group((-0.3275, 0, 0.062), rot=(k * pi / 2, 0, 0)):
            box(0, 0, 0.007, 0.0012, 0.006, 0.012, brass, 0.0004, (0, 0, 0.5))
    # Anchors.
    for s in (-1, 1):
        bar((0.296, s * 0.0135, 0.122), (0.29, s * 0.018, 0.108), 0.0011, iron, 6)


def case(x, w, logs=False, west=False, plaque="VOYAGE LOGS", ship=None, corner=(0.0, 0.0)):
    """A bookcase. `corner` is how many metres of its left and right ends stand
    in the corner of the room, inside the next case, where no books go."""
    with group((x, 2.786, 0)):
        box(0, 0.37, 1.525, w, 0.078, 3.05, ebony)
        box(0, 0.157, 0.339, w, 0.41, 0.66, wood)
        for shift in [-1, 1]:
            trim(shift * w * 0.236, -0.058, 0.335, w * 0.401, 0.47, 0.025, 0.04, ebony)
            box(shift * w * 0.236, -0.084, 0.335, w * 0.401 - 0.066, 0.04, 0.402, wood, 0.016)
            ball(shift * 0.067, -0.112, 0.504, 0.014, 0.026, 0.014, brass)
            x0 = shift * (w / 2 - 0.041)
            box(x0, 0.155, 1.52, 0.082, 0.46, 3.04, wood)
            box(x0, -0.092, 1.52, 0.102, 0.038, 2.88, flame, 0.006)
            for u in [-0.024, 0, 0.024]:
                box(x0 + u, -0.114, 1.59, 0.009, 0.009, 2.47, ebony)
            for t in [0.13, 0.68, 2.89]:
                box(x0, -0.104, t, 0.115, 0.059, 0.094, wood, 0.006)
                box(x0, -0.11, t + 0.039, 0.124, 0.073, 0.01, brass)
        for z, d, h, m in [
            (0.048, 0.51, 0.081, ebony),
            (0.69, 0.51, 0.047, wood),
            (2.964, 0.53, 0.063, wood),
            (3.028, 0.592, 0.074, ebony),
        ]:
            box(0, 0.136, z, w + 0.058, d, h, m, 0.007)
        for j in range(6):
            z = 0.72 + 0.373 * j
            box(0, 0.143, z - 0.021, w - 0.134, 0.438, 0.042, wood, 0.004)
            box(0, -0.081, z - 0.021, w - 0.129, 0.012, 0.006, brass)
            a = -w / 2 + 0.106
            limit = w / 2 - 0.103
            if (j == 0 and not logs) or j == 4 and logs:
                ledgers(0.108, 0.077, z, 4, 1.1)
                a = -0.47
                limit = -0.143
            elif j == 2 and not logs and not west:
                with item("ship"), group((0, 0.08, z)):
                    (ship or model_ship)()
                continue
            elif j % 3 == 0:
                a += 0.076
            count = 0
            while a < limit - 0.039:
                width = R(0.032, 0.077)
                if a + width >= limit:
                    break
                h = R(0.202, 0.316)
                m = rng.choice(bindings)
                title = rng.choice(titles) if rng.random() > 0.36 else None
                if logs and j == 2 and count in [3, 4, 5]:
                    title = ["1922", "1914", "1917"][count - 3]
                    m = bindings[[0, 1, 2][count - 3]]
                    width, h = 0.086, 0.32
                tilt = 0
                if count == 0 and j % 3 == 0 and (j != 0 or logs):
                    tilt = -0.264
                page = "logs" if logs and j == 2 else "books"
                buried = not corner[0] - w / 2 < a + width * 0.5 < w / 2 - corner[1]
                placed = set(data.objects) if buried else None
                with (
                    item(page),
                    group(
                        (a + width * 0.5, R(-0.019, 0.028), z + abs(tilt) * width * 0.5),
                        rot=(0, tilt, R(-0.03, 0.03)),
                    ),
                ):
                    volume(width, R(0.139, 0.24), h, m, title)
                if buried:
                    for o in set(data.objects) - placed:
                        data.objects.remove(o)
                a += width + 0.002
                count += 1
        if logs:
            box(0, -0.105, 1.418, 0.46, 0.024, 0.066, brass)
            box(0, -0.12, 1.418, 0.441, 0.007, 0.05, ebony)
            text(plaque, 0, -0.126, 1.418, 0.036, leaf, spacing=1.25)


def architecture():
    with item("architecture"):
        shell()
    with item("window"):
        with group((0, WALL, 0)):
            window()
    with item("cases"):
        case(-2.307, 1.16, True, corner=(0.28, 0))
        case(2.307, 1.16, ship=steamship)
    for s in [-1, 1]:
        light((s * 1.57, 1.63, 2.04), 13, "ffd89d", 0.65, (s * 2.3, 2.85, 1.45), 1.14)
