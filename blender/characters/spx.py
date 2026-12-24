"""SPX: a gold coin with gloves, crown and cape."""
from wardrobe import *

CZ, R = 0.985, 0.365
LIMB_A = spline([(0.345, 0.02, 1.00, 0.040), (0.415, 0.02, 0.965, 0.038), (0.475, 0.012, 0.865, 0.037), (0.515, 0.0, 0.760, 0.037)], 18)
WRIST = LIMB_A[-1, :3]
WD = unit(LIMB_A[-1, :3] - LIMB_A[-3, :3])
LIMB_L = spline([(0.118, 0.02, 0.67, 0.042), (0.140, 0.010, 0.50, 0.040), (0.155, 0.018, 0.36, 0.040), (0.163, 0.035, 0.22, 0.042)], 16)


def limb(path):
    p = path[:, :3]
    return sweep(p, 1.0, 16, up=(0, 1, 0.01), taper=path[:, 3])


def glove():
    v, f = sculpt("hand", hand, (0.33, -0.20, 0.43), (0.70, 0.13, 0.80), 2600, 0.0065)
    d = (v - HAND_O) * 1.18
    q = np.stack([d @ ARM_D, d @ HAND_F, d @ HAND_S], 1)
    F = unit(HAND_F - WD * (HAND_F @ WD))
    S = np.cross(WD, F)
    S = S * (1 if S @ HAND_S > 0 else -1)
    if np.linalg.det(np.stack([WD, F, S])) * np.linalg.det(np.stack([ARM_D, HAND_F, HAND_S])) < 0:
        S = -S
    return WRIST + WD * 0.02 + q[:, :1] * WD + q[:, 1:2] * F + q[:, 2:3] * S, f


def ring_at(c, d, r, tube_r, squash=1.0, n=32):
    a = np.arange(n) / n * TAU
    d = unit(V(*d))
    e = unit(np.cross(d, V(0, 1, 0.02)))
    g = np.cross(d, e)
    return sweep(V(*c) + r * (np.cos(a)[:, None] * e + np.sin(a)[:, None] * g), tube_r, 10, squash, close=True, up=d)


def crown(cz=1.328):
    """Zig-zag band: a closed loop of quads with five tall points."""
    n, pts = 80, 8
    a = np.arange(n) / n * TAU
    w = np.abs(((a / TAU * pts) % 1) - 0.5) * 2  # 1 at points, 0 in valleys
    h = 0.075 + 0.125 * w ** 1.1
    r0, r1 = 0.180, 0.225
    def ring(t, off):
        z = t * h
        r = r0 + (r1 - r0) * z / 0.2 + off
        return np.stack([np.sin(a) * r, -np.cos(a) * r * 0.86, cz + z], 1)
    T = 0.013
    prof = [ring(0, 0), ring(0.02, 0.002), ring(0.3, 0), ring(0.65, 0), ring(0.97, 0), ring(1, -0.004), ring(1, -T + 0.004), ring(0.97, -T),
            ring(0.65, -T), ring(0.3, -T), ring(0.02, -T), ring(0, -T + 0.002)]
    body = outward(*loft(prof, close=True))
    balls, gems = [], []
    for i in range(pts):
        t = i / pts * TAU
        r = r1 + 0.002
        balls.append(ball((math.sin(t) * r, -math.cos(t) * r * 0.86, cz + 0.212), (0.024,) * 3, 18, 10))
        g = t + TAU / pts / 2
        r = r0 + 0.012
        gems.append(ball((math.sin(g) * r, -math.cos(g) * r * 0.86, cz + 0.040), (0.017,) * 3, 16, 9))
    rims = []
    for z, rr in ((0.006, 0.010), (0.070, 0.0065)):
        k = r0 + (r1 - r0) * z / 0.2 + 0.001
        rims.append(sweep(np.stack([np.sin(a) * k, -np.cos(a) * k * 0.86, 0 * a + cz + z], 1), rr, 8, close=True))
    return body, merge(*balls), merge(*gems), merge(*rims)


def cape():
    rows = []
    for t in np.linspace(0, 1, 24):
        u = np.linspace(-1, 1, 49)
        z = 1.20 - 1.12 * t
        w = 0.250 + 0.300 * t ** 0.75
        y = 0.150 + 0.20 * t ** 0.8 - 0.09 * np.abs(u) ** 2.2
        wave = (0.004 + 0.032 * t) * np.sin(u * 12.5) * (1 - 0.3 * np.abs(u))
        rows.append(np.stack([u * w, y + wave, z - 0.06 * np.abs(u) ** 2 * (1 - t) + 0.02 * np.sin(u * 12.5) * t], 1))
    return cloth_sheet(rows, 0.014)


