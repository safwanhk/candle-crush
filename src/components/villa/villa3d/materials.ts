"use client";

/**
 * Shared PBR material library for the villa 3D scene.
 * Prefer these over one-off Standard mats so surfaces stay art-directed.
 */
import * as THREE from "three";
import { glowMat, mat, stoneTex, brickTex } from "@/components/villa/villa3d/textures";

const PHYS = new Map<string, THREE.MeshPhysicalMaterial>();
const TEX_CACHE = new Map<string, THREE.CanvasTexture>();
const NEON_CACHE = new Map<string, THREE.MeshStandardMaterial>();

function physical(
  key: string,
  params: THREE.MeshPhysicalMaterialParameters,
) {
  const hit = PHYS.get(key);
  if (hit) return hit;
  const m = new THREE.MeshPhysicalMaterial({
    envMapIntensity: 1.05,
    ...params,
  });
  PHYS.set(key, m);
  return m;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/**
 * Procedural 512x512 obsidian marble with subtle silver-cobalt and champagne veining.
 * SSR-safe: returns null when `document` is unavailable.
 */
export function obsidianMarbleTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = "obsidianMarble";
  const cached = TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#090a14";
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(4201);

  // Subtle dark mineral clouds
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 110;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(26, 30, 56, 0.16)");
    grad.addColorStop(1, "rgba(9, 10, 20, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Diagonal silver-cobalt mineral veining
  const drawVeins = (
    count: number,
    strokeStyle: string,
    minWidth: number,
    maxWidth: number,
  ) => {
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      let x = rand() * size;
      let y = 0;
      ctx.moveTo(x, y);
      const steps = 18;
      for (let s = 1; s <= steps; s++) {
        y = (s / steps) * size;
        x += (rand() - 0.35) * 34;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = minWidth + rand() * (maxWidth - minWidth);
      ctx.stroke();
    }
  };

  drawVeins(14, "rgba(139,147,255,0.11)", 0.7, 2.2);
  drawVeins(9, "rgba(255,209,102,0.07)", 0.5, 1.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  TEX_CACHE.set(key, tex);
  return tex;
}

/**
 * Procedural 512x512 dark obsidian terrazzo speckled with mineral chips and gold flecks.
 * SSR-safe: returns null when `document` is unavailable.
 */
export function terrazzoDarkTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = "terrazzoDark";
  const cached = TEX_CACHE.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#0d0f1b";
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(8817);
  const chipColors = [
    { color: "#1c2038", weight: 0.54 },
    { color: "#2f3558", weight: 0.36 },
    { color: "#ffd166", weight: 0.1 },
  ];

  for (let i = 0; i < 650; i++) {
    const p = rand();
    let fill = chipColors[0].color;
    let acc = 0;
    for (const c of chipColors) {
      acc += c.weight;
      if (p <= acc) {
        fill = c.color;
        break;
      }
    }
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = fill === "#ffd166" ? 1.2 + rand() * 2.2 : 2 + rand() * 5.5;
    const ry = fill === "#ffd166" ? 1.2 + rand() * 2.2 : 1.5 + rand() * 4.5;
    const sides = 3 + Math.floor(rand() * 3);
    const rot = rand() * Math.PI * 2;

    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = rot + (s / sides) * Math.PI * 2;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.globalAlpha = fill === "#ffd166" ? 0.55 : 0.85;
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  TEX_CACHE.set(key, tex);
  return tex;
}

/**
 * Procedural 256x64 vertical sinusoidal rib stripes for architectural fluted panels/bars.
 * SSR-safe: returns null when `document` is unavailable.
 */
export function flutedRoughnessTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = "flutedRoughness";
  const cached = TEX_CACHE.get(key);
  if (cached) return cached;

  const width = 256;
  const height = 64;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const ribs = 16;
  for (let x = 0; x < width; x++) {
    const t = (x / width) * ribs * Math.PI * 2;
    const v = Math.round(95 + (Math.sin(t) * 0.5 + 0.5) * 145);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  TEX_CACHE.set(key, tex);
  return tex;
}

/** Brushed stainless, escalator skirts, comb plates, trim */
export const brushedSteel = physical("brushedSteel", {
  color: "#9aa3ad",
  metalness: 0.92,
  roughness: 0.32,
  envMapIntensity: 1.25,
});

/** Dark structural / painted metal (Castoria obsidian) */
export const darkMetal = physical("darkMetal", {
  color: "#10121e",
  metalness: 0.78,
  roughness: 0.42,
  envMapIntensity: 0.95,
});

/** Soft matte black, handrail rubber belt */
export const rubberBlack = physical("rubberBlack", {
  color: "#07080d",
  metalness: 0.05,
  roughness: 0.72,
  envMapIntensity: 0.35,
});

/** Escalator tread / step face */
export const stepMetal = physical("stepMetal", {
  color: "#2a2d32",
  metalness: 0.65,
  roughness: 0.48,
  envMapIntensity: 1.0,
});

/** Step riser slightly darker */
export const stepRiser = physical("stepRiser", {
  color: "#1a1c1f",
  metalness: 0.55,
  roughness: 0.55,
});

/** Architectural limestone / cast stone */
export const limestone = mat("#d4c9b8", {
  roughness: 0.68,
  metalness: 0.04,
  envMapIntensity: 0.7,
});

/** Warm brick facade (uses brick map) */
export const facadeBrick = mat("#fff", {
  map: brickTex("#c4a07e"),
  roughness: 0.84,
  metalness: 0.02,
  envMapIntensity: 0.55,
});

/** Stone floor slab */
export const stoneFloor = mat("#fff", {
  map: stoneTex("#4a443c"),
  roughness: 0.78,
  metalness: 0.06,
  envMapIntensity: 0.75,
});

/** Polished concrete plaza */
export const concrete = mat("#6a6560", {
  roughness: 0.88,
  metalness: 0.02,
  envMapIntensity: 0.45,
});

/** Cool architectural trim, obsidian penthouse charcoal */
export const plasterWarm = mat("#181a2a", {
  roughness: 0.62,
  metalness: 0.08,
  envMapIntensity: 0.72,
});

/** Dark architectural paint */
export const paintDark = mat("#0e101c", {
  roughness: 0.68,
  metalness: 0.1,
  envMapIntensity: 0.58,
});

/** Clear architectural glass (Physical transmission) */
export const glassClear = physical("glassClear", {
  color: "#e8f0fa",
  metalness: 0,
  roughness: 0.05,
  transmission: 0.88,
  thickness: 0.08,
  ior: 1.45,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  envMapIntensity: 1.5,
});

/** Lighter glass for balustrades (cheaper look without full transmission cost on many panels) */
export const glassBalustrade = physical("glassBalustrade", {
  color: "#d5e4f4",
  metalness: 0.08,
  roughness: 0.06,
  transmission: 0.72,
  thickness: 0.04,
  ior: 1.45,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  side: THREE.DoubleSide,
  envMapIntensity: 1.55,
});

/** Storefront / window glass (smoked obsidian glass) */
export const glassWindow = new THREE.MeshStandardMaterial({
  color: "#161c34",
  roughness: 0.08,
  metalness: 0.35,
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
  envMapIntensity: 1.8,
});

/** Roof panes, a light veil so orbit viewers see the rooms underneath */
export const glassRoof = new THREE.MeshBasicMaterial({
  color: "#e7f3ff",
  transparent: true,
  opacity: 0.1,
  depthWrite: false,
  side: THREE.DoubleSide,
  toneMapped: false,
});

/** Ceramic / tile accent */
export const ceramicWarm = mat("#e4d8c8", {
  roughness: 0.35,
  metalness: 0.05,
  envMapIntensity: 0.9,
});

/** Wood warm mid-tone */
export const woodWarm = mat("#5c4030", {
  roughness: 0.62,
  metalness: 0.04,
  envMapIntensity: 0.55,
});

/* -------------------------------------------------------------------------- */
/*  Castoria Obsidian Luxury PBR Materials                                    */
/* -------------------------------------------------------------------------- */

export const obsidianMarble = physical("obsidianMarble", {
  map: obsidianMarbleTex() ?? undefined,
  color: "#ffffff",
  roughness: 0.16,
  metalness: 0.08,
  clearcoat: 0.85,
  clearcoatRoughness: 0.12,
  envMapIntensity: 1.45,
});

export const obsidianTerrazzo = physical("obsidianTerrazzo", {
  map: terrazzoDarkTex() ?? undefined,
  color: "#ffffff",
  roughness: 0.24,
  metalness: 0.1,
  clearcoat: 0.45,
  clearcoatRoughness: 0.22,
  envMapIntensity: 1.15,
});

export const obsidianMatte = new THREE.MeshStandardMaterial({
  color: "#0b0c18",
  roughness: 0.68,
  metalness: 0.18,
  envMapIntensity: 0.75,
});

export const obsidianFluted = physical("obsidianFluted", {
  color: "#111324",
  roughnessMap: flutedRoughnessTex() ?? undefined,
  roughness: 0.55,
  metalness: 0.35,
  clearcoat: 0.35,
  envMapIntensity: 1.2,
});

export const champagneGold = physical("champagneGold", {
  color: "#e6c37a",
  metalness: 0.94,
  roughness: 0.22,
  clearcoat: 0.25,
  envMapIntensity: 1.75,
});

export const titaniumTrim = physical("titaniumTrim", {
  color: "#8e96b0",
  metalness: 0.9,
  roughness: 0.26,
  envMapIntensity: 1.55,
});

export const smokedGlass = physical("smokedGlass", {
  color: "#151a32",
  metalness: 0.15,
  roughness: 0.06,
  transparent: true,
  opacity: 0.38,
  depthWrite: false,
  side: THREE.DoubleSide,
  envMapIntensity: 1.9,
});

export const frostedGlass = physical("frostedGlass", {
  color: "#cfd8ff",
  metalness: 0.05,
  roughness: 0.36,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  envMapIntensity: 1.3,
});

export const walnutDark = physical("walnutDark", {
  color: "#2a1b14",
  roughness: 0.38,
  metalness: 0.04,
  clearcoat: 0.3,
  clearcoatRoughness: 0.28,
  envMapIntensity: 0.9,
});

export const velvetCobalt = physical("velvetCobalt", {
  color: "#1c2254",
  roughness: 0.92,
  metalness: 0,
  sheen: 0.85,
  sheenRoughness: 0.45,
  sheenColor: new THREE.Color("#5e6bff"),
});

export const velvetPlum = physical("velvetPlum", {
  color: "#2a183f",
  roughness: 0.92,
  metalness: 0,
  sheen: 0.85,
  sheenRoughness: 0.45,
  sheenColor: new THREE.Color("#b270ff"),
});

export const velvetObsidian = physical("velvetObsidian", {
  color: "#13141f",
  roughness: 0.92,
  metalness: 0,
  sheen: 0.85,
  sheenRoughness: 0.45,
  sheenColor: new THREE.Color("#454b75"),
});

export const velvetEmerald = physical("velvetEmerald", {
  color: "#0f2e26",
  roughness: 0.92,
  metalness: 0,
  sheen: 0.85,
  sheenRoughness: 0.45,
  sheenColor: new THREE.Color("#14F195"),
});

export const rubberGym = new THREE.MeshStandardMaterial({
  color: "#090a10",
  roughness: 0.86,
  metalness: 0.04,
  envMapIntensity: 0.35,
});

/** Cached HDR neon material with toneMapped: false for selective bloom */
export function neonMat(
  hex: string,
  intensity = 2.2,
): THREE.MeshStandardMaterial {
  const key = `${hex.toLowerCase()}:${intensity}`;
  const hit = NEON_CACHE.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.1,
    toneMapped: false,
  });
  NEON_CACHE.set(key, m);
  return m;
}

export const neonCobalt = neonMat("#3c3cfa", 2.3);
export const neonPeriwinkle = neonMat("#8b93ff", 1.9);
export const neonViolet = neonMat("#9945FF", 2.2);
export const neonEmerald = neonMat("#14F195", 2.2);
export const neonGold = neonMat("#FFD166", 2.0);
export const neonCrimson = neonMat("#FF4D6D", 2.1);

/** Emissive helpers re-exported for convenience (toneMapped: false for bloom) */
export const emitWarm = (intensity = 2.0) => neonMat("#ffd4a0", intensity);
export const emitYellow = (intensity = 2.0) => glowMat("#ffd000", intensity);
export const emitGreen = (intensity = 2.8) => neonMat("#2dff6a", intensity);
export const emitAccent = (hex: string, intensity = 1.4) =>
  neonMat(hex, intensity);

/** Soft white architectural wash */
export const emitWash = (intensity = 0.55) => glowMat("#dce2f8", intensity);
