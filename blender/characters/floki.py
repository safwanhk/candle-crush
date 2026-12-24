"""FLOKI: Viking Shiba with horned helmet, cape, tunic, belt and boots."""
from hounds import *

CAV_C, CAV_R = (0, -0.335, 1.226), (0.078, 0.110, 0.054)
ORANGE, CREAM = srgb("#dd7f22"), srgb("#f8efe4")
EYE_R = (0.044, 0.036, 0.039)


def solid(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.40), (0.286, 0.256, 0.235))
    d = smin(d, ell(Q, (0.150, -0.060, 1.262), (0.190, 0.180, 0.140)), 0.09)
    d = smin(d, ell(Q, (0, -0.255, 1.305), (0.120, 0.13, 0.078)), 0.06)
    d = smin(d, ell(Q, (0.046, -0.325, 1.295), (0.058, 0.062, 0.042)), 0.03)
    d = smin(d, ell(Q, (0, -0.235, 1.188), (0.112, 0.120, 0.058)), 0.05)
    d = smin(d, cap(Q, (0, -0.235, 1.425), (0, -0.345, 1.350), 0.05, 0.036), 0.06)
    # cheek tufts
    d = smin(d, cap(Q, (0.27, -0.03, 1.28), (0.335, -0.01, 1.215), 0.055, 0.016), 0.04)
    d = smin(d, cap(Q, (0.26, -0.02, 1.23), (0.300, 0.0, 1.150), 0.055, 0.016), 0.04)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.15, 0.165), 0.07)


def cavity(P):
    return jaw_cut(mirror(P), CAV_C, CAV_R, 1.250, 2.8)


def head(P):
    d = smax(solid(P), -cavity(P), 0.010)
    return smax(d, -ell(mirror(P), (0.112, -0.292, 1.402), (0.044, 0.05, 0.036)), 0.03)


def tongue(P):
    d = ell(P, (0, -0.300, 1.190), (0.048, 0.072, 0.020))
    return d + 0.003 * np.exp(-(P[:, 0] / 0.005) ** 2)


