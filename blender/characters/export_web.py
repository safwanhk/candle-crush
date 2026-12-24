"""Web versions of the cast, made from the saved castoria-cast.blend. Never saves that file.

    blender -b blender/castoria-cast.blend --python blender/characters/export_web.py -- glb
    blender -b blender/castoria-cast.blend --python blender/characters/export_web.py -- art <png folder> DOGE PEPE ...

glb: one light model per character in public/models/cast (+Y up, facing +Z, soles on y = 0).
art: transparent standing portraits, trimmed and compressed afterwards.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, HERE)

import bpy
import mathutils
import build_cast as B

args = sys.argv[sys.argv.index("--") + 1:]


def simplify_material(m):
    """glTF cannot carry the procedural bump, so keep colour, gloss and coat only."""
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for l in list(bsdf.inputs["Normal"].links):
        nt.links.remove(l)
    vc = next((n for n in nt.nodes if n.type == "VERTEX_COLOR"), None)
    if vc:
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return bool(vc)


def glb(name, folder):
    root = bpy.data.objects[name + "_Root"]
    root.location = (0, 0, 0)
    groups = {}
    painted = {}
    for o in B.parts(name):
        o.modifiers.clear()
        m = o.data.materials[0]
        if m.name not in painted:
            painted[m.name] = simplify_material(m)
        tris = len(o.data.polygons) * 2
        if not painted[m.name] and tris > 1500:  # painted fur keeps its detail
            d = o.modifiers.new("Light", "DECIMATE")
            d.ratio = 0.55
        groups.setdefault(m.name, []).append(o)
    dg = bpy.context.evaluated_depsgraph_get()
    out = []
    for mat, obs in groups.items():
        for o in obs:
            if o.modifiers:
                me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
                o.modifiers.clear()
                o.data = me
        with bpy.context.temp_override(active_object=obs[0], selected_objects=obs, selected_editable_objects=obs):
            if len(obs) > 1:
                bpy.ops.object.join()
        obs[0].name = mat
        out.append(obs[0])
    for o in bpy.context.view_layer.objects:
        o.select_set(o in out)
    path = os.path.join(folder, name.lower() + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=False,
                              export_vertex_color="MATERIAL", export_animations=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7, export_draco_position_quantization=13,
                              export_draco_normal_quantization=9, export_draco_color_quantization=9)
    print("GLB", name, len(out), "parts", sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in out), "faces", os.path.getsize(path) // 1024, "KB", flush=True)


def art(name, folder):
    sc = bpy.context.scene
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    bpy.data.objects["Floor"].hide_render = True
    B.VIEWS["art"] = dict(yaw=-9, dist=5.0, height=1.05, aim=0.92, res=(980, 1060))
    print("ART", name, B.shot(name, "art", folder), flush=True)


if args[0] == "glb":
    folder = os.path.normpath(os.path.join(HERE, "../../public/models/cast"))
    os.makedirs(folder, exist_ok=True)
    for n in args[1:] or B.ORDER:
        glb(n, folder)
else:
    for n in B.ORDER:
        if n not in args[2:]:
            B.remove(n)
    for n in args[2:]:
        art(n, args[1])
