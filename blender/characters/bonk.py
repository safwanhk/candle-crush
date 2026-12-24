"""BONK: yellow Shiba with angry brows, sweatshirt, shorts and a bat."""
from hounds import *

EA, EB = (0.168, 0.035, 1.560), (0.222, 0.015, 1.705)
YELLOW, CREAM, AMBER = srgb("#eda515"), srgb("#fbeccb"), srgb("#a85a14")
EYE_R = (0.047, 0.036, 0.040)


def solid(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.395), (0.312, 0.275, 0.262))
    d = smin(d, ell(Q, (0.130, -0.060, 1.270), (0.190, 0.190, 0.145)), 0.10)
    d = smin(d, ell(Q, (0, -0.255, 1.295), (0.120, 0.13, 0.082)), 0.06)
    d = smin(d, ell(Q, (0.043, -0.328, 1.287), (0.058, 0.062, 0.045)), 0.03)
    d = smin(d, ell(Q, (0, -0.292, 1.232), (0.068, 0.074, 0.04)), 0.03)
    d = smin(d, cap(Q, (0, -0.240, 1.425), (0, -0.345, 1.345), 0.05, 0.036), 0.06)
    d = smin(d, ear(Q, EA, EB, 0.098, 0.038)[0], 0.035)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.15, 0.165), 0.07)


def head(P):
    return smax(solid(P), -ell(mirror(P), (0.116, -0.300, 1.415), (0.046, 0.05, 0.036)), 0.03)