def fur(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.007 + wobble(P, 140) * 0.004
    c = np.repeat(ORANGE[None], len(P), 0)
    m = ell(Q, (0.170, -0.165, 1.235), (0.175, 0.20, 0.125))
    m = smin(m, ell(Q, (0.06, -0.33, 1.27), (0.09, 0.12, 0.070)), 0.03)
    m = smin(m, ell(Q, (0, -0.30, 1.18), (0.13, 0.13, 0.075)), 0.04)
    c = paint(c, CREAM, step(0.020, -0.020, m + n))
    c = paint(c, srgb("#f0a23c"), 0.8 * step(0.012, -0.012, ell(Q, (0.095, -0.215, 1.478), (0.050, 0.07, 0.022)) + n * 0.7))
    return mouth_paint(paint(c, srgb("#3a1d10"), 0.6 * step(0.010, -0.006, ell(Q, (0.112, -0.262, 1.402), (0.048, 0.05, 0.040)))), P, solid, 1.31)


def helmet(P):
    Q = mirror(P)
    r = np.linalg.norm((Q - V(0, 0.030, 0))[:, :2] / V(0.330, 0.310), axis=1)
    rim = 1.478 - 0.13 * (Q[:, 1] - 0.03) * step(-0.25, 0.20, Q[:, 1])  # lower at the back
    d = ell(Q, (0, 0.030, 1.440), (0.322, 0.302, 0.292))
    d = d - 0.030 * step(0.075, 0.0, Q[:, 2] - rim) ** 1.5  # flared brim
    ridge = np.exp(-((Q[:, 0] - 0.0) / 0.040) ** 4) * 0.012 + np.exp(-((Q[:, 0] - 0.15) / 0.010) ** 2) * 0.004
    d = d - ridge * step(1.56, 1.60, Q[:, 2])
    d = smax(d, rim - Q[:, 2], 0.008)
    inner = ell(Q, (0, 0.030, 1.440), (0.302, 0.282, 0.270)) - 0.028 * step(0.075, 0.0, Q[:, 2] - rim) ** 1.5
    return smax(d, -smax(inner, 1.30 - Q[:, 2], 0.01), 0.006)


def helmet_band(P):
    Q = mirror(P)
    rim = 1.478 - 0.13 * (Q[:, 1] - 0.03) * step(-0.25, 0.20, Q[:, 1])
    d = ell(Q, (0, 0.030, 1.440), (0.322, 0.302, 0.292)) - 0.030 * step(0.075, 0.0, Q[:, 2] - rim) ** 1.5
    t = np.abs(Q[:, 2] - rim - 0.052) - 0.030
    return smax(smax(d - 0.010, t, 0.006), -(d + 0.008), 0.004)


HORN = spline([(0.265, 0.03, 1.560, 0.078), (0.345, 0.025, 1.565, 0.074), (0.420, 0.015, 1.600, 0.064), (0.458, 0.005, 1.675, 0.050),
               (0.450, 0.0, 1.755, 0.032), (0.418, 0.0, 1.820, 0.010)], 22)


def horn(P):
    d = tube(P, HORN[:, :3], HORN[:, 3])
    s = np.linalg.norm(P - V(0.25, 0.03, 1.55), axis=1)
    return d - 0.0015 * np.sin(s * 110)


def armour(Q, off=0.030):
    z = Q[:, 2]
    d = trunk(Q) - off
    skirt = step(0.66, 0.40, z)
    r = np.linalg.norm((Q[:, :2] - V(0, 0.012)) * V(1, 1.28), axis=1)
    d = smin(d, smax((r - 0.262 - 0.055 * skirt) * 0.9, z - 0.66, 0.05), 0.04)
    return d - 0.004 * skirt * np.cos(np.arctan2(Q[:, 0], Q[:, 1]) * 14)


def tunic(P):
    Q = mirror(P)
    d = smax(armour(Q), 0.425 - Q[:, 2], 0.010)
    s, _ = arm_axis(Q)
    pad = smax(tube(Q, ARM[:, :3], ARM[:, 3] + 0.004), s - 0.135, 0.014)
    d = smin(d, pad, 0.04)
    d = smax(d, -smax(armour(Q, 0.006) + 0.024, Q[:, 2] - 0.62, 0.01), 0.008)
    return d


def hem(P):
    Q = mirror(P)
    d = armour(Q)
    return smax(smax(d - 0.009, np.abs(Q[:, 2] - 0.442) - 0.018, 0.005), -(d + 0.008), 0.004)


def belt(P):
    Q = mirror(P)
    d = armour(Q)
    return smax(smax(d - 0.013, np.abs(Q[:, 2] - 0.655) - 0.036, 0.006), -(d + 0.008), 0.004)


def legs(P):
    Q = mirror(P)
    d = tube(Q, LEG[:, :3], np.interp(np.linspace(0, 1, 14), [0, 0.5, 1], [0.108, 0.094, 0.066]))
    return smin(d, ell(Q, (0, 0.014, 0.56), (0.19, 0.145, 0.10)), 0.03)


def bracer(P):
    s, _ = arm_axis(P)
    d = tube(P, ARM[:, :3], np.linspace(0.092, 0.080, 14))
    d = smax(d, np.abs(s - 0.335) - 0.060, 0.010) - 0.004 * np.exp(-((np.abs(s - 0.335) - 0.050) / 0.008) ** 2)
    return smax(d, -tube(P, ARM[:, :3], np.linspace(0.080, 0.062, 14)), 0.006)


SCARF = spline([(0.0, -0.205, 0.975, 0.036), (0.075, -0.195, 1.005, 0.046), (0.150, -0.155, 1.060, 0.054), (0.215, -0.06, 1.100, 0.060),
                (0.220, 0.06, 1.110, 0.064), (0.13, 0.165, 1.12, 0.066), (-0.02, 0.195, 1.12, 0.066)], 20)


def scarf(P):
    Q = mirror(P)
    d = tube(Q, SCARF[:, :3], SCARF[:, 3])
    a = np.arctan2(Q[:, 0], -Q[:, 1])
    return d - 0.0045 * np.sin(Q[:, 2] * 60 + 5 * a)


def cape():
    """Hangs from the shoulders to the ankles with soft folds."""
    rows, trim = [], []
    for t in np.linspace(0, 1, 26):
        u = np.linspace(-1, 1, 49)
        z = 1.075 - 1.02 * t
        w = 0.235 + 0.285 * t ** 0.8
        y = 0.175 + 0.20 * t ** 0.9 - (0.20 + 0.06 * t) * np.abs(u) ** 2.2
        wave = (0.006 + 0.030 * t) * np.sin(u * 13) * (1 - 0.3 * np.abs(u))
        rows.append(np.stack([u * w, y + wave, 0 * u + z + 0.030 * (1 - np.abs(u)) * (1 - t) + 0.03 * t * np.abs(u) ** 3], 1))
    R = np.array(rows, np.float32)
    left = R[:, -5:].copy()
    return cloth_sheet(R, 0.014), cloth_sheet(left, 0.024)


def build(x=0.0, parent=None):
    C = Dresser("FLOKI", x, parent)
    C.basics()
    m_fur, _, m_nose = dog_mats(C, "#dd7f22", "#dd7f22")
    m_limb = C.m("Fur_Limbs", "#dd7f22", 0.6, sheen=0.35, sss=0.06, bump=((120, 120, 50), 0.25, 0.004))
    glove = C.m("Fur_White", "#efecee", 0.55, sheen=0.3, sss=0.08, bump=((120, 120, 60), 0.12, 0.003))
    iron = C.m("Iron", "#33323a", 0.42, metal=0.85, bump=((60, 60, 60), 0.10, 0.003))
    band = C.m("Iron_Dark", "#25242b", 0.36, metal=0.85)
    gold = C.m("Metal_Gold", "#e0a12c", 0.28, metal=1.0)
    gold2 = C.m("Metal_Gold_Brushed", "#b3761a", 0.45, metal=1.0, bump=((90, 90, 90), 0.08, 0.002))
    ivory = C.m("Horn", "#c96f1e", 0.36, coat=0.4, bump=((30, 30, 120), 0.15, 0.003))
    blue = C.m("Fabric_Cape", "#123a9c", 0.7, sheen=0.4, bump=CLOTH)
    trim = C.m("Fabric_Trim", "#b08a4a", 0.6, sheen=0.2, bump=CLOTH)
    lea = C.m("Leather_Tunic", "#28262e", 0.55, coat=0.1, bump=((140, 140, 140), 0.18, 0.002))
    brown = C.leather("Leather_Brown", "#5a2c1c", 0.45)

    C.add("Body", "Head", sculpt("floki-head", head, (-0.38, -0.44, 0.93), (0.38, 0.33, 1.68), 9000, 0.0095, True,
                                 deps=(solid, cavity, jaw_cut)), m_fur, (0, 0.012, 1.13), fur)
    ec = (cast(solid, V(*[(0.112, -0.6, 1.400)]), (0, 1, 0))[0] + V(0, 0.018, 0)).tolist()
    C.eyes(ec, EYE_R, C.m("Iris", "#0c0608", 0.07, coat=1.0), 0.0315, (-0.004, 0), C.m("Eye_White", "#fbf6ee", 0.15, coat=0.8), glint=0.24)
    C.lids(ec, EYE_R, C.m("Eyelids", "#c96f1c", 0.6, sheen=0.3), up=0.014, slope=0.34, k=1.14)
    C.add("Body", "Nose", nose_geo((0, -0.392, 1.357), 0.95), m_nose, (0, -0.38, 1.35))
    C.mouth = (CAV_C, CAV_R)
    open_mouth(C, "floki", tongue, C.m("Tongue", "#dc5a62", 0.32, coat=0.5, sss=0.1),
               [((s * 0.046, -0.322, 1.250), (0.008, 0.008, 0.014)) for s in (1, -1)])
    z = np.linspace(1.262, 1.325, 8)
    C.add("Body", "Muzzle_Line", sweep(cast(head, np.stack([0 * z, 0 * z - 0.6, z], 1), (0, 1, 0)), 0.0042, 8, up=(1, 0, 0)), C.line, (0, -0.38, 1.29))
    C.arms(m_limb)
    C.pair("Body", "Glove", sculpt("floki-glove", lambda P: smax(hand(P) - 0.004, -((P - HAND_O) @ ARM_D) - 0.03, 0.01), (0.33, -0.21, 0.42), (0.71, 0.14, 0.80), 2600, 0.0065,
                                   deps=(hand,)), glove, ARM[-1, :3])
    C.add("Body", "Legs", sculpt("floki-legs", legs, (-0.30, -0.18, 0.14), (0.30, 0.20, 0.70), 3600, 0.0085, True), m_limb, (0, 0.014, 0.56))

    C.add("Clothing", "Tunic", sculpt("floki-tunic", tunic, (-0.42, -0.30, 0.39), (0.42, 0.32, 1.17), 9500, 0.0085, True,
                                      deps=(armour, trunk, arm_axis)), lea, (0, 0.012, 0.56))
    B = ((-0.36, -0.30, 0.39), (0.36, 0.32, 0.72))
    C.add("Clothing", "Tunic_Hem", sculpt("floki-hem", hem, *B, 1500, 0.006, deps=(armour, trunk)), trim, (0, 0.012, 0.44))
    C.add("Accessories", "Belt", sculpt("floki-belt", belt, *B, 1700, 0.006, True, deps=(armour, trunk)), brown, (0, 0.012, 0.655))
    C.pair("Clothing", "Bracer", sculpt("floki-bracer", bracer, (0.24, -0.14, 0.60), (0.54, 0.14, 0.94), 1500, 0.0065, deps=(arm_axis,)), brown, ARM[-3, :3])
    k = C.leather("Leather_Boots", "#201e24")
    C.shoes(skip=("Stripe", "Laces", "Panels", "Tongue"), Upper=k, Tongue=k, Midsole=C.m("Rubber_Black", "#17161a", 0.5), Outsole=C.m("Rubber_Sole", "#0f0e11", 0.6), Collar=brown)
    sheet, edge = cape()
    C.add("Clothing", "Cape", sheet, blue, (0, 0.17, 1.07))
    C.add("Clothing", "Cape_Trim", merge(edge, flipx(edge)), trim, (0, 0.17, 1.07))
    C.add("Clothing", "Cape_Collar", sculpt("floki-scarf", scarf, (-0.31, -0.28, 0.91), (0.31, 0.29, 1.22), 4200, 0.0082, True), blue, (0, 0.0, 1.06))

    H = ((-0.40, -0.37, 1.32), (0.40, 0.42, 1.78))
    C.add("Accessories", "Helmet", sculpt("floki-helmet", helmet, *H, 7000, 0.0088, True), iron, (0, 0.03, 1.50))
    C.add("Accessories", "Helmet_Band", sculpt("floki-hband", helmet_band, *H, 2450, 0.0066), band, (0, 0.03, 1.50))
    C.pair("Accessories", "Horn", sculpt("floki-horn", horn, (0.16, -0.08, 1.45), (0.54, 0.13, 1.85), 1700, 0.0085), ivory, (0.265, 0.03, 1.56))
    a = np.arange(32) / 32 * TAU
    t = unit(V(1, -0.03, 0.02))
    e1, e2 = V(0, 1, 0), np.cross(t, V(0, 1, 0))
    cuff = sweep(V(0.312, 0.028, 1.560) + 0.079 * (np.cos(a)[:, None] * e1 + np.sin(a)[:, None] * e2), 0.013, 8, close=True, up=t)
    C.pair("Accessories", "Horn_Ring", cuff, band, (0.31, 0.03, 1.56))
    rv = [cast(helmet_band, V(*[(X, -0.7, Z)]), (0, 1, 0))[0] for X, Z in ((0, 1.530), (0.165, 1.532), (-0.165, 1.532))]
    rv.append(cast(helmet, V(*[(0, -0.7, 1.635)]), (0, 1, 0))[0])
    C.add("Accessories", "Helmet_Rivets", merge(*[ball(p, (0.017 if i in (0, 3) else 0.011,) * 3, 16, 9) for i, p in enumerate(rv)]), gold, (0, -0.25, 1.55))

    # buckle and brooch
    bz, by = 0.655, float(cast(belt, V(*[(0, -0.7, 0.655)]), (0, 1, 0))[0, 1]) - 0.004
    C.add("Accessories", "Buckle", lathe([(0.115 * r, y) for r, y in COIN], (0, by, bz)), gold2, (0, by, bz))
    plane = lambda P: (by - 0.005) - P[:, 1]
    mats = dict(Fur=C.m("Badge_Orange", "#e58a26", 0.45), Cream=C.m("Badge_Cream", "#fff3e0", 0.45), Ink=C.m("Badge_Ink", "#1a0c0a", 0.45),
                Horns=C.m("Badge_Horns", "#8a4a16", 0.45))
    face_badge(C, "Accessories", "floki-face", "Buckle", plane, 0, bz - 0.004, 0.082, None, mats, (0, by, bz), by - 0.03, by + 0.01, horns=True)
    cy = float(cast(scarf, V(*[(0, -0.7, 0.975)]), (0, 1, 0))[0, 1]) - 0.004
    C.add("Accessories", "Brooch", merge(lathe([(0.046 * r, y * 0.8) for r, y in COIN], (0, cy, 0.968)), ball((0, cy - 0.004, 0.968), (0.020, 0.010, 0.020), 16, 9)), gold, (0, cy, 0.968))
    return C
