"use client";

import { Html } from "@react-three/drei";
import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { useWorld } from "@/context/WorldContext";
import { BUILDING } from "@/data/venues";
import {
  brickTex,
  glowMat,
  mat,
  snowTex,
} from "@/components/villa/villa3d/textures";
import type { BuildingFlags } from "@/lib/worldState";

const { floorH, loungeFloor, floors, x0, x1, z0, z1, cx, cz, width, depth } =
  BUILDING;

const WIN_COLORS = [
  "#5ce1ff",
  "#ff4fd8",
  "#b8ff4a",
  "#ff9a3c",
  "#ffffff",
  "#ff5c6c",
  "#7a6bff",
  "#ffe14a",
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

function FloorBadge({
  y,
  floor,
  label,
  accent,
  emphasize,
}: {
  y: number;
  floor: 0 | 1 | 2 | 3;
  label: string;
  accent: string;
  emphasize?: boolean;
}) {
  return (
    <Html
      position={[x1 + 1.2, y, cz]}
      center
      distanceFactor={emphasize ? 16 : 18}
      style={{ pointerEvents: "auto" }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          window.dispatchEvent(
            new CustomEvent("cc-enter-building-floor", {
              detail: { floor },
            }),
          );
        }}
        className={`rounded-full border bg-black/75 px-3 py-1 font-mono tracking-[0.12em] text-white uppercase backdrop-blur-sm transition-[transform,box-shadow] hover:scale-[1.04] ${
          emphasize ? "text-[10px]" : "text-[9px] text-white/80"
        }`}
        style={{
          borderColor: emphasize ? `${accent}88` : "rgba(255,255,255,0.18)",
          boxShadow: `0 0 0 1px ${accent}22`,
        }}
        title={`Walk into ${label}`}
      >
        {label}
      </button>
    </Html>
  );
}

function FloorSlab({
  y,
  open,
  ring,
}: {
  y: number;
  open?: boolean;
  /** perimeter-only slab so Floor 2 cutaway stays visible from above */
  ring?: boolean;
}) {
  const slab = useMemo(
    () => mat("#2a2624", { roughness: 0.92, metalness: 0.05 }),
    [],
  );
  const edge = useMemo(() => mat("#1a1715", { roughness: 0.85 }), []);
  if (ring) {
    const band = 3.2;
    return (
      <group>
        <Box
          args={[width + 0.6, 0.22, band]}
          position={[cx, y - 0.11, z0 + band / 2 - 0.1]}
          material={slab}
        />
        <Box
          args={[band, 0.22, depth - band * 2]}
          position={[x0 + band / 2 - 0.1, y - 0.11, cz]}
          material={slab}
        />
        <Box
          args={[band * 0.7, 0.22, depth - band * 2]}
          position={[x1 - band * 0.35, y - 0.11, cz]}
          material={slab}
        />
      </group>
    );
  }
  return (
    <group>
      <Box
        args={[width + 0.6, 0.22, depth + 0.6]}
        position={[cx, y - 0.11, cz]}
        material={slab}
      />
      {!open && (
        <Box
          args={[width + 0.8, 0.08, depth + 0.8]}
          position={[cx, y + 0.01, cz]}
          material={edge}
          castShadow={false}
        />
      )}
    </group>
  );
}

