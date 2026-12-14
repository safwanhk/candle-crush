/**
 * Isolate one clean full-body figure per character sheet.
 * Drops paint splatters, labels, and neighboring figures.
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

function lum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function sat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/** Edge-connected near-black studio background only. Never walks into color. */
function floodBackground(data, w, h) {
  const bg = new Uint8Array(w * h);
  const stack = [];
  const isDark = (i) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    return data[i + 3] < 12 || (r < 18 && g < 18 && b < 18);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x !== 0 && y !== 0 && x !== w - 1 && y !== h - 1) continue;
      const p = y * w + x;
      const i = p * 4;
      if (!isDark(i)) continue;
      bg[p] = 1;
      stack.push(p);
    }
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % w;
    const y = (p / w) | 0;
    for (const [nx, ny] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const np = ny * w + nx;
      if (bg[np]) continue;
      if (!isDark(np * 4)) continue;
      bg[np] = 1;
      stack.push(np);
    }
  }
  return bg;
}

function largestComponent(data, w, h, bg) {
  const seen = new Uint8Array(w * h);
  let best = null;
  const stack = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (seen[p] || bg[p]) continue;
      const i = p * 4;
      if (data[i + 3] < 20 || lum(data[i], data[i + 1], data[i + 2]) < 18) {
        seen[p] = 1;
        continue;
      }
      let area = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      stack.push(p);
      seen[p] = 1;
      const pixels = [];
      while (stack.length) {
        const cp = stack.pop();
        pixels.push(cp);
        area++;
        const cx = cp % w;
        const cy = (cp / w) | 0;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        for (const [nx, ny] of [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const np = ny * w + nx;
          if (seen[np] || bg[np]) continue;
          const ni = np * 4;
          if (data[ni + 3] < 20) {
            seen[np] = 1;
            continue;
          }
          seen[np] = 1;
          stack.push(np);
        }
      }
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      // Full body is tall. Reject wide expression strips and tiny crumbs.
      if (bh < bw * 0.9) continue;
      if (!best || area > best.area) {
        best = { area, minX, maxX, minY, maxY, pixels };
      }
    }
  }
  return best;
}

function punchAndKeep(data, w, h, bg, keep) {
  const set = new Uint8Array(w * h);
  for (const p of keep.pixels) set[p] = 1;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (!set[p] || bg[p]) {
      data[i + 3] = 0;
      continue;
    }
    const L = lum(data[i], data[i + 1], data[i + 2]);
    if (L < 14) data[i + 3] = 0;
  }
}

async function cleanBuffer(input) {
  const src = sharp(input).ensureAlpha();
  const { data, info } = await src.raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const bg = floodBackground(data, w, h);
  dropSpeckles(data, w, h, bg);
  const keep = largestComponent(data, w, h, bg);
  if (!keep) return null;
  punchAndKeep(data, w, h, bg, keep);

  const pad = 8;
  const left = Math.max(0, keep.minX - pad);
  const top = Math.max(0, keep.minY - pad);
  const width = Math.min(w - left, keep.maxX - keep.minX + 1 + pad * 2);
  const height = Math.min(h - top, keep.maxY - keep.minY + 1 + pad * 2);

  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width, height })
    .png()
    .toBuffer();
}

function isPaint(r, g, b) {
  if (r > 242 && g > 228 && b < 40) return true;
  if (r > 225 && g < 45 && b < 45) return true;
  if (r > 215 && b > 165 && g < 95) return true;
  if (g > 215 && b > 215 && r < 75) return true;
  return false;
}

function qkey(r, g, b) {
  return ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
}

function isBodyPixel(r, g, b, a) {
  if (a < 20) return false;
  if (r < 24 && g < 24 && b < 24) return false;
  if (isPaint(r, g, b)) return false;
  return true;
}

/**
 * Walk out from the first figure's face.
 * Stops at the sheet's border colors (black, paint) so splatters and the next pose stay out.
 */
