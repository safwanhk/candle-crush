"""DOGE: the quality benchmark for the Castoria cast."""
from charkit import *

# ------------------------------------------------------------------ sculpts
EAR_A, EAR_B = V(0.165, 0.035, 1.545), V(0.226, 0.018, 1.742)
EAR_W = unit(EAR_B - EAR_A)
EAR_U = unit(np.cross(np.cross(EAR_W, V(1, -0.35, 0)), EAR_W))
EAR_N = np.cross(EAR_W, EAR_U)  # points to the back or front, sign fixed below
EAR_N = EAR_N * (-1 if EAR_N[1] > 0 else 1)  # faces forward
EAR_L = float(np.linalg.norm(EAR_B - EAR_A))


def ear_space(Q):
    d = Q - EAR_A
    return np.stack([d @ EAR_U, d @ EAR_N, d @ EAR_W], 1)


def ear_cup(Q):
    e = ear_space(Q) * V(1, 1.05, 1)
    return cap(e, (0, 0.070, 0.02), (0, 0.055, EAR_L * 0.80), 0.070, 0.026)


def head(P):
    Q = mirror(P)
    d = ell(Q, (0, 0.012, 1.40), (0.292, 0.262, 0.245))
    d = smin(d, ell(Q, (0.135, -0.065, 1.272), (0.178, 0.18, 0.145)), 0.09)
    d = smin(d, ell(Q, (0, -0.255, 1.295), (0.118, 0.13, 0.082)), 0.06)
    d = smin(d, ell(Q, (0.043, -0.328, 1.287), (0.056, 0.062, 0.045)), 0.03)
    d = smin(d, ell(Q, (0, -0.292, 1.232), (0.066, 0.074, 0.04)), 0.03)
    d = smin(d, cap(Q, (0, -0.235, 1.425), (0, -0.345, 1.345), 0.05, 0.036), 0.06)
    d = smin(d, ell(Q, (0.105, -0.205, 1.487), (0.055, 0.04, 0.03)), 0.05)
    d = smax(d, -ell(Q, (0.114, -0.292, 1.405), (0.046, 0.05, 0.042)), 0.035)
    e = ear_space(Q) * V(1, 1.42, 1)
    ear = cap(e, (0, 0, -0.03), (0, 0, EAR_L), 0.108, 0.044) * 0.65
    ear = smax(ear, -ear_cup(Q), 0.018)
    d = smin(d, ear, 0.035)
    d = smin(d, cap(Q, (0, 0.012, 1.2), (0, 0.012, 0.98), 0.15, 0.165), 0.07)
    return d


def trunk(P):
    q = (P - V(0, 0.012, 0)) * V(1, 1.36, 1)
    return cap(q, (0, 0, 0.67), (0, 0, 0.945), 0.232, 0.186) * 0.82


ARM = spline([(0.165, 0.02, 1.005, 0.092), (0.262, 0.02, 0.925, 0.104),
              (0.357, 0.012, 0.812, 0.100), (0.448, -0.008, 0.695, 0.090)], 14)
ARM_D = unit(ARM[-1, :3] - ARM[-3, :3])
HOOD = spline([(0.082, -0.196, 0.985, 0.028), (0.128, -0.172, 1.045, 0.043), (0.205, -0.075, 1.105, 0.056),
               (0.222, 0.055, 1.135, 0.064), (0.13, 0.17, 1.15, 0.068), (-0.02, 0.2, 1.15, 0.07)], 16)


def arm_axis(Q):
    """Distance travelled along the arm from the shoulder, and angle round it."""
    a, b = ARM[0, :3], ARM[-1, :3]
    t = unit(b - a)
    s = (Q - a) @ t
    r = Q - a - s[:, None] * t
    return s, np.arctan2(r[:, 1], r[:, 0] * 0.77 + r[:, 2] * 0.64)


