"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { glowMat, mat, stoneTex } from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  ceramicWarm,
  champagneGold,
  darkMetal,
  emitWarm,
  emitWash,
  glassRoof,
  glassWindow,
  limestone,
  neonCobalt,
  neonEmerald,
  neonGold,
  neonPeriwinkle,
  neonViolet,
  obsidianFluted,
  obsidianMarble,
  obsidianMatte,
  obsidianTerrazzo,
  paintDark,
  plasterWarm,
  rubberBlack,
  smokedGlass,
  titaniumTrim,
  velvetCobalt,
  velvetPlum,
  woodWarm,
} from "@/components/villa/villa3d/materials";
import { floorY } from "@/components/villa/villa3d/floorWalk";

const { x0, x1, z0, z1, cx, cz, width, depth } = BUILDING;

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

function ZoneMarker({
  position,
  accent,
}: {
  position: [number, number, number];
  accent: string;
}) {
  return (
    <group position={position}>
      <B
        args={[2.4, 0.08, 0.08]}
        position={[0, 0, 0]}
        material={glowMat(accent, 2.2)}
        castShadow={false}
      />
      <B
        args={[0.12, 0.12, 0.12]}
        position={[-1.3, 0, 0]}
        material={glowMat(accent, 2.8)}
        castShadow={false}
      />
      <B
        args={[0.12, 0.12, 0.12]}
        position={[1.3, 0, 0]}
        material={glowMat(accent, 2.8)}
        castShadow={false}
      />
    </group>
  );
}

