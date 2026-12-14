"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { glowMat, mat, stoneTex } from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  ceramicWarm,
  darkMetal,
  glassRoof,
  glassWindow,
  limestone,
  paintDark,
  plasterWarm,
  rubberBlack,
  woodWarm,
  emitWash,
  emitWarm,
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
      <B args={[w * 0.92, 0.1, 0.7]} position={[0, 0.56, 0.02]} material={cushion} />
      <B args={[w, 0.52, 0.16]} position={[0, 0.72, -0.34]} material={m} />
      <B args={[0.14, 0.32, 0.82]} position={[-w / 2 + 0.07, 0.58, 0]} material={m} />
      <B args={[0.14, 0.32, 0.82]} position={[w / 2 - 0.07, 0.58, 0]} material={m} />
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
      {/* Recessed panel inset */}
      <B
        args={
          isLongX
            ? [w * 0.92, h * 0.62, d * 0.35]
            : [w * 0.35, h * 0.62, d * 0.92]
        }
        position={isLongX ? [0, 0.08, d * 0.25] : [w * 0.25, 0.08, 0]}
        material={mat("#ddd4c6", { roughness: 0.86 })}
      />
      {/* Baseboard */}
      <B
        args={isLongX ? [w, 0.14, d * 1.4] : [w * 1.4, 0.14, d]}
        position={[0, -h / 2 + 0.07, isLongX ? d * 0.2 : 0]}
        material={woodWarm}
      />
      {/* Cornice */}
      <B
        args={isLongX ? [w, 0.1, d * 1.5] : [w * 1.5, 0.1, d]}
        position={[0, h / 2 - 0.05, isLongX ? d * 0.25 : 0]}
        material={limestone}
      />
      {/* Accent reveal strip */}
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
      {/* Glass roof — orbit camera looks down into the floor */}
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
      {/* Recessed light trays */}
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
      {/* Sparse grout lines — visual scale without heavy draw cost */}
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
  /** Top deck doubles as the villa roof — keep it clear so rooms show from orbit. */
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

      {/* Cutaway glass rail with posts */}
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
      {/* Base cabinet */}
      <B args={[7.4, 0.92, 1.1]} position={[0, 0.46, 0]} material={woodWarm} />
      {/* Toe kick */}
      <B args={[7.35, 0.12, 0.08]} position={[0, 0.06, 0.52]} material={paintDark} />
      {/* Countertop */}
      <B args={[7.55, 0.07, 1.22]} position={[0, 0.96, 0]} material={ceramicWarm} />
      {/* Front fascia panel */}
      <B args={[7.2, 0.55, 0.04]} position={[0, 0.55, 0.56]} material={mat("#4a3224", { roughness: 0.7 })} />
      {/* Brass rail */}
      <mesh position={[0, 0.72, 0.62]} rotation={[0, 0, Math.PI / 2]} material={brushedSteel}>
        <cylinderGeometry args={[0.025, 0.025, 7.0, 10]} />
      </mesh>
      {/* Backsplash + shelf */}
      <B args={[7.2, 1.1, 0.08]} position={[0, 1.55, -0.52]} material={plasterWarm} />
      <B args={[7.0, 0.05, 0.35]} position={[0, 1.45, -0.32]} material={woodWarm} />
      <B args={[7.0, 0.05, 0.35]} position={[0, 1.85, -0.32]} material={woodWarm} />
      {/* Under-shelf wash */}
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
      {/* Menu board */}
      <B args={[2.4, 0.7, 0.04]} position={[-2.2, 2.05, -0.48]} material={paintDark} />
      <B
        args={[2.1, 0.08, 0.02]}
        position={[-2.2, 2.15, -0.45]}
        material={glowMat("#ff2a3a", 2.0)}
        castShadow={false}
      />
      {/* Side ends with thickness */}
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

/** Ground — open café / lobby plaza */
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
        <Sofa position={[cx + 9, 0, cz - 1]} rotationY={-Math.PI / 2} color="#5a4638" width={2.4} />
        <Sofa position={[cx + 9, 0, cz + 2.2]} rotationY={-Math.PI / 2} color="#5a4638" width={2.4} />
        {/* Lounge coffee table */}
        <B args={[1.2, 0.08, 0.7]} position={[cx + 7.6, 0.38, cz + 0.6]} material={woodWarm} />
        <B args={[0.08, 0.36, 0.08]} position={[cx + 7.6, 0.18, cz + 0.6]} material={darkMetal} />
        <Plant position={[cx - 12, 0, cz - 3]} />
        <Plant position={[cx + 12, 0, cz - 3]} />
        <Plant position={[cx - 12, 0, cz + 4]} />
        <Plant position={[cx + 6, 0, cz - 2]} />
        {/* Neon café strip — controlled, not arcade */}
        <B
          args={[8.5, 0.06, 0.06]}
          position={[cx + 1, 2.4, cz - 4.65]}
          material={glowMat("#ff2a3a", 2.0)}
          castShadow={false}
        />
        {/* Column accents near escalator approach */}
        <B args={[0.45, 2.6, 0.45]} position={[x1 - 4.2, 1.3, cz - 2]} material={limestone} />
        <B args={[0.52, 0.08, 0.52]} position={[x1 - 4.2, 2.62, cz - 2]} material={brushedSteel} />
        <B args={[0.45, 2.6, 0.45]} position={[x1 - 4.2, 1.3, cz + 3]} material={limestone} />
        <B args={[0.52, 0.08, 0.52]} position={[x1 - 4.2, 2.62, cz + 3]} material={brushedSteel} />
      </group>
    </group>
  );
}

