"use client";

import * as THREE from "three";

const TEX_CACHE = new Map<string, THREE.CanvasTexture>();

function canvasTex(
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, W: number, H: number) => void,
  repeatX = 1,
  repeatY = 1,
) {
  const hit = TEX_CACHE.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  paint(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  TEX_CACHE.set(key, t);
  return t;
}

export function planks(hex = "#6d6256", seed = 11) {
  return canvasTex(
    `planks:${hex}:${seed}`,
    256,
    256,
    (g, W, H) => {
      g.fillStyle = hex;
      g.fillRect(0, 0, W, H);
      let a = seed >>> 0;
      const rnd = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const rows = 8;
      for (let r = 0; r < rows; r++) {
        const y = (r / rows) * H;
        g.fillStyle = `rgba(0,0,0,${0.08 + rnd() * 0.1})`;
        g.fillRect(0, y, W, H / rows - 1);
      }
    },
    2.4,
    1.6,
  );
}

export function carpetTex() {
  return canvasTex(
    "carpet",
    256,
    256,
    (g, W, H) => {
      g.fillStyle = "#1a0f2e";
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 18) {
        g.fillStyle = y % 36 === 0 ? "#ff3fa4" : "#6b4dff";
        g.fillRect(0, y, W, 4);
      }
    },
    4.4,
    3,
  );
}

export function stoneTex(hex = "#3d3935") {
  return canvasTex(
    `stone:${hex}`,
    256,
    256,
    (g, W, H) => {
      g.fillStyle = hex;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(255,255,255,${0.02 + (i % 5) * 0.01})`;
        g.fillRect((i * 37) % W, (i * 53) % H, 10, 8);
      }
    },
    3,
    2,
  );
}

/** Craggy cliff rock skin, layered strata + cracks */
export function cliffRockTex() {
  return canvasTex(
    "cliff-rock-v2",
    512,
    512,
    (g, W, H) => {
      g.fillStyle = "#6a7178";
      g.fillRect(0, 0, W, H);
      let a = 91 >>> 0;
      const rnd = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let y = 0; y < H; y += 7) {
        const shade = 88 + ((y / H) * 40) | 0;
        g.fillStyle = `rgb(${shade},${shade + 4},${shade + 8})`;
        g.fillRect(0, y, W, 5 + rnd() * 4);
        g.fillStyle = `rgba(40,44,48,${0.08 + rnd() * 0.12})`;
        g.fillRect(0, y + 3, W, 2);
      }
      for (let i = 0; i < 120; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        g.fillStyle = `rgba(${90 + rnd() * 50},${95 + rnd() * 40},${90 + rnd() * 35},${0.15 + rnd() * 0.25})`;
        g.beginPath();
        g.ellipse(x, y, 8 + rnd() * 28, 4 + rnd() * 14, rnd() * 2, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = "rgba(30,32,36,0.35)";
      g.lineWidth = 1.2;
      for (let i = 0; i < 28; i++) {
        g.beginPath();
        g.moveTo(rnd() * W, rnd() * H);
        g.lineTo(rnd() * W, rnd() * H);
        g.stroke();
      }
      // moss stains
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(70,120,55,${0.08 + rnd() * 0.14})`;
        g.beginPath();
        g.ellipse(rnd() * W, rnd() * H * 0.45, 6 + rnd() * 18, 4 + rnd() * 10, 0, 0, Math.PI * 2);
        g.fill();
      }
    },
    2.2,
    3.4,
  );
}

/** Lush meadow grass top */
export function grassMeadowTex() {
  return canvasTex(
    "grass-meadow-v2",
    512,
    512,
    (g, W, H) => {
      g.fillStyle = "#3f8f3a";
      g.fillRect(0, 0, W, H);
      let a = 44 >>> 0;
      const rnd = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let i = 0; i < 9000; i++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const tone = rnd();
        g.strokeStyle =
          tone > 0.66
            ? "rgba(120,190,70,0.55)"
            : tone > 0.33
              ? "rgba(45,110,40,0.5)"
              : "rgba(30,80,35,0.45)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 3, y - 3 - rnd() * 7);
        g.stroke();
      }
      for (let i = 0; i < 80; i++) {
        g.fillStyle = `rgba(70,140,50,${0.12 + rnd() * 0.18})`;
        g.beginPath();
        g.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 30, 8 + rnd() * 22, rnd(), 0, Math.PI * 2);
        g.fill();
      }
    },
    6,
    6,
  );
}

