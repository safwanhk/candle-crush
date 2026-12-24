"""Build, light-bake and export the Castoria tower.

  blender -b --factory-startup -P blender/build.py -- [--bake N] [--shots DIR] [--export] [--save]

--bake N    bake light at N samples per point (needed before --export)
--shots DIR render stills (--views a,b --spp N --size 1600x1000)
            --alpha leaves the sky see-through, --dark turns the lights off
--export    write public/models/castoria-tower.glb
--save      write blender/castoria-tower.blend, for hand editing
"""
import json
import math
import os
import struct
import sys
import time

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import kit  # noqa: E402
import tower  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
opt = lambda n, d=None: argv[argv.index(n) + 1] if n in argv else d
T0 = time.time()
log = lambda *a: print(f"[tower {time.time() - T0:5.1f}s]", *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
tower.build()


# ------------------------------------------------------------------ materials
def material(name, kind):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    alb = nt.nodes.new("ShaderNodeAttribute")
    alb.attribute_name = "Alb"
    if kind == "glow":
        e = nt.nodes.new("ShaderNodeEmission")
        p = nt.nodes.new("ShaderNodeAttribute")
        p.attribute_name = "Pow"
        nt.links.new(alb.outputs["Color"], e.inputs["Color"])
        nt.links.new(p.outputs["Fac"], e.inputs["Strength"])
        nt.links.new(e.outputs[0], out.inputs[0])
    else:
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        nt.links.new(alb.outputs["Color"], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = 0.35 if kind == "gloss" else 0.85
        nt.links.new(b.outputs[0], out.inputs[0])
    return m


MATS = {k: material(k, k) for k in ("matte", "gloss", "leaf", "glow", "glass")}
objs = {}
for (ch, kind), b in kit.BUCKETS.items():
    me = bpy.data.meshes.new(f"{ch}_{kind}")
    v = np.array(b.v, np.float32)
    # game (x, y up, z south) -> Blender (x, -z, y)
    me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], b.f)
    me.polygons.foreach_set("use_smooth", b.s)
    a = me.attributes.new("Alb", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.c_[np.array(b.c, np.float32), np.ones(len(v))].astype(np.float32).ravel())
    g = np.array(b.g, np.float32)
    a = me.attributes.new("Pow", "FLOAT", "POINT")
    a.data.foreach_set("value", g[:, 1].copy())
    a = me.attributes.new("Show", "FLOAT", "POINT")
    a.data.foreach_set("value", g[:, 0].copy())
    me.materials.append(MATS[kind])
    me.update()
    ob = bpy.data.objects.new(me.name, me)
    ob.hide_render = kind == "glass"
    scene.collection.objects.link(ob)
    objs[(ch, kind)] = ob
tris = sum(sum(len(f) - 2 for f in b.f) for b in kit.BUCKETS.values())
log("built", len(objs), "objects,", tris, "triangles,", sum(len(b.v) for b in kit.BUCKETS.values()), "vertices")
for k, b in sorted(kit.BUCKETS.items()):
    log("  ", k, sum(len(f) - 2 for f in b.f))

# ---------------------------------------------------------------------- light
w = scene.world = bpy.data.worlds.new("Night")
w.use_nodes = True
nt = w.node_tree
nt.nodes.clear()
co, sep = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeSeparateXYZ")
ramp, bg = nt.nodes.new("ShaderNodeValToRGB"), nt.nodes.new("ShaderNodeBackground")
mapr, out = nt.nodes.new("ShaderNodeMapRange"), nt.nodes.new("ShaderNodeOutputWorld")
mapr.inputs[1].default_value, mapr.inputs[2].default_value = -1, 1
ramp.color_ramp.elements[0].color = (0.30, 0.075, 0.95, 1)
ramp.color_ramp.elements[1].color = (0.05, 0.05, 0.22, 1)
e = ramp.color_ramp.elements.new(0.5)
e.color = (0.10, 0.045, 0.42, 1)
bg.inputs[1].default_value = 0.55
nt.links.new(co.outputs["Generated"], sep.inputs[0])
nt.links.new(sep.outputs["Z"], mapr.inputs[0])
nt.links.new(mapr.outputs[0], ramp.inputs[0])
nt.links.new(ramp.outputs[0], bg.inputs[0])
nt.links.new(bg.outputs[0], out.inputs[0])

scene.render.engine = "CYCLES"
cy = scene.cycles
cy.device, cy.max_bounces, cy.diffuse_bounces = "CPU", 4, 3
cy.use_light_tree = True
cy.sample_clamp_indirect = 4
scene.render.threads_mode = "FIXED"
scene.render.threads = max(2, (os.cpu_count() or 4) - 2)  # leave room for the user

