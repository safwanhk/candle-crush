// Turns the transparent renders from export_web.py into site cutouts.
//   node blender/characters/portraits.mjs <png folder>
// All share one top and floor line, so their real height differences survive.
import { readdirSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const sharp = createRequire(import.meta.url)("sharp");

const from = process.argv[2];
const to = fileURLToPath(new URL("../../public/home/cast3d/", import.meta.url));
mkdirSync(to, { recursive: true });
const H = 640;

const files = readdirSync(from).filter((f) => f.endsWith("-art.png"));
const boxes = [];
for (const f of files) {
  const { data, info } = await sharp(`${from}/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [l, t, r, b] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 24) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
  boxes.push({ f, l, t, r, b });
}
const top = Math.min(...boxes.map((b) => b.t));
for (const { f, l, r, b } of boxes) {
  const id = f.replace("-art.png", "");
  const height = Math.max(...boxes.map((x) => x.b)) - top + 1;
  // stand everyone on the same line: slide the crop so the soles touch the bottom
  const y = Math.max(0, b - height + 1);
  const out = await sharp(`${from}/${f}`)
    .extract({ left: l, top: y, width: r - l + 1, height: b - y + 1 })
    .resize({ height: H })
    .webp({ quality: 86, alphaQuality: 92, effort: 6 })
    .toFile(`${to}${id}.webp`);
  console.log(`  ${id}: figure("${id}", ${out.width}),`);
}
