"""Modelling kit for the Castoria tower. Game axes: x east, y up, z south.

Geometry is collected into (chunk, kind) buckets so each floor ends up as a
handful of draw calls. Kinds:
  matte  baked light only          gloss  baked light + reflections
  leaf   baked, double sided       glow   self-lit
  glass  see-through
"""
import math
import random
from contextlib import contextmanager

import bpy

TAU = math.pi * 2


def lin(hex_):
    out = []
    for i in (1, 3, 5):
        c = int(hex_[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


class Bucket:
    def __init__(self):
        self.v, self.f, self.s, self.c, self.g = [], [], [], [], []


BUCKETS = {}
_chunk = ["ext"]
_scale = [1.0]
_stack = [(0.0, 0.0, 0.0, 0.0)]


@contextmanager
def chunk(name):
    _chunk.append(name)
    yield
    _chunk.pop()


@contextmanager
def at(x=0, y=0, z=0, ry=0):
    """Nested local frame; ry turns +z toward +x."""
    x, y, z = (q * _scale[-1] for q in (x, y, z))
    px, py, pz, pr = _stack[-1]
    c, s = math.cos(pr), math.sin(pr)
    _stack.append((px + x * c + z * s, py + y, pz - x * s + z * c, pr + ry))
    yield
    _stack.pop()




@contextmanager
def scaled(s):
    """Uniform scale about the current frame's origin."""
    _scale.append(s)
    yield
    _scale.pop()


def world(p):
    p = tuple(q * _scale[-1] for q in p)
    px, py, pz, pr = _stack[-1]
    c, s = math.cos(pr), math.sin(pr)
    return (px + p[0] * c + p[2] * s, py + p[1], pz - p[0] * s + p[2] * c)


def add(verts, faces, col, kind="matte", smooth=False, glow=(0, 0)):
    """glow = (brightness on screen, light power while baking)"""
    b = BUCKETS.setdefault((_chunk[-1], kind), Bucket())
    base = len(b.v)
    c = lin(col) if isinstance(col, str) else col
    for p in verts:
        b.v.append(world(p))
        b.c.append(c)
        b.g.append(glow)
    for f in faces:
        b.f.append(tuple(base + i for i in f))
        b.s.append(smooth)


def grid(o, u, v, col, kind="matte", tess=0.9, glow=(0, 0), vary=0.0, rng=None):
    """Quad patch from corner o along u and v; normal is u x v."""
    lu, lv = math.dist((0, 0, 0), u), math.dist((0, 0, 0), v)
    nu, nv = max(1, math.ceil(lu / tess)), max(1, math.ceil(lv / tess))
    p = lambda i, j: tuple(o[k] + u[k] * i / nu + v[k] * j / nv for k in range(3))
    if vary:
        base = lin(col) if isinstance(col, str) else col
        for i in range(nu):
            for j in range(nv):
                m = 1 + (rng.random() - 0.5) * 2 * vary
                add([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)],
                    [(0, 1, 2, 3)], tuple(c * m for c in base), kind)
        return
    vs = [p(i, j) for i in range(nu + 1) for j in range(nv + 1)]
    w = nv + 1
    fs = [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1)
          for i in range(nu) for j in range(nv)]
    add(vs, fs, col, kind, False, glow)


def box(x, y, z, sx, sy, sz, col, kind="matte", tess=1.1, glow=(0, 0), skip="", ry=0):
    """Box centred on x/z, standing on y. skip: any of t b n s e w."""
    if ry:
        with at(x, y, z, ry):
            box(0, 0, 0, sx, sy, sz, col, kind, tess, glow, skip)
        return
    a, b, c = x - sx / 2, y, z - sz / 2
    d, e, f = x + sx / 2, y + sy, z + sz / 2
    X, Y, Z = (sx, 0, 0), (0, sy, 0), (0, 0, sz)
    nX, nZ = (-sx, 0, 0), (0, 0, -sz)
    g = lambda o, u, v: grid(o, u, v, col, kind, tess, glow)
    if "t" not in skip: g((a, e, f), X, nZ)
    if "b" not in skip: g((a, b, c), X, Z)
    if "s" not in skip: g((a, b, f), X, Y)
    if "n" not in skip: g((d, b, c), nX, Y)
    if "e" not in skip: g((d, b, f), nZ, Y)
    if "w" not in skip: g((a, b, c), Z, Y)