function WindowRow({
  floorIndex,
  side,
}: {
  floorIndex: number;
  side: "n" | "s" | "e" | "w";
}) {
  const count = side === "n" || side === "s" ? 5 : 4;
  const span = side === "n" || side === "s" ? width - 2.4 : depth - 2.4;
  const step = span / count;
  const y = floorIndex * floorH + 1.35;
  const wallT = 0.42;

  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const t = -span / 2 + step * 0.5 + i * step;
        const color = WIN_COLORS[(floorIndex * 3 + i) % WIN_COLORS.length];
        let pos: [number, number, number] = [0, y, 0];
        let args: [number, number, number] = [0.95, 1.35, 0.08];
        if (side === "n") {
          pos = [cx + t, y, z0 - wallT * 0.35];
        } else if (side === "s") {
          pos = [cx + t, y, z1 + wallT * 0.35];
        } else if (side === "w") {
          pos = [x0 - wallT * 0.35, y, cz + t];
          args = [0.08, 1.35, 0.95];
        } else {
          pos = [x1 + wallT * 0.35, y, cz + t];
          args = [0.08, 1.35, 0.95];
        }
        return (
          <group key={`${side}-${i}`}>
            <Box
              args={
                side === "n" || side === "s"
                  ? [1.15, 1.55, 0.12]
                  : [0.12, 1.55, 1.15]
              }
              position={
                side === "n"
                  ? [pos[0], pos[1], z0 - 0.08]
                  : side === "s"
                    ? [pos[0], pos[1], z1 + 0.08]
                    : side === "w"
                      ? [x0 - 0.08, pos[1], pos[2]]
                      : [x1 + 0.08, pos[1], pos[2]]
              }
              material={mat("#2a221c", { roughness: 0.7 })}
              castShadow={false}
            />
            <Box
              args={args}
              position={pos}
              material={glowMat(color, 2.4)}
              castShadow={false}
            />
          </group>
        );
      })}
    </group>
  );
}

function ExteriorWalls({
  floorIndex,
  cutaway,
}: {
  floorIndex: number;
  /** omit south+east faces so Floor 2 dollhouse stays readable */
  cutaway?: boolean;
}) {
  const brick = useMemo(
    () => mat("#fff", { map: brickTex("#6a4a38"), roughness: 0.92 }),
    [],
  );
  const y0 = floorIndex * floorH;
  const h = floorH - 0.22;
  const midY = y0 + h / 2;
  const t = 0.42;

  return (
    <group>
      {/* north (back) */}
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
      {!cutaway && (
        <>
          <Box
            args={[width + t * 2, h, t]}
            position={[cx, midY, z1 + t / 2]}
            material={brick}
          />
          <Box
            args={[t, h, depth]}
            position={[x1 + t / 2, midY, cz]}
            material={brick}
          />
        </>
      )}
      {/* cutaway floors: keep corner pillars so the shell reads as a building */}
      {cutaway && (
        <>
          <Box
            args={[t * 1.4, h, t * 1.4]}
            position={[x1 + t * 0.2, midY, z1 + t * 0.2]}
            material={brick}
          />
          <Box
            args={[t * 1.4, h, t * 1.4]}
            position={[x1 + t * 0.2, midY, z0 - t * 0.2]}
            material={brick}
          />
          <Box
            args={[t * 1.4, h, t * 1.4]}
            position={[x0 - t * 0.2, midY, z1 + t * 0.2]}
            material={brick}
          />
        </>
      )}
      <WindowRow floorIndex={floorIndex} side="n" />
      <WindowRow floorIndex={floorIndex} side="w" />
      {!cutaway && (
        <>
          <WindowRow floorIndex={floorIndex} side="s" />
          <WindowRow floorIndex={floorIndex} side="e" />
        </>
      )}
    </group>
  );
}

function CafeGround() {
  const warm = useMemo(() => glowMat("#ffb060", 2.8), []);
  const wood = useMemo(() => mat("#3b2416", { roughness: 0.55 }), []);
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const awning = useMemo(() => mat("#c4282c", { roughness: 0.7 }), []);

  return (
    <group>
      {/* warm cafe storefront glow */}
      {[-10, 0, 10].map((x, i) => (
        <Box
          key={i}
          args={[4.2, 2.2, 0.1]}
          position={[cx + x, 1.4, z1 + 0.55]}
          material={warm}
          castShadow={false}
        />
      ))}
      <pointLight position={[cx, 1.6, z1 - 1]} intensity={28} distance={16} color="#ffc27a" />
      {/* cafe sign */}
      <Box
        args={[4.2, 0.7, 0.12]}
        position={[cx - 8, 3.05, z1 + 0.72]}
        material={glowMat("#ff2a3a", 2.2)}
        castShadow={false}
      />
      <Html position={[cx - 8, 3.05, z1 + 0.9]} center distanceFactor={14} style={{ pointerEvents: "none" }}>
        <div className="font-mono text-[13px] font-bold tracking-[0.14em] text-white uppercase drop-shadow-[0_0_8px_rgba(255,60,60,.8)]">
          Wick Café
        </div>
      </Html>
      {/* patio tables */}
      {[-10, -5, 0, 5].map((x) => (
        <group key={x} position={[cx + x, 0, z1 + 2.4]}>
          <Box args={[0.9, 0.08, 0.9]} position={[0, 0.72, 0]} material={wood} />
          <Box args={[0.08, 0.72, 0.08]} position={[0, 0.36, 0]} material={wood} />
          <Box args={[0.35, 0.55, 0.35]} position={[-0.55, 0.28, 0.2]} material={mat("#2a2420")} />
          <Box args={[0.35, 0.55, 0.35]} position={[0.55, 0.28, -0.15]} material={mat("#2a2420")} />
          <Box args={[1.1, 0.08, 1.1]} position={[0, 0.78, 0]} material={snow} castShadow={false} />
        </group>
      ))}
      {/* awning */}
      <Box
        args={[width * 0.55, 0.08, 1.6]}
        position={[cx - 4, 2.75, z1 + 1.1]}
        rotation={[-0.18, 0, 0]}
        material={awning}
      />
      <Box
        args={[width * 0.55, 0.06, 1.7]}
        position={[cx - 4, 2.82, z1 + 1.1]}
        rotation={[-0.18, 0, 0]}
        material={snow}
        castShadow={false}
      />
    </group>
  );
}

