"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, type MutableRefObject } from "react";
import * as THREE from "three";
import {
  CastFigure,
  hashId,
} from "@/components/villa/villa3d/characters/castFigure";
import { useWorld } from "@/context/WorldContext";
import { CHARACTER_LOGOS } from "@/data/logos";
import type { Character } from "@/lib/types";

const TEX_CACHE = new Map<string, THREE.Texture>();
const CACHE_TAG = "coin-face-v5";

/**
 * Bake a razor-sharp planar circular meme-coin face texture (zero UV distortion):
 * crisp 512x512 circular dial, logo scaled to 90% with clean contrast and no dark vignette.
 */
function loadRoundLogo(src: string): Promise<THREE.Texture> {
  if (typeof document === "undefined" || typeof Image === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  const key = `${CACHE_TAG}:${src}`;
  const hit = TEX_CACHE.get(key);
  if (hit) return Promise.resolve(hit);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tmp = document.createElement("canvas");
      tmp.width = img.naturalWidth || img.width;
      tmp.height = img.naturalHeight || img.height;
      const tctx = tmp.getContext("2d", { willReadFrequently: true });
      if (!tctx) {
        reject(new Error("no 2d"));
        return;
      }
      tctx.drawImage(img, 0, 0);
      const { data, width: w, height: h } = tctx.getImageData(
        0,
        0,
        tmp.width,
        tmp.height,
      );

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      let found = false;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (data[i + 3] > 20 && lum > 16) {
            found = true;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (!found) {
        minX = 0;
        minY = 0;
        maxX = w - 1;
        maxY = h - 1;
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const size = 512;
      const half = size / 2;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("no 2d out"));
        return;
      }

      // Clean bright-slate dial backing so transparent logos pop with zero murky center
      const bg = ctx.createRadialGradient(
        half,
        half * 0.9,
        size * 0.05,
        half,
        half,
        half,
      );
      bg.addColorStop(0, "#232842");
      bg.addColorStop(0.78, "#15192c");
      bg.addColorStop(1, "#0d101e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Clip inside circular face dial and draw crisp 90%-scale meme coin artwork
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, size * 0.485, 0, Math.PI * 2);
      ctx.clip();

      const maxDraw = size * 0.9;
      const scale = Math.min(maxDraw / bw, maxDraw / bh);
      const dw = bw * scale;
      const dh = bh * scale;
      ctx.drawImage(
        tmp,
        minX,
        minY,
        bw,
        bh,
        (size - dw) / 2,
        (size - dh) / 2,
        dw,
        dh,
      );
      ctx.restore();

      // Subtle crisp champagne-gold outer watch-dial hairline
      ctx.beginPath();
      ctx.arc(half, half, size * 0.486, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(230, 195, 122, 0.75)";
      ctx.lineWidth = size * 0.01;
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      TEX_CACHE.set(key, tex);
      resolve(tex);
    };
    img.onerror = () => reject(new Error("logo load " + src));
    img.src = src;
  });
}

/**
 * Coin-headed cast member: the meme-coin face on a human-proportioned,
 * skinned body. Movement lives in castMotion, shape in castRig.
 *
 * In the villa the parent drives the figure through `figureRef`, so body and
 * feet always move in the same frame. In `showcase` it idles on its own.
 */
export function LogoBall({
  character,
  figureRef,
  showcase = false,
}: {
  character: Character;
  figureRef?: MutableRefObject<CastFigure | null>;
  showcase?: boolean;
}) {
  const { openCharacter } = useWorld();
  const accentHex = character.color || "#8b93ff";
  const logoSrc = CHARACTER_LOGOS[character.id] ?? "/logos/doge.png";

  const figure = useMemo(
    () => new CastFigure(hashId(character.id), accentHex),
    [character.id, accentHex],
  );

  useEffect(() => {
    if (figureRef) figureRef.current = figure;
    return () => {
      if (figureRef?.current === figure) figureRef.current = null;
      figure.dispose();
    };
  }, [figure, figureRef]);

  useEffect(() => {
    let alive = true;
    loadRoundLogo(logoSrc)
      .then((tex) => {
        if (alive) figure.setFace(tex);
      })
      .catch((err) => {
        console.warn("[LogoBall] fail", logoSrc, err);
      });
    return () => {
      alive = false;
    };
  }, [figure, logoSrc]);

  useFrame((_, dt) => {
    if (showcase) {
      figure.update(
        { x: 0, z: 0, yaw: 0, activity: "idle" },
        Math.min(dt, 0.05),
      );
    }
  });

  return (
    <primitive
      object={figure.group}
      onClick={(e: { stopPropagation: () => void }) => {
        if (showcase) return;
        e.stopPropagation();
        openCharacter(character.id);
      }}
    />
  );
}

export function preloadLogoBalls() {
  if (typeof window === "undefined") return;
  for (const src of Object.values(CHARACTER_LOGOS)) {
    void loadRoundLogo(src);
  }
}