def jacket(P):
    Q = mirror(P)
    z = Q[:, 2]
    body = trunk(Q) - 0.03
    body = body - 0.009 * step(0.622, 0.606, z) + 0.006 * np.exp(-((z - 0.614) / 0.007) ** 2)
    fold = np.sin(z * 58 + 2.2 * np.sin(Q[:, 0] * 11 + Q[:, 1] * 9))
    body = body - 0.0045 * fold * step(0.60, 0.68, z) * step(0.90, 0.78, z) * step(0.05, 0.2, Q[:, 0])
    body = smax(body, 0.556 - z, 0.018)
    body = smax(body, -smax(trunk(Q) - 0.006, 0.40 - z, 0.01), 0.008)
    s, phi = arm_axis(Q)
    arm = tube(Q, ARM[:, :3], ARM[:, 3])
    mask = np.exp(-((s - 0.205) / 0.085) ** 2) + 0.8 * np.exp(-((s - 0.35) / 0.05) ** 2)
    arm = arm - 0.0075 * mask * np.sin(s * 72 + 1.5 * np.sin(phi + 0.6))
    e = ARM[-1, :3]
    cut = (Q - e) @ ARM_D - 0.012
    arm = smax(arm, cut, 0.012)
    d = smin(body, arm, 0.055)
    cuff = smax(cap(Q, e - ARM_D * 0.036, e + ARM_D * 0.022, 0.092), np.abs((Q - e) @ ARM_D + 0.004) - 0.032, 0.014)
    d = smin(d, cuff, 0.006)
    op = 0.112 - 0.045 * step(0.84, 1.0, z)
    d = smax(d, -np.maximum(np.maximum(Q[:, 0] - op, Q[:, 1] + 0.03), 0.45 - z), 0.014)
    hood = tube(Q, HOOD[:, :3], HOOD[:, 3])
    bag = ell(Q, (0, 0.196, 1.06), (0.165, 0.085, 0.145))
    hood = smin(hood, bag, 0.03)
    d = smin(d, hood, 0.012)
    d = smax(d, -cap(Q, e - ARM_D * 0.05, e + ARM_D * 0.1, 0.066), 0.012)
    return d


def shirt(P):
    z = P[:, 2]
    d = trunk(P) - 0.002
    d = d - 0.006 * step(0.585, 0.570, z) + 0.005 * np.exp(-((z - 0.578) / 0.006) ** 2)
    d = d - 0.003 * np.sin(z * 50 + 3 * np.sin(P[:, 0] * 14)) * step(0.60, 0.66, z) * step(0.82, 0.7, z)
    d = smax(d, 0.532 - z, 0.014)
    return smax(d, z - 1.03, 0.014)


LEG = spline([(0.102, 0.014, 0.58, 0.136), (0.130, 0.002, 0.47, 0.142), (0.152, 0.002, 0.385, 0.142),
              (0.155, 0.02, 0.30, 0.102), (0.158, 0.03, 0.235, 0.076)], 14)


def pants(P):
    Q = mirror(P)
    z = Q[:, 2]
    d = tube(Q, LEG[:, :3], LEG[:, 3])
    phi = np.arctan2(Q[:, 1] - 0.01, Q[:, 0] - 0.145)
    d = d - 0.010 * np.sin(z * 98 + 1.1 * np.sin(phi + 0.8)) * np.exp(-((z - 0.342) / 0.045) ** 2)
    d = d - 0.005 * np.sin(z * 55 + 2 * np.sin(phi * 2)) * np.exp(-((z - 0.47) / 0.05) ** 2)
    pel = ell(Q, (0, 0.014, 0.58), (0.222, 0.168, 0.13))
    d = smin(d, pel, 0.03)
    return smax(d, z - 0.64, 0.02)


HAND_O = ARM[-1, :3] + ARM_D * 0.01
HAND_F = unit(V(0, -1, 0) - ARM_D * (V(0, -1, 0) @ ARM_D))
HAND_S = np.cross(ARM_D, HAND_F)
HAND_S = HAND_S * (-1 if HAND_S[0] > 0 else 1)  # towards the body: the palm side


def hand(P):
    d = P - HAND_O
    q = np.stack([d @ ARM_D, d @ HAND_F, d @ HAND_S], 1)
    r = cap(q, (-0.05, 0, 0), (0.05, 0, 0), 0.052, 0.056)
    r = smin(r, ell(q, (0.075, 0, 0), (0.07, 0.074, 0.053)), 0.03)
    for y, l, w in ((0.045, 0.172, 0.0325), (0, 0.183, 0.034), (-0.044, 0.166, 0.031)):
        c = tube(q, [(0.10, y * 0.95, 0), (0.145, y * 1.08, 0.004), (l, y * 1.12, 0.02)], [w, w, w * 0.93])
        r = smin(r, c, 0.011)
    th = tube(q, [(0.045, 0.035, 0.008), (0.085, 0.083, 0.014), (0.122, 0.104, 0.022)], [0.036, 0.034, 0.031])
    return smin(r, th, 0.018)


def nose(P):
    Q = mirror(P)
    d = ell(Q, (0, -0.394, 1.350), (0.050, 0.036, 0.034))
    d = smin(d, ell(Q, (0.024, -0.396, 1.341), (0.027, 0.028, 0.024)), 0.015)
    return smax(d, -ell(Q, (0.024, -0.428, 1.336), (0.009, 0.012, 0.007)), 0.008)


