/**
 * Free post-pass for TRELLIS GLBs: vertex normals + upright fit + vinyl PBR defaults.
 * Makes them light more like Wojak/Meshy without paying for Meshy.
 */
import fs from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, dedup, normals } from "@gltf-transform/functions";

const ROOT = path.resolve(import.meta.dirname, "..");
const dir = path.join(ROOT, "public/models/characters");
const ids = process.argv.slice(2).filter((a) => a !== "--force");
const queue =
  ids.length > 0
    ? ids
    : [
        "shib",
        "bonk",
        "floki",
        "mog",
        "popcat",
        "neiro",
        "brett",
        "andy",
        "spx",
      ];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

for (const id of queue) {
  const file = path.join(dir, `${id}.glb`);
  if (!fs.existsSync(file)) {
    console.log("skip missing", id);
    continue;
  }
  console.log("bake", id);
  const doc = await io.read(file);
  await doc.transform(
    dedup(),
    weld({ overwrite: false }),
    normals({ overwrite: true }),
  );

  for (const mat of doc.getRoot().listMaterials()) {
    // TRELLIS ships roughness 1 / metallic unset — push toward vinyl toy
    if (mat.getMetallicFactor() > 0.2) mat.setMetallicFactor(0.04);
    if (mat.getRoughnessFactor() > 0.5) mat.setRoughnessFactor(0.32);
    mat.setDoubleSided(false);
  }

  // If mesh is wider than tall, rotate so the tall axis is Y (standing toy)
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute("POSITION");
      if (!pos) continue;
      const arr = pos.getArray();
      if (!arr) continue;
      let minX = Infinity,
        minY = Infinity,
        minZ = Infinity;
      let maxX = -Infinity,
        maxY = -Infinity,
        maxZ = -Infinity;
      for (let i = 0; i < arr.length; i += 3) {
        minX = Math.min(minX, arr[i]);
        maxX = Math.max(maxX, arr[i]);
        minY = Math.min(minY, arr[i + 1]);
        maxY = Math.max(maxY, arr[i + 1]);
        minZ = Math.min(minZ, arr[i + 2]);
        maxZ = Math.max(maxZ, arr[i + 2]);
      }
      const sx = maxX - minX;
      const sy = maxY - minY;
      const sz = maxZ - minZ;
      // Prefer Y as longest axis (character standing)
      if (sz >= sy && sz >= sx) {
        // rotate X -90°: (x,y,z) -> (x,z,-y)
        for (let i = 0; i < arr.length; i += 3) {
          const y = arr[i + 1];
          const z = arr[i + 2];
          arr[i + 1] = z;
          arr[i + 2] = -y;
        }
        pos.setArray(arr);
        console.log("  rotated Z-up → Y-up");
      } else if (sx >= sy && sx >= sz) {
        // rotate Z +90°: (x,y,z) -> (-y,x,z)
        for (let i = 0; i < arr.length; i += 3) {
          const x = arr[i];
          const y = arr[i + 1];
          arr[i] = -y;
          arr[i + 1] = x;
        }
        pos.setArray(arr);
        console.log("  rotated X-up → Y-up");
      }
      // plant feet at y=0
      minY = Infinity;
      maxY = -Infinity;
      for (let i = 0; i < arr.length; i += 3) {
        minY = Math.min(minY, arr[i + 1]);
        maxY = Math.max(maxY, arr[i + 1]);
      }
      const lift = -minY;
      for (let i = 0; i < arr.length; i += 3) arr[i + 1] += lift;
      pos.setArray(arr);
      console.log(
        "  height",
        (maxY - minY).toFixed(3),
        "planted",
      );
    }
  }

  // recompute normals after rotate
  await doc.transform(normals({ overwrite: true }));
  const out = path.join(dir, `${id}.glb`);
  await io.write(out, doc);
  console.log(" wrote", out, fs.statSync(out).size);
}
