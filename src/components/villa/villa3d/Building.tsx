"use client";

import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { useWorld } from "@/context/WorldContext";
import { BUILDING } from "@/data/venues";
import {
  brickTex,
  glowMat,
  mat,
  nightSkyTex,
  snowTex,
  stoneTex,
} from "@/components/villa/villa3d/textures";
import { EscalatorBank } from "@/components/villa/villa3d/EscalatorBank";
import {
  Floor0Open,
  Floor1Open,
  Floor3Open,
} from "@/components/villa/villa3d/OpenFloors";
import type { BuildingFlags } from "@/lib/worldState";

const { floorH, loungeFloor, floors, x0, x1, z0, z1, cx, cz, width, depth } =
  BUILDING;

const FLOOR_ACCENTS = ["#f0b45a", "#7ec8e3", "#ff5c39", "#d6a3ff"] as const;

/** Warm interior window glow — reads as rooms, not neon arcade */
const WIN_COLORS = [
  "#ffd4a0",
  "#ffe8c8",
  "#c8d8ff",
  "#ffc090",
  "#fff0d8",
  "#e0c8ff",
  "#ffd8b0",
  "#d0e4ff",
];

function Box({
  args,
  position,
  rotation,
  material,
  castShadow = true,
  receiveShadow = true,
}: {
  args: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  material: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      material={material}
    >
      <boxGeometry args={args} />
    </mesh>
  );
}

function FloorSlab({ y }: { y: number }) {
  const slab = useMemo(
    () =>
      mat("#fff", {
        map: stoneTex("#4a443c"),
        roughness: 0.82,
        metalness: 0.06,
      }),
    [],
  );
  const edge = useMemo(
    () => mat("#d2c8b8", { roughness: 0.55, metalness: 0.12 }),
    [],
  );
  return (
    <group>
      <Box
        args={[width + 0.8, 0.22, depth + 0.8]}
        position={[cx, y - 0.11, cz]}
        material={slab}
      />
      {/* lip / cornice band */}
      <Box
        args={[width + 1.15, 0.12, 0.28]}
        position={[cx, y + 0.02, z0 - 0.05]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[0.28, 0.12, depth + 1.0]}
        position={[x0 - 0.05, y + 0.02, cz]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[width + 1.15, 0.12, 0.28]}
        position={[cx, y + 0.02, z1 + 0.05]}
        material={edge}
        castShadow={false}
      />
      <Box
        args={[0.28, 0.12, depth + 1.0]}
        position={[x1 + 0.05, y + 0.02, cz]}
        material={edge}
        castShadow={false}
      />
    </group>
  );
}

function WindowRow({
  floorIndex,
  side,
}: {
  floorIndex: number;
  side: "n" | "w";
}) {
  const count = side === "n" ? 6 : 5;
  const span = side === "n" ? width - 3.2 : depth - 3.2;
  const step = span / count;
  const y = floorIndex * floorH + 1.4;
  const accent = FLOOR_ACCENTS[floorIndex % FLOOR_ACCENTS.length];
  const frame = useMemo(() => mat("#1a1614", { roughness: 0.55, metalness: 0.2 }), []);

  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const t = -span / 2 + step * 0.5 + i * step;
        const color = WIN_COLORS[(floorIndex * 3 + i) % WIN_COLORS.length];
        const pos: [number, number, number] =
          side === "n"
            ? [cx + t, y, z0 - 0.28]
            : [x0 - 0.28, y, cz + t];
        const winArgs: [number, number, number] =
          side === "n" ? [1.05, 1.45, 0.06] : [0.06, 1.45, 1.05];
        const frameArgs: [number, number, number] =
          side === "n" ? [1.28, 1.7, 0.14] : [0.14, 1.7, 1.28];
        return (
          <group key={`${side}-${i}`}>
            <Box args={frameArgs} position={pos} material={frame} castShadow={false} />
            <Box
              args={winArgs}
              position={
                side === "n"
                  ? [pos[0], pos[1], pos[2] - 0.02]
                  : [pos[0] - 0.02, pos[1], pos[2]]
              }
              material={glowMat(color, 1.35)}
              castShadow={false}
            />
            {/* sill accent */}
            <Box
              args={side === "n" ? [1.28, 0.06, 0.18] : [0.18, 0.06, 1.28]}
              position={
                side === "n"
                  ? [pos[0], pos[1] - 0.88, pos[2]]
                  : [pos[0], pos[1] - 0.88, pos[2]]
              }
              material={glowMat(accent, 0.55)}
              castShadow={false}
            />
          </group>
        );
      })}
    </group>
  );
}

