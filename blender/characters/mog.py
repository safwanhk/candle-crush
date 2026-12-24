"""MOG: golden cat, sunglasses, black MOG hoodie."""
from hounds import *

EA, EB = (0.185, 0.030, 1.520), (0.262, 0.015, 1.695)
YELLOW, AMBER = srgb("#eba21c"), srgb("#c4661c")


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.395), (0.300, 0.258, 0.232))
    d = smin(d, ell(Q, (0.130, -0.050, 1.285), (0.205, 0.195, 0.135)), 0.09)
    d = smin(d, ell(Q, (0, -0.215, 1.315), (0.120, 0.080, 0.070)), 0.06)
    d = smin(d, ell(Q, (0.036, -0.268, 1.298), (0.046, 0.040, 0.033)), 0.025)
    d = smin(d, ell(Q, (0, -0.240, 1.258), (0.050, 0.045, 0.028)), 0.03)
    d = smax(d, -ell(Q, (0.114, -0.292, 1.415), (0.046, 0.05, 0.042)), 0.035)
    d = smin(d, ear(Q, EA, EB, 0.122, 0.034)[0], 0.035)
    # cheek whisker tufts
    for z in (1.262, 1.300):
        d = smin(d, cap(Q, (0.27, -0.04, z), (0.342, -0.02, z - 0.012), 0.030, 0.006), 0.02)
    return smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.135, 0.158), 0.07)


def fur(P):
    Q = mirror(P)
    c = np.repeat(YELLOW[None], len(P), 0)
    c = paint(c, srgb("#f2b437"), 0.6 * step(0.03, -0.03, ell(Q, (0.05, -0.24, 1.28), (0.12, 0.09, 0.075)) + wobble(P, 60) * 0.005))
    _, cup, s = ear(Q, EA, EB, 0.122, 0.034)
    return paint(c, AMBER, 0.8 * step(0.012, -0.002, cup) * step(0.03, 0.06, s))


def cat_nose(P):
    Q = mirror(P)
    d = tube(Q, [(0.016, -0.294, 1.345), (0, -0.298, 1.330)], [0.013, 0.010])
    return smin(d, cap(Q, (0.016, -0.294, 1.345), (0, -0.294, 1.347), 0.013), 0.01)


def build(x=0.0, parent=None):
    C = Dresser("MOG", x, parent)
    C.basics()
    m_fur, paw, _ = dog_mats(C, "#eba21c", "#e99c18")
    C.add("Body", "Head", sculpt("mog-head", head, (-0.38, -0.36, 0.93), (0.38, 0.32, 1.80), 9000, 0.0095, True,
                                 deps=(ear, ear_frame)), m_fur, (0, 0.012, 1.13), fur)
    ec = (cast(head, V(*[(0.114, -0.6, 1.415)]), (0, 1, 0))[0] + V(0, 0.022, 0)).tolist()
    C.eyes(ec, (0.043, 0.037, 0.045), C.m("Iris", "#5b8f2a", 0.08, coat=1.0), 0.031, (-0.002, 0), pupil=(0.45, 0.85), glint=0.22)
    C.add("Body", "Nose", sculpt("mog-nose", cat_nose, (-0.05, -0.33, 1.30), (0.05, -0.26, 1.38), 420, 0.0035, True), C.m("Nose", "#e0705a", 0.35, coat=0.4), (0, -0.29, 1.34))
    smile(C, head, [(0, 1.298), (0.018, 1.284), (0.044, 1.280), (0.070, 1.290), (0.082, 1.302)], 1.322, C.line, 0.0042)
    C.hands(paw)
    C.hoodie(C.m("Fabric_Hoodie", "#24212a", 0.78, sheen=0.25, bump=CLOTH), C.m("Cord", "#e8e6ee", 0.6))
    gold = C.m("Print_Gold", "#dc9d22", 0.45)
    kw = dict(back=chest_back, deps=(hoodie, trunk))
    big = lettering("mog-m", "M", (0, 0.866), 0.088, hoodie, (-0.31, -0.10), weight=0.15, faces=420, **kw)
    small = lettering("mog-word", "MOG", (0, 0.798), 0.038, hoodie, (-0.31, -0.10), weight=0.13, gap=0.12, faces=300, **kw)
    C.add("Clothing", "Print_MOG", merge(big, small), gold, (0, -0.21, 0.83), subsurf=0)
    C.pants(C.m("Fabric_Pants", "#201d26", 0.8, sheen=0.25, bump=CLOTH), C.m("Fabric_Stripe", "#d99a1f", 0.5, bump=CLOTH))
    b, w = C.leather("Leather_Black", "#1c1a20"), C.m("Rubber_White", "#eceaf0", 0.42)
    lace = C.m("Lace", "#f0edf0", 0.75)
    C.shoes(Upper=b, Tongue=b, Midsole=w, Outsole=w, Panels=C.leather("Leather_Grey", "#2f2c36"), Stripe=lace, Collar=b, Laces=lace,
            toecap=C.leather("Leather_White", "#e9e7ee"))
    C.sunglasses(head, move=(0, 0.045, 0.0))
    return C
