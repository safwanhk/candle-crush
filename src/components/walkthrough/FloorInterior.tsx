"use client";

import { Html } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { FloorSpace } from "@/data/floorSpaces";
import { CHARACTER_LOGOS } from "@/data/logos";
import { useWorld } from "@/context/WorldContext";

function propColor(kind: string, accent: string) {
  switch (kind) {
    case "booth":
      return "#1a1220";
    case "stage":
      return "#2a181c";
    case "screen":
      return accent;
    case "sofa":
      return "#3a2a22";
    case "bar":
      return "#2c2218";
    case "plant":
      return "#1f3a28";
    case "pillar":
      return "#3a322c";
    default:
      return "#2a2420";
  }
}

export function FloorInterior({ space }: { space: FloorSpace }) {
  const { findCharacter, openCharacter } = useWorld();
  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: space.floorColor,
        roughness: 0.92,
        metalness: 0.04,
      }),
    [space.floorColor],
  );
  const wallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: space.wallColor,
        roughness: 0.88,
        metalness: 0.05,
      }),
    [space.wallColor],
  );
  const ceilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0e0c0b",
        roughness: 1,
        metalness: 0,
      }),
    [],
  );

  const W = space.halfW * 2;
  const D = space.halfD * 2;
  const H = space.wallH;

  return (
    <group>
      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        material={floorMat}
      >
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* Ceiling (skip open rooftop feel — keep low) */}
      {space.id !== "rooftop" ? (
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, H, 0]}
          material={ceilMat}
        >
          <planeGeometry args={[W, D]} />
        </mesh>
      ) : null}

      {/* Walls */}
      <mesh position={[0, H / 2, -space.halfD]} material={wallMat}>
        <boxGeometry args={[W, H, 0.22]} />
      </mesh>
      <mesh position={[0, H / 2, space.halfD]} material={wallMat}>
        <boxGeometry args={[W, H, 0.22]} />
      </mesh>
      <mesh position={[-space.halfW, H / 2, 0]} material={wallMat}>
        <boxGeometry args={[0.22, H, D]} />
      </mesh>
      <mesh position={[space.halfW, H / 2, 0]} material={wallMat}>
        <boxGeometry args={[0.22, H, D]} />
      </mesh>

      {/* Accent skirting */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.min(W, D) * 0.18, Math.min(W, D) * 0.22, 48]} />
        <meshBasicMaterial
          color={space.accent}
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Zone floor marks */}
      {space.zones.map((z) => (
        <group key={z.id} position={[z.x, 0.02, z.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[z.w, z.d]} />
            <meshBasicMaterial
              color={space.accent}
              transparent
              opacity={0.07}
              depthWrite={false}
            />
          </mesh>
          <Html position={[0, 0.15, z.d / 2 - 0.2]} center distanceFactor={10}>
            <div
              className="pointer-events-none whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[9px] tracking-[0.12em] uppercase backdrop-blur-sm"
              style={{
                borderColor: `${space.accent}55`,
                color: space.accent,
                background: "rgba(8,6,5,0.72)",
              }}
            >
              {z.name}
            </div>
          </Html>
        </group>
      ))}

      {/* Props */}
      {space.props.map((p) => (
        <mesh
          key={p.id}
          position={[p.x, p.h / 2, p.z]}
          rotation={[0, p.rotY ?? 0, 0]}
          castShadow
        >
          <boxGeometry args={[p.w, p.h, p.d]} />
          <meshStandardMaterial
            color={propColor(p.kind, space.accent)}
            roughness={p.kind === "screen" ? 0.25 : 0.75}
            metalness={p.kind === "screen" ? 0.4 : 0.08}
            emissive={p.kind === "screen" ? space.accent : "#000"}
            emissiveIntensity={p.kind === "screen" ? 0.45 : 0}
          />
        </mesh>
      ))}

      {/* Resident billboards */}
      {space.residents.map((id, i) => {
        const c = findCharacter(id);
        if (!c) return null;
        const angle = (i / Math.max(1, space.residents.length)) * Math.PI * 2;
        const radius = Math.min(space.halfW, space.halfD) * 0.45;
        const x =
          space.zones[i % space.zones.length]?.x ??
          Math.cos(angle) * radius;
        const z =
          (space.zones[i % space.zones.length]?.z ??
            Math.sin(angle) * radius) + (i % 2 === 0 ? 0.8 : -0.6);
        const src = CHARACTER_LOGOS[id];
        return (
          <group key={id} position={[x, 0, z]}>
            <mesh position={[0, 1.05, 0]}>
              <cylinderGeometry args={[0.22, 0.28, 1.5, 12]} />
              <meshStandardMaterial color={c.accent} roughness={0.6} />
            </mesh>
            <Html position={[0, 2.05, 0]} center distanceFactor={8}>
              <button
                type="button"
                className="flex flex-col items-center border-0 bg-transparent p-0"
                onClick={() => openCharacter(id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  width={52}
                  height={52}
                  className="rounded-full border-2 object-cover shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
                  style={{ borderColor: c.color }}
                  draggable={false}
                />
                <span className="mt-1 text-[11px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {c.name}
                </span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