/** Open cutaway shell — N/W solid, S/E open with elegant columns + rails */
function ExteriorWalls({ floorIndex }: { floorIndex: number }) {
  const brick = useMemo(
    () => mat("#fff", { map: brickTex("#c4a07e"), roughness: 0.82 }),
    [],
  );
  const limestone = useMemo(
    () => mat("#d8cfc0", { roughness: 0.72, metalness: 0.04 }),
    [],
  );
  const trim = useMemo(
    () => mat("#3a322c", { roughness: 0.5, metalness: 0.18 }),
    [],
  );
  const accent = FLOOR_ACCENTS[floorIndex % FLOOR_ACCENTS.length];
  const y0 = floorIndex * floorH;
  const h = floorH - 0.22;
  const midY = y0 + h / 2;
  const t = 0.48;

  return (
    <group>
      {/* north back */}
      <Box
        args={[width + t * 2, h, t]}
        position={[cx, midY, z0 - t / 2]}
        material={brick}
      />
      {/* west */}
      <Box
        args={[t, h, depth]}
        position={[x0 - t / 2, midY, cz]}
        material={brick}
      />

      {/* limestone base + cornice */}
      <Box
        args={[width + t * 2.4, 0.28, t + 0.18]}
        position={[cx, y0 + 0.14, z0 - t / 2]}
        material={limestone}
      />
      <Box
        args={[t + 0.18, 0.28, depth + 0.2]}
        position={[x0 - t / 2, y0 + 0.14, cz]}
        material={limestone}
      />
      <Box
        args={[width + t * 2.4, 0.22, t + 0.22]}
        position={[cx, y0 + h - 0.05, z0 - t / 2]}
        material={limestone}
      />
      <Box
        args={[t + 0.22, 0.22, depth + 0.2]}
        position={[x0 - t / 2, y0 + h - 0.05, cz]}
        material={limestone}
      />

      {/* vertical pilasters on north */}
      {[-0.72, -0.36, 0, 0.36, 0.72].map((u, i) => (
        <Box
          key={`pn-${i}`}
          args={[0.38, h - 0.5, 0.22]}
          position={[cx + u * (width * 0.42), midY, z0 - t - 0.02]}
          material={limestone}
        />
      ))}
      {/* west pilasters */}
      {[-0.65, -0.22, 0.22, 0.65].map((u, i) => (
        <Box
          key={`pw-${i}`}
          args={[0.22, h - 0.5, 0.38]}
          position={[x0 - t - 0.02, midY, cz + u * (depth * 0.4)]}
          material={limestone}
        />
      ))}

      {/* accent band mid-floor */}
      <Box
        args={[width + t * 2.2, 0.12, 0.14]}
        position={[cx, y0 + 0.42, z0 - t - 0.04]}
        material={glowMat(accent, 1.45)}
        castShadow={false}
      />
      <Box
        args={[0.14, 0.12, depth + 0.4]}
        position={[x0 - t - 0.04, y0 + 0.42, cz]}
        material={glowMat(accent, 1.45)}
        castShadow={false}
      />

      {/* cutaway corner columns — refined */}
      {(
        [
          [x1 + 0.15, z1 + 0.15],
          [x1 + 0.15, z0 - 0.15],
          [x0 - 0.15, z1 + 0.15],
        ] as [number, number][]
      ).map(([px, pz], i) => (
        <group key={i}>
          <Box
            args={[0.62, h, 0.62]}
            position={[px, midY, pz]}
            material={brick}
          />
          <Box
            args={[0.78, 0.16, 0.78]}
            position={[px, y0 + 0.12, pz]}
            material={limestone}
          />
          <Box
            args={[0.78, 0.16, 0.78]}
            position={[px, y0 + h - 0.08, pz]}
            material={limestone}
          />
          <Box
            args={[0.22, h * 0.72, 0.07]}
            position={[px, midY, pz]}
            material={glowMat(accent, 1.15)}
            castShadow={false}
          />
        </group>
      ))}

      {/* south cutaway rail posts */}
      {[-0.8, -0.4, 0, 0.4, 0.8].map((u, i) => (
        <Box
          key={`s-${i}`}
          args={[0.14, 1.12, 0.14]}
          position={[cx + u * (width * 0.42), y0 + 0.58, z1 + 0.05]}
          material={trim}
        />
      ))}
      <Box
        args={[width * 0.9, 0.07, 0.12]}
        position={[cx, y0 + 1.16, z1 + 0.05]}
        material={limestone}
      />
      <Box
        args={[width * 0.9, 0.04, 0.06]}
        position={[cx, y0 + 1.22, z1 + 0.08]}
        material={glowMat(accent, 1.2)}
        castShadow={false}
      />
      {/* east cutaway rail posts */}
      {[-0.75, -0.38, 0, 0.38, 0.75].map((u, i) => (
        <Box
          key={`e-${i}`}
          args={[0.14, 1.12, 0.14]}
          position={[x1 + 0.05, y0 + 0.58, cz + u * (depth * 0.4)]}
          material={trim}
        />
      ))}
      <Box
        args={[0.12, 0.07, depth * 0.88]}
        position={[x1 + 0.05, y0 + 1.16, cz]}
        material={limestone}
      />
      <Box
        args={[0.06, 0.04, depth * 0.88]}
        position={[x1 + 0.08, y0 + 1.22, cz]}
        material={glowMat(accent, 1.2)}
        castShadow={false}
      />

      <WindowRow floorIndex={floorIndex} side="n" />
      <WindowRow floorIndex={floorIndex} side="w" />
    </group>
  );
}

