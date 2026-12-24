"""PEPE: green frog, heavy eyelids, black hoodie."""
from wardrobe import *

EYE_C, EYE_R = (0.126, -0.178, 1.462), (0.112, 0.105, 0.074)


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.025, 1.345), (0.292, 0.262, 0.215))
    d = smin(d, ell(Q, (0.10, -0.075, 1.262), (0.212, 0.205, 0.135)), 0.08)
    d = smin(d, ell(Q, (0, -0.165, 1.265), (0.205, 0.165, 0.105)), 0.07)
    d = smin(d, ell(Q, (0.128, -0.075, 1.480), (0.140, 0.155, 0.118)), 0.05)
    d = smin(d, ell(Q, (0, -0.225, 1.345), (0.075, 0.07, 0.04)), 0.05)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.14, 0.160), 0.07)


def mouth_path(dz, bow):
    x = np.linspace(-0.225, 0.225, 25)
    t = (x / 0.225) ** 2
    z = 1.232 + 0.070 * t ** 1.2 + dz * (1 - t ** 2)
    return cast(head, np.stack([x, 0 * x - 0.6, z], 1), (0, 1, 0)) + V(0, 0.006, 0)


LIP_U, LIP_L = mouth_path(0.024, 0), mouth_path(-0.026, 0)
LIP_R = 0.0265 - 0.010 * np.abs(np.linspace(-1, 1, 25)) ** 3


def lips(P):
    return smin(tube(P, LIP_U, LIP_R), tube(P, LIP_L, LIP_R), 0.006)


def skin(P):
    Q = mirror(P)
    c = np.repeat(srgb("#4f9a2a")[None], len(P), 0)
    w = step(1.30, 1.12, Q[:, 2])[:, None] * 0.35
    c = c * (1 - w) + srgb("#79b53c") * w
    w = step(0.03, -0.01, ell(Q, EYE_C, V(*EYE_R) * 1.12))[:, None] * 0.35
    return c * (1 - w) + srgb("#2f6d1c") * w


def face(C, skin_mat, lip_mat, head_geo, vcol, head_fn):
    white = C.m("Eye_White", "#f4f1ec", 0.12, coat=0.8)
    iris = C.m("Iris", "#1a0d0a", 0.07, coat=1.0)
    C.add("Body", "Head", head_geo, skin_mat, (0, 0.012, 1.13), vcol)
    return white, iris


def build(x=0.0, parent=None):
    C = Dresser("PEPE", x, parent)
    C.basics()
    green = C.m("Skin", "#4f9a2a", 0.36, coat=0.25, sss=0.06, vcol=True, bump=SKIN_BUMP)
    lid = C.m("Eyelids", "#458b25", 0.36, coat=0.25, sss=0.05)
    paw = C.m("Skin_Hands", "#569f2d", 0.4, coat=0.2, sss=0.05)
    lip = C.m("Lips", "#a5552a", 0.32, coat=0.4, sss=0.05)
    black = C.m("Fabric_Hoodie", "#24212a", 0.78, sheen=0.25, bump=CLOTH)
    pant = C.m("Fabric_Pants", "#201d26", 0.8, sheen=0.25, bump=CLOTH)
    gold = C.m("Print_Gold", "#d99a1f", 0.45)
    cord = C.m("Cord", "#6d6a4e", 0.7)

    geo = sculpt("pepe-head", head, (-0.36, -0.40, 0.93), (0.36, 0.33, 1.65), 7500, 0.0095, True)
    white, iris = face(C, green, lip, geo, skin, head)
    C.eyes(EYE_C, EYE_R, iris, 0.050, (-0.004, -0.004), white, glint=0.17)
    C.lids(EYE_C, EYE_R, lid, up=0.026, low=-0.040, slope=-0.10, k=1.13)
    C.add("Body", "Lips", sculpt("pepe-lips", lips, (-0.29, -0.40, 1.13), (0.29, -0.02, 1.38), 2200, 0.0065, True), lip, (0, -0.32, 1.24))
    C.hands(paw)
    C.hoodie(black, cord)
    C.add("Clothing", "Hoodie_Print", lettering("pepe-print", "PEPE", (0, 0.816), 0.058, hoodie, (-0.30, -0.12), back=chest_back,
                                               deps=(hoodie, trunk)), gold, (0, -0.2, 0.84), subsurf=0)
    C.pants(pant, C.m("Fabric_Stripe", "#3f8a2a", 0.5, sheen=0.2, bump=CLOTH))
    g, w = C.leather("Leather_Green", "#3f9a30"), C.m("Rubber_White", "#efece9", 0.42)
    lace = C.m("Lace", "#f1ece4", 0.75)
    C.shoes(Upper=g, Tongue=g, Midsole=w, Outsole=w, Panels=C.leather("Leather_Dark_Green", "#22691f"), Stripe=lace,
            Collar=g, Laces=lace)
    return C