# shoe: own space, ankle over the origin, toe towards -Y
def last2d(q, grow=0.0):
    a, b = V(0, 0.082), V(0.006, -0.172)
    ab = b - a
    t = np.clip((q - a) @ ab / (ab @ ab), 0, 1)
    return np.linalg.norm(q - a - t[:, None] * ab, axis=1) - (0.083 + 0.024 * t) - grow


def upper(P):
    z = P[:, 2]
    d = ell(P, (0.004, -0.165, 0.078), (0.101, 0.108, 0.082))
    d = smin(d, cap(P, (0, -0.10, 0.105), (0, 0.05, 0.150), 0.074, 0.088), 0.06)
    d = smin(d, cap(P * V(1, 0.94, 1), (0, 0.055, 0.12), (0, 0.040, 0.30), 0.088, 0.097), 0.05)
    d = smax(d, last2d(P[:, :2], -0.004), 0.02)
    d = smax(d, 0.055 - z, 0.01)
    d = smax(d, z - 0.283 - 0.10 * (P[:, 1] - 0.04), 0.015)
    return smax(d, -cap(P, (0, 0.036, 0.23), (0, 0.030, 0.40), 0.074, 0.084), 0.014)


def tongue(P):
    c = V(0, -0.082, 0.262)
    a = math.radians(-24)
    q = P - c
    y = q[:, 1] * math.cos(a) - q[:, 2] * math.sin(a)
    z = q[:, 1] * math.sin(a) + q[:, 2] * math.cos(a)
    w = 0.060 + 0.012 * step(-0.06, 0.09, z)
    y = y - 1.8 * q[:, 0] ** 2
    e = np.stack([np.maximum(np.abs(q[:, 0]) - w + 0.02, 0), np.maximum(np.abs(y) - 0.004, 0),
                  np.maximum(np.abs(z) - 0.082, 0)], 1)
    return np.linalg.norm(e, axis=1) - 0.018


def shoe_front(P):
    return smin(upper(P), tongue(P), 0.01)


# ------------------------------------------------------------------ colour
ORANGE, DEEP, CREAM = srgb("#d98d2c"), srgb("#b4641c"), srgb("#f6e3bf")
INNER, DARK = srgb("#8a4b2a"), srgb("#3a1d10")


def fur(P):
    Q = mirror(P)
    n = wobble(P, 55) * 0.007 + wobble(P, 140) * 0.004
    c = np.repeat(ORANGE[None], len(P), 0)
    mix = lambda c, k, w: c * (1 - w[:, None]) + k * w[:, None]
    c = mix(c, DEEP, 0.55 * step(1.54, 1.68, Q[:, 2]) * step(0.02, -0.03, -Q[:, 1]))
    m = ell(Q, (0.155, -0.185, 1.225), (0.155, 0.17, 0.135))
    m = smin(m, ell(Q, (0.06, -0.33, 1.27), (0.085, 0.12, 0.062)), 0.03)
    m = smin(m, cap(Q, (0, -0.2, 1.2), (0, -0.2, 0.95), 0.15), 0.04)
    c = mix(c, CREAM, step(0.022, -0.022, m + n))
    b = ell(Q, (0.098, -0.215, 1.532), (0.046, 0.07, 0.024))
    c = mix(c, CREAM, 0.9 * step(0.012, -0.012, b + n * 0.7))
    e = ell(Q, (0.114, -0.262, 1.405), (0.052, 0.05, 0.046))
    c = mix(c, DARK, 0.75 * step(0.010, -0.006, e))
    cup = ear_cup(Q)
    es = ear_space(Q)
    c = mix(c, INNER, step(0.012, -0.002, cup) * step(0.03, 0.06, es[:, 2]))
    c = mix(c, DEEP, 0.8 * step(0.010, -0.002, cup) * step(0.09, 0.04, es[:, 2] + n * 2) * step(0.03, 0.06, es[:, 2]))
    return c


# ------------------------------------------------------------------ build
def lens_outline(n=48, grow=0.0):
    a = (np.arange(n) + 0.5) / n * TAU
    e = 2 / 2.9
    x = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e
    z = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    x = x * (1 + 0.13 * z)
    return x * (0.096 + grow), z * (0.064 + grow) + 0.004 * x


def face_y(x):
    return -0.345 + 1.75 * x ** 2


