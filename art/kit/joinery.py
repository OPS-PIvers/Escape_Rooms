"""Boards, mouldings, turned work and snow for a set that stands outdoors.

Everything is a lattice of points: a cross-section carried along a path, or a
sheet. Each lattice wide enough to hold a shadow's edge gets its own patch of
the light chart; the rest carry their light at the corners. Distances are in
metres. x runs east, y up and z south, as in the game, so nothing is turned
round on the way out. UVs are in metres too: u along the grain, v across it.
"""

from collections import defaultdict
from contextlib import contextmanager

import numpy as np

TURN = 2 * np.pi


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))


def yawed(angle):
    c, s = np.cos(angle), np.sin(angle)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


# ---- cross-sections: points (across, out) and the way each one faces ----


def section(points, crease=38, closed=False, solid=True):
    """A section drawn as a line. Corners sharper than `crease` degrees stay
    crisp; gentler ones are smoothed. A solid faces away from its middle;
    otherwise the left of the line is its outside."""
    p = np.asarray(points, float)
    if closed:
        p = np.concatenate([p, p[:1]])
    d = unit(np.diff(p, axis=0))
    face = np.stack([-d[:, 1], d[:, 0]], 1)
    at, facing = [p[0]], [face[0]]
    sharp = np.cos(np.radians(crease))
    joined = closed and face[-1] @ face[0] > sharp
    if joined:
        facing[0] = unit(face[0] + face[-1])
    for i in range(1, len(p) - 1):
        a, b = face[i - 1], face[i]
        if a @ b > sharp:
            at.append(p[i])
            facing.append(unit(a + b))
        else:
            at += [p[i], p[i]]
            facing += [a, b]
    at.append(p[-1])
    facing.append(facing[0] if joined else face[-1])
    at, facing = np.array(at), np.array(facing)
    if solid and ((at - at.mean(0)) * facing).sum() < 0:
        facing = -facing
    return at, facing


def plank(w, t, bevel=0.003, back=False):
    """A board seen on end, its best side out. The bevels are shaded round."""
    b = min(bevel, 0.45 * w, 0.45 * t)
    x, y = w / 2, t / 2
    p = [(x, -y), (x, y - b), (x - b, y), (b - x, y), (-x, y - b), (-x, -y)]
    n = [(1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0)]
    if back:
        p += [(-x, -y), (x, -y)]
        n += [(0, -1), (0, -1)]
    return np.array(p, float), np.array(n, float)


def timber(w, d, bevel=0.003):
    """A squared timber seen on end, its arrises eased. One piece, where
    planks nailed round a core would fight over the corners."""
    x, y, b = w / 2, d / 2, bevel
    p = [(x, b - y), (x, y - b), (x - b, y), (b - x, y), (-x, y - b), (-x, b - y), (b - x, -y), (x - b, -y), (x, b - y)]
    n = [(1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0), (0, -1), (0, -1), (1, 0)]
    return np.array(p, float), np.array(n, float)


def rod(r, sides=12, squash=1.0):
    a = -np.linspace(0, TURN, sides + 1)
    n = np.stack([np.cos(a), np.sin(a)], 1)
    return n * (r, r * squash), unit(n * (squash, 1))