def lathe(x, y, z, profile, col, kind="matte", n=14, glow=(0, 0), smooth=True, sx=1, sz=1):
    """Revolve [(radius, height)], bottom to top, around a vertical axis."""
    vs, fs = [], []
    for r, h in profile:
        for k in range(n):
            a = k / n * TAU
            vs.append((x + math.sin(a) * r * sx, y + h, z + math.cos(a) * r * sz))
    for i in range(len(profile) - 1):
        for k in range(n):
            m = (k + 1) % n
            fs.append((i * n + k, i * n + m, (i + 1) * n + m, (i + 1) * n + k))
    add(vs, fs, col, kind, smooth, glow)
    if profile[-1][0] > 1e-4:
        add(vs[-n:], [tuple(range(n))], col, kind, False, glow)
    if profile[0][0] > 1e-4:
        add(vs[:n], [tuple(reversed(range(n)))], col, kind, False, glow)


def cyl(x, y, z, r, h, col, kind="matte", n=14, r1=None, glow=(0, 0)):
    lathe(x, y, z, [(r, 0), (r if r1 is None else r1, h)], col, kind, n, glow)


def ball(x, y, z, rx, ry_, rz, col, kind="matte", n=14, m=8, glow=(0, 0)):
    lathe(x, y, z, [(max(1e-4, math.sin(i / m * math.pi)), -math.cos(i / m * math.pi) * ry_)
                    for i in range(m + 1)], col, kind, n, glow, True, rx, rz)


def tube(path, r, col, kind="gloss", n=6, glow=(0, 0), closed=False):
    cnt = len(path)
    vs, fs = [], []
    for i, p in enumerate(path):
        a = path[(i - 1) % cnt] if closed or i > 0 else p
        b = path[(i + 1) % cnt] if closed or i < cnt - 1 else p
        t = [b[k] - a[k] for k in range(3)]
        L = math.dist((0, 0, 0), t) or 1
        t = [q / L for q in t]
        up = (0, 1, 0) if abs(t[1]) < 0.9 else (1, 0, 0)
        s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]
        L = math.dist((0, 0, 0), s)
        s = [q / L for q in s]
        w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]
        for k in range(n):
            a_ = k / n * TAU
            vs.append(tuple(p[q] + r * (math.cos(a_) * s[q] + math.sin(a_) * w[q]) for q in range(3)))
    for i in range(cnt if closed else cnt - 1):
        j = (i + 1) % cnt
        for k in range(n):
            m = (k + 1) % n
            fs.append((i * n + k, j * n + k, j * n + m, i * n + m))
    add(vs, fs, col, kind, True, glow)


def ring(x, y, z, r, th, col, kind="glow", n=40, glow=(2.2, 12), t=6):
    tube([(x + math.sin(a / n * TAU) * r, y, z + math.cos(a / n * TAU) * r) for a in range(n)],
         th, col, kind, t, glow, True)


def disc(x, y, z, r0, r1, col, kind="glow", n=48, glow=(2.2, 12)):
    vs, fs = [], []
    for k in range(n):
        a = k / n * TAU
        for r in (r0, r1):
            vs.append((x + math.sin(a) * r, y, z + math.cos(a) * r))
    for k in range(n):
        m = (k + 1) % n
        fs.append((k * 2, k * 2 + 1, m * 2 + 1, m * 2))
    add(vs, fs, col, kind, False, glow)


def rrect(xa, xb, za, zb, r, step=1.1):
    """Rounded rectangle outline, counter-clockwise seen from above."""
    pts = []
    corners = [(xb - r, zb - r, 0), (xb - r, za + r, 1), (xa + r, za + r, 2), (xa + r, zb - r, 3)]
    for i, (cx, cz, q) in enumerate(corners):
        for k in range(9):
            a = (q + k / 8) * math.pi / 2
            pts.append((cx + math.sin(a) * r, cz + math.cos(a) * r))
        nx = corners[(i + 1) % 4]
        a = (q + 1) * math.pi / 2
        e = (nx[0] + math.sin(a) * r, nx[1] + math.cos(a) * r)
        s = pts[-1]
        m = int(math.dist(s, e) / step)
        for k in range(1, m):
            pts.append((s[0] + (e[0] - s[0]) * k / m, s[1] + (e[1] - s[1]) * k / m))
    return pts


