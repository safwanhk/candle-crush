"""Face parts shared by the Shiba characters (SHIB, BONK, FLOKI)."""
from wardrobe import *


def ear_frame(Q, a, b, out=-0.35):
    a, b = V(*a), V(*b)
    w = unit(b - a)
    u = unit(np.cross(np.cross(w, V(1, out, 0)), w))
    n = np.cross(w, u)
    n = n * (-1 if n[1] > 0 else 1)
    d = Q - a
    return np.stack([d @ u, d @ n, d @ w], 1), float(np.linalg.norm(b - a))


def ear(Q, a, b, r0=0.108, r1=0.040):
    """(ear, inner cup) distance fields."""
    e, L = ear_frame(Q, a, b)
    d = cap(e * V(1, 1.42, 1), (0, 0, -0.03), (0, 0, L), r0, r1) * 0.65
    k = r0 / 0.108
    cup = cap(e * V(1, 1.05, 1), (0, 0.070 * k, 0.02), (0, 0.055 * k, L * 0.8), 0.070 * k, 0.6 * r1)
    return smax(d, -cup, 0.018), cup, e[:, 2]


def jaw_cut(Q, c, r, top, bend):
    """Open-mouth cavity: an oval with a smiling upper edge, cut straight in from the front."""
    d = oval2(Q[:, [0, 2]], (c[0], c[2]), (r[0], r[2]))
    d = smax(d, Q[:, 2] - top - bend * Q[:, 0] ** 2, 0.012)
    return smax(d, Q[:, 1] - c[1] - r[1], 0.02)


def paint(c, k, w):
    w = w[:, None]
    return c * (1 - w) + k * w


def mouth_paint(c, P, solid, below):
    """Everything carved below the original skin line is inside of the mouth."""
    w = step(-0.003, -0.010, solid(P)) * (P[:, 2] < below)
    k = srgb("#5a1418") * (1 - 0.75 * step(0.01, 0.10, -solid(P)))[:, None]
    return c * (1 - w[:, None]) + k * w[:, None]


def toe_lines(C, solid, paws, mat, origin):
    """Two soft creases on each paw: (x, z low, z high, spread)."""
    out = []
    for x, z0, z1, w in paws:
        for s in (-1, 1):
            out.append(line_on(solid, [(x + s * w, z0), (x + s * w * 0.95, (z0 + z1) / 2), (x + s * w * 0.8, z1)], 0.0048, 12, ends=0.3))
    g = merge(*out)
    C.add("Body", "Toe_Lines", merge(g, flipx(g)), mat, origin)


def nose_geo(base=(0, -0.394, 1.350), s=1.0):
    v, f = sculpt("nose", D.nose, (-0.06, -0.45, 1.29), (0.06, -0.34, 1.40), 700, 0.0035, True)
    return (v - V(0, -0.394, 1.350)) * s + V(*base), f


def open_mouth(C, name, tongue, tongue_mat, teeth=()):
    """Tongue and teeth; the carved mouth itself is painted by mouth_paint."""
    c, r = C.mouth
    lo, hi = V(*c) - V(*r) - 0.03, V(*c) + V(*r) + 0.03
    t = sculpt(name + "-tongue", tongue, tuple(lo.tolist()), tuple((hi + V(0, 0, 0)).tolist()), 600, 0.0055)
    C.add("Body", "Tongue", t, tongue_mat, c)
    if teeth:
        C.add("Body", "Teeth", merge(*[ball(p, q, 12, 8) for p, q in teeth]), C.m("Teeth", "#f7f3ea", 0.25, coat=0.5), c)


def smile(C, face, pts, top, mat, r=0.0050):
    half = line_on(face, pts, r, 26)
    n = 27
    p = spline([(-x, 0, z) for x, z in pts[::-1][:-1]] + [(x, 0, z) for x, z in pts], 2 * n - 1)
    p[:, 1] = -0.6
    p = cast(face, p, (0, 1, 0))
    t = np.sin(np.linspace(0.22, math.pi - 0.22, len(p))) ** 0.5
    z = np.linspace(pts[0][1], top, 8)
    ph = cast(face, np.stack([0 * z, 0 * z - 0.6, z], 1), (0, 1, 0))
    C.add("Body", "Mouth", merge(sweep(p, r, 8, taper=t), sweep(ph, r * 0.8, 8, up=(1, 0, 0))), mat, (0, -0.38, pts[0][1]))


def face_badge(C, group, prefix, name, surf, cx, cz, R, back, mats, pivot, lo_y, hi_y, horns=False, deps=()):
    """Little Shiba portrait built from layered, conforming shapes."""
    S = lambda q: (q - V(cx, cz)) / R
    m = lambda p: np.stack([np.abs(p[:, 0]), p[:, 1]], 1)
    def fur_(q):
        p = m(S(q))
        d = oval2(p, (0, -0.08), (0.66, 0.62))
        d = smin(d, seg2(p, (0.40, 0.35), (0.50, 0.72), 0.13), 0.12)
        return d * R
    def cream_(q):
        p = m(S(q))
        d = smin(oval2(p, (0.24, -0.32), (0.34, 0.30)), oval2(p, (0, -0.40), (0.26, 0.26)), 0.08)
        return smin(d, oval2(p, (0.24, 0.24), (0.11, 0.07)), 0.01) * R
    def dark_(q):
        p = m(S(q))
        d = np.minimum(oval2(p, (0.26, 0.04), (0.085, 0.10)), oval2(p, (0, -0.17), (0.12, 0.08)))
        return np.minimum(d, np.minimum(seg2(p, (0, -0.2), (0, -0.40), 0.028), seg2(p, (0, -0.40), (0.20, -0.36), 0.030))) * R
    def horn_(q):
        p = m(S(q))
        return np.minimum(np.minimum(seg2(p, (0.50, 0.40), (0.82, 0.55), 0.12), seg2(p, (0.82, 0.55), (0.80, 0.86), 0.075)),
                          oval2(p, (0, 0.38), (0.44, 0.22))) * R
    lo, hi = (cx - R * 1.05, lo_y, cz - R * 1.05), (cx + R * 1.05, hi_y, cz + R * 1.05)
    layers = [("Fur", fur_, 0.0050, 500), ("Cream", cream_, 0.0068, 500), ("Ink", dark_, 0.0086, 420)]
    if horns:
        layers.insert(1, ("Horns", horn_, 0.0062, 420))
    for n, fn, lift, q in layers:
        geo = decal(f"{prefix}-{n}", fn, surf, lo, hi, q, lift, h=R / 32, back=back, deps=(oval2, seg2, *deps), key=repr((cx, cz, R)), sym=not horns)
        C.add(group, f"{name}_{n}", geo, mats[n], pivot, subsurf=0)


def dog_mats(C, orange, hand, cream="#f6e3bf"):
    fur = C.m("Fur", orange, 0.62, sheen=0.35, sss=0.06, vcol=True, vary=0.10, bump=((150, 150, 38), 0.35, 0.004))
    paw = C.m("Fur_Hands", hand, 0.55, sheen=0.3, sss=0.08, bump=((120, 120, 60), 0.12, 0.003))
    nose = C.m("Nose", "#0b0a0c", 0.28, coat=0.6, bump=((260, 260, 260), 0.12, 0.002))
    return fur, paw, nose
