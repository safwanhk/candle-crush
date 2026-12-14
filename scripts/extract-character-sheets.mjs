/**
 * Extract full-body turnaround figures from black-bg character sheets.
 * Writes front / three-quarter / side / back crops + turnaround pack.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve("assets/character-references");
const PUBLIC = path.resolve("public/character-references");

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
];

const BLACK = 12; // low threshold — black hoodies still separate from pure bg

function lum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function findBlobs(data, w, h, { minY, maxY, minArea }) {
  const visited = new Uint8Array(w * h);
  const blobs = [];

  const idx = (x, y) => y * w + x;
  const isFg = (x, y) => {
    const i = (y * w + x) * 4;
    return lum(data[i], data[i + 1], data[i + 2]) > BLACK && data[i + 3] > 20;
  };

  for (let y = minY; y < maxY; y++) {
    for (let x = 0; x < w; x++) {
      const p = idx(x, y);
      if (visited[p] || !isFg(x, y)) continue;

      let minX = x,
        maxX = x,
        minYb = y,
        maxYb = y,
        area = 0;
      const stack = [[x, y]];
      visited[p] = 1;

      while (stack.length) {
        const [cx, cy] = stack.pop();
        area++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minYb) minYb = cy;
        if (cy > maxYb) maxYb = cy;
        for (const [nx, ny] of [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (ny < minY || ny >= maxY) continue;
          const np = idx(nx, ny);
          if (visited[np] || !isFg(nx, ny)) continue;
          visited[np] = 1;
          stack.push([nx, ny]);
        }
      }

      if (area >= minArea) {
        blobs.push({ minX, maxX, minY: minYb, maxY: maxYb, area });
      }
    }
  }

  return blobs;
}

function mergeOverlapping(blobs, gap = 8) {
  const sorted = [...blobs].sort((a, b) => a.minX - b.minX);
  const out = [];
  for (const b of sorted) {
    const last = out[out.length - 1];
    if (
      last &&
      b.minX <= last.maxX + gap &&
      !(b.maxY < last.minY - gap || b.minY > last.maxY + gap)
    ) {
      last.minX = Math.min(last.minX, b.minX);
      last.maxX = Math.max(last.maxX, b.maxX);
      last.minY = Math.min(last.minY, b.minY);
      last.maxY = Math.max(last.maxY, b.maxY);
      last.area += b.area;
    } else {
      out.push({ ...b });
    }
  }
  return out;
}

async function extractId(id) {
  const sheetPath = path.join(ROOT, id, "sheet.png");
  if (!fs.existsSync(sheetPath)) {
    console.warn(`skip ${id}: no sheet`);
    return;
  }

  const { data, info } = await sharp(sheetPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h } = info;

  // Top band = turnaround row (typically ~35–42% of sheet height before expression heads)
  const topMax = Math.floor(h * 0.42);
  let blobs = findBlobs(data, w, h, {
    minY: 0,
    maxY: topMax,
    minArea: Math.floor(w * h * 0.0025),
  });
  blobs = mergeOverlapping(blobs, 12);

  // Prefer tall full-body figures (aspect roughly taller than square-ish detail tiles)
  blobs = blobs
    .filter((b) => {
      const bw = b.maxX - b.minX + 1;
      const bh = b.maxY - b.minY + 1;
      return bh > bw * 0.85 && bh > h * 0.12;
    })
    .sort((a, b) => a.minX - b.minX);

  // Drop right-column detail tiles that snuck in (narrow top-right stacks)
  const contentMaxX = Math.floor(w * 0.88);
  blobs = blobs.filter((b) => (b.minX + b.maxX) / 2 < contentMaxX);

  if (blobs.length < 4) {
    // Dark outfits vanish into the bg — prefer a fixed top-row grid
    console.warn(`${id}: blob detect weak (${blobs.length}), using grid fallback`);
    const cols = 6;
    const usableW = Math.floor(w * 0.78);
    const colW = Math.floor(usableW / cols);
    const y0 = Math.floor(h * 0.015);
    const y1 = Math.floor(h * 0.38);
    blobs = [];
    for (let i = 0; i < cols; i++) {
      blobs.push({
        minX: Math.floor(w * 0.01) + i * colW + 2,
        maxX: Math.floor(w * 0.01) + (i + 1) * colW - 2,
        minY: y0,
        maxY: y1,
        area: 1,
      });
    }
  }

  const pad = 6;
  const outDir = path.join(ROOT, id);
  const turnDir = path.join(outDir, "turnaround");
  fs.mkdirSync(turnDir, { recursive: true });

  const saved = [];
  for (let i = 0; i < Math.min(blobs.length, 8); i++) {
    const b = blobs[i];
    const left = Math.max(0, b.minX - pad);
    const top = Math.max(0, b.minY - pad);
    const width = Math.min(w - left, b.maxX - b.minX + 1 + pad * 2);
    const height = Math.min(h - top, b.maxY - b.minY + 1 + pad * 2);

    // Drop bottom ~10% to remove "FRONT"/"SIDE" label pills on sheet cells
    const bodyH = Math.max(8, Math.floor(height * 0.9));
    const buf = await sharp(sheetPath)
      .extract({ left, top, width, height: bodyH })
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 18 })
      .png()
      .toBuffer();

    // Punch near-black to alpha for cleaner billboards
    const cut = await punchBlack(buf);

    const name = `a${String(i * 45).padStart(3, "0")}.png`;
    const file = path.join(turnDir, name);
    fs.writeFileSync(file, cut);
    saved.push({ i, file, size: cut.length, width, height });
  }

  // Canonical front = first, three-quarter = second (or first if only one)
  const front = saved[0];
  const threeQ = saved[1] ?? saved[0];
  const side = saved[2] ?? threeQ;
  const back = saved[Math.min(4, saved.length - 1)] ?? front;

  for (const [label, src] of [
    ["front.png", front],
    ["three-quarter.png", threeQ],
    ["side.png", side],
    ["back.png", back],
  ]) {
    fs.copyFileSync(src.file, path.join(outDir, label));
    fs.copyFileSync(src.file, path.join(PUBLIC, `${id}-${label === "front.png" ? "front" : label === "three-quarter.png" ? "three-quarter" : label.replace(".png", "")}.png`));
  }

  // Also update legacy flat names used by ReferenceFigure
  fs.copyFileSync(front.file, path.join(PUBLIC, `${id}-front.png`));
  fs.copyFileSync(threeQ.file, path.join(PUBLIC, `${id}-three-quarter.png`));

  // Doge-compatible 8-slot turnaround folder for SheetFigure
  const pubTurn = path.join(PUBLIC, `${id}-sheet`);
  fs.mkdirSync(pubTurn, { recursive: true });
  const angles = ["a000", "a045", "a090", "a135", "a180", "a225", "a270", "a315"];
  for (let i = 0; i < 8; i++) {
    const src = saved[Math.min(i, saved.length - 1)];
    // Mirror for missing left-side angles when we only have one side of the turnaround
    let outBuf = fs.readFileSync(src.file);
    if (i >= saved.length && i >= 5) {
      // Flip a complementary right-side frame if available
      const mirrorFrom = saved[Math.max(0, 8 - i - 1)] ?? src;
      outBuf = await sharp(mirrorFrom.file).flop().png().toBuffer();
    }
    fs.writeFileSync(path.join(pubTurn, `${angles[i]}.png`), outBuf);
  }

  console.log(
    `${id}: ${saved.length} figures → front/3q + ${id}-sheet (${angles.length} angles)`,
  );
}

async function punchBlack(buf) {
  const { data, info } = await sharp(buf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (lum(data[i], data[i + 1], data[i + 2]) < 16) {
      data[i + 3] = 0;
    }
  }
  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

for (const id of IDS) {
  await extractId(id);
}
console.log("done");
