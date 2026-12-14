import fs from "node:fs";
import path from "node:path";
import { Client } from "@gradio/client";

const id = process.argv[2] ?? "doge";
const src = path.resolve("public/cast", `${id}.png`);
if (!fs.existsSync(src)) {
  console.error("missing", src);
  process.exit(1);
}

const file = new File([fs.readFileSync(src)], `${id}.png`, { type: "image/png" });
console.log("Connecting to stabilityai/stable-fast-3d…", src, file.size);
const client = await Client.connect("stabilityai/stable-fast-3d", {
  hf_token: process.env.HF_TOKEN || undefined,
});

try {
  const result = await client.predict("/run_button", {
    input_image: file,
    foreground_ratio: 0.9,
    remesh_option: "None",
    vertex_count: -1,
    texture_size: 1024,
  });
  fs.writeFileSync(
    path.resolve("tmp-sf3d.json"),
    JSON.stringify(result, null, 2).slice(0, 20000),
  );
  console.log("saved tmp-sf3d.json");
  const url = findGlb(result);
  if (!url) {
    console.error("no glb url");
    process.exit(2);
  }
  console.log("Downloading", url);
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = path.resolve("public/models/characters", `${id}.glb`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  console.log("Wrote", dest, buf.length);
} catch (err) {
  console.error("FAIL", err?.message);
  console.error(JSON.stringify(err, Object.getOwnPropertyNames(err)).slice(0, 1500));
  process.exit(1);
}

function findGlb(node, depth = 0) {
  if (!node || depth > 8) return null;
  if (typeof node === "string" && /\.glb/i.test(node)) return node;
  if (typeof node === "object") {
    if (typeof node.path === "string" && /\.glb/i.test(node.path))
      return node.url || node.path;
    if (typeof node.url === "string" && /\.glb/i.test(node.url)) return node.url;
    for (const v of Object.values(node)) {
      const hit = findGlb(v, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}
