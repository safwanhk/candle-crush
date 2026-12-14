"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import type { Character } from "@/lib/types";

const HEIGHT = 2.24;
const _wp = new THREE.Vector3();

function prep(map: THREE.Texture) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return map;
}

function humanWalk(t: number, fight: boolean) {
  const o = t * (fight ? 11.4 : 8.7);
  const s = Math.sin(o);
  const s2 = Math.sin(o * 2);
  return {
    hipY: Math.abs(s2) * 0.055,
    hipRoll: s * 0.08,
    hipYaw: s * 0.12,
    pitch: 0.1 + Math.abs(s) * 0.04,
    lean: s * 0.06,
    arm: s * 0.55,
  };
}

/**
 * Cast figure from the vinyl lineup still. Front is the real toy photo;
 * a humanoid walk cycle drives hips / opposite-arm swing / weight shift
 * so they move through the villa like people — not sliding stickers.
 */
export function LineupHero({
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
  const front = prep(useTexture(`/cast/${character.id}.png`));
  const aspect = useMemo(() => {
    const img = front.image as { width?: number; height?: number };
    return (img.width ?? 1) / Math.max(1, img.height ?? 1);
  }, [front]);

  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: front,
        transparent: true,
        alphaTest: 0.06,
        roughness: 0.24,
        metalness: 0.03,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
        sheen: 0.4,
        sheenColor: new THREE.Color("#ffffff"),
        envMapIntensity: 1.25,
        side: THREE.DoubleSide,
      }),
    [front],
  );

  const vinyl = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: character.color || "#2a2a3e",
        roughness: 0.32,
        metalness: 0.06,
        clearcoat: 0.7,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.9,
      }),
    [character.color],
  );

  const w = HEIGHT * aspect;
  const root = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const phase = useMemo(
    () => (character.id.charCodeAt(0) % 17) / 17,
    [character.id],
  );

  useFrame(({ camera, clock }) => {
    const g = root.current;
    if (!g) return;
    g.getWorldPosition(_wp);
    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");
    const moving = motion === "walk" || motion === "fight";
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
    g.rotation.y += dy * (moving ? 0.52 : 0.15);

    const t = clock.elapsedTime + phase * 8;
    if (!hips.current) return;
    if (moving) {
      const h = humanWalk(t, motion === "fight");
      hips.current.position.y = h.hipY;
      hips.current.rotation.z = h.hipRoll;
      hips.current.rotation.y = h.hipYaw;
      hips.current.rotation.x = h.pitch;
      if (armL.current) armL.current.rotation.x = -h.arm;
      if (armR.current) armR.current.rotation.x = h.arm;
      if (legL.current) legL.current.rotation.x = h.arm * 1.25;
      if (legR.current) legR.current.rotation.x = -h.arm * 1.25;
    } else {
      const b = Math.sin(t * 2.05) * 0.016;
      hips.current.position.y += (b - hips.current.position.y) * 0.14;
      hips.current.rotation.x *= 0.9;
      hips.current.rotation.y *= 0.88;
      hips.current.rotation.z *= 0.88;
      if (armL.current) armL.current.rotation.x *= 0.88;
      if (armR.current) armR.current.rotation.x *= 0.88;
      if (legL.current) legL.current.rotation.x *= 0.88;
      if (legR.current) legR.current.rotation.x *= 0.88;
    }
  });

  return (
    <group ref={root}>
      <group ref={hips} position={[0, 0, 0]}>
        <mesh position={[0, HEIGHT * 0.5, 0.06]} material={mat} castShadow>
          <planeGeometry args={[w, HEIGHT]} />
        </mesh>
        <mesh position={[0, HEIGHT * 0.46, -0.08]} material={vinyl} castShadow>
          <capsuleGeometry args={[0.22, HEIGHT * 0.42, 6, 12]} />
        </mesh>

        <group ref={armL} position={[-0.28, HEIGHT * 0.62, 0]}>
          <mesh position={[0, -0.22, 0]} material={vinyl} castShadow>
            <capsuleGeometry args={[0.055, 0.28, 4, 8]} />
          </mesh>
        </group>
        <group ref={armR} position={[0.28, HEIGHT * 0.62, 0]}>
          <mesh position={[0, -0.22, 0]} material={vinyl} castShadow>
            <capsuleGeometry args={[0.055, 0.28, 4, 8]} />
          </mesh>
        </group>
        <group ref={legL} position={[-0.12, HEIGHT * 0.38, -0.02]}>
          <mesh position={[0, -0.28, 0]} material={vinyl} castShadow>
            <capsuleGeometry args={[0.07, 0.32, 4, 8]} />
          </mesh>
        </group>
        <group ref={legR} position={[0.12, HEIGHT * 0.38, -0.02]}>
          <mesh position={[0, -0.28, 0]} material={vinyl} castShadow>
            <capsuleGeometry args={[0.07, 0.32, 4, 8]} />
          </mesh>
        </group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 20]} />
        <meshBasicMaterial
          color="#020204"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
