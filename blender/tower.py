"""Castoria tower: exterior, rooftop (Sky), Villa, Gym and Candle Cafe."""
import math
import random

from kit import *

X0, X1, Z0, Z1, FH = -19.35, 19.45, -11.85, 11.95, 3.45
CX, CZ = (X0 + X1) / 2, (Z0 + Z1) / 2
ROOF = FH * 3
CEIL = 2.95
LIFT = (X1 - 2.15, CZ + 4.6, 1.55)

SHELL, SHELL2, FRAME = "#2a2634", "#1b1824", "#15121c"
METAL, GOLD = "#4a4658", "#c79a5c"
WARM, WARMW, BLUE, VIOLET = "#ff8a3d", "#ffdcb4", "#3d6bff", "#7d3dff"
WOOD, WALNUT, OAK = "#8a5f3c", "#5a3a26", "#b0814f"
CREAM, TAUPE = "#d8c6ae", "#8d7a6c"
R, U, F, B_ = (1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1)
STRIP = (2.6, 26)


def outset(o, r=2.0):
    return rrect(X0 - o, X1 + o, Z0 - o, Z1 + o, r)


# ------------------------------------------------------------------ furniture
def planter(x, z, sx, sz, h, rng, palms=(), y=0.0, dense=1.0):
    with at(x, y, z):
        box(0, 0, 0, sx, h, sz, "#2b2632", "gloss", skip="b")
        box(0, h, 0, sx - 0.12, 0.02, sz - 0.12, "#2a1c14", skip="b")
        for s in (-1, 1):
            box(0, 0.03, s * (sz / 2 + 0.012), sx * 0.96, 0.03, 0.02, WARM, "glow", 9, STRIP)
        n = max(2, int(sx * sz * 3.4 * dense))
        for _ in range(n):
            bush(rng.uniform(-0.4, 0.4) * sx, h, rng.uniform(-0.36, 0.36) * sz, rng.uniform(0.3, 0.46), rng, 12)
        for px, pz, ph in palms:
            palm(px, h, pz, ph, rng)


def pot(x, z, rng, s=1.0, tree=False):
    with at(x, 0, z):
        lathe(0, 0, 0, [(0.17 * s, 0), (0.25 * s, 0.46 * s), (0.27 * s, 0.5 * s)], "#3a3340", "gloss", 14)
        if tree:
            palm(0, 0.48 * s, 0, 1.45 * s, rng, False)
        bush(0, 0.48 * s, 0, 0.4 * s, rng, 20)


def sofa(x, z, w, ry=0, col="#8f7c9e", cush="#c7a27a"):
    with at(x, 0, z, ry):
        box(0, 0.06, 0, w, 0.24, 0.86, FRAME)
        box(0, 0.3, 0.04, w - 0.3, 0.19, 0.78, col)
        box(0, 0.3, -0.36, w, 0.52, 0.2, col)
        for s in (-1, 1):
            box(s * (w / 2 - 0.09), 0.3, 0.02, 0.18, 0.34, 0.84, col)
            box(s * (w / 2 - 0.42), 0.5, -0.2, 0.4, 0.34, 0.12, cush, ry=s * 0.12)
        box(0, 0.02, 0.4, w * 0.9, 0.03, 0.02, WARMW, "glow", 9, (1.6, 10))


def chair(x, z, ry=0, col="#c4b7a6"):
    with at(x, 0, z, ry):
        for sx in (-1, 1):
            for sz in (-1, 1):
                box(sx * 0.19, 0, sz * 0.18, 0.03, 0.44, 0.03, GOLD, "gloss", 9, skip="tb")
        box(0, 0.43, 0, 0.46, 0.07, 0.45, col)
        box(0, 0.5, -0.2, 0.46, 0.38, 0.06, col)


def stool(x, z, y=0.0, h=0.76, col="#a5673f"):
    with at(x, y, z):
        cyl(0, 0, 0, 0.19, 0.03, METAL, "gloss", 14)
        cyl(0, 0.03, 0, 0.028, h - 0.06, METAL, "gloss", 8)
        ring(0, 0.28, 0, 0.15, 0.012, GOLD, "gloss", 16, (0, 0), 4)
        cyl(0, h - 0.03, 0, 0.19, 0.08, col, "matte", 16)


def round_table(x, z, r=0.45, y=0.0, top="#4a3a34", items=True):
    with at(x, y, z):
        cyl(0, 0, 0, r * 0.55, 0.03, METAL, "gloss", 18)
        cyl(0, 0.03, 0, 0.035, 0.68, METAL, "gloss", 8)
        cyl(0, 0.71, 0, r, 0.04, top, "gloss", 26)
        if items:
            cyl(0.1, 0.75, 0.05, 0.04, 0.07, "#efe6da", "matte", 10)
            cyl(-0.08, 0.75, -0.06, 0.035, 0.1, "#ffb765", "glow", 8, glow=(2.4, 25))


def pendant(x, z, y, drop=0.7, r=0.13, col=WARMW):
    cyl(x, y - drop, z, 0.008, drop, FRAME, "matte", 4)
    ball(x, y - drop - r * 0.6, z, r, r, r, col, "glow", 12, 7, (1.9, 34))
    cyl(x, y - drop + r * 0.3, z, r * 0.5, 0.06, GOLD, "gloss", 10)


def bottles(x, y, z, w, rng, ry=0):
    with at(x, y, z, ry):
        k = -w / 2 + 0.08
        while k < w / 2 - 0.05:
            h = rng.uniform(0.18, 0.3)
            c = rng.choice(["#b5651d", "#3f7d4a", "#7d2c2c", "#d8b26a", "#33507d", "#e2d5c0"])
            lathe(k, 0, 0, [(0.036, 0), (0.036, h * 0.6), (0.013, h * 0.78), (0.013, h)], c, "gloss", 7)
            k += rng.uniform(0.11, 0.18)


def shelf_wall(x, z, w, rng, ry=0, levels=(1.15, 1.65, 2.15), y=0.0):
    with at(x, y, z, ry):
        box(0, 0, 0, w, 2.7, 0.08, WALNUT)
        for h in levels:
            box(0, h - 0.04, 0.18, w - 0.2, 0.035, 0.3, OAK)
            box(0, h - 0.055, 0.06, w - 0.3, 0.02, 0.02, WARMW, "glow", 9, (2.0, 22))
            bottles(0, h, 0.2, w - 0.4, rng)


def counter(x, z, w, d=0.75, ry=0, front=WALNUT, h=1.02):
    with at(x, 0, z, ry):
        box(0, 0.08, 0, w, h - 0.14, d, front, tess=0.9)
        for k in range(int(w / 0.3)):
            box(-w / 2 + 0.15 + k * 0.3, 0.1, d / 2 + 0.012, 0.05, h - 0.2, 0.025, OAK, skip="btn")
        box(0, h - 0.06, 0.04, w + 0.14, 0.06, d + 0.2, "#6a5a58", "gloss", 0.9)
        box(0, 0.05, d / 2, w * 0.98, 0.025, 0.03, WARM, "glow", 9, STRIP)
        box(0, h - 0.09, d / 2 + 0.06, w * 0.98, 0.02, 0.02, WARMW, "glow", 9, (2.0, 22))


def downlights(xa, xb, za, zb, y, sx=2.6, sz=2.4, length=1.5, power=9.0, ry=0):
    """Recessed linear ceiling lights in an even grid."""
    nx, nz = max(1, round((xb - xa) / sx)), max(1, round((zb - za) / sz))
    for i in range(nx):
        for j in range(nz):
            x, z = xa + (i + 0.5) * (xb - xa) / nx, za + (j + 0.5) * (zb - za) / nz
            a, b = (length, 0.13) if ry == 0 else (0.13, length)
            box(x, y - 0.03, z, a + 0.08, 0.03, b + 0.08, FRAME, skip="t")
            box(x, y - 0.036, z, a, 0.012, b, WARMW, "glow", 9, (1.9, power * 2.4), skip="t")


def floor_and_ceiling(y, col, vary, rng, tess=0.62, kind="gloss"):
    grid((X0 + 0.1, y, Z1 - 0.1), (X1 - X0 - 0.2, 0, 0), (0, 0, -(Z1 - Z0 - 0.2)), col, kind, tess, vary=vary, rng=rng)


