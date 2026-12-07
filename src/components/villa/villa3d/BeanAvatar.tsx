"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { CHARACTER_LOGOS, characterLogoSrc } from "@/data/logos";
import type { Character } from "@/lib/types";

export type BeanMotion = "idle" | "walk" | "fight" | "talk";

function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function isNearWhite(hex: string) {
  const c = hex.replace("#", "");
  if (c.length < 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r + g + b) / 3 > 220;
}

function preferReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* —— Shared geometries (one buffer set for all beans) —— */
const GEO = {
  torso: new THREE.SphereGeometry(0.36, 36, 32),
  belly: new THREE.SphereGeometry(0.3, 28, 24),
  cheek: new THREE.SphereGeometry(0.055, 14, 12),
  faceRim: new THREE.RingGeometry(0.168, 0.2, 40),
  facePlate: new THREE.CircleGeometry(0.165, 40),
  faceLogo: new THREE.CircleGeometry(0.148, 40),
  arm: new THREE.CapsuleGeometry(0.034, 0.2, 6, 12),
  leg: new THREE.CapsuleGeometry(0.036, 0.13, 6, 12),
  hand: new THREE.SphereGeometry(0.05, 14, 12),
  foot: new THREE.SphereGeometry(0.052, 14, 12),
  ear: new THREE.SphereGeometry(0.07, 14, 12),
  horn: new THREE.ConeGeometry(0.048, 0.14, 8),
  crown: new THREE.TorusGeometry(0.13, 0.016, 8, 24),
  shadeLens: new THREE.SphereGeometry(0.048, 12, 10),
  shadeBridge: new THREE.BoxGeometry(0.08, 0.02, 0.02),
  shadow: new THREE.CircleGeometry(0.2, 28),
  blush: new THREE.SphereGeometry(0.038, 12, 10),
};

const _wp = new THREE.Vector3();

const BODY_MATS = new Map<string, THREE.MeshStandardMaterial>();
const ACCENT_MATS = new Map<string, THREE.MeshStandardMaterial>();

function bodyMaterial(color: string) {
  const key = color.toLowerCase();
  let m = BODY_MATS.get(key);
  if (m) return m;
  const bright = isNearWhite(color);
  m = new THREE.MeshStandardMaterial({
    color,
    roughness: bright ? 0.48 : 0.58,
    metalness: 0.02,
    emissive: color,
    emissiveIntensity: bright ? 0.08 : 0.035,
    envMapIntensity: 0.85,
  });
  BODY_MATS.set(key, m);
  return m;
}

function accentMaterial(color: string, metal = false) {
  const key = `${color.toLowerCase()}:${metal ? "m" : "p"}`;
  let m = ACCENT_MATS.get(key);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({
    color,
    roughness: metal ? 0.28 : 0.5,
    metalness: metal ? 0.55 : 0.05,
    emissive: metal ? color : "#000000",
    emissiveIntensity: metal ? 0.18 : 0,
    envMapIntensity: 0.9,
  });
  ACCENT_MATS.set(key, m);
  return m;
}

const LIMB_MAT = new THREE.MeshStandardMaterial({
  color: "#fff4ea",
  roughness: 0.62,
  metalness: 0.02,
  envMapIntensity: 0.7,
});

const FACE_RIM_MAT = new THREE.MeshStandardMaterial({
  color: "#ffffff",
  roughness: 0.42,
  metalness: 0.04,
  envMapIntensity: 0.6,
});

const FACE_PLATE_MAT = new THREE.MeshStandardMaterial({
  color: "#f7f4ef",
  roughness: 0.55,
  metalness: 0.02,
});

const BLUSH_MAT = new THREE.MeshStandardMaterial({
  color: "#ff8fb3",
  roughness: 0.7,
  metalness: 0,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
});

const SHADE_MAT = new THREE.MeshStandardMaterial({
  color: "#1a1a1e",
  roughness: 0.25,
  metalness: 0.35,
});

const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: "#000000",
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
});

type AccKind =
  | "none"
  | "dogeEars"
  | "catEars"
  | "horns"
  | "shades"
  | "crown"
  | "tuft"
  | "halo";

function accessoryFor(id: string): AccKind {
  switch (id) {
    case "doge":
      return "dogeEars";
    case "popcat":
    case "neiro":
      return "catEars";
    case "floki":
      return "horns";
    case "mog":
      return "shades";
    case "spx":
      return "crown";
    case "bonk":
      return "tuft";
    case "brett":
      return "halo";
    default:
      return "none";
  }
}