/** Soft grey checkered lounge floor, Singularity commons */
export function checkerTex(a = "#6e6e74", b = "#4a4a50") {
  return canvasTex(
    `checker:${a}:${b}`,
    64,
    64,
    (g, W, H) => {
      const n = 4;
      const s = W / n;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? a : b;
          g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
        }
      }
    },
    14,
    8,
  );
}

/** Speckled neon arcade carpet */
export function arcadeFloorTex() {
  return canvasTex(
    "arcade-floor",
    256,
    256,
    (g, W, H) => {
      g.fillStyle = "#1a0f28";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 180; i++) {
        const colors = ["#ff3fa4", "#9b5bff", "#2ee6ff", "#ffe14a", "#ff6bcb"];
        g.fillStyle = colors[i % colors.length];
        g.globalAlpha = 0.35 + (i % 5) * 0.08;
        g.fillRect((i * 47) % W, (i * 91) % H, 2 + (i % 3), 2);
      }
      g.globalAlpha = 1;
      for (let y = 0; y < H; y += 32) {
        g.fillStyle = "rgba(255,63,164,0.15)";
        g.fillRect(0, y, W, 2);
      }
    },
    3.2,
    2.4,
  );
}

export function grassTex() {
  return canvasTex(
    "grass",
    256,
    256,
    (g, W, H) => {
      g.fillStyle = "#17291b";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 400; i++) {
        g.fillStyle = i % 2 ? "#2a4f30" : "#1f3a24";
        g.fillRect((i * 47) % W, (i * 31) % H, 1.5, 3);
      }
    },
    3,
    2,
  );
}

export function nightSkyTex() {
  return canvasTex("nightSky", 256, 128, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#0a1230");
    gr.addColorStop(1, "#1b2350");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 80; k++) {
      g.fillStyle = `rgba(255,255,255,${0.35 + (k % 5) * 0.1})`;
      g.fillRect((k * 41) % W, (k * 27) % H, 1.2, 1.2);
    }
    g.fillStyle = "#f4f1e6";
    g.beginPath();
    g.arc(W * 0.78, H * 0.3, 14, 0, Math.PI * 2);
    g.fill();
  });
}

export function rugTex() {
  return canvasTex("rug", 512, 512, (g, W, H) => {
    const cx = W / 2;
    const cy = H / 2;
    const ring = (r: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    };
    ring(W / 2, "#2a2230");
    ring(W / 2 - 18, "#d8cdbd");
    ring(W / 2 - 34, "#3b2f45");
    ring(W / 2 - 120, "#c9b79c");
    ring(W / 2 - 132, "#4a3a55");
  });
}

export function windowsTex(seed = 7) {
  return canvasTex(`windows:${seed}`, 128, 256, (g, W, H) => {
    let a = seed >>> 0;
    const rnd = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    g.fillStyle = "#0b0d12";
    g.fillRect(0, 0, W, H);
    const cw = 14;
    const ch = 18;
    for (let y = 6; y < H - ch; y += ch + 8) {
      for (let x = 6; x < W - cw; x += cw + 8) {
        const on = rnd() < 0.34;
        g.fillStyle = on ? (rnd() < 0.7 ? "#ffcf8a" : "#cfe2ff") : "#141821";
        g.globalAlpha = on ? 0.7 : 1;
        g.fillRect(x, y, cw, ch);
      }
    }
    g.globalAlpha = 1;
  });
}