def skin(outlines, col, kind="matte", glow=(0, 0), smooth=False):
    """Bridge outlines [(points, y)] listed bottom to top (or outer to inner for tops)."""
    n = len(outlines[0][0])
    for a, b in zip(outlines, outlines[1:]):
        vs = [(p[0], a[1], p[1]) for p in a[0]] + [(p[0], b[1], p[1]) for p in b[0]]
        add(vs, [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], col, kind, smooth, glow)


def place(points, faces, o, right, up, col, kind="glow", glow=(1.6, 4)):
    """Flat 2D artwork placed in 3D."""
    add([tuple(o[k] + right[k] * p[0] + up[k] * p[1] for k in range(3)) for p in points],
        faces, col, kind, False, glow)


_text_cache = {}


def text(s, size, o, right, up, col="#f4f2ff", glow=(1.5, 3), align="CENTER", weight=0.012):
    key = (s, align, weight)
    if key not in _text_cache:
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.align_x, cu.align_y = s, align, "CENTER"
        cu.resolution_u, cu.offset = 3, weight
        ob = bpy.data.objects.new("t", cu)
        bpy.context.scene.collection.objects.link(ob)
        me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        _text_cache[key] = ([(v.co.x, v.co.y) for v in me.vertices],
                            [tuple(p.vertices) for p in me.polygons])
        bpy.data.objects.remove(ob)
    pts, fs = _text_cache[key]
    place([(x * size, y * size) for x, y in pts], fs, o, right, up, col, "glow", glow)


_LOGO = [
    ("#2a30f0", [(500, 148), (622, 328), (560, 440), (376, 350)]),
    ("#a9bcff", [(500, 148), (718, 148), (838, 322), (622, 328)]),
    ("#1a1ad8", [(622, 328), (838, 322), (765, 458), (560, 440)]),
    ("#4a56ff", [(245, 398), (362, 590), (250, 770), (135, 572)]),
    ("#1717c4", [(245, 398), (430, 392), (470, 585), (362, 590)]),
    ("#2a2ef2", [(362, 590), (470, 585), (530, 655), (475, 748), (250, 770)]),
    ("#3a44ff", [(632, 640), (688, 728), (570, 905), (470, 750), (500, 650)]),
    ("#a3b6ff", [(632, 640), (780, 530), (892, 708), (688, 728)]),
    ("#1c1ee0", [(688, 728), (892, 708), (780, 885), (570, 905)]),
    ("#3f56e8", [(455, 338), (570, 520), (492, 650), (374, 462)]),
    ("#86a0ff", [(455, 338), (505, 335), (568, 430), (728, 426), (783, 508), (570, 520)]),
    ("#1e2cf0", [(570, 520), (783, 508), (705, 636), (492, 650)]),
]


