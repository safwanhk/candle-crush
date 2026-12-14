import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(
  process.env.USERPROFILE ?? "",
  ".cursor/projects/c-Users-CG-Desktop-DEV6/assets/Meme_Mascot_Heroes_Lineup-97014708-8891-4723-93b3-8f9ecefb987c.png",
);
const FALLBACK = path.join(
  ROOT,
  "assets/Meme_Mascot_Heroes_Lineup-97014708-8891-4723-93b3-8f9ecefb987c.png",
);

const IDS = [
  "doge",
  "pepe",
  "shib",
  "bonk",
  "floki",
  "wojak",
  "mog",
  "popcat",
  "neiro",
  "brett",
  "andy",
  "spx",
];

const outDir = path.join(ROOT, "public/cast");
fs.mkdirSync(outDir, { recursive: true });

const src = fs.existsSync(SRC) ? SRC : FALLBACK;
const img = sharp(src);
const meta = await img.metadata();
const w = meta.width ?? 1024;
const h = meta.height ?? 512;
const cols = 6;
const rows = 2;
const cellW = Math.floor(w / cols);
const cellH = Math.floor(h / rows);
const pad = 2;

for (let i = 0; i < IDS.length; i++) {
  const col = i % cols;
  const row = Math.floor(i / cols);
  const left0 = col * cellW;
  const top0 = row * cellH;
  const rawW = col === cols - 1 ? w - left0 : cellW;
  const rawH = row === rows - 1 ? h - top0 : cellH;
  const left = left0 + pad;
  const top = top0 + pad;
  const width = Math.max(1, rawW - pad * 2);
  const height = Math.max(1, rawH - pad * 2);
  let buf;
  try {
    buf = await sharp(src)
      .extract({ left, top, width, height })
      .trim({ threshold: 12 })
      .png()
      .toBuffer();
  } catch {
    buf = await sharp(src)
      .extract({ left, top, width, height })
      .png()
      .toBuffer();
  }
  const dest = path.join(outDir, `${IDS[i]}.png`);
  await sharp(buf).png().toFile(dest);
  const m = await sharp(dest).metadata();
  console.log(IDS[i], m.width, m.height);
}