/** Floor 1 — open residences */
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
            <B args={[0.55, 0.22, 0.4]} position={[-0.7, 0.74, -0.55]} material={sheet} />
            <B args={[0.55, 0.22, 0.4]} position={[0.7, 0.74, -0.55]} material={sheet} />
            <B args={[1.15, 1.25, 0.4]} position={[1.15, 0.72, -0.45]} material={woodWarm} />
            <B args={[1.05, 0.04, 0.08]} position={[1.15, 1.0, -0.22]} material={brushedSteel} />
            <B
              args={[0.08, 1.4, 1.8]}
              position={[0, 1.0, -1.0]}
              material={glowMat("#7ec8e3", 0.9)}
              castShadow={false}
            />
          </group>
        ))}
        <Sofa position={[cx + 10, 0, cz + 1]} rotationY={-0.4} color="#3d4a5c" width={2.6} />
        <Sofa position={[cx + 7.5, 0, cz + 3.5]} rotationY={0.9} color="#3d4a5c" width={2.0} />
        <B args={[1.4, 0.4, 0.7]} position={[cx + 8.5, 0.22, cz + 2]} material={paintDark} />
        <B args={[2.2, 0.08, 1.4]} position={[cx + 9, 0.06, cz + 2.2]} material={mat("#4a6078")} />
        <Plant position={[cx - 14, 0, cz + 3]} />
        <Plant position={[cx + 14, 0, cz - 2]} />
        <Plant position={[cx, 0, cz + 5]} />
        {[-8, 0, 8].map((dx) => (
          <mesh key={dx} position={[cx + dx, 2.4, cz + 1]} material={glowMat("#a8d8f0", 2.4)}>
            <sphereGeometry args={[0.12, 12, 12]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Floor 3 — open upper lounge */
export function Floor3Open() {
  const velvet = useMemo(() => mat("#3a2a48", { roughness: 0.9 }), []);
  const y = floorY(3);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#d6a3ff"
        floorTint="#1e1a22"
        title="Floor 3 · Upper Lounge"
        glass={glassWindow}
        glassFloor
      />
      <group position={[0, y, 0]}>
        <Sofa position={[cx - 8, 0, cz + 1]} color="#4a3560" width={2.8} />
        <Sofa position={[cx - 5, 0, cz + 3.5]} rotationY={0.7} color="#4a3560" width={2.2} />
        <Sofa position={[cx + 8, 0, cz + 0.5]} rotationY={-0.5} color="#5a4070" width={2.4} />
        <B args={[1.6, 0.42, 0.8]} position={[cx - 6.5, 0.22, cz + 2]} material={velvet} />
        <B args={[2.8, 0.05, 2.0]} position={[cx - 6.5, 0.05, cz + 2.2]} material={mat("#5a3a78")} />
        {/* Lounge bar */}
        <B args={[6.5, 0.9, 1.0]} position={[cx + 1, 0.48, cz - 4]} material={paintDark} />
        <B args={[6.6, 0.06, 1.1]} position={[cx + 1, 0.95, cz - 4]} material={brushedSteel} />
        <B args={[6.4, 0.04, 0.06]} position={[cx + 1, 0.7, cz - 3.48]} material={glowMat("#d6a3ff", 1.5)} castShadow={false} />
        {[-2, -0.5, 1, 2.5].map((dx) => (
          <mesh
            key={dx}
            position={[cx + 1 + dx, 1.05, cz - 4]}
            material={glowMat("#d6a3ff", 1.8)}
          >
            <cylinderGeometry args={[0.06, 0.08, 0.18, 12]} />
          </mesh>
        ))}
        {[-3, -1, 1, 3].map((dx) => (
          <group key={dx} position={[cx + 1 + dx, 0, cz - 2.6]}>
            <B args={[0.42, 0.08, 0.42]} position={[0, 0.72, 0]} material={brushedSteel} />
            <mesh position={[0, 0.36, 0]} material={darkMetal}>
              <cylinderGeometry args={[0.04, 0.05, 0.72, 10]} />
            </mesh>
          </group>
        ))}
        <group position={[cx + 11, 0, cz]}>
          <mesh position={[0, 1.2, 0]} rotation={[-0.9, 0.3, 0]} material={brushedSteel}>
            <cylinderGeometry args={[0.1, 0.14, 1.4, 16]} />
          </mesh>
          <B args={[0.5, 0.15, 0.5]} position={[0, 0.1, 0]} material={mat("#1a1715")} />
        </group>
        <Plant position={[cx - 13, 0, cz - 2]} />
        <Plant position={[cx + 6, 0, cz + 4]} />
        <Plant position={[cx - 2, 0, cz + 5]} />
        {Array.from({ length: 16 }).map((_, i) => (
          <mesh
            key={i}
            position={[
              cx - 10 + i * 1.35,
              2.55 - Math.sin(i * 0.5) * 0.2,
              cz + 4.2,
            ]}
            material={glowMat("#e8c8ff", 2.4)}
          >
            <sphereGeometry args={[0.05, 8, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
