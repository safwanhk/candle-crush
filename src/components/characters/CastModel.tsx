"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { useRef } from "react";
import * as THREE from "three";

/** Decoder ships with the site (public/draco), nothing is fetched from a CDN. */
export const DRACO = "/draco/";

/** Characters modelled in Blender: blender/castoria-cast.blend → export_web.py */
const MODELLED = new Set([
  "doge", "pepe", "shib", "bonk", "floki", "wojak",
  "mog", "popcat", "neiro", "brett", "andy", "spx",
]);

export const hasCastModel = (id: string) => MODELLED.has(id);

/** Surface grain by material name: [grains per metre, depth, stretch along the body]. */
function grainFor(name: string): [number, number, number] | null {
  if (/Fur/.test(name)) return [150, 0.0011, 0.32];
  if (/Fabric/.test(name)) return [420, 0.0004, 1];
  if (/Leather/.test(name)) return [240, 0.00022, 1];
  return null;
}

/** glTF can't carry Blender's procedural bump, so fur and cloth get it back here. */
function addGrain(mat: THREE.Material, [scale, depth, stretch]: [number, number, number]) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: new THREE.Vector3(scale, depth, stretch) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGrain;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrain = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vGrain;
        uniform vec3 uGrain;
        float gHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float gNoise(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z);
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 gp = vGrain * uGrain.x * vec3(1.0, uGrain.z, 1.0);
          // Fade out before the grain gets smaller than a pixel and shimmers
          float gFade = 1.0 - smoothstep(0.35, 1.1, length(fwidth(gp)));
          float gh = (gNoise(gp) + 0.5 * gNoise(gp * 2.1)) * uGrain.y * gFade;
          vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition);
          vec3 r1 = cross(gy, normal), r2 = cross(normal, gx);
          float gd = dot(gx, r1);
          vec3 gg = sign(gd) * (dFdx(gh) * r1 + dFdy(gh) * r2);
          normal = normalize(abs(gd) * normal - gg);
        }`,
      );
  };
  mat.customProgramCacheKey = () => "cast-grain";
  mat.needsUpdate = true;
}

function prepare(scene: THREE.Object3D) {
  if (scene.userData.ready) return;
  scene.userData.ready = true;
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    const mat = o.material as THREE.Material;
    if (mat instanceof THREE.MeshPhysicalMaterial) mat.sheen *= 0.35;
    const grain = grainFor(mat.name);
    if (grain && !mat.userData.grain) {
      mat.userData.grain = true;
      addGrain(mat, grain);
    }
  });
}

/** One Blender-made character standing on y = 0, facing +Z, about 1.8 tall. */
export function CastModel({ id }: { id: string }) {
  const { scene } = useGLTF(`/models/cast/${id}.glb`, DRACO, false, undefined);
  prepare(scene);
  const ref = useRef<THREE.Group>(null);
  const still = useReducedMotion();

  // No skeleton yet: a light breath and sway keeps the figure alive
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g || still) return;
    const breath = Math.sin(clock.elapsedTime * 1.9);
    g.scale.set(1 - breath * 0.002, 1 + breath * 0.005, 1 - breath * 0.002);
    g.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.008;
  });

  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}