function Sofa({
  position,
  rotationY = 0,
  color,
  width: w = 2.1,
}: {
  position: [number, number, number];
  rotationY?: number;
  color: string;
  width?: number;
}) {
  const m = useMemo(() => mat(color, { roughness: 0.88 }), [color]);
  const cushion = useMemo(
    () => mat(color, { roughness: 0.92, metalness: 0.02 }),
    [color],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <B args={[w, 0.38, 0.82]} position={[0, 0.34, 0]} material={m} />
      <B
        args={[w * 0.92, 0.1, 0.7]}
        position={[0, 0.56, 0.02]}
        material={cushion}
      />
      <B args={[w, 0.52, 0.16]} position={[0, 0.72, -0.34]} material={m} />
      <B
        args={[0.14, 0.32, 0.82]}
        position={[-w / 2 + 0.07, 0.58, 0]}
        material={m}
      />
      <B
        args={[0.14, 0.32, 0.82]}
        position={[w / 2 - 0.07, 0.58, 0]}
        material={m}
      />
      {[
        [-w / 2 + 0.14, 0.28],
        [w / 2 - 0.14, 0.28],
        [-w / 2 + 0.14, -0.28],
        [w / 2 - 0.14, -0.28],
      ].map(([lx, lz], i) => (
        <B
          key={i}
          args={[0.08, 0.18, 0.08]}
          position={[lx, 0.09, lz]}
          material={darkMetal}
        />
      ))}
    </group>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  const pot = useMemo(() => mat("#cfc9bd", { roughness: 0.82 }), []);
  const leaf = useMemo(() => mat("#2c5a33", { roughness: 0.72 }), []);
  return (
    <group position={position}>
      <B args={[0.42, 0.4, 0.42]} position={[0, 0.2, 0]} material={pot} />
      <B args={[0.36, 0.04, 0.36]} position={[0, 0.42, 0]} material={paintDark} />
      <mesh position={[0, 0.72, 0]} material={leaf}>
        <icosahedronGeometry args={[0.3, 1]} />
      </mesh>
      <mesh position={[0.14, 0.88, -0.06]} material={leaf}>
        <icosahedronGeometry args={[0.18, 1]} />
      </mesh>
      <mesh position={[-0.1, 0.9, 0.08]} material={leaf}>
        <icosahedronGeometry args={[0.16, 1]} />
      </mesh>
    </group>
  );
}

/** Recessed wall with panel divisions + baseboard + cornice */
function ArchWall({
  args,
  position,
  accent,
}: {
  args: [number, number, number];
  position: [number, number, number];
  accent: string;
}) {
  const [w, h, d] = args;
  const isLongX = w > d;
  return (
    <group position={position}>
      <B args={args} position={[0, 0, 0]} material={plasterWarm} />
      <B
        args={
          isLongX
            ? [w * 0.92, h * 0.62, d * 0.35]
            : [w * 0.35, h * 0.62, d * 0.92]
        }
        position={isLongX ? [0, 0.08, d * 0.25] : [w * 0.25, 0.08, 0]}
        material={mat("#ddd4c6", { roughness: 0.86 })}
      />
      <B
        args={isLongX ? [w, 0.14, d * 1.4] : [w * 1.4, 0.14, d]}
        position={[0, -h / 2 + 0.07, isLongX ? d * 0.2 : 0]}
        material={woodWarm}
      />
      <B
        args={isLongX ? [w, 0.1, d * 1.5] : [w * 1.5, 0.1, d]}
        position={[0, h / 2 - 0.05, isLongX ? d * 0.25 : 0]}
        material={limestone}
      />
      <B
        args={isLongX ? [w * 0.7, 0.04, 0.03] : [0.03, 0.04, d * 0.7]}
        position={isLongX ? [0, h * 0.28, d * 0.55] : [w * 0.55, h * 0.28, 0]}
        material={glowMat(accent, 1.15)}
        castShadow={false}
      />
    </group>
  );
}

function CeilingStructure({ accent }: { accent: string }) {
  const beams = [-6, -2, 2, 6];
  return (
    <group>
      <B
        args={[width - 1.6, 0.06, depth - 1.6]}
        position={[cx, 2.82, cz]}
        material={glassRoof}
        castShadow={false}
      />
      {beams.map((dx) => (
        <B
          key={dx}
          args={[0.22, 0.18, depth - 2.2]}
          position={[cx + dx, 2.68, cz]}
          material={woodWarm}
        />
      ))}
      {[-4, 0, 4].map((dx) => (
        <group key={`tray-${dx}`}>
          <B
            args={[2.4, 0.05, 1.6]}
            position={[cx + dx, 2.72, cz - 1.2]}
            material={paintDark}
            castShadow={false}
          />
          <B
            args={[2.1, 0.02, 1.3]}
            position={[cx + dx, 2.7, cz - 1.2]}
            material={emitWash(0.85)}
            castShadow={false}
          />
        </group>
      ))}
      <B
        args={[width * 0.5, 0.03, 0.08]}
        position={[cx, 2.66, z0 + 1.2]}
        material={glowMat(accent, 1.2)}
        castShadow={false}
      />
    </group>
  );
}

function FloorGrout({ tint, glass }: { tint: string; glass?: boolean }) {
  const floor = useMemo(
    () =>
      mat("#fff", {
        map: stoneTex(tint),
        roughness: 0.72,
        metalness: 0.08,
        envMapIntensity: 0.85,
      }),
    [tint],
  );
  const grout = useMemo(
    () => mat("#3a3632", { roughness: 0.95, metalness: 0 }),
    [],
  );
  return (
    <group>
      {!glass && (
        <B
          args={[width - 1.2, 0.06, depth - 1.2]}
          position={[cx, 0.04, cz]}
          material={floor}
          castShadow={false}
        />
      )}
      {glass && (
        <B
          args={[width - 1.2, 0.04, depth - 1.2]}
          position={[cx, 0.03, cz]}
          material={glassRoof}
          castShadow={false}
        />
      )}
      {[-8, -4, 0, 4, 8].map((dx) => (
        <B
          key={`gx-${dx}`}
          args={[0.03, 0.01, depth - 2]}
          position={[cx + dx, 0.075, cz]}
          material={grout}
          castShadow={false}
        />
      ))}
      {[-5, -1.5, 2, 5.5].map((dz) => (
        <B
          key={`gz-${dz}`}
          args={[width - 2, 0.01, 0.03]}
          position={[cx, 0.075, cz + dz]}
          material={grout}
          castShadow={false}
        />
      ))}
    </group>
  );
}

function OpenDeck({
  y,
  accent,
  floorTint,
  title: _title,
  glass,
  glassFloor = false,
}: {
  y: number;
  accent: string;
  floorTint: string;
  title: string;
  glass: THREE.Material;
  glassFloor?: boolean;
}) {
  void _title;
  const rug = useMemo(() => mat(accent, { roughness: 0.95 }), [accent]);

  return (
    <group position={[0, y, 0]}>
      <FloorGrout tint={floorTint} glass={glassFloor} />
      <B
        args={[width * 0.42, 0.03, depth * 0.22]}
        position={[cx - 2, 0.08, cz]}
        material={rug}
        castShadow={false}
      />

      <ArchWall
        args={[width - 1.4, 2.55, 0.18]}
        position={[cx, 1.35, z0 + 0.55]}
        accent={accent}
      />
      <ArchWall
        args={[0.18, 2.55, depth - 1.6]}
        position={[x0 + 0.55, 1.35, cz]}
        accent={accent}
      />

      <CeilingStructure accent={accent} />

      <B
        args={[width - 1.6, 0.95, 0.04]}
        position={[cx, 0.55, z1 - 0.7]}
        material={glass}
        castShadow={false}
      />
      <B
        args={[width - 1.6, 0.05, 0.08]}
        position={[cx, 1.05, z1 - 0.7]}
        material={brushedSteel}
      />
      <B
        args={[width - 1.6, 0.04, 0.06]}
        position={[cx, 0.08, z1 - 0.7]}
        material={darkMetal}
      />
      {[-12, -6, 0, 6, 12].map((dx) => (
        <B
          key={`post-s-${dx}`}
          args={[0.06, 1.0, 0.06]}
          position={[cx + dx, 0.55, z1 - 0.7]}
          material={brushedSteel}
        />
      ))}
      <B
        args={[0.04, 0.95, depth - 1.8]}
        position={[x1 - 0.7, 0.55, cz]}
        material={glass}
        castShadow={false}
      />
      <B
        args={[0.08, 0.05, depth - 1.8]}
        position={[x1 - 0.7, 1.05, cz]}
        material={brushedSteel}
      />
      {[-6, -2, 2, 6].map((dz) => (
        <B
          key={`post-e-${dz}`}
          args={[0.06, 1.0, 0.06]}
          position={[x1 - 0.7, 0.55, cz + dz]}
          material={brushedSteel}
        />
      ))}

      <ZoneMarker position={[cx, 2.55, cz - 2]} accent={accent} />
    </group>
  );
}

/** Detailed café bar with shelves, kick, and service rail */
function CafeBar() {
  const cakes = useMemo(
    () =>
      ["#f2d7e6", "#6b3b22", "#fff4d6", "#e9b6a0", "#d4a574"].map((c) =>
        mat(c, { roughness: 0.55 }),
      ),
    [],
  );
  return (
    <group position={[cx + 1, 0, cz - 4.2]}>
      <B args={[7.4, 0.92, 1.1]} position={[0, 0.46, 0]} material={woodWarm} />
      <B args={[7.35, 0.12, 0.08]} position={[0, 0.06, 0.52]} material={paintDark} />
      <B args={[7.55, 0.07, 1.22]} position={[0, 0.96, 0]} material={ceramicWarm} />
      <B
        args={[7.2, 0.55, 0.04]}
        position={[0, 0.55, 0.56]}
        material={mat("#4a3224", { roughness: 0.7 })}
      />
      <mesh
        position={[0, 0.72, 0.62]}
        rotation={[0, 0, Math.PI / 2]}
        material={brushedSteel}
      >
        <cylinderGeometry args={[0.025, 0.025, 7.0, 10]} />
      </mesh>
      <B args={[7.2, 1.1, 0.08]} position={[0, 1.55, -0.52]} material={plasterWarm} />
      <B args={[7.0, 0.05, 0.35]} position={[0, 1.45, -0.32]} material={woodWarm} />
      <B args={[7.0, 0.05, 0.35]} position={[0, 1.85, -0.32]} material={woodWarm} />
      <B
        args={[6.8, 0.02, 0.08]}
        position={[0, 1.42, -0.2]}
        material={emitWarm(1.6)}
        castShadow={false}
      />
      {cakes.map((m, i) => (
        <mesh key={i} position={[-1.2 + i * 0.55, 1.1, 0.05]} material={m}>
          <cylinderGeometry args={[0.11, 0.11, 0.12, 14]} />
        </mesh>
      ))}
      <B args={[2.4, 0.7, 0.04]} position={[-2.2, 2.05, -0.48]} material={paintDark} />
      <B
        args={[2.1, 0.08, 0.02]}
        position={[-2.2, 2.15, -0.45]}
        material={glowMat("#ff2a3a", 2.0)}
        castShadow={false}
      />
      <B args={[0.1, 1.0, 1.15]} position={[-3.75, 0.5, 0]} material={woodWarm} />
      <B args={[0.1, 1.0, 1.15]} position={[3.75, 0.5, 0]} material={woodWarm} />
    </group>
  );
}

function CafeTable({ position }: { position: [number, number, number] }) {
  const chair = useMemo(() => mat("#2a2420", { roughness: 0.85 }), []);
  return (
    <group position={position}>
      <B args={[1.1, 0.06, 1.1]} position={[0, 0.74, 0]} material={woodWarm} />
      <mesh position={[0, 0.38, 0]} material={darkMetal}>
        <cylinderGeometry args={[0.05, 0.07, 0.72, 10]} />
      </mesh>
      <B args={[0.5, 0.04, 0.5]} position={[0, 0.03, 0]} material={rubberBlack} />
      {[
        [-0.62, 0.22],
        [0.62, -0.18],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <B args={[0.38, 0.08, 0.38]} position={[0, 0.48, 0]} material={chair} />
          <B args={[0.06, 0.48, 0.06]} position={[0, 0.24, 0]} material={darkMetal} />
          <B args={[0.38, 0.32, 0.05]} position={[0, 0.72, -0.16]} material={chair} />
        </group>
      ))}
    </group>
  );
}