def ceiling(col="#5a5058"):
    grid((X0 + 0.1, CEIL, Z0 + 0.1), (X1 - X0 - 0.2, 0, 0), (0, 0, Z1 - Z0 - 0.2), col, "matte", 0.9)


# ------------------------------------------------------------------- exterior
def facade(length, storeys):
    """Local frame: x along the wall, +z outward, wall face at z = 0."""
    for y, wins in storeys:
        with at(0, y, 0):
            box(0, 0, -0.17, length, 0.3, 0.34, SHELL, "gloss")
            box(0, 2.78, -0.17, length, FH - 2.78, 0.34, SHELL, "gloss")
            edge = -length / 2
            for a, b in sorted(wins) + [(length / 2, length / 2)]:
                if a - edge > 0.02:
                    box((edge + a) / 2, 0.3, -0.17, a - edge, 2.48, 0.34, SHELL2, "gloss", 0.8)
                edge = b
            for a, b in wins:
                w = b - a
                grid((a, 0.3, -0.2), (w, 0, 0), (0, 2.48, 0), "#aab4ff", "glass", 99)
                n = max(2, round(w / 1.35))
                for k in range(n + 1):
                    big = k in (0, n)
                    box(a + w * k / n, 0.3, -0.12, 0.13 if big else 0.06, 2.48, 0.16, FRAME, "gloss", 9, skip="tb")
                box((a + b) / 2, 0.86, -0.12, w, 0.045, 0.12, FRAME, "gloss", 9, skip="ew")
                box((a + b) / 2, 2.72, -0.02, w, 0.035, 0.05, WARM, "glow", 9, (1.8, 16))
                box((a + b) / 2, 0.28, 0.05, w + 0.1, 0.05, 0.14, METAL, "gloss", 2)


def band(y, h, out, strip=BLUE, lip=None):
    """Projecting rounded storey band with a light line."""
    skin([(outset(0.0), y), (outset(out), y + h * 0.12), (outset(out), y + h * 0.88), (outset(0.0), y + h)],
         SHELL, "gloss")
    skin([(outset(out + 0.015), y + h * 0.42), (outset(out + 0.015), y + h * 0.42 + 0.055)], strip, "glow", (2.6, 24))
    if lip:
        skin([(outset(out + 0.015), y + h * 0.8), (outset(out + 0.015), y + h * 0.8 + 0.05)], lip, "glow", STRIP)


def rail(outline, y, h=1.02):
    skin([(outline, y + 0.06), (outline, y + h)], "#b8c4ff", "glass")
    tube([(p[0], y + h, p[1]) for p in outline], 0.028, "#8a86a0", "gloss", 6, closed=True)
    tube([(p[0], y + 0.05, p[1]) for p in outline], 0.022, METAL, "gloss", 4, closed=True)
    for k in range(0, len(outline), 2):
        box(outline[k][0], y, outline[k][1], 0.045, h, 0.045, "#5b566c", "gloss", 9, skip="tb")


def flat_cap(outline, y, inner, steps, col, kind="gloss"):
    """Horizontal ring between an outline and a matching inner outline."""
    rings = []
    for i in range(steps + 1):
        t = i / steps
        rings.append(([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(outline, inner)], y))
    skin(rings, col, kind)


ICONS = {
    "Sky": [[(-0.3, -0.16), (-0.42, -0.1), (-0.44, 0.03), (-0.34, 0.12), (-0.24, 0.12), (-0.18, 0.25), (-0.02, 0.3),
             (0.14, 0.24), (0.2, 0.11), (0.34, 0.1), (0.42, 0.0), (0.4, -0.11), (0.3, -0.16)]],
    "Villa": [[(-0.28, 0.0), (-0.28, -0.28), (-0.08, -0.28), (-0.08, -0.08), (0.08, -0.08), (0.08, -0.28), (0.28, -0.28),
               (0.28, 0.0), (0.38, 0.0), (0.0, 0.32), (-0.38, 0.0)]],
    "Gym": [[(-0.2, -0.05), (0.2, -0.05), (0.2, 0.05), (-0.2, 0.05)]]
    + [[(s * a, -h), (s * b, -h), (s * b, h), (s * a, h)] for s in (-1, 1) for a, b, h in ((0.2, 0.3, 0.22), (0.3, 0.4, 0.14))],
    "Candle Café": [[(-0.28, 0.08), (-0.24, -0.26), (0.16, -0.26), (0.2, 0.08)],
                    [(0.2, 0.02), (0.36, 0.0), (0.34, -0.16), (0.18, -0.16)],
                    [(-0.12, 0.16), (-0.16, 0.24), (-0.1, 0.32), (-0.13, 0.4)],
                    [(0.04, 0.16), (0.0, 0.24), (0.06, 0.32), (0.03, 0.4)]],
}


def directory(x, w):
    """Lit floor directory on the south wall; local +z is outward."""
    top = FH * 3 - 0.75
    box(x, 0.15, 0.1, w, top - 0.15, 0.22, FRAME, "gloss", 0.8)
    row = (top - 1.1) / 4
    for i, name in enumerate(["Candle Café", "Gym", "Villa", "Sky"]):
        y = 0.75 + row * (i + 0.5)
        for path in ICONS[name]:
            stroke([(p[0] * 1.35, p[1] * 1.35) for p in path], 0.032, (x - w / 2 + 1.15, y, 0.25), R, U,
                   WARM, (2.8, 20), True)
        text(name, 0.86, (x - w / 2 + 2.15, y, 0.235), R, U, "#ffffff", (1.6, 4), "LEFT")
        if i:
            box(x, 0.75 + row * i, 0.215, w * 0.9, 0.02, 0.012, "#3a3550", "gloss", 9)


