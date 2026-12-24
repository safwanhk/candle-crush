"""Shared bodies, clothes, shoes and face parts, taken from the DOGE benchmark."""
import doge as D
from charkit import *
from doge import ARM, ARM_D, HAND_F, HAND_O, HAND_S, HOOD, LEG, arm_axis, hand, last2d, pants, trunk, upper

CLOTH = ((420, 420, 420), 0.25, 0.0015)
SKIN_BUMP = ((90, 90, 90), 0.05, 0.002)

HOOD2 = spline([(0.0, -0.214, 0.948, 0.027), (0.060, -0.203, 0.985, 0.036), (0.130, -0.172, 1.045, 0.046),
                (0.205, -0.075, 1.105, 0.056), (0.222, 0.055, 1.135, 0.064), (0.13, 0.17, 1.15, 0.068),
                (-0.02, 0.2, 1.15, 0.07)], 20)


# ------------------------------------------------------------------ garments
def body_shell(Q, hem=0.556, band=1.0):
    z = Q[:, 2]
    d = trunk(Q) - 0.03
    d = d - band * (0.009 * step(hem + 0.066, hem + 0.05, z) - 0.006 * np.exp(-((z - hem - 0.058) / 0.007) ** 2))
    fold = np.sin(z * 58 + 2.2 * np.sin(Q[:, 0] * 11 + Q[:, 1] * 9))
    d = d - 0.0045 * fold * step(hem + 0.05, hem + 0.12, z) * step(0.90, 0.78, z) * step(0.05, 0.2, Q[:, 0])
    d = smax(d, hem - z, 0.018)
    return smax(d, -smax(trunk(Q) - 0.006, 0.30 - z, 0.01), 0.008)


def long_sleeve(Q, d):
    s, phi = arm_axis(Q)
    arm = tube(Q, ARM[:, :3], ARM[:, 3])
    mask = np.exp(-((s - 0.205) / 0.085) ** 2) + 0.8 * np.exp(-((s - 0.35) / 0.05) ** 2)
    arm = arm - 0.0075 * mask * np.sin(s * 72 + 1.5 * np.sin(phi + 0.6))
    e = ARM[-1, :3]
    arm = smax(arm, (Q - e) @ ARM_D - 0.012, 0.012)
    d = smin(d, arm, 0.055)
    cuff = smax(cap(Q, e - ARM_D * 0.036, e + ARM_D * 0.022, 0.092), np.abs((Q - e) @ ARM_D + 0.004) - 0.032, 0.014)
    return smin(d, cuff, 0.006)


def hoodie(P):
    Q = mirror(P)
    z = Q[:, 2]
    d = long_sleeve(Q, body_shell(Q))
    vee = np.maximum(np.maximum(Q[:, 0] - (z - 0.945) * 0.9, Q[:, 1] + 0.03), 0.95 - z)
    d = smax(d, -vee, 0.012)
    hood = tube(Q, HOOD2[:, :3], HOOD2[:, 3])
    hood = smin(hood, ell(Q, (0, 0.196, 1.06), (0.165, 0.085, 0.145)), 0.03)
    d = smin(d, hood, 0.012)
    e = ARM[-1, :3]
    return smax(d, -cap(Q, e - ARM_D * 0.05, e + ARM_D * 0.1, 0.066), 0.012)


def chest_back(P):
    """Keeps chest prints on the outside of a garment."""
    return 0.012 - trunk(P)


def short_sleeve(Q, d, r=0.0):
    s, phi = arm_axis(Q)
    arm = tube(Q, ARM[:, :3], ARM[:, 3] + 0.018 + 0.10 * np.maximum(np.linspace(0, 0.45, 14) - 0.1, 0) * 0.4)
    arm = arm - 0.004 * np.sin(s * 60 + 1.5 * np.sin(phi)) * step(0.05, 0.12, s)
    d = smin(d, smax(arm, s - 0.225, 0.012), 0.05)
    return smax(d, -smax(tube(Q, ARM[:, :3], 0 * ARM[:, 3] + 0.086 + r), 0.13 - s, 0.02), 0.01)


def bare_arm(P):
    d = tube(P, ARM[:, :3], np.linspace(0.072, 0.056, 14))
    s, _ = arm_axis(P)
    d = smax(d, 0.06 - s, 0.02)
    return smin(d, hand(P), 0.03)