/** Ground, open café / lobby plaza */
export function Floor0Open() {
  const y = floorY(0);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#f0b45a"
        floorTint="#2a2218"
        title="Floor 0 · Café Lobby"
        glass={glassWindow}
      />
      <group position={[0, y, 0]}>
        <CafeBar />
        {[-10, -5, 0, 5, 10].map((dx) => (
          <CafeTable key={dx} position={[cx + dx * 0.85, 0, cz + 2.8]} />
        ))}
        <Sofa
          position={[cx + 9, 0, cz - 1]}
          rotationY={-Math.PI / 2}
          color="#5a4638"
          width={2.4}
        />
        <Sofa
          position={[cx + 9, 0, cz + 2.2]}
          rotationY={-Math.PI / 2}
          color="#5a4638"
          width={2.4}
        />
        <B
          args={[1.2, 0.08, 0.7]}
          position={[cx + 7.6, 0.38, cz + 0.6]}
          material={woodWarm}
        />
        <B
          args={[0.08, 0.36, 0.08]}
          position={[cx + 7.6, 0.18, cz + 0.6]}
          material={darkMetal}
        />
        <Plant position={[cx - 12, 0, cz - 3]} />
        <Plant position={[cx + 12, 0, cz - 3]} />
        <Plant position={[cx - 12, 0, cz + 4]} />
        <Plant position={[cx + 6, 0, cz - 2]} />
        <B
          args={[8.5, 0.06, 0.06]}
          position={[cx + 1, 2.4, cz - 4.65]}
          material={glowMat("#ff2a3a", 2.0)}
          castShadow={false}
        />
        <B
          args={[0.45, 2.6, 0.45]}
          position={[x1 - 4.2, 1.3, cz - 2]}
          material={limestone}
        />
        <B
          args={[0.52, 0.08, 0.52]}
          position={[x1 - 4.2, 2.62, cz - 2]}
          material={brushedSteel}
        />
        <B
          args={[0.45, 2.6, 0.45]}
          position={[x1 - 4.2, 1.3, cz + 3]}
          material={limestone}
        />
        <B
          args={[0.52, 0.08, 0.52]}
          position={[x1 - 4.2, 2.62, cz + 3]}
          material={brushedSteel}
        />
      </group>
    </group>
  );
}