def exterior(rng):
    hx, hz = X1 - X0, Z1 - Z0
    south = [(-14.4, -6.4), (-5.6, 2.4), (3.2, 10.2)]
    with at(CX, 0, Z1):
        facade(hx, [(0, south), (FH, south), (FH * 2, south)])
        # Tall logo panel, west end
        px = -hx / 2 + 2.45
        box(px, 0.15, 0.1, 4.3, FH * 3 - 0.9, 0.22, FRAME, "gloss", 0.8)
        logo(3.6, (px, FH * 1.62, 0.24), R, U, (2.0, 9))
        box(px + 2.2, 0.15, 0.2, 0.07, FH * 3 - 0.9, 0.07, WARM, "glow", 1.2, STRIP)
        box(px - 2.2, 0.15, 0.2, 0.07, FH * 3 - 0.9, 0.07, BLUE, "glow", 1.2, STRIP)
        directory(14.6, 7.0)
    with at(X1, 0, CZ, math.pi / 2):
        east = [(-9.6, -1.4), (-0.6, 5.4)]
        facade(hz, [(0, [(-9.6, -1.4), (6.4, 10.6)]), (FH, [(-9.6, 0.4)]), (FH * 2, east + [(6.4, 10.4)])])
        box(5.6, FH + 0.4, 0.06, 7.0, 2.5, 0.14, FRAME, "gloss", 0.8)
        logo(1.9, (5.6, FH + 1.66, 0.15), R, U, (1.9, 8))
        # Entrance with a glowing canopy
        box(2.4, 0, 0.02, 3.2, 2.6, 0.1, "#6b4a30", "matte", 0.7)
        for s in (-1, 1):
            grid((2.4 + s * 0.72 - 0.66, 0.05, 0.09), (1.32, 0, 0), (0, 2.3, 0), WARMW, "glow", 9, (0.9, 7))
            box(2.4 + s * 0.12, 0.8, 0.13, 0.04, 0.9, 0.04, GOLD, "gloss", 9)
        box(2.4, 2.66, 0.95, 4.4, 0.16, 1.9, SHELL, "gloss", 0.8)
        box(2.4, 2.63, 0.95, 4.1, 0.03, 1.6, WARMW, "glow", 9, (1.7, 9), skip="t")
        box(2.4, 2.73, 1.92, 4.4, 0.05, 0.03, WARM, "glow", 9, STRIP)
    with at(CX, 0, Z0, math.pi):
        north = [(-16.5, -8.5), (-7.5, 0.5), (1.5, 9.5), (10.5, 16.5)]
        facade(hx, [(0, north[:1] + north[2:]), (FH, north), (FH * 2, north)])
        logo(2.0, (-3.5, 1.6, 0.03), R, U, (1.9, 8))
    with at(X0, 0, CZ, -math.pi / 2):
        west = [(-9.8, -3.4), (3.4, 9.8)]
        facade(hz, [(0, west), (FH, west), (FH * 2, west)])
        box(0, 0.15, 0.1, 5.6, FH * 3 - 0.9, 0.22, FRAME, "gloss", 0.8)
        logo(3.6, (0, FH * 1.62, 0.24), R, U, (2.0, 9))
        for s in (-1, 1):
            box(s * 2.85, 0.15, 0.2, 0.07, FH * 3 - 0.9, 0.07, BLUE, "glow", 1.2, STRIP)

    # Rounded corner pillars with vertical light lines
    for x, z, a in ((X1, Z1, 0.25), (X1, Z0, 0.75), (X0, Z0, 1.25), (X0, Z1, 1.75)):
        d = a * math.pi
        cx, cz = x - math.copysign(0.75, x), z - math.copysign(0.75, z)
        lathe(cx, 0, cz, [(1.12, h * FH * 3 / 10) for h in range(11)], SHELL, "gloss", 20)
        c = VIOLET if (x > 0) else BLUE
        for da in (-0.42, 0.42):
            box(cx + math.sin(d + da) * 1.13, 0.1, cz + math.cos(d + da) * 1.13, 0.08, FH * 3 - 0.8, 0.08, c,
                "glow", 1.2, (2.8, 26), ry=d + da)

    band(FH - 0.32, 0.58, 0.5)
    band(FH * 2 - 0.32, 0.58, 0.5)
    # Rooftop cornice: deep rounded crown, warm upper line, blue under-line
    top = ROOF + 0.02
    skin([(outset(0.0), ROOF - 0.95), (outset(0.85), ROOF - 0.78), (outset(1.1), ROOF - 0.5), (outset(1.1), top - 0.05),
          (outset(1.04), top)], SHELL, "gloss")
    skin([(outset(1.12), ROOF - 0.16), (outset(1.12), ROOF - 0.07)], WARM, "glow", (3.0, 34))
    skin([(outset(0.87), ROOF - 0.77), (outset(0.89), ROOF - 0.71)], BLUE, "glow", (2.6, 24))
    flat_cap(outset(1.04), top, rrect(X0 + 0.05, X1 - 0.05, Z0 + 0.05, Z1 - 0.05, 0.9), 2, "#3a3442")

    # Lower promenade deck
    dk = lambda o, r=2.6: rrect(-22.3 - o, 23.7 + o, -14.2 - o, 16.0 + o, r)
    inner = rrect(X0 - 0.02, X1 + 0.02, Z0 - 0.02, Z1 + 0.02, 0.9)
    # Same corner/step structure is needed to bridge: resample inner onto deck directions
    outer = dk(0)
    inner = [(min(X1, max(X0, p[0])), min(Z1, max(Z0, p[1]))) for p in outer]
    flat_cap(outer, -0.03, inner, 5, "#6a5446")
    skin([(dk(-0.7), -1.25), (dk(-0.1), -1.05), (dk(0.12), -0.8), (dk(0.12), -0.12), (dk(0), -0.03)], SHELL, "gloss")
    skin([(dk(0.14), -0.24), (dk(0.14), -0.14)], WARM, "glow", (3.0, 34))
    skin([(dk(0.13), -0.82), (dk(0.13), -0.74)], VIOLET, "glow", (2.8, 26))
    rail(dk(-0.35), -0.03)
    flat_cap(dk(-0.7), -1.25, [(p[0] * 0.02, p[1] * 0.02) for p in outer], 6, SHELL2, "gloss")

    # Promenade planting and seating
    y = -0.03
    for x, z, ph in ((22.2, 14.4, 1.75), (-20.9, 14.4, 2.6), (22.1, -12.4, 2.9), (-20.8, -12.6, 2.6)):
        with at(x, y, z):
            lathe(0, 0, 0, [(0.95, 0), (1.05, 0.55), (0.98, 0.6)], "#332d3c", "gloss", 24)
            ring(0, 0.06, 0, 1.0, 0.025, WARM, glow=STRIP, n=28)
            for _ in range(9):
                bush(rng.uniform(-0.55, 0.55), 0.58, rng.uniform(-0.55, 0.55), 0.42, rng, 12)
            palm(0, 0.55, 0, ph, rng)
    planter(21.9, 6.2, 1.0, 2.4, 0.5, rng, [(0, 0.2, 2.7)], y)
    planter(21.9, -5.2, 1.0, 2.4, 0.5, rng, [(0, 0, 2.5)], y)
    for x in (-12, -3, 6):
        planter(x, 14.6, 2.4, 0.7, 0.45, rng, [], y)
    for x, z, r_ in ((-7.6, 14.2, 0), (1.6, 14.2, 0), (21.6, 1.2, -math.pi / 2)):
        with at(x, y, z, math.pi + r_):
            box(0, 0.18, 0, 2.2, 0.1, 0.55, OAK)
            box(0, 0, 0, 1.9, 0.18, 0.35, FRAME)
            box(0, 0.06, -0.2, 1.8, 0.03, 0.02, WARM, "glow", 9, STRIP)

    # Hull below the deck
    def hull(t, k=1.0):
        s = math.cos(t * math.pi / 2) ** 0.46
        n, pts = 96, []
        for i in range(n):
            a = i / n * TAU
            c, q = math.sin(a), math.cos(a)
            e = 0.82
            pts.append((0.7 + math.copysign(abs(c) ** e, c) * 21.6 * s * k, 0.9 + math.copysign(abs(q) ** e, q) * 14.0 * s * k))
        return pts
    hy = lambda t: -1.2 - 11.5 * t
    ts = [0, 0.05, 0.14, 0.26, 0.27, 0.42, 0.43, 0.58, 0.72, 0.86, 0.96, 0.995]
    skin([(hull(t), hy(t)) for t in reversed(ts)], "#7a6c94", "gloss", smooth=True)
    for t, col, gaps, w in ((0.2, WARM, (4, 15), 0.16), (0.4, VIOLET, None, 0.24), (0.54, VIOLET, None, 0.24), (0.68, VIOLET, None, 0.24), (0.8, VIOLET, None, 0.2),
                            (0.1, VIOLET, (30, 92), 0.12)):
        lo, hi = hull(t, 1.006), hull(t - w / 11.5, 1.006)
        n = len(lo)
        for k in range(n):
            if gaps and not (gaps[0] <= k < gaps[1]) or (gaps is None and k % 8 == 0):
                continue
            m = (k + 1) % n
            add([(lo[k][0], hy(t), lo[k][1]), (lo[m][0], hy(t), lo[m][1]), (hi[m][0], hy(t) + w, hi[m][1]),
                 (hi[k][0], hy(t) + w, hi[k][1])], [(0, 1, 2, 3)], col, "glow", False, (3.2, 150))
    # Landing legs
    for x, z in ((20.6, 13.0), (-19.2, 13.0), (20.6, -11.2), (-19.2, -11.2), (0.7, 14.2)):
        d = math.atan2(x, z)
        lathe(x, -5.0, z, [(0.12, 0), (0.3, 0.35), (0.62, 2.7), (0.86, 3.5), (0.95, 3.95)], "#3c3745", "gloss", 6, smooth=False)
        with at(x, 0, z, d):
            add([(-0.06, -4.5, 0.42), (0.06, -4.5, 0.42), (0.1, -1.75, 0.86), (-0.1, -1.75, 0.86)], [(0, 1, 2, 3)],
                WARM, "glow", False, (3.0, 40))


def rocks(rng):
    for x, y, z, r in ((-17, -6.5, 15, 1.5), (-13, -8.6, 14, 0.8), (-19.5, -4.4, 15.5, 0.45), (-20.5, -8, 13, 0.35),
                       (-10.5, -10.6, 13.5, 0.85), (-5, -10, 15, 0.75), (-1.5, -12.4, 14.5, 1.15), (15.5, -10.5, 14.5, 1.7),
                       (22.5, -9.4, 8, 0.75), (25, -9.6, 2, 1.5), (27, -7.5, -4, 0.85), (23, -12, -1, 0.5),
                       (-24, -8, -4, 1.2), (-21, -11, 3, 0.8), (8, -12, -14, 1.3), (-9, -10, -15, 1.1), (4.5, -13, 12, 0.5)):
        rock(x, y, z, r, rng)


