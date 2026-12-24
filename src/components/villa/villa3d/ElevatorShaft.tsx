"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { BUILDING } from "@/data/venues";
import { ELEVATOR } from "@/components/villa/villa3d/escalators";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import {
  champagneGold,
  darkMetal,
  neonCobalt,
  neonMat,
  neonPeriwinkle,
  obsidianMarble,
  obsidianMatte,
  smokedGlass,
  titaniumTrim,
} from "@/components/villa/villa3d/materials";
import { walkPoseRef } from "@/lib/walkPose";

const ACCENTS = ["#FFD166", "#14F195", "#3c3cfa", "#9945FF"] as const;

/** Panoramic glass elevator shaft on the east side. Cabin follows the player while they ride. */
export function ElevatorShaft({
  shell = true,
}: {
  /** Off when the building model already includes the shaft. */
  shell?: boolean;
}) {
  const car = useRef<Group>(null);
  const top = BUILDING.floorH * 3 + 2.65;
  const half = ELEVATOR.cabin * 0.5;
  const transomSize = ELEVATOR.cabin + 0.14;

  const accentMats = useMemo(
    () => ACCENTS.map((hex) => neonMat(hex, 2.2)),
    [],
  );

  useFrame(() => {
    const carGroup = car.current;
    if (!carGroup) return;
    const pose = walkPoseRef.current;
    const target = pose ? pose.y : floorY(2);
    carGroup.position.y += (target - carGroup.position.y) * 0.18;
  });

  return (
    <group position={[ELEVATOR.x, 0, ELEVATOR.z]}>
      {shell && (
      <>
      {/* 4 brushed champagne-gold corner guide rails + inner darkMetal structural T-beams */}
      {(
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const
      ).map(([sx, sz], i) => (
        <group key={`rail-${i}`} position={[sx * half, top / 2, sz * half]}>
          {/* Outer champagne-gold guide rail */}
          <mesh material={champagneGold}>
            <boxGeometry args={[0.075, top, 0.075]} />
          </mesh>
          {/* Inner darkMetal structural T-beam flanges */}
          <mesh
            position={[-sx * 0.055, 0, 0]}
            material={darkMetal}
          >
            <boxGeometry args={[0.05, top - 0.1, 0.12]} />
          </mesh>
          <mesh
            position={[0, 0, -sz * 0.055]}
            material={darkMetal}
          >
            <boxGeometry args={[0.12, top - 0.1, 0.05]} />
          </mesh>
        </group>
      ))}

      {/* 2 continuous vertical neonCobalt energy rails */}
      <mesh
        position={[half - 0.06, top / 2, -half + 0.14]}
        material={neonCobalt}
      >
        <boxGeometry args={[0.035, top - 0.25, 0.035]} />
      </mesh>
      <mesh
        position={[half - 0.06, top / 2, half - 0.14]}
        material={neonCobalt}
      >
        <boxGeometry args={[0.035, top - 0.25, 0.035]} />
      </mesh>

      {/* Panoramic smokedGlass curtain panels (east, west, north) */}
      <mesh
        position={[half + 0.025, top / 2, 0]}
        material={smokedGlass}
      >
        <boxGeometry args={[0.035, top - 0.2, ELEVATOR.cabin]} />
      </mesh>
      <mesh
        position={[-half - 0.025, top / 2, 0]}
        material={smokedGlass}
      >
        <boxGeometry args={[0.035, top - 0.2, ELEVATOR.cabin]} />
      </mesh>
      <mesh
        position={[0, top / 2, -half - 0.025]}
        material={smokedGlass}
      >
        <boxGeometry args={[ELEVATOR.cabin, top - 0.2, 0.035]} />
      </mesh>

      {/* Titanium horizontal transom rings at each floor slab + top */}
      {[0, 1, 2, 3].map((i) => {
        const y = floorY(i as 0 | 1 | 2 | 3);
        return (
          <group key={`transom-${i}`} position={[0, y, 0]}>
            <mesh position={[0, 0, -half - 0.03]} material={titaniumTrim}>
              <boxGeometry args={[transomSize, 0.075, 0.06]} />
            </mesh>
            <mesh position={[0, 0, half + 0.03]} material={titaniumTrim}>
              <boxGeometry args={[transomSize, 0.075, 0.06]} />
            </mesh>
            <mesh position={[half + 0.03, 0, 0]} material={titaniumTrim}>
              <boxGeometry args={[0.06, 0.075, transomSize]} />
            </mesh>
            <mesh position={[-half - 0.03, 0, 0]} material={titaniumTrim}>
              <boxGeometry args={[0.06, 0.075, transomSize]} />
            </mesh>
          </group>
        );
      })}

      {/* Glowing cobalt rooftop crown cap */}
      <group position={[0, top + 0.06, 0]}>
        <mesh material={obsidianMatte}>
          <boxGeometry args={[transomSize + 0.16, 0.16, transomSize + 0.16]} />
        </mesh>
        <mesh position={[0, 0.095, 0]} material={champagneGold}>
          <boxGeometry args={[transomSize + 0.22, 0.04, transomSize + 0.22]} />
        </mesh>
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonCobalt}>
          <torusGeometry args={[half * 1.18, 0.032, 10, 32]} />
        </mesh>
      </group>

      {/* Landing portals (0, 1, 2, 3) facing west (-X) */}
      {[0, 1, 2, 3].map((i) => {
        const y = floorY(i as 0 | 1 | 2 | 3);
        const portalW = ELEVATOR.cabin * 0.86;
        const portalH = 2.26;
        return (
          <group key={`landing-${i}`} position={[0, y, 0]}>
            {/* Dark obsidian portal frame facing west (-X) */}
            <mesh
              position={[-half - 0.07, portalH / 2, -portalW / 2 - 0.05]}
              material={obsidianMatte}
            >
              <boxGeometry args={[0.14, portalH, 0.1]} />
            </mesh>
            <mesh
              position={[-half - 0.07, portalH / 2, portalW / 2 + 0.05]}
              material={obsidianMatte}
            >
              <boxGeometry args={[0.14, portalH, 0.1]} />
            </mesh>
            <mesh
              position={[-half - 0.07, portalH + 0.06, 0]}
              material={obsidianMatte}
            >
              <boxGeometry args={[0.16, 0.14, portalW + 0.22]} />
            </mesh>
            {/* Champagne-gold portal lintel accent */}
            <mesh
              position={[-half - 0.13, portalH + 0.02, 0]}
              material={champagneGold}
            >
              <boxGeometry args={[0.04, 0.035, portalW + 0.16]} />
            </mesh>
            {/* Glowing threshold strip */}
            <mesh
              position={[-half - 0.12, 0.022, 0]}
              material={accentMats[i]}
            >
              <boxGeometry args={[0.08, 0.03, portalW]} />
            </mesh>
            {/* Luxury 4-floor brass call-button console with glowing floor-accent jewels */}
            <group position={[-half - 0.14, 1.15, portalW / 2 + 0.18]}>
              <mesh material={champagneGold}>
                <boxGeometry args={[0.048, 0.34, 0.125]} />
              </mesh>
              <mesh position={[-0.016, 0, 0]} material={obsidianMatte}>
                <boxGeometry args={[0.024, 0.3, 0.095]} />
              </mesh>
              {ACCENTS.map((_, btnIdx) => {
                const isHere = btnIdx === i;
                const yOff = -0.105 + btnIdx * 0.07;
                return (
                  <group key={`landing-btn-${i}-${btnIdx}`} position={[-0.03, yOff, 0]}>
                    <mesh
                      rotation={[0, 0, Math.PI / 2]}
                      material={champagneGold}
                    >
                      <cylinderGeometry
                        args={[isHere ? 0.024 : 0.019, isHere ? 0.024 : 0.019, 0.012, 12]}
                      />
                    </mesh>
                    <mesh position={[-0.008, 0, 0]} material={accentMats[btnIdx]}>
                      <octahedronGeometry args={[isHere ? 0.021 : 0.015, 0]} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          </group>
        );
      })}

      </>
      )}

      {/* Animated panoramic elevator car */}
      <group ref={car} position={[0, floorY(2), 0]}>
        {/* Octagonal obsidianMarble deck */}
        <mesh position={[0, 0.06, 0]} rotation={[0, Math.PI / 8, 0]} material={obsidianMarble}>
          <cylinderGeometry args={[half * 0.9, half * 0.92, 0.1, 8]} />
        </mesh>
        {/* Champagne-gold deck trim ring */}
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={champagneGold}>
          <torusGeometry args={[half * 0.89, 0.022, 8, 8]} />
        </mesh>
        {/* Under-car neonCobalt glow skirt */}
        <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={neonCobalt}>
          <torusGeometry args={[half * 0.86, 0.026, 8, 8]} />
        </mesh>

        {/* 3 translucent smokedGlass angled wall segments (east, north, south — open west) */}
        {/* East back panel */}
        <mesh position={[half * 0.78, 1.18, 0]} material={smokedGlass}>
          <boxGeometry args={[0.03, 2.08, ELEVATOR.cabin * 0.74]} />
        </mesh>
        {/* North-east angled panel */}
        <mesh
          position={[half * 0.2, 1.18, -half * 0.76]}
          rotation={[0, -0.18, 0]}
          material={smokedGlass}
        >
          <boxGeometry args={[ELEVATOR.cabin * 0.66, 2.08, 0.03]} />
        </mesh>
        {/* South-east angled panel */}
        <mesh
          position={[half * 0.2, 1.18, half * 0.76]}
          rotation={[0, 0.18, 0]}
          material={smokedGlass}
        >
          <boxGeometry args={[ELEVATOR.cabin * 0.66, 2.08, 0.03]} />
        </mesh>

        {/* Champagne-gold vertical mullions */}
        {(
          [
            [half * 0.78, -half * 0.62],
            [half * 0.78, half * 0.62],
            [-half * 0.42, -half * 0.76],
            [-half * 0.42, half * 0.76],
          ] as const
        ).map(([mx, mz], idx) => (
          <mesh
            key={`mullion-${idx}`}
            position={[mx, 1.18, mz]}
            material={champagneGold}
          >
            <cylinderGeometry args={[0.018, 0.018, 2.12, 8]} />
          </mesh>
        ))}

        {/* Interior 4-floor brass & obsidian elevator button console */}
        <group
          position={[half * 0.66, 1.16, half * 0.46]}
          rotation={[0, -Math.PI / 4, 0]}
        >
          <mesh material={champagneGold}>
            <boxGeometry args={[0.044, 0.42, 0.14]} />
          </mesh>
          <mesh position={[-0.014, 0, 0]} material={obsidianMatte}>
            <boxGeometry args={[0.022, 0.37, 0.106]} />
          </mesh>
          {ACCENTS.map((_, btnIdx) => {
            const yOff = -0.12 + btnIdx * 0.08;
            return (
              <group key={`car-btn-${btnIdx}`} position={[-0.028, yOff, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} material={champagneGold}>
                  <cylinderGeometry args={[0.024, 0.024, 0.012, 12]} />
                </mesh>
                <mesh position={[-0.008, 0, 0]} material={accentMats[btnIdx]}>
                  <octahedronGeometry args={[0.02, 0]} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Dark obsidian ceiling canopy + concentric neonPeriwinkle torus halo */}
        <mesh position={[0, 2.26, 0]} rotation={[0, Math.PI / 8, 0]} material={obsidianMatte}>
          <cylinderGeometry args={[half * 0.9, half * 0.92, 0.1, 8]} />
        </mesh>
        <mesh position={[0, 2.31, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={champagneGold}>
          <torusGeometry args={[half * 0.9, 0.02, 8, 8]} />
        </mesh>
        <mesh position={[0, 2.19, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonPeriwinkle}>
          <torusGeometry args={[half * 0.56, 0.024, 10, 32]} />
        </mesh>
        <mesh position={[0, 2.19, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonCobalt}>
          <torusGeometry args={[half * 0.28, 0.018, 8, 24]} />
        </mesh>
      </group>
    </group>
  );
}