function IdentityAccessories({
  kind,
  accent,
}: {
  kind: AccKind;
  accent: string;
}) {
  const gold = useMemo(() => accentMaterial("#e8c76a", true), []);
  const earMat = useMemo(() => accentMaterial(accent), [accent]);
  const soft = LIMB_MAT;

  if (kind === "dogeEars") {
    return (
      <group position={[0, 0.92, 0]}>
        <mesh
          geometry={GEO.ear}
          position={[-0.16, 0.02, 0]}
          rotation={[0.15, 0, 0.45]}
          scale={[0.85, 1.15, 0.55]}
          material={soft}
          castShadow
        />
        <mesh
          geometry={GEO.ear}
          position={[0.16, 0.02, 0]}
          rotation={[0.15, 0, -0.45]}
          scale={[0.85, 1.15, 0.55]}
          material={soft}
          castShadow
        />
      </group>
    );
  }
  if (kind === "catEars") {
    return (
      <group position={[0, 0.9, 0]}>
        <mesh
          geometry={GEO.horn}
          position={[-0.14, 0.04, 0]}
          rotation={[0.1, 0, 0.35]}
          material={earMat}
          castShadow
        />
        <mesh
          geometry={GEO.horn}
          position={[0.14, 0.04, 0]}
          rotation={[0.1, 0, -0.35]}
          material={earMat}
          castShadow
        />
      </group>
    );
  }
  if (kind === "horns") {
    return (
      <group position={[0, 0.9, 0]}>
        <mesh
          geometry={GEO.horn}
          position={[-0.13, 0.06, 0]}
          rotation={[0.05, 0, 0.4]}
          material={gold}
          castShadow
        />
        <mesh
          geometry={GEO.horn}
          position={[0.13, 0.06, 0]}
          rotation={[0.05, 0, -0.4]}
          material={gold}
          castShadow
        />
      </group>
    );
  }
  if (kind === "shades") {
    return (
      <group position={[0, 0.58, 0.3]}>
        <mesh
          geometry={GEO.shadeLens}
          position={[-0.07, 0, 0]}
          scale={[1, 0.7, 0.45]}
          material={SHADE_MAT}
        />
        <mesh
          geometry={GEO.shadeLens}
          position={[0.07, 0, 0]}
          scale={[1, 0.7, 0.45]}
          material={SHADE_MAT}
        />
        <mesh geometry={GEO.shadeBridge} material={SHADE_MAT} />
      </group>
    );
  }
  if (kind === "crown") {
    return (
      <mesh
        geometry={GEO.crown}
        position={[0, 0.96, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={gold}
        castShadow
      />
    );
  }
  if (kind === "tuft") {
    return (
      <mesh
        geometry={GEO.ear}
        position={[0, 0.98, 0]}
        scale={[0.55, 0.85, 0.55]}
        material={earMat}
        castShadow
      />
    );
  }
  if (kind === "halo") {
    return (
      <mesh
        geometry={GEO.crown}
        position={[0, 1.02, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.85}
        material={gold}
      />
    );
  }
  return null;
}

/**
 * Premium stylized meme-bean — refined silhouette, PBR materials,
 * identity accessories, idle/walk/fight motion.
 */
export function BeanAvatar({
  character,
  walkRef,
  motionRef,
  facingYawRef,
}: {
  character: Character;
  /** @deprecated prefer motionRef */
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
}) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);

  const logoSrc =
    characterLogoSrc(character.id) ?? CHARACTER_LOGOS.doge ?? "/logos/doge.png";
  const texture = useTexture(logoSrc);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;

  const logoMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.55,
      metalness: 0.02,
      transparent: true,
      depthWrite: false,
      envMapIntensity: 0.35,
    });
    return m;
  }, [texture]);

  const bodyMat = useMemo(
    () => bodyMaterial(character.color),
    [character.color],
  );
  const phase = useMemo(() => (hashId(character.id) % 100) / 15, [character.id]);
  const acc = useMemo(() => accessoryFor(character.id), [character.id]);
  const reduced = useMemo(() => preferReducedMotion(), []);

  useFrame(({ camera, clock }) => {
    const g = root.current;
    if (!g) return;

    const motion: BeanMotion =
      motionRef?.current ??
      (walkRef?.current ? "walk" : "idle");

    g.getWorldPosition(_wp);
    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );

    const moving = motion === "walk" || motion === "fight";
    const faceYaw = facingYawRef?.current;
    const targetYaw =
      moving && typeof faceYaw === "number" ? faceYaw : camYaw;

    // Shortest-path yaw blend
    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.22 : 0.1);

    // Face plate keeps a soft bias toward the camera for logo readability
    if (face.current) {
      let fdy = camYaw - g.rotation.y;
      while (fdy > Math.PI) fdy -= Math.PI * 2;
      while (fdy < -Math.PI) fdy += Math.PI * 2;
      const localY = THREE.MathUtils.clamp(fdy * 0.35, -0.45, 0.45);
      face.current.rotation.y += (localY - face.current.rotation.y) * 0.12;
    }

    const damp = reduced ? 0.25 : 1;
    const t = clock.elapsedTime;
    const breathe = Math.sin(t * 2.2 + phase) * 0.012 * damp;

    if (torso.current) {
      const lean =
        motion === "walk"
          ? 0.06 * damp
          : motion === "fight"
            ? 0.1 * damp
            : motion === "talk"
              ? Math.sin(t * 3 + phase) * 0.03 * damp
              : Math.sin(t * 1.6 + phase) * 0.015 * damp;
      torso.current.rotation.x += (lean - torso.current.rotation.x) * 0.15;
      const sy = 1 + breathe;
      torso.current.scale.set(1 - breathe * 0.35, sy, 1 - breathe * 0.25);
    }

    const speed =
      motion === "fight" ? 12 : motion === "walk" ? 9.5 : motion === "talk" ? 4 : 2.6;
    const amp =
      motion === "fight"
        ? 0.72 * damp
        : motion === "walk"
          ? 0.52 * damp
          : motion === "talk"
            ? 0.12 * damp
            : 0.06 * damp;
    const swing = Math.sin(t * speed + phase) * amp;
    const punch =
      motion === "fight" ? Math.max(0, Math.sin(t * speed + phase)) * 0.35 * damp : 0;

    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (armL.current) {
      armL.current.rotation.x = -swing * 0.85 - punch;
      armL.current.rotation.z = 0.15;
    }
    if (armR.current) {
      armR.current.rotation.x = swing * 0.85 - punch * 0.4;
      armR.current.rotation.z = -0.15;
    }
  });

  return (
    <group ref={root} scale={0.76}>
      <group ref={torso}>
        {/* Soft egg torso — taller silhouette */}
        <mesh
          geometry={GEO.torso}
          position={[0, 0.52, 0]}
          scale={[0.92, 1.22, 0.82]}
          material={bodyMat}
          castShadow
        />
        {/* Belly volume for intentional contour */}
        <mesh
          geometry={GEO.belly}
          position={[0, 0.38, 0.04]}
          scale={[1.05, 0.85, 0.95]}
          material={bodyMat}
          castShadow
        />
        {/* Cheek volumes — face pocket */}
        <mesh
          geometry={GEO.cheek}
          position={[-0.2, 0.58, 0.22]}
          material={bodyMat}
          castShadow
        />
        <mesh
          geometry={GEO.cheek}
          position={[0.2, 0.58, 0.22]}
          material={bodyMat}
          castShadow
        />

        {/* Face mount */}
        <group ref={face} position={[0, 0.58, 0.3]} rotation={[-0.08, 0, 0]}>
          <mesh geometry={GEO.faceRim} material={FACE_RIM_MAT} />
          <mesh
            geometry={GEO.facePlate}
            position={[0, 0, 0.004]}
            material={FACE_PLATE_MAT}
          />
          <mesh
            geometry={GEO.faceLogo}
            position={[0, 0, 0.01]}
            material={logoMat}
          />
          <mesh
            geometry={GEO.blush}
            position={[-0.12, -0.1, 0.04]}
            material={BLUSH_MAT}
          />
          <mesh
            geometry={GEO.blush}
            position={[0.12, -0.1, 0.04]}
            material={BLUSH_MAT}
          />
        </group>

        <IdentityAccessories kind={acc} accent={character.accent} />

        {/* Arms */}
        <group ref={armL} position={[-0.34, 0.5, 0]}>
          <mesh
            geometry={GEO.arm}
            rotation={[0, 0, 0.85]}
            position={[-0.11, -0.08, 0]}
            material={LIMB_MAT}
            castShadow
          />
          <mesh
            geometry={GEO.hand}
            position={[-0.26, -0.2, 0.02]}
            material={LIMB_MAT}
            castShadow
          />
        </group>
        <group ref={armR} position={[0.34, 0.5, 0]}>
          <mesh
            geometry={GEO.arm}
            rotation={[0, 0, -0.85]}
            position={[0.11, -0.08, 0]}
            material={LIMB_MAT}
            castShadow
          />
          <mesh
            geometry={GEO.hand}
            position={[0.26, -0.2, 0.02]}
            material={LIMB_MAT}
            castShadow
          />
        </group>
      </group>

      {/* Legs */}
      <group ref={legL} position={[-0.11, 0.16, 0]}>
        <mesh
          geometry={GEO.leg}
          position={[0, -0.07, 0]}
          material={LIMB_MAT}
          castShadow
        />
        <mesh
          geometry={GEO.foot}
          position={[0, -0.17, 0.03]}
          scale={[1.05, 0.7, 1.25]}
          material={LIMB_MAT}
          castShadow
        />
      </group>
      <group ref={legR} position={[0.11, 0.16, 0]}>
        <mesh
          geometry={GEO.leg}
          position={[0, -0.07, 0]}
          material={LIMB_MAT}
          castShadow
        />
        <mesh
          geometry={GEO.foot}
          position={[0, -0.17, 0.03]}
          scale={[1.05, 0.7, 1.25]}
          material={LIMB_MAT}
          castShadow
        />
      </group>

      {/* Contact blob */}
      <mesh
        geometry={GEO.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.003, 0]}
        material={SHADOW_MAT}
      />
    </group>
  );
}

export function preloadBeanLogos() {
  const urls = Object.keys(CHARACTER_LOGOS).map(
    (id) => characterLogoSrc(id) ?? CHARACTER_LOGOS[id],
  );
  useTexture.preload(urls.filter(Boolean) as string[]);
}