# ------------------------------------------------------------------ flat art laid on a surface
def seg2(q, a, b, r):
    a, b = V(*a), V(*b)
    ab = b - a
    t = np.clip((q - a) @ ab / max(float(ab @ ab), 1e-9), 0, 1)
    return np.linalg.norm(q - a - t[:, None] * ab, axis=1) - r


def oval2(q, c, r):
    r = V(*r)
    p = q - V(*c)
    k0 = np.linalg.norm(p / r, axis=1)
    return k0 * (k0 - 1) / np.maximum(np.linalg.norm(p / (r * r), axis=1), 1e-6)


def decal(name, shape, surf, lo, hi, faces, lift=0.004, h=0.003, back=None, deps=(), key="", sym=False):
    """Solid 2D artwork (x, z) wrapped on a surface."""
    def solid(P):
        d = smax(shape(P[:, [0, 2]]), surf(P) - lift, 0.0025)
        return smax(d, back(P), 0.001) if back else smax(d, -surf(P) - 0.004, 0.001)
    return sculpt(name, solid, lo, hi, faces, h, sym, deps=deps, smooth=1, key=key)


GLYPHS = {  # centre lines in a 0.62 x 1 cell
    "A": (0.72, [[(0.05, -0.1), (0.36, 1.05), (0.67, -0.1)], [(0.18, 0.27), (0.54, 0.27)]]),
    "B": (0.64, [[(0.13, 0.13), (0.13, 0.87), (0.34, 0.87), (0.46, 0.8), (0.46, 0.62), (0.34, 0.52), (0.13, 0.52)],
                 [(0.34, 0.52), (0.49, 0.42), (0.49, 0.22), (0.36, 0.13), (0.13, 0.13)]]),
    "D": (0.64, [[(0.13, 0.13), (0.13, 0.87), (0.32, 0.87), (0.47, 0.75), (0.5, 0.5), (0.47, 0.25), (0.32, 0.13), (0.13, 0.13)]]),
    "E": (0.54, [[(0.6, 0.87), (0.13, 0.87), (0.13, 0.13), (0.6, 0.13)], [(0.13, 0.5), (0.45, 0.5)]]),
    "G": (0.64, [[(0.5, 0.68), (0.45, 0.82), (0.32, 0.88), (0.18, 0.82), (0.13, 0.65), (0.13, 0.35), (0.18, 0.18),
                  (0.32, 0.12), (0.45, 0.18), (0.51, 0.3), (0.51, 0.45), (0.34, 0.45)]]),
    "I": (0.26, [[(0.13, -0.1), (0.13, 1.1)]]),
    "K": (0.66, [[(0.13, -0.1), (0.13, 1.1)], [(0.60, 1.08), (0.15, 0.42)], [(0.30, 0.62), (0.62, -0.1)]]),
    "M": (0.84, [[(0.13, -0.1), (0.13, 0.95), (0.42, 0.32), (0.71, 0.95), (0.71, -0.1)]]),
    "N": (0.66, [[(0.13, -0.1), (0.13, 1.0), (0.53, 0.0), (0.53, 1.1)]]),
    "O": (0.64, [[(0.32, 0.87), (0.18, 0.82), (0.13, 0.65), (0.13, 0.35), (0.18, 0.18), (0.32, 0.13), (0.46, 0.18),
                  (0.51, 0.35), (0.51, 0.65), (0.46, 0.82), (0.32, 0.87)]]),
    "P": (0.62, [[(0.13, -0.1), (0.13, 0.87), (0.36, 0.87), (0.48, 0.78), (0.48, 0.56), (0.36, 0.45), (0.13, 0.45)]]),
    "R": (0.64, [[(0.13, -0.1), (0.13, 0.87), (0.36, 0.87), (0.48, 0.78), (0.48, 0.58), (0.36, 0.48), (0.13, 0.48)],
                 [(0.30, 0.48), (0.54, -0.1)]]),
    "S": (0.62, [[(0.50, 0.76), (0.42, 0.87), (0.2, 0.87), (0.12, 0.78), (0.12, 0.62), (0.22, 0.52), (0.40, 0.48),
                  (0.50, 0.38), (0.50, 0.22), (0.42, 0.13), (0.2, 0.13), (0.1, 0.24)]]),
    "X": (0.68, [[(0.04, -0.1), (0.64, 1.1)], [(0.64, -0.1), (0.04, 1.1)]]),
    "Y": (0.68, [[(0.04, 1.1), (0.34, 0.45), (0.64, 1.1)], [(0.34, 0.45), (0.34, -0.1)]]),
}


