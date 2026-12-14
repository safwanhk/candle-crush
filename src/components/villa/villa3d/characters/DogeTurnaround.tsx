"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

/** Full-body height in villa meters. Feet sit on y = 0. */
const HEIGHT = 1.92;
const REV = "1";

/** Sheet order, every 45°: front, front-right, right, back-right, back, back-left, left, front-left. */
const VIEWS = ["a000", "a045", "a090", "a135", "a180", "a225", "a270", "a315"] as const;
const URLS = VIEWS.map(
  (view) => `/character-references/doge-sheet/${view}.png?v=${REV}`,
);

const _wp = new THREE.Vector3();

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
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: true,
  });
}

/**
 * Doge from the turnaround sheet. The card faces the camera and
 * swaps to the photo taken from that side, so the back is the back.
 */
export function DogeTurnaround({
  facingYawRef,
}: {
  facingYawRef?: MutableRefObject<number>;
}) {
  const textures = useTexture(URLS) as THREE.Texture[];
  const mats = useMemo(() => textures.map(cutout), [textures]);
  const aspects = useMemo(
    () =>
      textures.map((tex) => {
        const image = tex.image as { width?: number; height?: number };
        return (image.width ?? 1) / Math.max(1, image.height ?? 1);
      }),
    [textures],
  );
  const mesh = useRef<THREE.Mesh>(null);
  const view = useRef(0);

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
    // rel 0 is behind him. Spin it so 0 is the front photo.
    let ang = Math.PI - rel;
    if (ang > Math.PI) ang -= Math.PI * 2;
    if (ang < -Math.PI) ang += Math.PI * 2;
    if (ang < 0) ang += Math.PI * 2;
    const idx = Math.round(ang / (Math.PI / 4)) % 8;
    if (idx !== view.current) {
      view.current = idx;
      meshRef.material = mats[idx];
      meshRef.scale.x = HEIGHT * aspects[idx];
    }
  });

  return (
    <mesh
      ref={mesh}
      position={[0, HEIGHT / 2, 0]}
      scale={[HEIGHT * aspects[0], HEIGHT, 1]}
      material={mats[0]}
    >
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
