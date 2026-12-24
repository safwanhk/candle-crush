"""Builds the cast in the open Blender (through MCP) or headless.

    import build_cast; build_cast.rebuild("DOGE"); build_cast.shot("DOGE", "hero", folder)

Rebuilding a character only touches that character's own collection.
"""
import importlib
import os
import time

import bpy
import charkit as K

ORDER = ["DOGE", "PEPE", "SHIB", "BONK", "FLOKI", "WOJAK", "MOG", "POPCAT", "NEIRO", "BRETT", "ANDY", "SPX"]
SPACING = 1.8
SCENE, CAST = "Castoria Cast", "CASTORIA_CHARACTERS"


def scene():
    sc = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    if bpy.context.window:
        bpy.context.window.scene = sc
    if CAST not in bpy.data.collections:
        sc.collection.children.link(bpy.data.collections.new(CAST))
    if "STUDIO" not in bpy.data.collections:
        K.studio()
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = 24
    sc.view_settings.look = "None"
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.exposure = 0.0
    return sc


def remove(name):
    top = bpy.data.collections.get(name)
    if not top:
        return
    for c in [*top.children_recursive, top]:
        for o in list(c.objects):
            me = o.data
            bpy.data.objects.remove(o)
            if me and not me.users:
                bpy.data.meshes.remove(me)
        bpy.data.collections.remove(c)
    for m in list(bpy.data.materials):
        if m.name.startswith(name + "_") and not m.users:
            bpy.data.materials.remove(m)


def parts(name):
    return [o for o in bpy.data.collections[name].all_objects if o.type == "MESH"]


def rebuild(name):
    t = time.time()
    scene()
    remove(name)
    for m in ("doge", "wardrobe", "hounds", "popcat", name.lower()):
        mod = importlib.reload(importlib.import_module(m))
    mod.build(ORDER.index(name) * SPACING, bpy.data.collections[CAST])
    obs = parts(name)
    return dict(objects=len(obs), quads=sum(len(o.data.polygons) for o in obs), seconds=round(time.time() - t, 1))


def finish(name):
    """UVs, tidy datablocks and a health report for one character."""
    obs = parts(name)
    K.unwrap([o for o in obs if not o.data.uv_layers])
    bpy.data.collections[name].instance_offset = bpy.data.objects[name + "_Root"].location
    report, bad = {}, []
    for o in obs:
        me = o.data
        use = {}
        for p in me.polygons:
            for k in p.edge_keys:
                use[k] = use.get(k, 0) + 1
        if any(len(p.vertices) != 4 for p in me.polygons):
            bad.append(o.name + " non-quad")
        if any(n > 2 for n in use.values()):
            bad.append(o.name + " non-manifold")
        if any(p.area < 1e-10 for p in me.polygons):
            bad.append(o.name + " zero-area")
        if tuple(o.scale) != (1, 1, 1) or tuple(o.rotation_euler) != (0, 0, 0):
            bad.append(o.name + " transform")
        if o.parent != bpy.data.objects[name + "_Root"]:
            bad.append(o.name + " parent")
        rim = sum(n == 1 for n in use.values())
        if rim:
            report[o.name] = rim
    return dict(issues=bad, open_rims=report, materials=len({m.name for o in obs for m in o.data.materials}))


VIEWS = dict(front=dict(yaw=0), hero=dict(yaw=-22), side=dict(yaw=-90), back=dict(yaw=180), back34=dict(yaw=145),
             card=dict(yaw=-20, dist=5.3, aim=0.93, res=(700, 860)),
             face=dict(yaw=-22, height=1.42, aim=1.42, dist=2.1, res=(700, 640)),
             eyes=dict(yaw=-15, height=1.42, aim=1.42, dist=2.1, res=(700, 640)),
             chest=dict(yaw=-15, height=0.95, aim=0.86, dist=2.2, res=(700, 640)),
             shoes=dict(yaw=-40, height=0.5, aim=0.18, dist=2.0, res=(760, 520)))


def shot(name, view, folder):
    t = time.time()
    x = ORDER.index(name) * SPACING
    for o in bpy.data.collections["STUDIO"].objects:
        if o.type == "LIGHT":
            o.location.x += x - o.get("at", 0.0)
            o["at"] = x
    hidden = [o for o in parts(name) if view == "eyes" and "Sunglasses" in o.name]
    if x is not None:  # one at a time keeps this light on small GPUs
        hidden += [o for n in ORDER if n != name and n in bpy.data.collections for o in parts(n)]
    for o in hidden:
        o.hide_render = True
    v = dict(VIEWS[view])
    z = {"POPCAT": 1.02, "NEIRO": 1.12, "SPX": 1.05}.get(name)
    if z and view in ("face", "eyes"):
        v.update(height=z + 0.05, aim=z, dist=2.7 if name == "SPX" else 2.3)
    K.shoot(bpy.data.objects["Camera_Cast"], os.path.join(folder, f"{name.lower()}-{view}.png"), x=x, **v)
    for o in hidden:
        o.hide_render = False
    return round(time.time() - t, 1)
