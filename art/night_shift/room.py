"""Architectural millwork, fittings, bookcases and window."""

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
    ebony,
    flame,
    front,
    group,
    hide,
    ink,
    item,
    lathe,
    leaf,
    light,
    linen,
    material,
    mesh,
    node,
    oak,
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
CEILING = 3.44
EYE = 1.32


def trim(x, y, z, w, h, b, d, m):
    """Four rails, outside dimensions w by h."""
    for side in [-1, 1]:
        box(x + side * (w - b) / 2, y, z, b, d, h, m, min(0.004, b * 0.25))
        box(x, y, z + side * (h - b) / 2, w - b * 2, d, b, m, min(0.004, b * 0.25))


def sconce(x, z):
    with group((x, 3.12, z)):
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


def wainscot(x, w):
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


def shell():
    # Dark solid subfloor under the separate parquet boards.
    box(0, 0, -0.045, 6.5, 6.5, 0.068, ebony)
    for col in range(-20, 20):
        x = (col + 0.5) * 0.16
        y = -3.2
        while y < 3.2:
            length = min(3.2 - y, R(0.85, 1.85))
            if length > 0.02:
                box(
                    x,
                    y + length / 2,
                    -0.006,
                    0.159,
                    length - 0.002,
                    0.012,
                    rng.choice([wood, oak, wood, flame]),
                    0.001,
                )
            y += length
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
                    wainscot(mid, 3.2 - opening)
                if i == 0:
                    wainscot(0, 2.8)
                box(0, 3.25, 3.21, opening * 2, 0.1, 0.52, wallpaper)
            else:
                box(0, 3.25, 1.75, 6.4, 0.10, 3.5, wallpaper)
                wainscot(0, 6.4)
            for j in range(49):
                x = -3 + j * 0.125
                if abs(x) < opening + 0.02:
                    continue
                # Fine silk stripes between the timber pilasters.
                box(x, 3.198, 2.03, 0.004, 0.003, 2.06, wallpaper, 0)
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


def curtain(side):
    # Velvet gathers interpolate between a broad top, a tied waist and the hem.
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
            y = (
                2.98
                + (0.036 + 0.019 * pinch) * sin(u * tau * 5.2 + 0.6 * sin(5 * t) + 0.3 * u)
                + 0.009 * sin(u * 61 + 3 * t)
            )
            z = 0.085 + 2.937 * t + 0.018 * sin(29 * u) * (1 - t) ** 8
            verts.append((x, y, z))
            if i * j:
                k = j * (cols + 1) + i
                faces.append((k - cols - 2, k - cols - 1, k, k - 1))
    mesh("Velvet drape", verts, [tuple(reversed(f)) for f in faces] if side > 0 else faces, silk, True)
    for i in [cols - 4, cols - 1]:
        tube([(v[0], v[1] - 0.005, v[2]) for v in verts[i :: cols + 1]], 0.004, aged)
    for dz in [0, 0.02, 0.04]:
        tube(
            [
                (side * 1.51, 2.992, 1.33 + dz),
                (side * 1.4, 2.886, 1.24 + dz),
                (side * 1.29, 2.92, 1.243 + dz),
                (side * 1.295, 3.052, 1.27 + dz),
            ],
            0.012,
            brass,
            bezier=True,
        )
    tube(
        [(side * 1.326, 2.89, 1.245), (side * 1.285, 2.87, 1.15), (side * 1.295, 2.89, 1.006)],
        0.006,
        brass,
        bezier=True,
    )
    lathe(
        side * 1.295,
        2.89,
        0.86,
        [(0.034, 0), (0.019, 0.087), (0.011, 0.099), (0.023, 0.117), (0.02, 0.14), (0, 0.155)],
        brass,
    )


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
        plane((-0.26, 4.16, 2.14), 4.05, 2.78, thames)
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
        trim(0, 3.125, 1.962, 2.85, 2.089, 0.081, 0.21, wood)
        trim(0, 3, 1.962, 2.895, 2.126, 0.029, 0.047, ebony)
        for x in [-0.52, 0.52]:
            box(x, 3.115, 1.986, 0.047, 0.119, 1.994, ebony)
            box(x, 3.054, 1.986, 0.026, 0.022, 1.994, wood)
        for z in [1.198, 2.32]:
            box(0, 3.10, z, 2.72, 0.097, 0.046, ebony)
            box(0, 3.049, z, 2.72, 0.018, 0.019, wood)
        box(0, 3, 0.98, 2.98, 0.41, 0.064, flame, 0.012)
        box(0, 3, 0.931, 2.897, 0.35, 0.043, wood, 0.009)
        cyl(0, 2.898, 3, 0.022, 3.06, brass, (0, pi / 2, 0))
        for side in (-1, 1):
            curtain(side)
            sconce(side * 1.63, 2.03)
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


def volume(w, d, h, m, title=None):
    # Origin at the foot of the spine, with the page block extending away.
    box(0, d * 0.51, h * 0.5, w - 0.006, d - 0.015, h - 0.008, paper, 0.002)
    for side in (-1, 1):
        box(side * (w - 0.004) * 0.5, d * 0.5, h * 0.5, 0.004, d, h, m, 0.001)
    cyl(0, 0.002, h / 2, w / 2, h, m, n=16)
    for a in [0.075, 0.14, 0.70, 0.86, 0.917]:
        r = w / 2 + 0.0009
        cyl(0, 0.002, h * a, r, 0.0035, m if a == 0.14 or a == 0.86 else leaf, n=16)
    box(0, -w / 2, h * 0.775, w * 0.74, 0.003, h * 0.114, ebony, 0.0008)
    if title:
        text(title, 0, -w / 2 - 0.002, h * 0.77, min(0.012, w * 1.32 / len(title)), leaf, depth=0.0001)
    if w > 0.041:
        box(0, -w / 2, h * 0.37, 0.014, 0.003, 0.014, leaf, 0.001, (0, pi / 4, 0))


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
    box(0, (joint - d / 2 + square) / 2, h / 2, w - 2 * square, block_d, h - 2 * board + 0.0006, paper, 0.0016)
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


def case(x, w, logs=False, west=False, plaque="VOYAGE LOGS"):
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
                    model_ship()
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
                with (
                    item(page),
                    group(
                        (a + width * 0.5, R(-0.019, 0.028), z + abs(tilt) * width * 0.5),
                        rot=(0, tilt, R(-0.03, 0.03)),
                    ),
                ):
                    volume(width, R(0.139, 0.24), h, m, title)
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
        case(-2.307, 1.16, True)
        case(2.307, 1.16)
    for s in [-1, 1]:
        light((s * 1.57, 1.63, 2.04), 13, "ffd89d", 0.65, (s * 2.3, 2.85, 1.45), 1.14)
