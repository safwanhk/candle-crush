"use client";

/* InstancedMesh matrix updates are intentional in the villa scene. */
/* eslint-disable react-hooks/immutability */

import { Billboard, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { COMMONS_WORLD, VENUES, wx, wz } from "@/data/venues";
import {
  brushedSteel,
  champagneGold,
  darkMetal,
  emitWash,
  frostedGlass,
  neonCobalt,
  neonCrimson,
  neonEmerald,
  neonGold,
  neonMat,
  neonPeriwinkle,
  neonViolet,
  obsidianFluted,
  obsidianMarble,
  obsidianMatte,
  obsidianTerrazzo,
  smokedGlass,
  titaniumTrim,
  velvetCobalt,
  velvetEmerald,
  velvetObsidian,
  velvetPlum,
  walnutDark,
} from "@/components/villa/villa3d/materials";
import {
  arcadeFloorTex,
  mat,
  nightSkyTex,
} from "@/components/villa/villa3d/textures";
import { CharacterMarkers } from "@/components/villa/villa3d/CharacterMarkers";
import { Debug3DHud } from "@/components/villa/villa3d/characters/Debug3DHud";
import { Building } from "@/components/villa/villa3d/Building";
import { FloatingIsland } from "@/components/villa/villa3d/FloatingIsland";

/* Module-level shared materials (zero inline allocations during render) */
const foliageDark = mat("#1f4d36", { roughness: 0.78, metalness: 0.04 });
const foliageMid = mat("#286043", { roughness: 0.74, metalness: 0.04 });
const trunkDark = mat("#36251b", { roughness: 0.9 });
const hedgeZen = mat("#173326", { roughness: 0.92 });
const zenGravel = mat("#1a1d2b", { roughness: 0.92, metalness: 0.05 });
const ceramicCup = mat("#eae6df", { roughness: 0.28, metalness: 0.04 });
const bookSpineColors = [
  "#1e2759",
  "#382052",
  "#164236",
  "#785a28",
  "#26293a",
  "#5a2033",
];
const bottleColors = [
  "#143a2e",
  "#4c1728",
  "#222854",
  "#7a5822",
  "#1a2f4d",
];
const arcadeScreenMats = [
  neonMat("#3c3cfa", 1.9),
  neonMat("#9945FF", 1.9),
  neonMat("#14F195", 1.8),
  neonMat("#FFD166", 1.8),
  neonMat("#FF4D6D", 1.9),
];
const dancePalette = [
  new THREE.Color("#3c3cfa"),
  new THREE.Color("#9945FF"),
  new THREE.Color("#14F195"),
  new THREE.Color("#FFD166"),
  new THREE.Color("#1a2044"),
];
const softCeilingWash = emitWash(0.45);
const roomCoveWash = neonMat("#8b93ff", 1.25);
const hearthFlameGlow = neonMat("#ffb84d", 2.6);

function B({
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

function CY({
  args,
  position,
  rotation,
  material,
  castShadow = true,
}: {
  args: [number, number, number, number?];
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
      <cylinderGeometry args={args} />
    </mesh>
  );
}

function Tree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const blobs = [
    [0, 1.55, 0, 0.42],
    [0.28, 1.7, 0.1, 0.32],
    [-0.26, 1.68, -0.08, 0.3],
    [0.08, 1.95, -0.18, 0.28],
    [-0.12, 1.9, 0.22, 0.26],
    [0.22, 1.45, -0.22, 0.24],
  ] as const;
  return (
    <group position={position} scale={scale}>
      <CY args={[0.07, 0.1, 1.15, 8]} position={[0, 0.58, 0]} material={trunkDark} />
      {blobs.map(([x, y, z, r], k) => (
        <mesh
          key={k}
          position={[x, y, z]}
          castShadow
          material={k % 2 === 0 ? foliageDark : foliageMid}
        >
          <sphereGeometry args={[r, 14, 14]} />
        </mesh>
      ))}
    </group>
  );
}

function Plant({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <CY args={[0.16, 0.14, 0.3, 14]} position={[0, 0.15, 0]} material={obsidianMatte} />
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
        <torusGeometry args={[0.158, 0.012, 8, 20]} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow material={foliageDark}>
        <sphereGeometry args={[0.21, 12, 12]} />
      </mesh>
      <mesh position={[0.1, 0.66, -0.04]} castShadow material={foliageMid}>
        <sphereGeometry args={[0.14, 10, 10]} />
      </mesh>
      <mesh position={[-0.08, 0.62, 0.06]} castShadow material={foliageDark}>
        <sphereGeometry args={[0.12, 10, 10]} />
      </mesh>
    </group>
  );
}

/** Minimalist architectural zone chip (#cfd6ff with #3c3cfa dot) */
function ZoneLabel({
  position,
  label,
}: {
  position: [number, number, number];
  label: string;
}) {
  const dotX = -(label.length * 0.068 + 0.16);
  return (
    <Billboard follow position={position}>
      <mesh position={[dotX, 0, 0]} material={neonCobalt}>
        <circleGeometry args={[0.045, 16]} />
      </mesh>
      <Text
        position={[0.05, 0, 0]}
        fontSize={0.2}
        color="#cfd6ff"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.12}
        outlineWidth={0.016}
        outlineColor="#060710"
        fillOpacity={0.96}
      >
        {label.toUpperCase()}
      </Text>
    </Billboard>
  );
}

/** Curved luxury velvet sofa with cylindrical bolsters & champagne gold plinth */
function LuxurySofa({
  position,
  rotationY = 0,
  width = 2.2,
  fabric = velvetCobalt,
  accentFabric = velvetPlum,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  fabric?: THREE.Material;
  accentFabric?: THREE.Material;
}) {
  const innerW = Math.max(0.6, width - 0.36);
  const cushionCount = width >= 2.8 ? 3 : width >= 1.6 ? 2 : 1;
  const cushionW = (innerW - (cushionCount - 1) * 0.04) / cushionCount;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Brushed champagne gold plinth frame + tapered legs */}
      <B
        args={[width - 0.12, 0.04, 0.78]}
        position={[0, 0.16, 0]}
        material={champagneGold}
      />
      {(
        [
          [-width / 2 + 0.16, 0.32],
          [width / 2 - 0.16, 0.32],
          [-width / 2 + 0.16, -0.32],
          [width / 2 - 0.16, -0.32],
        ] as const
      ).map(([lx, lz], i) => (
        <CY
          key={i}
          args={[0.028, 0.018, 0.16, 10]}
          position={[lx, 0.08, lz]}
          material={champagneGold}
        />
      ))}

      {/* Sculpted velvet seat deck */}
      <B args={[width, 0.22, 0.88]} position={[0, 0.29, 0]} material={fabric} />

      {/* Segmented plush seat cushions */}
      {Array.from({ length: cushionCount }, (_, i) => {
        const cx =
          -innerW / 2 + cushionW / 2 + i * (cushionW + 0.04);
        return (
          <B
            key={i}
            args={[cushionW, 0.13, 0.66]}
            position={[cx, 0.46, 0.06]}
            material={fabric}
          />
        );
      })}

      {/* Sculpted back panel + smooth cylindrical backrest bolster */}
      <B args={[width, 0.32, 0.16]} position={[0, 0.52, -0.36]} material={fabric} />
      <CY
        args={[0.13, 0.13, width - 0.04, 18]}
        position={[0, 0.68, -0.33]}
        rotation={[0, 0, Math.PI / 2]}
        material={fabric}
      />

      {/* Curved cylindrical armrests */}
      <CY
        args={[0.11, 0.11, 0.84, 14]}
        position={[-width / 2 + 0.1, 0.52, 0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        material={fabric}
      />
      <CY
        args={[0.11, 0.11, 0.84, 14]}
        position={[width / 2 - 0.1, 0.52, 0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        material={fabric}
      />

      {/* Accent bolster pillows */}
      {width >= 1.8 && (
        <>
          <CY
            args={[0.075, 0.075, 0.36, 12]}
            position={[-width / 2 + 0.28, 0.58, -0.14]}
            rotation={[0.35, 0.25, Math.PI / 2]}
            material={accentFabric}
          />
          <CY
            args={[0.075, 0.075, 0.36, 12]}
            position={[width / 2 - 0.28, 0.58, -0.14]}
            rotation={[0.35, -0.25, Math.PI / 2]}
            material={accentFabric}
          />
        </>
      )}
    </group>
  );
}

function RoomShell({
  venue,
  floorMat,
  wallMat = obsidianMatte,
  coveMat = roomCoveWash,
  children,
  outdoor,
}: {
  venue: (typeof VENUES)[number];
  floorMat: THREE.Material;
  wallMat?: THREE.Material;
  coveMat?: THREE.Material;
  children?: React.ReactNode;
  outdoor?: "rail" | "hedge";
}) {
  const x0 = wx(venue.x);
  const x1 = wx(venue.x + venue.w);
  const z0 = wz(venue.y);
  const z1 = wz(venue.y + venue.h);
  const top = venue.y < 422;
  const w = x1 - x0;
  const D = z1 - z0;
  const hw = w / 2;
  const cx = (x0 + x1) / 2;

  return (
    <group position={[cx, 0, top ? z1 : z0]} rotation={[0, top ? 0 : Math.PI, 0]}>
      {/* Floor */}
      <mesh
        position={[0, 0.01, -D / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={floorMat}
      >
        <planeGeometry args={[w, D]} />
      </mesh>

      {/* Interior obsidian walls + champagne gold baseboards + upper cove LEDs */}
      {!outdoor && (
        <>
          <B args={[w, 2.7, 0.14]} position={[0, 1.35, -D + 0.07]} material={wallMat} />
          <B args={[0.14, 2.7, D]} position={[-hw + 0.07, 1.35, -D / 2]} material={wallMat} />
          <B args={[0.14, 2.7, D]} position={[hw - 0.07, 1.35, -D / 2]} material={wallMat} />
          {/* Door wall with preserved 1.9m doorway gap */}
          <B
            args={[(w - 1.9) / 2, 2.7, 0.14]}
            position={[-(w + 1.9) / 4, 1.35, -0.07]}
            material={wallMat}
          />
          <B
            args={[(w - 1.9) / 2, 2.7, 0.14]}
            position={[(w + 1.9) / 4, 1.35, -0.07]}
            material={wallMat}
          />
          {/* Doorway champagne gold jamb trim */}
          <B args={[0.04, 2.55, 0.18]} position={[-0.95, 1.275, -0.07]} material={champagneGold} castShadow={false} />
          <B args={[0.04, 2.55, 0.18]} position={[0.95, 1.275, -0.07]} material={champagneGold} castShadow={false} />

          {/* Champagne gold baseboard trim */}
          <B
            args={[w - 0.24, 0.07, 0.03]}
            position={[0, 0.045, -D + 0.14]}
            material={champagneGold}
            castShadow={false}
          />
          <B
            args={[0.03, 0.07, D - 0.24]}
            position={[-hw + 0.14, 0.045, -D / 2]}
            material={champagneGold}
            castShadow={false}
          />
          <B
            args={[0.03, 0.07, D - 0.24]}
            position={[hw - 0.14, 0.045, -D / 2]}
            material={champagneGold}
            castShadow={false}
          />

          {/* Upper architectural cove LED accents */}
          <B
            args={[w - 0.4, 0.035, 0.035]}
            position={[0, 2.56, -D + 0.16]}
            material={coveMat}
            castShadow={false}
          />
          <B
            args={[0.035, 0.035, D - 0.6]}
            position={[-hw + 0.16, 2.56, -D / 2]}
            material={coveMat}
            castShadow={false}
          />
          <B
            args={[0.035, 0.035, D - 0.6]}
            position={[hw - 0.16, 2.56, -D / 2]}
            material={coveMat}
            castShadow={false}
          />

          {/* Subtle ceiling architectural wash */}
          <B
            args={[w * 0.65, 0.04, D * 0.48]}
            position={[0, 2.6, -D / 2]}
            material={softCeilingWash}
            castShadow={false}
          />
        </>
      )}

      {/* Smoked glass outdoor railings with champagne gold cap rail */}
      {outdoor === "rail" && (
        <>
          <B args={[w, 1.0, 0.03]} position={[0, 0.5, -D]} material={smokedGlass} castShadow={false} />
          <B args={[w, 0.045, 0.06]} position={[0, 1.01, -D]} material={champagneGold} />
          <B args={[0.03, 1.0, D]} position={[-hw, 0.5, -D / 2]} material={smokedGlass} castShadow={false} />
          <B args={[0.06, 0.045, D]} position={[-hw, 1.01, -D / 2]} material={champagneGold} />
          <B args={[0.03, 1.0, D]} position={[hw, 0.5, -D / 2]} material={smokedGlass} castShadow={false} />
          <B args={[0.06, 0.045, D]} position={[hw, 1.01, -D / 2]} material={champagneGold} />
          <B
            args={[w * 0.55, 0.035, 0.035]}
            position={[0, 2.45, -D / 2]}
            material={neonGold}
            castShadow={false}
          />
        </>
      )}
      {children}
    </group>
  );
}

function CandleDeckRoom() {
  const venue = VENUES[0];
  const fireRef = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (fireRef.current) {
      const pulse = 1 + 0.14 * Math.sin(s.clock.elapsedTime * 9.5);
      fireRef.current.scale.set(1, pulse, 1);
    }
  });

  const poles: [number, number][] = [
    [-3.4, -4.8],
    [3.4, -4.8],
    [3.4, -0.3],
    [-3.4, -0.3],
  ];

  return (
    <RoomShell venue={venue} floorMat={walnutDark} outdoor="rail">
      <ZoneLabel position={[0, 2.75, -2.4]} label="Candle Deck" />
      <LuxurySofa position={[-2.1, 0, -4.1]} width={1.65} fabric={velvetObsidian} accentFabric={velvetCobalt} />
      <LuxurySofa position={[2.1, 0, -4.1]} width={1.65} fabric={velvetObsidian} accentFabric={velvetCobalt} />

      {/* Sculptural obsidian marble fire pit table */}
      <B args={[1.3, 0.36, 0.62]} position={[0, 0.18, -4.2]} material={obsidianMarble} />
      <B args={[1.34, 0.03, 0.66]} position={[0, 0.37, -4.2]} material={champagneGold} castShadow={false} />
      <mesh ref={fireRef} position={[0, 0.49, -4.2]} material={hearthFlameGlow}>
        <coneGeometry args={[0.11, 0.26, 10]} />
      </mesh>

      {/* Titanium string-light poles + warm gold orbs */}
      {poles.map(([x, z]) => (
        <CY key={`${x}-${z}`} args={[0.028, 0.032, 2.7, 10]} position={[x, 1.35, z]} material={titaniumTrim} />
      ))}
      {Array.from({ length: 30 }).map((_, i) => {
        const edge = Math.floor(i / 10);
        const t = (i % 10) / 10;
        const a = poles[edge];
        const b = poles[(edge + 1) % 4];
        return (
          <mesh
            key={i}
            position={[
              a[0] + (b[0] - a[0]) * t,
              2.55 - Math.sin(t * Math.PI) * 0.32,
              a[1] + (b[1] - a[1]) * t,
            ]}
            material={neonGold}
          >
            <sphereGeometry args={[0.04, 8, 8]} />
          </mesh>
        );
      })}

      {/* Obsidian architectural planters */}
      <B args={[0.62, 0.52, 0.62]} position={[-3.15, 0.26, -1.4]} material={obsidianFluted} />
      <B args={[0.66, 0.03, 0.66]} position={[-3.15, 0.53, -1.4]} material={champagneGold} castShadow={false} />
      <Tree position={[-3.15, 0.54, -1.4]} scale={0.6} />

      <B args={[0.62, 0.52, 0.62]} position={[3.15, 0.26, -3.1]} material={obsidianFluted} />
      <B args={[0.66, 0.03, 0.66]} position={[3.15, 0.53, -3.1]} material={champagneGold} castShadow={false} />
      <Tree position={[3.15, 0.54, -3.1]} scale={0.6} />
    </RoomShell>
  );
}

function CafeRoom() {
  const venue = VENUES[1];
  return (
    <RoomShell venue={venue} floorMat={walnutDark} coveMat={neonGold}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="Wick Café" />
      {/* Fluted espresso bar */}
      <B args={[3.8, 0.98, 0.64]} position={[0.4, 0.49, -4.5]} material={obsidianFluted} />
      <B args={[3.94, 0.055, 0.74]} position={[0.4, 1.01, -4.5]} material={obsidianMarble} />
      <B args={[3.84, 0.025, 0.03]} position={[0.4, 0.94, -4.16]} material={neonGold} castShadow={false} />

      {/* Compact Milan espresso machine */}
      <B args={[0.56, 0.42, 0.38]} position={[-0.75, 1.24, -4.54]} material={brushedSteel} />
      <B args={[0.58, 0.04, 0.4]} position={[-0.75, 1.46, -4.54]} material={champagneGold} castShadow={false} />
      <B args={[0.045, 0.045, 0.02]} position={[-0.86, 1.36, -4.34]} material={neonEmerald} castShadow={false} />
      <B args={[0.045, 0.045, 0.02]} position={[-0.72, 1.36, -4.34]} material={neonGold} castShadow={false} />

      {/* Glass patisserie cloche display */}
      {[0, 1, 2].map((k) => (
        <group key={k} position={[1.05 + k * 0.36, 1.05, -4.5]}>
          <CY args={[0.12, 0.12, 0.02, 18]} position={[0, 0.01, 0]} material={champagneGold} castShadow={false} />
          <mesh position={[0, 0.09, 0]} material={smokedGlass}>
            <sphereGeometry args={[0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      ))}

      {/* Circular obsidian marble bistro tables */}
      {[-1, 1].map((sx) =>
        [-1.75, -3.25].map((tz) => (
          <group key={`${sx}-${tz}`}>
            <CY args={[0.025, 0.04, 0.72, 10]} position={[sx * 2.85, 0.36, tz]} material={champagneGold} />
            <CY args={[0.34, 0.34, 0.035, 24]} position={[sx * 2.85, 0.74, tz]} material={obsidianMarble} />
            <CY args={[0.038, 0.032, 0.075, 12]} position={[sx * 2.85 + 0.08, 0.79, tz - 0.05]} material={ceramicCup} />
            <CY args={[0.18, 0.18, 0.44, 14]} position={[sx * 2.85, 0.22, tz - 0.54]} material={velvetCobalt} />
            <CY args={[0.18, 0.18, 0.44, 14]} position={[sx * 2.85, 0.22, tz + 0.54]} material={velvetPlum} />
          </group>
        )),
      )}
      <Plant position={[-3.2, 0, -0.5]} />
      <Plant position={[3.2, 0, -0.5]} />
    </RoomShell>
  );
}

function ArcadeRoom() {
  const venue = VENUES[2];
  const floor = useMemo(
    () => mat("#c9ceff", { map: arcadeFloorTex(), roughness: 0.55, metalness: 0.15 }),
    [],
  );
  const screens = useRef<THREE.Mesh[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    screens.current.forEach((m, k) => {
      if (!m) return;
      m.scale.y = 0.96 + 0.04 * Math.sin(t * 3.2 + k * 1.4);
    });
  });

  return (
    <RoomShell venue={venue} floorMat={floor} coveMat={neonViolet}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="Pump Arcade" />
      <B
        args={[6.6, 0.06, 0.06]}
        position={[0, 2.35, -4.72]}
        material={neonViolet}
        castShadow={false}
      />
      {arcadeScreenMats.map((screenMat, k) => {
        const x = -1.9 + k * 0.95;
        const gz = -4.4;
        return (
          <group key={k}>
            <B args={[0.74, 1.85, 0.66]} position={[x, 0.92, gz]} material={obsidianMatte} />
            <B args={[0.76, 0.04, 0.68]} position={[x, 1.85, gz]} material={titaniumTrim} castShadow={false} />
            <mesh
              ref={(el) => {
                if (el) screens.current[k] = el;
              }}
              position={[x, 1.14, gz + 0.34]}
              material={screenMat}
            >
              <boxGeometry args={[0.56, 0.42, 0.02]} />
            </mesh>
            <B
              args={[0.66, 0.14, 0.02]}
              position={[x, 1.66, gz + 0.34]}
              material={arcadeScreenMats[(k + 2) % arcadeScreenMats.length]}
              castShadow={false}
            />
            <B args={[0.7, 0.08, 0.26]} position={[x, 0.92, gz + 0.43]} material={obsidianFluted} />
          </group>
        );
      })}
      {/* Claw / VIP kiosk */}
      <B args={[0.9, 2.0, 0.9]} position={[-2.9, 1.0, -4.35]} material={obsidianFluted} />
      <B args={[0.92, 0.1, 0.92]} position={[-2.9, 2.04, -4.35]} material={neonCobalt} castShadow={false} />

      {/* Pinball tables */}
      {[-1, 1].map((sx) =>
        [-1.6, -2.9].map((tz) => (
          <group key={`pb-${sx}-${tz}`}>
            <B args={[0.62, 0.85, 1.2]} position={[sx * 3.0, 0.42, tz]} material={obsidianMatte} />
            <B
              args={[0.54, 0.02, 1.1]}
              position={[sx * 3.0, 0.86, tz]}
              material={sx > 0 ? neonEmerald : neonViolet}
              castShadow={false}
            />
          </group>
        )),
      )}
    </RoomShell>
  );
}

function ObservatoryRoom() {
  const venue = VENUES[3];
  const sky = useMemo(() => mat("#fff", { map: nightSkyTex(), roughness: 0.3 }), []);
  return (
    <RoomShell venue={venue} floorMat={obsidianMarble} coveMat={neonPeriwinkle}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="Observatory" />
      <B args={[5.1, 1.6, 0.06]} position={[0, 1.5, -4.85]} material={sky} castShadow={false} />
      <B args={[5.2, 0.05, 0.08]} position={[0, 2.34, -4.82]} material={champagneGold} castShadow={false} />
      <B args={[5.2, 0.05, 0.08]} position={[0, 0.68, -4.82]} material={champagneGold} castShadow={false} />
      <B args={[5.0, 0.035, 0.04]} position={[0, 2.4, -4.8]} material={neonPeriwinkle} castShadow={false} />

      {/* Sculpted brass & obsidian observatory telescope */}
      <group position={[0.25, 0, -4.15]}>
        <CY args={[0.09, 0.14, 1.55, 24]} position={[0, 1.38, 0.1]} rotation={[-1, 0, 0]} material={champagneGold} />
        <CY args={[0.16, 0.18, 0.1, 18]} position={[0, 1.16, 0]} material={obsidianMatte} />
        <CY args={[0.04, 0.05, 1.16, 12]} position={[0, 0.58, 0]} material={titaniumTrim} />
      </group>
      <LuxurySofa position={[2.55, 0, -2.2]} rotationY={-Math.PI / 2} width={1.25} fabric={velvetCobalt} accentFabric={velvetObsidian} />
    </RoomShell>
  );
}

/** Instanced LED array for ServerRoom (1 draw call instead of 42 boxes) */
function ServerLeds() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const im = ref.current;
    if (!im || im.userData.ready) return;
    let idx = 0;
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) {
        for (let i = 0; i < 7; i++) {
          dummy.position.set(
            s * (1.4 + k * 0.72) + s * 0.31,
            0.35 + i * 0.24,
            -0.2,
          );
          dummy.updateMatrix();
          im.setMatrixAt(idx, dummy.matrix);
          color.set(i % 2 === 0 ? "#14F195" : "#3c3cfa");
          im.setColorAt(idx, color);
          idx++;
        }
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.ready = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 42]}>
      <boxGeometry args={[0.035, 0.025, 0.14]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </instancedMesh>
  );
}

function ServerRoom() {
  const venue = VENUES[4];
  return (
    <RoomShell venue={venue} floorMat={obsidianTerrazzo} coveMat={neonEmerald}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="Server Vault" />
      {[-1, 1].map((s) =>
        [0, 1, 2].map((k) => {
          const rx = s * (1.4 + k * 0.72);
          return (
            <group key={`${s}-${k}`}>
              <B args={[0.6, 2.08, 0.9]} position={[rx, 1.04, -0.6]} material={obsidianMatte} />
              <B args={[0.62, 0.04, 0.92]} position={[rx, 2.1, -0.6]} material={titaniumTrim} castShadow={false} />
              <B
                args={[0.02, 1.85, 0.03]}
                position={[rx + s * 0.305, 1.04, -0.95]}
                material={k % 2 === 0 ? neonEmerald : neonCobalt}
                castShadow={false}
              />
            </group>
          );
        }),
      )}
      <ServerLeds />
      {/* Obsidian terminal console */}
      <B args={[2.4, 0.76, 0.72]} position={[0, 0.38, -4.3]} material={obsidianFluted} />
      <B args={[2.46, 0.04, 0.78]} position={[0, 0.78, -4.3]} material={obsidianMarble} />
      <B args={[1.6, 0.03, 0.03]} position={[0, 0.81, -4.0]} material={neonEmerald} castShadow={false} />
    </RoomShell>
  );
}

function DanceRoom() {
  const venue = VENUES[5];
  const tiles = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const nx = 7;
  const nz = 4;

  useFrame((s) => {
    const im = tiles.current;
    if (!im) return;
    const step = Math.floor(s.clock.elapsedTime / 0.42);
    let i = 0;
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < nz; b++) {
        const active = (a + b + step) % 3 === 0;
        const base = dancePalette[(a * 2 + b * 3 + step) % dancePalette.length];
        color.copy(base).multiplyScalar(active ? 1.15 : 0.32);
        im.setColorAt(i, color);
        i++;
      }
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });

  return (
    <RoomShell venue={venue} floorMat={obsidianMatte} coveMat={neonViolet}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="Dance Floor" />
      <instancedMesh ref={tiles} args={[undefined, undefined, nx * nz]}>
        <boxGeometry args={[0.73, 0.02, 0.67]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      <InitDanceTiles tiles={tiles} dummy={dummy} nx={nx} nz={nz} />

      {/* Obsidian DJ Monolith */}
      <B args={[2.3, 1.02, 0.64]} position={[0, 0.51, -4.48]} material={obsidianFluted} />
      <B args={[2.4, 0.05, 0.72]} position={[0, 1.04, -4.48]} material={obsidianMarble} />
      <B args={[2.24, 0.04, 0.03]} position={[0, 0.88, -4.15]} material={neonViolet} castShadow={false} />
      <B args={[2.24, 0.03, 0.03]} position={[0, 0.14, -4.15]} material={neonCobalt} castShadow={false} />

      {/* Twin obsidian & champagne gold speaker towers */}
      {[-1, 1].map((s) => (
        <group key={`sp-${s}`} position={[s * 2.05, 0, -0.48]}>
          <B args={[0.64, 1.75, 0.5]} position={[0, 0.875, 0]} material={obsidianMatte} />
          <B args={[0.66, 0.04, 0.52]} position={[0, 1.76, 0]} material={champagneGold} castShadow={false} />
          <CY args={[0.2, 0.2, 0.04, 24]} position={[0, 0.48, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={darkMetal} />
          <mesh position={[0, 0.48, 0.27]} material={champagneGold}>
            <torusGeometry args={[0.19, 0.014, 8, 24]} />
          </mesh>
          <CY args={[0.13, 0.13, 0.04, 24]} position={[0, 1.18, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={darkMetal} />
          <mesh position={[0, 1.18, 0.27]} material={neonCobalt}>
            <torusGeometry args={[0.13, 0.012, 8, 24]} />
          </mesh>
        </group>
      ))}
      <DiscoBall />
    </RoomShell>
  );
}

function DiscoBall() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.75;
  });
  return (
    <group position={[0, 2.28, -2.4]}>
      <CY args={[0.012, 0.012, 0.4, 8]} position={[0, 0.26, 0]} material={titaniumTrim} castShadow={false} />
      <mesh ref={ref} material={brushedSteel}>
        <sphereGeometry args={[0.21, 18, 18]} />
      </mesh>
    </group>
  );
}

function InitDanceTiles({
  tiles,
  dummy,
  nx,
  nz,
}: {
  tiles: MutableRefObject<THREE.InstancedMesh | null>;
  dummy: THREE.Object3D;
  nx: number;
  nz: number;
}) {
  useFrame(() => {
    const im = tiles.current;
    if (!im || im.userData.ready) return;
    const sx = 0.78;
    const sz = 0.72;
    let i = 0;
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < nz; b++) {
        dummy.position.set(
          -((nx - 1) / 2) * sx + a * sx,
          0.014,
          -1.0 - sz / 2 - b * sz,
        );
        dummy.updateMatrix();
        im.setMatrixAt(i++, dummy.matrix);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    im.userData.ready = true;
  });
  return null;
}

/** Instanced book spines for LibraryRoom (1 draw call for all 80 books) */
function LibraryBooks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const im = ref.current;
    if (!im || im.userData.ready) return;
    let idx = 0;
    for (const bx of [-2.45, 2.45]) {
      for (let i = 0; i < 40; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const h = 0.24 + ((i * 7) % 5) * 0.018;
        dummy.position.set(bx - (-0.85 + col * 0.18), 0.18 + row * 0.43 + h / 2, -0.32);
        dummy.scale.set(1, h / 0.28, 1);
        dummy.updateMatrix();
        im.setMatrixAt(idx, dummy.matrix);
        color.set(bookSpineColors[i % bookSpineColors.length]);
        im.setColorAt(idx, color);
        idx++;
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.userData.ready = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 80]} castShadow>
      <boxGeometry args={[0.055, 0.28, 0.22]} />
      <meshStandardMaterial color="#ffffff" roughness={0.65} metalness={0.08} />
    </instancedMesh>
  );
}

