"use client";

import { Text } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import {
  brickTex,
  glowMat,
  mat,
  planks,
  tribalRugTex,
} from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  darkMetal,
  glassWindow,
  paintDark,
  woodWarm,
} from "@/components/villa/villa3d/materials";

const { cx, cz } = BUILDING;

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

function BarStool({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.78, 0]} material={paintDark} castShadow>
        <cylinderGeometry args={[0.22, 0.24, 0.07, 20]} />
      </mesh>
      <mesh position={[0, 0.42, 0]} material={brushedSteel} castShadow>
        <cylinderGeometry args={[0.028, 0.032, 0.72, 10]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} material={darkMetal} castShadow>
        <cylinderGeometry args={[0.22, 0.24, 0.05, 18]} />
      </mesh>
      {/* Footrest ring */}
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} material={brushedSteel}>
        <torusGeometry args={[0.16, 0.012, 8, 24]} />
      </mesh>
    </group>
  );
}

function CafeChair({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const seat = useMemo(
    () => mat("#fff", { map: planks("#c4a882", 31), roughness: 0.55 }),
    [],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Curved light-wood seat shell */}
      <mesh position={[0, 0.48, 0]} material={seat} castShadow>
        <boxGeometry args={[0.42, 0.05, 0.4]} />
      </mesh>
      <mesh position={[0, 0.62, -0.16]} material={seat} castShadow>
        <boxGeometry args={[0.42, 0.32, 0.05]} />
      </mesh>
      {/* Thin black legs */}
      {(
        [
          [-0.16, -0.14],
          [0.16, -0.14],
          [-0.16, 0.14],
          [0.16, 0.14],
        ] as const
      ).map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.24, lz]} material={darkMetal} castShadow>
          <cylinderGeometry args={[0.012, 0.014, 0.46, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function PedestalTable({
  position,
  props = true,
}: {
  position: [number, number, number];
  props?: boolean;
}) {
  const top = useMemo(
    () => mat("#fff", { map: planks("#8a6348", 17), roughness: 0.48 }),
    [],
  );
  const bottle = useMemo(
    () =>
      mat("#2d6b45", {
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  );
  const glass = useMemo(
    () =>
      mat("#e8f4ff", {
        roughness: 0.15,
        metalness: 0.05,
        transparent: true,
        opacity: 0.45,
      }),
    [],
  );
  return (
    <group position={position}>
      <B args={[1.15, 0.05, 1.15]} position={[0, 0.74, 0]} material={top} />
      <mesh position={[0, 0.38, 0]} material={darkMetal} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 0.7, 12]} />
      </mesh>
      <mesh position={[0, 0.04, 0]} material={darkMetal}>
        <cylinderGeometry args={[0.28, 0.3, 0.05, 16]} />
      </mesh>
      {props && (
        <>
          <mesh position={[-0.22, 0.88, 0.1]} material={bottle} castShadow>
            <cylinderGeometry args={[0.04, 0.045, 0.28, 10]} />
          </mesh>
          <mesh position={[-0.22, 1.04, 0.1]} material={bottle}>
            <cylinderGeometry args={[0.018, 0.03, 0.08, 8]} />
          </mesh>
          <mesh position={[0.18, 0.84, -0.15]} material={glass} castShadow>
            <cylinderGeometry args={[0.035, 0.03, 0.12, 10]} />
          </mesh>
          <B
            args={[0.14, 0.01, 0.18]}
            position={[0.28, 0.775, 0.22]}
            material={mat("#f5f2ea", { roughness: 0.9 })}
            castShadow={false}
          />
        </>
      )}
    </group>
  );
}

function BeerTap({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <B args={[0.08, 0.55, 0.08]} position={[0, 0.3, 0]} material={paintDark} />
      <mesh position={[0, 0.58, 0.02]} material={brushedSteel} castShadow>
        <sphereGeometry args={[0.045, 10, 10]} />
      </mesh>
      <mesh
        position={[0, 0.52, 0.1]}
        rotation={[0.6, 0, 0]}
        material={brushedSteel}
      >
        <cylinderGeometry args={[0.012, 0.012, 0.18, 6]} />
      </mesh>
      <mesh position={[0, 0.42, 0.16]} material={paintDark}>
        <sphereGeometry args={[0.025, 8, 8]} />
      </mesh>
    </group>
  );
}

function Bottle({
  position,
  color,
  h = 0.28,
}: {
  position: [number, number, number];
  color: string;
  h?: number;
}) {
  const m = useMemo(
    () =>
      mat(color, {
        roughness: 0.3,
        metalness: 0.12,
        transparent: true,
        opacity: 0.88,
      }),
    [color],
  );
  return (
    <group position={position}>
      <mesh material={m} castShadow>
        <cylinderGeometry args={[0.035, 0.04, h, 10]} />
      </mesh>
      <mesh position={[0, h * 0.42, 0]} material={m}>
        <cylinderGeometry args={[0.015, 0.028, h * 0.28, 8]} />
      </mesh>
    </group>
  );
}

function HangingPlant({ position }: { position: [number, number, number] }) {
  const leaf = useMemo(() => mat("#3d7a48", { roughness: 0.75 }), []);
  const pot = useMemo(() => mat("#1a1a1e", { roughness: 0.55 }), []);
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]} material={pot} castShadow>
        <cylinderGeometry args={[0.14, 0.12, 0.22, 12]} />
      </mesh>
      <mesh position={[0, 0.32, 0]} material={leaf} castShadow>
        <icosahedronGeometry args={[0.16, 1]} />
      </mesh>
      {[
        [0.08, -0.05, 0.06],
        [-0.1, -0.12, -0.04],
        [0.02, -0.22, 0.1],
        [-0.06, -0.28, -0.08],
        [0.12, -0.18, -0.1],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} material={leaf} castShadow>
          <sphereGeometry args={[0.07 + (i % 3) * 0.015, 8, 8]} />
        </mesh>
      ))}
    </group>
  );
}

