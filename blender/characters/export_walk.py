"""Skinned, light versions of the cast for the 3D villa. Reads castoria-cast.blend, never saves it.

    blender -b blender/castoria-cast.blend --python blender/characters/export_walk.py -- [DOGE PEPE ...]

One mesh and one material per character in public/models/cast/walk:
  COLOR_0     paint, linear
  TEXCOORD_0  (roughness, metalness)
  JOINTS_0    bones named as in src/components/villa/villa3d/characters/toyRig.ts, which owns the rest pose
"""
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, HERE)

import bpy
import numpy as np
import build_cast as B

BONES = ["root", "hips", "spine", "chest", "neck", "head", "upperArm0", "foreArm0", "hand0", "thigh0", "shin0", "foot0", "toe0",
         "upperArm1", "foreArm1", "hand1", "thigh1", "shin1", "foot1", "toe1", "cape", "tail", "prop"]
IX = {n: i for i, n in enumerate(BONES)}
LIMIT = 16000  # triangles per character
SITTERS = {"NEIRO": (0.80, 0.96), "POPCAT": (0.50, 0.74)}  # height over which body turns into head

# Joints in Blender metres, side 1 is +X. Keep in step with toyRig.ts
BODY = dict(shoulder=(0.19, 0.985), wrist=(0.448, 0.695), elbow=0.20, hip=0.56, knee=0.34)
COIN = dict(shoulder=(0.35, 1.0), wrist=(0.515, 0.76), elbow=0.13, hip=0.67, knee=0.39)

RIGID = [(r"Medallion|Badge|Brooch|Clasps|Cape_Collar", "chest"), (r"^Bat$", "prop"), (r"Tail", "tail")]
HEAD = r"Head|Hair|Eye|Iris|Pupil|Brow|Mouth|Nose|Lips|Tongue$|Teeth|Muzzle|Sunglasses|Cap(_|$)|Helmet|Horn|Lines|Ear_"
ARM = r"^(Hand|Glove|Glove_Cuff|Bracer|Arm)_"
OVERLAY = r"Stripe|Zip|Print|Badge|Pocket|Drawstring|Panels|Toecap|Lines?$|Mouth|Chain|Medallion_Letter|Letters|Buckle_|Highlight|Tag_NEIRO|Patch|Lips"


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def chain(W, share, value, bones, joints):
    """Spread `share` over bones as `value` falls past each (joint, half blend)."""
    rest = share.copy()
    for b, (j, w) in zip(bones, joints):
        own = step(j - w, j + w, value)
        W[:, IX[b]] += rest * own
        rest = rest * (1 - own)
    W[:, IX[bones[-1]]] += rest


def weights(char, name, P):
    n = len(P)
    W = np.zeros((n, len(BONES)))
    one = np.ones(n)
    x, y, z = P.T
    part = name[len(char) + 1:]
    J = COIN if char == "SPX" else BODY
    for pat, bone in RIGID:
        if re.search(pat, part):
            if char in SITTERS and bone != "tail":
                break
            W[:, IX[bone]] = 1
            return W
    if char in SITTERS:
        a, b = SITTERS[char]
        h = one if re.search(r"Eye|Iris|Pupil|Nose|Tongue|Teeth|Muzzle|Ear_", part) else one * 0 if re.search(r"Toe|Tag|Collar", part) else step(a, b, z)
        W[:, IX["head"]] = h
        W[:, IX["hips"]] = 1 - h
        return W
    if re.match(r"Cape(_Trim)?$", part):
        c = step(1.06, 0.62, z)
        W[:, IX["cape"]] = c
        W[:, IX["chest"]] = 1 - c
        return W
    if char == "SPX" and re.match(r"Coin|Letters|Crown", part):
        W[:, IX["chest"]] = 1
        return W
    if "Shoe" not in part and re.search(HEAD, part):
        h = step(1.0, 1.15, z) if part == "Head" else one
        W[:, IX["head"]] = h
        W[:, IX["chest"]] = 1 - h
        return W

    side = np.where(x > 0, 1, 0)
    S, E = np.array(J["shoulder"]), np.array(J["wrist"])
    L = np.linalg.norm(E - S)
    d = (E - S) / L
    rx, rz = np.abs(x) - S[0], z - S[1]
    along = rx * d[0] + rz * d[1]
    inner = rx * d[1] - rz * d[0]  # > 0 towards the body, below the arm
    if re.search(ARM, part):
        arm = one
    elif re.search(r"Shoe|Pants|Shorts|Leg|Denim|Ankle", part):
        arm = one * 0
    else:
        arm = step(-0.03, 0.13, along) * step(0.175, 0.095, inner)
    for i in (0, 1):
        chain(W, arm * (side == i), -along, [f"upperArm{i}", f"foreArm{i}", f"hand{i}"], [(-J["elbow"], 0.055), (-L - 0.005, 0.03)])

    # Torso and legs share one function of position, so layered clothes never cross
    rest = 1 - arm
    leg = step(J["hip"] + 0.03, J["hip"] - 0.15, z)
    if char == "SPX":
        leg = one * 1.0
    right = step(-0.08, 0.08, x)
    for i, s in ((0, 1 - right), (1, right)):
        ls = rest * leg * s
        chain(W, ls, z, [f"thigh{i}", f"shin{i}", f"foot{i}"], [(J["knee"], 0.075), (0.21, 0.075)])
        toe = step(0.13, 0.21, -y) * W[:, IX[f"foot{i}"]]
        W[:, IX[f"foot{i}"]] -= toe
        W[:, IX[f"toe{i}"]] += toe
    chain(W, rest * (1 - leg), z, ["chest", "spine", "hips"], [(0.80, 0.09), (0.665, 0.07)])
    return W