def fur(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.003
    c = np.repeat(YELLOW[None], len(P), 0)
    m = ell(Q, (0.140, -0.215, 1.255), (0.130, 0.16, 0.105))
    m = smin(m, ell(Q, (0.06, -0.33, 1.27), (0.09, 0.12, 0.066)), 0.03)
    m = smin(m, ell(Q, (0, -0.24, 1.215), (0.10, 0.12, 0.050)), 0.03)
    c = paint(c, CREAM, step(0.012, -0.012, m + n))
    _, cup, s = ear(Q, EA, EB, 0.098, 0.038)
    return paint(c, AMBER, 0.75 * step(0.012, -0.002, cup) * step(0.03, 0.06, s))


ROLL = math.radians(58)  # wrist turned so the bat points up and out
GRIP = unit(HAND_F * math.cos(ROLL) - HAND_S * math.sin(ROLL))
PALM = np.cross(GRIP, ARM_D)
PALM = PALM * (1 if PALM @ HAND_S > 0 or PALM[1] < 0 else -1)
HOLD = HAND_O + ARM_D * 0.088 + PALM * 0.040


def fist(P):
    d = P - HAND_O
    q = np.stack([d @ ARM_D, d @ GRIP, d @ PALM], 1)
    r = cap(q, (-0.05, 0, 0), (0.04, 0, 0), 0.052, 0.056)
    r = smin(r, ell(q, (0.070, 0, -0.018), (0.066, 0.074, 0.040)), 0.03)
    for y in (0.046, 0.0, -0.045):
        a = np.radians([-60, -10, 45, 100, 150, 190])
        c = tube(q, [(0.088 + 0.060 * math.cos(t), y, 0.040 + 0.060 * math.sin(t)) for t in a], [0.031, 0.032, 0.032, 0.031, 0.030, 0.028])
        r = smin(r, c, 0.010)
    th = tube(q, [(0.03, 0.045, 0.0), (0.035, 0.080, 0.045), (0.080, 0.074, 0.094), (0.112, 0.055, 0.102)], [0.032, 0.031, 0.030, 0.027])
    return smin(r, th, 0.012)


def shorts(P):
    Q = mirror(P)
    d = tube(Q, [(0.112, 0.014, 0.60), (0.142, 0.006, 0.47), (0.152, 0.004, 0.40)], [0.142, 0.158, 0.160])
    d = smin(d, ell(Q, (0, 0.014, 0.565), (0.240, 0.188, 0.160)), 0.03)
    d = d - 0.004 * np.sin(Q[:, 2] * 60 + 2 * np.sin(Q[:, 0] * 20))
    z = Q[:, 2]
    d = d + 0.004 * np.exp(-((z - 0.436) / 0.004) ** 2)
    d = smax(smax(d, z - 0.64, 0.02), 0.408 - z, 0.012)
    return smax(d, -smax(tube(Q, LEG[:, :3], LEG[:, 3] - 0.002), z - 0.45, 0.01), 0.008)


def bat():
    prof = [(0.020, 0.0), (0.040, 0.004), (0.043, 0.016), (0.036, 0.030), (0.0235, 0.044), (0.0215, 0.10), (0.0225, 0.24), (0.028, 0.36),
            (0.043, 0.50), (0.058, 0.62), (0.066, 0.74), (0.067, 0.86), (0.063, 0.90), (0.050, 0.925), (0.025, 0.935)]
    a = (np.arange(28) + 0.5) / 28 * TAU
    u, w = ARM_D, PALM
    base = HOLD - GRIP * 0.19
    rings = [base + GRIP * h * 0.92 + np.cos(a)[:, None] * r * u + np.sin(a)[:, None] * r * w for r, h in prof]
    return outward(*loft(rings))


def build(x=0.0, parent=None):
    C = Dresser("BONK", x, parent)
    C.basics()
    m_fur, paw, m_nose = dog_mats(C, "#eda515", "#e99f14")
    C.add("Body", "Head", sculpt("bonk-head", head, (-0.37, -0.44, 0.93), (0.37, 0.33, 1.79), 9000, 0.0095, True,
                                 deps=(solid, ear, ear_frame)), m_fur, (0, 0.012, 1.13), fur)
    ec = (cast(solid, V(*[(0.116, -0.6, 1.412)]), (0, 1, 0))[0] + V(0, 0.020, 0)).tolist()
    C.eyes(ec, EYE_R, C.m("Iris", "#0c0608", 0.07, coat=1.0), 0.0315, (-0.006, 0), C.m("Eye_White", "#fbf6ee", 0.15, coat=0.8), glint=0.22)
    C.lids(ec, EYE_R, C.m("Eyelids", "#e79c12", 0.6, sheen=0.3), up=0.012, slope=0.42, k=1.14)
    brow = line_on(solid, [(0.062, 1.434), (0.095, 1.452), (0.130, 1.466), (0.162, 1.472)], 0.0085, out=0.003)
    C.pair("Body", "Brow", brow, C.m("Brow", "#a35e0c", 0.6), (0.11, -0.25, 1.46))
    C.add("Body", "Nose", nose_geo(s=1.05), m_nose, (0, -0.38, 1.345))
    smile(C, head, [(0, 1.268), (0.022, 1.255), (0.058, 1.251), (0.094, 1.260), (0.118, 1.276)], 1.318, C.line)
    left = sculpt("hand", hand, (0.33, -0.20, 0.43), (0.70, 0.13, 0.80), 2600, 0.0065)
    C.add("Body", "Hand_L", left, paw, ARM[-1, :3])
    C.add("Body", "Hand_R", flipx(sculpt("bonk-fist", fist, (0.33, -0.22, 0.42), (0.74, 0.22, 0.84), 2800, 0.0062)), paw, ARM[-1, :3] * V(-1, 1, 1))
    y = C.m("Fabric_Yellow", "#eca30f", 0.75, sheen=0.3, bump=CLOTH)
    C.hoodie(y, pocket=False)
    C.add("Clothing", "Print_BONK", lettering("bonk-print", "BONK", (0, 0.800), 0.116, hoodie, (-0.31, -0.10), weight=0.118, gap=0.09,
                                             back=chest_back, deps=(hoodie, trunk)), C.m("Print_Black", "#17120c", 0.55), (0, -0.21, 0.8), subsurf=0)
    C.add("Clothing", "Shorts", sculpt("bonk-shorts", shorts, (-0.35, -0.21, 0.36), (0.35, 0.24, 0.68), 5000, 0.0082, True), y, (0, 0.014, 0.58))
    leg = sculpt("pants", pants, (-0.33, -0.20, 0.14), (0.33, 0.22, 0.68), 6500, 0.0085, True)
    C.add("Clothing", "Leggings", leg, C.m("Fabric_Leggings", "#1a181d", 0.7, sheen=0.25, bump=CLOTH), (0, 0.014, 0.58))
    g, w = C.leather("Leather_Yellow", "#eba512"), C.m("Rubber_White", "#f2ece2", 0.42)
    cream = C.leather("Leather_Cream", "#f3dcc0")
    C.shoes(Upper=g, Tongue=cream, Midsole=w, Outsole=C.m("Rubber_Yellow", "#d08c0c", 0.5), Panels=cream, Stripe=C.m("Stripe", "#fff6e6", 0.6),
            Collar=g, Laces=C.m("Lace", "#d9900f", 0.75))
    wood = C.m("Wood", "#5a2f20", 0.42, coat=0.35, bump=((14, 90, 14), 0.25, 0.003))
    C.add("Accessories", "Bat", flipx(bat()), wood, HOLD * V(-1, 1, 1))
    return C