function LibraryRoom() {
  const venue = VENUES[6];
  return (
    <RoomShell venue={venue} floorMat={walnutDark} coveMat={neonGold}>
      <ZoneLabel position={[0, 2.75, -2.2]} label="The Library" />
      {[-2.45, 2.45].map((x) => (
        <group key={x} position={[x, 0, -0.3]} rotation={[0, Math.PI, 0]}>
          <B args={[2.04, 2.34, 0.05]} position={[0, 1.17, -0.17]} material={walnutDark} />
          <B args={[0.04, 2.34, 0.4]} position={[-1.0, 1.17, 0]} material={champagneGold} />
          <B args={[0.04, 2.34, 0.4]} position={[1.0, 1.17, 0]} material={champagneGold} />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <B key={r} args={[2.0, 0.035, 0.38]} position={[0, 0.08 + r * 0.43, 0]} material={walnutDark} />
          ))}
        </group>
      ))}
      <LibraryBooks />

      <LuxurySofa position={[-1.05, 0, -4.15]} width={1.08} fabric={velvetEmerald} accentFabric={velvetObsidian} />
      <LuxurySofa position={[1.05, 0, -4.15]} width={1.08} fabric={velvetEmerald} accentFabric={velvetObsidian} />

      {/* Emerald velvet & gold-bordered reading rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2.4]} receiveShadow material={velvetEmerald}>
        <planeGeometry args={[3.6, 2.2]} />
      </mesh>
      <B args={[3.64, 0.012, 0.03]} position={[0, 0.022, -1.3]} material={champagneGold} castShadow={false} />
      <B args={[3.64, 0.012, 0.03]} position={[0, 0.022, -3.5]} material={champagneGold} castShadow={false} />
    </RoomShell>
  );
}

function ParkRoom() {
  const venue = VENUES[7];
  return (
    <RoomShell venue={venue} floorMat={obsidianTerrazzo} outdoor="hedge">
      <ZoneLabel position={[0, 2.45, -2.0]} label="Zen Courtyard" />
      {/* Sculpted dark Zen hedges */}
      <B args={[7.2, 0.72, 0.42]} position={[0, 0.36, -4.8]} material={hedgeZen} />
      <B args={[0.42, 0.72, 4.8]} position={[-3.5, 0.36, -2.5]} material={hedgeZen} />
      <B args={[0.42, 0.72, 4.8]} position={[3.5, 0.36, -2.5]} material={hedgeZen} />

      {/* Dark slate Zen stepping path with brass border */}
      <B args={[1.45, 0.018, 4.6]} position={[0, 0.02, -2.5]} material={zenGravel} castShadow={false} />
      <B args={[0.03, 0.022, 4.6]} position={[-0.74, 0.022, -2.5]} material={champagneGold} castShadow={false} />
      <B args={[0.03, 0.022, 4.6]} position={[0.74, 0.022, -2.5]} material={champagneGold} castShadow={false} />

      {/* Architectural walnut & titanium Zen bench */}
      <group position={[-2.0, 0, -0.9]} rotation={[0, Math.PI, 0]}>
        <B args={[1.75, 0.06, 0.46]} position={[0, 0.44, 0]} material={walnutDark} />
        <B args={[1.75, 0.28, 0.05]} position={[0, 0.66, -0.22]} rotation={[-0.14, 0, 0]} material={walnutDark} />
        <B args={[0.06, 0.44, 0.44]} position={[-0.76, 0.22, 0]} material={titaniumTrim} />
        <B args={[0.06, 0.44, 0.44]} position={[0.76, 0.22, 0]} material={titaniumTrim} />
      </group>

      <Tree position={[2.55, 0, -1.0]} scale={1.02} />
      <Tree position={[2.55, 0, -3.4]} scale={0.85} />

      {/* Glowing moon-orb bollard lamps */}
      {(
        [
          [-2.95, -2.6, 1.85],
          [-1.15, -1.2, 0.72],
          [1.15, -1.2, 0.72],
          [-1.15, -3.8, 0.72],
          [1.15, -3.8, 0.72],
        ] as const
      ).map(([bx, bz, bh], i) => (
        <group key={i} position={[bx, 0, bz]}>
          <CY args={[0.045, 0.055, bh, 12]} position={[0, bh / 2, 0]} material={obsidianMatte} />
          <mesh position={[0, bh + 0.1, 0]} material={frostedGlass}>
            <sphereGeometry args={[0.12, 14, 14]} />
          </mesh>
          <mesh position={[0, bh + 0.1, 0]} material={neonGold}>
            <sphereGeometry args={[0.06, 10, 10]} />
          </mesh>
        </group>
      ))}
    </RoomShell>
  );
}

