"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { BUILDING } from "@/data/venues";
import { ELEVATOR } from "@/components/villa/villa3d/escalators";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import {
  brushedSteel,
  darkMetal,
  glassWindow,
} from "@/components/villa/villa3d/materials";
import { walkPoseRef } from "@/lib/walkPose";

const ACCENTS = ["#f0b45a", "#ff3b3b", "#3c3cfa", "#d6a3ff"] as const;

/** Glass shaft on the east side. The cabin follows the player while they ride. */
export function ElevatorShaft() {
  const car = useRef<Group>(null);
  const top = BUILDING.floorH * 3 + 2.35;
  const half = ELEVATOR.cabin * 0.5;

  useFrame(() => {
    const carGroup = car.current;
    if (!carGroup) return;
    const pose = walkPoseRef.current;
    const target = pose ? pose.y : floorY(2);
    carGroup.position.y += (target - carGroup.position.y) * 0.18;
  });

  return (
    <group position={[ELEVATOR.x, 0, ELEVATOR.z]}>
      {(
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const
      ).map(([sx, sz], i) => (
        <mesh
          key={`rail-${i}`}
          position={[sx * half, top / 2, sz * half]}
          material={darkMetal}
        >
          <boxGeometry args={[0.07, top, 0.07]} />
        </mesh>
      ))}

      {([-1, 1] as const).map((side) => (
        <mesh
          key={`glass-${side}`}
          position={[side * (half + 0.02), top / 2, 0]}
          material={glassWindow}
        >
          <boxGeometry args={[0.04, top - 0.4, ELEVATOR.cabin]} />
        </mesh>
      ))}

      {[0, 1, 2, 3].map((i) => (
        <group key={`landing-${i}`} position={[0, floorY(i as 0 | 1 | 2 | 3), 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[0.42, 0.62, 28]} />
            <meshBasicMaterial color={ACCENTS[i]} transparent opacity={0.9} />
          </mesh>
          <mesh position={[half + 0.16, 1.15, 0]} material={brushedSteel}>
            <boxGeometry args={[0.06, 0.22, 0.22]} />
          </mesh>
          <mesh position={[half + 0.2, 1.15, 0]}>
            <boxGeometry args={[0.02, 0.08, 0.08]} />
            <meshBasicMaterial color={ACCENTS[i]} />
          </mesh>
        </group>
      ))}

      <group ref={car} position={[0, floorY(2), 0]}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.05, 0]}
          material={brushedSteel}
        >
          <circleGeometry args={[half * 0.9, 24]} />
        </mesh>
        <mesh position={[0, 2.28, 0]}>
          <boxGeometry args={[ELEVATOR.cabin * 0.7, 0.04, 0.08]} />
          <meshBasicMaterial color="#3c3cfa" />
        </mesh>
      </group>
    </group>
  );
}
