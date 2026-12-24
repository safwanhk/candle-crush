"""Shared character modelling kit for the Castoria cast.

Metres, Z up, characters face -Y, character's left is +X, feet on z = 0.

Organic parts are sculpted as distance fields, turned into quads, retopologised
with QuadriFlow and snapped back on the sculpt, so every part is one clean,
closed, all-quad mesh. Hard-surface parts are lofted quads.
"""
import hashlib
import inspect
import math
import os

import bpy
import numpy as np

TAU = math.tau
CACHE = os.environ.get("CAST_CACHE", "")


def V(*a):
    return np.array(a, np.float32)


def unit(v):
    v = np.asarray(v, np.float32)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


# ---------------------------------------------------------------- distance fields
def ell(P, c, r):
    r = V(*r)
    q = P - V(*c)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def cap(P, a, b, ra, rb=None):
    a, b = V(*a), V(*b)
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip((P - a) @ ab / (ab @ ab), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)


def tube(P, pts, radii):
    d = None
    for i in range(len(pts) - 1):
        e = cap(P, pts[i], pts[i + 1], radii[i], radii[i + 1])
        d = e if d is None else np.minimum(d, e)
    return d


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mirror(P):
    Q = P.copy()
    Q[:, 0] = np.abs(Q[:, 0])
    return Q


def wobble(P, f=30.0):
    """Cheap smooth noise in -1..1."""
    x, y, z = (P * f).T
    return (np.sin(x + 1.7 * np.sin(z * 0.7)) + np.sin(1.3 * y + 1.1 * np.sin(x * 0.9))
            + np.sin(1.1 * z + 1.9 * np.sin(y * 0.8))) / 3


def spline(pts, n):
    """Catmull-Rom through pts (rows of any width), n samples."""
    p = np.asarray(pts, np.float32)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(p) - 3 - 1e-5, n):
        i = int(t)
        u = t - i
        a, b, c, d = p[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u
                          + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out, np.float32)


def grad(f, P, e=0.0015):
    g = np.empty_like(P)
    for k in range(3):
        o = np.zeros(3, np.float32)
        o[k] = e
        g[:, k] = f(P + o) - f(P - o)
    return g / (2 * e)


def snap(f, P, off=0.0, it=4):
    P = np.asarray(P, np.float32).copy()
    for _ in range(it):
        g = grad(f, P)
        s = (f(P) - off) / np.maximum((g * g).sum(1), 0.05)
        P -= np.clip(s, -0.02, 0.02)[:, None] * g
    return P


def cast(f, P, d, reach=0.8):
    """March points along d until they meet the surface."""
    P = np.asarray(P, np.float32).copy()
    d = unit(np.asarray(d, np.float32))
    gone = np.zeros(len(P), np.float32)
    for _ in range(90):
        s = np.clip(f(P) * 0.7, 0, 0.03)
        s[gone > reach] = 0
        P += s[:, None] * d
        gone += s
    return P


# ---------------------------------------------------------------- meshing
def untangle(F):
    """Close pin-holes where two sheets touch along an edge, so the mesh is manifold."""
    for _ in range(20):
        found = 0
        for k in range(3):
            u, v = [q for q in range(3) if q != k]
            c = {}
            for a in (0, 1):
                for b in (0, 1):
                    s = [slice(None)] * 3
                    s[u], s[v] = slice(a, F.shape[u] - 1 + a), slice(b, F.shape[v] - 1 + b)
                    c[a, b] = F[tuple(s)]
            i = {q: w < 0 for q, w in c.items()}
            for p, r in (((0, 0), (1, 1)), ((0, 1), (1, 0))):
                o, m = [q for q in c if q not in (p, r)]
                hit = np.argwhere(i[p] & i[r] & ~i[o] & ~i[m])
                found += len(hit)
                for h in hit:
                    w = o if c[o][tuple(h)] < c[m][tuple(h)] else m
                    g = h.copy()
                    g[u] += w[0]
                    g[v] += w[1]
                    F[tuple(g)] = -1e-4
        if not found:
            break


