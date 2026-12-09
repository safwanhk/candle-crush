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

/* Shared buffers — one set for the whole cast */
const GEO = {
  torso: new THREE.BoxGeometry(0.46, 0.34, 0.28),
  hood: new THREE.BoxGeometry(0.5, 0.1, 0.3),
  neck: new THREE.CylinderGeometry(0.07, 0.09, 0.1, 10),
  coin: new THREE.CylinderGeometry(0.32, 0.32, 0.07, 28),
  face: new THREE.CircleGeometry(0.29, 28),
  arm: new THREE.CapsuleGeometry(0.045, 0.22, 4, 8),
  hand: new THREE.SphereGeometry(0.055, 10, 8),
  leg: new THREE.CapsuleGeometry(0.05, 0.2, 4, 8),
  foot: new THREE.BoxGeometry(0.12, 0.06, 0.18),
  antenna: new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6),
  ear: new THREE.SphereGeometry(0.07, 10, 8),
  horn: new THREE.ConeGeometry(0.048, 0.14, 6),
  crown: new THREE.TorusGeometry(0.13, 0.016, 6, 16),
  shadeLens: new THREE.SphereGeometry(0.048, 10, 8),
  shadeBridge: new THREE.BoxGeometry(0.08, 0.02, 0.02),
  shadow: new THREE.CircleGeometry(0.22, 16),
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
    roughness: bright ? 0.55 : 0.65,
    metalness: 0.02,
    emissive: color,
    emissiveIntensity: bright ? 0.06 : 0.03,
    envMapIntensity: 0.35,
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
    roughness: metal ? 0.32 : 0.55,
    metalness: metal ? 0.45 : 0.04,
    emissive: metal ? color : "#000000",
    emissiveIntensity: metal ? 0.12 : 0,
    envMapIntensity: 0.4,
  });
  ACCENT_MATS.set(key, m);
  return m;
}

const LIMB_MAT = new THREE.MeshStandardMaterial({
  color: "#fff4ea",
  roughness: 0.7,
  metalness: 0.02,
  envMapIntensity: 0.3,
});

const SHADE_MAT = new THREE.MeshStandardMaterial({
  color: "#111118",
  roughness: 0.35,
  metalness: 0.4,
});