/** 10 vertical luminous market-candle glass tubes on the east hero wall */
const CANDLE_SPECS = [
  { dz: -2.45, h: 1.45, bull: true },
  { dz: -2.05, h: 0.95, bull: false },
  { dz: -1.65, h: 1.72, bull: true },
  { dz: -1.25, h: 1.22, bull: true },
  { dz: -0.85, h: 0.88, bull: false },
  { dz: 0.85, h: 1.15, bull: true },
  { dz: 1.25, h: 0.92, bull: false },
  { dz: 1.65, h: 1.68, bull: true },
  { dz: 2.05, h: 1.32, bull: true },
  { dz: 2.45, h: 1.05, bull: false },
] as const;

function Commons() {
  const { x0, x1, z0, z1 } = COMMONS_WORLD;
  const cz = (z0 + z1) / 2;
  const cx = (x0 + x1) / 2;
  const hallW = x1 - x0;
  const hallD = z1 - z0;

  const candleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hearthRef = useRef<THREE.Mesh>(null);

  const bottleMats = useMemo(
    () =>
      bottleColors.map((c) =>
        mat(c, { roughness: 0.16, metalness: 0.12, transparent: true, opacity: 0.86 }),
      ),
    [],
  );

  // Single unified useFrame for the 10 market candlestick tubes + linear bio-ethanol hearth
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    for (let i = 0; i < CANDLE_SPECS.length; i++) {
      const mesh = candleRefs.current[i];
      if (!mesh) continue;
      mesh.scale.y = 0.9 + 0.16 * Math.sin(t * 1.45 + i * 0.85);
    }
    if (hearthRef.current) {
      hearthRef.current.scale.y = 0.88 + 0.2 * Math.sin(t * 6.5) * Math.cos(t * 2.7);
    }
  });

  const topCxs = useMemo(
    () =>
      VENUES.filter((v) => v.y < 422)
        .map((v) => (wx(v.x) + wx(v.x + v.w)) / 2)
        .sort((a, b) => a - b),
    [],
  );

  return (
    <group>
      <ZoneLabel position={[cx, 3.02, cz]} label="Penthouse Lounge" />

      {/* Obsidian terrazzo main floor */}
      <mesh
        position={[cx, 0.005, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={obsidianTerrazzo}
      >
        <planeGeometry args={[hallW, hallD]} />
      </mesh>

      {/* Recessed champagne gold geometric floor inlays framing the central pit */}
      <B args={[9.6, 0.008, 0.055]} position={[cx, 0.009, cz - 3.25]} material={champagneGold} castShadow={false} />
      <B args={[9.6, 0.008, 0.055]} position={[cx, 0.009, cz + 3.25]} material={champagneGold} castShadow={false} />
      <B args={[0.055, 0.008, 6.55]} position={[cx - 4.8, 0.009, cz]} material={champagneGold} castShadow={false} />
      <B args={[0.055, 0.008, 6.55]} position={[cx + 4.8, 0.009, cz]} material={champagneGold} castShadow={false} />
      {/* Longitudinal gallery brass runners */}
      <B args={[hallW - 3.2, 0.008, 0.04]} position={[cx, 0.009, z0 + 0.25]} material={champagneGold} castShadow={false} />
      <B args={[hallW - 3.2, 0.008, 0.04]} position={[cx, 0.009, z1 - 0.25]} material={champagneGold} castShadow={false} />

      {/* 8 Perimeter venue corridors + subtle neonCobalt threshold lines */}
      {VENUES.map((v) => {
        const vcx = (wx(v.x) + wx(v.x + v.w)) / 2;
        const top = v.y < 422;
        const za = top ? wz(v.y + v.h) : z1;
        const zb = top ? z0 : wz(v.y);
        const threshZ = top ? z0 + 0.04 : z1 - 0.04;
        return (
          <group key={v.id}>
            <mesh
              position={[vcx, 0.006, (za + zb) / 2]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
              material={obsidianTerrazzo}
            >
              <planeGeometry args={[1.9, Math.abs(zb - za) + 0.02]} />
            </mesh>
            <B
              args={[1.82, 0.012, 0.035]}
              position={[vcx, 0.012, threshZ]}
              material={neonCobalt}
              castShadow={false}
            />
          </group>
        );
      })}

      {/* South entrance obsidian marble approach */}
      <mesh
        position={[0.14, -0.004, z1 + 4.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={obsidianMarble}
      >
        <planeGeometry args={[2.4, 9]} />
      </mesh>
      <B args={[0.04, 0.01, 9]} position={[-1.06, 0.002, z1 + 4.5]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 0.01, 9]} position={[1.34, 0.002, z1 + 4.5]} material={champagneGold} castShadow={false} />

      {/* STRICT MAX 2 local pointLights for Floor 2 (ZERO spotLight/ambient/hemisphere) */}
      <pointLight
        position={[cx, 2.65, cz]}
        color="#fff1de"
        intensity={10}
        distance={20}
        decay={2}
        castShadow={false}
      />
      <pointLight
        position={[x1 - 3.5, 2.1, cz]}
        color="#3c3cfa"
        intensity={7}
        distance={16}
        decay={2}
        castShadow={false}
      />

      {/* Sunken Conversation Pit ([cx, 0, cz], walkable) */}
      <group position={[cx, 0, cz]}>
        {/* Recessed obsidian perimeter curb (open walkways on cardinal axes) */}
        {(
          [
            [-2.4, -2.55, 2.3, 0.14],
            [2.4, -2.55, 2.3, 0.14],
            [-2.4, 2.55, 2.3, 0.14],
            [2.4, 2.55, 2.3, 0.14],
            [-3.55, -1.55, 0.14, 2.0],
            [-3.55, 1.55, 0.14, 2.0],
            [3.55, -1.55, 0.14, 2.0],
            [3.55, 1.55, 0.14, 2.0],
          ] as const
        ).map(([px, pz, sx, sz], i) => (
          <group key={i}>
            <B args={[sx, 0.06, sz]} position={[px, 0.03, pz]} material={obsidianMatte} />
            <B args={[sx, 0.015, sz]} position={[px, 0.065, pz]} material={champagneGold} castShadow={false} />
          </group>
        ))}

        {/* Warm perimeter toe-kick LED strips */}
        <B args={[6.9, 0.02, 0.025]} position={[0, 0.025, -2.44]} material={neonGold} castShadow={false} />
        <B args={[6.9, 0.02, 0.025]} position={[0, 0.025, 2.44]} material={neonGold} castShadow={false} />
        <B args={[0.025, 0.02, 4.7]} position={[-3.44, 0.025, 0]} material={neonGold} castShadow={false} />
        <B args={[0.025, 0.02, 4.7]} position={[3.44, 0.025, 0]} material={neonGold} castShadow={false} />

        {/* Plush dark woven rug disc */}
        <CY args={[2.85, 2.85, 0.016, 40]} position={[0, 0.012, 0]} material={velvetObsidian} castShadow={false} />
        <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} material={champagneGold}>
          <ringGeometry args={[2.82, 2.87, 48]} />
        </mesh>

        {/* Facing Luxury Velvet Sectionals */}
        <LuxurySofa
          position={[0, 0, -1.72]}
          rotationY={0}
          width={3.5}
          fabric={velvetCobalt}
          accentFabric={velvetPlum}
        />
        <LuxurySofa
          position={[0, 0, 1.72]}
          rotationY={Math.PI}
          width={3.5}
          fabric={velvetObsidian}
          accentFabric={velvetPlum}
        />

        {/* Glowing Cobalt-Rim Sculptural Elliptical Coffee Table */}
        <group position={[0, 0, 0]}>
          {/* Twin fluted brass pedestals */}
          <CY args={[0.16, 0.2, 0.38, 16]} position={[-0.58, 0.19, 0]} material={champagneGold} />
          <CY args={[0.16, 0.2, 0.38, 16]} position={[0.58, 0.19, 0]} material={champagneGold} />
          {/* Oversized elliptical obsidian marble top */}
          <mesh position={[0, 0.41, 0]} scale={[1.45, 1, 0.85]} castShadow receiveShadow material={obsidianMarble}>
            <cylinderGeometry args={[0.92, 0.92, 0.055, 36]} />
          </mesh>
          {/* Recessed neonCobalt perimeter light band */}
          <mesh position={[0, 0.385, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.45, 0.85, 1]} material={neonCobalt}>
            <torusGeometry args={[0.925, 0.016, 10, 48]} />
          </mesh>
          {/* Minimalist art books */}
          <B args={[0.36, 0.04, 0.26]} position={[-0.45, 0.46, 0.1]} rotation={[0, 0.18, 0]} material={obsidianMatte} />
          <B args={[0.3, 0.03, 0.22]} position={[-0.44, 0.495, 0.1]} rotation={[0, 0.05, 0]} material={champagneGold} />
          {/* Glowing candle vessel */}
          <CY args={[0.075, 0.068, 0.15, 16]} position={[0.42, 0.51, -0.06]} material={smokedGlass} />
          <CY args={[0.03, 0.03, 0.07, 10]} position={[0.42, 0.49, -0.06]} material={neonGold} castShadow={false} />
        </group>

        {/* Floating Architectural Chandelier / 3 Concentric Light Halos */}
        <group position={[0, 2.75, 0]}>
          {/* Outer ring: champagneGold + underside neonGold */}
          <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
            <torusGeometry args={[2.2, 0.042, 12, 64]} />
          </mesh>
          <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonGold}>
            <torusGeometry args={[2.2, 0.02, 10, 64]} />
          </mesh>
          {/* Middle ring: neonCobalt */}
          <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonCobalt}>
            <torusGeometry args={[1.5, 0.028, 10, 56]} />
          </mesh>
          <mesh position={[0, -0.048, 0]} rotation={[Math.PI / 2, 0, 0]} material={titaniumTrim}>
            <torusGeometry args={[1.5, 0.018, 10, 56]} />
          </mesh>
          {/* Inner ring: neonPeriwinkle */}
          <mesh position={[0, -0.22, 0]} rotation={[Math.PI / 2, 0, 0]} material={neonPeriwinkle}>
            <torusGeometry args={[0.85, 0.024, 10, 48]} />
          </mesh>
          {/* 4 Thin titanium tension cables */}
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
            <CY
              key={i}
              args={[0.008, 0.008, 0.72, 6]}
              position={[Math.cos(ang) * 2.18, 0.44, Math.sin(ang) * 2.18]}
              material={titaniumTrim}
              castShadow={false}
            />
          ))}
        </group>
      </group>

      {/* West Penthouse Cocktail Bar & Backlit Floating Glass Bottle Gallery */}
      <B args={[0.18, 2.75, hallD]} position={[x0 + 0.09, 1.375, cz]} material={obsidianMatte} />
      <B args={[0.08, 2.65, 5.2]} position={[x0 + 0.2, 1.35, cz]} material={obsidianFluted} />
      <B args={[0.04, 2.65, 0.05]} position={[x0 + 0.24, 1.35, cz - 2.6]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 2.65, 0.05]} position={[x0 + 0.24, 1.35, cz + 2.6]} material={champagneGold} castShadow={false} />

      {[0, 1, 2].map((k) => {
        const sy = 1.05 + k * 0.44;
        return (
          <group key={`wsh-${k}`}>
            <B args={[0.3, 0.03, 4.4]} position={[x0 + 0.36, sy, cz]} material={smokedGlass} castShadow={false} />
            <B args={[0.025, 0.025, 4.35]} position={[x0 + 0.24, sy + 0.02, cz]} material={neonGold} castShadow={false} />
          </group>
        );
      })}
      {Array.from({ length: 21 }).map((_, i) => {
        const row = i % 3;
        const col = Math.floor(i / 3);
        return (
          <CY
            key={`wbt-${i}`}
            args={[0.03, 0.036, 0.25, 10]}
            position={[x0 + 0.36, 1.19 + row * 0.44, cz - 1.85 + col * 0.62]}
            material={bottleMats[i % bottleMats.length]}
          />
        );
      })}

      <group position={[x0 + 1.78, 0, cz]}>
        {/* Fluted front + obsidian marble waterfall top */}
        <B args={[0.72, 1.04, 4.8]} position={[0, 0.52, 0]} material={obsidianFluted} />
        <B args={[0.88, 0.06, 4.96]} position={[0, 1.07, 0]} material={obsidianMarble} />
        <B args={[0.06, 1.07, 0.88]} position={[0, 0.535, -2.45]} rotation={[0, Math.PI / 2, 0]} material={obsidianMarble} />
        <B args={[0.06, 1.07, 0.88]} position={[0, 0.535, 2.45]} rotation={[0, Math.PI / 2, 0]} material={obsidianMarble} />
        {/* Under-bar neonGold glow + champagneGold footrail */}
        <B args={[0.03, 0.03, 4.7]} position={[0.38, 0.99, 0]} material={neonGold} castShadow={false} />
        <CY
          args={[0.018, 0.018, 4.6, 10]}
          position={[0.5, 0.22, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={champagneGold}
        />
        {/* 5 Architectural Penthouse Bar Stools */}
        {Array.from({ length: 5 }).map((_, k) => {
          const sz = -1.8 + k * 0.9;
          return (
            <group key={k} position={[0.82, 0, sz]}>
              <CY args={[0.024, 0.03, 0.74, 10]} position={[0, 0.37, 0]} material={champagneGold} />
              <CY args={[0.18, 0.2, 0.03, 14]} position={[0, 0.015, 0]} material={champagneGold} />
              <CY args={[0.19, 0.19, 0.07, 18]} position={[0, 0.77, 0]} material={velvetObsidian} />
            </group>
          );
        })}
      </group>

      {/* East Hero Wall: Illuminated "CASTORIA" Feature Wall & Live Market Candle-Art Installation */}
      <B args={[0.18, 2.8, hallD]} position={[x1 - 0.09, 1.4, cz]} material={obsidianMatte} />
      {/* Floor-to-ceiling obsidianFluted monolith framed in champagneGold */}
      <B args={[0.22, 2.78, 6.2]} position={[x1 - 0.26, 1.39, cz]} material={obsidianFluted} />
      <B args={[0.06, 2.8, 0.08]} position={[x1 - 0.37, 1.4, cz - 3.1]} material={champagneGold} />
      <B args={[0.06, 2.8, 0.08]} position={[x1 - 0.37, 1.4, cz + 3.1]} material={champagneGold} />
      <B args={[0.06, 0.07, 6.28]} position={[x1 - 0.37, 2.76, cz]} material={champagneGold} />

      {/* Recessed backlit CASTORIA emblem */}
      <B args={[0.03, 0.56, 3.2]} position={[x1 - 0.38, 2.15, cz]} material={obsidianMatte} castShadow={false} />
      <B args={[0.02, 0.03, 3.1]} position={[x1 - 0.39, 1.85, cz]} material={neonCobalt} castShadow={false} />
      <Text
        position={[x1 - 0.41, 2.16, cz]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.36}
        color="#eef2ff"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.24}
        outlineWidth={0.012}
        outlineColor="#3c3cfa"
      >
        CASTORIA
      </Text>

      {/* 10 Vertical Luminous Glass Candlestick Tubes (breathing in single useFrame) */}
      {CANDLE_SPECS.map((c, i) => (
        <group key={i} position={[x1 - 0.44, 0, cz + c.dz]}>
          {/* Outer smoked glass tube */}
          <CY args={[0.055, 0.055, 1.95, 12]} position={[0, 1.52, 0]} material={smokedGlass} castShadow={false} />
          {/* Thin champagne gold wick */}
          <CY args={[0.008, 0.008, 2.05, 6]} position={[0, 1.52, 0]} material={champagneGold} castShadow={false} />
          {/* Luminous emerald/crimson candle body */}
          <mesh
            ref={(el) => {
              candleRefs.current[i] = el;
            }}
            position={[0, 1.48, 0]}
            material={c.bull ? neonEmerald : neonCrimson}
          >
            <cylinderGeometry args={[0.032, 0.032, c.h, 12]} />
          </mesh>
        </group>
      ))}

      {/* Sleek Linear Obsidian Bio-Ethanol Hearth */}
      <B args={[0.52, 0.48, 3.4]} position={[x1 - 0.56, 0.24, cz]} material={obsidianMarble} />
      <B args={[0.56, 0.035, 3.44]} position={[x1 - 0.56, 0.49, cz]} material={champagneGold} castShadow={false} />
      <B args={[0.14, 0.06, 2.5]} position={[x1 - 0.56, 0.52, cz]} material={obsidianMatte} castShadow={false} />
      <mesh ref={hearthRef} position={[x1 - 0.56, 0.59, cz]} material={hearthFlameGlow}>
        <boxGeometry args={[0.06, 0.14, 2.3]} />
      </mesh>

      {/* Curated East Hearth Seating */}
      <LuxurySofa position={[x1 - 2.4, 0, cz - 2.15]} rotationY={0.22} width={1.95} fabric={velvetPlum} accentFabric={velvetObsidian} />
      <LuxurySofa position={[x1 - 2.4, 0, cz + 2.15]} rotationY={Math.PI - 0.22} width={1.95} fabric={velvetPlum} accentFabric={velvetObsidian} />

      {/* Corridor Gallery Benches + Planters between north/south venues */}
      {topCxs.slice(0, -1).map((mx, k) => {
        const mid = (mx + topCxs[k + 1]) / 2;
        return (
          <group key={`bn-${k}`}>
            <LuxurySofa position={[mid, 0, z0 + 0.52]} rotationY={0} width={2.1} fabric={velvetObsidian} accentFabric={velvetCobalt} />
            <LuxurySofa position={[mid, 0, z1 - 0.52]} rotationY={Math.PI} width={2.1} fabric={velvetObsidian} accentFabric={velvetCobalt} />
            <Plant position={[mid - 1.75, 0, z0 + 0.5]} scale={1.1} />
            <Plant position={[mid + 1.75, 0, z0 + 0.5]} scale={1.1} />
            <Plant position={[mid - 1.75, 0, z1 - 0.5]} scale={1.1} />
            <Plant position={[mid + 1.75, 0, z1 - 0.5]} scale={1.1} />
          </group>
        );
      })}
    </group>
  );
}