def lettering(name, word, centre, height, surf, y, faces=850, lift=0.004, slant=0.0, weight=0.125, gap=0.10,
              back=None, deps=(), key="", h=None):
    """Each letter is its own clean shell; returned as one part."""
    total = sum(GLYPHS[c][0] for c in word) + gap * (len(word) - 1)
    x, out = -total / 2, []
    for i, ch in enumerate(word):
        w, strokes = GLYPHS[ch]
        ox = centre[0] + x * height
        def shape(q, ox=ox, w=w, strokes=strokes):
            p = (q - V(ox, centre[1] - height / 2)) / height
            p = p - np.stack([slant * (p[:, 1] - 0.5), 0 * p[:, 1]], 1)
            d = np.min([seg2(p, a, b, weight) for s in strokes for a, b in zip(s, s[1:])], axis=0)
            box = np.maximum(np.abs(p[:, 0] - w / 2) - w / 2, np.abs(p[:, 1] - 0.5) - 0.5)
            return smax(d, box, 0.02) * height
        s = abs(slant) * height
        out.append(decal(f"{name}-{i}{ch}", shape, surf, (ox - 0.012 - s, y[0], centre[1] - height / 2 - 0.01),
                         (ox + w * height + 0.012 + s, y[1], centre[1] + height / 2 + 0.01), faces, lift,
                         h or max(height / 42, 0.0015), back, deps, key + repr((word, centre, height, slant, weight, gap, lift, GLYPHS[ch]))))
        x += w + gap
    return merge(*out)


# ------------------------------------------------------------------ small solids
def ball(c, r, n=20, m=11):
    th = (np.arange(n) + 0.5) / n * TAU
    rings = [np.stack([np.cos(th) * math.sin(q), 0 * th - math.cos(q), np.sin(th) * math.sin(q)], 1)
             for q in np.linspace(0.14, math.pi - 0.14, m)]
    v, f = outward(*loft(rings))
    return v * V(*(r if np.ndim(r) else (r, r, r))) + V(*c), f


def eye_disc(c, r, off, rad, lift, n=24):
    """A disc that follows the front of the ellipsoid eyeball c, r."""
    th = (np.arange(n) + 0.5) / n * TAU
    rad = V(*rad) if np.ndim(rad) else V(rad, rad)
    rings = []
    for k, l in ((1.0, -0.004), (0.99, lift * 0.6), (0.94, lift), (0.7, lift), (0.45, lift), (0.2, lift)):
        x, z = off[0] + np.cos(th) * rad[0] * k, off[1] + np.sin(th) * rad[1] * k
        y = -r[1] * np.sqrt(np.maximum(1 - (x / r[0]) ** 2 - (z / r[2]) ** 2, 0.02)) - l
        rings.append(np.stack([x, y, z], 1) + V(*c))
    n0 = len(rings[0])
    v = np.vstack(rings)
    f = [(i * n0 + k, i * n0 + (k + 1) % n0, (i + 1) * n0 + (k + 1) % n0, (i + 1) * n0 + k)
         for i in range(len(rings) - 1) for k in range(n0)] + ladder(n0, (len(rings) - 1) * n0)
    f = np.array(f)
    a, b, d = v[f[0, 0]], v[f[0, 1]], v[f[0, 2]]
    m = v[f[-1]]
    if np.cross(m[1] - m[0], m[2] - m[1])[1] > 0:
        f = f[:, ::-1]
    return v, f


def line_on(f, pts, r, n=24, d=(0, 1, 0), start=0.6, ends=0.25, out=0.0):
    """A drawn line (x, z points) laid on the face, tapered at the ends."""
    p = spline([(x, 0, z) for x, z in pts], n)
    p = p - V(*d) * start
    p = cast(f, p, d)
    if out:
        p = p + unit(grad(f, p)) * out
    t = np.sin(np.linspace(ends, math.pi - ends, n)) ** 0.5
    return sweep(p, r, 8, taper=t, up=(0, -1, 0.01))


def lathe(prof, centre, n=48, tilt=0.0):
    """Coin-like turned part facing -Y: prof = [(radius, y)] back to front."""
    v, f = outward(*loft([D.coin_ring(r, y, n) for r, y in prof]))
    return spin(v, tilt) + V(*centre), f