def glasses(face=None):
    face = face or head
    lenses, frame = [], []
    cx, cz = 0.122, 1.428
    prof = [(0.0, 0.002), (0.0, -0.010), (0.003, -0.013), (0.013, -0.013), (0.016, -0.010),
            (0.016, 0.006), (0.013, 0.009), (0.003, 0.009)]
    rings = []
    for g, y in prof:
        x, z = lens_outline(grow=g)
        z = z + (g / 0.016) * 0.007 * step(0.0, 0.05, z)  # heavier brow
        X = x + cx
        rings.append(np.stack([X, face_y(X) + y, z + cz], 1))
    frame.append(outward(*loft(rings, close=True)))
    # lens: columns of quads across the width follow the wrap of the frame
    def sheet(y):
        x, z = lens_outline(grow=0.007)
        o = np.argsort(x + 1e-4 * np.sign(z), kind="stable")
        n = len(x)
        # reorder so the ladder runs left to right
        k = np.roll(np.arange(n), n // 4 * 1)
        X = x[k] + cx
        return np.stack([X, face_y(X) + y - 0.004 * (1 - (x[k] / 0.097) ** 2), z[k] + cz], 1)
    lenses.append(outward(*loft([sheet(-0.004), sheet(0.0)])))
    frame.append(flipx(frame[0]))
    lenses.append(flipx(lenses[0]))
    xs = np.linspace(-0.030, 0.030, 9)
    frame.append(sweep(np.stack([xs, face_y(xs) - 0.002, 1.450 + 0.006 * (1 - (xs / 0.03) ** 2)], 1),
                       0.0115, 8, 1.0, up=(0, 0, 1)))
    ys = np.linspace(-0.255, 0.115, 16)
    z = 1.462 - 0.045 * step(0.03, 0.13, ys)
    side = cast(face, np.stack([0 * ys + 0.5, ys, z], 1), (-1, 0, 0))
    side[:, 0] = np.maximum(side[:, 0] + 0.007, 0)
    side[0] = (0.228, float(face_y(0.228)) + 0.004, 1.462)
    side[1] = (0.246, -0.226, 1.462)
    side[2, 0] = max(side[2, 0], 0.258)
    side[3, 0] = max(side[3, 0], 0.267)
    for _ in range(2):
        side[1:-1, 0] = np.maximum(side[1:-1, 0], (side[:-2, 0] + side[2:, 0]) / 2)
    t = sweep(side, 0.0075, 8, 1.9, up=(0, 0, 1), taper=np.linspace(1.12, 0.85, 16))
    frame += [t, flipx(t)]
    pin = [sweep([(x_, float(face_y(x_)) - 0.0145, 1.480), (x_, float(face_y(x_)) - 0.0115, 1.480)], 0.0042, 8, up=(1, 0, 0))
           for x_ in (0.219, 0.230)]
    pins = merge(*pin, *[flipx(p) for p in pin])
    return merge(*frame), merge(*lenses), pins


def coin_ring(r, y, n=48):
    a = (np.arange(n) + 0.5) / n * TAU
    return np.stack([np.sin(a) * r, 0 * a + y, np.cos(a) * r], 1)


def medallion():
    R = 0.108
    prof = [(0.98, 0.012), (1.0, 0.008), (1.0, -0.010), (0.975, -0.015), (0.90, -0.015), (0.875, -0.011),
            (0.865, -0.005), (0.80, -0.005), (0.79, -0.008), (0.77, -0.008), (0.76, -0.005), (0.4, -0.005)]
    disc = outward(*loft([coin_ring(R * r, y) for r, y in prof]))
    # the D: matching outer and inner outlines, bridged and bevelled
    def dee(w, h, cx):
        k = 9
        p = [(-w, z) for z in np.linspace(-h, h, 7)]
        p += [(x, h) for x in np.linspace(-w, 0, 5)[1:-1]]
        a = np.linspace(math.pi / 2, -math.pi / 2, k + 6)
        p += [(math.cos(q) * w * 1.0, math.sin(q) * h) for q in a]
        p += [(x, -h) for x in np.linspace(0, -w, 5)[1:-1]]
        q = np.array(p, np.float32)
        q[:, 0] += cx
        return q
    o, i = dee(0.046, 0.060, 0.008), dee(0.018, 0.030, 0.010)
    lay = lambda q, y: np.stack([q[:, 0], 0 * q[:, 0] + y, q[:, 1]], 1)
    mid = lambda t: o * (1 - t) + i * t
    letter = outward(*loft([lay(mid(0), -0.003), lay(mid(0), -0.016), lay(mid(0.1), -0.0185),
                            lay(mid(0.9), -0.0185), lay(mid(1), -0.016), lay(mid(1), -0.003)], close=True))
    def slab(w, h, y0, y1):
        def ring(w, h, y, c=0.0015):  # doubled corners keep it square when subdivided
            return V(*[(-w + c, y, -h), (0, y, -h), (w - c, y, -h), (w, y, -h + c), (w, y, h - c),
                       (w - c, y, h), (0, y, h), (-w + c, y, h), (-w, y, h - c), (-w, y, -h + c)])
        return outward(*loft([ring(w, h, y0), ring(w, h, y1 + .003), ring(w, h, y1 + .0015),
                              ring(w - .0015, h - .0015, y1), ring(w - .003, h - .003, y1)]))
    bar = slab(0.025, 0.009, -0.003, -0.0200)
    bar = (bar[0] + V(-0.034, 0, 0), bar[1])
    a = np.arange(20) / 20 * TAU
    bail = sweep(np.stack([0 * a, np.cos(a) * 0.014, R + 0.012 + np.sin(a) * 0.019], 1), 0.0075, 8, 1.7,
                 close=True, up=(1, 0, 0))
    return merge(disc, bail), merge(letter, bar)


def chain(front):
    ctrl = V(*[(0, -0.24, 0.995), (0.05, -0.235, 1.012), (0.105, -0.2, 1.05), (0.158, -0.13, 1.10),
               (0.178, 0.0, 1.13), (0.12, 0.13, 1.145), (0, 0.17, 1.15)])
    half = spline(ctrl, 80)
    f = half[:, 1] < -0.06
    p = half[f] * V(1, 0, 1) + V(0, -0.5, 0)
    half[f] = cast(front, p, (0, 1, 0)) - V(0, 0.013, 0)
    full = np.vstack([half[:-1], (half * V(-1, 1, 1))[::-1][:-1]])
    seg = np.linalg.norm(np.roll(full, -1, 0) - full, axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    n = 2 * round(s[-1] / 0.0235 / 2)
    at = np.linspace(0, s[-1], n, endpoint=False)
    ext = np.vstack([full, full[:1]])
    pos = np.stack([np.interp(at, s, ext[:, k]) for k in range(3)], 1)
    links = []
    a = np.arange(14) / 14 * TAU
    for i, p in enumerate(pos):
        t = unit(pos[(i + 1) % n] - pos[i - 1])
        out = unit(p - V(0, 0.0, p[2]))
        side = unit(np.cross(t, out))
        out = np.cross(side, t)
        r = math.radians(38 if i % 2 else -38)
        u = side * math.cos(r) + out * math.sin(r)
        w = np.cross(t, u)
        path = p + np.cos(a)[:, None] * t * 0.0195 + np.sin(a)[:, None] * u * 0.0125
        links.append(sweep(path, 0.0056, 6, close=True, up=w))
    return merge(*links)


def sole():
    n = 72
    a = (np.arange(n) + 0.5) / n * TAU
    c = V(0.003, -0.05)
    d = np.stack([np.sin(a), np.cos(a)], 1)
    def ring(grow, z):
        r = np.full(n, 0.02, np.float32)
        for _ in range(60):
            r = r - last2d(c + d * r[:, None], grow) * 0.8
        q = c + d * r[:, None]
        # even spacing keeps the toe round
        w = np.vstack([q, q[:1]])
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(w, axis=0), axis=1))])
        at = np.linspace(0, s[-1], n, endpoint=False)
        q = np.stack([np.interp(at, s, w[:, k]) for k in range(2)], 1)
        toe = 0.006 * step(-0.10, -0.30, q[:, 1])
        return np.stack([q[:, 0], q[:, 1], z + toe * (1 if z < 0.07 else 0.8)], 1)
    out = outward(*loft([ring(g, z) for g, z in ((-0.008, 0), (0.003, 0.003), (0.006, 0.008), (0.006, 0.020), (0.0, 0.0225))]))
    mid = outward(*loft([ring(g, z) for g, z in ((0.0, 0.0205), (0.0045, 0.0225), (0.009, 0.030), (0.009, 0.044), (0.0072, 0.0455),
                                                 (0.0072, 0.048), (0.009, 0.0495), (0.008, 0.064), (0.003, 0.070), (-0.006, 0.071))]))
    return mid, out


