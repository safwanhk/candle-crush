"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import type { Character } from "@/lib/types";

/** Full-body height in villa meters. Feet sit on y = 0. */
const HEIGHT = 1.92;

const CAST = new Set([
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
]);

const _wp = new THREE.Vector3();

const REV = "sheet-v3";

function cutout(map: THREE.Texture) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 16;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: true,
  });
}

/**
 * The sheet character, full body, from the cropped reference.
 * Front view when you face them, three-quarter view from the side.
 */
export function ReferenceFigure({
  character,
  facingYawRef,
}: {
  character: Character;
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
}) {
  const id = CAST.has(character.id) ? character.id : "doge";
  const [front, quarter] = useTexture([
    `/character-references/${id}-front.png?v=${REV}`,
    `/character-references/${id}-three-quarter.png?v=${REV}`,
  ]) as [THREE.Texture, THREE.Texture];

  const matFront = useMemo(() => cutout(front), [front]);
  const matQuarter = useMemo(() => cutout(quarter), [quarter]);
  const mesh = useRef<THREE.Mesh>(null);
  const sideOn = useRef(false);

  const img = front.image as
    | HTMLImageElement
    | ImageBitmap
    | { width?: number; height?: number }
    | undefined;
  const aspect =
    (img?.width ?? 90) / Math.max(1, img?.height ?? 137);
  const width = HEIGHT * aspect;

  useFrame(({ camera }) => {
    const meshRef = mesh.current;
    if (!meshRef) return;
    meshRef.getWorldPosition(_wp);
    const dx = camera.position.x - _wp.x;
    const dz = camera.position.z - _wp.z;
    const camYaw = Math.atan2(dx, dz);
    meshRef.rotation.y = camYaw;

    const facing = facingYawRef?.current ?? camYaw;
    let rel = camYaw - facing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const side = Math.abs(rel) > 0.9;
    if (side !== sideOn.current) {
      sideOn.current = side;
      meshRef.material = side ? matQuarter : matFront;
    }
    meshRef.scale.x = side && rel < 0 ? -1 : 1;
  });

  return (
    <mesh ref={mesh} position={[0, HEIGHT / 2, 0]} material={matFront}>
      <planeGeometry args={[width, HEIGHT]} />
    </mesh>
  );
}