function ClosedFloorInterior({
  floorIndex,
  cutaway,
}: {
  floorIndex: number;
  cutaway?: boolean;
}) {
  const y = floorIndex * floorH;
  const carpet = useMemo(() => mat("#1e1a22", { roughness: 1 }), []);
  // when cutaway, keep interiors on the closed NW half only
  const w = cutaway ? width * 0.55 : width - 1.2;
  const d = cutaway ? depth * 0.55 : depth - 1.2;
  const ox = cutaway ? x0 + w / 2 + 0.4 : cx;
  const oz = cutaway ? z0 + d / 2 + 0.4 : cz;
  return (
    <group>
      <Box
        args={[w, 0.04, d]}
        position={[ox, y + 0.04, oz]}
        material={carpet}
        castShadow={false}
      />
      {[-6, 0, 6].map((x) => (
        <Box
          key={x}
          args={[0.16, floorH - 0.5, d - 1]}
          position={[ox + x * (cutaway ? 0.55 : 1), y + (floorH - 0.5) / 2, oz]}
          material={mat("#3a3532", { roughness: 0.9 })}
        />
      ))}
      <pointLight
        position={[ox, y + 2.2, oz]}
        intensity={14}
        distance={12}
        color={WIN_COLORS[floorIndex % WIN_COLORS.length]}
      />
    </group>
  );
}

function Roof() {
  const brick = useMemo(
    () => mat("#fff", { map: brickTex("#5a4032"), roughness: 0.9 }),
    [],
  );
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const y = floors * floorH;
  return (
    <group>
      {/* ring roof so cutaway into Floor 2 stays open */}
      <FloorSlab y={y} ring />
      <Box
        args={[width + 1.2, 0.35, 4.2]}
        position={[cx, y + 0.2, z0 + 1.8]}
        material={brick}
      />
      <Box
        args={[4.5, 0.35, depth - 2]}
        position={[x0 + 1.8, y + 0.2, cz]}
        material={brick}
      />
      {/* pitched snow on the closed (NW) corner only */}
      <Box
        args={[width * 0.55, 0.18, depth * 0.55]}
        position={[cx - width * 0.18, y + 1.35, cz - depth * 0.18]}
        rotation={[0.38, 0.15, 0]}
        material={snow}
      />
      <Box
        args={[width * 0.4, 0.18, depth * 0.4]}
        position={[cx - width * 0.22, y + 1.05, cz - depth * 0.1]}
        rotation={[-0.2, 0.1, 0]}
        material={snow}
      />
      {/* chimney */}
      <Box
        args={[1.2, 2.4, 1.2]}
        position={[cx - width * 0.28, y + 2.2, cz - depth * 0.22]}
        material={brick}
      />
      <Box
        args={[1.5, 0.25, 1.5]}
        position={[cx - width * 0.28, y + 3.45, cz - depth * 0.22]}
        material={snow}
        castShadow={false}
      />
      <Box
        args={[5.5, 1.1, 0.1]}
        position={[cx - 8, y + 1.1, z0 - 0.15]}
        material={glowMat("#b8ff4a", 2)}
        castShadow={false}
      />
      <pointLight
        position={[cx - 8, y + 1.3, z0 + 1]}
        intensity={14}
        distance={8}
        color="#b8ff4a"
      />
    </group>
  );
}