def shoe_parts():
    up = sculpt("shoe", upper, (-0.13, -0.30, 0.03), (0.13, 0.19, 0.32), 2600, 0.0065, deps=(last2d,))
    tg = sculpt("tongue", tongue, (-0.11, -0.19, 0.14), (0.11, 0.05, 0.38), 700, 0.006)
    mid, out = sole()
    black, stripe = [], []
    for sx in (-1, 1):
        X = 0.17 * sx
        d = (-sx, 0, 0)
        # quarter panel, sweeping from sole up to the laces
        black.append(patch(upper, [(X, -0.150, 0.072), (X, -0.118, 0.115), (X, -0.095, 0.150)],
                           [(X, -0.090, 0.072), (X, -0.070, 0.125), (X, -0.048, 0.190)], d, 14, 5, 0.005))
        # side flash
        for y in (-0.058, -0.016):  # Castoria double bar
            stripe.append(patch(upper, [(X, y, 0.090), (X, y + 0.024, 0.138), (X, y + 0.046, 0.186)],
                                [(X, y + 0.025, 0.090), (X, y + 0.049, 0.138), (X, y + 0.071, 0.186)],
                                d, 12, 4, 0.007))
    black.append(patch(upper, [(-0.052, -0.215, 0.3), (0, -0.236, 0.3), (0.058, -0.215, 0.3)],
                       [(-0.062, -0.140, 0.3), (0, -0.126, 0.3), (0.064, -0.140, 0.3)], (0, 0, -1), 16, 8, 0.004))
    # heel counter wraps the back in one piece
    a = np.radians(np.linspace(-78, 78, 9))
    arc = lambda z: np.stack([np.sin(a) * 0.2, 0.05 + np.cos(a) * 0.2, 0 * a + z], 1)
    black.append(patch(upper, arc(0.074), arc(0.155 + 0.05 * np.cos(a) ** 2),
                       lambda P: V(0, 0.05, 0) * V(1, 1, 0) + P * V(0, 0, 1) - P, 26, 8, 0.005))
    # padded collar
    a = np.arange(36) / 36 * TAU
    ring = np.stack([np.sin(a) * 0.090, 0.036 + np.cos(a) * 0.096, 0 * a], 1)
    ring[:, 2] = 0.272 + 0.10 * (ring[:, 1] - 0.04)
    collar = sweep(ring, 0.0185, 10, 1.15, close=True)
    # laces: crossing bars with eyelets, and a bow
    laces, eyes = [], []
    g = unit(V(0, 1, -1.0))
    rows = [(-0.128, 0.172), (-0.108, 0.200), (-0.090, 0.228), (-0.076, 0.256)]
    for i, (y, z) in enumerate(rows):
        for sx in (-1, 1):
            xs = np.linspace(-0.058, 0.058, 13)
            rise = np.linspace(-0.012, 0.012, 13) * sx
            P = np.stack([xs, y + rise * 0.55 - 0.08, z + rise + 0.08], 1)
            P = cast(shoe_front, P, g)
            nrm = unit(grad(shoe_front, P))
            lift = 0.007 + (0.007 if sx > 0 else 0) * np.exp(-(xs / 0.02) ** 2)
            P = P + nrm * lift[:, None]
            laces.append(sweep(P, 0.0098, 8, 0.55, up=nrm))
    top = laces and cast(shoe_front, V(*[(0, -0.17, 0.355)]), g)[0]
    for sx in (-1, 1):
        loop = spline([(0, 0, 0), (0.035 * sx, -0.022, 0.014), (0.068 * sx, -0.020, -0.006), (0.055 * sx, -0.018, -0.030),
                       (0.02 * sx, -0.016, -0.012), (0, -0.004, 0)], 22) + top + V(0, -0.010, -0.012)
        laces.append(sweep(loop, 0.0072, 8, 0.7))
    knot = np.stack([np.linspace(-0.011, 0.011, 5), 0 * np.arange(5), 0 * np.arange(5)], 1) + top + V(0, -0.014, -0.012)
    laces.append(sweep(knot, 0.0115, 8, 1.0, taper=[0.6, 1, 1.1, 1, 0.6]))
    return dict(Upper=up, Tongue=tg, Midsole=mid, Outsole=out, Panels=merge(*black), Stripe=merge(*stripe),
                Collar=collar, Laces=merge(*laces))