class Shop:
    def __init__(self, seed, strips):
        self.rng = np.random.default_rng(seed)
        self.strips = strips  # finish -> [(low, high)] clear of the scan's joints
        self.parts = defaultdict(list)
        self.turned, self.moved = np.eye(3), np.zeros(3)
        self.density = 70.0
        self.tag = ""

    # ---- where things go ----

    @contextmanager
    def at(self, pos=(0, 0, 0), yaw=0.0, turn=None):
        keep = self.turned, self.moved
        r = yawed(yaw) if turn is None else np.asarray(turn, float)
        self.moved = self.turned @ np.asarray(pos, float) + self.moved
        self.turned = self.turned @ r
        try:
            yield
        finally:
            self.turned, self.moved = keep

    @contextmanager
    def fine(self, density):
        keep, self.density = self.density, density
        try:
            yield
        finally:
            self.density = keep

    @contextmanager
    def named(self, tag):
        keep, self.tag = self.tag, tag
        try:
            yield
        finally:
            self.tag = keep

    def r(self, a, b=None):
        return self.rng.uniform(-a, a) if b is None else self.rng.uniform(a, b)

    # ---- the one thing every shape becomes ----

    def lattice(self, finish, p, n, uv, tint=None, wear=0.0, chart=True, density=None, two=False):
        p = np.asarray(p, float) @ self.turned.T + self.moved
        n = unit(np.asarray(n, float) @ self.turned.T)
        a, b = p.shape[:2]
        uv = np.asarray(uv, float)
        assert uv.shape == (a, b, 2) and n.shape == p.shape, (p.shape, n.shape, uv.shape)
        c = np.ones((a, b, 4))
        c[..., :3] = 1 if tint is None else tint
        c[..., 3] = wear
        i = np.arange(a * b).reshape(a, b)
        q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
        P, N = p.reshape(-1, 3), n.reshape(-1, 3)
        tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        cross = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
        size = np.linalg.norm(cross, axis=1)
        tri, cross = tri[size > 1e-9], cross[size > 1e-9]
        if not len(tri):
            return
        back = (cross * N[tri].sum(1)).sum(1) < 0
        tri[back] = tri[back][:, ::-1]
        self.parts[finish].append(dict(
            p=p, n=n, uv=uv, c=c, tri=tri, tag=self.tag,
            chart=self.density if chart and density is None else density if chart else 0,
        ))

    # ---- choosing a piece of the scan ----

    def cut(self, finish, w):
        """Where across the scan a face w wide is cut from."""
        strips = self.strips.get(finish)
        if not strips:
            return self.r(0, 1), 1.0
        lo, hi = strips[self.rng.integers(len(strips))]
        if w >= hi - lo:
            return lo, (hi - lo) / w
        return self.r(lo, hi - w), 1.0

    # ---- a section along a path ----

    def loft(self, finish, path, out, shape, ends=(True, True), miter=(None, None), bevel=0.0, tint=None, wear=0.0,
             scale=None, chart=True, density=None, turn_grain=False, side=None, round=False):
        """Carry a section along `path`. `out` is which way its front faces.
        `miter`: how far each end leans, per metre across and out. A `round`
        section is one surface all the way about, and not one for each side."""
        at, facing = shape
        path = np.asarray(path, float)
        k = len(path)
        t = np.gradient(path, axis=0) if k > 2 else np.repeat(path[1:] - path[:1], 2, 0)
        t = unit(t)
        out = np.broadcast_to(np.asarray(out, float), path.shape)
        across = unit(np.cross(out, t)) if side is None else np.broadcast_to(np.asarray(side, float), path.shape)
        asked, out = out, unit(np.cross(t, across))
        if (asked * out).sum(1).min() <= 0:
            raise ValueError(f"{finish} faces backwards from {path[0]} to {path[-1]}: run the path the other way")
        size = np.ones((k, 1)) if scale is None else np.asarray(scale, float).reshape(k, -1)
        size = np.broadcast_to(size, (k, 2)) if size.shape[1] == 1 else size
        a = at[None, :, 0] * size[:, None, 0]
        b = at[None, :, 1] * size[:, None, 1]
        p = path[:, None] + a[..., None] * across[:, None] + b[..., None] * out[:, None]
        n = facing[None, :, 0, None] * across[:, None] + facing[None, :, 1, None] * out[:, None]
        for i, m in ((0, miter[0]), (-1, miter[1])):
            if m is not None:
                p[i] += (a[i, :, None] * m[0] + b[i, :, None] * m[1]) * t[i]
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
        # Every flat face is cut from its own place in the scan.
        v = np.zeros(len(at))
        face = np.concatenate([[0], np.cumsum(((facing[1:] - facing[:-1]) ** 2).sum(1) > 0.09)])
        if round:
            # Back and forth across one plank of the scan.
            lo, hi = self.strips[finish][self.rng.integers(len(self.strips[finish]))]
            v[0], way = self.r(lo, hi), 1
            for i, step in enumerate(np.linalg.norm(np.diff(at, axis=0), axis=1)):
                way = way if lo <= v[i] + way * step <= hi else -way
                v[i + 1] = v[i] + way * step
        for f in range(0 if round else face[-1] + 1):
            on = face == f
            q = at[on]
            far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
            v0, squeeze = self.cut(finish, far[-1])
            v[on] = v0 + far * squeeze
        u = run + self.r(0, 8)
        uv = np.stack([np.broadcast_to(u[:, None], p.shape[:2]), np.broadcast_to(v[None], p.shape[:2])], -1)
        if turn_grain:
            uv = uv[..., ::-1]
        w = np.broadcast_to(np.asarray(wear, float).reshape(-1, 1), p.shape[:2]) if np.ndim(wear) == 1 else wear
        self.lattice(finish, p, n, uv, tint, w, chart, density)
        if np.ndim(tint) > 1:
            tint = tint.reshape(-1, 3).mean(0)
        # Closed ends, rounded over a hair.
        middle = at.mean(0)
        for i, on, s in ((0, ends[0], -1), (-1, ends[1], 1)):
            if not on:
                continue
            # Closed along the back too, which most boards leave open.
            ring, edge = np.concatenate([p[i], p[i][:1]]), np.concatenate([at, at[:1]])
            c = path[i] + middle[0] * size[i, 0] * across[i] + middle[1] * size[i, 1] * out[i]
            if miter[i] is not None:
                c = c + (middle[0] * size[i, 0] * miter[i][0] + middle[1] * size[i, 1] * miter[i][1]) * t[i]
            axis = t[i] * s
            if miter[i] is not None:
                axis = unit(t[i] - miter[i][0] * across[i] - miter[i][1] * out[i]) * s
            cap = np.stack([ring, np.broadcast_to(c, ring.shape)])
            v0, squeeze = self.cut(finish, np.ptp(at[:, 0]))
            spot = np.stack([(edge[:, 1] - at[:, 1].min()) * 0.3 + u[i], v0 + (edge[:, 0] - at[:, 0].min()) * squeeze], 1)
            hub = np.array([[(middle[1] - at[:, 1].min()) * 0.3 + u[i], v0 + (middle[0] - at[:, 0].min()) * squeeze]])
            self.lattice(finish, cap, np.broadcast_to(axis, cap.shape), np.stack([spot, np.repeat(hub, len(spot), 0)]), tint,
                         w if np.ndim(w) == 0 else float(np.asarray(w)[i, 0]), False)

    def board(self, finish, a, b, w, t, out=(0, 0, 1), bevel=0.003, back=False, step=0.5, tone=0.07, warp=0.0, **more):
        """A straight board from a to b, w wide and t thick. a and b run down
        the middle of its back, and `out` is the side it shows."""
        a, b, out = (np.asarray(x, float) for x in (a, b, out))
        long = np.linalg.norm(b - a)
        k = max(2, int(np.ceil(long / step)) + 1)
        s = np.linspace(0, 1, k)[:, None]
        path = a + (b - a) * s + unit(out) * t / 2
        if warp:
            wave = np.sin(s * long * 1.7 + self.r(3)) + 0.5 * np.sin(s * long * 4.1 + self.r(3))
            path = path + unit(out) * wave * warp * np.sin(np.pi * s) ** 0.5
        more.setdefault("tint", self.tone(tone))
        self.loft(finish, path, out, plank(w, t, bevel, back), **more)

    def tone(self, spread=0.07):
        f = 1 - self.r(0, spread)
        return np.array([f, f * (1 - self.r(0, spread * 0.12)), f * (1 - self.r(0, spread * 0.25))])

    def lathe(self, finish, profile, centre=(0, 0, 0), sides=32, chart=False, tint=None, wear=0.0, crease=38):
        """Turned round an upright axis: (radius, height), from the bottom up."""
        at, facing = section(np.asarray(profile, float)[::-1], crease, solid=False)
        a = np.linspace(0, TURN, sides + 1)
        ring = np.stack([np.cos(a), 0 * a, np.sin(a)], 1)
        p = at[None, :, 0, None] * ring[:, None] + at[None, :, 1, None] * np.array([0, 1, 0]) + np.asarray(centre)
        n = facing[None, :, 0, None] * ring[:, None] + facing[None, :, 1, None] * np.array([0, 1, 0])
        far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(at, axis=0), axis=1))])
        uv = np.stack(np.broadcast_arrays(a[:, None] * at[:, 0].max(), far[None]), -1)
        self.lattice(finish, p, n, uv, tint, wear, chart)

    def sheet(self, finish, p, uv=None, up=(0, 1, 0), density=30.0, tint=None, wear=0.0, chart=True):
        """A surface given point by point, smooth all over."""
        p = np.asarray(p, float)
        n = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))
        n = unit(n)
        if (n @ np.asarray(up, float)).mean() < 0:
            n = -n
        if uv is None:
            # Measured over the surface, so a steep edge isn't smeared.
            far = lambda axis: np.concatenate([np.zeros_like(p[:1, :, 0] if axis == 0 else p[:, :1, 0]), np.cumsum(np.linalg.norm(np.diff(p, axis=axis), axis=2), axis=axis)], axis)
            uv = np.stack([far(0).mean(1, keepdims=True) + 0 * p[..., 0], far(1)], -1) + self.r(0, 5)
        self.lattice(finish, p, n, uv, tint, wear, chart, density)

    # ---- snow ----

    def wander(self, x, scale, seed=None):
        """A smooth random line, about -1 to 1."""
        x = np.asarray(x, float) / scale
        ph = self.rng.uniform(0, TURN, 4) if seed is None else np.random.default_rng(seed).uniform(0, TURN, 4)
        return 0.5 * np.sin(x * 1.0 + ph[0]) + 0.3 * np.sin(x * 2.3 + ph[1]) + 0.17 * np.sin(x * 5.1 + ph[2]) + 0.1 * np.sin(x * 11.3 + ph[3])

    def loaf(self, a, b, w, h, out=(0, 0, 1), step=0.02, ragged=0.35, lean=0.0, finish="snow", rows=13, sink=0.006, taper=0.11, broken=0.16):
        """Snow lying along a ledge from a to b: w deep, about h high, each
        stretch settled in its own way and slumping away at both ends. Crumbs
        have dropped off either edge, up to `broken` of the way in."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        long = np.linalg.norm(b - a)
        taper = min(taper, long * 0.4)
        # Rows crowd together where the ends round off.
        turn = taper * (1 - np.cos(np.linspace(0, np.pi / 2, 8)))
        s = np.concatenate([turn, np.linspace(taper, long - taper, max(3, int((long - 2 * taper) / step)))[1:-1], (long - turn)[::-1]])
        t, out, up = unit(b - a), unit(out), np.array([0, 1.0, 0])
        out = unit(out - (out @ t) * t)
        up = unit(np.cross(t, out)) if np.cross(t, out)[1] > 0 else unit(np.cross(out, t))
        end = np.clip(np.minimum(s, long - s) / taper, 0, 1)
        end = np.sqrt(1 - (1 - end) ** 2)
        high = h * np.maximum(0.45, 1 + ragged * self.wander(s, 0.26) + 0.6 * ragged * self.wander(s, 0.7)) * end**1.2
        wide = w * (1 + 0.2 * ragged * self.wander(s, 0.2)) * (0.1 + 0.9 * end)
        shift = 0.07 * w * self.wander(s, 0.3) + lean * w * 0.5
        q = np.linspace(-1, 1, rows)
        # Steep at its sides, nearly flat on top, a little fuller to one side.
        x = np.sign(q) * (1 - (1 - np.abs(q)) ** 1.7)
        y = np.maximum(0, 1 - np.abs(x) ** 2.8) ** 0.6
        y = y * (1 + 0.12 * x + 0.1 * np.outer(self.wander(s, 0.4), np.sin(2.6 * x)))
        spot = int(np.abs(a @ (7919, 104729, 1299709)) * 100) % 2**31
        lost = [broken * (0.5 + 0.5 * self.wander(s, 0.055, spot + k)) for k in (0, 1)]
        x = x * (1 - np.where(q < 0, lost[0][:, None], lost[1][:, None]))
        p = (a + t * s[:, None])[:, None] + (shift[:, None] + 0.5 * wide[:, None] * x)[..., None] * out + (high[:, None] * y - sink)[..., None] * up
        self.sheet(finish, p, density=26)

    def mound(self, at, rx, rz, h, finish="snow", rows=17, density=30.0, chart=True):
        """A cap of snow on something small: round, with no two sides alike."""
        u, v = np.meshgrid(*[np.sin(np.linspace(-np.pi / 2, np.pi / 2, rows))] * 2, indexing="ij")
        x, z = u * np.sqrt(1 - v * v / 2), v * np.sqrt(1 - u * u / 2)
        far, way = np.hypot(x, z), np.arctan2(z, x)
        ph = self.rng.uniform(0, TURN, 4)
        edge = 1 + 0.07 * np.sin(2 * way + ph[0]) + 0.05 * np.sin(3 * way + ph[1])
        top = np.clip(1 - far**2.6, 0, 1) ** 0.5 * (1 + 0.16 * x * np.cos(ph[2]) + 0.16 * z * np.sin(ph[2]) + 0.07 * np.sin(5 * x + ph[3]) * np.sin(4 * z + ph[0]))
        # Its picture is laid on from the top and drawn down the sides.
        drop = (np.hypot(rx, rz) * 0.707 * far + h * (1 - np.clip(1 - far**2.6, 0, 1) ** 0.5))[..., None]
        uv = drop * np.stack([np.cos(way), np.sin(way)], -1) + self.r(0, 5)
        self.sheet(finish, np.asarray(at, float) + np.stack([rx * edge * x, h * top, rz * edge * z], -1), uv=uv, density=density, chart=chart)

    def dollop(self, at, r, h, finish="snow", rows=25, density=60.0):
        """Snow heaped on the end of a post r in radius: fuller to leeward,
        slumped out over the edge and drawn in again under its own weight,
        with a crumbling rim."""
        way, far = np.meshgrid(np.linspace(0, TURN, 2 * rows - 1), np.linspace(0, 1, rows), indexing="ij")
        circle = np.stack([np.cos(way), np.sin(way)], -1)
        # Noise read off a circle, so that it meets itself.
        def lumps(size, seed):
            return self.wander(circle[..., 0] + 0.7 * circle[..., 1], size, seed) + self.wander(circle[..., 1] - 0.6 * circle[..., 0], size, seed + 1)
        spot = int(self.rng.integers(1 << 30))
        low = -0.5
        turn = np.pi / 2 - far * (np.pi / 2 - low)
        out = np.cos(turn) ** 0.86 * (1 + far * (0.05 * lumps(0.8, spot) + 0.03 * lumps(0.3, spot + 2) + 0.012 * lumps(0.11, spot + 4)))
        up = (np.sin(turn) - np.sin(low)) / (1 - np.sin(low))
        across = out[..., None] * circle
        bumps = 0.5 * self.wander(across[..., 0] + 0.3 * across[..., 1], 0.5) + 0.5 * self.wander(across[..., 1] - 0.4 * across[..., 0], 0.4)
        up = up * (1 + 0.13 * (1 - far**2) * bumps) - 0.05 * far**3 * (1 + lumps(0.25, spot + 8))
        to = self.r(0, TURN)
        lee = 0.16 * r * up[..., None] * np.array([np.cos(to), np.sin(to)])
        flat = 1.17 * r * across + lee
        p = np.stack([flat[..., 0], h * up, flat[..., 1]], -1)
        n = np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))
        ring = p[[-2, 0, 1]]
        n[0] = n[-1] = np.cross(np.gradient(ring, axis=1), np.gradient(ring, axis=0))[1]
        n = unit(n) * np.sign((unit(n) * p).sum(-1).mean())
        n[:, 0] = (0, 1, 0)
        uv = (np.concatenate([0 * far[:, :1], np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)], 1))[..., None] * circle + self.r(0, 5)
        self.lattice(finish, np.asarray(at, float) + p, n, uv, None, 0.0, True, density)

    def drawn(self, x, z, h):
        """UVs for snow of height h lying over x and z: flat on top, and
        measured down the sides so that they aren't smeared."""
        top = h
        for _ in range(6):
            pad = np.pad(top, 1, mode="edge")
            top = np.max([pad[1:-1, 1:-1], pad[2:, 1:-1], pad[:-2, 1:-1], pad[1:-1, 2:], pad[1:-1, :-2]], 0)
        p = np.stack([x, h, z], -1)
        n = unit(np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1)))
        n = n * np.where(n[..., 1:2] < 0, -1, 1)
        out = n[..., [0, 2]] / np.maximum(0.35, np.hypot(n[..., 0], n[..., 2]))[..., None]
        return np.stack([x, z], -1) + (top - h)[..., None] * out

    def icicle(self, at, long, r, finish="ice"):
        """Hanging from `at`: it swells a little where it leaves the ice along
        the edge above, and thins unevenly to the drip."""
        long = max(long, 0.02)
        s = np.concatenate([[0, 0.004, 0.009, 0.016], np.linspace(max(0.024, 0.2 * long), long, 9)[(0.2 * long < 0.016) * 1:]]) / max(long, 0.024)
        s = np.unique(np.clip(s, 0, 1))
        lean = np.array([self.r(0.02), 0, self.r(0.02)])
        path = np.asarray(at, float) + s[:, None] * (np.array([0, -long, 0]) + lean * long)
        root = np.exp(-s * long / 0.007)
        # Each ring is where one drip froze over the last.
        size = (1 - s) ** 0.7 * (1 + 0.1 * np.sin(s * long * 85 + self.r(3)) + 0.05 * np.sin(s * long * 190 + self.r(3))) + 0.05
        size = np.stack([size + 0.9 * root, size + 0.25 * root], 1)
        self.loft(finish, path, (0, 0, 1), rod(r, 8), ends=(False, True), scale=size, chart=False, side=(1, 0, 0))

    def icicles(self, edge, a, b, many, seed, scale=0.5, least=0.0, long=0.2, finish="ice"):
        """Meltwater frozen along `edge`, a line of points for each x from a to
        b: a lip of clear ice, thicker and thinner, and about `many` icicles a
        metre hanging from it. Both keep to the stretches that drip."""
        x = np.arange(a, b, 0.015)
        wet = np.clip((self.wander(x, scale, seed=seed) - least) / 0.3, 0, 1)
        hang = [k for k in self.rng.integers(0, len(x), int((b - a) * many)) if wet[k] > 0.25]
        long = [self.r(0.12, 1) ** 1.6 * long * (0.5 + 0.8 * wet[k]) * (1.9 if i % 8 == 0 else 1) + 0.012 for i, k in enumerate(hang)]
        thick = (0.0032 + 0.0014 * self.wander(x, 0.05)) * np.sqrt(wet)
        for k, far in zip(hang, long):
            r = 0.0042 + 0.026 * min(far, 0.26) * self.r(0.75, 1.2)
            thick = np.maximum(thick, (0.6 * r + 0.0012) * np.exp(-np.abs(x - x[k]) / 0.017))
            self.icicle(edge(x[k : k + 1])[0] + (0, 0.001, 0), far, r, finish)
        on = np.concatenate([[False], wet > 0.02, [False]])
        turns = np.flatnonzero(on[1:] != on[:-1])
        for i, j in zip(turns[::2], turns[1::2]):
            if j - i > 5:
                size = np.maximum(thick[i:j], 0.0003)
                self.loft(finish, edge(x[i:j]), (0, 0, 1), rod(1, 6), ends=(False, False), scale=np.stack([1.15 * size, 0.8 * size], 1), chart=False, side=(0, 1, 0))