/** Black / cream tribal-geometric café rug */
export function tribalRugTex() {
  return canvasTex(
    "tribal-rug:v1",
    256,
    256,
    (g, W, H) => {
      g.fillStyle = "#f2eee6";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#121214";
      // Border bands
      g.fillRect(0, 0, W, 18);
      g.fillRect(0, H - 18, W, 18);
      g.fillRect(0, 0, 18, H);
      g.fillRect(W - 18, 0, 18, H);
      // Diamond lattice
      const step = 32;
      for (let y = 24; y < H - 24; y += step) {
        for (let x = 24; x < W - 24; x += step) {
          const cx = x + step / 2;
          const cy = y + step / 2;
          const r = 10;
          g.beginPath();
          g.moveTo(cx, cy - r);
          g.lineTo(cx + r, cy);
          g.lineTo(cx, cy + r);
          g.lineTo(cx - r, cy);
          g.closePath();
          g.fill();
          // Inner cream diamond
          g.fillStyle = "#f2eee6";
          g.beginPath();
          g.moveTo(cx, cy - r * 0.45);
          g.lineTo(cx + r * 0.45, cy);
          g.lineTo(cx, cy + r * 0.45);
          g.lineTo(cx - r * 0.45, cy);
          g.closePath();
          g.fill();
          g.fillStyle = "#121214";
        }
      }
      // Corner chevrons
      for (const [ox, oy, sx, sy] of [
        [28, 28, 1, 1],
        [W - 28, 28, -1, 1],
        [28, H - 28, 1, -1],
        [W - 28, H - 28, -1, -1],
      ] as const) {
        g.beginPath();
        g.moveTo(ox, oy);
        g.lineTo(ox + sx * 22, oy);
        g.lineTo(ox, oy + sy * 22);
        g.closePath();
        g.fill();
      }
    },
    1.6,
    1.2,
  );
}

export function brickTex(hex = "#6a4a38") {
  return canvasTex(
    `brick:v2:${hex}`,
    256,
    256,
    (g, W, H) => {
      let a = 41;
      const rnd = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      // Warm mortar that tracks the brick tint (avoid black walls)
      const hr = parseInt(hex.slice(1, 3), 16);
      const hg = parseInt(hex.slice(3, 5), 16);
      const hb = parseInt(hex.slice(5, 7), 16);
      const mr = Math.max(0, Math.min(255, Math.round(hr * 0.72)));
      const mg = Math.max(0, Math.min(255, Math.round(hg * 0.7)));
      const mb = Math.max(0, Math.min(255, Math.round(hb * 0.68)));
      g.fillStyle = `rgb(${mr},${mg},${mb})`;
      g.fillRect(0, 0, W, H);
      const rows = 10;
      const cols = 6;
      const bh = H / rows;
      const bw = W / cols;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? bw * 0.5 : 0;
        for (let c = -1; c < cols + 1; c++) {
          const shade = (rnd() - 0.5) * 40;
          const R = parseInt(hex.slice(1, 3), 16) + shade;
          const G = parseInt(hex.slice(3, 5), 16) + shade * 0.7;
          const B = parseInt(hex.slice(5, 7), 16) + shade * 0.5;
          g.fillStyle = `rgb(${Math.max(40, Math.min(180, R)) | 0},${Math.max(30, Math.min(140, G)) | 0},${Math.max(20, Math.min(120, B)) | 0})`;
          g.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, bh - 2);
        }
      }
    },
    4,
    3,
  );
}

export function snowTex() {
  return canvasTex(
    "snow",
    128,
    128,
    (g, W, H) => {
      g.fillStyle = "#eef4fa";
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = i % 3 ? "#ffffff" : "#d8e4f0";
        g.fillRect((i * 19) % W, (i * 29) % H, 3, 2);
      }
    },
    2,
    2,
  );
}

const MAT_CACHE = new Map<string, THREE.MeshStandardMaterial>();

export function mat(
  color: string,
  opts: THREE.MeshStandardMaterialParameters = {},
) {
  const key = `${color}|${opts.roughness ?? 0.78}|${opts.metalness ?? 0}|${opts.map ? "m" : ""}`;
  if (!opts.map && !opts.emissiveMap) {
    const hit = MAT_CACHE.get(key);
    if (hit) return hit;
  }
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0,
    envMapIntensity: 0.85,
    ...opts,
  });
  if (!opts.map && !opts.emissiveMap) MAT_CACHE.set(key, m);
  return m;
}

export function glowMat(color: string, intensity = 1.6) {
  const key = `glow:${color}:${intensity}`;
  const hit = MAT_CACHE.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({
    color: "#000000",
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.5,
    envMapIntensity: 0.1,
  });
  MAT_CACHE.set(key, m);
  return m;
}