def place(geo, pos, yaw):
    v, f = geo
    c, s = math.cos(yaw), math.sin(yaw)
    x, y = v[:, 0] * c - v[:, 1] * s, v[:, 0] * s + v[:, 1] * c
    return np.stack([x + pos[0], y + pos[1], v[:, 2] + pos[2]], 1), f


def build(x=0.0, parent=None):
    C = Character("DOGE", x, parent)
    M = lambda n, *a, **k: material("DOGE_" + n, *a, **k)
    m_fur = M("Fur", "#dd8a22", 0.62, sheen=0.35, sss=0.06, vcol=True, vary=0.10, bump=((150, 150, 38), 0.35, 0.004))
    m_paw = M("Fur_Hands", "#e59a26", 0.55, sheen=0.3, sss=0.08, bump=((120, 120, 60), 0.12, 0.003))
    m_nose = M("Nose", "#0b0a0c", 0.28, coat=0.6, bump=((260, 260, 260), 0.12, 0.002))
    m_line = M("Mouth", "#2a140c", 0.5)
    m_eye = M("Eye", "#120804", 0.06, coat=1.0)
    m_glint = M("Eye_Highlight", "#ffffff", 0.2)
    cloth = ((420, 420, 420), 0.25, 0.0015)
    m_jacket = M("Fabric_Jacket", "#24212a", 0.78, sheen=0.25, bump=cloth)
    m_shirt = M("Fabric_Shirt", "#2a2730", 0.85, sheen=0.2, bump=cloth)
    m_pants = M("Fabric_Pants", "#201d26", 0.8, sheen=0.25, bump=cloth)
    m_trim = M("Fabric_Gold", "#d48a17", 0.5, sheen=0.2, bump=cloth)
    m_gold = M("Metal_Gold", "#f2ae2b", 0.24, metal=1.0)
    m_gold2 = M("Metal_Gold_Brushed", "#b3761a", 0.45, metal=1.0, bump=((90, 90, 90), 0.08, 0.002))
    m_frame = M("Glasses_Frame", "#0a0b10", 0.16, coat=0.8)
    m_lens = M("Glasses_Lens", "#07080d", 0.04, coat=1.0)
    m_lg = M("Leather_Gold", "#dc8f14", 0.34, coat=0.25, bump=((300, 300, 300), 0.1, 0.0015))
    m_lb = M("Leather_Black", "#17161b", 0.38, coat=0.2, bump=((300, 300, 300), 0.1, 0.0015))
    m_white = M("Rubber_White", "#ece9ee", 0.42)
    m_gum = M("Rubber_Gum", "#a8650f", 0.5)
    m_lace = M("Lace", "#efe2d2", 0.75, bump=((500, 500, 500), 0.3, 0.002))

    # body
    C.add("Body", "Head", sculpt("head", head, (-0.36, -0.44, 0.93), (0.36, 0.33, 1.82), 9000, 0.0095, True,
                                 deps=(ear_space, ear_cup)), m_fur, (0, 0.012, 1.13), fur)
    hl = sculpt("hand", hand, (0.33, -0.20, 0.43), (0.70, 0.13, 0.80), 2600, 0.0065)
    C.add("Body", "Hand_L", hl, m_paw, ARM[-1, :3])
    C.add("Body", "Hand_R", flipx(hl), m_paw, ARM[-1, :3] * V(-1, 1, 1))
    C.add("Body", "Nose", sculpt("nose", nose, (-0.06, -0.45, 1.29), (0.06, -0.34, 1.40), 700, 0.0035, True), m_nose,
          (0, -0.38, 1.345))
    xs = np.linspace(0, 1, 26)
    sm = spline([(0, 0, 1.268), (0.022, 0, 1.254), (0.058, 0, 1.250), (0.098, 0, 1.262), (0.128, 0, 1.288)], 26)
    sm = np.vstack([(sm * V(-1, 1, 1))[::-1][:-1], sm])
    sm[:, 1] = -0.55
    sm = cast(head, sm, (0, 1, 0))
    tp = np.sin(np.linspace(0.22, math.pi - 0.22, len(sm))) ** 0.5
    ph = cast(head, np.stack([0 * xs[:8], 0 * xs[:8] - 0.55, np.linspace(1.268, 1.318, 8)], 1), (0, 1, 0))
    C.add("Body", "Mouth", merge(sweep(sm, 0.0052, 8, taper=tp), sweep(ph, 0.0042, 8, up=(1, 0, 0))), m_line,
          (0, -0.38, 1.26))
    ec = cast(head, V(*[(0.114, -0.5, 1.405)]), (0, 1, 0))[0]
    ea = unit(V(0.22, -1, 0.02))
    for s, sx in (("L", 1), ("R", -1)):
        def ball(P, r=0.036):
            return np.linalg.norm(P, axis=1) - r
        th = (np.arange(24) + 0.5) / 24 * TAU
        rings = [np.stack([np.cos(th) * math.sin(q), 0 * th - math.cos(q), np.sin(th) * math.sin(q)], 1)
                 for q in np.linspace(0.12, math.pi - 0.12, 13)]
        ev, ef = outward(*loft(rings))
        c = (ec + V(0, 0.022, 0)) * V(sx, 1, 1)
        C.add("Body", f"Eye_{s}", (ev * V(0.043, 0.037, 0.045) + c, ef), m_eye, c)
        k = c + V(0.011, -0.0335, 0.018)
        C.add("Body", f"Eye_Highlight_{s}", (ev * V(0.0095, 0.004, 0.011) + k, ef), m_glint, k)

    # clothing
    jk = sculpt("jacket", jacket, (-0.57, -0.29, 0.52), (0.57, 0.33, 1.26), 13000, 0.0085, True,
                deps=(trunk, arm_axis))
    C.add("Clothing", "Jacket", jk, m_jacket, (0, 0.012, 0.56))
    C.add("Clothing", "Shirt", sculpt("shirt", shirt, (-0.29, -0.23, 0.50), (0.29, 0.25, 1.06), 3000, 0.0095, True,
                                      deps=(trunk,)), m_shirt, (0, 0.012, 0.56))
    C.add("Clothing", "Pants", sculpt("pants", pants, (-0.33, -0.20, 0.14), (0.33, 0.22, 0.68), 6500, 0.0085, True),
          m_pants, (0, 0.014, 0.58))
    trims = []
    # pocket panels and sleeve stripe
    trims.append(patch(jacket, [(0.140, -0.4, 0.648), (0.176, -0.4, 0.644), (0.212, -0.4, 0.644)],
                       [(0.140, -0.4, 0.790), (0.165, -0.4, 0.755), (0.200, -0.4, 0.700)], (0, 1, 0), 10, 8, 0.004))
    C.add("Clothing", "Jacket_Pockets", merge(*trims, *[flipx(t) for t in trims]), m_trim, (0, -0.15, 0.7))
    # sleeve stripe runs along the top of the arm
    ax = ARM[3:13, :3]
    nrm = unit(np.cross(ARM_D, V(0, -1, 0)))
    nrm = nrm * (1 if nrm[2] > 0 else -1)
    A, B = ax + nrm * 0.16 + V(0, -0.016, 0), ax + nrm * 0.16 + V(0, 0.016, 0)
    st = patch(jacket, A, B, -nrm, 30, 3, 0.0035)
    C.add("Clothing", "Jacket_Stripes", merge(st, flipx(st)), m_trim, ARM[2, :3] * V(0, 1, 1))
    zp = []
    for dx in (0.0,):
        z = np.linspace(0.590, 0.955, 34)
        op = 0.112 - 0.045 * step(0.84, 1.0, z) + 0.012
        P = cast(jacket, np.stack([op, 0 * z - 0.45, z], 1), (0, 1, 0))
        zp.append(sweep(P + V(0, -0.001, 0), 0.0042, 6, up=(0, -1, 0)))
    C.add("Clothing", "Jacket_Zip", merge(*zp, *[flipx(t) for t in zp]), m_gold, (0, -0.18, 0.76))
    z = np.linspace(0.545, 0.335, 12)
    A = np.stack([0 * z + 0.42, 0 * z - 0.008, z], 1)
    st = patch(pants, A, A + V(0, 0.034, 0), (-1, 0, 0), 30, 3, 0.0035)
    C.add("Clothing", "Pants_Stripes", merge(st, flipx(st)), m_trim, (0, 0.014, 0.45))

    # shoes
    mats = dict(Upper=m_lg, Tongue=m_lg, Midsole=m_white, Outsole=m_gum, Panels=m_lb, Stripe=m_lace,
                Collar=m_lb, Laces=m_lace)
    yaw = math.radians(9)
    for part, geo in shoe_parts().items():
        g = place((geo[0] * V(1.13, 1.13, 1.06), geo[1]), (0.163, 0, 0), yaw)
        C.add("Clothing", f"Shoe_L_{part}", g, mats[part], (0.158, 0.03, 0))
        C.add("Clothing", f"Shoe_R_{part}", flipx(g), mats[part], (-0.158, 0.03, 0))

    # accessories
    fr, le, pi = glasses()
    piv = (0, -0.33, 1.42)
    C.add("Accessories", "Sunglasses_Frame", fr, m_frame, piv)
    C.add("Accessories", "Sunglasses_Lenses", le, m_lens, piv, subsurf=0)
    C.add("Accessories", "Sunglasses_Pins", pi, m_gold, piv, subsurf=0)
    front = lambda P: np.minimum(np.minimum(shirt(P), head(P)), jacket(P))
    C.add("Accessories", "Chain", chain(front), m_gold, (0, 0, 1.13))
    coins = medallion()
    y = float(cast(shirt, V(*[(0, -0.5, 0.80)]), (0, 1, 0))[0, 1])
    top = float(cast(shirt, V(*[(0, -0.5, 0.94)]), (0, 1, 0))[0, 1])
    tilt = math.atan2(top - y, 0.14)
    c, s = math.cos(tilt), math.sin(tilt)
    pos = V(0, (y + top) / 2 - 0.022, 0.868)
    for part, (mv, mf), mt in zip(("Medallion", "Medallion_Letter"), coins, (m_gold2, m_gold)):
        mv = np.stack([mv[:, 0], mv[:, 1] * c + mv[:, 2] * s, -mv[:, 1] * s + mv[:, 2] * c], 1)
        C.add("Accessories", part, (mv + pos, mf), mt, pos + V(0, 0, 0.12))
    return C
