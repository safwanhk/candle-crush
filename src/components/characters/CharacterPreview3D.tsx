"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CastModel, hasCastModel } from "@/components/characters/CastModel";
import { LogoBall } from "@/components/villa/villa3d/characters/LogoBall";
import {
  champagneGold,
  neonMat,
  obsidianMarble,
  obsidianMatte,
} from "@/components/villa/villa3d/materials";
import { StudioEnvironment } from "@/components/villa/villa3d/StudioEnvironment";
import { VillaPostFX } from "@/components/villa/villa3d/VillaPostFX";
import type { Character } from "@/lib/types";

const PARTICLE_COUNT = 28;

/** Shared turntable & particle geometries */
const PLINTH_GEO = {
  lowerPedestal: new THREE.CylinderGeometry(0.92, 0.96, 0.14, 48),
  upperDisc: new THREE.CylinderGeometry(0.74, 0.76, 0.06, 48),
  goldBezel: new THREE.TorusGeometry(0.75, 0.018, 16, 64),
  neonUnderRing: new THREE.TorusGeometry(0.785, 0.011, 12, 64),
  holoRingInner: new THREE.RingGeometry(1.044, 1.052, 64),
  holoRingOuter: new THREE.RingGeometry(1.314, 1.322, 72),
  particle: new THREE.OctahedronGeometry(0.014, 0),
};

const PARTICLE_MAT = new THREE.MeshBasicMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.92,
  depthWrite: false,
  toneMapped: false,
});

const _dummy = new THREE.Object3D();
const _gold = new THREE.Color("#FFD166");

function PreviewFallback() {
  return (
    <mesh position={[0, 0.68, 0]}>
      <sphereGeometry args={[0.35, 24, 18]} />
      <meshStandardMaterial color="#181a2c" roughness={0.35} metalness={0.4} />
    </mesh>
  );
}

