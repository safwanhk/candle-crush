"use client";

import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { GYM_RING } from "@/components/villa/villa3d/gymRing";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import {
  brickTex,
  checkerTex,
  glowMat,
  mat,
  planks,
} from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  darkMetal,
  glassWindow,
  paintDark,
  plasterWarm,
  rubberBlack,
  woodWarm,
} from "@/components/villa/villa3d/materials";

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

function HeavyBag({ position }: { position: [number, number, number] }) {
  const bag = useRef<THREE.Group>(null);
  const phase = useMemo(() => position[0] * 0.3 + position[2] * 0.1, [position]);
  useFrame(({ clock }) => {
    if (!bag.current) return;
    bag.current.rotation.z = Math.sin(clock.elapsedTime * 1.4 + phase) * 0.08;
    bag.current.rotation.x = Math.cos(clock.elapsedTime * 1.1 + phase) * 0.05;
  });
  const leather = useMemo(
    () => mat("#1a1a1e", { roughness: 0.55, metalness: 0.08 }),
    [],
  );
  return (
    <group position={position}>
      <B args={[0.9, 0.06, 0.9]} position={[0, 2.55, 0]} material={darkMetal} />
      <mesh position={[0, 2.35, 0]} material={brushedSteel}>
        <cylinderGeometry args={[0.02, 0.02, 0.35, 8]} />
      </mesh>
      <group ref={bag} position={[0, 1.35, 0]}>
        <mesh material={leather} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 1.55, 20]} />
        </mesh>
        <mesh position={[0, 0.82, 0]} material={rubberBlack} castShadow>
          <sphereGeometry args={[0.28, 14, 10]} />
        </mesh>
        <mesh position={[0, -0.82, 0]} material={rubberBlack} castShadow>
          <sphereGeometry args={[0.3, 14, 10]} />
        </mesh>
        {/* Chain links */}
        {[0.55, 0.7].map((y, i) => (
          <mesh key={i} position={[0, y + 0.55, 0]} material={brushedSteel}>
            <torusGeometry args={[0.04, 0.012, 6, 10]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function SpeedBag({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const bag = useRef<THREE.Mesh>(null);
  const phase = useMemo(() => position[0] * 2.1, [position]);
  useFrame(({ clock }) => {
    if (!bag.current) return;
    bag.current.rotation.z = Math.sin(clock.elapsedTime * 8 + phase) * 0.35;
  });
  const m = useMemo(
    () => mat(color, { roughness: 0.4, metalness: 0.05 }),
    [color],
  );
  return (
    <group position={position}>
      <B args={[0.55, 0.05, 0.4]} position={[0, 2.35, 0.05]} material={darkMetal} />
      <mesh position={[0, 2.15, 0]} material={brushedSteel}>
        <cylinderGeometry args={[0.015, 0.015, 0.35, 6]} />
      </mesh>
      <mesh ref={bag} position={[0, 1.75, 0]} material={m} castShadow>
        <sphereGeometry args={[0.16, 14, 14]} />
      </mesh>
      <mesh position={[0, 1.55, 0]} scale={[0.7, 1.1, 0.7]} material={m} castShadow>
        <sphereGeometry args={[0.12, 12, 12]} />
      </mesh>
    </group>
  );
}

function BoxingRing() {
  const canvas = useMemo(
    () => mat("#f2f0ea", { roughness: 0.75, metalness: 0.02 }),
    [],
  );
  const apron = useMemo(
    () => mat("#e8e4dc", { roughness: 0.8 }),
    [],
  );
  const rope = useMemo(
    () => mat("#c62828", { roughness: 0.45, metalness: 0.1 }),
    [],
  );
  const postBlue = useMemo(
    () => mat("#1565c0", { roughness: 0.35, metalness: 0.2 }),
    [],
  );
  const postPad = useMemo(
    () => mat("#0d47a1", { roughness: 0.55 }),
    [],
  );
  const logo = useMemo(
    () => mat("#c62828", { roughness: 0.5, emissive: "#c62828", emissiveIntensity: 0.15 }),
    [],
  );
  const bell = useMemo(
    () => mat("#d4af37", { roughness: 0.25, metalness: 0.7 }),
    [],
  );
  const h = GYM_RING.half;
  const a = GYM_RING.apron;
  const dy = GYM_RING.deckY;

  const posts: [number, number][] = [
    [-a, -a],
    [a, -a],
    [-a, a],
    [a, a],
  ];

  return (
    <group position={[GYM_RING.cx, 0, GYM_RING.cz]}>
      {/* Raised platform */}
      <B args={[a * 2 + 0.5, dy, a * 2 + 0.5]} position={[0, dy / 2, 0]} material={darkMetal} />
      <B args={[a * 2 + 0.35, 0.06, a * 2 + 0.35]} position={[0, dy + 0.02, 0]} material={apron} />
      {/* White canvas */}
      <B args={[h * 2, 0.05, h * 2]} position={[0, dy + 0.06, 0]} material={canvas} />
      {/* Center logo circle */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, dy + 0.1, 0]}
        material={logo}
      >
        <ringGeometry args={[0.55, 0.85, 40]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, dy + 0.095, 0]}>
        <circleGeometry args={[0.5, 32]} />
        <meshBasicMaterial color="#1a1a1e" toneMapped={false} />
      </mesh>

      {/* Corner posts + pads */}
      {posts.map(([px, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, dy + 0.85, 0]} material={postBlue} castShadow>
            <cylinderGeometry args={[0.09, 0.1, 1.5, 12]} />
          </mesh>
          <mesh position={[0, dy + 1.55, 0]} material={postPad} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.35, 14]} />
          </mesh>
          <B args={[0.28, 0.08, 0.28]} position={[0, dy + 0.08, 0]} material={postBlue} />
        </group>
      ))}

      {/* Three rope tiers on each side */}
      {[0.35, 0.7, 1.05].map((ry) => (
        <group key={ry}>
          {/* North / South */}
          <mesh position={[0, dy + ry, -a]} rotation={[0, 0, Math.PI / 2]} material={rope}>
            <cylinderGeometry args={[0.028, 0.028, a * 2, 8]} />
          </mesh>
          <mesh position={[0, dy + ry, a]} rotation={[0, 0, Math.PI / 2]} material={rope}>
            <cylinderGeometry args={[0.028, 0.028, a * 2, 8]} />
          </mesh>
          {/* East / West */}
          <mesh position={[-a, dy + ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={rope}>
            <cylinderGeometry args={[0.028, 0.028, a * 2, 8]} />
          </mesh>
          <mesh position={[a, dy + ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={rope}>
            <cylinderGeometry args={[0.028, 0.028, a * 2, 8]} />
          </mesh>
        </group>
      ))}

      {/* Steps into ring — south side */}
      <B args={[1.4, 0.18, 0.55]} position={[0, 0.12, a + 0.55]} material={darkMetal} />
      <B args={[1.4, 0.18, 0.45]} position={[0, 0.3, a + 0.35]} material={darkMetal} />

      {/* Corner stools */}
      {posts.map(([px, pz], i) => (
        <group key={`stool-${i}`} position={[px * 0.72, dy + 0.12, pz * 0.72]}>
          <mesh material={rubberBlack} castShadow>
            <cylinderGeometry args={[0.18, 0.2, 0.22, 12]} />
          </mesh>
        </group>
      ))}

      {/* Ring bell + frame (north apron) */}
      <group position={[0, dy + 1.35, -a - 0.15]}>
        <B args={[0.06, 0.9, 0.06]} position={[-0.35, 0, 0]} material={brushedSteel} />
        <B args={[0.06, 0.9, 0.06]} position={[0.35, 0, 0]} material={brushedSteel} />
        <B args={[0.8, 0.05, 0.05]} position={[0, 0.42, 0]} material={brushedSteel} />
        <mesh position={[0, 0.15, 0.08]} material={bell} castShadow>
          <sphereGeometry args={[0.16, 16, 12]} />
        </mesh>
        <mesh position={[0.22, 0.28, 0.05]} rotation={[0, 0, 0.4]} material={brushedSteel}>
          <cylinderGeometry args={[0.015, 0.015, 0.35, 6]} />
        </mesh>
      </group>
    </group>
  );
}

function WeightRack({ position }: { position: [number, number, number] }) {
  const iron = useMemo(
    () => mat("#2c2c30", { roughness: 0.4, metalness: 0.55 }),
    [],
  );
  return (
    <group position={position}>
      <B args={[0.08, 1.6, 0.08]} position={[-0.55, 0.85, 0]} material={brushedSteel} />
      <B args={[0.08, 1.6, 0.08]} position={[0.55, 0.85, 0]} material={brushedSteel} />
      {[0.45, 0.85, 1.25].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} material={brushedSteel}>
            <cylinderGeometry args={[0.02, 0.02, 1.15, 8]} />
          </mesh>
          {[-0.4, -0.15, 0.15, 0.4].map((x, i) => (
            <group key={i} position={[x, y, 0]}>
              <mesh material={iron} castShadow>
                <cylinderGeometry args={[0.09 + (i % 2) * 0.03, 0.09 + (i % 2) * 0.03, 0.08, 12]} />
              </mesh>
              <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={brushedSteel}>
                <cylinderGeometry args={[0.015, 0.015, 0.22, 6]} />
              </mesh>
              <mesh position={[0, 0, 0.12]} material={iron} castShadow>
                <cylinderGeometry args={[0.09 + (i % 2) * 0.03, 0.09 + (i % 2) * 0.03, 0.08, 12]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <B args={[1.3, 0.08, 0.45]} position={[0, 0.04, 0]} material={paintDark} />
    </group>
  );
}

function TrainingBench({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <B args={[1.5, 0.12, 0.42]} position={[0, 0.48, 0]} material={rubberBlack} />
      <B args={[0.08, 0.45, 0.08]} position={[-0.55, 0.22, 0.12]} material={darkMetal} />
      <B args={[0.08, 0.45, 0.08]} position={[0.55, 0.22, 0.12]} material={darkMetal} />
      <B args={[0.08, 0.45, 0.08]} position={[-0.55, 0.22, -0.12]} material={darkMetal} />
      <B args={[0.08, 0.45, 0.08]} position={[0.55, 0.22, -0.12]} material={darkMetal} />
    </group>
  );
}

function Bleacher({ position }: { position: [number, number, number] }) {
  const seat = useMemo(() => mat("#b71c1c", { roughness: 0.7 }), []);
  const wood = useMemo(
    () => mat("#fff", { map: planks("#5c3d28", 22), roughness: 0.7 }),
    [],
  );
  return (
    <group position={position}>
      <B args={[1.2, 0.55, 8.5]} position={[0, 0.28, 0]} material={wood} />
      <B args={[0.85, 0.12, 8.2]} position={[0.05, 0.62, 0]} material={seat} />
      <B args={[1.2, 0.55, 8.5]} position={[-0.55, 0.78, 0]} material={wood} />
      <B args={[0.85, 0.12, 8.2]} position={[-0.5, 1.12, 0]} material={seat} />
      <B args={[0.2, 1.15, 8.5]} position={[-1.05, 0.58, 0]} material={wood} />
    </group>
  );
}

function RedDoor({ position }: { position: [number, number, number] }) {
  const door = useMemo(
    () => mat("#c62828", { roughness: 0.45, metalness: 0.08 }),
    [],
  );
  return (
    <group position={position}>
      <B args={[1.15, 2.15, 0.08]} position={[0, 1.1, 0]} material={door} />
      <B args={[1.25, 2.25, 0.04]} position={[0, 1.1, -0.04]} material={paintDark} />
      <mesh position={[0.42, 1.05, 0.06]} material={brushedSteel}>
        <sphereGeometry args={[0.05, 10, 10]} />
      </mesh>
    </group>
  );
}

/**
 * Floor 1 — Candle Gym (boxing club).
 * Cutaway dollhouse matching the isometric reference: ring, checkers,
 * brick training wall, bags, weights, bleachers, glass front.
 */
export function BoxingGym() {
  const y = floorY(1);
  const check = useMemo(
    () =>
      mat("#fff", {
        map: checkerTex("#1a1a1e", "#f0f0f2"),
        roughness: 0.55,
        metalness: 0.05,
      }),
    [],
  );
  const woodFloor = useMemo(
    () =>
      mat("#fff", {
        map: planks("#6b4a32", 19),
        roughness: 0.65,
      }),
    [],
  );
  const brick = useMemo(
    () =>
      mat("#fff", {
        map: brickTex("#8a5340"),
        roughness: 0.92,
        metalness: 0.02,
      }),
    [],
  );
  const shell = useMemo(() => mat("#ece8e2", { roughness: 0.88 }), []);
  const glove = useMemo(() => mat("#c62828", { roughness: 0.55 }), []);
  const accent = "#ff3b3b";

  return (
    <group position={[0, y, 0]}>
      {/* Base slab */}
      <B
        args={[width - 0.8, 0.12, depth - 0.8]}
        position={[cx, -0.02, cz]}
        material={paintDark}
        castShadow={false}
      />

      {/* Wood zone — entrance + west strip */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx - 6, 0.02, z1 - 4]}
        receiveShadow
        material={woodFloor}
      >
        <planeGeometry args={[18, 7.5]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[x0 + 5, 0.021, cz - 1]}
        receiveShadow
        material={woodFloor}
      >
        <planeGeometry args={[7, 14]} />
      </mesh>

      {/* Checkered training floor — L around ring */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx + 4, 0.022, cz - 2]}
        receiveShadow
        material={check}
      >
        <planeGeometry args={[22, 16]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx - 2, 0.023, cz + 6.5]}
        receiveShadow
        material={check}
      >
        <planeGeometry args={[16, 6]} />
      </mesh>

      {/* Outer white shell walls (cutaway — open south-east for view) */}
      <B args={[width - 1.2, 2.85, 0.22]} position={[cx, 1.4, z0 + 0.45]} material={shell} />
      <B args={[0.22, 2.85, depth - 1.4]} position={[x0 + 0.45, 1.4, cz]} material={shell} />
      {/* Partial east wall — leaves escalator gap */}
      <B args={[0.22, 2.85, depth * 0.45]} position={[x1 - 0.55, 1.4, cz - 5]} material={shell} />

      {/* Interior brick — north training wall */}
      <B
        args={[width * 0.72, 2.6, 0.16]}
        position={[cx - 2, 1.3, z0 + 0.85]}
        material={brick}
      />
      {/* Interior brick — west wall behind bleachers */}
      <B
        args={[0.16, 2.6, depth * 0.7]}
        position={[x0 + 1.1, 1.3, cz - 0.5]}
        material={brick}
      />

      {/* Glass storefront (south) */}
      <B
        args={[11, 2.4, 0.06]}
        position={[cx - 4, 1.3, z1 - 1.1]}
        material={glassWindow}
        castShadow={false}
      />
      <B
        args={[8, 2.4, 0.06]}
        position={[cx + 7, 1.3, z1 - 1.1]}
        material={glassWindow}
        castShadow={false}
      />
      <B args={[0.12, 2.5, 0.12]} position={[cx + 1.5, 1.3, z1 - 1.1]} material={brushedSteel} />
      <B args={[0.12, 2.5, 0.12]} position={[cx - 9.5, 1.3, z1 - 1.1]} material={brushedSteel} />
      <B args={[0.12, 2.5, 0.12]} position={[cx + 11, 1.3, z1 - 1.1]} material={brushedSteel} />

      {/* Entrance door + CANDLE GYM sign */}
      <group position={[cx - 2, 0, z1 - 1.05]}>
        <B args={[1.6, 2.25, 0.1]} position={[0, 1.15, 0]} material={paintDark} />
        <B args={[0.7, 2.15, 0.06]} position={[-0.38, 1.12, 0.04]} material={woodWarm} />
        <B args={[0.7, 2.15, 0.06]} position={[0.38, 1.12, 0.04]} material={woodWarm} />
        <mesh position={[0.55, 1.15, 0.08]} material={brushedSteel}>
          <sphereGeometry args={[0.045, 10, 10]} />
        </mesh>
        <Text
          position={[0, 2.55, 0.15]}
          fontSize={0.38}
          color="#ff2a2a"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#4a0000"
          letterSpacing={0.04}
        >
          CANDLE GYM
        </Text>
        <B
          args={[3.4, 0.06, 0.08]}
          position={[0, 2.28, 0.1]}
          material={glowMat(accent, 1.8)}
          castShadow={false}
        />
      </group>

      <BoxingRing />

      {/* Bleachers west */}
      <Bleacher position={[x0 + 2.6, 0, cz + 0.5]} />

      {/* Speed bags + heavy bag on north brick */}
      <SpeedBag position={[cx - 8, 0, z0 + 1.35]} color="#c62828" />
      <SpeedBag position={[cx - 6.2, 0, z0 + 1.35]} color="#e53935" />
      <SpeedBag position={[cx - 4.4, 0, z0 + 1.35]} color="#c62828" />
      <HeavyBag position={[cx - 1.5, 0, z0 + 1.5]} />
      <HeavyBag position={[cx + 1.2, 0, z0 + 1.5]} />
      {/* Rubber mats under bag station */}
      {[cx - 8, cx - 6.2, cx - 4.4, cx - 1.5, cx + 1.2].map((mx) => (
        <mesh
          key={mx}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[mx, 0.03, z0 + 1.7]}
          material={rubberBlack}
          receiveShadow
        >
          <planeGeometry args={[1.1, 1.1]} />
        </mesh>
      ))}
      {/* Glove shelf vibe near lockers */}
      <B
        args={[1.8, 0.08, 0.45]}
        position={[cx + 6.4, 1.35, z0 + 1.15]}
        material={woodWarm}
      />
      {([-0.5, 0, 0.5] as const).map((gx) => (
        <group key={gx} position={[cx + 6.4 + gx, 1.48, z0 + 1.2]}>
          <mesh rotation={[0.2, 0, 0.3]} material={glove} castShadow>
            <boxGeometry args={[0.22, 0.14, 0.28]} />
          </mesh>
        </group>
      ))}

      {/* Red locker doors */}
      <RedDoor position={[cx + 5.5, 0, z0 + 0.95]} />
      <RedDoor position={[cx + 7.2, 0, z0 + 0.95]} />

      {/* Partition wall */}
      <B
        args={[0.14, 2.5, 6]}
        position={[cx + 4, 1.25, z0 + 3.5]}
        material={plasterWarm}
      />
      {/* Curtain */}
      <B
        args={[0.08, 2.3, 2.2]}
        position={[cx - 11, 1.2, z0 + 2.2]}
        material={mat("#5a5a62", { roughness: 0.9 })}
      />

      {/* Weights + benches east */}
      <WeightRack position={[x1 - 3.2, 0, cz - 4]} />
      <WeightRack position={[x1 - 3.2, 0, cz - 1.2]} />
      <WeightRack position={[x1 - 3.2, 0, cz + 1.6]} />
      <TrainingBench position={[x1 - 5.2, 0, cz - 3.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz - 1.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz + 0.5]} />
      <TrainingBench position={[x1 - 5.2, 0, cz + 2.5]} />

      {/* Ceiling wash + fight lights over ring */}
      <B
        args={[width * 0.55, 0.05, depth * 0.4]}
        position={[cx, 2.85, cz]}
        material={glowMat("#ffe0b8", 0.55)}
        castShadow={false}
      />
      {(
        [
          [GYM_RING.cx - 2, GYM_RING.cz - 2],
          [GYM_RING.cx + 2, GYM_RING.cz - 2],
          [GYM_RING.cx - 2, GYM_RING.cz + 2],
          [GYM_RING.cx + 2, GYM_RING.cz + 2],
        ] as const
      ).map(([lx, lz], i) => (
        <group key={i} position={[lx, 2.7, lz]}>
          <mesh material={darkMetal}>
            <cylinderGeometry args={[0.2, 0.35, 0.2, 12]} />
          </mesh>
          <mesh position={[0, -0.08, 0]} material={glowMat("#fff5e0", 2.8)}>
            <cylinderGeometry args={[0.15, 0.15, 0.05, 12]} />
          </mesh>
        </group>
      ))}

      {/* Neon edge strip */}
      <B
        args={[14, 0.05, 0.05]}
        position={[cx - 2, 2.5, z0 + 1.0]}
        material={glowMat(accent, 1.6)}
        castShadow={false}
      />

      {/* Floor label */}
      <Text
        position={[cx + 10, 2.6, cz + 6]}
        fontSize={0.28}
        color="#ff8a80"
        anchorX="center"
        outlineWidth={0.012}
        outlineColor="#000"
      >
        FLOOR 1 · THE RING
      </Text>

      {/* Dramatic ring key lights */}
      <pointLight
        position={[GYM_RING.cx, 3.2, GYM_RING.cz]}
        intensity={18}
        distance={14}
        decay={2}
        color="#fff2dd"
      />
      <pointLight
        position={[GYM_RING.cx - 4, 2.4, GYM_RING.cz + 2]}
        intensity={8}
        distance={10}
        decay={2}
        color="#ff6b4a"
      />
      <pointLight
        position={[cx - 6, 2.2, z0 + 2]}
        intensity={6}
        distance={9}
        decay={2}
        color="#ffcc88"
      />
    </group>
  );
}