# ---------------------------------------------------------------------- floor 3
def craft(x, z, ry):
    with at(x, 0, z, ry), scaled(1.4):
        prof = [(0.0001, -3.1, 0.55), (0.55, -2.7, 0.55), (1.15, -1.8, 0.62), (1.5, -0.6, 0.68), (1.55, 0.5, 0.7),
                (1.35, 1.6, 0.66), (0.9, 2.5, 0.58), (0.35, 3.0, 0.52), (0.0001, 3.15, 0.5)]
        n = 20
        def shell(w0, w1, lift, a0, a1, zlo, zhi, col, kind, glow=(0, 0)):
            rows = [p for p in prof if zlo <= p[1] <= zhi]
            vs, fs, m = [], [], n + 1
            for r, zz, cy in rows:
                for k in range(m):
                    a = a0 + (a1 - a0) * k / n
                    vs.append((math.cos(a) * r * w0, cy + 0.35 + math.sin(a) * (0.72 if math.sin(a) > 0 else 0.42) * (r / 1.55) ** 0.7 * w1 + lift, zz))
            for i in range(len(rows) - 1):
                for k in range(n):
                    fs.append((i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k))
            add(vs, fs, col, kind, True, glow)
        shell(1, 1, 0, 0, TAU, -9, 9, "#e6e2f2", "gloss")
        shell(0.86, 1.1, 0.03, 0.42, math.pi - 0.42, -0.7, 2.6, "#0c0e1c", "gloss")
        for s in (-1, 1):
            tube([(s * r * 1.02, cy + 0.33, zz) for r, zz, cy in prof[1:-1]], 0.035, WARM, "glow", 5, (2.8, 30))
            box(s * 1.0, 0, 0.9, 0.09, 0.55, 0.09, METAL, "gloss", 9)
            box(s * 1.0, 0, 0.9, 0.16, 0.05, 0.9, METAL, "gloss", 9)
            box(s * 1.0, 0, -1.1, 0.09, 0.55, 0.09, METAL, "gloss", 9)
            box(s * 1.0, 0, -1.1, 0.16, 0.05, 0.9, METAL, "gloss", 9)
            box(s * 0.75, 1.0, -2.6, 0.05, 0.62, 0.8, "#cfcbe0", "gloss", 9, ry=s * 0.12)


def sky(rng):
    with at(0, ROOF, 0):
        grid((X0 + 0.05, 0.03, Z1 - 0.05), (X1 - X0 - 0.1, 0, 0), (0, 0, -(Z1 - Z0 - 0.1)), "#575060", "gloss", 0.65, vary=0.07, rng=rng)
        rail(outset(0.75), 0.02)
        ln = outset(0.35)
        tube([(p[0], 0.05, p[1]) for p in ln], 0.035, WARM, "glow", 4, (2.4, 26), True)
        # Deck markings
        for a, b, c, d in ((-6.6, Z0 + 1.0, 0.06, 21.5), (3.4, Z0 + 0.9, 0.06, 4.0)):
            box(a, 0.032, b + d / 2, c, 0.012, d, "#ffb98a", "glow", 1.5, (0.9, 6), skip="b")
        box(-1.6, 0.032, Z0 + 4.9, 10.0, 0.012, 0.06, "#ffb98a", "glow", 1.5, (0.9, 6), skip="b")
        # Landing pad
        for r0, r1, c, g in ((3.95, 4.12, WARM, (3.0, 26)), (3.3, 3.36, "#ffb98a", (1.0, 5))):
            disc(-12.2, 0.05, -2.6, r0, r1, c, glow=g, n=64)
        with at(0, 0.04, 0):
            craft(-12.2, -2.6, 1.15)
        # Centre emblem
        logo(6.2, (1.6, 0.055, -0.6), R, B_, (2.1, 9))
        text("CASTORIA", 2.5, (1.6, 0.06, 4.3), R, B_, "#ffffff", (1.7, 6), weight=0.02)

        # Sky bar kiosk with the rooftop sign
        kx, kz = 9.0, Z0 + 2.3
        with at(kx, 0.03, kz):
            box(0, 0, -1.55, 9.2, 2.75, 0.2, SHELL2, "gloss")
            for sx in (-1, 1):
                box(sx * 4.5, 0, 0, 0.22, 2.75, 3.2, SHELL2, "gloss")
                box(sx * 2.4, 0, 1.52, 0.12, 2.6, 0.12, FRAME, "gloss")
            grid((-4.4, 0.012, 1.5), (8.8, 0, 0), (0, 0, -3.0), OAK, "matte", 0.6, vary=0.1, rng=rng)
            box(0, 2.7, 0.1, 9.8, 0.26, 3.9, SHELL, "gloss")
            box(0, 2.66, 0.1, 8.6, 0.03, 2.6, "#4a3a34", skip="t")
            for k in range(4):
                box(-3.2 + k * 2.13, 2.63, 0.0, 1.5, 0.02, 0.16, WARMW, "glow", 9, (2.0, 26), skip="t")
            box(0, 2.76, 2.06, 9.6, 0.05, 0.03, WARM, "glow", 9, STRIP)
            shelf_wall(0, -1.42, 8.4, rng)
            counter(0, 0.35, 7.6, 0.7)
            for k in range(6):
                stool(-3.1 + k * 1.24, 1.15)
            box(0, 2.96, -0.3, 9.6, 2.5, 0.4, FRAME, "gloss", 0.9)
            for z_, h_ in ((0, 2.96), (0, 5.43)):
                box(0, h_, -0.3, 9.66, 0.05, 0.46, VIOLET, "glow", 9, (2.4, 18))
            logo(1.7, (-3.55, 4.22, -0.08), R, U, (2.0, 8))
            text("CASTORIA", 1.25, (0.9, 4.2, -0.085), R, U, "#ffffff", (1.8, 7), weight=0.016)

        # Lounge, south-east
        with at(12.0, 0.03, 7.4):
            cyl(0, 0, 0, 2.9, 0.015, "#4b4152", "matte", 40)
            sofa(0, -1.75, 3.2, 0, "#a596b8")
            sofa(-1.95, 0, 2.6, math.pi / 2, "#a596b8")
            sofa(1.95, 0.1, 1.5, -math.pi / 2, "#a596b8")
            lathe(0, 0, 0, [(0.4, 0), (0.3, 0.3), (0.95, 0.36), (0.95, 0.41)], "#c9c2dc", "gloss", 28)
            cyl(0.2, 0.41, 0, 0.05, 0.12, "#ffb765", "glow", 8, glow=(2.6, 60))
        with at(-14.2, 0.03, 8.4):
            sofa(0, -1.0, 2.4, 0, "#8c7fa3")
            sofa(0, 1.2, 2.4, math.pi, "#8c7fa3")
            lathe(0, 0, 0.1, [(0.3, 0), (0.22, 0.3), (0.6, 0.35), (0.6, 0.4)], "#c9c2dc", "gloss", 20)

        # Planting along the edges
        for x, z, sx, sz, p in (
            (-17.6, 10.6, 2.4, 1.1, [(-0.4, 0, 2.5), (0.7, 0.1, 2.0)]), (-18.2, -9.6, 1.2, 3.0, [(0, 0.5, 2.6)]),
            (-7.0, -10.7, 3.0, 1.1, [(-0.7, 0, 2.7), (0.8, 0, 2.2)]), (2.0, -10.4, 2.4, 1.5, [(0, 0, 3.4)]),
            (15.6, -10.4, 2.6, 1.3, [(-0.5, 0, 3.0), (0.7, 0, 2.4)]), (18.0, -4.6, 1.2, 3.2, [(0, 0.4, 2.9), (0, -0.9, 2.3)]),
            (17.8, 9.9, 1.5, 2.2, [(0, 0, 2.3)]), (6.6, 10.9, 3.4, 0.9, []), (-4.0, 10.9, 3.4, 0.9, []),
            (-11.0, 10.9, 2.0, 0.9, []),
        ):
            planter(x, z, sx, sz, 0.55, rng, p, 0.03)
        # Beacons
        for x, z in ((X0 - 0.1, Z0 - 0.1), (X1 + 0.1, Z0 - 0.1), (X0 - 0.1, Z1 + 0.1), (X1 + 0.1, Z1 + 0.1)):
            cyl(x, 0.02, z, 0.13, 0.5, FRAME, "gloss", 10)
            cyl(x, 0.5, z, 0.1, 3.1, WARM, "glow", 10, glow=(3.4, 60))