def nets(f, lo, hi, h):
    lo, hi = V(*lo), V(*hi)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[k] + np.arange(n[k], dtype=np.float32) * h for k in range(3)]
    F = np.empty(n, np.float32)
    yz = np.stack(np.meshgrid(ax[1], ax[2], indexing="ij"), -1).reshape(-1, 2)
    for i in range(0, n[0], 8):
        xs = ax[0][i : i + 8]
        P = np.empty((len(xs) * len(yz), 3), np.float32)
        P[:, 0] = np.repeat(xs, len(yz))
        P[:, 1:] = np.tile(yz, (len(xs), 1))
        F[i : i + 8] = f(P).reshape(len(xs), n[1], n[2])
    untangle(F)
    inside = F < 0
    acc = np.zeros((*(n - 1), 3), np.float32)
    cnt = np.zeros(n - 1, np.float32)
    corners = [(a, b) for a in (0, 1) for b in (0, 1)]
    for k in range(3):
        u, v = [q for q in range(3) if q != k]
        for a, b in corners:
            s0 = [slice(None)] * 3
            s1 = [slice(None)] * 3
            s0[k], s1[k] = slice(0, -1), slice(1, None)
            for q, w in ((u, a), (v, b)):
                s0[q] = s1[q] = slice(w, n[q] - 1 + w)
            A, B = F[tuple(s0)], F[tuple(s1)]
            cross = (A < 0) != (B < 0)
            t = np.where(cross, A / np.where(cross, A - B, 1), 0)
            acc[..., k] += np.where(cross, t, 0)
            acc[..., u] += cross * a
            acc[..., v] += cross * b
            cnt += cross
    ids = np.full(n - 1, -1, int)
    act = cnt > 0
    ids[act] = np.arange(act.sum())
    cell = np.argwhere(act).astype(np.float32)
    verts = lo + (cell + acc[act] / cnt[act][:, None]) * h
    quads = []
    for k in range(3):
        u, v = (k + 1) % 3, (k + 2) % 3
        s0, s1 = [slice(None)] * 3, [slice(None)] * 3
        s0[k], s1[k] = slice(0, -1), slice(1, None)
        A, B = inside[tuple(s0)], inside[tuple(s1)]
        e = np.argwhere(A != B)
        e = e[(e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < n[u] - 1) & (e[:, v] < n[v] - 1)]
        du, dv = np.zeros(3, int), np.zeros(3, int)
        du[u], dv[v] = 1, 1
        q = np.stack([ids[tuple((e - o).T)] for o in (du + dv, dv, 0 * du, du)], 1)
        flip = ~A[tuple(e.T)]
        q[flip] = q[flip][:, ::-1]
        quads.append(q)
    return verts, np.vstack(quads)


def relax(verts, faces, it, f=None, amount=0.5):
    e = np.vstack([faces[:, [i, (i + 1) % 4]] for i in range(4)])
    e = np.vstack([e, e[:, ::-1]])
    deg = np.bincount(e[:, 0], minlength=len(verts))[:, None]
    for _ in range(it):
        s = np.zeros_like(verts)
        for k in range(3):
            s[:, k] = np.bincount(e[:, 0], verts[e[:, 1], k], len(verts))
        verts = verts + (s / np.maximum(deg, 1) - verts) * amount
        if f:
            verts = snap(f, verts, it=1)
    return verts


def to_mesh(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in verts], [], [tuple(map(int, q)) for q in faces])
    me.update()
    return me