function StreetExtras({ flags }: { flags: BuildingFlags }) {
  const snow = useMemo(() => mat("#fff", { map: snowTex(), roughness: 1 }), []);
  const iron = useMemo(() => mat("#1a1a1c", { metalness: 0.55, roughness: 0.4 }), []);
  return (
    <group>
      {flags.showSnow && (
        <Box
          args={[width + 10, 0.12, depth + 10]}
          position={[cx, -0.18, cz]}
          material={snow}
          castShadow={false}
        />
      )}
      {[-1, 1].map((s) => (
        <Box
          key={s}
          args={[0.08, 1.1, depth + 4]}
          position={[cx + s * (width / 2 + 3.2), 0.4, cz]}
          material={iron}
        />
      ))}
      {flags.showStreetLamps &&
        [
          [x0 - 3, z1 + 3],
          [x1 + 3, z1 + 3],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Box args={[0.12, 3.2, 0.12]} position={[0, 1.6, 0]} material={iron} />
            <mesh position={[0, 3.3, 0]} material={glowMat("#ffe2a8", 2.6)}>
              <sphereGeometry args={[0.18, 10, 10]} />
            </mesh>
          </group>
        ))}
      <pointLight position={[cx, 3.2, z1 + 2]} intensity={20} distance={18} color="#ffd89a" />
      {flags.showCar && (
        <group position={[x0 - 5.5, 0, cz - 2]}>
          <Box args={[3.4, 0.7, 1.5]} position={[0, 0.55, 0]} material={mat("#8b1520", { roughness: 0.45, metalness: 0.3 })} />
          <Box args={[2.0, 0.55, 1.4]} position={[-0.2, 1.15, 0]} material={mat("#6e1018", { roughness: 0.45 })} />
          <mesh position={[-1.1, 0.28, 0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat("#111")}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
          </mesh>
          <mesh position={[1.0, 0.28, 0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat("#111")}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
          </mesh>
          <mesh position={[-1.1, 0.28, -0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat("#111")}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
          </mesh>
          <mesh position={[1.0, 0.28, -0.7]} rotation={[Math.PI / 2, 0, 0]} material={mat("#111")}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
          </mesh>
          {flags.showSnow && (
            <Box args={[3.5, 0.08, 1.6]} position={[0, 0.95, 0]} material={snow} castShadow={false} />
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

      {/* Ground floor 0 — cafe */}
      <FloorSlab y={0} />
      <ExteriorWalls floorIndex={0} />
      <CafeGround />
      <ClosedFloorInterior floorIndex={0} />

      {/* Floor 1 — closed residences */}
      <FloorSlab y={floorH} />
      <ExteriorWalls floorIndex={1} />
      <ClosedFloorInterior floorIndex={1} />

      {/* Floor 2 — open dollhouse lounge (cutaway) */}
      <FloorSlab y={loungeY} open />
      <ExteriorWalls floorIndex={loungeFloor} cutaway />
      <FloorBadge
        y={floorH * 0.5}
        floor={0}
        label={flags.floor0Label}
        accent="#f0b45a"
      />
      <FloorBadge
        y={floorH * 1.5}
        floor={1}
        label={flags.floor1Label}
        accent="#7ec8e3"
      />
      <FloorBadge
        y={loungeY + 1.6}
        floor={2}
        label={flags.floor2Label}
        accent="#ff5c39"
        emphasize
      />
      <FloorBadge
        y={floorH * 3.5}
        floor={3}
        label={flags.floor3Label}
        accent="#d6a3ff"
      />
      <group position={[0, loungeY, 0]}>{children}</group>

      {/* Floor 3 — closed residences on the back half (ring + walls) */}
      <FloorSlab y={floorH * 3} ring />
      <ExteriorWalls floorIndex={3} cutaway />
      <ClosedFloorInterior floorIndex={3} cutaway />

      {/* Floor 4 / roof */}
      <Roof />
    </group>
  );
}
