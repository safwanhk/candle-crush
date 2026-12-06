"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { glowMat, mat, planks, stoneTex } from "@/components/villa/villa3d/textures";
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
  const leg = useMemo(
    () => mat("#1a1614", { roughness: 0.4, metalness: 0.35 }),
    [],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <B args={[w, 0.38, 0.82]} position={[0, 0.34, 0]} material={m} />
      <B args={[w, 0.52, 0.16]} position={[0, 0.72, -0.34]} material={m} />
      <B args={[0.14, 0.32, 0.82]} position={[-w / 2 + 0.07, 0.58, 0]} material={m} />
      <B args={[0.14, 0.32, 0.82]} position={[w / 2 - 0.07, 0.58, 0]} material={m} />
      <B args={[0.08, 0.18, 0.08]} position={[-w / 2 + 0.14, 0.09, 0.28]} material={leg} />
      <B args={[0.08, 0.18, 0.08]} position={[w / 2 - 0.14, 0.09, 0.28]} material={leg} />
      <B args={[0.08, 0.18, 0.08]} position={[-w / 2 + 0.14, 0.09, -0.28]} material={leg} />
      <B args={[0.08, 0.18, 0.08]} position={[w / 2 - 0.14, 0.09, -0.28]} material={leg} />
    </group>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  const pot = useMemo(() => mat("#cfc9bd", { roughness: 0.82 }), []);
  const leaf = useMemo(() => mat("#2c5a33", { roughness: 0.72 }), []);
  return (
    <group position={position}>
      <B args={[0.42, 0.4, 0.42]} position={[0, 0.2, 0]} material={pot} />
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

function OpenDeck({
  y,
  accent,
  floorTint,
  title: _title,
  glass,
}: {
  y: number;
  accent: string;
  floorTint: string;
  title: string;
  glass: THREE.Material;
}) {
  void _title;
  const floor = useMemo(
    () =>
      mat("#fff", {
        map: stoneTex(floorTint),
        roughness: 0.78,
        metalness: 0.08,
      }),
    [floorTint],
  );
  const rug = useMemo(() => mat(accent, { roughness: 0.95 }), [accent]);
  const wall = useMemo(
    () => mat("#fff", { map: planks("#3a342e"), roughness: 0.88 }),
    [],
  );
  const trim = useMemo(
    () => mat("#c8bfb0", { roughness: 0.45, metalness: 0.2 }),
    [],
  );

  return (
    <group position={[0, y, 0]}>
      <B
        args={[width - 1.2, 0.06, depth - 1.2]}
        position={[cx, 0.04, cz]}
        material={floor}
        castShadow={false}
      />
      <B
        args={[width * 0.42, 0.03, depth * 0.22]}
        position={[cx - 2, 0.07, cz]}
        material={rug}
        castShadow={false}
      />
      <B
        args={[width - 1.4, 2.55, 0.16]}
        position={[cx, 1.35, z0 + 0.55]}
        material={wall}
      />
      <B
        args={[0.16, 2.55, depth - 1.6]}
        position={[x0 + 0.55, 1.35, cz]}
        material={wall}
      />
      {/* Baked ceiling wash — keep under the next slab (not through the roof) */}
      <B
        args={[width * 0.55, 0.04, depth * 0.4]}
        position={[cx, 2.55, cz - 0.8]}
        material={glowMat(accent, 0.4)}
        castShadow={false}
      />
      <B
        args={[width - 2.2, 0.04, 0.1]}
        position={[cx, 2.72, z0 + 1.1]}
        material={glowMat(accent, 1.1)}
        castShadow={false}
      />
      <B
        args={[0.1, 0.04, depth - 2.4]}
        position={[x0 + 1.1, 2.72, cz]}
        material={glowMat(accent, 0.9)}
        castShadow={false}
      />
      {/* cutaway glass rail */}
      <B
        args={[width - 1.6, 0.95, 0.04]}
        position={[cx, 0.55, z1 - 0.7]}
        material={glass}
        castShadow={false}
      />
      <B
        args={[width - 1.6, 0.05, 0.08]}
        position={[cx, 1.05, z1 - 0.7]}
        material={trim}
      />
      <B
        args={[0.04, 0.95, depth - 1.8]}
        position={[x1 - 0.7, 0.55, cz]}
        material={glass}
        castShadow={false}
      />
      <B
        args={[0.08, 0.05, depth - 1.8]}
        position={[x1 - 0.7, 1.05, cz]}
        material={trim}
      />

      <ZoneMarker position={[cx, 2.55, cz - 2]} accent={accent} />
    </group>
  );
}

/** One shared glass material for all open floors */
const SHARED_GLASS = new THREE.MeshStandardMaterial({
  color: "#c5d8f0",
  roughness: 0.12,
  metalness: 0.15,
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
  envMapIntensity: 1.2,
});

function useGlass() {
  return SHARED_GLASS;
}

/** Ground — open café / lobby plaza */
export function Floor0Open() {
  const wood = useMemo(() => mat("#3b2416", { roughness: 0.55 }), []);
  const marble = useMemo(() => mat("#ece8e1", { roughness: 0.28 }), []);
  const chair = useMemo(() => mat("#2a2420", { roughness: 0.85 }), []);
  const cakeMats = useMemo(
    () =>
      ["#f2d7e6", "#6b3b22", "#fff4d6", "#e9b6a0", "#d4a574"].map((c) =>
        mat(c, { roughness: 0.6 }),
      ),
    [],
  );
  const glass = useGlass();
  const y = floorY(0);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#f0b45a"
        floorTint="#2a2218"
        title="Floor 0 · Café Lobby"
        glass={glass}
      />
      <group position={[0, y, 0]}>
        <B args={[7.2, 0.95, 1.05]} position={[cx + 1, 0.5, cz - 4.2]} material={wood} />
        <B args={[7.3, 0.06, 1.15]} position={[cx + 1, 1.0, cz - 4.2]} material={marble} />
        {cakeMats.map((m, i) => (
          <mesh key={i} position={[cx - 0.5 + i * 0.45, 1.12, cz - 4.2]} material={m}>
            <cylinderGeometry args={[0.1, 0.1, 0.1, 16]} />
          </mesh>
        ))}
        {[-10, -5, 0, 5, 10].map((dx) => (
          <group key={dx} position={[cx + dx * 0.85, 0, cz + 2.8]}>
            <B args={[1.05, 0.08, 1.05]} position={[0, 0.72, 0]} material={wood} />
            <B args={[0.08, 0.72, 0.08]} position={[0, 0.36, 0]} material={wood} />
            <B args={[0.36, 0.52, 0.36]} position={[-0.58, 0.26, 0.2]} material={chair} />
            <B args={[0.36, 0.52, 0.36]} position={[0.58, 0.26, -0.15]} material={chair} />
          </group>
        ))}
        <Sofa position={[cx + 9, 0, cz - 1]} rotationY={-Math.PI / 2} color="#5a4638" width={2.4} />
        <Sofa position={[cx + 9, 0, cz + 2.2]} rotationY={-Math.PI / 2} color="#5a4638" width={2.4} />
        <Plant position={[cx - 12, 0, cz - 3]} />
        <Plant position={[cx + 12, 0, cz - 3]} />
        <Plant position={[cx - 12, 0, cz + 4]} />
        <B
          args={[10, 0.08, 0.08]}
          position={[cx + 1, 2.35, cz - 4.6]}
          material={glowMat("#ff2a3a", 2.2)}
          castShadow={false}
        />
      </group>
    </group>
  );
}

/** Floor 1 — open residences */
export function Floor1Open() {
  const bed = useMemo(() => mat("#3a4558", { roughness: 0.9 }), []);
  const sheet = useMemo(() => mat("#d8dde8", { roughness: 0.85 }), []);
  const glass = useGlass();
  const y = floorY(1);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#7ec8e3"
        floorTint="#1c1e24"
        title="Floor 1 · Residences"
        glass={glass}
      />
      <group position={[0, y, 0]}>
        {/* soft suite dividers */}
        {[-6.5, 0.5, 7.5].map((dx) => (
          <B
            key={dx}
            args={[0.12, 2.1, depth * 0.55]}
            position={[cx + dx, 1.1, cz - 1]}
            material={mat("#2a3038", { roughness: 0.85 })}
          />
        ))}
        {[
          [cx - 10, cz - 3.5],
          [cx - 3, cz - 3.5],
          [cx + 4, cz - 3.5],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <B args={[2.4, 0.35, 1.7]} position={[0, 0.28, 0]} material={bed} />
            <B args={[2.2, 0.12, 1.5]} position={[0, 0.5, 0.05]} material={sheet} />
            <B args={[0.55, 0.22, 0.4]} position={[-0.7, 0.62, -0.55]} material={sheet} />
            <B args={[0.55, 0.22, 0.4]} position={[0.7, 0.62, -0.55]} material={sheet} />
            <B args={[1.1, 1.2, 0.35]} position={[1.1, 0.7, -0.4]} material={mat("#2e3644")} />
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
        <B args={[1.4, 0.4, 0.7]} position={[cx + 8.5, 0.22, cz + 2]} material={mat("#2a3038")} />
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
  const chrome = useMemo(
    () => mat("#b8bcc8", { metalness: 0.75, roughness: 0.3 }),
    [],
  );
  const glass = useGlass();
  const y = floorY(3);

  return (
    <group>
      <OpenDeck
        y={y}
        accent="#d6a3ff"
        floorTint="#1e1a22"
        title="Floor 3 · Upper Lounge"
        glass={glass}
      />
      <group position={[0, y, 0]}>
        <Sofa position={[cx - 8, 0, cz + 1]} color="#4a3560" width={2.8} />
        <Sofa position={[cx - 5, 0, cz + 3.5]} rotationY={0.7} color="#4a3560" width={2.2} />
        <Sofa position={[cx + 8, 0, cz + 0.5]} rotationY={-0.5} color="#5a4070" width={2.4} />
        <B args={[1.6, 0.42, 0.8]} position={[cx - 6.5, 0.22, cz + 2]} material={velvet} />
        <B args={[2.8, 0.05, 2.0]} position={[cx - 6.5, 0.05, cz + 2.2]} material={mat("#5a3a78")} />
        <B args={[6.5, 0.9, 1.0]} position={[cx + 1, 0.48, cz - 4]} material={mat("#2a2230")} />
        <B args={[6.6, 0.06, 1.1]} position={[cx + 1, 0.95, cz - 4]} material={chrome} />
        {[-2, -0.5, 1, 2.5].map((dx) => (
          <mesh
            key={dx}
            position={[cx + 1 + dx, 1.05, cz - 4]}
            material={glowMat("#d6a3ff", 1.8)}
          >
            <cylinderGeometry args={[0.06, 0.08, 0.18, 12]} />
          </mesh>
        ))}
        {/* lounge stools */}
        {[-3, -1, 1, 3].map((dx) => (
          <group key={dx} position={[cx + 1 + dx, 0, cz - 2.6]}>
            <B args={[0.42, 0.08, 0.42]} position={[0, 0.72, 0]} material={chrome} />
            <B args={[0.08, 0.72, 0.08]} position={[0, 0.36, 0]} material={chrome} />
          </group>
        ))}
        <group position={[cx + 11, 0, cz]}>
          <mesh position={[0, 1.2, 0]} rotation={[-0.9, 0.3, 0]} material={chrome}>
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
