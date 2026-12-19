"use client";

import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { GYM_RING } from "@/components/villa/villa3d/gymRing";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import { mat } from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  champagneGold,
  darkMetal,
  neonCobalt,
  neonEmerald,
  neonMat,
  neonPeriwinkle,
  obsidianFluted,
  obsidianMarble,
  obsidianMatte,
  rubberGym,
  smokedGlass,
  titaniumTrim,
  velvetObsidian,
} from "@/components/villa/villa3d/materials";

const { x0, x1, z0, z1, cx, cz, width, depth } = BUILDING;

/* Module-level shared materials (zero inline allocations during render) */
const ringCanvasMat = mat("#141724", { roughness: 0.78, metalness: 0.06 });
const matteLeatherMat = mat("#0d0f1a", { roughness: 0.48, metalness: 0.14 });
const canLensGlow = neonMat("#fff8ee", 2.8);

function B({
  args,
  position,
  rotation,
  material,
  castShadow = true,
}: {
  args: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  material: THREE.Material;
  castShadow?: boolean;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow
      material={material}
    >
      <boxGeometry args={args} />
    </mesh>
  );
}

/** Matte-obsidian leather heavy bag with champagneGold collars, brushedSteel chain, emerald strike stripe */
function HeavyBag({ position }: { position: [number, number, number] }) {
  const bag = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 0.35 + position[2] * 0.15, [position]);

  useFrame(({ clock }) => {
    if (!bag.current) return;
    bag.current.rotation.z = Math.sin(clock.elapsedTime * 1.35 + phase) * 0.07;
    bag.current.rotation.x = Math.cos(clock.elapsedTime * 1.05 + phase) * 0.045;
  });

  return (
    <group position={position}>
      {/* Brushed steel hanging chain */}
      <mesh position={[0, 2.38, 0]} material={brushedSteel}>
        <cylinderGeometry args={[0.018, 0.018, 0.38, 8]} />
      </mesh>
      <group ref={bag} position={[0, 1.36, 0]}>
        {/* Chain links */}
        {[0.88, 1.02].map((ly, i) => (
          <mesh key={i} position={[0, ly, 0]} material={brushedSteel}>
            <torusGeometry args={[0.036, 0.01, 6, 12]} />
          </mesh>
        ))}
        {/* Matte obsidian leather cylinder */}
        <mesh material={matteLeatherMat} castShadow>
          <cylinderGeometry args={[0.27, 0.3, 1.52, 22]} />
        </mesh>
        {/* Champagne gold top & bottom collars */}
        <mesh position={[0, 0.72, 0]} material={champagneGold} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 22]} />
        </mesh>
        <mesh position={[0, -0.72, 0]} material={champagneGold} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.08, 22]} />
        </mesh>
        {/* Glowing neonEmerald strike-zone band */}
        <mesh position={[0, 0.06, 0]} material={neonEmerald}>
          <cylinderGeometry args={[0.288, 0.292, 0.075, 22]} />
        </mesh>
        {/* Rounded leather endcaps */}
        <mesh position={[0, 0.78, 0]} material={matteLeatherMat} castShadow>
          <sphereGeometry args={[0.27, 14, 10]} />
        </mesh>
        <mesh position={[0, -0.78, 0]} material={matteLeatherMat} castShadow>
          <sphereGeometry args={[0.295, 14, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/** Sleek obsidian & emerald speed bag on titanium/brass rebound platform */
function SpeedBag({
  position,
  accent = neonEmerald,
}: {
  position: [number, number, number];
  accent?: THREE.Material;
}) {
  const bag = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 2.1, [position]);

  useFrame(({ clock }) => {
    if (!bag.current) return;
    bag.current.rotation.z = Math.sin(clock.elapsedTime * 7.5 + phase) * 0.32;
  });

  return (
    <group position={position}>
      <B args={[0.58, 0.05, 0.44]} position={[0, 2.34, 0.05]} material={obsidianMatte} />
      <B args={[0.6, 0.018, 0.46]} position={[0, 2.37, 0.05]} material={champagneGold} castShadow={false} />
      <mesh position={[0, 2.18, 0]} material={brushedSteel}>
        <cylinderGeometry args={[0.014, 0.014, 0.28, 8]} />
      </mesh>
      <group ref={bag} position={[0, 1.98, 0]}>
        <mesh position={[0, -0.22, 0]} material={matteLeatherMat} castShadow>
          <sphereGeometry args={[0.15, 14, 14]} />
        </mesh>
        <mesh position={[0, -0.36, 0]} scale={[0.72, 1.05, 0.72]} material={accent} castShadow>
          <sphereGeometry args={[0.11, 12, 12]} />
        </mesh>
      </group>
    </group>
  );
}

/** Hero Centerpiece — Elevated Championship Fight Ring (exact GYM_RING dimensions preserved) */
function BoxingRing() {
  const h = GYM_RING.half; // 2.55
  const a = GYM_RING.apron; // 3.15
  const dy = GYM_RING.deckY; // 0.42

  const posts: { x: number; z: number; accent: THREE.Material }[] = [
    { x: -a, z: -a, accent: neonCobalt },
    { x: a, z: -a, accent: neonEmerald },
    { x: -a, z: a, accent: neonEmerald },
    { x: a, z: a, accent: neonCobalt },
  ];

  const ropeTiers: { y: number; material: THREE.Material }[] = [
    { y: 0.36, material: neonPeriwinkle },
    { y: 0.72, material: neonCobalt },
    { y: 1.08, material: neonEmerald },
  ];

  return (
    <group position={[GYM_RING.cx, 0, GYM_RING.cz]}>
      {/* Raised obsidian & brushed-steel dais (deckY = 0.42) */}
      <B args={[a * 2 + 0.5, dy, a * 2 + 0.5]} position={[0, dy / 2, 0]} material={obsidianMatte} />
      <B args={[a * 2 + 0.4, 0.05, a * 2 + 0.4]} position={[0, dy + 0.015, 0]} material={brushedSteel} />

      {/* Recessed neonCobalt under-apron LED strip */}
      <B args={[a * 2 + 0.54, 0.035, 0.035]} position={[0, 0.08, -a - 0.25]} material={neonCobalt} castShadow={false} />
      <B args={[a * 2 + 0.54, 0.035, 0.035]} position={[0, 0.08, a + 0.25]} material={neonCobalt} castShadow={false} />
      <B args={[0.035, 0.035, a * 2 + 0.54]} position={[-a - 0.25, 0.08, 0]} material={neonCobalt} castShadow={false} />
      <B args={[0.035, 0.035, a * 2 + 0.54]} position={[a + 0.25, 0.08, 0]} material={neonCobalt} castShadow={false} />

      {/* Matte charcoal-slate canvas (#141724) */}
      <B args={[h * 2, 0.04, h * 2]} position={[0, dy + 0.05, 0]} material={ringCanvasMat} />

      {/* Illuminated Castoria Center-Ring Medallion */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, dy + 0.074, 0]} material={obsidianMatte}>
        <circleGeometry args={[0.72, 36]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, dy + 0.078, 0]} material={neonCobalt}>
        <ringGeometry args={[0.72, 0.86, 48]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, dy + 0.08, 0]} material={champagneGold}>
        <ringGeometry args={[0.46, 0.53, 40]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, dy + 0.081, 0]} material={neonEmerald}>
        <ringGeometry args={[0.16, 0.21, 24]} />
      </mesh>

      {/* 4 Sculpted Metallic Corner Posts color-coded diagonally */}
      {posts.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <B args={[0.3, 0.08, 0.3]} position={[0, dy + 0.08, 0]} material={obsidianMatte} />
          <mesh position={[0, dy + 0.82, 0]} material={titaniumTrim} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 1.48, 16]} />
          </mesh>
          {/* Glowing cap ring + collar */}
          <mesh position={[0, dy + 1.46, 0]} material={obsidianMatte} castShadow>
            <cylinderGeometry args={[0.135, 0.135, 0.28, 16]} />
          </mesh>
          <mesh position={[0, dy + 1.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={p.accent}>
            <torusGeometry args={[0.13, 0.02, 10, 24]} />
          </mesh>
          <mesh position={[0, dy + 1.32, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
            <torusGeometry args={[0.138, 0.014, 8, 24]} />
          </mesh>
        </group>
      ))}

      {/* Glowing Neon Championship Ropes (3 tiers: emerald top, cobalt mid, periwinkle bottom) */}
      {ropeTiers.map((tier) => (
        <group key={tier.y}>
          <mesh position={[0, dy + tier.y, -a]} rotation={[0, 0, Math.PI / 2]} material={tier.material}>
            <cylinderGeometry args={[0.024, 0.024, a * 2, 10]} />
          </mesh>
          <mesh position={[0, dy + tier.y, a]} rotation={[0, 0, Math.PI / 2]} material={tier.material}>
            <cylinderGeometry args={[0.024, 0.024, a * 2, 10]} />
          </mesh>
          <mesh position={[-a, dy + tier.y, 0]} rotation={[Math.PI / 2, 0, 0]} material={tier.material}>
            <cylinderGeometry args={[0.024, 0.024, a * 2, 10]} />
          </mesh>
          <mesh position={[a, dy + tier.y, 0]} rotation={[Math.PI / 2, 0, 0]} material={tier.material}>
            <cylinderGeometry args={[0.024, 0.024, a * 2, 10]} />
          </mesh>
        </group>
      ))}

      {/* Chamfered steel entry steps (south side) */}
      <B args={[1.45, 0.18, 0.52]} position={[0, 0.09, a + 0.56]} material={brushedSteel} />
      <B args={[1.45, 0.025, 0.04]} position={[0, 0.19, a + 0.8]} material={champagneGold} castShadow={false} />
      <B args={[1.45, 0.18, 0.44]} position={[0, 0.28, a + 0.34]} material={obsidianMatte} />
      <B args={[1.45, 0.025, 0.04]} position={[0, 0.38, a + 0.54]} material={champagneGold} castShadow={false} />

      {/* Sculpted velvetObsidian & gold corner stools */}
      {posts.map((p, i) => (
        <group key={`stool-${i}`} position={[p.x * 0.72, dy + 0.12, p.z * 0.72]}>
          <mesh material={velvetObsidian} castShadow>
            <cylinderGeometry args={[0.17, 0.19, 0.22, 14]} />
          </mesh>
          <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
            <torusGeometry args={[0.17, 0.01, 8, 20]} />
          </mesh>
        </group>
      ))}

      {/* Polished champagneGold Ring Bell + Brushed Steel Frame (north apron) */}
      <group position={[0, dy + 1.32, -a - 0.18]}>
        <B args={[0.055, 0.9, 0.055]} position={[-0.36, 0, 0]} material={brushedSteel} />
        <B args={[0.055, 0.9, 0.055]} position={[0.36, 0, 0]} material={brushedSteel} />
        <B args={[0.8, 0.05, 0.05]} position={[0, 0.42, 0]} material={brushedSteel} />
        <mesh position={[0, 0.14, 0.08]} material={champagneGold} castShadow>
          <sphereGeometry args={[0.16, 18, 14]} />
        </mesh>
        <mesh position={[0.22, 0.28, 0.05]} rotation={[0, 0, 0.42]} material={brushedSteel}>
          <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
        </mesh>
      </group>
    </group>
  );
}