shots = opt("--shots")
if shots:
    os.makedirs(shots, exist_ok=True)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cy.samples, cy.use_denoising = int(opt("--spp", 20)), True
    scene.render.resolution_x, scene.render.resolution_y = map(int, opt("--size", "760x540").split("x"))
    scene.render.film_transparent = "--alpha" in argv
    if "--dark" in argv:
        nt = MATS["glow"].node_tree
        e = next(n for n in nt.nodes if n.type == "EMISSION")
        nt.links.remove(e.inputs["Strength"].links[0])
        e.inputs["Strength"].default_value = 0.015
        bg.inputs[1].default_value = 0.9
    scene.view_settings.view_transform = "AgX"
    from mathutils import Vector

    P = lambda x, y, z: Vector((x, -z, y))
    VIEWS = {
        "hero": ((68, 48, 70), (0.4, 0.6, 0.6), 30),
        "roof": ((26, 19, 26), (2, 10, 0), 45),
        "cafe": ((-9, 1.65, 3.5), (6, 1.1, -7), 68),
        "gym": ((8, 5.2, 8), (-4, 4.3, -3), 68),
        "villa": ((9, 8.6, 2.6), (-8, 7.8, -1), 68),
        # Home page stills
        "home": ((50, 21, 66), (0.6, 2.2, 0), 41),
        "home_cafe": ((-5.5, 1.75, 2.2), (5.5, 1.35, -8.5), 60),
        "home_gym": ((5.6, 5.5, 5.4), (-2.6, 4.25, -2.2), 62),
        "home_villa": ((4.2, 8.7, 4.4), (-4.2, 7.75, -1.8), 58),
        "home_sky": ((-1.5, 13.4, 9.5), (6.5, 11.2, -5), 62),
        "rooms": ((-5, 8.6, -5.2), (-5, 7.9, -11), 75),
    }
    for name in (opt("--views") or ",".join(VIEWS)).split(","):
        p, t, fov = VIEWS[name]
        cam.location = P(*p)
        cam.rotation_euler = (P(*t) - P(*p)).to_track_quat("-Z", "Y").to_euler()
        cam.data.angle = math.radians(fov)
        cam.data.clip_end = 1000
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = os.path.join(shots, name + ".png")
        bpy.ops.render.render(write_still=True)
        log("shot", name)

if opt("--bake"):
    cy.samples, cy.use_denoising = int(opt("--bake")), False
    for (ch, kind), ob in objs.items():
        if kind in ("glow", "glass"):
            continue
        me = ob.data
        at = me.color_attributes.new("Bake", "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = at
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
        log("baked", ch, kind)

if "--save" in argv:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "castoria-tower.blend"), compress=True)
    log("saved blend")

