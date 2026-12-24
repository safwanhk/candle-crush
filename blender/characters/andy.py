"""ANDY: the human kid, trucker cap, sunglasses, white tee."""
from hounds import *

SKIN, BLUSH = srgb("#eaa878"), srgb("#dc8258")


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.022, 1.420), (0.236, 0.232, 0.225))
    d = smin(d, ell(Q, (0.070, -0.060, 1.300), (0.150, 0.160, 0.122)), 0.09)
    d = smin(d, ell(Q, (0, -0.130, 1.232), (0.066, 0.066, 0.042)), 0.06)
    d = smax(d, -ell(Q, (0.092, -0.262, 1.400), (0.050, 0.040, 0.040)), 0.035)
    d = smin(d, ell(Q, (0, -0.222, 1.342), (0.030, 0.040, 0.026)), 0.025)
    # ears
    e = ell(Q, (0.248, 0.040, 1.368), (0.034, 0.050, 0.066))
    e = smax(e, -ell(Q, (0.274, 0.018, 1.370), (0.020, 0.026, 0.040)), 0.012)
    d = smin(d, e, 0.018)
    d = smin(d, cap(Q, (0, 0.030, 1.24), (0, 0.020, 1.05), 0.082, 0.092), 0.05)
    return smin(d, ell(Q, (0, 0.015, 1.02), (0.17, 0.115, 0.07)), 0.05)


def skin(P):
    Q = mirror(P)
    c = np.repeat(SKIN[None], len(P), 0)
    c = paint(c, BLUSH, 0.45 * step(0.03, -0.03, ell(Q, (0.125, -0.175, 1.312), (0.05, 0.06, 0.04))))
    c = paint(c, BLUSH, 0.40 * step(0.02, -0.02, ell(Q, (0, -0.25, 1.342), (0.03, 0.04, 0.026))))
    return paint(c, BLUSH, 0.6 * step(0.008, -0.006, ell(Q, (0.274, 0.018, 1.370), (0.022, 0.028, 0.042))))


def hair(P):
    Q = mirror(P)
    a = np.arctan2(Q[:, 0], Q[:, 1])
    d = ell(Q, (0, 0.036, 1.425), (0.262, 0.252, 0.222))
    d = d - 0.006 * np.sin(a * 17 + Q[:, 2] * 22)
    low = 1.300 + 0.018 * np.sin(a * 9) + 0.10 * step(1.55, 1.9, a) # nape line, shorter over the ears
    d = smax(d, low - Q[:, 2], 0.012)
    front = -(Q[:, 1] + 0.055 + 0.9 * np.maximum(1.42 - Q[:, 2], 0) * 0.55)
    d = smax(d, front, 0.015)
    d = smax(d, -ell(Q, (0.262, 0.030, 1.365), (0.060, 0.062, 0.072)), 0.01)
    # side lock in front of the ear and flicks at the nape
    d = smin(d, tube(Q, [(0.226, -0.050, 1.46), (0.226, -0.070, 1.39), (0.205, -0.090, 1.335)], [0.030, 0.024, 0.006]), 0.015)
    for x0, k in ((0.05, 1.0), (0.13, 1.0), (0.20, 0.8)):
        d = smin(d, tube(Q, [(x0, 0.23 - x0 * 0.5, 1.36), (x0 * 1.1, 0.262 - x0 * 0.55, 1.29), (x0 * 1.2, 0.285 - x0 * 0.6, 1.245)], [0.042 * k, 0.030 * k, 0.006]), 0.02)
    fringe = tube(Q, [(0.03, -0.20, 1.52), (0.09, -0.215, 1.485), (0.15, -0.185, 1.462)], [0.026, 0.020, 0.006])
    return smin(d, fringe, 0.015)


def cap_dome(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.030, 1.500), (0.276, 0.280, 0.205))
    seam = np.minimum(np.abs(Q[:, 0]), np.abs(np.abs(Q[:, 0]) - 0.150 - 0.10 * (1.70 - Q[:, 2])))
    d = d + 0.003 * np.exp(-(seam / 0.004) ** 2)
    d = smax(d, 1.492 - Q[:, 2], 0.010)
    return smin(d, ell(Q, (0, 0.030, 1.706), (0.020, 0.020, 0.012)), 0.004)


def visor(P):
    x, y, z = P[:, 0], P[:, 1] + 0.165, P[:, 2]
    e = oval2(np.stack([x, y], 1), (0, 0), (0.232, 0.255))
    s = 1.506 - 1.15 * x ** 2 + 0.10 * y
    d = smax(smax(e, np.abs(z - s) - 0.0085, 0.010), y - 0.06, 0.01)
    return smax(d, -ell(P, (0, 0.030, 1.490), (0.258, 0.262, 0.190)), 0.004)


def tee(P):
    Q = mirror(P)
    d = short_sleeve(Q, body_shell(Q, 0.545, 0.35), 0.0)
    a = np.arctan2(Q[:, 0], -(Q[:, 1] - 0.015))
    r = np.linalg.norm(Q[:, :2] - V(0, 0.015), axis=1)
    z = 1.082 + 0.030 * np.sin(a) ** 2
    return smin(d, np.sqrt((r - 0.112) ** 2 + (Q[:, 2] - z) ** 2) - 0.015, 0.006)