def sculpt(name, f, lo, hi, faces, h=0.009, sym=False, deps=(), smooth=2, key=""):
    """Distance field -> clean quad mesh. Returns (verts, quads)."""
    src = "".join(inspect.getsource(d) for d in (f, *deps)) + repr((lo, hi, faces, h, sym, smooth)) + key
    for d in (f, *deps):  # numbers the sculpt reads from its module
        for n in d.__code__.co_names:
            c = d.__globals__.get(n)
            if isinstance(c, (float, np.ndarray)):
                src += n + repr(np.asarray(c).round(5).tolist())
    src += "".join(inspect.getsource(d) for d in (sculpt, nets, untangle, weld_middle, quadriflow))
    key = hashlib.md5(src.encode()).hexdigest()[:12]
    path = os.path.join(CACHE, f"{name}-{key}.npz") if CACHE else ""
    if path and os.path.exists(path):
        z = np.load(path)
        return z["v"], z["f"]
    ask, raw, rim, best = faces, None, 0, None
    for attempt in range(9):
        if raw is None:
            v, q = nets(f, lo, hi, h)
            raw = to_mesh("tmp", relax(v, q, 2, f), q)
        v2, q2, r = quadriflow(raw, ask, sym, attempt + 1)
        if r == "FINISHED" and not np.isfinite(v2).all():
            r = "NAN"
        if r != "FINISHED":  # a finer or shifted grid usually clears it
            bpy.data.meshes.remove(raw)
            raw, h = None, h * 0.95
            continue
        if sym:
            v2, q2 = weld_middle(v2, q2)
        # tiny leftovers of open edge mean a bad join: nudge the density and retry
        rim = open_edges(q2)
        if 0.7 * faces < len(q2) < 1.35 * faces:
            if best is None or rim < best[0]:
                best = (rim, v2, q2, r)
            if rim == 0 or rim > 40:
                break
            ask = int(ask * 1.07)
            continue
        ask = max(200, int(ask * faces / max(len(q2), 1)))
    if best:
        _, v2, q2, r = best
    if raw:
        bpy.data.meshes.remove(raw)
    v2 = snap(f, relax(snap(f, v2, it=3), q2, smooth, f), it=3)
    if sym:
        v2[np.abs(v2[:, 0]) < 2e-4, 0] = 0
    print(f"sculpt {name}: raw {len(q)} -> {len(q2)} quads, {r}, open edges {open_edges(q2)}")
    if path:
        np.savez(path, v=v2, f=q2)
    return v2, q2


def open_edges(q):
    e = np.sort(np.vstack([q[:, [i, (i + 1) % 4]] for i in range(4)]), 1)
    return int((np.unique(e, axis=0, return_counts=True)[1] != 2).sum())


def weld_middle(v, q, eps=0.02):
    """Keep the character's left half and mirror it: exact symmetry, shared centre line."""
    q = q[v[q].mean(1)[:, 0] > 0]
    used, q = np.unique(q, return_inverse=True)
    v, q = v[used].copy(), q.reshape(-1, 4)
    e = np.sort(np.vstack([q[:, [i, (i + 1) % 4]] for i in range(4)]), 1)
    u, c = np.unique(e, axis=0, return_counts=True)
    rim = np.unique(u[c == 1])
    rim = rim[np.abs(v[rim, 0]) < eps]
    v[rim, 0] = 0
    other = np.arange(len(v)) + len(v)
    other[rim] = rim
    q = np.vstack([q, other[q][:, ::-1]])
    used, inv = np.unique(q, return_inverse=True)
    return np.vstack([v, v * V(-1, 1, 1)])[used], inv.reshape(-1, 4)


def quadriflow(raw, faces, sym, seed=1):
    me = raw.copy()
    ob = bpy.data.objects.new("tmp", me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    me.use_mirror_x = sym
    r = bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=sym, use_preserve_sharp=False,
                                         mode="FACES", target_faces=faces, seed=seed)
    me = ob.data
    quads = [tuple(p.vertices) for p in me.polygons]
    v2 = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", v2)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return v2.reshape(-1, 3), np.array([p for p in quads if len(p) == 4]), sorted(r)[0]


def ladder(ring, base=0, flip=False):
    """Fill an even ring with quads running across it."""
    n = len(ring) if not isinstance(ring, int) else ring
    fs = [(i, i + 1, n - 2 - i, n - 1 - i) for i in range(n // 2 - 1)]
    return [tuple(base + k for k in (q[::-1] if flip else q)) for q in fs]


def loft(rings, close=False, caps=True):
    """Bridge equally sized closed rings. close joins last to first."""
    n, m = len(rings[0]), len(rings)
    v = np.vstack(rings)
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) % m * n + (k + 1) % n, (i + 1) % m * n + k)
         for i in range(m if close else m - 1) for k in range(n)]
    if caps and not close:
        f += ladder(n, 0, True) + ladder(n, (m - 1) * n)
    return v, np.array(f)


def outward(v, f):
    """Flip a closed mesh if it is inside out."""
    a, b, c, d = (v[f[:, i]] for i in range(4))
    vol = np.einsum("ij,ij->i", a, np.cross(b, c)).sum() + np.einsum("ij,ij->i", a, np.cross(c, d)).sum()
    return (v, f) if vol > 0 else (v, f[:, ::-1])


