/**
 * Image → textured GLB via GitHub microsoft/TRELLIS
 * (Hugging Face Space trellis-community/TRELLIS).
 *
 * Usage:
 *   node scripts/generate-trellis.mjs          # all missing ids
 *   node scripts/generate-trellis.mjs shib     # one id
 *   node scripts/generate-trellis.mjs --force  # overwrite
 */
import fs from "node:fs";
import path from "node:path";
import { Client } from "@gradio/client";

function loadEnvLocal() {
  const p = path.resolve(import.meta.dirname, "../.env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*HF_TOKEN\s*=\s*(.*)$/);
    if (!m) continue;
    const v = m[1].trim().replace(/^["']|["']$/g, "");
    if (v) process.env.HF_TOKEN = v;
  }
}
loadEnvLocal();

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

const SPACE = "trellis-community/TRELLIS";
console.log("Using GitHub microsoft/TRELLIS via Hugging Face Space", SPACE);

const client = await Client.connect(SPACE, {
  token: process.env.HF_TOKEN || undefined,
});

try {
  await client.predict("/start_session", {});
} catch {
  /* optional */
}

function findGlbUrl(node, depth = 0) {
  if (!node || depth > 10) return null;
  if (typeof node === "string") {
    if (/\.glb/i.test(node) && /^https?:/i.test(node)) return node;
    return null;
  }
  if (typeof node === "object") {
    if (typeof node.url === "string" && /\.glb/i.test(node.url)) return node.url;
    if (typeof node.path === "string" && /\.glb/i.test(node.path) && node.url)
      return node.url;
    if (Array.isArray(node)) {
      for (const v of node) {
        const hit = findGlbUrl(v, depth + 1);
        if (hit) return hit;
      }
    }
    for (const v of Object.values(node)) {
      const hit = findGlbUrl(v, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

async function generate(id) {
  const dest = path.join(outDir, `${id}.glb`);
  if (fs.existsSync(dest) && !force) {
    const size = fs.statSync(dest).size;
    if (size > 200_000) {
      console.log("skip existing", dest, size);
      return dest;
    }
    console.log("replace tiny/junk", dest, size);
  }
  const src = path.join(ROOT, "public/cast", `${id}.png`);
  if (!fs.existsSync(src)) throw new Error("missing " + src);
  const image = new File([fs.readFileSync(src)], `${id}.png`, {
    type: "image/png",
  });

  console.log("\npreprocess", id);
  const pre = await client.predict("/preprocess_image", { image });
  const preImage = pre?.data?.[0] ?? pre?.data ?? image;

  console.log("generate_and_extract_glb", id);
  const gen = await client.predict("/generate_and_extract_glb", {
    image: preImage,
    multiimages: [],
    seed: 42,
    ss_guidance_strength: 7.5,
    ss_sampling_steps: 12,
    slat_guidance_strength: 3,
    slat_sampling_steps: 12,
    multiimage_algo: "stochastic",
    mesh_simplify: 0.95,
    texture_size: 1024,
  });

  const url = findGlbUrl(gen);
  if (!url) {
    throw new Error("no glb url: " + JSON.stringify(gen).slice(0, 800));
  }
  console.log("download", url.slice(0, 100));
  const res = await fetch(url);
  if (!res.ok) throw new Error("download " + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log("wrote", dest, buf.length);
  return dest;
}

for (const id of queue) {
  try {
    await generate(id);
  } catch (err) {
    console.error("FAIL", id, err?.message ?? err);
  }
}
