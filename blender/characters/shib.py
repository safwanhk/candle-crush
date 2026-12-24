"""SHIB: happy open mouth, red hoodie with a Shiba badge, curled tail."""
from hounds import *

EA, EB = (0.172, 0.035, 1.545), (0.236, 0.015, 1.700)
CAV_C, CAV_R = (0, -0.335, 1.212), (0.106, 0.120, 0.076)
ORANGE, DEEP, CREAM, PINK = srgb("#dd8630"), srgb("#b9601f"), srgb("#f8e6cb"), srgb("#c98672")


def solid(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.40), (0.296, 0.262, 0.240))
    d = smin(d, ell(Q, (0.140, -0.065, 1.262), (0.185, 0.185, 0.145)), 0.09)
    d = smin(d, ell(Q, (0, -0.255, 1.305), (0.122, 0.13, 0.076)), 0.06)
    d = smin(d, ell(Q, (0.050, -0.325, 1.297), (0.062, 0.064, 0.042)), 0.03)
    d = smin(d, ell(Q, (0, -0.225, 1.165), (0.135, 0.130, 0.068)), 0.05)
    d = smin(d, cap(Q, (0, -0.235, 1.425), (0, -0.345, 1.350), 0.05, 0.036), 0.06)
    d = smin(d, ell(Q, (0.108, -0.205, 1.497), (0.055, 0.04, 0.03)), 0.05)
    d = smin(d, ear(Q, EA, EB, 0.112, 0.040)[0], 0.035)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.15, 0.165), 0.07)


def cavity(P):
    return jaw_cut(mirror(P), CAV_C, CAV_R, 1.250, 2.0)


def head(P):
    d = smax(solid(P), -cavity(P), 0.010)
    return smax(d, -ell(mirror(P), (0.116, -0.290, 1.418), (0.042, 0.05, 0.042)), 0.03)


def tongue(P):
    d = tube(P, [(0, -0.24, 1.170), (0, -0.335, 1.168), (0, -0.385, 1.140)], [0.054, 0.054, 0.042])
    d = smax(d, np.abs(P[:, 2] - 1.168 + 2.6 * np.maximum(-0.335 - P[:, 1], 0) ** 1.35 * 1.4) - 0.013, 0.012)
    return d + 0.004 * np.exp(-(P[:, 0] / 0.005) ** 2)


def fur(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.007 + wobble(P, 140) * 0.004
    c = np.repeat(ORANGE[None], len(P), 0)
    m = ell(Q, (0.160, -0.175, 1.232), (0.160, 0.18, 0.140))
    m = smin(m, ell(Q, (0.06, -0.33, 1.27), (0.09, 0.12, 0.075)), 0.03)
    m = smin(m, cap(Q, (0, -0.2, 1.2), (0, -0.2, 0.95), 0.15), 0.04)
    c = paint(c, CREAM, step(0.022, -0.022, m + n))
    c = paint(c, CREAM, 0.95 * step(0.012, -0.012, ell(Q, (0.092, -0.215, 1.515), (0.046, 0.07, 0.030)) + n * 0.7))
    c = paint(c, srgb("#3a1d10"), 0.7 * step(0.010, -0.006, ell(Q, (0.116, -0.262, 1.418), (0.048, 0.05, 0.045))))
    _, cup, s = ear(Q, EA, EB, 0.112, 0.040)
    c = paint(c, PINK, step(0.012, -0.002, cup) * step(0.03, 0.06, s))
    return mouth_paint(c, P, solid, 1.31)


TAIL = spline([(0, 0.17, 0.60, 0.045), (0.02, 0.27, 0.62, 0.062), (0.05, 0.325, 0.70, 0.072), (0.085, 0.29, 0.775, 0.066),
               (0.105, 0.225, 0.770, 0.040), (0.105, 0.20, 0.740, 0.020)], 22)


def tail(P):
    d = tube(P, TAIL[:, :3], TAIL[:, 3])
    return d - 0.004 * wobble(P, 45)


def build(x=0.0, parent=None):
    C = Dresser("SHIB", x, parent)
    C.basics()
    m_fur, paw, m_nose = dog_mats(C, "#dd8630", "#f3dcb8")
    C.add("Body", "Head", sculpt("shib-head", head, (-0.37, -0.44, 0.93), (0.37, 0.33, 1.79), 9000, 0.0095, True,
                                 deps=(solid, cavity, jaw_cut, ear, ear_frame)), m_fur, (0, 0.012, 1.13), fur)
    ec = cast(solid, V(*[(0.116, -0.6, 1.418)]), (0, 1, 0))[0] + V(0, 0.018, 0)
    C.eyes(ec.tolist(), (0.047, 0.038, 0.051), rad=0.034, glint=0.24)
    C.add("Body", "Nose", nose_geo((0, -0.394, 1.357)), m_nose, (0, -0.38, 1.35))
    C.mouth = (CAV_C, CAV_R)
    open_mouth(C, "shib", tongue, C.m("Tongue", "#e0606a", 0.32, coat=0.5, sss=0.1),
               [((s * 0.062, -0.322, 1.246), (0.009, 0.009, 0.015)) for s in (1, -1)])
    z = np.linspace(1.262, 1.325, 8)
    C.add("Body", "Muzzle_Line", sweep(cast(head, np.stack([0 * z, 0 * z - 0.6, z], 1), (0, 1, 0)), 0.0042, 8, up=(1, 0, 0)), C.line, (0, -0.38, 1.29))
    C.add("Body", "Tail", sculpt("shib-tail", tail, (-0.10, 0.08, 0.52), (0.22, 0.44, 0.88), 1800, 0.009), C.m("Fur_Tail", "#f3dcb8", 0.62, sheen=0.35, bump=((60, 60, 60), 0.3, 0.004)), (0, 0.17, 0.60))
    C.hands(paw)
    red = C.m("Fabric_Hoodie", "#cf1b1d", 0.75, sheen=0.3, bump=CLOTH)
    C.hoodie(red, C.m("Cord", "#e0962a", 0.6), pocket=False)
    p = (0, -0.21, 0.80)
    disc = decal("shib-badge", lambda q: oval2(q, (0, 0.780), (0.108, 0.108)), hoodie, (-0.125, -0.30, 0.66), (0.125, -0.10, 0.90), 1500, 0.0024,
                 back=chest_back, deps=(hoodie, oval2, trunk), key="r1", sym=True)
    C.add("Clothing", "Badge_Disc", disc, C.m("Badge_Red", "#7d0f14", 0.6), p, subsurf=0)
    mats = dict(Fur=C.m("Badge_Orange", "#e98a2c", 0.5), Cream=C.m("Badge_Cream", "#fff3e0", 0.5), Ink=C.m("Badge_Ink", "#1a0c0a", 0.5))
    face_badge(C, "Clothing", "shib-face", "Badge", hoodie, 0, 0.776, 0.102, chest_back, mats, p, -0.31, -0.10, deps=(hoodie, trunk, chest_back))
    C.pants(C.m("Fabric_Pants", "#1d1b24", 0.8, sheen=0.25, bump=CLOTH), C.m("Fabric_Stripe", "#d99a1f", 0.5, bump=CLOTH))
    r, w = C.leather("Leather_Red", "#cc1a1c"), C.m("Rubber_White", "#efecec", 0.42)
    C.shoes(Upper=r, Tongue=C.leather("Leather_White", "#eeeaea"), Midsole=w, Outsole=C.m("Rubber_Red", "#b51518", 0.5),
            Panels=C.leather("Leather_Black", "#19171b"), Stripe=w, Collar=r, Laces=C.m("Lace", "#f3efe9", 0.75))
    return C