def sweep(path, r, n=10, squash=1.0, close=False, up=(0, 0, 1), taper=None):
    """Round (or flattened) tube along a path."""
    p = np.asarray(path, np.float32)
    m = len(p)
    if close:
        t = np.roll(p, -1, 0) - np.roll(p, 1, 0)
    else:
        t = np.gradient(p, axis=0)
    t = unit(t)
    up = np.broadcast_to(np.asarray(up, np.float32), p.shape)
    s = unit(np.cross(t, up))
    w = np.cross(s, t)
    a = np.arange(n) / n * TAU + math.pi / n
    rings = []
    for i in range(m):
        q = r * (1 if taper is None else taper[i])
        rings.append(p[i] + q * (np.cos(a)[:, None] * s[i] + np.sin(a)[:, None] * squash * w[i]))
    return outward(*loft(rings, close))


def patch(f, A, B, d, nu=16, nv=5, h=0.006, sink=0.004, nudge=0.0):
    """Raised panel sewn on a surface: ruled between outlines A and B, cast
    along d onto field f. Its rim tucks under the surface."""
    A, B = spline(A, nu), spline(B, nu)
    t = np.linspace(0, 1, nv)
    # tight rows at the rim keep the edge crisp
    u_ = np.concatenate([[0, 0.012], np.linspace(0.04, 0.96, nu), [0.988, 1]])
    t_ = np.concatenate([[0, 0.05], np.linspace(0.14, 0.86, nv), [0.95, 1]])
    ui = u_ * (nu - 1)
    i0 = np.minimum(ui.astype(int), nu - 2)
    fr = (ui - i0)[:, None]
    A = A[i0] * (1 - fr) + A[i0 + 1] * fr
    B = B[i0] * (1 - fr) + B[i0 + 1] * fr
    P = (A[:, None] * (1 - t_[None, :, None]) + B[:, None] * t_[None, :, None]).reshape(-1, 3)
    P = cast(f, P, d(P) if callable(d) else d)
    nu, nv = len(u_), len(t_)
    lift = np.full((nu, nv), h, np.float32)
    lift[1], lift[-2], lift[:, 1], lift[:, -2] = (h * 0.55,) * 4
    lift[0], lift[-1], lift[:, 0], lift[:, -1] = (-sink,) * 4
    g = unit(grad(f, P))
    v = P + g * (lift.ravel()[:, None] + nudge)
    q = np.array([(i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1)
                  for i in range(nu - 1) for j in range(nv - 1)])
    a, b, c = v[q[:, 0]], v[q[:, 1]], v[q[:, 2]]
    if (np.cross(b - a, c - b) * g[q[:, 0]]).sum() < 0:
        q = q[:, ::-1]
    return v, q


def merge(*parts):
    vs, fs, n = [], [], 0
    for v, f in parts:
        vs.append(np.asarray(v))
        fs.append(np.asarray(f) + n)
        n += len(v)
    return np.vstack(vs), np.vstack(fs)


def flipx(part):
    v, f = part
    return v * V(-1, 1, 1), f[:, ::-1]