# ---------------------------------------------------------------------- floor 0
def cafe(rng):
    floor_and_ceiling(0.03, "#a58a6c", 0.1, rng)
    ceiling("#6e6460")
    downlights(X0 + 1, X1 - 1, Z0 + 1, Z1 - 1, CEIL, 3.6, 3.3, 1.8, 10)
    # Backlit bar on the north wall
    shelf_wall(-1.2, Z0 + 0.42, 12.4, rng)
    counter(-1.2, -8.1, 12.0, 0.8)
    with at(4.9, 0, -9.2):
        counter(0, 0, 2.4, 0.8, math.pi / 2)
    for k in range(9):
        stool(-6.4 + k * 1.25, -7.15)
    for k in range(8):
        pendant(-6.2 + k * 1.42, -7.9, CEIL, 0.75)
    with at(-3.2, 1.02, -8.15):  # espresso machine
        box(0, 0.05, 0, 0.95, 0.42, 0.5, "#b9b4c4", "gloss")
        box(0, 0.47, 0, 1.0, 0.05, 0.54, GOLD, "gloss")
        for s in (-1, 1):
            cyl(s * 0.24, 0.12, 0.3, 0.05, 0.05, METAL, "gloss", 10)
            cyl(s * 0.24, 0.0, 0.32, 0.035, 0.06, "#efe6da", "matte", 10)
    for k in range(3):  # pastry case
        lathe(1.2 + k * 0.5, 1.02, -8.05, [(0.18, 0), (0.18, 0.02)], GOLD, "gloss", 16)
        ball(1.2 + k * 0.5, 1.09, -8.05, 0.1, 0.05, 0.07, "#c98a4a", "matte", 8, 5)
    text("CANDLE CAFÉ", 0.62, (10.4, 2.1, Z0 + 0.4), R, U, "#ffd9a0", (2.0, 14))
    box(10.4, 1.62, Z0 + 0.42, 4.6, 0.04, 0.04, WARM, "glow", 9, STRIP)
    # Dining along the south windows and the east side
    cols = ["#c4b7a6", "#a5673f", "#7f8f74"]
    for k, x in enumerate((-15.5, -11.9, -8.3, -4.7, -1.1, 2.5, 6.1, 9.7, 13.3)):
        for z in (9.6,) if k % 2 else (9.6, 7.0):
            round_table(x, z, 0.5)
            for a in (0, math.pi / 2, math.pi, -math.pi / 2):
                chair(x + math.sin(a) * 0.82, z + math.cos(a) * 0.82, a + math.pi, cols[k % 3])
        pendant(x, 9.6, CEIL, 0.85, 0.16)
    for x, z in ((9.4, -6.6), (12.9, -6.6), (9.4, -3.2), (12.9, -3.2)):
        box(x, 0.7, z, 1.7, 0.05, 0.85, WALNUT, "gloss")
        for s in (-1, 1):
            box(x + s * 0.7, 0.03, z, 0.06, 0.67, 0.6, METAL, "gloss")
            for t in (-1, 1):
                chair(x + s * 0.42, z + t * 0.72, 0 if t < 0 else math.pi, cols[(int(x) + t) % 3])
        cyl(x, 0.75, z, 0.04, 0.12, "#ffb765", "glow", 8, glow=(2.4, 40))
        pendant(x, z, CEIL, 0.8, 0.15)
    # West lounge with bookshelves
    with at(-15.2, 0.03, -3.0):
        box(0, 0, 0, 4.4, 0.015, 4.6, "#6d4a44")
        sofa(-1.5, 0, 3.2, math.pi / 2, "#7a5648", "#d7b48a")
        sofa(0.4, -1.8, 2.2, 0, "#7a5648", "#d7b48a")
        lathe(0.3, 0, 0.1, [(0.35, 0), (0.25, 0.32), (0.62, 0.36), (0.62, 0.4)], WALNUT, "gloss", 20)
    for x, z in ((-17.6, Z0 + 1.1), (6.7, Z0 + 1.2), (-17.8, 3.6), (15.2, 3.2), (17.6, Z0 + 1.2), (7.4, -0.6), (17.9, 10.5)):
        pot(x, z, rng, 1.25, True)
    # Flat rugs, timber rafters and halo lights keep the walking area clear
    for x, z, w, d, c in ((-2.6, 2.2, 8.4, 4.6, "#6d3f38"), (5.4, 1.4, 5.0, 4.2, "#4d5a4a"), (-9.4, 1.4, 4.0, 4.4, "#54476a")):
        box(x, 0.032, z, w, 0.008, d, c, tess=0.6, skip="b")
        for s in (-1, 1):
            box(x, 0.034, z + s * (d / 2 - 0.16), w - 0.3, 0.008, 0.05, GOLD, skip="b")
            box(x + s * (w / 2 - 0.16), 0.034, z, 0.05, 0.008, d - 0.3, GOLD, skip="b")
    for k in range(18):
        box(X0 + 1.2 + k * 2.2, CEIL - 0.2, 1.2, 0.12, 0.2, 13.0, WOOD, tess=1.6, skip="t")
    for x, z, q in ((-2.6, 2.2, 1.5), (5.4, 1.4, 1.0), (-9.4, 1.4, 0.9)):
        ring(x, 2.5, z, q, 0.035, WARMW, glow=(2.2, 40), n=40)
        ring(x, 2.55, z, q, 0.045, GOLD, "gloss", 40, (0, 0), 5)
    # Slatted timber screen behind the lounge
    for k in range(16):
        box(-12.6, 0.03, -9.6 + k * 0.24, 0.08, 2.9, 0.09, WOOD, skip="tb")


