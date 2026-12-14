"use client";

import * as THREE from "three";

/** Product-shot vinyl treatment for GLB + shared preview rig. */
export function upgradeToVinylPhysical(
  src: THREE.Material,
): THREE.Material {
  if (!(src instanceof THREE.MeshStandardMaterial)) return src;

  const roughness =
    typeof src.roughness === "number"
      ? src.roughness < 0.18
        ? 0.22
        : src.roughness > 0.55
          ? 0.34
          : src.roughness
      : 0.28;
  const metalness =
    typeof src.metalness === "number" && src.metalness > 0.42
      ? 0.14
      : (src.metalness ?? 0.04);

  return new THREE.MeshPhysicalMaterial({
    color: src.color?.clone?.() ?? new THREE.Color("#cccccc"),
    map: src.map,
    normalMap: src.normalMap,
    roughnessMap: src.roughnessMap,
    metalnessMap: src.metalnessMap,
    aoMap: src.aoMap,
    emissive: src.emissive?.clone?.() ?? new THREE.Color("#000000"),
    emissiveMap: src.emissiveMap,
    emissiveIntensity: src.emissiveIntensity ?? 0,
    roughness,
    metalness,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    sheen: 0.48,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color("#ece8ff"),
    envMapIntensity: Math.max(src.envMapIntensity ?? 1, 1.35),
    transparent: false,
    opacity: 1,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}