def logo(size, o, right, up, glow=(1.9, 6)):
    nrm = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2],
           right[0] * up[1] - right[1] * up[0])
    for i, (c, poly) in enumerate(_LOGO):
        pts = [((x - 512) / 790 * size, (520 - y) / 790 * size) for x, y in poly]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        f = tuple(range(len(pts))) if area > 0 else tuple(reversed(range(len(pts))))
        lift = 0.004 * (i // 3)
        place(pts, [f], tuple(o[k] + nrm[k] * lift for k in range(3)), right, up, c, "glow", glow)


def stroke(points, w, o, right, up, col, glow, closed=False):
    """Neon line icon from a 2D polyline."""
    path = [tuple(o[k] + right[k] * p[0] + up[k] * p[1] for k in range(3)) for p in points]
    tube(path, w, col, "glow", 5, glow, closed)


def leaf_blade(p, d, length, droop, width, col, segs=4):
    """Tapered blade leaving p in heading d (radians)."""
    vs, fs = [], []
    sx, sz = math.cos(d), -math.sin(d)
    for i in range(segs + 1):
        t = i / segs
        r = length * (t - 0.18 * t * t)
        y = length * (0.75 * t * (1 - droop) - droop * 1.2 * t * t + 0.25 * t)
        w = width * math.sin(math.pi * min(1, 0.18 + t * 0.82)) * 0.5
        c = (p[0] + math.sin(d) * r, p[1] + y, p[2] + math.cos(d) * r)
        vs += [(c[0] - sx * w, c[1], c[2] - sz * w), (c[0] + sx * w, c[1], c[2] + sz * w)]
    for i in range(segs):
        fs.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    add(vs, fs, col, "leaf", True)


def bush(x, y, z, r, rng, n=16):
    for _ in range(n):
        c = rng.choice(["#4c9438", "#5fa544", "#7cbc50", "#3f8035"])
        leaf_blade((x + rng.uniform(-r, r) * 0.45, y, z + rng.uniform(-r, r) * 0.45),
                   rng.uniform(0, TAU), r * rng.uniform(0.8, 1.35), rng.uniform(0.05, 0.5), r * 0.26, c, 3)


PALM = [1.0]


def palm(x, y, z, h, rng, lit=True):
    h *= PALM[0]
    lean, ld = rng.uniform(0.02, 0.09), rng.uniform(0, TAU)
    prof, n, segs = [], 7, 9
    for i in range(segs + 1):
        t = i / segs
        off = lean * h * t * t
        r = (0.13 - 0.05 * t) * (1.12 if i % 2 else 0.94) * (h / 2.6) ** 0.5
        prof.append((x + math.sin(ld) * off, y + h * t, z + math.cos(ld) * off, r))
    vs, fs = [], []
    for px, py, pz, r in prof:
        for k in range(n):
            a = k / n * TAU
            vs.append((px + math.sin(a) * r, py, pz + math.cos(a) * r))
    for i in range(segs):
        for k in range(n):
            m = (k + 1) % n
            fs.append((i * n + k, i * n + m, (i + 1) * n + m, (i + 1) * n + k))
    add(vs, fs, "#8a6238", "matte", True)
    tx, ty, tz, _ = prof[-1]
    fronds = 13
    for f in range(fronds):
        d = f / fronds * TAU + rng.uniform(-0.18, 0.18)
        up_ = 0.25 if f % 3 else 0.75
        L = h * rng.uniform(0.5, 0.6)
        spine = []
        for i in range(8):
            t = i / 7
            r = L * (t - 0.12 * t * t)
            spine.append((tx + math.sin(d) * r, ty + L * (up_ * t - (0.35 + up_) * t * t), tz + math.cos(d) * r, t))
        col = rng.choice(["#5fa544", "#74b84e", "#4c9438", "#8cc65a"])
        vs, fs = [], []
        for i in range(7):
            a, b = spine[i], spine[i + 1]
            for half in (0, 1):
                p = [a[k] + (b[k] - a[k]) * half * 0.5 for k in range(3)]
                q = [a[k] + (b[k] - a[k]) * (half * 0.5 + 0.42) for k in range(3)]
                t = a[3] + half / 14
                w = L * 0.36 * math.sin(math.pi * (0.16 + 0.78 * t))
                for s in (-1, 1):
                    ang = d + s * 1.05
                    tip = (p[0] + math.sin(ang) * w, p[1] - w * 0.42, p[2] + math.cos(ang) * w)
                    m = len(vs)
                    vs += [tuple(p), tuple(q), tip]
                    fs.append((m, m + 1, m + 2))
        add(vs, fs, col, "leaf")
    if lit:
        for k in range(3):
            a = k / 3 * TAU + ld
            cyl(x + math.sin(a) * 0.3, y + 0.02, z + math.cos(a) * 0.3, 0.045, 0.05, "#ffb45e",
                "glow", 6, glow=(2.6, 150))


def rock(x, y, z, r, rng):
    n, prof = 7, [(0.02, -1.25), (0.42, -0.8), (0.92, -0.05), (0.95, 0.22), (0.62, 0.5), (0.02, 0.56)]
    pts = []
    for rad, h in prof:
        pts.append([(x + math.sin(k / n * TAU + h) * rad * r * rng.uniform(0.78, 1.15),
                     y + (h + rng.uniform(-0.1, 0.1)) * r,
                     z + math.cos(k / n * TAU + h) * rad * r * rng.uniform(0.78, 1.15)) for k in range(n)])
    for a, b in zip(pts, pts[1:]):
        for k in range(n):
            m = (k + 1) % n
            for tri in ((a[k], a[m], b[m]), (a[k], b[m], b[k])):
                add(list(tri), [(0, 1, 2)], "#3a2c40", "matte")
