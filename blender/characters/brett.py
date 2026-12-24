"""BRETT: blue bear-eared frog in a cap and long tee."""
from wardrobe import *

EYE_C, EYE_R = (0.118, -0.190, 1.405), (0.114, 0.110, 0.080)


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.022, 1.375), (0.302, 0.268, 0.225))
    d = smin(d, ell(Q, (0.115, -0.07, 1.262), (0.222, 0.21, 0.140)), 0.09)
    d = smin(d, ell(Q, (0, -0.165, 1.250), (0.215, 0.165, 0.105)), 0.07)
    d = smin(d, ell(Q, (0.120, -0.105, 1.420), (0.142, 0.150, 0.115)), 0.05)
    ear = ell(Q, (0.228, 0.045, 1.595), (0.085, 0.050, 0.092))
    ear = smax(ear, -ell(Q, (0.232, -0.012, 1.597), (0.050, 0.030, 0.056)), 0.015)
    d = smin(d, ear, 0.03)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.14, 0.160), 0.07)


def mouth_path(dz):
    x = np.linspace(-0.232, 0.232, 25)
    t = (x / 0.232) ** 2
    z = 1.218 + 0.060 * t ** 1.2 + dz * (1 - t ** 2)
    return cast(head, np.stack([x, 0 * x - 0.6, z], 1), (0, 1, 0)) + V(0, 0.006, 0)


LIP_U, LIP_L = mouth_path(0.026), mouth_path(-0.028)
LIP_R = 0.0285 - 0.010 * np.abs(np.linspace(-1, 1, 25)) ** 3


def lips(P):
    return smin(tube(P, LIP_U, LIP_R), tube(P, LIP_L, LIP_R), 0.012)


def big_arm(P):
    d = tube(P, ARM[:, :3], np.linspace(0.082, 0.070, 14))
    s, _ = arm_axis(P)
    return smin(smax(d, 0.06 - s, 0.02), hand(P), 0.04)


def tee(P):
    Q = mirror(P)
    d = short_sleeve(Q, body_shell(Q, 0.50, 0.45), 0.004)
    a = np.arctan2(Q[:, 0], -(Q[:, 1] - 0.008))
    z = 1.012 + 0.066 * np.where(np.cos(a) < 0, 1, np.sin(a) ** 2)  # scooped in front only
    dz = Q[:, 2] - np.clip(Q[:, 2], 1.0, z)
    r = np.linalg.norm(Q[:, :2] - V(0, 0.008), axis=1)
    d = smax(d, -np.maximum(r - 0.150, 1.02 - Q[:, 2]), 0.010)  # open neck
    return smin(d, np.sqrt((r - 0.166) ** 2 + dz ** 2) - 0.016, 0.014)


def crown(P):
    Q = mirror(P) - V(0, 0.030, 1.560)
    d = ell(Q, (0, 0, 0), (0.236, 0.240, 0.165))
    d = d + 0.0025 * np.exp(-(Q[:, 0] / 0.004) ** 2)
    d = smax(d, -0.004 - Q[:, 2] - 0.10 * Q[:, 1], 0.010)
    return smin(d, ell(Q, (0, 0, 0.165), (0.018, 0.018, 0.010)), 0.004)


def brim(P):
    x, y, z = P[:, 0], P[:, 1] + 0.105, P[:, 2]
    e = oval2(np.stack([x, y], 1), (0, 0), (0.228, 0.262))
    s = 1.578 - 1.1 * x ** 2 + 0.05 * y
    return smax(smax(e, np.abs(z - s) - 0.0085, 0.010), y - 0.05, 0.01)


def skin(P):
    Q = mirror(P)
    c = np.repeat(srgb("#1767e0")[None], len(P), 0)
    w = step(0.03, -0.01, ell(Q, EYE_C, V(*EYE_R) * 1.12))[:, None] * 0.4
    c = c * (1 - w) + srgb("#0d47ad") * w
    w = step(0.012, -0.004, ell(Q, (0.232, -0.012, 1.597), (0.050, 0.030, 0.056)))[:, None] * 0.5
    return c * (1 - w) + srgb("#0d47ad") * w


