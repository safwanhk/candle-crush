"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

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

  float hash(vec2 p) {
    p = fract(p * vec2(0.1031, 0.1030));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x);
  }

  // Wraps every period cells so there is no seam behind the tower
  float noise(vec2 p, float period) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float x0 = mod(i.x, period);
    float x1 = mod(i.x + 1.0, period);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(vec2(x0, i.y + 90.0)), hash(vec2(x1, i.y + 90.0)), u.x),
      mix(hash(vec2(x0, i.y + 91.0)), hash(vec2(x1, i.y + 91.0)), u.x),
      u.y);
  }

  // Rounded billows
  float billow(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    float period = 36.0;
    for (int i = 0; i < 5; i++) {
      v += a * (1.0 - abs(noise(p, period) * 2.0 - 1.0));
      p *= 2.0;
      period *= 2.0;
      a *= 0.5;
    }
    return v;
  }

  float stars(vec3 dir, float density, float size) {
    vec3 p = dir * density;
    vec3 i = floor(p);
    float n = hash(i.xy + i.z * 17.13);
    float d = length(fract(p) - 0.5);
    float twinkle = 0.7 + 0.3 * sin(uTime * (1.8 + n * 3.5) + n * 30.0);
    return smoothstep(size, 0.0, d) * step(0.94, n) * twinkle;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;

    // Deep indigo overhead, violet toward the clouds
    vec3 col = mix(vec3(0.020, 0.007, 0.095), vec3(0.006, 0.003, 0.032), smoothstep(-0.1, 0.7, h));
    col = mix(col, vec3(0.032, 0.008, 0.135), smoothstep(-0.2, -0.62, h));

    vec2 uv = vec2((atan(dir.z, dir.x) / 6.2831853 + 0.5) * 36.0 + uTime * 0.012, h * 7.0);
    float bank = smoothstep(-0.3, -0.58, h) + 0.5 * smoothstep(0.2, 0.0, abs(h + 0.06));
    if (bank > 0.001) {
      float n = billow(uv);
      float lit = n - billow(uv + vec2(0.08, 0.3));
      float cloud = smoothstep(0.86 - 0.42 * bank, 1.0 - 0.36 * bank, n);
      vec3 body = mix(vec3(0.012, 0.003, 0.055), vec3(0.115, 0.028, 0.40), smoothstep(0.45, 0.9, n));
      body += vec3(0.30, 0.10, 0.70) * clamp(lit * 1.5, -0.03, 0.4);
      col = mix(col, max(body, 0.0), cloud * min(1.0, bank) * 0.85);
    }

    float s = stars(dir, 90.0, 0.05) + stars(dir, 210.0, 0.03) * 0.7;
    col += vec3(0.8, 0.78, 1.0) * s * smoothstep(-0.45, -0.05, h);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Deep indigo night above a violet cloud bank.
 */
export function SolanaLiquidSky() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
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