const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: "#050508",
  transparent: true,
  opacity: 0.32,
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
    case "shib":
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
  const earMat = useMemo(() => accentMaterial(accent), [accent]);
  const gold = useMemo(() => accentMaterial("#f0b45a", true), []);

  if (kind === "dogeEars") {
    return (
      <group position={[0, 1.22, 0]}>
        <mesh
          geometry={GEO.ear}
          position={[-0.16, 0.06, 0]}
          scale={[1, 1.25, 0.7]}
          material={earMat}
        />
        <mesh
          geometry={GEO.ear}
          position={[0.16, 0.06, 0]}
          scale={[1, 1.25, 0.7]}
          material={earMat}
        />
      </group>
    );
  }
  if (kind === "catEars") {
    return (
      <group position={[0, 1.2, 0]}>
        <mesh
          geometry={GEO.horn}
          position={[-0.14, 0.04, 0]}
          rotation={[0.1, 0, 0.35]}
          material={earMat}
        />
        <mesh
          geometry={GEO.horn}
          position={[0.14, 0.04, 0]}
          rotation={[0.1, 0, -0.35]}
          material={earMat}
        />
      </group>
    );
  }
  if (kind === "horns") {
    return (
      <group position={[0, 1.2, 0]}>
        <mesh
          geometry={GEO.horn}
          position={[-0.13, 0.06, 0]}
          rotation={[0.05, 0, 0.4]}
          material={gold}
        />
        <mesh
          geometry={GEO.horn}
          position={[0.13, 0.06, 0]}
          rotation={[0.05, 0, -0.4]}
          material={gold}
        />
      </group>
    );
  }
  if (kind === "shades") {
    return (
      <group position={[0, 1.02, 0.2]}>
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
        position={[0, 1.32, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={gold}
      />
    );
  }
  if (kind === "tuft") {
    return (
      <mesh
        geometry={GEO.ear}
        position={[0, 1.3, 0]}
        scale={[0.55, 0.85, 0.55]}
        material={earMat}
      />
    );
  }
  if (kind === "halo") {
    return (
      <mesh
        geometry={GEO.crown}
        position={[0, 1.38, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={0.85}
        material={gold}
      />
    );
  }
  return null;
}

/**
 * Upright coin-head mascot. The logo is the head. Feet plant at y = 0.
 * Root only yaws — never tips onto its side.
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
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const logoMat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: true,
      toneMapped: false,
    });
  }, [texture]);

  const bodyMat = useMemo(
    () => bodyMaterial(character.color),
    [character.color],
  );
  const rimMat = useMemo(
    () => accentMaterial(character.color, true),
    [character.color],
  );
  const phase = useMemo(() => (hashId(character.id) % 100) / 15, [character.id]);
  const acc = useMemo(() => accessoryFor(character.id), [character.id]);
  const reduced = useMemo(() => preferReducedMotion(), []);

  useFrame(({ camera, clock }) => {
    const g = root.current;
    if (!g) return;

    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");

    g.getWorldPosition(_wp);
    const camDist = camera.position.distanceTo(_wp);
    // Far cast: yaw only — skip limb animation
    if (camDist > 42 && motion === "idle") {
      const camYaw = Math.atan2(
        camera.position.x - _wp.x,
        camera.position.z - _wp.z,
      );
      let dy = camYaw - g.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * 0.08;
      return;
    }

    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );

    const moving = motion === "walk" || motion === "fight";
    const faceYaw = facingYawRef?.current;
    const targetYaw =
      moving && typeof faceYaw === "number" ? faceYaw : camYaw;

    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.55 : 0.16);

    if (face.current) {
      let fdy = camYaw - g.rotation.y;
      while (fdy > Math.PI) fdy -= Math.PI * 2;
      while (fdy < -Math.PI) fdy += Math.PI * 2;
      const localY = THREE.MathUtils.clamp(fdy * 0.35, -0.45, 0.45);
      face.current.rotation.y += (localY - face.current.rotation.y) * 0.12;
    }

    const damp = reduced ? 0.25 : 1;
    const t = clock.elapsedTime;
    const breathe = Math.sin(t * 2.1 + phase) * 0.012 * damp;

    if (torso.current) {
      const lean =
        motion === "walk"
          ? 0.08 * damp
          : motion === "fight"
            ? 0.12 * damp
            : motion === "talk"
              ? 0.04 * damp
              : 0.02 * damp;
      torso.current.rotation.x += (lean - torso.current.rotation.x) * 0.18;
      torso.current.position.y = breathe;
    }

    const speed =
      motion === "fight"
        ? 11
        : motion === "walk"
          ? 8.5
          : motion === "talk"
            ? 3.2
            : 1.8;
    const amp =
      motion === "fight"
        ? 0.85 * damp
        : motion === "walk"
          ? 0.62 * damp
          : motion === "talk"
            ? 0.22 * damp
            : 0.06 * damp;
    const swing = Math.sin(t * speed + phase) * amp;
    const punch =
      motion === "fight"
        ? Math.max(0, Math.sin(t * speed + phase)) * 0.7 * damp
        : 0;

    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (armL.current) {
      armL.current.rotation.x = -swing * 0.75 - punch;
      armL.current.rotation.z = 0.08;
    }
    if (armR.current) {
      armR.current.rotation.x =
        swing * 0.75 + (motion === "talk" ? 0.35 * damp : 0);
      armR.current.rotation.z = -0.08;
    }
  });

  return (
    <group ref={root}>
      <group ref={torso}>
        <mesh geometry={GEO.torso} position={[0, 0.58, 0]} material={bodyMat} />
        <mesh geometry={GEO.hood} position={[0, 0.74, 0.02]} material={bodyMat} />
        <mesh geometry={GEO.neck} position={[0, 0.84, 0]} material={LIMB_MAT} />

        <group ref={face} position={[0, 1.05, 0]}>
          <mesh
            geometry={GEO.coin}
            rotation={[Math.PI / 2, 0, 0]}
            material={rimMat}
          />
          <mesh geometry={GEO.face} position={[0, 0, 0.04]} material={logoMat} />
          <mesh
            geometry={GEO.face}
            position={[0, 0, -0.04]}
            rotation={[0, Math.PI, 0]}
            material={bodyMat}
          />
        </group>

        <IdentityAccessories kind={acc} accent={character.accent} />
        {acc === "none" ? (
          <mesh geometry={GEO.antenna} position={[0, 1.4, 0]} material={rimMat} />
        ) : null}

        <group ref={armL} position={[-0.28, 0.7, 0]}>
          <mesh geometry={GEO.arm} position={[0, -0.16, 0]} material={LIMB_MAT} />
          <mesh geometry={GEO.hand} position={[0, -0.32, 0.02]} material={LIMB_MAT} />
        </group>
        <group ref={armR} position={[0.28, 0.7, 0]}>
          <mesh geometry={GEO.arm} position={[0, -0.16, 0]} material={LIMB_MAT} />
          <mesh geometry={GEO.hand} position={[0, -0.32, 0.02]} material={LIMB_MAT} />
        </group>
      </group>

      <group ref={legL} position={[-0.12, 0.42, 0]}>
        <mesh geometry={GEO.leg} position={[0, -0.16, 0]} material={LIMB_MAT} />
        <mesh geometry={GEO.foot} position={[0, -0.36, 0.05]} material={rimMat} />
      </group>
      <group ref={legR} position={[0.12, 0.42, 0]}>
        <mesh geometry={GEO.leg} position={[0, -0.16, 0]} material={LIMB_MAT} />
        <mesh geometry={GEO.foot} position={[0, -0.36, 0.05]} material={rimMat} />
      </group>

      <mesh
        geometry={GEO.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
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