# ---- the light chart ----


def spans(p, axis):
    step = np.linalg.norm(np.diff(p, axis=axis), axis=2).mean(axis=1 - axis)
    far = np.concatenate([[0], np.cumsum(step)])
    return far[-1], far / max(far[-1], 1e-9)


def blend(grid, us, vs, x, y):
    """Read a lattice at x along its first axis and y along its second."""
    i = np.clip(np.searchsorted(us, x, "right") - 1, 0, len(us) - 2)
    j = np.clip(np.searchsorted(vs, y, "right") - 1, 0, len(vs) - 2)
    f = ((x - us[i]) / np.maximum(1e-9, us[i + 1] - us[i]))[:, None, None]
    g = ((y - vs[j]) / np.maximum(1e-9, vs[j + 1] - vs[j]))[None, :, None]
    a, b = grid[i][:, j], grid[i + 1][:, j]
    c, d = grid[i][:, j + 1], grid[i + 1][:, j + 1]
    return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g


def lay_out(parts, width, least=0.03):
    """Give every wide enough lattice its place in the light chart."""
    charts = []
    for part in parts:
        part["lm"] = None
        if not part["chart"]:
            continue
        (long, us), (across, vs) = spans(part["p"], 0), spans(part["p"], 1)
        d = min(part["chart"], (width - 4) / max(long, across))
        w, h = int(np.ceil(long * d)) + 1, int(np.ceil(across * d)) + 1
        if min(long, across) < least or max(w, h) < 4:
            continue
        w, h = max(w, 2), max(h, 2)
        flip = h > w
        charts.append(dict(part=part, us=us, vs=vs, w=w, h=h, flip=flip, size=(h, w) if flip else (w, h)))
    charts.sort(key=lambda c: (-c["size"][1], -c["size"][0]))
    x = y = row = 0
    for c in charts:
        w, h = c["size"]
        if x + w + 2 > width:
            x, y, row = 0, y + row, 0
        c["at"] = (x + 1, y + 1)
        x += w + 2
        row = max(row, h + 2)
        a = c["us"][:, None] * (c["w"] - 1)
        b = c["vs"][None] * (c["h"] - 1)
        a, b = np.broadcast_arrays(a, b)
        if c["flip"]:
            a, b = b, a
        c["part"]["lm"] = np.stack([a + c["at"][0] + 0.5, b + c["at"][1] + 0.5], -1)
    return charts, y + row


