"""POPCAT: the wide-open mouth, sitting up on its haunches."""
from hounds import *

EA, EB = (0.262, 0.030, 1.175), (0.352, 0.010, 1.335)
MZ, MR = 0.945, (0.192, 0.200)
WHITE, BROWN, PINK = srgb("#f2e4dc"), srgb("#8f5a34"), srgb("#e59a94")


def toes(Q, d, c, r, n=2):
    """Paw with soft toe grooves."""
    p = ell(Q, c, r)
    for s in ((-0.33, 0.33) if n == 2 else (0,)):
        x = c[0] + s * r[0]
        p = smax(p, -cap(Q, (x, c[1] - r[1] * 1.08, c[2] - r[2] * 0.4), (x, c[1] - r[1] * 0.80, c[2] + r[2] * 0.75), 0.006), 0.012)
    return smin(d, p, 0.03)


def solid(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.030, 1.020), (0.335, 0.268, 0.275))
    d = smin(d, ell(Q, (0, -0.110, 0.965), (0.285, 0.210, 0.265)), 0.08)
    d = smin(d, ell(Q, (0, -0.235, 1.170), (0.085, 0.060, 0.045)), 0.05)
    d = smin(d, ear(Q, EA, EB, 0.128, 0.036)[0], 0.035)
    d = smin(d, cap(Q, (0, 0.02, 0.80), (0, 0.04, 0.52), 0.185, 0.215), 0.08)
    d = smin(d, ell(Q, (0, 0.045, 0.360), (0.250, 0.225, 0.275)), 0.08)
    d = smin(d, ell(Q, (0.150, 0.030, 0.205), (0.150, 0.185, 0.185)), 0.05)
    d = toes(Q, d, (0.170, -0.165, 0.068), (0.088, 0.125, 0.074))
    arm = tube(Q, [(0.165, -0.055, 0.640), (0.200, -0.135, 0.530), (0.165, -0.225, 0.450)], [0.078, 0.064, 0.060])
    d = smin(d, arm, 0.030)
    d = toes(Q, d, (0.155, -0.250, 0.440), (0.064, 0.066, 0.060))
    return smax(d, 0.004 - Q[:, 2], 0.012)


def cavity(P):
    d = oval2(P[:, [0, 2]], (0, MZ), MR)
    return smax(d, P[:, 1] - 0.050, 0.06)


def body(P):
    d = smax(solid(P), -cavity(P), 0.045)
    return smax(d, -ell(mirror(P), (0.148, -0.215, 1.205), (0.044, 0.05, 0.042)), 0.03)


def fur(P):
    Q = mirror(P)
    n = wobble(P, 38) * 0.010 + wobble(P, 120) * 0.005
    c = np.repeat(WHITE[None], len(P), 0)
    head = step(0.76, 0.84, Q[:, 2])
    white = smin(ell(Q, (0, -0.21, 0.955), (0.262, 0.215, 0.232)), ell(Q, (0, -0.16, 1.24), (0.072, 0.24, 0.20)), 0.03)
    c = paint(c, BROWN, head * step(-0.010, 0.014, white + n))
    spots = np.minimum(ell(Q, (0.235, 0.03, 0.610), (0.090, 0.17, 0.110)), ell(Q, (0.265, 0.06, 0.330), (0.060, 0.17, 0.090)))
    spots = np.minimum(spots, ell(Q, (0, 0.26, 0.50), (0.20, 0.10, 0.30)))
    c = paint(c, BROWN, (1 - head) * step(0.012, -0.012, spots + n))
    _, cup, s = ear(Q, EA, EB, 0.128, 0.036)
    c = paint(c, PINK, step(0.012, -0.002, cup) * step(0.03, 0.06, s))
    w = step(-0.018, -0.040, solid(P)) * (Q[:, 1] < 0.12) * (np.abs(Q[:, 2] - MZ) < 0.24)
    deep = step(-0.25, 0.03, Q[:, 1])[:, None]
    return paint(c, 0, w) + (srgb("#b8434a") * (1 - deep) + srgb("#2c0608") * deep) * w[:, None]


def tongue(P):
    d = ell(P, (0, -0.090, 0.795), (0.135, 0.130, 0.060))
    return d + 0.005 * np.exp(-(P[:, 0] / 0.010) ** 2)


TAIL = spline([(0.04, 0.17, 0.100, 0.060), (0.18, 0.30, 0.075, 0.062), (0.35, 0.27, 0.066, 0.060), (0.44, 0.12, 0.064, 0.056), (0.44, -0.02, 0.060, 0.046)], 24)


def tail(P):
    return tube(P, TAIL[:, :3], TAIL[:, 3])


def cat_nose(P):
    Q = mirror(P)
    d = tube(Q, [(0.024, -0.296, 1.186), (0, -0.300, 1.164)], [0.017, 0.013])
    return smin(d, cap(Q, (0.024, -0.296, 1.186), (0, -0.294, 1.190), 0.017), 0.012)


def build(x=0.0, parent=None):
    C = Dresser("POPCAT", x, parent)
    C.basics()
    m_fur = C.m("Fur", "#f2e4dc", 0.58, sheen=0.35, sss=0.10, vcol=True, vary=0.05, bump=((130, 130, 45), 0.25, 0.004))
    C.add("Body", "Body", sculpt("popcat-body", body, (-0.45, -0.39, -0.02), (0.45, 0.34, 1.42), 15000, 0.0098, True,
                                 deps=(solid, cavity, toes, ear, ear_frame)), m_fur, (0, 0.03, 0.20), fur)
    ec = (cast(solid, V(*[(0.148, -0.6, 1.205)]), (0, 1, 0))[0] + V(0, 0.018, 0.004)).tolist()
    C.eyes(ec, (0.054, 0.046, 0.053), C.m("Iris", "#a8701e", 0.08, coat=1.0), 0.041, (-0.002, 0.002), pupil=0.72, glint=0.22)
    nose = sculpt("popcat-nose", cat_nose, (-0.07, -0.34, 1.12), (0.07, -0.25, 1.23), 460, 0.004, True)
    dy = float(cast(body, V(*[(0, -0.7, 1.180)]), (0, 1, 0))[0, 1]) + 0.298
    C.add("Body", "Nose", (nose[0] + V(0, dy, 0), nose[1]), C.m("Nose", "#df8580", 0.32, coat=0.4), (0, -0.29, 1.18))
    C.add("Body", "Tongue", sculpt("popcat-tongue", tongue, (-0.17, -0.25, 0.71), (0.17, 0.07, 0.88), 900, 0.008, True),
          C.m("Tongue", "#d65a62", 0.35, coat=0.5, sss=0.1), (0, 0.0, 0.79))
    toe_lines(C, solid, [(0.170, 0.022, 0.092, 0.030), (0.155, 0.405, 0.462, 0.021)], C.m("Toe_Crease", "#c9a79c", 0.6), (0, -0.25, 0.07))
    C.add("Body", "Tail", sculpt("popcat-tail", tail, (-0.05, -0.10, 0.0), (0.53, 0.39, 0.18), 1500, 0.009), C.m("Fur_Tail", "#8f5a34", 0.6, sheen=0.35, bump=((130, 130, 130), 0.25, 0.004)), (0.04, 0.17, 0.10))
    return C