function LoungeGardens() {
  const topRooms = useMemo(
    () => VENUES.filter((v) => v.y < 422).sort((a, b) => a.x - b.x),
    [],
  );
  const botRooms = useMemo(
    () => VENUES.filter((v) => v.y >= 422).sort((a, b) => a.x - b.x),
    [],
  );
  return (
    <group>
      {[topRooms, botRooms].map((row, ri) =>
        row.slice(0, -1).map((v, k) => {
          const n = row[k + 1];
          const mx = (wx(v.x + v.w) + wx(n.x)) / 2;
          const mz = (wz(v.y) + wz(v.y + v.h)) / 2;
          return (
            <group key={`g-${ri}-${k}`}>
              <Tree position={[mx, 0, mz - 1.2]} scale={1.05} />
              <Tree position={[mx, 0, mz + 1.3]} scale={0.88} />
            </group>
          );
        }),
      )}
    </group>
  );
}

function Lounge() {
  return (
    <group>
      <LoungeGardens />
      <Commons />
      <CandleDeckRoom />
      <CafeRoom />
      <ArcadeRoom />
      <ObservatoryRoom />
      <ServerRoom />
      <DanceRoom />
      <LibraryRoom />
      <ParkRoom />
      <Suspense
        fallback={
          <mesh position={[0, 1, 0]}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshBasicMaterial color="#3c3cfa" wireframe />
          </mesh>
        }
      >
        <CharacterMarkers />
        <Debug3DHud />
      </Suspense>
    </group>
  );
}

export function House() {
  return (
    <group>
      <FloatingIsland />
      <Building>
        <Lounge />
      </Building>
    </group>
  );
}
