"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import { StudioEnvironment } from "@/components/villa/villa3d/StudioEnvironment";
import { VillaPostFX } from "@/components/villa/villa3d/VillaPostFX";
import { LogoBall } from "@/components/villa/villa3d/characters/LogoBall";
import type { Character } from "@/lib/types";

function PreviewFallback() {
  return (
    <mesh position={[0, 0.7, 0]}>
      <sphereGeometry args={[0.7, 24, 18]} />
      <meshStandardMaterial color="#2a2a42" roughness={0.4} />
    </mesh>
  );
}

export function CharacterPreview3D({ character }: { character: Character }) {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_22%,rgba(60,60,250,0.28),transparent_55%),radial-gradient(ellipse_at_18%_88%,rgba(65,88,255,0.12),transparent_42%),#050508]">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [2.2, 1.1, 2.8], fov: 32, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.28;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={["#050508"]} />
        <ambientLight intensity={0.28} />
        <hemisphereLight args={["#f0f2ff", "#080810", 0.55]} />
        <directionalLight
          position={[4.2, 6.8, 2.2]}
          intensity={1.15}
          color="#fff8f0"
          castShadow
        />
        <Suspense fallback={<PreviewFallback />}>
          <group position={[0, -0.05, 0]}>
            <LogoBall character={character} />
          </group>
          <ContactShadows
            position={[0, 0, 0]}
            opacity={0.72}
            scale={6}
            blur={2.2}
            far={3.5}
            frames={Infinity}
            color="#020204"
          />
          <StudioEnvironment rig="studio" />
          <VillaPostFX enabled />
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={1.8}
          maxDistance={4.5}
          minPolarAngle={0.55}
          maxPolarAngle={1.55}
          autoRotate
          autoRotateSpeed={1.1}
          target={[0, 0.7, 0]}
        />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded border border-[var(--line)] bg-black/60 px-2.5 py-1 text-[10px] tracking-[0.1em] text-[var(--faint)] uppercase">
        Drag to orbit · logo ball
      </div>
    </div>
  );
}
