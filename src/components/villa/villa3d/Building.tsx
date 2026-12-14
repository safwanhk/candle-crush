"use client";

import { useMemo, type ReactNode } from "react";
import type { Material } from "three";
import { BUILDING } from "@/data/venues";
import { mat } from "@/components/villa/villa3d/textures";
import { EscalatorBank } from "@/components/villa/villa3d/EscalatorBank";
import { ElevatorShaft } from "@/components/villa/villa3d/ElevatorShaft";
import { BoxingGym } from "@/components/villa/villa3d/BoxingGym";
import { CoffeeShop } from "@/components/villa/villa3d/CoffeeShop";
import { Floor3Open } from "@/components/villa/villa3d/OpenFloors";

const { floorH, loungeFloor, x0, x1, z0, z1, cx, cz, width, depth } = BUILDING;

const FLOOR_ACCENTS = ["#f0b45a", "#ff3b3b", "#ff5c39", "#d6a3ff"] as const;

function Box({
  args,
  position,
  material,
  castShadow = true,
  receiveShadow = true,
}: {
  args: [number, number, number];
  position?: [number, number, number];
  material: Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  return (
    <mesh
      position={position}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      material={material}
    >
      <boxGeometry args={args} />
    </mesh>
  );
}

/** Thin Singularity platform under the lounge — no dollhouse tower shell */
function LoungePlatform({ y }: { y: number }) {
  const pad = useMemo(
    () => mat("#1a1c22", { roughness: 0.92, metalness: 0.05 }),
    [],
  );
  const edge = useMemo(
    () => mat("#2a2d36", { roughness: 0.7, metalness: 0.15 }),
    [],
  );
  return (
    <group>
      <Box
        args={[width + 1.6, 0.18, depth + 1.6]}
        position={[cx, y - 0.09, cz]}
        material={pad}
      />
      <Box
        args={[width + 1.85, 0.06, 0.12]}
        position={[cx, y + 0.01, z0 - 0.55]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[width + 1.85, 0.06, 0.12]}
        position={[cx, y + 0.01, z1 + 0.55]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[0.12, 0.06, depth + 1.85]}
        position={[x0 - 0.55, y + 0.01, cz]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[0.12, 0.06, depth + 1.85]}
        position={[x1 + 0.55, y + 0.01, cz]}
        material={edge}
        castShadow={false}
      />
    </group>
  );
}

export function Building({ children }: { children: ReactNode }) {
  const loungeY = loungeFloor * floorH;

  return (
    <group>
      {/* Invisible walk slabs on other floors — gameplay only */}
      {[0, 1, 3].map((i) => (
        <mesh
          key={`walk-slab-${i}`}
          position={[cx, i * floorH - 0.05, cz]}
          visible={false}
        >
          <boxGeometry args={[width, 0.1, depth]} />
          <meshBasicMaterial />
        </mesh>
      ))}

      <LoungePlatform y={loungeY} />

      {[0, 1, 3].map((i) => (
        <pointLight
          key={`floor-wash-${i}`}
          position={[cx, i * floorH + 2.4, cz]}
          intensity={i === 0 ? 9 : 6.5}
          distance={18}
          decay={2}
          color={i === 0 ? "#ffc898" : i === 1 ? "#ff98a8" : "#8a9aff"}
        />
      ))}
      <pointLight
        position={[cx, loungeY + 2.55, cz]}
        intensity={8}
        distance={20}
        decay={2}
        color="#3c3cfa"
      />

      {/* Floor 0 café + Floor 1 boxing gym + Floor 3 upper */}
      <CoffeeShop />
      <BoxingGym />
      <Floor3Open />

      {/* Floor 2 Singularity lounge */}
      <group position={[0, loungeY, 0]}>{children}</group>

      {/* Floor enter markers — east edge pills */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={`mark-${i}`}
          position={[x1 + 0.55, i * floorH + 0.35, cz]}
          onClick={(e) => {
            e.stopPropagation();
            window.dispatchEvent(
              new CustomEvent("cc-enter-building-floor", {
                detail: { floor: i },
              }),
            );
          }}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <boxGeometry args={[0.14, 0.28, 1.1]} />
          <meshStandardMaterial
            color="#000"
            emissive={FLOOR_ACCENTS[i]}
            emissiveIntensity={i === 2 ? 1.4 : 0.85}
            roughness={0.4}
          />
        </mesh>
      ))}

      <ElevatorShaft />

      {/* Cast still hops on the old bank — kept out of the shot */}
      <group visible={false}>
        <EscalatorBank />
      </group>
    </group>
  );
}
