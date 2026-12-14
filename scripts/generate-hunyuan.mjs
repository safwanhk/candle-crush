import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { Client } from "@gradio/client";

const ROOT = path.resolve(import.meta.dirname, "..");
const IDS = [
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
const only = process.argv[2];
const force = process.argv.includes("--force");
const queue = only && only !== "--force" ? [only] : IDS;

const outDir = path.join(ROOT, "public/models/characters");
fs.mkdirSync(outDir, { recursive: true });

console.log(
  "Using GitHub Tencent-Hunyuan/Hunyuan3D-2 via Hugging Face Space tencent/Hunyuan3D-2",
);
const client = await Client.connect("tencent/Hunyuan3D-2", {
  hf_token: process.env.HF_TOKEN || undefined,
});

function findUrl(node, depth = 0) {
  if (!node || depth > 8) return null;
  if (typeof node === "string" && /\.glb/i.test(node) && node.startsWith("http"))
    return node;
  if (typeof node === "object") {
    if (typeof node.url === "string" && /\.glb/i.test(node.url)) return node.url;
    if (node.value) return findUrl(node.value, depth + 1);
    for (const v of Object.values(node)) {
      const hit = findUrl(v, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

async function generate(id) {
  const dest = path.join(outDir, `${id}.glb`);
  if (fs.existsSync(dest) && !force) {
    console.log("skip existing", dest);
    return dest;
  }
  const src = path.join(ROOT, "public/cast", `${id}.png`);
  if (!fs.existsSync(src)) throw new Error("missing " + src);
  const image = new File([fs.readFileSync(src)], `${id}.png`, {
    type: "image/png",
  });
  console.log("\nshape_generation", id);
  const gen = await client.predict("/shape_generation", {
    caption: "",
    image,
    steps: 20,
    guidance_scale: 5,
    seed: 1234,
    octree_resolution: 192,
    check_box_rembg: true,
    num_chunks: 8000,
    randomize_seed: false,
  });
  const url = findUrl(gen);
  if (!url) throw new Error("no glb url for " + id);
  console.log("download", url.slice(0, 90));
  const res = await fetch(url);
  if (!res.ok) throw new Error("download " + res.status);
  const raw = path.join(outDir, `${id}.raw.glb`);
  fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  console.log("raw", fs.statSync(raw).size);

  const packed = spawnSync(
    "npx",
    ["--yes", "gltfpack", "-i", raw, "-o", dest, "-cc", "-si", "0.05"],
    { cwd: ROOT, encoding: "utf8", shell: true },
  );
  if (packed.status !== 0 || !fs.existsSync(dest)) {
    console.log("gltfpack failed, using raw", packed.stderr?.slice(0, 400));
    fs.copyFileSync(raw, dest);
  }
  try {
    fs.unlinkSync(raw);
  } catch {
    /* keep raw if locked */
  }
  console.log("wrote", dest, fs.statSync(dest).size);
  return dest;
}

for (const id of queue) {
  try {
    await generate(id);
  } catch (err) {
    console.error("FAIL", id, err?.message ?? err);
  }
}