def chart_points(charts):
    out = []
    for c in charts:
        x, y = np.linspace(0.002, 0.998, c["w"]), np.linspace(0.002, 0.998, c["h"])
        p = blend(c["part"]["p"], c["us"], c["vs"], x, y)
        n = unit(blend(c["part"]["n"], c["us"], c["vs"], x, y))
        out.append(np.concatenate([p + 0.0012 * n, n], -1).reshape(-1, 6).astype("f4"))
    return np.concatenate(out)


def corner_points(part):
    p, n = part["p"].reshape(-1, 3), part["n"].reshape(-1, 3)
    return np.concatenate([p + (p.mean(0) - p) * 0.04 + 0.003 * n, n], 1).astype("f4")


def mend(light, bad):
    """Spread good texels over ones that lie buried in another piece."""
    light = light.copy()
    good = ~bad
    if not good.any():
        return light * 0 + 0.02
    while not good.all():
        total, count = np.zeros_like(light), np.zeros(good.shape)
        for ax in (0, 1):
            for s in (1, -1):
                g = np.roll(good, s, ax)
                l = np.roll(light, s, ax)
                edge = [slice(None)] * 2
                edge[ax] = 0 if s == 1 else -1
                g[tuple(edge)] = False
                total += l * g[..., None]
                count += g
        new = ~good & (count > 0)
        light[new] = (total[new] / count[new][:, None])
        good |= new
    return light


def calmed(light, n=1):
    """Take the last grain out of the gathered light, along the piece only
    where neighbours agree."""
    for _ in range(n):
        total, weight = light.copy(), np.ones(light.shape[:2])
        for ax in (0, 1):
            if light.shape[ax] < 3:
                continue
            for s in (1, -1):
                l = np.roll(light, s, ax)
                edge = [slice(None)] * 2
                edge[ax] = 0 if s == 1 else -1
                l[tuple(edge)] = light[tuple(edge)]
                gap = np.abs(l - light).sum(-1) / (light.sum(-1) + 1e-4)
                w = np.exp(-((gap / 0.09) ** 2))
                total += l * w[..., None]
                weight += w
        light = total / weight[..., None]
    return light