# ---------------------------------------------------------------- materials
def srgb(hex_):
    c = np.array([int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def material(name, col="#808080", rough=0.5, metal=0.0, coat=0.0, sheen=0.0, sss=0.0,
             bump=None, vcol=False, alpha=1.0, vary=0.0):
    """bump = (scale xyz, strength, distance)"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    c = (*map(float, srgb(col)), 1)
    m.diffuse_color = c
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.12
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Sheen Roughness"].default_value = 0.45
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (0.03, 0.014, 0.007)
    b.inputs["Alpha"].default_value = alpha
    src = None
    if vcol:
        src = nt.nodes.new("ShaderNodeVertexColor")
        src.layer_name = "Col"
        nt.links.new(src.outputs["Color"], b.inputs["Base Color"])
    if bump:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = bump[0]
        no = nt.nodes.new("ShaderNodeTexNoise")
        no.inputs["Scale"].default_value = 1
        no.inputs["Detail"].default_value = 3
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump[1]
        bp.inputs["Distance"].default_value = bump[2]
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], no.inputs["Vector"])
        nt.links.new(no.outputs[0], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
        if vary and src:
            hs = nt.nodes.new("ShaderNodeHueSaturation")
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 0.3, 0.7
            mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1 - vary, 1 + vary
            nt.links.new(no.outputs[0], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], hs.inputs["Value"])
            nt.links.new(src.outputs["Color"], hs.inputs["Color"])
            nt.links.new(hs.outputs["Color"], b.inputs["Base Color"])
    return m


# ---------------------------------------------------------------- scene
class Character:
    """One collection per character: Body / Clothing / Accessories, all
    parented to a root empty standing on the floor between the feet."""

    def __init__(self, name, x=0.0, parent=None):
        self.name = name
        self.col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(self.col)
        self.sub = {}
        for s in ("Body", "Clothing", "Accessories"):
            self.sub[s] = bpy.data.collections.new(f"{name}_{s}")
            self.col.children.link(self.sub[s])
        self.root = bpy.data.objects.new(f"{name}_Root", None)
        self.root.empty_display_type = "CIRCLE"
        self.root.empty_display_size = 0.4
        self.root.rotation_euler = (0, 0, 0)
        self.root.location = (x, 0, 0)
        self.col.objects.link(self.root)

    def add(self, group, part, geo, mat, origin=(0, 0, 0), colour=None, subsurf=1, crease=None):
        v, f = geo
        o = V(*origin)
        if getattr(self, "warp", None):
            seen = np.asarray(v, np.float32)  # paint before reshaping
            tint = colour(seen) if colour is not None else None
            colour = (lambda P: tint) if tint is not None else None
            v, o = self.warp(seen), self.warp(o[None])[0]
        ob_name = f"{self.name}_{part}"
        me = to_mesh(ob_name, v - o, f)
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
        me.materials.append(mat)
        if colour is not None:
            a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
            c = np.ones((len(v), 4), np.float32)
            c[:, :3] = colour(np.asarray(v, np.float32))
            a.data.foreach_set("color", c.ravel())
        ob = bpy.data.objects.new(ob_name, me)
        ob.location = tuple(map(float, o))
        ob.parent = self.root
        self.sub[group].objects.link(ob)
        if subsurf:
            m = ob.modifiers.new("Subdivision", "SUBSURF")
            m.levels, m.render_levels = 0, subsurf
        return ob


def unwrap(objs):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for ob in objs:
        ob.data.uv_layers.new(name="UVMap")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
        bpy.ops.object.mode_set(mode="OBJECT")
        ob.select_set(False)


def studio():
    sc = bpy.context.scene
    col = bpy.data.collections.new("STUDIO")
    sc.collection.children.link(col)
    w = bpy.data.worlds.new("Studio")
    sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.75, 0.78, 0.9, 1)
    bg.inputs[1].default_value = 0.55

    def area(name, loc, size, power, colr, aim=(0, 0, 0.95)):
        l = bpy.data.lights.new(name, "AREA")
        l.size, l.energy, l.color = size, power, colr
        o = bpy.data.objects.new(name, l)
        o.location = loc
        import mathutils
        o.rotation_euler = (mathutils.Vector(aim) - mathutils.Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(o)

    area("Key", (-1.9, -2.6, 2.9), 1.6, 105, (1, 0.95, 0.88))
    area("Fill", (2.6, -2.2, 1.4), 2.4, 38, (0.85, 0.9, 1))
    area("Rim_L", (-1.8, 2.2, 1.9), 1.0, 55, (0.55, 0.6, 1))
    area("Rim_R", (1.9, 2.0, 2.2), 1.0, 55, (0.68, 0.55, 1))
    cam = bpy.data.objects.new("Camera_Cast", bpy.data.cameras.new("Camera_Cast"))
    cam.data.lens = 70
    col.objects.link(cam)
    sc.camera = cam
    me = to_mesh("Floor", V(*[(-40, -20, 0), (60, -20, 0), (60, 40, 0), (-40, 40, 0)]), [(0, 1, 2, 3)])
    me.materials.append(material("STUDIO_Floor", "#c9cad6", 0.6))
    col.objects.link(bpy.data.objects.new("Floor", me))
    return cam


def shoot(cam, path, yaw=0, height=0.95, dist=4.6, aim=0.9, res=(560, 860), x=0.0):
    import mathutils
    sc = bpy.context.scene
    a = math.radians(yaw)
    cam.location = (x + math.sin(a) * dist, -math.cos(a) * dist, height)
    d = mathutils.Vector((x, 0, aim)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