/** Overhead Fight-Night Light Truss at y = 2.88 above ring */
function FightNightTruss() {
  const halfSpan = GYM_RING.apron + 0.2;
  const len = halfSpan * 2;
  const canSpots: { x: number; z: number; rx: number; rz: number }[] = [
    { x: -1.4, z: -halfSpan, rx: 0.38, rz: 0 },
    { x: 1.4, z: -halfSpan, rx: 0.38, rz: 0 },
    { x: -1.4, z: halfSpan, rx: -0.38, rz: 0 },
    { x: 1.4, z: halfSpan, rx: -0.38, rz: 0 },
    { x: -halfSpan, z: -1.4, rx: 0, rz: -0.38 },
    { x: -halfSpan, z: 1.4, rx: 0, rz: -0.38 },
    { x: halfSpan, z: -1.4, rx: 0, rz: 0.38 },
    { x: halfSpan, z: 1.4, rx: 0, rz: 0.38 },
  ];

  return (
    <group position={[GYM_RING.cx, 2.88, GYM_RING.cz]}>
      {/* Brushed titanium square aluminum box-truss frame (double rail) */}
      {[-0.08, 0.08].map((ty, idx) => (
        <group key={idx} position={[0, ty, 0]}>
          <B args={[len, 0.05, 0.06]} position={[0, 0, -halfSpan]} material={titaniumTrim} castShadow={false} />
          <B args={[len, 0.05, 0.06]} position={[0, 0, halfSpan]} material={titaniumTrim} castShadow={false} />
          <B args={[0.06, 0.05, len]} position={[-halfSpan, 0, 0]} material={titaniumTrim} castShadow={false} />
          <B args={[0.06, 0.05, len]} position={[halfSpan, 0, 0]} material={titaniumTrim} castShadow={false} />
        </group>
      ))}
      {/* Corner truss vertical connectors */}
      {[
        [-halfSpan, -halfSpan],
        [halfSpan, -halfSpan],
        [-halfSpan, halfSpan],
        [halfSpan, halfSpan],
      ].map(([tx, tz], i) => (
        <B key={i} args={[0.1, 0.24, 0.1]} position={[tx, 0, tz]} material={titaniumTrim} castShadow={false} />
      ))}

      {/* Inner neonCobalt & neonEmerald linear LED chase bars */}
      <B args={[len - 0.5, 0.028, 0.028]} position={[0, -0.1, -halfSpan + 0.12]} material={neonCobalt} castShadow={false} />
      <B args={[len - 0.5, 0.028, 0.028]} position={[0, -0.1, halfSpan - 0.12]} material={neonCobalt} castShadow={false} />
      <B args={[0.028, 0.028, len - 0.5]} position={[-halfSpan + 0.12, -0.1, 0]} material={neonEmerald} castShadow={false} />
      <B args={[0.028, 0.028, len - 0.5]} position={[halfSpan - 0.12, -0.1, 0]} material={neonEmerald} castShadow={false} />

      {/* 8 Sleek Black Theatrical Can Spotlights with Bright Glowing Lenses */}
      {canSpots.map((c, i) => (
        <group key={i} position={[c.x, -0.16, c.z]} rotation={[c.rx, 0, c.rz]}>
          <mesh material={obsidianMatte}>
            <cylinderGeometry args={[0.1, 0.14, 0.26, 14]} />
          </mesh>
          <mesh position={[0, -0.125, 0]} material={canLensGlow}>
            <cylinderGeometry args={[0.115, 0.115, 0.025, 14]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Matte-obsidian & champagneGold Dumbbell Rack */
function WeightRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <B args={[1.36, 0.07, 0.48]} position={[0, 0.035, 0]} material={obsidianMatte} />
      <B args={[0.07, 1.55, 0.07]} position={[-0.58, 0.8, 0]} material={obsidianMatte} />
      <B args={[0.07, 1.55, 0.07]} position={[0.58, 0.8, 0]} material={obsidianMatte} />
      {[0.44, 0.84, 1.24].map((ry) => (
        <group key={ry}>
          <B args={[1.18, 0.035, 0.14]} position={[0, ry - 0.04, 0]} material={champagneGold} />
          {[-0.4, -0.14, 0.14, 0.4].map((dx, i) => {
            const r = 0.075 + (i % 2) * 0.022;
            return (
              <group key={i} position={[dx, ry + 0.04, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={obsidianMatte} castShadow>
                  <cylinderGeometry args={[r, r, 0.06, 12]} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.09]} material={champagneGold}>
                  <cylinderGeometry args={[0.016, 0.016, 0.18, 8]} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.18]} material={obsidianMatte} castShadow>
                  <cylinderGeometry args={[r, r, 0.06, 12]} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
}

/** Sculpted velvetObsidian & champagneGold Training Bench */
function TrainingBench({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <B args={[1.48, 0.11, 0.4]} position={[0, 0.48, 0]} material={velvetObsidian} />
      <B args={[1.42, 0.03, 0.34]} position={[0, 0.41, 0]} material={champagneGold} />
      <B args={[0.06, 0.41, 0.34]} position={[-0.54, 0.205, 0]} material={obsidianMatte} />
      <B args={[0.06, 0.41, 0.34]} position={[0.54, 0.205, 0]} material={obsidianMatte} />
    </group>
  );
}

/** Tiered obsidianMatte + velvetObsidian VIP Fight-Side Bleachers */
function VipBleacher({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Lower tier */}
      <B args={[1.18, 0.52, 8.6]} position={[0, 0.26, 0]} material={obsidianMatte} />
      <B args={[0.88, 0.1, 8.3]} position={[0.06, 0.57, 0]} material={velvetObsidian} />
      <B args={[0.03, 0.03, 8.6]} position={[0.59, 0.52, 0]} material={champagneGold} castShadow={false} />
      <B args={[0.03, 0.03, 8.5]} position={[0.6, 0.06, 0]} material={neonCobalt} castShadow={false} />

      {/* Upper VIP tier */}
      <B args={[1.18, 0.54, 8.6]} position={[-0.58, 0.78, 0]} material={obsidianMatte} />
      <B args={[0.88, 0.1, 8.3]} position={[-0.52, 1.1, 0]} material={velvetObsidian} />
      <B args={[0.03, 0.03, 8.6]} position={[0.01, 1.05, 0]} material={champagneGold} castShadow={false} />
      <B args={[0.03, 0.03, 8.5]} position={[0.02, 0.56, 0]} material={neonCobalt} castShadow={false} />

      {/* Architectural back rail */}
      <B args={[0.14, 1.32, 8.6]} position={[-1.12, 0.66, 0]} material={obsidianFluted} />
      <B args={[0.16, 0.035, 8.62]} position={[-1.12, 1.34, 0]} material={champagneGold} castShadow={false} />
    </group>
  );
}

/** Tall smokedGlass backlit locker monolith */
function LockerMonolith({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <B args={[1.18, 2.28, 0.58]} position={[0, 1.14, 0]} material={obsidianMatte} />
      <B args={[1.08, 2.14, 0.04]} position={[0, 1.14, 0.29]} material={smokedGlass} castShadow={false} />
      <B args={[0.03, 0.52, 0.04]} position={[0.38, 1.16, 0.33]} material={champagneGold} />
      {/* Interior recessed neonCobalt backlight strip */}
      <B args={[0.03, 1.98, 0.03]} position={[-0.46, 1.14, 0.24]} material={neonCobalt} castShadow={false} />
      <B args={[1.22, 0.04, 0.62]} position={[0, 2.3, 0]} material={champagneGold} castShadow={false} />
    </group>
  );
}

/**
 * Floor 1 — High-Fashion Underground Fight Club
 * Strict Light Budget: MAX 2 local pointLights, ZERO spotLight/ambient/hemisphere.
 */
export function BoxingGym() {
  const y = floorY(1);

  return (
    <group position={[0, y, 0]}>
      {/* STRICT MAX 2 local pointLights */}
      <pointLight
        position={[GYM_RING.cx, 2.75, GYM_RING.cz]}
        color="#eef4ff"
        intensity={14}
        distance={16}
        decay={2}
        castShadow={false}
      />
      <pointLight
        position={[GYM_RING.cx - 4.2, 2.2, GYM_RING.cz + 2.4]}
        color="#3c3cfa"
        intensity={6}
        distance={14}
        decay={2}
        castShadow={false}
      />

      {/* Base slab */}
      <B
        args={[width - 0.8, 0.12, depth - 0.8]}
        position={[cx, -0.02, cz]}
        material={obsidianMatte}
        castShadow={false}
      />

      {/* Matte rubberGym athletic floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, 0.024, cz]}
        receiveShadow
        material={rubberGym}
      >
        <planeGeometry args={[width - 1.2, depth - 1.2]} />
      </mesh>

      {/* Crisp glowing neonCobalt & neonEmerald court markings */}
      <B args={[width - 4.2, 0.008, 0.045]} position={[cx, 0.028, z0 + 2.6]} material={neonEmerald} castShadow={false} />
      <B args={[width - 4.2, 0.008, 0.045]} position={[cx, 0.028, z1 - 2.3]} material={neonCobalt} castShadow={false} />
      <B args={[0.045, 0.008, depth - 5.0]} position={[x0 + 4.4, 0.028, cz]} material={neonCobalt} castShadow={false} />
      <B args={[0.045, 0.008, depth - 5.0]} position={[x1 - 6.8, 0.028, cz]} material={neonEmerald} castShadow={false} />
      {/* Ring approach court border */}
      <B args={[GYM_RING.apron * 2 + 2.4, 0.008, 0.04]} position={[GYM_RING.cx, 0.028, GYM_RING.cz - GYM_RING.apron - 1.2]} material={neonCobalt} castShadow={false} />
      <B args={[GYM_RING.apron * 2 + 2.4, 0.008, 0.04]} position={[GYM_RING.cx, 0.028, GYM_RING.cz + GYM_RING.apron + 1.2]} material={neonCobalt} castShadow={false} />

      {/* Underground obsidianMatte & obsidianFluted cutaway walls */}
      <B args={[width - 1.2, 2.85, 0.22]} position={[cx, 1.4, z0 + 0.45]} material={obsidianMatte} />
      <B args={[0.22, 2.85, depth - 1.4]} position={[x0 + 0.45, 1.4, cz]} material={obsidianMatte} />
      {/* Partial east wall leaving escalator gap */}
      <B args={[0.22, 2.85, depth * 0.45]} position={[x1 - 0.55, 1.4, cz - 5]} material={obsidianMatte} />

      {/* Interior obsidianFluted acoustic feature panels */}
      <B args={[width * 0.74, 2.65, 0.14]} position={[cx - 1.6, 1.32, z0 + 0.75]} material={obsidianFluted} />
      <B args={[0.14, 2.65, depth * 0.72]} position={[x0 + 0.85, 1.32, cz - 0.4]} material={obsidianFluted} />

      {/* Structural titaniumTrim steel I-beam columns */}
      {[-13, -7, -1, 5, 11].map((bx) => (
        <group key={`nb-${bx}`} position={[cx + bx, 1.42, z0 + 0.86]}>
          <B args={[0.22, 2.84, 0.06]} position={[0, 0, 0.06]} material={titaniumTrim} />
          <B args={[0.08, 2.84, 0.14]} position={[0, 0, 0]} material={darkMetal} />
        </group>
      ))}
      {[-6, 0, 6].map((bz) => (
        <group key={`wb-${bz}`} position={[x0 + 0.96, 1.42, cz + bz]}>
          <B args={[0.06, 2.84, 0.22]} position={[0.06, 0, 0]} material={titaniumTrim} />
          <B args={[0.14, 2.84, 0.08]} position={[0, 0, 0]} material={darkMetal} />
        </group>
      ))}

      {/* Smoked glass south storefront */}
      <B args={[11, 2.45, 0.06]} position={[cx - 4, 1.3, z1 - 1.1]} material={smokedGlass} castShadow={false} />
      <B args={[8, 2.45, 0.06]} position={[cx + 7, 1.3, z1 - 1.1]} material={smokedGlass} castShadow={false} />
      <B args={[0.12, 2.55, 0.12]} position={[cx + 1.5, 1.3, z1 - 1.1]} material={titaniumTrim} />
      <B args={[0.12, 2.55, 0.12]} position={[cx - 9.5, 1.3, z1 - 1.1]} material={titaniumTrim} />
      <B args={[0.12, 2.55, 0.12]} position={[cx + 11, 1.3, z1 - 1.1]} material={titaniumTrim} />

      {/* Entrance doors + dramatic backlit CANDLE GYM · FIGHT CLUB sign */}
      <group position={[cx - 2, 0, z1 - 1.05]}>
        <B args={[1.68, 2.28, 0.1]} position={[0, 1.14, 0]} material={obsidianMatte} />
        <B args={[0.72, 2.15, 0.06]} position={[-0.38, 1.12, 0.04]} material={obsidianFluted} />
        <B args={[0.72, 2.15, 0.06]} position={[0.38, 1.12, 0.04]} material={obsidianFluted} />
        <B args={[0.03, 0.45, 0.04]} position={[-0.08, 1.15, 0.09]} material={champagneGold} />
        <B args={[0.03, 0.45, 0.04]} position={[0.08, 1.15, 0.09]} material={champagneGold} />
        <Text
          position={[0, 2.58, 0.16]}
          fontSize={0.32}
          color="#eef2ff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.015}
          outlineColor="#3c3cfa"
          letterSpacing={0.14}
        >
          CANDLE GYM · FIGHT CLUB
        </Text>
        <B args={[5.4, 0.045, 0.06]} position={[0, 2.33, 0.1]} material={neonCobalt} castShadow={false} />
        <B args={[2.8, 0.03, 0.05]} position={[0, 2.25, 0.1]} material={neonEmerald} castShadow={false} />
      </group>

      {/* Hero Centerpiece Ring + Overhead Fight-Night Light Truss */}
      <BoxingRing />
      <FightNightTruss />

      {/* Tiered VIP Fight-Side Bleachers (west) */}
      <VipBleacher position={[x0 + 2.6, 0, cz + 0.5]} />

      {/* North Heavy Bag Gantry Beam + Heavy Bags + Speed Bags */}
      <B args={[5.6, 0.14, 0.16]} position={[cx - 0.15, 2.56, z0 + 1.5]} material={obsidianMatte} />
      <B args={[5.6, 0.03, 0.18]} position={[cx - 0.15, 2.48, z0 + 1.5]} material={titaniumTrim} castShadow={false} />
      <SpeedBag position={[cx - 8, 0, z0 + 1.35]} accent={neonEmerald} />
      <SpeedBag position={[cx - 6.2, 0, z0 + 1.35]} accent={neonCobalt} />
      <SpeedBag position={[cx - 4.4, 0, z0 + 1.35]} accent={neonEmerald} />
      <HeavyBag position={[cx - 1.5, 0, z0 + 1.5]} />
      <HeavyBag position={[cx + 1.2, 0, z0 + 1.5]} />

      {/* Backlit Locker Monoliths + Obsidian Glove Display Shelf (north-east) */}
      <LockerMonolith position={[cx + 5.4, 0, z0 + 1.08]} />
      <LockerMonolith position={[cx + 6.85, 0, z0 + 1.08]} />
      <LockerMonolith position={[cx + 8.3, 0, z0 + 1.08]} />

      <B args={[1.9, 0.06, 0.42]} position={[cx + 10.2, 1.35, z0 + 1.12]} material={obsidianMarble} />
      {([-0.5, 0, 0.5] as const).map((gx, i) => (
        <mesh
          key={gx}
          position={[cx + 10.2 + gx, 1.47, z0 + 1.16]}
          rotation={[0.2, 0, 0.25]}
          material={i === 1 ? champagneGold : matteLeatherMat}
          castShadow
        >
          <boxGeometry args={[0.22, 0.14, 0.28]} />
        </mesh>
      ))}

      {/* Architectural smoked-glass & obsidian partition */}
      <B args={[0.14, 2.55, 5.8]} position={[cx + 4.1, 1.275, z0 + 3.6]} material={obsidianMatte} />
      <B args={[0.04, 2.1, 4.4]} position={[cx + 4.1, 1.35, z0 + 3.6]} material={smokedGlass} castShadow={false} />

      {/* East Matte-Obsidian & ChampagneGold Dumbbell Racks + Training Benches */}
      <WeightRack position={[x1 - 3.2, 0, cz - 4]} />
      <WeightRack position={[x1 - 3.2, 0, cz - 1.2]} />
      <WeightRack position={[x1 - 3.2, 0, cz + 1.6]} />
      <TrainingBench position={[x1 - 5.2, 0, cz - 3.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz - 1.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz + 0.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz + 2.5]} />

      {/* North wall neon accent rail */}
      <B args={[14.5, 0.04, 0.04]} position={[cx - 1.8, 2.52, z0 + 0.94]} material={neonCobalt} castShadow={false} />

      {/* Floor label */}
      <Text
        position={[cx + 10, 2.6, cz + 6]}
        fontSize={0.26}
        color="#8b93ff"
        anchorX="center"
        letterSpacing={0.14}
        outlineWidth={0.012}
        outlineColor="#070810"
      >
        FLOOR 1 · FIGHT CLUB
      </Text>
    </group>
  );
}