def budget(name, tris):
    k = 5 if "Shoe" in name else 9 if re.search(r"Eye|Iris|Pupil|Nose|Brow|Teeth|Lines", name) else 34 if name.endswith("_Body") else \
        12 if re.search(r"Pants|Shorts|Leggings|Legs|Print|Badge|Buckle|Hand_|Glove|Arm_|Chain|Crown", name) else 20
    return min(tris, max(60, k * math.sqrt(tris)))


def surface(m):
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    painted = any(n.type == "VERTEX_COLOR" for n in m.node_tree.nodes)
    v = lambda k: bsdf.inputs[k].default_value
    return painted, tuple(v("Base Color"))[:3], v("Roughness"), v("Metallic")


def export(char, folder):
    bpy.data.objects[char + "_Root"].location = (0, 0, 0)
    bpy.context.view_layer.update()
    P, C, G, W, F = [], [], [], [], []
    base = 0
    want = sum(budget(o.name, len(o.data.polygons) * 2) for o in B.parts(char))
    trim = min(1, LIMIT / want)
    for o in B.parts(char):
        me = o.data
        o.modifiers.clear()
        tris = sum(len(p.vertices) - 2 for p in me.polygons)
        d = o.modifiers.new("Light", "DECIMATE")
        d.ratio = budget(o.name, tris) / tris * trim
        m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        m.calc_loop_triangles()
        n = len(m.vertices)
        co = np.empty(n * 3)
        m.vertices.foreach_get("co", co)
        no = np.empty(n * 3)
        m.vertices.foreach_get("normal", no)
        M = np.array(o.matrix_world)
        co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        if re.search(OVERLAY, o.name):  # keep thin trims above the coarser cloth
            co += no.reshape(-1, 3) * (0.005 if re.search("Stripe|Pocket|Zip|Print|Badge", o.name) else 0.0025)
        painted, colour, rough, metal = surface(me.materials[0])
        col = np.tile(np.array([*colour, 1.0]), (n, 1))
        if painted:
            a = np.empty(n * 4)
            m.color_attributes["Col"].data.foreach_get("color", a)
            col = a.reshape(-1, 4)
            col[:, 3] = 1
        t = np.empty(len(m.loop_triangles) * 3, int)
        m.loop_triangles.foreach_get("vertices", t)
        P.append(co); C.append(col); F.append(t.reshape(-1, 3) + base)
        G.append(np.tile([rough, metal], (n, 1)))
        W.append(weights(char, o.name, co))
        base += n
    P, C, G, W, F = map(np.concatenate, (P, C, G, W, F))
    assert np.allclose(W.sum(1), 1, atol=1e-6), char
    keep = np.argsort(-W, 1)[:, :4]
    mesh = bpy.data.meshes.new(char + "_Walk")
    mesh.from_pydata(P.tolist(), [], F.tolist())
    mesh.validate()
    mesh.shade_smooth()
    mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", C.ravel())
    loops = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", loops)
    uv = G[loops]
    uv[:, 1] = 1 - uv[:, 1]  # glTF flips V back
    mesh.uv_layers.new(name="Gloss").data.foreach_set("uv", uv.ravel())
    ob = bpy.data.objects.new(char + "_Walk", mesh)
    sc = bpy.context.scene
    sc.collection.objects.link(ob)
    mat = bpy.data.materials.new("Cast")
    mat.use_nodes = True
    vc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mat.node_tree.links.new(vc.outputs["Color"], next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"])
    mesh.materials.append(mat)
    groups = [ob.vertex_groups.new(name=b) for b in BONES]
    for i, ks in enumerate(keep):
        for k in ks:
            if W[i, k] > 0.004:
                groups[k].add([i], float(W[i, k]), "REPLACE")
    arm = bpy.data.objects.new("Rig", bpy.data.armatures.new("Rig"))
    sc.collection.objects.link(arm)
    for o in sc.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for b in BONES:  # placeholders: only names and order travel, the rest pose lives in toyRig.ts
        e = arm.data.edit_bones.new(b)
        e.head, e.tail = (0, 0, 0), (0, 0, 0.1)
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.parent = arm
    ob.modifiers.new("Rig", "ARMATURE").object = arm
    ob.select_set(True)
    path = os.path.join(folder, char.lower() + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=True, export_skins=True,
                              export_vertex_color="MATERIAL", export_animations=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_normal_quantization=9,
                              export_draco_color_quantization=9, export_draco_texcoord_quantization=8, export_draco_generic_quantization=10)
    bpy.data.objects.remove(ob)
    bpy.data.objects.remove(arm)
    print("WALK", char, len(F), "tris", len(P), "verts", os.path.getsize(path) // 1024, "KB", flush=True)


if __name__ == "__main__":
    out = os.path.normpath(os.path.join(HERE, "../../public/models/cast/walk"))
    os.makedirs(out, exist_ok=True)
    for c in sys.argv[sys.argv.index("--") + 1:] or B.ORDER:
        export(c, out)