if "--export" in argv:
    # Compact GLB: 16-bit positions, 8-bit normals and light. rgb is stored as a
    # square root, alpha carries the range: light = rgb^2 * a * RANGE.
    RANGE = 8.0
    gains = {"ext": 1.15, "rocks": 1.3, "lift": 1.0, "sky": 1.15, "villa": 1.0, "gym": 1.0, "cafe": 1.0}
    if opt("--gain"):
        gains.update({k: float(v) for k, v in (p.split("=") for p in opt("--gain").split(","))})
    blob, views, accs, meshes, nodes = bytearray(), [], [], [], []

    def push(arr, target):
        while len(blob) % 4:
            blob.append(0)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": arr.nbytes, "target": target})
        if arr.ndim == 2:
            views[-1]["byteStride"] = arr.strides[0]
        blob.extend(arr.tobytes())
        return len(views) - 1

    for (ch, kind), ob in objs.items():
        me = ob.data
        nl = len(me.loops)
        vi = np.empty(nl, np.int32)
        me.loops.foreach_get("vertex_index", vi)
        pos = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get("co", pos)
        pos = pos.reshape(-1, 3)
        nor = np.empty(nl * 3, np.float32)
        me.corner_normals.foreach_get("vector", nor)
        nor = nor.reshape(-1, 3)
        alb = np.empty(len(me.vertices) * 4, np.float32)
        me.attributes["Alb"].data.foreach_get("color", alb)
        alb = alb.reshape(-1, 4)[:, :3]
        p = np.stack([pos[:, 0], pos[:, 2], -pos[:, 1]], 1)[vi]
        n = np.stack([nor[:, 0], nor[:, 2], -nor[:, 1]], 1)
        nq = np.round(n * 127).astype(np.int8)
        if kind in ("glow", "glass"):
            show = np.empty(len(me.vertices), np.float32)
            me.attributes["Show"].data.foreach_get("value", show)
            rad = alb[vi] * (show[vi][:, None] if kind == "glow" else 1.0)
        else:
            bk = np.empty(nl * 4, np.float32)
            me.color_attributes["Bake"].data.foreach_get("color", bk)
            irr = np.nan_to_num(bk.reshape(-1, 4)[:, :3])
            # Points sharing a position and facing share their light: removes bake noise
            key = np.c_[np.round(p * 200).astype(np.int32), nq // 16]
            _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
            inv = inv.ravel()
            cl = np.stack([np.bincount(inv, irr[:, c]) / cnt for c in range(3)], 1)
            # Then even it out along each surface
            ls = np.empty(len(me.polygons), np.int32)
            lt = np.empty(len(me.polygons), np.int32)
            me.polygons.foreach_get("loop_start", ls)
            me.polygons.foreach_get("loop_total", lt)
            nxt = np.arange(nl) + 1
            nxt[ls + lt - 1] = ls
            a_, b_ = np.r_[inv, inv[nxt]], np.r_[inv[nxt], inv]
            deg = np.maximum(np.bincount(a_, minlength=len(cl)), 1)
            for _ in range(5 if kind == "gloss" else 3):
                near = np.stack([np.bincount(a_, cl[b_, c], len(cl)) / deg for c in range(3)], 1)
                cl = 0.45 * cl + 0.55 * near
            irr = cl[inv]
            rad = irr * alb[vi] * gains.get(ch, 1.0)
            peak = rad.max(1, keepdims=True)
            rad = rad / np.maximum(1, peak / 2.5)
        peak = np.maximum(rad.max(1), 1e-4)
        al = np.clip(np.ceil(peak / RANGE * 255), 1, 255)
        rgb = np.round(np.sqrt(np.clip(rad / (al[:, None] / 255 * RANGE), 0, 1)) * 255)
        col = np.c_[rgb, al].astype(np.uint8)
        lo, hi = p.min(0), p.max(0)
        half = float((hi - lo).max() / 2)
        mid = (hi + lo) / 2
        pq = np.round((p - mid) / half * 32767).astype(np.int16)
        rec = np.c_[pq.view(np.uint8).reshape(nl, 6), nq.view(np.uint8), col]
        uq, inv = np.unique(rec, axis=0, return_inverse=True)
        inv = inv.ravel()
        me.calc_loop_triangles()
        tri = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get("loops", tri)
        idx = inv[tri].reshape(-1, 3)
        idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])].ravel()
        m = len(uq)
        P_ = np.zeros((m, 4), np.int16)
        P_[:, :3] = uq[:, :6].copy().view(np.int16).reshape(m, 3)
        N_ = np.zeros((m, 4), np.int8)
        N_[:, :3] = uq[:, 6:9].copy().view(np.int8)
        prim = {}
        accs.append({"bufferView": push(P_, 34962), "componentType": 5122, "normalized": True, "count": m, "type": "VEC3",
                     "min": (P_[:, :3].min(0)).tolist(), "max": (P_[:, :3].max(0)).tolist()})
        prim["POSITION"] = len(accs) - 1
        if kind in ("gloss", "glass"):
            accs.append({"bufferView": push(N_, 34962), "componentType": 5120, "normalized": True, "count": m, "type": "VEC3"})
            prim["NORMAL"] = len(accs) - 1
        accs.append({"bufferView": push(uq[:, 9:13].copy(), 34962), "componentType": 5121, "normalized": True, "count": m, "type": "VEC4"})
        prim["COLOR_0"] = len(accs) - 1
        ix = idx.astype(np.uint16 if m < 65535 else np.uint32)
        accs.append({"bufferView": push(ix, 34963), "componentType": 5123 if m < 65535 else 5125, "count": len(ix), "type": "SCALAR"})
        meshes.append({"name": ob.name, "primitives": [{"attributes": prim, "indices": len(accs) - 1}]})
        nodes.append({"name": ob.name, "mesh": len(meshes) - 1, "translation": [float(q) for q in mid], "scale": [half] * 3})
        lum = np.median(rad.max(1)) if kind not in ("glow", "glass") else 0
        log(f"export {ob.name}: {m} verts {len(idx) // 3} tris, median light {lum:.3f}")
    while len(blob) % 4:
        blob.append(0)
    js = json.dumps({
        "asset": {"version": "2.0", "generator": "castoria blender/build.py"},
        "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": meshes,
        "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(blob)}],
    }, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    path = os.path.join(HERE, "..", "public", "models", "castoria-tower.glb")
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(blob), 0x004E4942) + bytes(blob))
    log("wrote", os.path.normpath(path), round(os.path.getsize(path) / 1e6, 2), "MB")