function MuseumPlinth({ accentColor }: { accentColor: string }) {
  const innerRingRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const underRingMat = useMemo(() => neonMat(accentColor, 2.3), [accentColor]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (innerRingRef.current) innerRingRef.current.rotation.z += dt * 0.18;
    if (outerRingRef.current) outerRingRef.current.rotation.z -= dt * 0.12;
  });

  return (
    <group>
      {/* Lower obsidian matte pedestal (r=0.92, h=0.14) */}
      <mesh
        geometry={PLINTH_GEO.lowerPedestal}
        material={obsidianMatte}
        position={[0, -0.07, 0]}
        receiveShadow
      />
      {/* Upper obsidian marble display disc (r=0.74, h=0.06) */}
      <mesh
        geometry={PLINTH_GEO.upperDisc}
        material={obsidianMarble}
        position={[0, 0.03, 0]}
        receiveShadow
      />
      {/* Brushed champagne-gold bezel collar */}
      <mesh
        geometry={PLINTH_GEO.goldBezel}
        material={champagneGold}
        position={[0, 0.056, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* Recessed glowing neon under-ring in character.color */}
      <mesh
        geometry={PLINTH_GEO.neonUnderRing}
        material={underRingMat}
        position={[0, 0.006, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* Ultra-thin holographic calibration rings */}
      <mesh
        ref={innerRingRef}
        geometry={PLINTH_GEO.holoRingInner}
        position={[0, -0.132, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={0.16}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        ref={outerRingRef}
        geometry={PLINTH_GEO.holoRingOuter}
        position={[0, -0.134, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          color="#FFD166"
          transparent
          opacity={0.16}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

type ParticleSeed = {
  radius: number;
  angle: number;
  speed: number;
  yOffset: number;
  riseSpeed: number;
  scale: number;
  spin: number;
};

function FloatingMicroParticles({ accentColor }: { accentColor: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const seeds = useMemo<ParticleSeed[]>(() => {
    const arr: ParticleSeed[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const f = (i + 0.5) / PARTICLE_COUNT;
      arr.push({
        radius: 0.62 + ((i * 37) % 100) / 145,
        angle: f * Math.PI * 2 * 3,
        speed: 0.22 + ((i * 19) % 10) * 0.032,
        yOffset: f * 1.45,
        riseSpeed: 0.14 + ((i * 29) % 10) * 0.016,
        scale: 0.65 + ((i * 13) % 10) * 0.075,
        spin: 0.8 + ((i * 23) % 10) * 0.15,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const accent = new THREE.Color(accentColor);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      mesh.setColorAt(i, i % 2 === 0 ? accent : _gold);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [accentColor]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = seeds[i];
      const ang = p.angle + t * p.speed;
      const yCycle = (p.yOffset + t * p.riseSpeed) % 1.48;
      // Smooth fade-in/out via scale at bottom and top of rise cycle
      const edgeFade = Math.sin((yCycle / 1.48) * Math.PI);
      const s = p.scale * (0.25 + edgeFade * 0.85);
      _dummy.position.set(
        Math.cos(ang) * p.radius,
        0.12 + yCycle,
        Math.sin(ang) * p.radius,
      );
      _dummy.rotation.set(t * p.spin, t * p.spin * 0.7, i);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[PLINTH_GEO.particle, PARTICLE_MAT, PARTICLE_COUNT]}
      frustumCulled={false}
    />
  );
}

export function CharacterPreview3D({ character }: { character: Character }) {
  const accentColor = character.color || "#8b93ff";
  // Matte fur and cloth need far less light than the polished coin figures
  const modelled = hasCastModel(character.id);

  return (
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(ellipse at 50% 24%, ${accentColor}33, transparent 54%), radial-gradient(ellipse at 20% 85%, rgba(60, 60, 250, 0.2), transparent 46%), #050508`,
      }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [1.9, 1.15, 2.55], fov: 30, near: 0.1, far: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.25;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={["#050508"]} />

        {/* Museum 3-Point + Color-Matched Backlight Rim Studio Rig */}
        <ambientLight intensity={0.22} />
        <hemisphereLight args={["#eef0ff", "#090a14", 0.48]} />
        <directionalLight
          position={[4.0, 6.2, 3.2]}
          intensity={modelled ? 1.15 : 1.5}
          color="#fff8f0"
          castShadow
        />
        <directionalLight
          position={[-4.2, 3.0, 2.5]}
          intensity={modelled ? 0.35 : 0.65}
          color="#8b93ff"
        />
        <directionalLight
          position={[0, 2.8, -4.2]}
          intensity={modelled ? 0.7 : 1.4}
          color={accentColor}
        />

        <Suspense fallback={<PreviewFallback />}>
          <MuseumPlinth accentColor={accentColor} />
          <group position={[0, 0.062, 0]} scale={0.7}>
            {modelled ? (
              <CastModel id={character.id} />
            ) : (
              <LogoBall character={character} showcase />
            )}
          </group>
          <FloatingMicroParticles accentColor={accentColor} />
          <ContactShadows
            position={[0, 0.062, 0]}
            frames={60}
            resolution={256}
            blur={2.4}
            opacity={0.78}
            scale={3.6}
            color="#020206"
          />
          <StudioEnvironment rig="studio" intensity={modelled ? 0.55 : undefined} />
          <VillaPostFX enabled />
        </Suspense>

        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          minDistance={1.65}
          maxDistance={4.2}
          minPolarAngle={0.45}
          maxPolarAngle={1.52}
          autoRotate
          autoRotateSpeed={0.85}
          target={[0, 0.66, 0]}
        />
      </Canvas>

      {/* Sleek Glassmorphic Museum Plaque Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/12 bg-[rgba(7,8,16,0.78)] px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-[#d6daf5] uppercase backdrop-blur-xl shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: accentColor,
            boxShadow: `0 0 8px ${accentColor}`,
          }}
          aria-hidden
        />
        <span>{`EDITION 01 · ${character.ticker} · DRAG TO INSPECT`}</span>
      </div>
    </div>
  );
}