# ---------------------------------------------------------------------- floor 1
def gym(rng):
    rx, rz, half, ap, dy = CX - 1.2, CZ + 1.8, 2.55, 3.15, 0.42
    with at(0, FH, 0):
        floor_and_ceiling(0.025, "#5d5660", 0.06, rng)
        ceiling("#4e4956")
        downlights(X0 + 1, X1 - 1, Z0 + 1, Z1 - 1, CEIL, 3.9, 3.4, 2.4, 9)
        # Ring
        with at(rx, 0, rz):
            box(0, 0.02, 0, ap * 2 + 0.5, dy + 0.02, ap * 2 + 0.5, "#262230", "gloss", 0.7, skip="b")
            grid((-half - 0.45, dy + 0.066, half + 0.45), (half * 2 + 0.9, 0, 0), (0, 0, -half * 2 - 0.9), "#c9c2cf", "matte", 0.35)
            logo(1.7, (0, dy + 0.074, 0), R, B_, (0.9, 1))
            for s in (-1, 1):
                box(0, 0.09, s * (ap + 0.265), ap * 2 + 0.3, 0.05, 0.02, WARM, "glow", 9, STRIP)
                box(s * (ap + 0.265), 0.09, 0, 0.02, 0.05, ap * 2 + 0.3, WARM, "glow", 9, STRIP)
            for sx in (-1, 1):
                for sz in (-1, 1):
                    cyl(sx * ap, dy, sz * ap, 0.075, 1.4, METAL, "gloss", 12)
                    box(sx * (ap - 0.1), dy + 0.35, sz * (ap - 0.1), 0.2, 0.95, 0.2, "#c5363d" if sx * sz > 0 else "#2e55d8", ry=math.pi / 4)
            for h, c in ((0.42, "#e9e4f0"), (0.78, "#c5363d"), (1.14, "#e9e4f0")):
                tube([(-ap, dy + h, -ap), (ap, dy + h, -ap), (ap, dy + h, ap), (-ap, dy + h, ap)], 0.026, c, "matte", 6, closed=True)
            for k in range(2):
                box(0, 0.02, ap + 0.9 - k * 0.32, 1.5, 0.15 + k * 0.15, 0.34, "#3b3644", "gloss")
            for s in (-1, 1):  # painted walkway round the ring
                box(0, -0.0, s * 4.3, 8.68, 0.031, 0.08, "#ff9a4d", tess=2, skip="b")
                box(s * 4.3, -0.0, 0, 0.08, 0.031, 8.6, "#ff9a4d", tess=2, skip="b")
            # Lighting truss
            for s in (-1, 1):
                for w in (-0.12, 0.12):
                    box(0, 2.62 + (w > 0) * 0.16, s * 2.2 + w, 6.2, 0.04, 0.04, METAL, "gloss", 9)
                for k in range(4):
                    box(-2.4 + k * 1.6, 2.5, s * 2.2, 0.62, 0.05, 0.3, "#fff0da", "glow", 9, (2.2, 26), skip="t")
        # Bag row, north
        box(-1.4, 2.62, Z0 + 1.6, 13.4, 0.12, 0.14, METAL, "gloss")
        for k in range(7):
            x = -7.4 + k * 2.0
            cyl(x, 2.0, Z0 + 1.6, 0.012, 0.64, METAL, "gloss", 5)
            lathe(x, 0.75, Z0 + 1.6, [(0.13, 0), (0.18, 0.06), (0.18, 1.18), (0.1, 1.26)], "#8d3a32" if k % 2 else "#2d2733", "gloss", 14)
            ring(x, 1.75, Z0 + 1.6, 0.185, 0.016, GOLD, "gloss", 18, (0, 0), 4)
        # Mirror wall and lockers
        grid((-9, 0.35, Z0 + 0.42), (15.5, 0, 0), (0, 2.1, 0), "#8f97b8", "gloss", 1.2)
        box(-1.2, 2.5, Z0 + 0.42, 15.6, 0.04, 0.05, WARM, "glow", 9, STRIP)
        for k in range(8):
            box(8.2 + k * 0.78, 0.03, Z0 + 0.75, 0.72, 2.1, 0.5, "#6b4a34" if k % 2 else "#7b5840", "matte")
            box(8.45 + k * 0.78, 1.0, Z0 + 1.01, 0.03, 0.2, 0.02, GOLD, "gloss", 9)
        text("CANDLE GYM", 0.55, (11.0, 2.5, Z0 + 0.42), R, U, "#ffd9a0", (2.0, 14))
        box(13.6, 0.0, -3.2, 7.4, 0.032, 11.0, "#3a3f5c", tess=0.7, skip="b")
        box(-13.9, 0.0, -7.0, 8.4, 0.032, 5.6, "#4a4560", tess=0.7, skip="b")
        # Dumbbell racks and benches, east
        for z in (-6.6, -3.4, -0.2):
            with at(X1 - 1.6, 0, z, -math.pi / 2):
                for lv in (0.35, 0.72, 1.09):
                    box(0, lv, 0, 2.6, 0.05, 0.4, METAL, "gloss")
                    for k in range(7):
                        x = -1.08 + k * 0.36
                        for e in (-0.09, 0.09):
                            cyl(x + e * 0, lv + 0.05, e * 1.4, 0.07, 0.13, "#1f1b26", "gloss", 6)
                        box(x, lv + 0.1, 0, 0.03, 0.03, 0.2, "#b9b4c4", "gloss", 9)
                for s in (-1, 1):
                    box(s * 1.32, 0.03, 0, 0.06, 1.25, 0.46, FRAME, "gloss")
        for z in (-6.4, -4.2, -2.0, 0.2):
            with at(13.4, 0, z, math.pi / 2):
                box(0, 0.42, 0, 0.36, 0.11, 1.25, "#a5442f")
                box(0, 0.03, -0.4, 0.4, 0.4, 0.07, METAL, "gloss")
                box(0, 0.03, 0.4, 0.4, 0.4, 0.07, METAL, "gloss")
        # Treadmills facing the south windows
        for x in (5.8, 7.4, 9.0, 10.6, 12.2):
            with at(x, 0, 9.4):
                box(0, 0.05, 0, 0.74, 0.14, 1.7, "#262230", "gloss")
                box(0, 0.19, 0, 0.52, 0.015, 1.5, "#443e4c")
                for s in (-1, 1):
                    box(s * 0.36, 0.19, 0.7, 0.05, 1.05, 0.06, METAL, "gloss", 9)
                box(0, 1.2, 0.72, 0.74, 0.34, 0.06, FRAME, "gloss", 9)
                grid((0.28, 1.25, 0.685), (-0.56, 0, 0), (0, 0.24, 0), "#7ab2ff", "glow", 9, (1.4, 6))
        # Tiered seating, west, and stretching mats
        for k in range(3):
            box(X0 + 3.1 - k * 0.8, 0.03, 1.0, 0.8, 0.42 + k * 0.4, 7.0, WOOD, "matte", 0.9)
            box(X0 + 3.51 - k * 0.8, 0.33 + k * 0.4, 1.0, 0.02, 0.03, 6.8, WARM, "glow", 9, STRIP)
        for k in range(4):
            box(-16.6 + k * 1.5, 0.026, -7.4, 1.0, 0.03, 2.1, ["#5b6fc4", "#c57b4c"][k % 2])
        for k in range(5):
            ball(-10.9 + k * 0.0, 0.3 + 0.0, -9.2 + k * 0.72, 0.28, 0.28, 0.28, ["#c57b4c", "#5b6fc4", "#d8c6ae"][k % 3], "matte", 12, 8)
        for x, z in ((-18.2, -10.6), (6.9, Z0 + 1.0), (-18.0, 9.6), (3.6, 10.4), (17.9, 9.8), (15.4, 7.2)):
            pot(x, z, rng, 1.2, True)
        for x in (-12.5, -8.6, -4.7):
            box(x, 0.03, 10.1, 2.4, 0.42, 0.5, WOOD)


# ---------------------------------------------------------------------- floor 2
ROOMS = [(-18.9, -11.54), (-8.66, -1.3), (1.58, 8.94), (11.82, 19.18)]


def room_walls(w, d, open_, wall):
    """Origin at the doorway, room runs toward -z. The window side stays clear."""
    if open_:
        return
    for s in (-1, 1):
        box(s * (w / 2 - 0.07), 0.01, -d / 2, 0.14, CEIL - 0.01, d, wall, tess=0.75, skip="tb")
        box(s * (w + 1.9) / 4, 0.01, -0.07, (w - 1.9) / 2, CEIL - 0.01, 0.14, wall, tess=0.75, skip="tb")
        box(s * 0.97, 0.01, -0.07, 0.06, 2.5, 0.2, GOLD, "gloss", 9)
        box(s * (w / 2 - 0.16), 0.02, -d / 2, 0.03, 0.07, d - 0.3, GOLD, "gloss", 3)
        box(s * (w / 2 - 0.17), 2.72, -d / 2, 0.03, 0.03, d - 0.4, WARMW, "glow", 9, (1.8, 18))
    box(0, 2.5, -0.07, 1.9, CEIL - 2.5, 0.14, wall, skip="t")
    box(0, 2.47, -0.07, 1.9, 0.03, 0.06, WARM, "glow", 9, STRIP)


