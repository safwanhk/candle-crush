"""WOJAK: pale, tired, drawn-on lines, black hoodie and jeans."""
from wardrobe import *

EYE_C, EYE_R = (0.092, -0.196, 1.405), (0.046, 0.030, 0.027)


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.035, 1.455), (0.252, 0.262, 0.238))
    d = smin(d, ell(Q, (0.038, -0.055, 1.300), (0.150, 0.170, 0.150)), 0.10)
    d = smin(d, ell(Q, (0, -0.120, 1.215), (0.082, 0.085, 0.060)), 0.07)
    d = smin(d, ell(Q, (0.085, -0.165, 1.452), (0.070, 0.045, 0.026)), 0.05)
    d = smax(d, -ell(Q, (0.094, -0.262, 1.408), (0.056, 0.040, 0.036)), 0.03)
    d = smin(d, tube(Q, [(0, -0.205, 1.430), (0, -0.250, 1.350), (0, -0.262, 1.322)], [0.020, 0.028, 0.032]), 0.03)
    d = smin(d, ell(Q, (0.026, -0.240, 1.318), (0.020, 0.024, 0.017)), 0.012)
    d = smin(d, ell(Q, (0, -0.192, 1.258), (0.055, 0.030, 0.022)), 0.03)
    d = smin(d, ell(Q, (0.238, 0.045, 1.385), (0.022, 0.042, 0.058)), 0.02)
    return smin(d, cap(Q, (0, 0.022, 1.22), (0, 0.012, 0.98), 0.112, 0.150), 0.06)


def skin(P):
    Q = mirror(P)
    c = np.repeat(srgb("#ece4e2")[None], len(P), 0)
    w = step(0.03, -0.01, ell(Q, EYE_C, (0.062, 0.05, 0.044)))[:, None] * 0.45
    c = c * (1 - w) + srgb("#b9a7ab") * w
    w = (step(1.22, 1.10, Q[:, 2]) * 0.35)[:, None]
    return c * (1 - w) + srgb("#c9bcbf") * w


def build(x=0.0, parent=None):
    C = Dresser("WOJAK", x, parent)
    C.basics()
    pale = C.m("Skin", "#ece4e2", 0.5, sss=0.1, vcol=True, bump=SKIN_BUMP)
    limb = C.m("Skin_Hands", "#ece4e2", 0.5, sss=0.1)
    ink = C.m("Ink", "#15110f", 0.5)
    white = C.m("Eye_White", "#fbf9f7", 0.2, coat=0.5)
    C.add("Body", "Head", sculpt("wojak-head", head, (-0.30, -0.33, 0.93), (0.30, 0.33, 1.72), 7500, 0.0085, True), pale, (0, 0.012, 1.13), skin)
    C.eyes(EYE_C, EYE_R, ink, 0.0205, (0.0, 0.002), white, glint=0.24)
    L = lambda pts, r=0.0042, **k: line_on(head, pts, r, **k)
    both = lambda pts, r=0.0042, **k: merge(L(pts, r, **k), L([(-a, b) for a, b in pts], r, **k))
    # eye outlines follow the ball, not the socket
    ey = lambda P: np.minimum(head(P), ell(mirror(P), EYE_C, EYE_R))
    lid = [(0.040, 1.398), (0.060, 1.424), (0.092, 1.433), (0.124, 1.424), (0.146, 1.400)]
    low = [(0.046, 1.392), (0.068, 1.380), (0.094, 1.376), (0.122, 1.382), (0.142, 1.394)]
    out = lambda pts, r: merge(*[line_on(ey, [(s * a, b) for a, b in pts], r) for s in (1, -1)])
    C.add("Body", "Eye_Lines", merge(out(lid, 0.0058), out(low, 0.0036)), ink, (0, -0.2, 1.405))
    brows = both([(0.045, 1.468), (0.075, 1.474), (0.110, 1.462), (0.148, 1.440)], 0.0058)
    frown = both([(0.030, 1.440), (0.024, 1.458), (0.030, 1.474)], 0.0036, n=10)
    C.add("Body", "Brows", merge(brows, frown), ink, (0, -0.2, 1.46))
    wr = [L([(-0.125, 1.520), (-0.06, 1.534), (0, 1.528), (0.06, 1.534), (0.125, 1.520)]),
          L([(-0.105, 1.552), (-0.05, 1.564), (0, 1.559), (0.05, 1.564), (0.105, 1.552)]),
          L([(-0.07, 1.582), (0, 1.590), (0.07, 1.582)], 0.0036)]
    C.add("Body", "Forehead_Lines", merge(*wr), ink, (0, -0.2, 1.55))
    ns = both([(0.030, 1.345), (0.046, 1.328), (0.046, 1.308), (0.030, 1.302)], 0.0042, n=14)
    base = L([(-0.018, 1.298), (0, 1.292), (0.018, 1.298)], 0.0038, n=10)
    C.add("Body", "Nose_Lines", merge(ns, base), ink, (0, -0.27, 1.32))
    mouth = L([(-0.068, 1.238), (-0.040, 1.250), (0, 1.253), (0.040, 1.250), (0.068, 1.238)], 0.0056)
    under = L([(-0.026, 1.222), (0, 1.218), (0.026, 1.222)], 0.0034, n=10)
    C.add("Body", "Mouth", merge(mouth, under), ink, (0, -0.22, 1.25))
    C.add("Body", "Cheek_Lines", both([(0.128, 1.322), (0.140, 1.300), (0.138, 1.276)], 0.0036, n=10), ink, (0, -0.15, 1.3))
    C.hands(limb)
    C.hoodie(C.m("Fabric_Hoodie", "#242226", 0.8, sheen=0.25, bump=CLOTH), C.m("Cord", "#3a383d", 0.6))
    C.pants(C.m("Denim", "#2c4468", 0.82, sheen=0.25, bump=((300, 300, 700), 0.45, 0.002)))
    b, w = C.leather("Leather_Black", "#1e1d22"), C.m("Rubber_White", "#e9e6e6", 0.42)
    lace = C.m("Lace", "#e9e4de", 0.75)
    C.shoes(Upper=b, Tongue=b, Midsole=w, Outsole=w, Panels=C.leather("Leather_Grey", "#38363d"), Stripe=lace, Collar=b, Laces=lace)
    return C