function Poster({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  return (
    <group position={position}>
      <B args={[0.55, 0.95, 0.02]} position={[0, 0, 0]} material={mat(color, { roughness: 0.85 })} />
      <B
        args={[0.42, 0.12, 0.015]}
        position={[0, 0.28, 0.015]}
        material={mat("#f5f2ea", { roughness: 0.9 })}
        castShadow={false}
      />
      <B
        args={[0.38, 0.38, 0.015]}
        position={[0, -0.08, 0.015]}
        material={mat("#1a1a1e", { roughness: 0.9 })}
        castShadow={false}
      />
    </group>
  );
}

function SlattedBarFront({
  width: w,
  height,
  depth: d,
  position,
}: {
  width: number;
  height: number;
  depth: number;
  position: [number, number, number];
}) {
  const slat = useMemo(
    () => mat("#fff", { map: planks("#6b4a32", 44), roughness: 0.62 }),
    [],
  );
  const count = Math.max(8, Math.floor(w / 0.14));
  const gap = w / count;
  return (
    <group position={position}>
      <B args={[w, height, d * 0.4]} position={[0, 0, -d * 0.15]} material={paintDark} />
      {Array.from({ length: count }, (_, i) => {
        const x = -w / 2 + gap * 0.5 + i * gap;
        return (
          <B
            key={i}
            args={[gap * 0.72, height * 0.96, d]}
            position={[x, 0, 0]}
            material={slat}
          />
        );
      })}
    </group>
  );
}

/**
 * Floor 0 — Candle Café (coffee / cocktail bar).
 * Cutaway dollhouse matching the isometric reference:
 * black wall + neon, light brick, slatted L-bar, stools, tables, tribal rug.
 */
export function CoffeeShop() {
  const y = floorY(0);

  const woodFloor = useMemo(
    () =>
      mat("#fff", {
        map: planks("#3a2a1e", 27),
        roughness: 0.55,
        metalness: 0.04,
      }),
    [],
  );
  const lightBrick = useMemo(
    () =>
      mat("#fff", {
        map: brickTex("#9a9088"),
        roughness: 0.92,
        metalness: 0.02,
      }),
    [],
  );
  const blackWall = useMemo(
    () => mat("#141416", { roughness: 0.9, metalness: 0.04 }),
    [],
  );
  const counterTop = useMemo(
    () => mat("#1a1a1e", { roughness: 0.35, metalness: 0.15 }),
    [],
  );
  const shelfMat = useMemo(
    () => mat("#1c1c20", { roughness: 0.55, metalness: 0.08 }),
    [],
  );
  const rug = useMemo(
    () =>
      mat("#fff", {
        map: tribalRugTex(),
        roughness: 0.95,
        metalness: 0,
      }),
    [],
  );
  const doorWood = useMemo(
    () => mat("#fff", { map: planks("#2a1e16", 9), roughness: 0.7 }),
    [],
  );
  const neon = "#ffe9b8";
  const iceBlue = "#3ad4ff";

  // Room composition centered like the reference
  const roomCx = cx - 1.5;
  const roomCz = cz - 0.5;
  const barZ = roomCz - 3.2;
  const barX = roomCx + 1.2;

  const bottleColors = [
    "#1a3a28",
    "#4a1020",
    "#2a2040",
    "#8a6a28",
    "#1a2a48",
    "#5a2818",
    "#203828",
    "#3a1840",
  ];

  return (
    <group position={[0, y, 0]}>
      <ambientLight intensity={0.45} color="#ffeedd" />
      <hemisphereLight args={["#ffe8c8", "#1a1210", 0.55]} />

      {/* Base slab so the floor always reads */}
      <B
        args={[24, 0.12, 18]}
        position={[roomCx, -0.04, roomCz]}
        material={paintDark}
        castShadow={false}
      />

      {/* Dark wood floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCx, 0.03, roomCz]}
        receiveShadow
        material={woodFloor}
      >
        <planeGeometry args={[22, 16]} />
      </mesh>

      {/* Tribal geometric rug — seating area */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCx - 0.5, 0.035, roomCz + 2.2]}
        receiveShadow
        material={rug}
      >
        <planeGeometry args={[7.2, 5.4]} />
      </mesh>

      {/* —— West black wall (door + windows + neon) —— */}
      <B
        args={[0.22, 2.85, 14]}
        position={[roomCx - 9.2, 1.4, roomCz + 0.5]}
        material={blackWall}
      />
      {/* Door with glass pane */}
      <group position={[roomCx - 9.05, 0, roomCz - 3.2]}>
        <B args={[0.08, 2.15, 1.05]} position={[0, 1.1, 0]} material={doorWood} />
        <B
          args={[0.04, 0.85, 0.55]}
          position={[0.04, 1.35, 0]}
          material={glassWindow}
          castShadow={false}
        />
        <mesh position={[0.08, 1.05, 0.35]} material={brushedSteel}>
          <sphereGeometry args={[0.04, 10, 10]} />
        </mesh>
      </group>
      {/* Three windows */}
      {[-0.9, 0.35, 1.6].map((dz, i) => (
        <group key={i} position={[roomCx - 9.05, 1.55, roomCz + 1.8 + dz]}>
          <B args={[0.06, 0.95, 0.85]} position={[0, 0, 0]} material={paintDark} />
          <B
            args={[0.04, 0.8, 0.7]}
            position={[0.04, 0, 0]}
            material={glassWindow}
            castShadow={false}
          />
        </group>
      ))}
      {/* Neon: BEER COCKTAIL FOOD */}
      <Text
        position={[roomCx - 8.95, 2.45, roomCz + 2.4]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.22}
        color={neon}
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
        outlineWidth={0.008}
        outlineColor="#4a3808"
      >
        BEER  COCKTAIL  FOOD
      </Text>
      <B
        args={[0.04, 0.04, 5.2]}
        position={[roomCx - 8.98, 2.28, roomCz + 2.4]}
        material={glowMat(neon, 2.2)}
        castShadow={false}
      />

      {/* —— North light brick wall —— */}
      <B
        args={[18, 2.85, 0.22]}
        position={[roomCx + 0.5, 1.4, roomCz - 6.4]}
        material={lightBrick}
      />
      {/* Red posters */}
      <Poster position={[roomCx - 5.2, 1.55, roomCz - 6.25]} color="#c62828" />
      <Poster position={[roomCx - 4.4, 1.55, roomCz - 6.25]} color="#b71c1c" />

      {/* Partial east / south shell for cutaway framing */}
      <B
        args={[0.18, 2.85, 8]}
        position={[roomCx + 10.5, 1.4, roomCz - 2]}
        material={mat("#ece8e2", { roughness: 0.88 })}
      />

      {/* —— L-shaped bar —— */}
      <group position={[barX, 0, barZ]}>
        {/* Long run (along brick wall) */}
        <B args={[10.5, 0.95, 1.05]} position={[0, 0.48, 0]} material={paintDark} />
        <SlattedBarFront
          width={10.4}
          height={0.88}
          depth={0.08}
          position={[0, 0.48, 0.52]}
        />
        <B args={[10.7, 0.07, 1.2]} position={[0, 0.98, 0.02]} material={counterTop} />
        {/* L return (east stub) */}
        <B args={[1.05, 0.95, 3.2]} position={[4.7, 0.48, 1.8]} material={paintDark} />
        <SlattedBarFront
          width={3.1}
          height={0.88}
          depth={0.08}
          position={[5.2, 0.48, 1.8]}
        />
        <B args={[1.2, 0.07, 3.35]} position={[4.7, 0.98, 1.8]} material={counterTop} />

        {/* Cyan under-bar glow (front) */}
        <B
          args={[10.2, 0.04, 0.06]}
          position={[0, 0.12, 0.58]}
          material={glowMat(iceBlue, 2.8)}
          castShadow={false}
        />
        <B
          args={[0.06, 0.04, 3.0]}
          position={[5.25, 0.12, 1.8]}
          material={glowMat(iceBlue, 2.8)}
          castShadow={false}
        />

        {/* Ice well / cold well glow on back bar */}
        <B args={[1.6, 0.12, 0.55]} position={[2.2, 1.05, -0.15]} material={paintDark} />
        <B
          args={[1.4, 0.04, 0.4]}
          position={[2.2, 1.08, -0.12]}
          material={glowMat(iceBlue, 3.2)}
          castShadow={false}
        />

        {/* Beer taps */}
        {[-2.4, -1.5, -0.6, 0.3].map((tx) => (
          <BeerTap key={tx} position={[tx, 1.02, -0.15]} />
        ))}

        {/* POS terminal */}
        <group position={[3.2, 1.05, 0.05]}>
          <B args={[0.35, 0.04, 0.28]} position={[0, 0.02, 0]} material={woodWarm} />
          <B args={[0.32, 0.28, 0.02]} position={[0, 0.22, -0.08]} material={paintDark} />
          <B
            args={[0.28, 0.2, 0.01]}
            position={[0, 0.22, -0.065]}
            material={glowMat("#7ec8ff", 0.9)}
            castShadow={false}
          />
        </group>
      </group>

      {/* Floating bottle shelves on brick */}
      {[1.35, 1.85, 2.3].map((sy) => (
        <group key={sy}>
          <B
            args={[7.5, 0.05, 0.28]}
            position={[roomCx + 2.5, sy, roomCz - 6.15]}
            material={shelfMat}
          />
          {Array.from({ length: 10 }, (_, i) => (
            <Bottle
              key={i}
              position={[
                roomCx - 0.8 + i * 0.72,
                sy + 0.16,
                roomCz - 6.12,
              ]}
              color={bottleColors[(i + Math.floor(sy * 10)) % bottleColors.length]}
              h={0.22 + (i % 3) * 0.04}
            />
          ))}
        </group>
      ))}

      {/* Bar stools — six along the front */}
      {[-3.6, -2.2, -0.8, 0.6, 2.0, 3.4].map((sx) => (
        <BarStool key={sx} position={[barX + sx, 0, barZ + 1.15]} />
      ))}

      {/* Dining tables on the rug */}
      <PedestalTable position={[roomCx - 2.4, 0, roomCz + 1.6]} />
      <CafeChair position={[roomCx - 3.1, 0, roomCz + 1.6]} rotationY={Math.PI / 2} />
      <CafeChair position={[roomCx - 1.7, 0, roomCz + 1.6]} rotationY={-Math.PI / 2} />
      <CafeChair position={[roomCx - 2.4, 0, roomCz + 0.9]} rotationY={0} />

      <PedestalTable position={[roomCx + 0.3, 0, roomCz + 2.8]} />
      <CafeChair position={[roomCx - 0.4, 0, roomCz + 2.8]} rotationY={Math.PI / 2} />
      <CafeChair position={[roomCx + 1.0, 0, roomCz + 2.8]} rotationY={-Math.PI / 2} />
      <CafeChair position={[roomCx + 0.3, 0, roomCz + 2.1]} />

      <PedestalTable position={[roomCx + 2.8, 0, roomCz + 1.4]} />
      <CafeChair position={[roomCx + 2.1, 0, roomCz + 1.4]} rotationY={Math.PI / 2} />
      <CafeChair position={[roomCx + 3.5, 0, roomCz + 1.4]} rotationY={-Math.PI / 2} />
      <CafeChair position={[roomCx + 2.8, 0, roomCz + 0.7]} />

      {/* Hanging plants */}
      <HangingPlant position={[roomCx - 8.7, 2.15, roomCz - 4.6]} />
      <HangingPlant position={[roomCx + 8.2, 2.2, roomCz - 5.9]} />

      {/* Ceiling wash + spot on brick */}
      <B
        args={[14, 0.04, 8]}
        position={[roomCx, 2.82, roomCz - 1]}
        material={glowMat("#ffe8c8", 0.35)}
        castShadow={false}
      />

      {/* Floor label */}
      <Text
        position={[roomCx + 8, 2.55, roomCz + 5]}
        fontSize={0.26}
        color="#f0b45a"
        anchorX="center"
        outlineWidth={0.01}
        outlineColor="#000"
      >
        FLOOR 0 · THE CAFÉ
      </Text>

      {/* Dramatic lights */}
      <pointLight
        position={[roomCx - 8.5, 2.4, roomCz + 2.4]}
        intensity={10}
        distance={12}
        decay={2}
        color={neon}
      />
      <pointLight
        position={[barX + 2.2, 1.4, barZ]}
        intensity={14}
        distance={8}
        decay={2}
        color={iceBlue}
      />
      <pointLight
        position={[roomCx + 1, 2.8, roomCz - 4]}
        intensity={16}
        distance={14}
        decay={2}
        color="#fff2dd"
      />
      <pointLight
        position={[roomCx - 1, 2.2, roomCz + 2]}
        intensity={7}
        distance={10}
        decay={2}
        color="#ffd4a0"
      />
      <pointLight
        position={[roomCx + 2, 2.9, roomCz - 5.2]}
        intensity={12}
        distance={11}
        decay={2}
        color="#fff5e6"
      />
    </group>
  );
}
