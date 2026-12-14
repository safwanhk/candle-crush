"use client";

/**
 * Shared PBR material library for the villa 3D scene.
 * Prefer these over one-off Standard mats so surfaces stay art-directed.
 */
import * as THREE from "three";
import { glowMat, mat, stoneTex, brickTex } from "@/components/villa/villa3d/textures";

const PHYS = new Map<string, THREE.MeshPhysicalMaterial>();

function physical(
  key: string,
  params: THREE.MeshPhysicalMaterialParameters,
) {
  const hit = PHYS.get(key);
  if (hit) return hit;
  const m = new THREE.MeshPhysicalMaterial({
    envMapIntensity: 1.05,
    ...params,
  });
  PHYS.set(key, m);
  return m;
}

/** Brushed stainless — escalator skirts, comb plates, trim */
export const brushedSteel = physical("brushedSteel", {
  color: "#9aa3ad",
  metalness: 0.92,
  roughness: 0.32,
  envMapIntensity: 1.25,
});

/** Dark structural / painted metal */
export const darkMetal = physical("darkMetal", {
  color: "#1c1e22",
  metalness: 0.78,
  roughness: 0.42,
  envMapIntensity: 0.95,
});

/** Soft matte black — handrail rubber belt */
export const rubberBlack = physical("rubberBlack", {
  color: "#0c0c0e",
  metalness: 0.05,
  roughness: 0.72,
  envMapIntensity: 0.35,
});

/** Escalator tread / step face */
export const stepMetal = physical("stepMetal", {
  color: "#2a2d32",
  metalness: 0.65,
  roughness: 0.48,
  envMapIntensity: 1.0,
});

/** Step riser slightly darker */
export const stepRiser = physical("stepRiser", {
  color: "#1a1c1f",
  metalness: 0.55,
  roughness: 0.55,
});

/** Architectural limestone / cast stone */
export const limestone = mat("#d4c9b8", {
  roughness: 0.68,
  metalness: 0.04,
  envMapIntensity: 0.7,
});

/** Warm brick facade (uses brick map) */
export const facadeBrick = mat("#fff", {
  map: brickTex("#c4a07e"),
  roughness: 0.84,
  metalness: 0.02,
  envMapIntensity: 0.55,
});

/** Stone floor slab */
export const stoneFloor = mat("#fff", {
  map: stoneTex("#4a443c"),
  roughness: 0.78,
  metalness: 0.06,
  envMapIntensity: 0.75,
});

/** Polished concrete plaza */
export const concrete = mat("#6a6560", {
  roughness: 0.88,
  metalness: 0.02,
  envMapIntensity: 0.45,
});

/** Cool architectural trim — penthouse charcoal, not cream */
export const plasterWarm = mat("#3a3848", {
  roughness: 0.62,
  metalness: 0.08,
  envMapIntensity: 0.72,
});

/** Dark architectural paint */
export const paintDark = mat("#26222a", {
  roughness: 0.68,
  metalness: 0.1,
  envMapIntensity: 0.58,
});

/** Clear architectural glass (Physical transmission) */
export const glassClear = physical("glassClear", {
  color: "#e8f0fa",
  metalness: 0,
  roughness: 0.05,
  transmission: 0.88,
  thickness: 0.08,
  ior: 1.45,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  envMapIntensity: 1.5,
});

/** Lighter glass for balustrades (cheaper look without full transmission cost on many panels) */
export const glassBalustrade = physical("glassBalustrade", {
  color: "#d5e4f4",
  metalness: 0.08,
  roughness: 0.06,
  transmission: 0.72,
  thickness: 0.04,
  ior: 1.45,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
  side: THREE.DoubleSide,
  envMapIntensity: 1.55,
});

/** Storefront / window glass (Standard fallback — more stable on many panes) */
export const glassWindow = new THREE.MeshStandardMaterial({
  color: "#cfe0f4",
  roughness: 0.1,
  metalness: 0.18,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
  envMapIntensity: 1.35,
});

/** Roof panes — a light veil so orbit viewers see the rooms underneath */
export const glassRoof = new THREE.MeshBasicMaterial({
  color: "#e7f3ff",
  transparent: true,
  opacity: 0.1,
  depthWrite: false,
  side: THREE.DoubleSide,
  toneMapped: false,
});

/** Ceramic / tile accent */
export const ceramicWarm = mat("#e4d8c8", {
  roughness: 0.35,
  metalness: 0.05,
  envMapIntensity: 0.9,
});

/** Wood warm mid-tone */
export const woodWarm = mat("#5c4030", {
  roughness: 0.62,
  metalness: 0.04,
  envMapIntensity: 0.55,
});

/** Emissive helpers re-exported for convenience */
export const emitWarm = (intensity = 2.0) => glowMat("#ffd4a0", intensity);
export const emitYellow = (intensity = 2.0) => glowMat("#ffd000", intensity);
export const emitGreen = (intensity = 2.8) => glowMat("#2dff6a", intensity);
export const emitAccent = (hex: string, intensity = 1.4) =>
  glowMat(hex, intensity);

/** Soft white architectural wash */
export const emitWash = (intensity = 0.55) => glowMat("#dce2f8", intensity);
