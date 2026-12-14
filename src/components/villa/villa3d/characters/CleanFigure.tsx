"use client";

import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Full-body height in villa meters. Feet sit on y = 0. */
const HEIGHT = 1.92;
const REV = "clean6";
const _wp = new THREE.Vector3();

/**
 * One isolated front figure from the design sheet.
 * Always faces the camera. No extra poses, labels, or paint.
 */
export function CleanFigure({ id }: { id: string }) {
  const tex = useTexture(
    `/character-references/${id}-clean.png?v=${REV}`,
  ) as THREE.Texture;

  const mat = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.05,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: true,
    });
  }, [tex]);

  const mesh = useRef<THREE.Mesh>(null);
  const image = tex.image as { width?: number; height?: number } | undefined;
  const aspect = (image?.width ?? 90) / Math.max(1, image?.height ?? 140);

  useFrame(({ camera }) => {
    const m = mesh.current;
    if (!m) return;
    m.getWorldPosition(_wp);
    m.rotation.y = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );
  });

  return (
    <mesh
      ref={mesh}
      position={[0, HEIGHT / 2, 0]}
      scale={[HEIGHT * aspect, HEIGHT, 1]}
      material={mat}
    >
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
