"""NEIRO: golden puppy, sitting, with collar and name tag."""
from hounds import *
from popcat import toes

GOLD, LIGHT, DEEP = srgb("#e59f3c"), srgb("#f7d79a"), srgb("#c67a24")
CAV_C, CAV_R = (0, -0.310, 0.998), (0.094, 0.120, 0.060)


def solid(P):
    Q = mirror(P)
    d = ell(Q, (0, -0.010, 1.160), (0.228, 0.215, 0.205))
    d = smin(d, ell(Q, (0.090, -0.085, 1.060), (0.145, 0.150, 0.112)), 0.08)
    d = smin(d, ell(Q, (0, -0.245, 1.078), (0.108, 0.145, 0.070)), 0.05)
    d = smin(d, ell(Q, (0.046, -0.325, 1.066), (0.056, 0.062, 0.044)), 0.03)
    d = smin(d, ell(Q, (0, -0.215, 0.968), (0.112, 0.140, 0.056)), 0.05)
    d = smin(d, ell(Q, (0.085, -0.170, 1.240), (0.050, 0.04, 0.026)), 0.05)
    d = smin(d, cap(Q, (0, 0.02, 1.02), (0, 0.035, 0.78), 0.150, 0.190), 0.07)
    b = ell(Q, (0, -0.005, 0.660), (0.225, 0.205, 0.250))
    b = smin(b, ell(Q, (0, 0.100, 0.400), (0.220, 0.245, 0.290)), 0.10)
    b = smin(b, ell(Q, (0.205, 0.070, 0.225), (0.130, 0.215, 0.215)), 0.05)
    b = smin(b, tube(Q, [(0.128, -0.085, 0.620), (0.138, -0.135, 0.340), (0.140, -0.155, 0.090)], [0.098, 0.078, 0.072]), 0.035)
    b = toes(Q, b, (0.142, -0.205, 0.062), (0.088, 0.112, 0.064))
    b = toes(Q, b, (0.300, -0.075, 0.055), (0.076, 0.130, 0.058))
    d = smin(d, b, 0.06)
    # tufted coat on chest, flanks and cheeks
    a = np.arctan2(Q[:, 0], -Q[:, 1])
    z = Q[:, 2]
    tuft = np.sin(a * 16 + 4 * np.sin(z * 21)) * np.sin(z * 34 + 2 * np.sin(a * 5))
    d = d - 0.0022 * tuft * step(0.30, 0.44, z) * step(0.98, 0.84, z)
    return smax(d, 0.004 - z, 0.012)


def cavity(P):
    return jaw_cut(mirror(P), CAV_C, CAV_R, 1.028, 2.2)


def body(P):
    d = smax(solid(P), -cavity(P), 0.010)
    return smax(d, -ell(mirror(P), (0.090, -0.262, 1.168), (0.040, 0.05, 0.040)), 0.03)


def flop(P):
    """Soft hanging ear."""
    q = (P - V(0, 0.010, 0)) * V(1, 0.56, 1)
    d = tube(q, [(0.150, 0.010, 1.300), (0.215, 0.006, 1.265), (0.258, -0.004, 1.165), (0.262, -0.012, 1.050), (0.246, -0.018, 0.985)],
             [0.034, 0.046, 0.052, 0.050, 0.034])
    return d - 0.004 * np.sin(P[:, 1] * 70 + 3 * np.sin(P[:, 2] * 25)) * step(1.20, 1.08, P[:, 2])


def coat(P, face=True):
    Q = mirror(P)
    n = wobble(P, 45) * 0.012 + wobble(P, 130) * 0.005
    c = np.repeat(GOLD[None], len(P), 0)
    c = paint(c, DEEP, 0.45 * step(-0.05, 0.25, Q[:, 1] + n * 3))
    c = paint(c, LIGHT, 0.75 * step(0.05, -0.05, ell(Q, (0, -0.20, 0.62), (0.13, 0.12, 0.20)) + n))
    if not face:
        return c
    m = smin(ell(Q, (0.06, -0.300, 1.045), (0.095, 0.14, 0.078)), ell(Q, (0.13, -0.16, 1.010), (0.10, 0.11, 0.07)), 0.05)
    c = paint(c, LIGHT, 0.85 * step(0.030, -0.030, m + n))
    c = paint(c, LIGHT, 0.85 * step(0.012, -0.012, ell(Q, (0.078, -0.19, 1.255), (0.040, 0.06, 0.022)) + n * 0.5))
    return mouth_paint(c, P, solid, 1.09)


def tongue(P):
    d = tube(P, [(0, -0.22, 0.965), (0, -0.315, 0.962), (0, -0.365, 0.935)], [0.050, 0.050, 0.040])
    d = smax(d, np.abs(P[:, 2] - 0.962 + 3.4 * np.maximum(-0.315 - P[:, 1], 0) ** 1.35) - 0.013, 0.012)
    return d + 0.004 * np.exp(-(P[:, 0] / 0.005) ** 2)


TAIL = spline([(-0.02, 0.28, 0.150, 0.055), (-0.10, 0.40, 0.230, 0.075), (-0.20, 0.44, 0.380, 0.086), (-0.25, 0.41, 0.520, 0.070), (-0.22, 0.37, 0.620, 0.022)], 24)


def tail(P):
    a = np.sin(P[:, 2] * 60 + 3 * np.sin(P[:, 0] * 30))
    return tube(P, TAIL[:, :3], TAIL[:, 3]) - 0.005 * a