def villa(rng):
    with at(0, FH * 2, 0):
        floor_and_ceiling(0.01, "#7a6458", 0.09, rng)
        ceiling("#63565c")
        cz0, cz1 = -4.76, 4.74
        downlights(-18, 18.4, cz0, cz1, CEIL, 4.6, 4.8, 2.2, 10)
        d = 5.02
        walls = ["#5b4c48", "#6b4f3c", "#3f3560", "#3a4468", "#33404a", "#4c3560", "#4f4034", "#4a5a46"]
        floors = [WOOD, OAK, "#4a3d70", "#5a5a72", "#4a4a58", "#3a3446", WALNUT, "#6f7466"]
        for i in range(8):
            xa, xb = ROOMS[i % 4]
            w, top = xb - xa, i < 4
            with at((xa + xb) / 2, 0, -6.34 if top else 6.34, 0 if top else math.pi):
                grid((-w / 2, 0.014, 0), (w, 0, 0), (0, 0, -d), floors[i], "gloss", 0.62, vary=0.1, rng=rng)
                room_walls(w, d, i in (0, 7), walls[i])
                downlights(-w / 2 + 0.6, w / 2 - 0.6, -d + 0.4, -0.5, CEIL, 2.6, 2.2, 1.4, 9)
                [candle_deck, wick_cafe, arcade, observatory, server, dance, library, park][i](w, d, rng)
        # Planted light wells between rooms
        for k in range(3):
            x = (ROOMS[k][1] + ROOMS[k + 1][0]) / 2
            for z in (-9.2, 9.2):
                planter(x, z, 1.7, 3.0, 0.42, rng, [(0, -0.8, 1.75), (0, 0.8, 1.55)], 0.01)

        # Conversation pit
        with at(CX, 0, 0):
            cyl(0, 0.012, 0, 2.85, 0.008, "#8c6f7c", "matte", 44)
            ring(0, 0.03, 0, 2.88, 0.02, GOLD, "gloss", 48, (0, 0), 4)
            sofa(0, -1.75, 3.6, 0, "#6f64b0", "#d9b184")
            sofa(0, 1.75, 3.6, math.pi, "#6f64b0", "#d9b184")
            lathe(0, 0, 0, [(0.5, 0), (0.36, 0.34), (1.05, 0.38), (1.05, 0.43)], "#d5c9bd", "gloss", 32, sx=1.2, sz=0.8)
            cyl(0.4, 0.43, 0, 0.06, 0.13, "#ffb765", "glow", 8, glow=(2.6, 50))
            box(-0.4, 0.43, 0.08, 0.36, 0.05, 0.26, "#33406e", ry=0.3)
            for r_, y, c, g in ((1.9, 2.62, WARMW, (2.2, 34)), (1.25, 2.46, WARMW, (2.2, 34)), (0.65, 2.32, "#8fa2ff", (2.2, 14))):
                ring(0, y, 0, r_, 0.035, c, glow=g, n=48)
                ring(0, y + 0.05, 0, r_, 0.045, GOLD, "gloss", 48, (0, 0), 5)
        # West bar
        with at(-18.72, 0, 0, math.pi / 2):
            shelf_wall(0, 0, 6.4, rng, 0, (1.15, 1.65, 2.15), 0.01)
            for s in (-1, 1):
                box(s * 4.0, 0.01, 0, 1.4, CEIL - 0.01, 0.16, WALNUT, tess=0.8, skip="b")
            counter(0, 1.65, 5.0, 0.72)
            for k in range(5):
                stool(-1.9 + k * 0.95, 2.45)
            for k in range(4):
                pendant(-1.8 + k * 1.2, 1.7, CEIL, 0.7)
        # East hearth wall
        with at(18.95, 0, -1.6, -math.pi / 2):
            box(0, 0.01, 0, 6.0, CEIL - 0.01, 0.24, "#4a3f4a", "gloss", 0.7, skip="b")
            text("CASTORIA", 0.62, (0.5, 2.25, 0.135), R, U, "#ffffff", (1.8, 8), weight=0.016)
            logo(0.72, (-1.95, 2.25, 0.135), R, U, (2.0, 6))
            box(0, 0.01, 0.38, 3.6, 0.42, 0.52, "#6a5f68", "gloss")
            box(0, 0.43, 0.38, 2.6, 0.015, 0.16, "#1a1420")
            box(0, 1.75, 0.14, 4.6, 0.025, 0.03, WARM, "glow", 9, STRIP)
        sofa(15.4, -3.4, 2.0, 0.5, "#8b5a66")
        sofa(15.0, 0.9, 2.0, math.pi - 0.4, "#8b5a66")
        # Gallery benches
        for x in (-10.1, 0.14, 10.38):
            sofa(x, -4.5, 2.1, 0, "#75688a")
            sofa(x, 4.5, 2.1, math.pi, "#75688a")
            for s in (-1.6, 1.6):
                pot(x + s, -4.45, rng, 1.0)
                pot(x + s, 4.45, rng, 1.0)


def candle_deck(w, d, rng):
    sofa(-2.2, -3.9, 2.0, 0, "#9a7f6c")
    sofa(2.2, -3.9, 2.0, 0, "#9a7f6c")
    box(0, 0.015, -2.3, 1.6, 0.36, 0.7, "#5a4c50", "gloss")
    box(0, 0.375, -2.3, 1.3, 0.02, 0.2, "#1a1420")
    sofa(0, -4.1, 1.5, 0, "#9a7f6c")
    for s in (-1, 1):
        planter(s * 3.1, -1.2, 0.7, 0.7, 0.5, rng, [(0, 0, 1.5)], 0.01)
    for z in (-0.9, -2.5, -4.1):
        pts = [(-3.4 + 6.8 * k / 14, 2.75 - math.sin(k / 14 * math.pi) * 0.35, z) for k in range(15)]
        tube(pts, 0.008, FRAME, "matte", 3)
        for p in pts[1:-1]:
            ball(p[0], p[1] - 0.05, p[2], 0.04, 0.05, 0.04, "#ffc070", "glow", 6, 4, (2.6, 40))


def wick_cafe(w, d, rng):
    counter(0.4, -4.0, 3.8, 0.66)
    box(-0.8, 1.02, -4.05, 0.7, 0.4, 0.4, "#b9b4c4", "gloss")
    for sx in (-1, 1):
        for z in (-1.5, -3.1):
            round_table(sx * 2.75, z, 0.38)
            chair(sx * 2.75, z - 0.62, 0, "#a5673f")
            chair(sx * 2.75, z + 0.62, math.pi, "#a5673f")
    for k in range(3):
        pendant(-0.7 + k * 1.1, -3.95, CEIL, 0.75)
    pot(-1.5, -0.55, rng, 0.9)
    pot(1.5, -0.55, rng, 0.9)


def arcade(w, d, rng):
    cols = ["#ff5aa0", "#4ad8ff", "#ffc24a", "#7dff8a", "#b07aff"]
    for k in range(5):
        with at(-3.18, 0.01, -0.85 - k * 0.82, math.pi / 2):
            box(0, 0, 0, 0.7, 0.9, 0.72, "#2c2540", "gloss")
            box(0, 0.9, -0.16, 0.7, 0.95, 0.4, "#2c2540", "gloss")
            add([(-0.28, 1.0, 0.1), (0.28, 1.0, 0.1), (0.28, 1.46, 0.055), (-0.28, 1.46, 0.055)], [(0, 1, 2, 3)], cols[k], "glow", False, (1.4, 14))
            box(0, 1.62, 0.05, 0.62, 0.17, 0.03, cols[(k + 2) % 5], "glow", 9, (2.0, 14))
            box(0, 0.9, 0.24, 0.64, 0.05, 0.26, "#4a4066")
    for k in range(3):
        with at(2.9, 0.01, -1.1 - k * 1.25, -math.pi / 2):
            box(0, 0.55, 0, 0.66, 0.3, 1.2, "#8d3a55", "gloss")
            grid((-0.28, 0.87, 0.55), (0.56, 0, 0), (0, 0, -1.1), cols[k + 1], "glow", 9, (0.9, 8))
            for a in (-1, 1):
                for b in (-1, 1):
                    box(a * 0.28, 0, b * 0.5, 0.05, 0.56, 0.05, METAL, "gloss", 9)
    sofa(0, -3.9, 1.8, 0, "#5a4a8c")


def observatory(w, d, rng):
    with at(0.3, 0.01, -3.3):
        for k in range(3):
            a = k / 3 * TAU
            tube([(0, 1.15, 0), (math.sin(a) * 0.55, 0, math.cos(a) * 0.55)], 0.028, OAK, "matte", 6)
        tube([(0, 0.98, 0.5), (0, 1.26, 0), (0, 1.72, -0.85)], 0.085, GOLD, "gloss", 12)
        tube([(0, 1.72, -0.85), (0, 1.8, -1.0)], 0.12, METAL, "gloss", 12)
    sofa(2.7, -2.2, 1.8, -math.pi / 2, "#4f62a0")
    sofa(-2.7, -2.2, 1.8, math.pi / 2, "#4f62a0")
    for i in range(46):
        x, z = rng.uniform(-3.3, 3.3), rng.uniform(-4.7, -0.4)
        box(x, CEIL - 0.012, z, 0.035, 0.01, 0.035, "#cfe0ff", "glow", 9, (2.4, 6), skip="t")
    lathe(0, 0.01, -1.4, [(0.3, 0), (0.12, 0.1), (0.1, 0.55), (0.3, 0.62)], WALNUT, "gloss", 16)
    ball(0, 0.98, -1.4, 0.32, 0.32, 0.32, "#5f8fd8", "gloss", 20, 12)