def build(x=0.0, parent=None):
    C = Dresser("ANDY", x, parent)
    C.basics()
    m_skin = C.m("Skin", "#eaa878", 0.48, sheen=0.1, sss=0.14, vcol=True, bump=SKIN_BUMP)
    limb = C.m("Skin_Arms", "#e8a474", 0.48, sheen=0.1, sss=0.14)
    m_hair = C.m("Hair", "#3a2115", 0.45, coat=0.2, bump=((200, 200, 30), 0.35, 0.003))
    C.add("Body", "Head", sculpt("andy-head", head, (-0.32, -0.30, 0.94), (0.32, 0.30, 1.68), 8000, 0.0085, True), m_skin, (0, 0.02, 1.13), skin)
    C.add("Body", "Hair", sculpt("andy-hair", hair, (-0.31, -0.27, 1.21), (0.31, 0.33, 1.68), 5000, 0.0085, True), m_hair, (0, 0.03, 1.42))
    ec = (cast(head, V(*[(0.092, -0.6, 1.398)]), (0, 1, 0))[0] + V(0, 0.018, 0)).tolist()
    C.eyes(ec, (0.038, 0.030, 0.036), C.m("Iris", "#5a3018", 0.08, coat=1.0), 0.0235, (-0.002, 0), C.m("Eye_White", "#fbf7f2", 0.15, coat=0.8), pupil=0.55, glint=0.24)
    brow = line_on(head, [(0.048, 1.452), (0.080, 1.468), (0.115, 1.466), (0.148, 1.448)], 0.0100, out=0.003)
    C.pair("Body", "Brow", brow, m_hair, (0.10, -0.2, 1.46))
    m = spline([(-0.078, 0, 1.292), (-0.045, 0, 1.268), (0, 0, 1.258), (0.045, 0, 1.268), (0.078, 0, 1.292)], 30)
    m[:, 1] = -0.6
    ends = [line_on(head, [(s * 0.072, 1.300), (s * 0.083, 1.293), (s * 0.088, 1.282)], 0.0036, 8) for s in (1, -1)]
    C.add("Body", "Mouth", merge(sweep(cast(head, m, (0, 1, 0)), 0.0048, 8, taper=np.sin(np.linspace(0.25, math.pi - 0.25, 30)) ** 0.5), *ends),
          C.m("Mouth", "#7a2f1c", 0.5), (0, -0.2, 1.27))
    C.arms(limb)
    white = C.m("Fabric_Tee", "#ece8ec", 0.8, sheen=0.25, bump=CLOTH)
    C.add("Clothing", "Tee", sculpt("andy-tee", tee, (-0.48, -0.27, 0.51), (0.48, 0.29, 1.18), 9000, 0.0082, True,
                                   deps=(trunk, arm_axis, body_shell, short_sleeve)), white, (0, 0.012, 0.56))
    C.add("Clothing", "Print_ANDY", lettering("andy-print", "ANDY", (0, 0.850), 0.108, tee, (-0.31, -0.09), weight=0.118, gap=0.09,
                                             back=chest_back, deps=(tee, trunk)), C.m("Print_Black", "#141215", 0.55), (0, -0.2, 0.85), subsurf=0)
    C.pants(C.m("Fabric_Pants", "#211c22", 0.8, sheen=0.25, bump=CLOTH))
    r, w = C.leather("Leather_Red", "#c2161d"), C.m("Rubber_White", "#eeeaec", 0.42)
    lw = C.leather("Leather_White", "#eae6e8")
    C.shoes(Upper=r, Tongue=r, Midsole=w, Outsole=C.m("Rubber_Red", "#ab1218", 0.5), Panels=lw, Stripe=w, Collar=r, Laces=C.m("Lace", "#f3efe9", 0.75))
    red = C.m("Fabric_Cap_Red", "#bf1720", 0.6, sheen=0.3, bump=CLOTH)
    capw = C.m("Fabric_Cap_White", "#efebec", 0.65, sheen=0.3, bump=CLOTH)
    B = ((-0.30, -0.28, 1.46), (0.30, 0.33, 1.74))
    piv = (0, 0.03, 1.50)
    C.add("Accessories", "Cap", sculpt("andy-cap", cap_dome, *B, 4200, 0.0075, True), red, piv)
    # white front panels, sewn over the dome
    a = np.radians(np.linspace(-47, 47, 13))
    low = np.stack([np.sin(a) * 0.42, 0.03 - np.cos(a) * 0.42, 0 * a + 1.530], 1)
    top = np.stack([np.linspace(-0.085, 0.085, 13), 0 * a + 0.010, 0 * a + 1.95], 1)
    front = patch(cap_dome, low, top, lambda P: V(0, 0.03, 1.50) - P, 34, 22, 0.0045)
    C.add("Accessories", "Cap_Front", front, capw, piv)
    C.add("Accessories", "Cap_Visor", sculpt("andy-visor", visor, (-0.26, -0.45, 1.38), (0.26, -0.06, 1.54), 1800, 0.006, True, deps=(oval2,)), red, piv)
    arch = lambda q: smax(oval2(q, (0, 1.560), (0.066, 0.058)), 1.560 - q[:, 1], 0.006)
    patch_ = decal("andy-arch", arch, cap_dome, (-0.09, -0.30, 1.53), (0.09, -0.06, 1.64), 420, 0.0095, deps=(cap_dome, oval2), key="a1", sym=True)
    C.add("Accessories", "Cap_Patch", patch_, red, (0, -0.2, 1.58), subsurf=0)
    C.sunglasses(head, scale=(0.84, 0.84, 0.86), move=(0, 0.035, 0.170))
    return C