async function cutHero(sheetPath) {
  const { data, info } = await sharp(sheetPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const border = new Map();
  const bump = (x, y) => {
    const i = (y * w + x) * 4;
    const k = qkey(data[i], data[i + 1], data[i + 2]);
    border.set(k, (border.get(k) ?? 0) + 1);
  };
  for (let x = 0; x < w; x++) {
    bump(x, 0);
    bump(x, h - 1);
    if (h > 2) {
      bump(x, 1);
      bump(x, h - 2);
    }
  }
  for (let y = 0; y < h; y++) {
    bump(0, y);
    bump(w - 1, y);
  }
  const borderKeys = new Set();
  for (const [k, n] of border) if (n > 24) borderKeys.add(k);

  const isBg = (i) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const L = 0.2 * r + 0.7 * g + 0.1 * b;
    if (data[i + 3] < 16) return true;
    if (isPaint(r, g, b)) return true;
    // Keep white text, shoe highlights, and coin edges
    if (L > 165) return false;
    if (r < 16 && g < 16 && b < 16) return true;
    return L < 70 && borderKeys.has(qkey(r, g, b));
  };

  // Seed: densest body column in the left quarter, then its vertical midpoint
  const band = Math.floor(h * 0.48);
  const limitX = Math.floor(w * 0.22);
  const col = new Uint32Array(limitX);
  for (let y = 0; y < band; y++) {
    for (let x = 0; x < limitX; x++) {
      const i = (y * w + x) * 4;
      if (!isBg(i) && isBodyPixel(data[i], data[i + 1], data[i + 2], data[i + 3])) {
        col[x]++;
      }
    }
  }
  let peakCol = 0;
  for (let x = 0; x < limitX; x++) if (col[x] > peakCol) peakCol = col[x];
  const colTh = Math.max(6, peakCol * 0.22);
  let run0 = 0;
  while (run0 < limitX && col[run0] < colTh) run0++;
  let run1 = run0;
  let gapN = 0;
  for (let x = run0; x < limitX; x++) {
    if (col[x] < colTh) {
      gapN++;
      if (gapN > 5) break;
    } else {
      gapN = 0;
      run1 = x;
    }
  }
  const seedX = Math.max(0, Math.floor((run0 + run1) / 2));
  let seedY = Math.floor(band * 0.28);
  for (let y = Math.floor(band * 0.08); y < Math.floor(band * 0.55); y++) {
    const i = (y * w + seedX) * 4;
    if (!isBg(i)) {
      seedY = y;
      break;
    }
  }

  const mask = new Uint8Array(w * h);
  const stack = [seedY * w + seedX];
  mask[seedY * w + seedX] = 1;
  while (stack.length) {
    const p = stack.pop();
    const x = p % w;
    const y = (p / w) | 0;
    for (const [nx, ny] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= Math.floor(h * 0.5)) continue;
      if (nx > run1 + 10) continue;
      if (nx < run0 - 6) continue;
      const np = ny * w + nx;
      if (mask[np]) continue;
      if (isBg(np * 4)) continue;
      mask[np] = 1;
      stack.push(np);
    }
  }

  // If two poses got joined, split on the empty column between them and keep the left one.
  {
    const occ = new Uint32Array(w);
    let peak = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        occ[x]++;
        if (occ[x] > peak) peak = occ[x];
      }
    }
    let left = 0;
    while (left < w && occ[left] === 0) left++;
    let right = w - 1;
    while (right > left && occ[right] === 0) right--;
    const span = right - left;
    if (span > w * 0.16 && peak > 20) {
      const a = left + Math.floor(span * 0.35);
      const b = left + Math.floor(span * 0.72);
      let valley = a;
      let valleyN = peak;
      for (let x = a; x <= b; x++) {
        if (occ[x] < valleyN) {
          valleyN = occ[x];
          valley = x;
        }
      }
      if (valleyN < peak * 0.55) {
        for (let y = 0; y < h; y++) {
          for (let x = valley; x < w; x++) mask[y * w + x] = 0;
        }
      }
    }
  }

  // Drop the FRONT / SIDE label sitting under the shoes
  {
    const occY = new Uint32Array(h);
    let peakY = 0;
    let top = h;
    let bot = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        occY[y]++;
        if (y < top) top = y;
        if (y > bot) bot = y;
      }
    }
    for (let y = top; y <= bot; y++) if (occY[y] > peakY) peakY = occY[y];
    const body = bot - top;
    if (body > 40 && peakY > 10) {
      const from = top + Math.floor(body * 0.72);
      let gapAt = -1;
      for (let y = from; y <= bot; y++) {
        if (occY[y] < peakY * 0.12) {
          gapAt = y;
          break;
        }
      }
      if (gapAt > 0 && bot - gapAt < body * 0.16) {
        for (let y = gapAt; y < h; y++) {
          for (let x = 0; x < w; x++) mask[y * w + x] = 0;
        }
      }
    }
    // Peel a dark "FRONT" pill under the shoes. Stop when a row is mostly shoe-white.
    let bot2 = 0;
    let top2 = h;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        if (y > bot2) bot2 = y;
        if (y < top2) top2 = y;
      }
    }
    const body2 = bot2 - top2;
    for (let y = bot2; y > top2 + body2 * 0.72; y--) {
      let bright = 0;
      let count = 0;
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        count++;
        const i = (y * w + x) * 4;
        const L = 0.2 * data[i] + 0.7 * data[i + 1] + 0.1 * data[i + 2];
        if (L > 175) bright++;
      }
      if (count > 8 && bright > count * 0.28) break;
      for (let x = 0; x < w; x++) mask[y * w + x] = 0;
    }
  }

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let area = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (area < 400) return null;

  const pad = 2;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const width = Math.min(w - left, maxX - minX + 1 + pad * 2);
  const height = Math.min(h - top, maxY - minY + 1 + pad * 2);
  const out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = left + x;
      const sy = top + y;
      const si = (sy * w + sx) * 4;
      const di = (y * width + x) * 4;
      if (!mask[sy * w + sx]) continue;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = 255;
    }
  }
  return sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