def build(x=0.0, parent=None):
    C = Dresser("BRETT", x, parent)
    C.basics()
    blue = C.m("Skin", "#1767e0", 0.30, coat=0.35, sss=0.05, vcol=True, bump=SKIN_BUMP)
    limb = C.m("Skin_Limbs", "#1767e0", 0.30, coat=0.35, sss=0.05)
    lid = C.m("Eyelids", "#1259c8", 0.32, coat=0.3)
    lip = C.m("Lips", "#bd5a38", 0.32, coat=0.4, sss=0.05)
    navy = C.m("Fabric_Tee", "#143a8c", 0.75, sheen=0.25, bump=CLOTH)
    pant = C.m("Fabric_Pants", "#161c33", 0.8, sheen=0.25, bump=CLOTH)
    capm = C.m("Fabric_Cap", "#1530b8", 0.6, sheen=0.3, bump=CLOTH)
    white = C.m("Eye_White", "#f4f3f2", 0.12, coat=0.8)
    iris = C.m("Iris", "#0a0c1a", 0.07, coat=1.0)
    C.add("Body", "Head", sculpt("brett-head", head, (-0.37, -0.40, 0.93), (0.37, 0.33, 1.72), 8000, 0.0095, True), blue, (0, 0.012, 1.13), skin)
    C.eyes(EYE_C, EYE_R, iris, 0.056, (-0.006, -0.004), white, glint=0.17)
    C.lids(EYE_C, EYE_R, lid, up=0.034, low=-0.046, slope=-0.12, k=1.12)
    C.add("Body", "Lips", sculpt("brett-lips", lips, (-0.30, -0.40, 1.12), (0.30, -0.02, 1.36), 2200, 0.0065, True), lip, (0, -0.32, 1.22))
    C.arms(limb, big_arm)
    C.add("Clothing", "Tee", sculpt("brett-tee", tee, (-0.48, -0.27, 0.46), (0.48, 0.29, 1.16), 9600, 0.0080, True,
                                   deps=(trunk, arm_axis, body_shell, short_sleeve)), navy, (0, 0.012, 0.56))
    C.pants(pant)
    C.add("Accessories", "Cap", sculpt("brett-cap", crown, (-0.27, -0.25, 1.51), (0.27, 0.31, 1.77), 3200, 0.008, True), capm, (0, 0.03, 1.565))
    C.add("Accessories", "Cap_Brim", sculpt("brett-brim", brim, (-0.26, -0.41, 1.47), (0.26, -0.02, 1.62), 1500, 0.0055, True, deps=(oval2,)), capm, (0, -0.12, 1.57))
    s = lambda q: oval2(q, (0, 1.640), (0.036, 0.040))
    lo, hi = (-0.06, -0.26, 1.58), (0.06, -0.05, 1.70)
    ring = decal("brett-badge", s, crown, lo, hi, 400, 0.004, deps=(crown, oval2), key="b1")
    inner = decal("brett-badge2", lambda q: oval2(q, (0, 1.640), (0.028, 0.032)), crown, lo, hi, 300, 0.0062, deps=(crown, oval2), key="b2")
    star = decal("brett-badge3", lambda q: smin(seg2(q, (-0.012, 1.628), (0.012, 1.652), 0.005), seg2(q, (0.012, 1.628), (-0.012, 1.652), 0.005), 0.004),
                 crown, lo, hi, 200, 0.0085, h=0.002, deps=(crown, seg2), key="b3")
    p = (0, -0.16, 1.64)
    C.add("Accessories", "Cap_Badge_Rim", ring, C.m("Badge_White", "#dfe8ff", 0.4), p, subsurf=0)
    C.add("Accessories", "Cap_Badge", inner, C.m("Badge_Blue", "#2b6ff0", 0.35), p, subsurf=0)
    C.add("Accessories", "Cap_Badge_Mark", star, C.m("Badge_Orange", "#f08a2a", 0.4), p, subsurf=0)
    b, w = C.leather("Leather_Blue", "#1a5fe0"), C.m("Rubber_White", "#eeedf4", 0.42)
    lace = C.m("Lace", "#dfe9fb", 0.75)
    C.shoes(Upper=b, Tongue=b, Midsole=w, Outsole=w, Panels=C.leather("Leather_Dark_Blue", "#113f9f"), Stripe=lace,
            Collar=b, Laces=lace, toecap=C.leather("Leather_White", "#eceaf0"))
    return C