/** Floor 1, open residences */
export function Floor1Open() {
  const bed = useMemo(() => mat("#3a4558", { roughness: 0.9 }), []);
  const sheet = useMemo(() => mat("#d8dde8", { roughness: 0.85 }), []);
  const y = floorY(1);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#7ec8e3"
        floorTint="#1c1e24"
        title="Floor 1 · Residences"
        glass={glassWindow}
      />
      <group position={[0, y, 0]}>
        {[-6.5, 0.5, 7.5].map((dx) => (
          <group key={dx}>
            <B
              args={[0.14, 2.2, depth * 0.55]}
              position={[cx + dx, 1.15, cz - 1]}
              material={mat("#2a3038", { roughness: 0.85 })}
            />
            <B
              args={[0.04, 1.6, depth * 0.5]}
              position={[cx + dx + 0.1, 1.2, cz - 1]}
              material={mat("#343c46", { roughness: 0.8 })}
            />
          </group>
        ))}
        {[
          [cx - 10, cz - 3.5],
          [cx - 3, cz - 3.5],
          [cx + 4, cz - 3.5],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <B args={[2.5, 0.28, 1.8]} position={[0, 0.2, 0]} material={darkMetal} />
            <B args={[2.4, 0.35, 1.7]} position={[0, 0.42, 0]} material={bed} />
            <B args={[2.2, 0.12, 1.5]} position={[0, 0.62, 0.05]} material={sheet} />
            <B
              args={[0.55, 0.22, 0.4]}
              position={[-0.7, 0.74, -0.55]}
              material={sheet}
            />
            <B
              args={[0.55, 0.22, 0.4]}
              position={[0.7, 0.74, -0.55]}
              material={sheet}
            />
            <B
              args={[1.15, 1.25, 0.4]}
              position={[1.15, 0.72, -0.45]}
              material={woodWarm}
            />
            <B
              args={[1.05, 0.04, 0.08]}
              position={[1.15, 1.0, -0.22]}
              material={brushedSteel}
            />
            <B
              args={[0.08, 1.4, 1.8]}
              position={[0, 1.0, -1.0]}
              material={glowMat("#7ec8e3", 0.9)}
              castShadow={false}
            />
          </group>
        ))}
        <Sofa
          position={[cx + 10, 0, cz + 1]}
          rotationY={-0.4}
          color="#3d4a5c"
          width={2.6}
        />
        <Sofa
          position={[cx + 7.5, 0, cz + 3.5]}
          rotationY={0.9}
          color="#3d4a5c"
          width={2.0}
        />
        <B
          args={[1.4, 0.4, 0.7]}
          position={[cx + 8.5, 0.22, cz + 2]}
          material={paintDark}
        />
        <B
          args={[2.2, 0.08, 1.4]}
          position={[cx + 9, 0.06, cz + 2.2]}
          material={mat("#4a6078")}
        />
        <Plant position={[cx - 14, 0, cz + 3]} />
        <Plant position={[cx + 14, 0, cz - 2]} />
        <Plant position={[cx, 0, cz + 5]} />
        {[-8, 0, 8].map((dx) => (
          <mesh
            key={dx}
            position={[cx + dx, 2.4, cz + 1]}
            material={glowMat("#a8d8f0", 2.4)}
          >
            <sphereGeometry args={[0.12, 12, 12]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floor 3 — Castoria Rooftop Sky Lounge (Crown Jewel)                       */
/* -------------------------------------------------------------------------- */

/** Open-air architectural sky pergola with wide central oculus & 2 recessed smokedGlass skylights */
function SkyPergolaAndDeck() {
  const deckW = width - 0.8;
  const deckD = depth - 0.8;
  const beamY = 2.86;
  const slats = [-15.5, -13.5, -11.5, 11.5, 13.5, 15.5];

  return (
    <group name="sky-pergola-and-deck">
      {/* Obsidian terrazzo terrace deck */}
      <B
        args={[deckW, 0.08, deckD]}
        position={[cx, 0.04, cz]}
        material={obsidianTerrazzo}
        castShadow={false}
      />

      {/* 2 recessed smokedGlass skylight atrium windows looking down toward Floor 2 */}
      {[-7.2, 7.2].map((dx, idx) => (
        <group key={`skylight-${idx}`} position={[cx + dx, 0.085, cz - 4.1]}>
          {/* Dark obsidian recessed frame */}
          <B
            args={[3.6, 0.06, 2.5]}
            position={[0, 0, 0]}
            material={obsidianMatte}
            castShadow={false}
          />
          {/* SmokedGlass atrium pane */}
          <mesh position={[0, 0.036, 0]} material={smokedGlass}>
            <boxGeometry args={[3.24, 0.025, 2.14]} />
          </mesh>
          {/* Champagne-gold frame coping */}
          <B
            args={[3.68, 0.035, 0.07]}
            position={[0, 0.035, -1.24]}
            material={champagneGold}
            castShadow={false}
          />
          <B
            args={[3.68, 0.035, 0.07]}
            position={[0, 0.035, 1.24]}
            material={champagneGold}
            castShadow={false}
          />
          <B
            args={[0.07, 0.035, 2.56]}
            position={[-1.8, 0.035, 0]}
            material={champagneGold}
            castShadow={false}
          />
          <B
            args={[0.07, 0.035, 2.56]}
            position={[1.8, 0.035, 0]}
            material={champagneGold}
            castShadow={false}
          />
          {/* Subtle inner periwinkle rim */}
          <B
            args={[3.16, 0.015, 0.03]}
            position={[0, 0.022, -1.04]}
            material={neonPeriwinkle}
            castShadow={false}
          />
          <B
            args={[3.16, 0.015, 0.03]}
            position={[0, 0.022, 1.04]}
            material={neonPeriwinkle}
            castShadow={false}
          />
        </group>
      ))}

      {/* Low architectural north & west privacy parapet walls */}
      <B
        args={[width - 1.2, 1.15, 0.22]}
        position={[cx, 0.62, z0 + 0.55]}
        material={obsidianMatte}
      />
      <B
        args={[width - 1.1, 0.045, 0.26]}
        position={[cx, 1.21, z0 + 0.55]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[0.22, 1.15, depth - 1.4]}
        position={[x0 + 0.55, 0.62, cz]}
        material={obsidianMatte}
      />
      <B
        args={[0.26, 0.045, depth - 1.3]}
        position={[x0 + 0.55, 1.21, cz]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Open-air architectural sky pergola: perimeter fascia beams + wide central sky oculus */}
      <B
        args={[width - 1.2, 0.24, 0.42]}
        position={[cx, beamY, z0 + 0.65]}
        material={obsidianMatte}
      />
      <B
        args={[width - 1.2, 0.24, 0.42]}
        position={[cx, beamY, z1 - 0.65]}
        material={obsidianMatte}
      />
      <B
        args={[0.42, 0.24, depth - 1.4]}
        position={[x0 + 0.65, beamY, cz]}
        material={obsidianMatte}
      />
      <B
        args={[0.42, 0.24, depth - 1.4]}
        position={[x1 - 0.65, beamY, cz]}
        material={obsidianMatte}
      />

      {/* Champagne-gold inner oculus trim */}
      <B
        args={[width - 1.8, 0.04, 0.05]}
        position={[cx, beamY - 0.12, z0 + 0.88]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[width - 1.8, 0.04, 0.05]}
        position={[cx, beamY - 0.12, z1 - 0.88]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[0.05, 0.04, depth - 2.0]}
        position={[x0 + 0.88, beamY - 0.12, cz]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[0.05, 0.04, depth - 2.0]}
        position={[x1 - 0.88, beamY - 0.12, cz]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Side pergola louvre slats (leaving central 20-unit sky oculus completely open) */}
      {slats.map((dx) => (
        <B
          key={`slat-${dx}`}
          args={[0.14, 0.16, depth - 2.0]}
          position={[cx + dx, beamY, cz]}
          material={obsidianMatte}
          castShadow={false}
        />
      ))}

      {/* Perimeter titanium pergola columns */}
      {(
        [
          [x0 + 0.65, z0 + 0.65],
          [cx - 8, z0 + 0.65],
          [cx + 8, z0 + 0.65],
          [x1 - 0.65, z0 + 0.65],
          [x0 + 0.65, z1 - 0.65],
          [x1 - 0.65, z1 - 0.65],
        ] as const
      ).map(([px, pz], idx) => (
        <B
          key={`pergola-col-${idx}`}
          args={[0.18, beamY, 0.18]}
          position={[px, beamY / 2, pz]}
          material={titaniumTrim}
          castShadow={false}
        />
      ))}
    </group>
  );
}

/** Hero Centerpiece — Sculptural Holographic Candle Monument at [cx, 0, cz - 0.8] */
function HolographicCandleMonument() {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const candlesRef = useRef<THREE.Group>(null);

  const candles = useMemo(
    () => [
      { x: -1.14, z: 0.22, h: 0.92, baseY: 0.72, emerald: true },
      { x: -0.76, z: -0.2, h: 1.24, baseY: 0.88, emerald: false },
      { x: -0.38, z: 0.14, h: 1.56, baseY: 1.06, emerald: true },
      { x: 0, z: -0.05, h: 2.05, baseY: 1.32, emerald: true },
      { x: 0.38, z: 0.18, h: 1.62, baseY: 1.12, emerald: false },
      { x: 0.76, z: -0.16, h: 1.88, baseY: 1.28, emerald: true },
      { x: 1.14, z: 0.12, h: 2.34, baseY: 1.5, emerald: true },
    ],
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.28;
      outerRingRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.45) * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.42;
      innerRingRef.current.rotation.y = Math.cos(t * 0.38) * 0.35;
    }
    if (candlesRef.current) {
      candlesRef.current.position.y = Math.sin(t * 1.1) * 0.08;
    }
  });

  return (
    <group position={[cx, 0, cz - 0.8]} name="holographic-candle-monument">
      {/* Stepped circular obsidianMarble & champagneGold plinth (r = 2.4) */}
      <mesh position={[0, 0.12, 0]} material={obsidianMarble} receiveShadow>
        <cylinderGeometry args={[2.4, 2.52, 0.16, 40]} />
      </mesh>
      <mesh
        position={[0, 0.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={champagneGold}
      >
        <torusGeometry args={[2.4, 0.032, 10, 48]} />
      </mesh>
      <mesh
        position={[0, 0.09, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={neonViolet}
      >
        <torusGeometry args={[2.54, 0.028, 10, 48]} />
      </mesh>

      {/* Upper plinth tier */}
      <mesh position={[0, 0.28, 0]} material={obsidianMarble} receiveShadow>
        <cylinderGeometry args={[1.72, 1.84, 0.16, 36]} />
      </mesh>
      <mesh
        position={[0, 0.36, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={champagneGold}
      >
        <torusGeometry args={[1.72, 0.026, 8, 40]} />
      </mesh>

      {/* 7 floating ascending holographic candlesticks */}
      <group ref={candlesRef}>
        {candles.map((c, idx) => (
          <group key={`candle-${idx}`} position={[c.x, c.baseY, c.z]}>
            {/* Crystal holographic bar */}
            <mesh material={c.emerald ? neonEmerald : neonCobalt}>
              <boxGeometry args={[0.2, c.h, 0.2]} />
            </mesh>
            {/* Thin champagneGold upper & lower wicks */}
            <mesh material={champagneGold}>
              <cylinderGeometry args={[0.016, 0.016, c.h + 0.56, 8]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2 slowly rotating holographic torus rings */}
      <mesh
        ref={outerRingRef}
        position={[0, 1.55, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={neonViolet}
      >
        <torusGeometry args={[2.05, 0.025, 12, 64]} />
      </mesh>
      <mesh
        ref={innerRingRef}
        position={[0, 1.55, 0]}
        rotation={[Math.PI / 3, 0.4, 0]}
        material={neonPeriwinkle}
      >
        <torusGeometry args={[1.55, 0.02, 10, 56]} />
      </mesh>
    </group>
  );
}

/** Infinity-Edge Rooftop Pool along the south cutaway rim (14 × 2.4) */
function InfinityRooftopPool() {
  const poolW = 14;
  const poolD = 2.4;

  const waterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#060b1c",
        roughness: 0.05,
        metalness: 0.8,
        envMapIntensity: 2.2,
      }),
    [],
  );

  return (
    <group position={[cx - 1.2, 0, z1 - 2.6]} name="infinity-rooftop-pool">
      {/* Dark obsidian basin */}
      <B
        args={[poolW + 0.44, 0.48, poolD + 0.44]}
        position={[0, 0.26, 0]}
        material={obsidianMatte}
      />
      {/* Champagne-gold basin coping (north, west, east) */}
      <B
        args={[poolW + 0.52, 0.05, 0.14]}
        position={[0, 0.51, -poolD / 2 - 0.18]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[0.14, 0.05, poolD + 0.48]}
        position={[-poolW / 2 - 0.18, 0.51, 0]}
        material={champagneGold}
        castShadow={false}
      />
      <B
        args={[0.14, 0.05, poolD + 0.48]}
        position={[poolW / 2 + 0.18, 0.51, 0]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Dark mirror-reflective water surface */}
      <mesh position={[0, 0.48, 0]} material={waterMat}>
        <boxGeometry args={[poolW, 0.04, poolD]} />
      </mesh>

      {/* Glowing #14F195 / #3c3cfa underwater step strips */}
      <B
        args={[poolW - 0.5, 0.03, 0.07]}
        position={[0, 0.45, -poolD / 2 + 0.28]}
        material={neonEmerald}
        castShadow={false}
      />
      <B
        args={[poolW - 0.5, 0.03, 0.07]}
        position={[0, 0.45, poolD / 2 - 0.22]}
        material={neonCobalt}
        castShadow={false}
      />

      {/* Frameless smokedGlass infinity edge along south rim */}
      <mesh position={[0, 0.42, poolD / 2 + 0.2]} material={smokedGlass}>
        <boxGeometry args={[poolW + 0.2, 0.62, 0.045]} />
      </mesh>
    </group>
  );
}

/** Curved sunken VIP velvet lounge pod with rounded modular sectional arc & obsidian fire-bowl table */
function VelvetLoungePod({
  position,
  rotationY = 0,
  velvetMat,
}: {
  position: [number, number, number];
  rotationY?: number;
  velvetMat: THREE.Material;
}) {
  const segments = useMemo(() => {
    const count = 9;
    const startA = -Math.PI * 0.62;
    const endA = Math.PI * 0.62;
    const radius = 2.15;
    return Array.from({ length: count }, (_, i) => {
      const a = startA + (i / (count - 1)) * (endA - startA);
      return {
        a,
        x: Math.sin(a) * radius,
        z: Math.cos(a) * radius,
        bx: Math.sin(a) * (radius + 0.34),
        bz: Math.cos(a) * (radius + 0.34),
      };
    });
  }, []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Raised circular obsidian step ring + champagneGold rim */}
      <mesh position={[0, 0.12, 0]} material={obsidianMatte} receiveShadow>
        <cylinderGeometry args={[3.1, 3.22, 0.16, 36]} />
      </mesh>
      <mesh
        position={[0, 0.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={champagneGold}
      >
        <torusGeometry args={[3.1, 0.028, 8, 40]} />
      </mesh>
      {/* Inner sunken obsidianMarble platform */}
      <mesh position={[0, 0.16, 0]} material={obsidianMarble} receiveShadow>
        <cylinderGeometry args={[2.68, 2.68, 0.1, 32]} />
      </mesh>

      {/* Curved modular velvet sectional arc (smooth rounded bolsters & cushions, no sharp boxes) */}
      {segments.map((s, idx) => (
        <group key={`seg-${idx}`}>
          {/* Rounded seat cushion cylinder */}
          <mesh
            position={[s.x, 0.44, s.z]}
            material={velvetMat}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.48, 0.46, 0.38, 18]} />
          </mesh>
          {/* Rounded bolster backrest */}
          <mesh
            position={[s.bx, 0.78, s.bz]}
            rotation={[0, s.a, Math.PI / 2]}
            material={velvetMat}
            castShadow
          >
            <capsuleGeometry args={[0.22, 0.46, 8, 14]} />
          </mesh>
        </group>
      ))}

      {/* Low glowing obsidian fire-bowl cocktail table with neonGold core */}
      <group position={[0, 0.21, 0.15]}>
        <mesh position={[0, 0.18, 0]} material={obsidianMatte} castShadow>
          <cylinderGeometry args={[0.92, 0.74, 0.36, 28]} />
        </mesh>
        <mesh
          position={[0, 0.36, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={champagneGold}
        >
          <torusGeometry args={[0.9, 0.024, 8, 32]} />
        </mesh>
        {/* Glowing neonGold fire-bowl core */}
        <mesh position={[0, 0.34, 0]} material={neonGold}>
          <cylinderGeometry args={[0.38, 0.28, 0.08, 20]} />
        </mesh>
        <mesh
          position={[0, 0.41, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={neonGold}
        >
          <torusGeometry args={[0.26, 0.022, 8, 24]} />
        </mesh>
      </group>
    </group>
  );
}

/** Minimalist Sky Bar on the north terrace: curved obsidianFluted counter, backlit spirit monoliths, 5 brass-velvet stools */
function MinimalistSkyBar() {
  const stoolX = [-3.0, -1.5, 0, 1.5, 3.0];

  return (
    <group position={[cx - 0.4, 0, z0 + 3.45]} name="minimalist-sky-bar">
      {/* Curved obsidianFluted bar counter */}
      <mesh position={[0, 0.54, 0]} material={obsidianFluted} castShadow>
        <boxGeometry args={[7.8, 1.0, 1.05]} />
      </mesh>
      {/* Rounded fluted end caps */}
      <mesh position={[-3.9, 0.54, 0]} material={obsidianFluted} castShadow>
        <cylinderGeometry args={[0.525, 0.525, 1.0, 18]} />
      </mesh>
      <mesh position={[3.9, 0.54, 0]} material={obsidianFluted} castShadow>
        <cylinderGeometry args={[0.525, 0.525, 1.0, 18]} />
      </mesh>

      {/* Polished obsidianMarble bar top + champagneGold lip */}
      <mesh position={[0, 1.07, 0]} material={obsidianMarble}>
        <boxGeometry args={[8.0, 0.07, 1.24]} />
      </mesh>
      <mesh position={[-4.0, 1.07, 0]} material={obsidianMarble}>
        <cylinderGeometry args={[0.62, 0.62, 0.07, 18]} />
      </mesh>
      <mesh position={[4.0, 1.07, 0]} material={obsidianMarble}>
        <cylinderGeometry args={[0.62, 0.62, 0.07, 18]} />
      </mesh>
      <B
        args={[8.05, 0.035, 0.05]}
        position={[0, 1.07, 0.62]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Recessed neonViolet under-bar wash */}
      <B
        args={[7.5, 0.035, 0.06]}
        position={[0, 0.14, 0.55]}
        material={neonViolet}
        castShadow={false}
      />
      <B
        args={[7.6, 0.03, 0.05]}
        position={[0, 1.01, 0.58]}
        material={neonViolet}
        castShadow={false}
      />

      {/* Backlit crystal spirit monolith shelves against north parapet */}
      <group position={[0, 0, -2.1]}>
        {[-2.4, 0, 2.4].map((sx, idx) => (
          <group key={`monolith-${idx}`} position={[sx, 0, 0]}>
            <B
              args={[1.8, 2.35, 0.34]}
              position={[0, 1.22, 0]}
              material={obsidianMatte}
            />
            <B
              args={[1.86, 0.04, 0.38]}
              position={[0, 2.4, 0]}
              material={champagneGold}
              castShadow={false}
            />
            {/* Backlit glow panel */}
            <B
              args={[1.52, 1.95, 0.04]}
              position={[0, 1.32, 0.16]}
              material={idx === 1 ? neonViolet : neonPeriwinkle}
              castShadow={false}
            />
            {/* Floating glass spirit shelves */}
            {[0.82, 1.32, 1.82].map((sy, sIdx) => (
              <mesh
                key={`shelf-${sIdx}`}
                position={[0, sy, 0.24]}
                material={smokedGlass}
              >
                <boxGeometry args={[1.56, 0.03, 0.26]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 5 sleek brass-pedestal velvet bar stools */}
      {stoolX.map((sx, idx) => (
        <group key={`stool-${idx}`} position={[sx, 0, 1.15]}>
          {/* Brass base disc */}
          <mesh position={[0, 0.06, 0]} material={champagneGold}>
            <cylinderGeometry args={[0.24, 0.26, 0.04, 18]} />
          </mesh>
          {/* Brass pedestal column */}
          <mesh position={[0, 0.41, 0]} material={champagneGold}>
            <cylinderGeometry args={[0.032, 0.042, 0.68, 12]} />
          </mesh>
          {/* Footrest ring */}
          <mesh
            position={[0, 0.26, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={champagneGold}
          >
            <torusGeometry args={[0.16, 0.014, 8, 20]} />
          </mesh>
          {/* Rounded velvet seat */}
          <mesh position={[0, 0.78, 0]} material={velvetPlum} castShadow>
            <cylinderGeometry args={[0.24, 0.22, 0.12, 20]} />
          </mesh>
          {/* Low curved velvet backrest bolster */}
          <mesh
            position={[0, 0.94, 0.18]}
            rotation={[0, 0, Math.PI / 2]}
            material={velvetPlum}
          >
            <capsuleGeometry args={[0.065, 0.26, 6, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Floor 3 — Castoria Rooftop Sky Lounge (Crown Jewel) */
export function Floor3Open() {
  const y = floorY(3);

  return (
    <group position={[0, y, 0]} name="floor-3-sky-lounge">
      <SkyPergolaAndDeck />
      <HolographicCandleMonument />
      <InfinityRooftopPool />
      {/* 2 Curved Sunken VIP Velvet Lounge Pods (West Plum & East Cobalt) */}
      <VelvetLoungePod
        position={[cx - 11.4, 0, cz + 1.8]}
        rotationY={-Math.PI * 0.75}
        velvetMat={velvetPlum}
      />
      <VelvetLoungePod
        position={[cx + 10.6, 0, cz - 0.8]}
        rotationY={Math.PI * 0.72}
        velvetMat={velvetCobalt}
      />
      <MinimalistSkyBar />
    </group>
  );
}