def spin(v, tilt):
    c, s = math.cos(tilt), math.sin(tilt)
    return np.stack([v[:, 0], v[:, 1] * c + v[:, 2] * s, -v[:, 1] * s + v[:, 2] * c], 1)


COIN = [(0.98, 0.012), (1.0, 0.008), (1.0, -0.010), (0.975, -0.015), (0.90, -0.015), (0.875, -0.011),
        (0.865, -0.005), (0.6, -0.005), (0.35, -0.005)]


def cloth_sheet(rows, thick=0.012):
    """rows of points, top to bottom -> closed double-sided cloth."""
    R = np.asarray(rows, np.float32)
    du, dv = np.gradient(R, axis=1), np.gradient(R, axis=0)
    n = unit(np.cross(du, dv)) * thick / 2
    return outward(*loft([np.vstack([a + m, (a - m)[::-1]]) for a, m in zip(R, n)]))


# ------------------------------------------------------------------ dressing room
class Dresser(Character):
    def m(self, n, *a, **k):
        return material(f"{self.name}_{n}", *a, **k)

    def pair(self, group, part, geo, mat, origin, **k):
        o = V(*origin)
        self.add(group, part + "_L", geo, mat, o, **k)
        self.add(group, part + "_R", flipx(geo), mat, o * V(-1, 1, 1), **k)

    def basics(self):
        self.black_gloss = self.m("Eye_Black", "#0d0708", 0.06, coat=1.0)
        self.glint = self.m("Eye_Highlight", "#ffffff", 0.2)
        self.line = self.m("Line", "#1d0f0c", 0.5)

    def eyes(self, c, r, iris=None, rad=0.03, off=(0, 0), white=None, pupil=None, glint=0.2, up=0.4):
        """Eyeballs with iris, pupil and two highlights, each a separate part."""
        c, r = V(*c), V(*r)
        self.pair("Body", "Eye", ball(c, r, 28, 13), white or self.black_gloss, c)
        rr = V(*rad) if np.ndim(rad) else V(rad, rad)
        if iris:
            self.pair("Body", "Iris", eye_disc(c, r, off, rr, 0.0022), iris, c)
        if pupil:
            self.pair("Body", "Pupil", eye_disc(c, r, off, rr * pupil, 0.0032), self.black_gloss, c)
        for sx, s in ((1, "L"), (-1, "R")):  # highlights sit on the same side of both eyes
            o = V(off[0] * sx, off[1])
            cc = c * V(sx, 1, 1)
            a = eye_disc(cc, r, o + rr * V(-0.32, up), rr * glint * 1.35, 0.0044, 16)
            b = eye_disc(cc, r, o + rr * V(0.34, -0.36), rr * glint * 0.6, 0.0044, 16)
            self.add("Body", f"Eye_Highlight_{s}", merge(a, b), self.glint, cc)

    def lids(self, c, r, mat, up=None, low=None, slope=0.0, k=1.09, colour=None):
        """Eyelids as their own parts so they can blink."""
        for part, h in (("Eyelid_Upper", up), ("Eyelid_Lower", low)):
            if h is None:
                continue
            sg = 1 if part.endswith("Upper") else -1
            def lid(P):
                cut = c[2] + h + slope * sg * (P[:, 0] - c[0]) - P[:, 2]
                return smax(ell(P, c, V(*r) * k), cut * sg, 0.007)
            R = V(*r) * k + 0.012
            geo = sculpt(f"{self.name}-{part}", lid, tuple((V(*c) - R).tolist()), tuple((V(*c) + R).tolist()), 420,
                         max(r) / 16, key=repr((c, r, h, slope, k)))
            self.pair("Body", part, geo, mat, c, colour=colour)

    def hands(self, mat, geo=None):
        self.pair("Body", "Hand", geo or sculpt("hand", hand, (0.33, -0.20, 0.43), (0.70, 0.13, 0.80), 2600, 0.0065),
                  mat, ARM[-1, :3])

    def arms(self, mat, fn=bare_arm, deps=()):
        geo = sculpt(f"arm-{fn.__name__}", fn, (0.14, -0.20, 0.43), (0.70, 0.17, 1.12), 3600, 0.0075,
                     deps=(hand, arm_axis, *deps))
        self.pair("Body", "Arm", geo, mat, ARM[2, :3])

    def hoodie(self, mat, string=None, pocket=True):
        geo = sculpt("hoodie", hoodie, (-0.57, -0.29, 0.52), (0.57, 0.33, 1.26), 13000, 0.0085, True,
                     deps=(trunk, arm_axis, body_shell, long_sleeve))
        self.add("Clothing", "Hoodie", geo, mat, (0, 0.012, 0.56))
        if pocket:
            p = patch(hoodie, [(-0.178, -0.4, 0.630), (-0.09, -0.4, 0.628), (0, -0.4, 0.628), (0.09, -0.4, 0.628), (0.178, -0.4, 0.630)],
                      [(-0.100, -0.4, 0.772), (-0.05, -0.4, 0.774), (0, -0.4, 0.775), (0.05, -0.4, 0.774), (0.100, -0.4, 0.772)],
                      (0, 1, 0), 26, 10, 0.009)
            self.add("Clothing", "Hoodie_Pocket", p, mat, (0, -0.17, 0.7))
        if string:
            z = np.linspace(0.985, 0.890, 14)
            P = np.stack([0.052 + 0.010 * np.sin((0.985 - z) * 22), 0 * z - 0.5, z], 1)
            P = cast(hoodie, P, (0, 1, 0)) + V(0, -0.0055, 0)
            cord = sweep(P, 0.0062, 8, up=(0, -1, 0.01))
            tip = sweep(np.stack([P[-1] + V(0, 0, 0.006), P[-1] - V(0, 0, 0.012), P[-1] - V(0, 0, 0.028)]), 0.0085, 8, up=(0, -1, 0.01))
            self.add("Clothing", "Hoodie_Drawstrings", merge(cord, tip, flipx(cord), flipx(tip)), string, (0, -0.2, 0.98))

    def pants(self, mat, stripe=None):
        geo = sculpt("pants", pants, (-0.33, -0.20, 0.14), (0.33, 0.22, 0.68), 6500, 0.0085, True)
        self.add("Clothing", "Pants", geo, mat, (0, 0.014, 0.58))
        if stripe:
            z = np.linspace(0.545, 0.335, 12)
            A = np.stack([0 * z + 0.42, 0 * z - 0.008, z], 1)
            st = patch(pants, A, A + V(0, 0.034, 0), (-1, 0, 0), 30, 3, 0.0035)
            self.add("Clothing", "Pants_Stripes", merge(st, flipx(st)), stripe, (0, 0.014, 0.45))

    def shoes(self, skip=(), toecap=None, **mats):
        """mats: Upper Tongue Midsole Outsole Panels Stripe Collar Laces"""
        parts = D.shoe_parts()
        if toecap:
            a = np.radians(np.linspace(-88, 88, 11))
            low = np.stack([np.sin(a) * 0.2, -0.165 - np.cos(a) * 0.2, 0 * a + 0.073], 1)
            top = np.stack([np.sin(a) * 0.13, -0.165 - np.cos(a) * 0.035, 0 * a + 0.27], 1)
            parts["Toecap"] = patch(upper, low, top, lambda P: V(0, -0.150, 0.066) - P, 30, 12, 0.0055)
            mats["Toecap"] = toecap
        for part, geo in parts.items():
            if part in skip:
                continue
            g = D.place((geo[0] * V(1.13, 1.13, 1.06), geo[1]), (0.163, 0, 0), math.radians(9))
            for s, q in (("L", g), ("R", flipx(g))):
                self.add("Clothing", f"Shoe_{s}_{part}", q, mats[part], (0.158 if s == "L" else -0.158, 0.03, 0))

    def leather(self, n, col, rough=0.34):
        return self.m(n, col, rough, coat=0.25, bump=((300, 300, 300), 0.1, 0.0015))

    def sunglasses(self, face, scale=(1, 1, 1), move=(0, 0, 0)):
        s, t = V(*scale), V(*move)
        inv = lambda P: face(P * s + t) / float(s.max())
        piv = V(0, -0.33, 1.42) * s + t
        frame = self.m("Glasses_Frame", "#0a0b10", 0.16, coat=0.8)
        lens = self.m("Glasses_Lens", "#07080d", 0.04, coat=1.0)
        gold = self.m("Glasses_Pins", "#f2ae2b", 0.24, metal=1.0)
        for part, geo, mat, sub in zip(("Frame", "Lenses", "Pins"), D.glasses(inv), (frame, lens, gold), (1, 0, 0)):
            self.add("Accessories", "Sunglasses_" + part, (geo[0] * s + t, geo[1]), mat, piv, subsurf=sub)
