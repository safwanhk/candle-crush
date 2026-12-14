"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Solana accent colors, used at low opacity over deep space */
const SOL = {
  violet: new THREE.Color("#9945FF"),
  blue: new THREE.Color("#19C7FF"),
  mint: new THREE.Color("#14F195"),
  deep: new THREE.Color("#020108"),
};

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vDir = normalize(world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const skyFragment = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform float uTime;
  uniform vec3 uViolet;
  uniform vec3 uBlue;
  uniform vec3 uMint;
  uniform vec3 uDeep;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.1 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float stars(vec3 dir, float density, float size) {
    vec3 p = dir * density;
    vec3 i = floor(p);
    vec3 f = fract(p) - 0.5;
    float n = hash(i.xy + i.z * 17.13);
    float d = length(f);
    float twinkle = 0.7 + 0.3 * sin(uTime * (1.8 + n * 3.5) + n * 30.0);
    return smoothstep(size, 0.0, d) * step(0.92, n) * twinkle;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y * 0.5 + 0.5;
    float az = atan(dir.z, dir.x) / 6.2831853 + 0.5;
    float t = uTime * 0.02;

    // Almost-black space base
    vec3 col = uDeep;

    // Soft Solana nebula at LOW opacity
    float n1 = fbm(vec2(az * 2.8 + t, h * 2.0 - t * 0.4));
    float n2 = fbm(vec2(az * 4.5 - t * 0.3, h * 3.2 + t * 0.25) + 11.0);
    float nebula = smoothstep(0.42, 0.82, n1 * 0.55 + n2 * 0.45);

    vec3 band = mix(uViolet, uBlue, smoothstep(0.1, 0.55, az));
    band = mix(band, uMint, smoothstep(0.45, 0.95, az));

    // ~8–14% opacity color wash, readable Solana tint, not a purple wall
    col += band * nebula * 0.12;
    col += uViolet * pow(max(n1, 0.0), 3.0) * 0.06;
    col += uMint * pow(max(n2, 0.0), 3.5) * 0.045;
    col += uBlue * nebula * 0.035;

    // Dense star field (main read of “space”)
    float s =
      stars(dir, 70.0, 0.05) * 1.35 +
      stars(dir, 140.0, 0.032) * 1.0 +
      stars(dir, 240.0, 0.02) * 0.7 +
      stars(dir, 380.0, 0.014) * 0.45;

    vec3 starTint = mix(vec3(1.0), mix(uBlue, uViolet, 0.4), 0.25);
    col += starTint * s;

    // Very soft under-glow so the island doesn’t sit in a void hole
    float under = smoothstep(0.2, -0.85, dir.y);
    col += band * under * 0.05;

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Dark space sky, stars first, Solana colors as a low-opacity nebula.
 */
export function SolanaLiquidSky() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uViolet: { value: SOL.violet },
      uBlue: { value: SOL.blue },
      uMint: { value: SOL.mint },
      uDeep: { value: SOL.deep },
    }),
    [],
  );

  useFrame((_, dt) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += dt;
  });

  return (
    <mesh scale={[-1, 1, 1]} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1200, 48, 28]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </mesh>
  );
}