/** Drop leftover paint specks that are not the body. */
function dropSpeckles(data, w, h, bg) {
  const seen = new Uint8Array(w * h);
  const comps = [];
  const stack = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (seen[p] || bg[p]) continue;
      const i = p * 4;
      if (data[i + 3] < 20) {
        seen[p] = 1;
        continue;
      }
      const pixels = [];
      stack.push(p);
      seen[p] = 1;
      while (stack.length) {
        const cp = stack.pop();
        pixels.push(cp);
        const cx = cp % w;
        const cy = (cp / w) | 0;
        for (const [nx, ny] of [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const np = ny * w + nx;
          if (seen[np] || bg[np]) continue;
          seen[np] = 1;
          stack.push(np);
        }
      }
      comps.push(pixels);
    }
  }
  comps.sort((a, b) => b.length - a.length);
  const keep = new Set(comps[0] ?? []);
  // A second figure in the same cell is large — drop anything under 18% of the hero
  const hero = comps[0]?.length ?? 1;
  for (let c = 1; c < comps.length; c++) {
    if (comps[c].length > hero * 0.18) continue;
    for (const p of comps[c]) {
      const i = p * 4;
      data[i + 3] = 0;
      bg[p] = 1;
    }
  }
  return keep;
}

for (const id of IDS) {
  const sheet = path.join(ROOT, id, "sheet.png");
  if (!fs.existsSync(sheet)) {
    console.warn("missing", id);
    continue;
  }
  const clean = await cutHero(sheet);
  if (!clean) {
    console.warn("failed", id);
    continue;
  }
  const out = path.join(PUBLIC, `${id}-clean.png`);
  fs.writeFileSync(out, clean);
  fs.writeFileSync(path.join(ROOT, id, "clean.png"), clean);
  // Also replace the billboard front so nothing old leaks
  fs.writeFileSync(path.join(PUBLIC, `${id}-front.png`), clean);
  const info = await sharp(clean).metadata();
  console.log(`${id}: ${info.width}x${info.height} ${clean.length}`);
}

// SPX has no new sheet — clean the existing businessman crop
const spxSrc = path.join(PUBLIC, "spx-front.png");
if (fs.existsSync(spxSrc) && !fs.existsSync(path.join(PUBLIC, "spx-clean.png"))) {
  const raw = fs.readFileSync(spxSrc);
  const clean = await cleanBuffer(raw);
  if (clean) {
    fs.writeFileSync(path.join(PUBLIC, "spx-clean.png"), clean);
    console.log("spx cleaned from existing front");
  }
}

console.log("clean done");