def build(x=0.0, parent=None):
    C = Dresser("SPX", x, parent)
    gold = C.m("Metal_Gold", "#efa91f", 0.26, metal=1.0)
    gold2 = C.m("Metal_Gold_Brushed", "#e39c1c", 0.36, metal=1.0, bump=((60, 60, 60), 0.08, 0.002))
    letter = C.m("Letters_Gold", "#ffc52e", 0.30, metal=0.6, coat=0.4)
    dark = C.m("Coin_Face", "#17130f", 0.32, coat=0.5, bump=((30, 30, 30), 0.05, 0.003))
    rubber = C.m("Limbs_Black", "#151317", 0.25, coat=0.6)
    glv = C.m("Glove_White", "#eceaf0", 0.42, coat=0.15, sss=0.05)
    prof = [(0.93, 0.118), (0.985, 0.112), (1.0, 0.098), (1.0, 0.055), (0.990, 0.050), (0.990, 0.044), (1.0, 0.039), (1.0, -0.080), (0.985, -0.097), (0.95, -0.106),
            (0.855, -0.106), (0.825, -0.100), (0.812, -0.086), (0.808, -0.066)]
    v, f = loft([D.coin_ring(R * r, y, 72) for r, y in [(0.35, 0.106), (0.72, 0.106), (0.76, 0.112), (0.80, 0.118)] + prof + [(0.70, -0.064), (0.35, -0.064)]])
    C.add("Body", "Coin", (outward(v, f)[0] + V(0, 0, CZ), outward(v, f)[1]), gold2, (0, 0, CZ))
    C.add("Body", "Coin_Face", lathe([(R * 0.80, -0.060), (R * 0.806, -0.068), (R * 0.79, -0.072), (R * 0.5, -0.073), (R * 0.25, -0.073)], (0, 0, CZ), 72), dark, (0, -0.066, CZ))
    a = np.arange(72) / 72 * TAU
    C.add("Body", "Coin_Inner_Rim", sweep(np.stack([np.sin(a) * R * 0.815, 0 * a - 0.090, CZ + np.cos(a) * R * 0.815], 1), 0.0085, 8, close=True, up=(0, 1, 0)), gold, (0, -0.09, CZ))
    plane = lambda P: -0.0735 - P[:, 1]
    C.add("Body", "Letters_SPX", lettering("spx-word", "SPX", (0, CZ - 0.005), 0.170, plane, (-0.110, -0.060), faces=1000, lift=0.020, slant=0.22, weight=0.108, gap=0.08, h=0.0030),
          letter, (0, -0.08, CZ), subsurf=0)
    C.pair("Body", "Arm", limb(LIMB_A), rubber, LIMB_A[0, :3])
    C.pair("Body", "Leg", limb(LIMB_L), rubber, LIMB_L[0, :3])
    C.pair("Body", "Glove", glove(), glv, WRIST)
    C.pair("Clothing", "Glove_Cuff", ring_at(WRIST + WD * -0.022, WD, 0.052, 0.024), glv, WRIST)
    C.pair("Clothing", "Ankle_Cuff", ring_at((0.163, 0.034, 0.318), (0, 0, 1), 0.080, 0.032, 1.05), glv, (0.163, 0.034, 0.31))
    k, w = C.leather("Leather_Black", "#1b191e"), C.m("Rubber_White", "#eceaf0", 0.42)
    C.shoes(skip=("Tongue", "Stripe"), Upper=k, Midsole=w, Outsole=w, Panels=C.leather("Leather_Dark", "#2b2830"), Collar=k,
            Laces=C.m("Lace", "#efedf2", 0.75), toecap=C.leather("Leather_White", "#eae8ee"))
    body, balls, gems, rims = crown()
    piv = (0, 0, 1.328)
    C.add("Accessories", "Crown", body, gold, piv)
    C.add("Accessories", "Crown_Balls", balls, gold, piv)
    C.add("Accessories", "Crown_Rims", rims, gold, piv)
    C.add("Accessories", "Crown_Gems", gems, C.m("Gem_Black", "#120f10", 0.08, coat=1.0), piv)
    C.add("Clothing", "Cape", cape(), C.m("Fabric_Cape", "#d9900f", 0.55, sheen=0.4, bump=CLOTH), (0, 0.16, 1.18))
    C.add("Clothing", "Cape_Clasps", merge(ball((0.225, 0.095, 1.150), (0.030,) * 3, 18, 10), ball((-0.225, 0.095, 1.150), (0.030,) * 3, 18, 10)), gold, (0, 0.09, 1.15))
    return C