def collar_path(n=64):
    a = np.arange(n) / n * TAU
    z = 0.880 - 0.022 * np.cos(a)
    P = np.stack([np.sin(a) * 0.5, 0.03 - np.cos(a) * 0.5, z], 1)
    out = np.empty_like(P)
    for i, p in enumerate(P):
        out[i] = cast(solid, p[None], V(0, 0.03, z[i]) - p)[0]
    for _ in range(6):  # a strap spans the hollows
        out = np.where(True, (np.roll(out, 1, 0) + np.roll(out, -1, 0) + 2 * out) / 4, out)
    return out + unit((out - V(0, 0.03, 0)) * V(1, 1, 0)) * 0.008


def bigger_head(P, k=1.20, a=0.84, b=0.96):
    """Puppy proportions: everything above the collar grows about the neck."""
    P = np.asarray(P, np.float32)
    zs = np.linspace(0, 1.6, 641)
    s = 1 + (k - 1) * step(a, b, zs)
    grow = np.concatenate([[0], np.cumsum((s[1:] + s[:-1]) / 2 * np.diff(zs))])
    m = np.interp(P[:, 2], zs, s)
    return np.stack([P[:, 0] * m, P[:, 1] * m, np.interp(P[:, 2], zs, grow)], 1).astype(np.float32)


def build(x=0.0, parent=None):
    C = Dresser("NEIRO", x, parent)
    C.warp = bigger_head
    C.basics()
    fur = dict(sheen=0.45, sss=0.06, vcol=True, vary=0.12, bump=((110, 110, 26), 0.55, 0.006))
    m_fur = C.m("Fur", "#e59f3c", 0.66, **fur)
    C.add("Body", "Body", sculpt("neiro-body", body, (-0.41, -0.42, -0.02), (0.41, 0.38, 1.40), 15000, 0.0098, True,
                                 deps=(solid, cavity, jaw_cut, toes)), m_fur, (0, 0.10, 0.22), coat)
    C.pair("Body", "Ear", sculpt("neiro-ear", flop, (0.08, -0.15, 0.92), (0.34, 0.17, 1.37), 1700, 0.0085), m_fur, (0.150, 0.02, 1.300),
           colour=lambda P: paint(np.repeat(GOLD[None], len(P), 0), DEEP, 0.55 * step(1.22, 1.02, P[:, 2] + wobble(P, 45) * 0.02)))
    C.add("Body", "Tail", sculpt("neiro-tail", tail, (-0.36, 0.18, 0.06), (0.08, 0.56, 0.68), 1900, 0.0095), m_fur, (-0.02, 0.28, 0.15),
          colour=lambda P: paint(np.repeat(GOLD[None], len(P), 0), LIGHT, 0.6 * step(0.42, 0.62, P[:, 2])))
    toe_lines(C, solid, [(0.142, 0.020, 0.088, 0.030), (0.300, 0.020, 0.076, 0.026)], C.m("Toe_Crease", "#b06a20", 0.7), (0, -0.25, 0.06))
    ec = (cast(solid, V(*[(0.090, -0.6, 1.168)]), (0, 1, 0))[0] + V(0, 0.016, 0)).tolist()
    C.eyes(ec, (0.041, 0.034, 0.044), C.m("Iris", "#4a2210", 0.08, coat=1.0), 0.030, (-0.002, 0), pupil=0.66, glint=0.24)
    nose = C.m("Nose", "#1c1112", 0.28, coat=0.6, bump=((260, 260, 260), 0.12, 0.002))
    C.add("Body", "Nose", nose_geo((0, -0.392, 1.118), 1.08), nose, (0, -0.38, 1.115))
    z = np.linspace(1.034, 1.090, 8)
    C.add("Body", "Muzzle_Line", sweep(cast(body, np.stack([0 * z, 0 * z - 0.6, z], 1), (0, 1, 0)), 0.0040, 8, up=(1, 0, 0)), C.line, (0, -0.38, 1.06))
    C.mouth = (CAV_C, CAV_R)
    open_mouth(C, "neiro", tongue, C.m("Tongue", "#e0626c", 0.32, coat=0.5, sss=0.1),
               [((s * 0.056, -0.300, 1.024), (0.008, 0.008, 0.013)) for s in (1, -1)])
    lea = C.leather("Leather_Collar", "#3a211b", 0.42)
    path = collar_path()
    C.add("Accessories", "Collar", sweep(path, 0.0125, 10, 2.4, close=True), lea, (0, 0.03, 0.88))
    gold, gold2 = C.m("Metal_Gold", "#f0aa2a", 0.26, metal=1.0), C.m("Metal_Gold_Brushed", "#d8921c", 0.4, metal=1.0, bump=((90, 90, 90), 0.08, 0.002))
    fy = float(path[0, 1])
    cz = 0.735
    y = min(fy, float(cast(solid, V(*[(0, -0.7, cz)]), (0, 1, 0))[0, 1])) - 0.026
    C.add("Accessories", "Tag", lathe([(0.100 * r, yy) for r, yy in COIN], (0, y, cz)), gold2, (0, y, 0.845))
    a = np.arange(22) / 22 * TAU
    C.add("Accessories", "Tag_Ring", sweep(np.stack([0 * a, y + 0.006 + np.cos(a) * 0.017, 0.846 + np.sin(a) * 0.024], 1), 0.0075, 8, 1.7, close=True, up=(1, 0, 0)), gold, (0, y, 0.846))
    plane = lambda P: (y - 0.005) - P[:, 1]
    C.add("Accessories", "Tag_NEIRO", lettering("neiro-tag", "NEIRO", (0, cz), 0.046, plane, (y - 0.02, y + 0.006), faces=300, lift=0.004, weight=0.14, gap=0.10,
                                               key=repr(round(y, 4))), C.m("Print_Black", "#15110f", 0.5), (0, y, cz), subsurf=0)
    return C