function CafeStorefront() {
  const warm = useMemo(() => glowMat("#ffc078", 2.4), []);
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#d8e8ff",
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        envMapIntensity: 1.4,
      }),
    [],
  );
  const wood = useMemo(() => mat("#5a3824", { roughness: 0.5 }), []);
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const awning = useMemo(() => mat("#c4282c", { roughness: 0.65 }), []);
  const stone = useMemo(
    () => mat("#fff", { map: stoneTex("#8a8478"), roughness: 0.9 }),
    [],
  );
  const frame = useMemo(
    () => mat("#2c2622", { roughness: 0.45, metalness: 0.25 }),
    [],
  );

  return (
    <group>
      {/* sidewalk strip */}
      <Box
        args={[width + 10, 0.1, 5.2]}
        position={[cx, -0.01, z1 + 2.8]}
        material={stone}
        castShadow={false}
      />
      <Box
        args={[width + 10, 0.08, 0.35]}
        position={[cx, 0.05, z1 + 0.55]}
        material={mat("#6a6458", { roughness: 0.85 })}
        castShadow={false}
      />
      {/* framed storefront bays */}
      {[-10, 0, 10].map((x, i) => (
        <group key={i} position={[cx + x, 0, z1 + 0.55]}>
          <Box args={[4.8, 2.7, 0.18]} position={[0, 1.45, 0]} material={frame} />
          <Box
            args={[4.2, 2.2, 0.08]}
            position={[0, 1.4, 0.08]}
            material={warm}
            castShadow={false}
          />
          <Box
            args={[4.0, 2.0, 0.04]}
            position={[0, 1.4, 0.14]}
            material={glass}
            castShadow={false}
          />
          <Box args={[0.12, 2.2, 0.1]} position={[0, 1.4, 0.12]} material={frame} />
          <Box args={[4.2, 0.12, 0.1]} position={[0, 1.4, 0.12]} material={frame} />
        </group>
      ))}
      {/* one soft café fill — emissive storefront does the rest */}
      <pointLight
        position={[cx, 2.4, z1 + 2.2]}
        intensity={18}
        distance={24}
        color="#ffc27a"
      />
      {/* café sign — mesh only (no Html portal) */}
      <Box
        args={[4.8, 0.9, 0.18]}
        position={[cx - 8, 3.2, z1 + 0.85]}
        material={glowMat("#ff2a3a", 2.8)}
        castShadow={false}
      />
      <Box
        args={[4.2, 0.45, 0.06]}
        position={[cx - 8, 3.2, z1 + 0.96]}
        material={mat("#1a0a0c", { roughness: 0.6 })}
        castShadow={false}
      />
      {/* patio tables */}
      {[-10, -5, 0, 5].map((x) => (
        <group key={x} position={[cx + x, 0, z1 + 2.8]}>
          <Box args={[0.95, 0.08, 0.95]} position={[0, 0.72, 0]} material={wood} />
          <Box args={[0.08, 0.72, 0.08]} position={[0, 0.36, 0]} material={wood} />
          <Box args={[0.35, 0.55, 0.35]} position={[-0.55, 0.28, 0.2]} material={mat("#3a322c")} />
          <Box args={[0.35, 0.55, 0.35]} position={[0.55, 0.28, -0.15]} material={mat("#3a322c")} />
          <Box
            args={[1.15, 0.08, 1.15]}
            position={[0, 0.78, 0]}
            material={snow}
            castShadow={false}
          />
        </group>
      ))}
      {/* awning */}
      <Box
        args={[width * 0.58, 0.1, 1.9]}
        position={[cx - 4, 2.85, z1 + 1.25]}
        rotation={[-0.18, 0, 0]}
        material={awning}
      />
      <Box
        args={[width * 0.58, 0.06, 2.0]}
        position={[cx - 4, 2.94, z1 + 1.25]}
        rotation={[-0.18, 0, 0]}
        material={snow}
        castShadow={false}
      />
      {/* striped awning ribs */}
      {[-0.35, -0.15, 0.05, 0.25].map((u, i) => (
        <Box
          key={i}
          args={[0.08, 0.02, 1.85]}
          position={[cx - 4 + u * width * 0.5, 2.9, z1 + 1.25]}
          rotation={[-0.18, 0, 0]}
          material={mat("#f2e6d8", { roughness: 0.8 })}
          castShadow={false}
        />
      ))}
      {/* planters */}
      {[-14, -7, 7, 14].map((x) => (
        <group key={x} position={[cx + x, 0, z1 + 2.4]}>
          <Box args={[1.15, 0.58, 0.75]} position={[0, 0.3, 0]} material={mat("#4a4038")} />
          <mesh position={[0, 0.8, 0]} material={mat("#2c5a33", { roughness: 0.8 })}>
            <icosahedronGeometry args={[0.38, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Roof() {
  const brick = useMemo(
    () => mat("#fff", { map: brickTex("#b89572"), roughness: 0.85 }),
    [],
  );
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const limestone = useMemo(
    () => mat("#d8cfc0", { roughness: 0.7, metalness: 0.05 }),
    [],
  );
  const y = floors * floorH;
  return (
    <group>
      {/* open ring parapet — keep dollhouse readable */}
      <Box
        args={[width + 1.6, 0.42, 3.8]}
        position={[cx, y + 0.18, z0 + 1.5]}
        material={brick}
      />
      <Box
        args={[4.0, 0.42, depth - 1.2]}
        position={[x0 + 1.7, y + 0.18, cz]}
        material={brick}
      />
      <Box
        args={[width + 1.8, 0.2, 0.4]}
        position={[cx, y + 0.48, z0 + 0.15]}
        material={limestone}
      />
      <Box
        args={[0.4, 0.2, depth]}
        position={[x0 + 0.15, y + 0.48, cz]}
        material={limestone}
      />
      {/* soft snow drifts NW */}
      <Box
        args={[width * 0.48, 0.16, depth * 0.48]}
        position={[cx - width * 0.2, y + 1.15, cz - depth * 0.2]}
        rotation={[0.32, 0.12, 0]}
        material={snow}
      />
      {/* chimney */}
      <Box
        args={[1.2, 2.35, 1.2]}
        position={[cx - width * 0.26, y + 2.05, cz - depth * 0.22]}
        material={brick}
      />
      <Box
        args={[1.45, 0.24, 1.45]}
        position={[cx - width * 0.26, y + 3.3, cz - depth * 0.22]}
        material={snow}
        castShadow={false}
      />
      <Box
        args={[5.4, 0.95, 0.12]}
        position={[cx - 7, y + 1.05, z0 - 0.14]}
        material={glowMat("#c8ff6a", 1.8)}
        castShadow={false}
      />
    </group>
  );
}

function SkyShell() {
  const sky = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({
      map: nightSkyTex(),
      side: THREE.BackSide,
      fog: false,
    });
    return m;
  }, []);
  return (
    <mesh position={[cx, 18, cz]} material={sky}>
      <sphereGeometry args={[140, 16, 12]} />
    </mesh>
  );
}

function StreetExtras({ flags }: { flags: BuildingFlags }) {
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const iron = useMemo(() => mat("#2a2a30", { metalness: 0.55, roughness: 0.4 }), []);
  const plaza = useMemo(
    () => mat("#fff", { map: stoneTex("#7a7468"), roughness: 0.92 }),
    [],
  );
  const curb = useMemo(() => mat("#9a9488", { roughness: 0.88 }), []);
  const asphalt = useMemo(() => mat("#3a3a42", { roughness: 0.96 }), []);
  return (
    <group>
      <SkyShell />
      {/* ground plate — warm plaza, not black void */}
      <Box
        args={[width + 22, 0.16, depth + 20]}
        position={[cx, -0.2, cz + 1]}
        material={plaza}
        castShadow={false}
      />
      {/* street strip south */}
      <Box
        args={[width + 24, 0.12, 5.5]}
        position={[cx, -0.18, z1 + 6.2]}
        material={asphalt}
        castShadow={false}
      />
      <Box
        args={[width + 22, 0.1, 0.4]}
        position={[cx, -0.1, z1 + 3.5]}
        material={curb}
        castShadow={false}
      />
      {/* crosswalk dashes */}
      {[-6, -3, 0, 3, 6].map((x) => (
        <Box
          key={x}
          args={[1.1, 0.04, 0.35]}
          position={[cx + x, -0.1, z1 + 5.2]}
          material={mat("#e8e0d0", { roughness: 0.9 })}
          castShadow={false}
        />
      ))}
      {flags.showSnow && (
        <Box
          args={[width + 16, 0.08, depth + 14]}
          position={[cx, -0.08, cz]}
          material={snow}
          castShadow={false}
        />
      )}
      {/* low courtyard rails */}
      {[-1, 1].map((s) => (
        <Box
          key={s}
          args={[0.12, 0.9, depth + 5]}
          position={[cx + s * (width / 2 + 3.8), 0.4, cz]}
          material={iron}
        />
      ))}
      {flags.showStreetLamps &&
        [
          [x0 - 3.4, z1 + 3.6],
          [x1 + 3.4, z1 + 3.6],
          [x0 - 3.4, z0 - 2.2],
          [x1 + 3.4, z0 - 2.2],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Box args={[0.16, 3.8, 0.16]} position={[0, 1.9, 0]} material={iron} />
            <Box args={[0.55, 0.1, 0.22]} position={[0.18, 3.65, 0]} material={iron} />
            {/* emissive bulb only — no per-lamp pointLight */}
            <mesh position={[0.4, 3.5, 0]} material={glowMat("#ffe8b8", 2.8)}>
              <sphereGeometry args={[0.22, 10, 10]} />
            </mesh>
            <mesh position={[0.4, 3.5, 0]} material={glowMat("#ffd89a", 0.9)}>
              <sphereGeometry args={[0.55, 8, 8]} />
            </mesh>
          </group>
        ))}
      {flags.showCar && (
        <group position={[x0 - 6.5, 0, cz - 1.2]}>
          <Box
            args={[3.5, 0.72, 1.55]}
            position={[0, 0.58, 0]}
            material={mat("#a01828", { roughness: 0.38, metalness: 0.4 })}
          />
          <Box
            args={[2.05, 0.55, 1.45]}
            position={[-0.15, 1.18, 0]}
            material={mat("#7a121c", { roughness: 0.4 })}
          />
          <Box
            args={[1.6, 0.35, 1.2]}
            position={[-0.2, 1.25, 0]}
            material={glowMat("#88c8ff", 0.6)}
            castShadow={false}
          />
          {(
            [
              [-1.15, 0.7],
              [1.05, 0.7],
              [-1.15, -0.7],
              [1.05, -0.7],
            ] as [number, number][]
          ).map(([wx, wz], i) => (
            <mesh
              key={i}
              position={[wx, 0.3, wz]}
              rotation={[Math.PI / 2, 0, 0]}
              material={mat("#1a1a1c")}
            >
              <cylinderGeometry args={[0.28, 0.28, 0.22, 14]} />
            </mesh>
          ))}
          {flags.showSnow && (
            <Box
              args={[3.55, 0.08, 1.65]}
              position={[0, 0.98, 0]}
              material={snow}
              castShadow={false}
            />
          )}
        </group>
      )}
    </group>
  );
}

export function Building({ children }: { children: ReactNode }) {
  const { world } = useWorld();
  const flags = world.building;
  const loungeY = loungeFloor * floorH;

  return (
    <group>
      <StreetExtras flags={flags} />
      <CafeStorefront />

      {/* Every floor open cutaway — same dollhouse language as Floor 2 */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i}>
          <FloorSlab y={i * floorH} />
          <ExteriorWalls floorIndex={i} />
        </group>
      ))}

      <Floor0Open />
      <Floor1Open />
      <Floor3Open />

      {/* Floor 2 villa lounge (existing rooms + cast) */}
      <group position={[0, loungeY, 0]}>{children}</group>

      {/* Mesh floor markers — click via left HUD / FloorClickBridge, no Html portals */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={`mark-${i}`}
          position={[x1 + 0.85, i * floorH + 1.55, cz]}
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
          <boxGeometry args={[0.22, 0.55, 1.8]} />
          <meshStandardMaterial
            color="#000"
            emissive={FLOOR_ACCENTS[i]}
            emissiveIntensity={i === 2 ? 1.6 : 1.1}
            roughness={0.4}
          />
        </mesh>
      ))}

      <EscalatorBank />
      <Roof />
    </group>
  );
}
