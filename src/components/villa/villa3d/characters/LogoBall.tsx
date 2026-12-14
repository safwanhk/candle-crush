"use client";

import { useFrame } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import { CHARACTER_LOGOS } from "@/data/logos";
import type { Character } from "@/lib/types";
import { useWorld } from "@/context/WorldContext";

/** Compact medium size — same for every cast member */
const BALL_R = 0.48;
const _wp = new THREE.Vector3();
const TEX_CACHE = new Map<string, THREE.Texture>();
const CACHE_TAG = "wrap-360-v2";

/**
 * Bake a round coin texture that can wrap a full sphere:
 * square canvas, circular artwork, soft edge, no black corners.
 */
function loadRoundLogo(src: string): Promise<THREE.Texture> {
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

      let minX = w,
        minY = h,
        maxX = 0,
        maxY = 0;
      let found = false;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (data[i + 3] > 20 && lum > 18) {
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
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("no 2d out"));
        return;
      }

      // Full-bleed logo for sphere UV — wraps 360° around the ball
      const scale = Math.max(size / bw, size / bh) * 1.08;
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

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(1, 1);
      tex.needsUpdate = true;
      TEX_CACHE.set(key, tex);
      resolve(tex);
    };
    img.onerror = () => reject(new Error("logo load " + src));
    img.src = src;
  });
}

const GEO = {
  // Default sphere UVs wrap U around the full 360° longitude
  ball: new THREE.SphereGeometry(BALL_R, 64, 48),
  shadow: new THREE.CircleGeometry(BALL_R * 0.85, 28),
};

const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: "#020204",
  transparent: true,
  opacity: 0.48,
  depthWrite: false,
});

function hashPhase(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(h) % 100) / 15;
}

/**
 * Medium ball with coin logo wrapped 360° around the sphere.
 */
export function LogoBall({
  character,
  walkRef,
  motionRef,
  facingYawRef,
}: {
  character: Character;
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
}) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const { openCharacter } = useWorld();
  const phase = useMemo(() => hashPhase(character.id), [character.id]);
  const logoSrc = CHARACTER_LOGOS[character.id] ?? "/logos/doge.png";
  const [texture, setTexture] = useState<THREE.Texture | null>(
    () => TEX_CACHE.get(`${CACHE_TAG}:${logoSrc}`) ?? null,
  );

  useEffect(() => {
    let alive = true;
    loadRoundLogo(logoSrc)
      .then((tex) => {
        if (alive) setTexture(tex);
      })
      .catch((err) => console.warn("[LogoBall] fail", logoSrc, err));
    return () => {
      alive = false;
    };
  }, [logoSrc]);

  const ballMat = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      map: texture,
      color: texture ? "#ffffff" : character.color || "#e8e4dc",
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      sheen: 0.3,
      sheenColor: new THREE.Color("#ffffff"),
      envMapIntensity: 1.3,
    });
  }, [texture, character.color]);

  useFrame(({ camera, clock }, dt) => {
    const g = root.current;
    const b = body.current;
    if (!g || !b) return;

    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");
    const moving = motion === "walk" || motion === "fight";
    const t = clock.elapsedTime + phase;

    g.getWorldPosition(_wp);
    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );
    const faceYaw = facingYawRef?.current;
    const targetYaw =
      moving && typeof faceYaw === "number" ? faceYaw : camYaw;

    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.5 : 0.12);

    // Slow spin so the 360° wrap is obvious
    if (!moving) {
      b.rotation.y += dt * 0.55;
    }

    // Hover above the floor — floats through furniture instead of clipping
    const hover = 0.28 + Math.sin(t * 1.65 + phase) * 0.07;
    if (moving) {
      const bounce = Math.abs(Math.sin(t * 8.4)) * 0.1;
      b.position.y = BALL_R + hover + bounce;
      b.rotation.x = Math.sin(t * 8.4) * 0.28;
      b.rotation.z = Math.sin(t * 4.2) * 0.07;
    } else {
      const targetY = BALL_R + hover;
      b.position.y = THREE.MathUtils.damp(b.position.y, targetY, 7, dt);
      b.rotation.x = THREE.MathUtils.damp(b.rotation.x, 0, 6, dt);
      b.rotation.z = THREE.MathUtils.damp(
        b.rotation.z,
        Math.sin(t * 0.7) * 0.04,
        4,
        dt,
      );
    }
  });

  return (
    <group ref={root}>
      <group
        ref={body}
        position={[0, BALL_R, 0]}
        onClick={(e) => {
          e.stopPropagation();
          openCharacter(character.id);
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <mesh geometry={GEO.ball} material={ballMat} castShadow receiveShadow />
      </group>
      <mesh
        geometry={GEO.shadow}
        material={SHADOW_MAT}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
      />
    </group>
  );
}

export function preloadLogoBalls() {
  for (const src of Object.values(CHARACTER_LOGOS)) {
    void loadRoundLogo(src);
  }
}