def server(w, d, rng):
    for s in (-1, 1):
        for k in range(4):
            with at(s * 3.0, 0.01, -0.8 - k * 1.0, -s * math.pi / 2):
                box(0, 0, 0, 0.86, 2.2, 0.7, "#2a2c38", "gloss")
                for j in range(8):
                    for q in range(3):
                        box(-0.26 + q * 0.17, 0.3 + j * 0.23, 0.355, 0.1, 0.03, 0.01,
                            rng.choice(["#3dffa0", "#3d8bff", "#3dffa0", "#ffb24a"]), "glow", 9, (2.2, 10))
    with at(0, 0, -3.2, math.pi):
        box(0, 0.7, 0, 2.6, 0.06, 0.8, WALNUT, "gloss")
        for s in (-1, 1):
            box(s * 1.2, 0.01, 0, 0.06, 0.7, 0.7, METAL, "gloss")
            box(s * 0.62, 0.95, -0.2, 1.0, 0.56, 0.05, FRAME, "gloss")
            grid((s * 0.62 - 0.46, 0.98, -0.17), (0.92, 0, 0), (0, 0.5, 0), "#4a9bff", "glow", 9, (1.0, 8))
        chair(-0.6, 0.75, math.pi, "#3a4058")
        chair(0.6, 0.75, math.pi, "#3a4058")


def dance(w, d, rng):
    with at(0, 0, -4.1):
        box(0, 0.01, 0, 2.4, 1.0, 0.7, "#3a2f58", "gloss")
        box(0, 1.01, 0, 2.5, 0.05, 0.8, "#6a5a88", "gloss")
        for s in (-1, 1):
            cyl(s * 0.6, 1.06, 0, 0.24, 0.03, "#1a1626", "gloss", 20)
            box(s * 2.6, 0.01, 0, 0.75, 1.9, 0.6, "#1f1a2a", "gloss")
            for h, q in ((0.5, 0.26), (1.15, 0.2), (1.6, 0.1)):
                with at(s * 2.6, h, 0.31):
                    disc_v(q, "#4a4066")
        box(0, 0.5, 0.36, 2.2, 0.05, 0.02, "#d04aff", "glow", 9, (2.4, 24))
        box(0, 0.12, 0.36, 2.2, 0.05, 0.02, BLUE, "glow", 9, (2.4, 24))


def disc_v(r, col):
    n = 18
    add([(math.sin(k / n * TAU) * r, math.cos(k / n * TAU) * r, 0) for k in range(n)], [tuple(reversed(range(n)))], col, "gloss")
    vs = [(math.sin(k / n * TAU) * r * q, math.cos(k / n * TAU) * r * q, 0.01) for q in (1.0, 1.08) for k in range(n)]
    add(vs, [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)], VIOLET, "glow", False, (2.2, 14))


def library(w, d, rng):
    spines = ["#8d3a32", "#33507d", "#3f6b4a", "#c79a5c", "#5a3a5e", "#d8c6ae", "#6b4a30"]
    for s in (-1, 1):
        with at(s * 3.32, 0.01, -2.5, -s * math.pi / 2):
            box(0, 0, 0, 4.4, 2.6, 0.06, WALNUT)
            for q in range(5):
                box(-2.2 + q * 1.1, 0, 0.17, 0.05, 2.6, 0.32, WALNUT, tess=9)
            for r_ in range(6):
                y = 0.06 + r_ * 0.43
                box(0, y, 0.17, 4.4, 0.035, 0.32, OAK, tess=1.1)
                k = -2.1
                while k < 2.1 and r_ < 6:
                    if abs((k + 2.2) % 1.1 - 0.03) > 0.06 and rng.random() > 0.12:
                        bh = rng.uniform(0.22, 0.35)
                        box(k, y + 0.035, 0.18, 0.055, bh, 0.2, rng.choice(spines), tess=9, skip="bn")
                    k += 0.068
    box(0, 0.015, -2.6, 3.6, 0.012, 3.0, "#4f7058")
    sofa(-0.95, -3.7, 1.6, 0.25, "#4f7a62")
    sofa(0.95, -3.7, 1.6, -0.25, "#4f7a62")
    lathe(0, 0.01, -2.4, [(0.3, 0), (0.22, 0.32), (0.52, 0.36), (0.52, 0.4)], WALNUT, "gloss", 20)
    for s in (-1, 1):
        cyl(s * 2.0, 0.02, -4.3, 0.02, 1.5, GOLD, "gloss", 6)
        lathe(s * 2.0, 1.45, -4.3, [(0.2, 0), (0.12, 0.26)], "#ffd6a0", "glow", 14, (1.8, 30))


def park(w, d, rng):
    for x, z, sx, sz in ((-3.2, -2.5, 0.6, 4.4), (3.2, -2.5, 0.6, 4.4)):
        planter(x, z, sx, sz, 0.4, rng, [(0, -1.3, 1.7), (0, 1.3, 1.5)], 0.01, 1.6)
    for k in range(6):
        box(rng.uniform(-0.12, 0.12), 0.015, -0.5 - k * 0.78, 1.3, 0.03, 0.55, "#a59c92")
    for s in (-1, 1):
        with at(s * 1.9, 0.01, -2.6, -s * math.pi / 2):
            box(0, 0.42, 0, 1.8, 0.07, 0.46, OAK)
            box(0, 0.6, -0.22, 1.8, 0.3, 0.05, OAK)
            for q in (-0.75, 0.75):
                box(q, 0, 0, 0.07, 0.42, 0.42, METAL, "gloss")
        for z in (-1.0, -4.2):
            cyl(s * 1.1, 0.01, z, 0.035, 0.7, FRAME, "gloss", 8)
            ball(s * 1.1, 0.8, z, 0.12, 0.12, 0.12, "#ffd6a0", "glow", 12, 8, (1.9, 40))


# ------------------------------------------------------------------------ lift
def lift():
    x, z, cab = LIFT
    h, top = cab / 2, ROOF + 2.65
    with at(x, 0, z):
        for sx in (-1, 1):
            for sz in (-1, 1):
                box(sx * h, 0, sz * h, 0.1, top, 0.1, METAL, "gloss", 1.2)
        for o, u in (((h, 0, h), (0, 0, -cab)), ((h, 0, -h), (-cab, 0, 0)), ((-h, 0, h), (cab, 0, 0))):
            grid(o, u, (0, top, 0), "#aab4ff", "glass", 99)
        for s in (-1, 1):
            box(h - 0.05, 0.1, s * (h - 0.12), 0.04, top - 0.3, 0.04, BLUE, "glow", 1.5, (2.4, 14))
        box(0, top, 0, cab + 0.4, 0.2, cab + 0.4, SHELL, "gloss")
        box(0, top + 0.08, 0, cab + 0.44, 0.05, cab + 0.44, WARM, "glow", 9, STRIP)
        for i, c in enumerate(("#FFD166", "#14F195", "#5a78ff", "#b070ff")):
            with at(-h - 0.06, FH * i, 0):
                for s in (-1, 1):
                    box(0, 0.03, s * 0.74, 0.16, 2.3, 0.12, FRAME, "gloss")
                box(0, 2.33, 0, 0.18, 0.16, 1.6, FRAME, "gloss")
                box(-0.1, 2.38, 0, 0.02, 0.05, 1.3, c, "glow", 9, (2.4, 18))
                box(-0.02, 0.03, 0, 0.12, 0.02, 1.34, c, "glow", 9, (2.0, 14))
                box(-0.09, 1.05, 0.92, 0.04, 0.3, 0.12, GOLD, "gloss", 9)
                box(-0.115, 1.17, 0.92, 0.012, 0.05, 0.05, c, "glow", 9, (2.4, 4))


def build():
    PALM[0] = 1.45
    exterior(random.Random(11))
    with chunk("rocks"):
        rocks(random.Random(5))
    with chunk("lift"):
        lift()
    with chunk("sky"):
        sky(random.Random(3))
    PALM[0] = 1.0
    with chunk("villa"):
        villa(random.Random(7))
    with chunk("gym"):
        gym(random.Random(9))
    with chunk("cafe"):
        cafe(random.Random(13))
