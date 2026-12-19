"use client";

import { Text } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { floorY } from "@/components/villa/villa3d/floorWalk";
import { mat } from "@/components/villa/villa3d/textures";
import {
  brushedSteel,
  champagneGold,
  darkMetal,
  emitWash,
  frostedGlass,
  neonEmerald,
  neonGold,
  obsidianFluted,
  obsidianMarble,
  obsidianMatte,
  smokedGlass,
  velvetCobalt,
  velvetObsidian,
  velvetPlum,
  walnutDark,
} from "@/components/villa/villa3d/materials";

const { cx, cz } = BUILDING;

/* Module-level cached accents (zero per-render allocations) */
const foliageAtelier = mat("#1d4935", { roughness: 0.75, metalness: 0.04 });
const ceramicWhite = mat("#ebe6dc", { roughness: 0.25, metalness: 0.04 });
const softWarmWash = emitWash(0.32);
const bottlePalette = [
  "#153828",
  "#4a1426",
  "#20254a",
  "#7d5a20",
  "#182d46",
  "#5a2a16",
];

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

/** Architectural Tokyo/Milan bar stool: champagneGold pedestal + velvetObsidian seat + curved walnut/brass backrest */
function DesignerBarStool({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Tapered brass pedestal + weighted base */}
      <mesh position={[0, 0.02, 0]} material={champagneGold} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.04, 20]} />
      </mesh>
      <mesh position={[0, 0.39, 0]} material={champagneGold} castShadow>
        <cylinderGeometry args={[0.022, 0.036, 0.72, 12]} />
      </mesh>
      {/* Footrest ring */}
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
        <torusGeometry args={[0.165, 0.012, 8, 24]} />
      </mesh>
      {/* Sculpted velvetObsidian seat cushion */}
      <mesh position={[0, 0.77, 0]} material={velvetObsidian} castShadow>
        <cylinderGeometry args={[0.21, 0.2, 0.075, 22]} />
      </mesh>
      {/* Curved low walnut & brass wrap backrest */}
      <mesh
        position={[0, 0.9, 0.02]}
        rotation={[0, Math.PI * 0.65, 0]}
        material={walnutDark}
        castShadow
      >
        <cylinderGeometry args={[0.215, 0.215, 0.14, 18, 1, true, 0, Math.PI * 0.7]} />
      </mesh>
      <mesh position={[-0.14, 0.84, 0.14]} material={champagneGold}>
        <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
      </mesh>
      <mesh position={[0.14, 0.84, 0.14]} material={champagneGold}>
        <cylinderGeometry args={[0.01, 0.01, 0.14, 8]} />
      </mesh>
    </group>
  );
}

/** Curved-back Milanese velvet bistro chair */
function BistroChair({
  position,
  rotationY = 0,
  fabric = velvetCobalt,
}: {
  position: [number, number, number];
  rotationY?: number;
  fabric?: THREE.Material;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Round sculpted velvet seat */}
      <mesh position={[0, 0.46, 0]} material={fabric} castShadow>
        <cylinderGeometry args={[0.22, 0.21, 0.07, 20]} />
      </mesh>
      {/* Curved velvet backrest arc */}
      <mesh
        position={[0, 0.68, -0.02]}
        rotation={[0, -Math.PI * 0.38, 0]}
        material={fabric}
        castShadow
      >
        <cylinderGeometry args={[0.23, 0.23, 0.24, 18, 1, true, 0, Math.PI * 0.76]} />
      </mesh>
      {/* Brass frame legs + backrest stanchions */}
      {(
        [
          [-0.14, -0.14],
          [0.14, -0.14],
          [-0.14, 0.14],
          [0.14, 0.14],
        ] as const
      ).map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.23, lz]} material={champagneGold} castShadow>
          <cylinderGeometry args={[0.011, 0.013, 0.46, 8]} />
        </mesh>
      ))}
      <mesh position={[-0.16, 0.56, -0.12]} material={champagneGold}>
        <cylinderGeometry args={[0.01, 0.01, 0.2, 6]} />
      </mesh>
      <mesh position={[0.16, 0.56, -0.12]} material={champagneGold}>
        <cylinderGeometry args={[0.01, 0.01, 0.2, 6]} />
      </mesh>
    </group>
  );
}

/** Circular obsidianMarble Milanese cocktail table with glowing table candle */
function CocktailTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Weighted brass base + fluted pedestal */}
      <mesh position={[0, 0.025, 0]} material={champagneGold} castShadow>
        <cylinderGeometry args={[0.26, 0.29, 0.05, 20]} />
      </mesh>
      <mesh position={[0, 0.38, 0]} material={champagneGold} castShadow>
        <cylinderGeometry args={[0.042, 0.058, 0.7, 14]} />
      </mesh>
      {/* Circular obsidianMarble top + gold nose ring */}
      <mesh position={[0, 0.74, 0]} material={obsidianMarble} castShadow receiveShadow>
        <cylinderGeometry args={[0.58, 0.58, 0.045, 32]} />
      </mesh>
      <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
        <torusGeometry args={[0.585, 0.012, 8, 36]} />
      </mesh>
      {/* Glowing smoked-glass table candle */}
      <mesh position={[0, 0.82, 0]} material={smokedGlass}>
        <cylinderGeometry args={[0.045, 0.04, 0.11, 14]} />
      </mesh>
      <mesh position={[0, 0.81, 0]} material={neonGold}>
        <cylinderGeometry args={[0.018, 0.018, 0.05, 10]} />
      </mesh>
      {/* Espresso cup + cocktail glass */}
      <mesh position={[0.2, 0.8, 0.12]} material={ceramicWhite} castShadow>
        <cylinderGeometry args={[0.036, 0.028, 0.07, 12]} />
      </mesh>
      <mesh position={[-0.2, 0.82, -0.1]} material={smokedGlass}>
        <cylinderGeometry args={[0.032, 0.026, 0.11, 12]} />
      </mesh>
    </group>
  );
}

/** Warm amber frosted-glass pendant globe on champagneGold downrod */
function PendantGlobe({
  position,
  drop = 0.72,
}: {
  position: [number, number, number];
  drop?: number;
}) {
  return (
    <group position={position}>
      {/* Ceiling canopy */}
      <mesh position={[0, 0, 0]} material={champagneGold}>
        <cylinderGeometry args={[0.05, 0.05, 0.03, 12]} />
      </mesh>
      {/* Downrod */}
      <mesh position={[0, -drop / 2, 0]} material={champagneGold}>
        <cylinderGeometry args={[0.009, 0.009, drop, 8]} />
      </mesh>
      {/* Brass socket */}
      <mesh position={[0, -drop + 0.03, 0]} material={champagneGold}>
        <cylinderGeometry args={[0.032, 0.038, 0.06, 12]} />
      </mesh>
      {/* Frosted glass outer globe + warm amber core */}
      <mesh position={[0, -drop - 0.1, 0]} material={frostedGlass}>
        <sphereGeometry args={[0.135, 16, 16]} />
      </mesh>
      <mesh position={[0, -drop - 0.1, 0]} material={neonGold}>
        <sphereGeometry args={[0.062, 12, 12]} />
      </mesh>
    </group>
  );
}

/** Sculpted Dual-Group Milan Espresso Machine */
function MilanEspressoMachine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Brushed steel drip tray base */}
      <B args={[0.92, 0.07, 0.56]} position={[0, 0.035, 0.04]} material={brushedSteel} />
      {/* Main obsidian chassis + brushed steel breastplate */}
      <B args={[0.88, 0.44, 0.46]} position={[0, 0.28, -0.02]} material={obsidianMatte} />
      <B args={[0.84, 0.36, 0.04]} position={[0, 0.28, 0.21]} material={brushedSteel} />
      {/* Brass cup-warmer rail on top */}
      <B args={[0.9, 0.035, 0.48]} position={[0, 0.52, -0.02]} material={champagneGold} />
      {/* Stacked espresso cups on top */}
      {[-0.26, -0.1, 0.06, 0.22].map((cxOffset, i) => (
        <mesh key={i} position={[cxOffset, 0.57, -0.02]} material={ceramicWhite} castShadow>
          <cylinderGeometry args={[0.04, 0.032, 0.07, 12]} />
        </mesh>
      ))}
      {/* Twin brass groupheads + angled portafilters */}
      {[-0.2, 0.2].map((gx, i) => (
        <group key={i} position={[gx, 0.27, 0.26]}>
          <mesh material={champagneGold} castShadow>
            <cylinderGeometry args={[0.055, 0.05, 0.08, 14]} />
          </mesh>
          <mesh position={[0, -0.05, 0.09]} rotation={[Math.PI / 2 - 0.15, 0, 0]} material={obsidianMatte}>
            <cylinderGeometry args={[0.016, 0.02, 0.18, 8]} />
          </mesh>
        </group>
      ))}
      {/* Twin brushedSteel steam wands */}
      {[-0.36, 0.36].map((sx, i) => (
        <mesh
          key={i}
          position={[sx, 0.22, 0.24]}
          rotation={[0.35, 0, sx < 0 ? 0.15 : -0.15]}
          material={brushedSteel}
        >
          <cylinderGeometry args={[0.009, 0.009, 0.24, 8]} />
        </mesh>
      ))}
      {/* Tiny glowing emerald & gold pressure gauges */}
      <mesh position={[-0.1, 0.41, 0.235]} material={neonEmerald}>
        <circleGeometry args={[0.022, 12]} />
      </mesh>
      <mesh position={[0.1, 0.41, 0.235]} material={neonGold}>
        <circleGeometry args={[0.022, 12]} />
      </mesh>
    </group>
  );
}

/** Glowing Vertical Menu Monolith near west entrance */
function MenuMonolith({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 4, 0]}>
      {/* Weighted obsidian base + stele body */}
      <B args={[0.96, 0.06, 0.34]} position={[0, 0.03, 0]} material={obsidianMarble} />
      <B args={[0.86, 2.02, 0.12]} position={[0, 1.07, 0]} material={obsidianMatte} />
      {/* Champagne gold perimeter frame */}
      <B args={[0.9, 0.04, 0.15]} position={[0, 2.08, 0]} material={champagneGold} />
      <B args={[0.04, 2.04, 0.15]} position={[-0.43, 1.07, 0]} material={champagneGold} />
      <B args={[0.04, 2.04, 0.15]} position={[0.43, 1.07, 0]} material={champagneGold} />
      {/* Illuminated frosted glass face */}
      <B args={[0.74, 1.78, 0.02]} position={[0, 1.08, 0.065]} material={frostedGlass} castShadow={false} />
      <B args={[0.52, 0.018, 0.018]} position={[0, 1.66, 0.08]} material={neonGold} castShadow={false} />
      <Text
        position={[0, 1.78, 0.085]}
        fontSize={0.095}
        color="#FFD166"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.14}
      >
        ATELIER MENU
      </Text>
      <Text
        position={[0, 1.24, 0.085]}
        fontSize={0.072}
        color="#f5efe4"
        anchorX="center"
        anchorY="middle"
        lineHeight={1.85}
        letterSpacing={0.08}
      >
        {"ESPRESSO\nMATCHA\nNEGRONI\nCANDLE SOUR"}
      </Text>
    </group>
  );
}

/**
 * Floor 0 — Tokyo / Milan Espresso & Cocktail Atelier
 * Strict Light Budget: ZERO ambientLight/hemisphereLight, MAX 2 local pointLights.
 */
export function CoffeeShop() {
  const y = floorY(0);

  const bottleMats = useMemo(
    () =>
      bottlePalette.map((c) =>
        mat(c, { roughness: 0.18, metalness: 0.14, transparent: true, opacity: 0.88 }),
      ),
    [],
  );

  const roomCx = cx - 1.5;
  const roomCz = cz - 0.5;
  const barZ = roomCz - 3.2;
  const barX = roomCx + 1.2;

  return (
    <group position={[0, y, 0]}>
      {/* STRICT MAX 2 local pointLights (ZERO ambientLight, ZERO hemisphereLight) */}
      <pointLight
        position={[barX, 2.55, barZ + 0.5]}
        color="#ffc98a"
        intensity={8}
        distance={16}
        decay={2}
        castShadow={false}
      />
      <pointLight
        position={[roomCx, 2.45, roomCz + 2.2]}
        color="#ffe1b8"
        intensity={5}
        distance={14}
        decay={2}
        castShadow={false}
      />

      {/* Base slab */}
      <B
        args={[24, 0.12, 18]}
        position={[roomCx, -0.04, roomCz]}
        material={obsidianMatte}
        castShadow={false}
      />

      {/* ObsidianMarble perimeter walkway framing a rich walnutDark main floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCx, 0.024, roomCz]}
        receiveShadow
        material={obsidianMarble}
      >
        <planeGeometry args={[22.4, 16.4]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCx, 0.03, roomCz]}
        receiveShadow
        material={walnutDark}
      >
        <planeGeometry args={[18.8, 13.0]} />
      </mesh>
      {/* Brass floor inlay separating marble walkway & walnut salon */}
      <B args={[18.88, 0.01, 0.04]} position={[roomCx, 0.032, roomCz - 6.5]} material={champagneGold} castShadow={false} />
      <B args={[18.88, 0.01, 0.04]} position={[roomCx, 0.032, roomCz + 6.5]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 0.01, 13.08]} position={[roomCx - 9.4, 0.032, roomCz]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 0.01, 13.08]} position={[roomCx + 9.4, 0.032, roomCz]} material={champagneGold} castShadow={false} />

      {/* Refined dark charcoal-and-gold minimalist lounge rug */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[roomCx - 0.1, 0.035, roomCz + 2.0]}
        receiveShadow
        material={velvetObsidian}
      >
        <planeGeometry args={[7.8, 5.4]} />
      </mesh>
      <B args={[7.84, 0.012, 0.04]} position={[roomCx - 0.1, 0.038, roomCz - 0.7]} material={champagneGold} castShadow={false} />
      <B args={[7.84, 0.012, 0.04]} position={[roomCx - 0.1, 0.038, roomCz + 4.7]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 0.012, 5.44]} position={[roomCx - 4.0, 0.038, roomCz + 2.0]} material={champagneGold} castShadow={false} />
      <B args={[0.04, 0.012, 5.44]} position={[roomCx + 3.8, 0.038, roomCz + 2.0]} material={champagneGold} castShadow={false} />

      {/* West Smoked-Glass Window Facade & Minimalist Warm Gold Signage */}
      <B args={[0.22, 2.85, 14.2]} position={[roomCx - 9.2, 1.4, roomCz + 0.5]} material={obsidianMatte} />
      {/* Entrance door in walnutDark + smokedGlass + brass handle */}
      <group position={[roomCx - 9.05, 0, roomCz - 3.2]}>
        <B args={[0.08, 2.2, 1.1]} position={[0, 1.1, 0]} material={walnutDark} />
        <B args={[0.04, 1.15, 0.6]} position={[0.04, 1.32, 0]} material={smokedGlass} castShadow={false} />
        <B args={[0.03, 0.42, 0.03]} position={[0.08, 1.08, 0.38]} material={champagneGold} />
      </group>
      {/* Three tall smoked-glass architectural windows */}
      {[-1.1, 0.4, 1.9].map((dz, i) => (
        <group key={i} position={[roomCx - 9.05, 1.45, roomCz + 1.8 + dz]}>
          <B args={[0.06, 1.55, 1.08]} position={[0, 0, 0]} material={obsidianMatte} />
          <B args={[0.04, 1.42, 0.94]} position={[0.04, 0, 0]} material={smokedGlass} castShadow={false} />
          <B args={[0.05, 0.03, 1.08]} position={[0.02, -0.78, 0]} material={champagneGold} castShadow={false} />
        </group>
      ))}
      {/* Warm #FFD166 Signage + hairline neonGold tube */}
      <Text
        position={[roomCx - 8.95, 2.5, roomCz + 2.1]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.21}
        color="#FFD166"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.12}
        outlineWidth={0.008}
        outlineColor="#1a1204"
      >
        CANDLE CAFÉ · ESPRESSO & COCKTAILS
      </Text>
      <B
        args={[0.025, 0.025, 6.2]}
        position={[roomCx - 8.98, 2.34, roomCz + 2.1]}
        material={neonGold}
        castShadow={false}
      />

      {/* North Backlit obsidianFluted + champagneGold Reveal Gallery Wall */}
      <B args={[18.4, 2.85, 0.22]} position={[roomCx + 0.5, 1.4, roomCz - 6.4]} material={obsidianFluted} />
      {[-7.2, -4.4, -1.6, 1.2, 4.0, 6.8, 9.2].map((rx, i) => (
        <B
          key={i}
          args={[0.045, 2.8, 0.05]}
          position={[roomCx + rx, 1.4, roomCz - 6.27]}
          material={champagneGold}
          castShadow={false}
        />
      ))}
      <B args={[17.8, 0.035, 0.04]} position={[roomCx + 0.5, 2.74, roomCz - 6.26]} material={neonGold} castShadow={false} />

      {/* Partial East Architectural Cutaway Wall */}
      <B args={[0.18, 2.85, 8.2]} position={[roomCx + 10.5, 1.4, roomCz - 2.1]} material={obsidianMatte} />
      <B args={[0.04, 2.85, 0.05]} position={[roomCx + 10.39, 1.4, roomCz + 1.9]} material={champagneGold} castShadow={false} />

      {/* Back-Bar Floating Smoked-Glass Bottle Display */}
      {[1.32, 1.82, 2.3].map((sy, rowIdx) => (
        <group key={sy}>
          <B args={[7.8, 0.035, 0.32]} position={[roomCx + 2.5, sy, roomCz - 6.12]} material={smokedGlass} castShadow={false} />
          <B args={[7.7, 0.025, 0.025]} position={[roomCx + 2.5, sy + 0.02, roomCz - 6.25]} material={neonGold} castShadow={false} />
          {Array.from({ length: 10 }, (_, i) => {
            const bh = 0.22 + (i % 3) * 0.04;
            return (
              <group key={i} position={[roomCx - 0.8 + i * 0.72, sy + bh / 2 + 0.02, roomCz - 6.12]}>
                <mesh material={bottleMats[(i + rowIdx) % bottleMats.length]} castShadow>
                  <cylinderGeometry args={[0.034, 0.038, bh, 10]} />
                </mesh>
                <mesh position={[0, bh * 0.45, 0]} material={bottleMats[(i + rowIdx) % bottleMats.length]}>
                  <cylinderGeometry args={[0.015, 0.026, bh * 0.28, 8]} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      {/* Hero Centerpiece — Smooth Curved Backlit Fluted Bar Counter */}
      <group position={[barX, 0, barZ]}>
        {/* Main monolithic obsidianFluted counter run */}
        <B args={[9.4, 0.96, 1.04]} position={[-0.25, 0.48, 0]} material={obsidianFluted} />
        {/* Smooth curved corner drum return (CylinderGeometry) */}
        <mesh position={[4.55, 0.48, 0.1]} material={obsidianFluted} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.96, 28]} />
        </mesh>
        {/* East return counter */}
        <B args={[1.04, 0.96, 2.75]} position={[4.65, 0.48, 1.65]} material={obsidianFluted} />

        {/* Thick overhanging obsidianMarble waterfall countertop + curved drum cap */}
        <B args={[9.65, 0.075, 1.24]} position={[-0.25, 0.995, 0.03]} material={obsidianMarble} />
        <mesh position={[4.55, 0.995, 0.1]} material={obsidianMarble} castShadow receiveShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.075, 32]} />
        </mesh>
        <B args={[1.24, 0.075, 2.95]} position={[4.65, 0.995, 1.68]} material={obsidianMarble} />

        {/* Champagne gold countertop nose trim */}
        <B args={[9.5, 0.025, 0.025]} position={[-0.25, 1.02, 0.65]} material={champagneGold} castShadow={false} />
        <B args={[0.025, 0.025, 2.85]} position={[5.27, 1.02, 1.72]} material={champagneGold} castShadow={false} />

        {/* Continuous recessed neonGold under-bar & toe-kick amber cove glow */}
        <B args={[9.3, 0.03, 0.04]} position={[-0.25, 0.92, 0.54]} material={neonGold} castShadow={false} />
        <B args={[9.3, 0.03, 0.04]} position={[-0.25, 0.06, 0.54]} material={neonGold} castShadow={false} />
        <B args={[0.04, 0.03, 2.7]} position={[5.19, 0.92, 1.65]} material={neonGold} castShadow={false} />
        <B args={[0.04, 0.03, 2.7]} position={[5.19, 0.06, 1.65]} material={neonGold} castShadow={false} />
        {/* Curved corner amber glow rings */}
        <mesh position={[4.55, 0.92, 0.1]} rotation={[Math.PI / 2, 0, 0]} material={neonGold}>
          <torusGeometry args={[0.63, 0.015, 8, 28]} />
        </mesh>
        <mesh position={[4.55, 0.06, 0.1]} rotation={[Math.PI / 2, 0, 0]} material={neonGold}>
          <torusGeometry args={[0.63, 0.015, 8, 28]} />
        </mesh>

        {/* Brushed champagneGold tubular footrail */}
        <mesh position={[-0.25, 0.22, 0.72]} rotation={[0, 0, Math.PI / 2]} material={champagneGold}>
          <cylinderGeometry args={[0.018, 0.018, 9.2, 12]} />
        </mesh>
        {[-4.2, -1.6, 1.0, 3.6].map((fx) => (
          <mesh key={fx} position={[fx, 0.11, 0.72]} material={champagneGold}>
            <cylinderGeometry args={[0.014, 0.014, 0.22, 8]} />
          </mesh>
        ))}

        {/* Hero Prop: Sculpted Dual-Group Milan Espresso Machine */}
        <MilanEspressoMachine position={[-1.4, 1.03, -0.05]} />

        {/* Sleek companion grinder + POS tablet */}
        <group position={[-0.35, 1.03, -0.06]}>
          <mesh position={[0, 0.16, 0]} material={obsidianMatte} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 0.32, 14]} />
          </mesh>
          <mesh position={[0, 0.38, 0]} material={smokedGlass}>
            <cylinderGeometry args={[0.11, 0.04, 0.18, 14]} />
          </mesh>
        </group>
        <group position={[2.8, 1.05, 0.05]}>
          <B args={[0.34, 0.03, 0.26]} position={[0, 0.015, 0]} material={obsidianMatte} />
          <B args={[0.32, 0.24, 0.02]} position={[0, 0.18, -0.06]} rotation={[-0.2, 0, 0]} material={darkMetal} />
          <B args={[0.28, 0.19, 0.01]} position={[0, 0.18, -0.048]} rotation={[-0.2, 0, 0]} material={neonGold} castShadow={false} />
        </group>
      </group>

      {/* 6 Warm Amber Frosted-Glass Pendant Globes over the Bar */}
      {[-3.6, -2.2, -0.8, 0.6, 2.0, 3.4].map((px) => (
        <PendantGlobe key={`bp-${px}`} position={[barX + px, 2.82, barZ + 0.18]} drop={0.68} />
      ))}

      {/* 6 Architectural Bar Stools */}
      {[-3.6, -2.2, -0.8, 0.6, 2.0, 3.4].map((sx) => (
        <DesignerBarStool key={sx} position={[barX + sx, 0, barZ + 1.18]} />
      ))}

      {/* Glowing Vertical Menu Monolith near West Entrance */}
      <MenuMonolith position={[roomCx - 7.35, 0, roomCz - 2.3]} />

      {/* 3 Circular ObsidianMarble Milanese Cocktail Tables + Pendant Globes + Curved-Back Bistro Chairs */}
      {(
        [
          [roomCx - 2.4, roomCz + 1.6, velvetCobalt],
          [roomCx + 0.3, roomCz + 2.8, velvetPlum],
          [roomCx + 2.8, roomCz + 1.4, velvetCobalt],
        ] as const
      ).map(([tx, tz, chairFabric], idx) => (
        <group key={idx}>
          <CocktailTable position={[tx, 0, tz]} />
          <PendantGlobe position={[tx, 2.82, tz]} drop={0.78} />
          <BistroChair position={[tx - 0.82, 0, tz]} rotationY={Math.PI / 2} fabric={chairFabric} />
          <BistroChair position={[tx + 0.82, 0, tz]} rotationY={-Math.PI / 2} fabric={chairFabric} />
          <BistroChair position={[tx, 0, tz - 0.82]} rotationY={0} fabric={idx === 1 ? velvetCobalt : velvetPlum} />
        </group>
      ))}

      {/* Minimalist Architectural Corner Planters */}
      {(
        [
          [roomCx - 8.4, roomCz - 5.4],
          [roomCx + 8.8, roomCz - 5.4],
        ] as const
      ).map(([px, pz], i) => (
        <group key={i} position={[px, 0, pz]}>
          <mesh position={[0, 0.28, 0]} material={obsidianFluted} castShadow>
            <cylinderGeometry args={[0.28, 0.24, 0.56, 16]} />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
            <torusGeometry args={[0.28, 0.015, 8, 20]} />
          </mesh>
          <mesh position={[0, 0.86, 0]} material={foliageAtelier} castShadow>
            <sphereGeometry args={[0.3, 14, 14]} />
          </mesh>
          <mesh position={[0.14, 1.06, -0.06]} material={foliageAtelier} castShadow>
            <sphereGeometry args={[0.18, 12, 12]} />
          </mesh>
        </group>
      ))}

      {/* Subtle architectural ceiling wash */}
      <B
        args={[14, 0.035, 8]}
        position={[roomCx, 2.84, roomCz - 0.8]}
        material={softWarmWash}
        castShadow={false}
      />

      {/* Floor label */}
      <Text
        position={[roomCx + 8, 2.55, roomCz + 5]}
        fontSize={0.24}
        color="#FFD166"
        anchorX="center"
        letterSpacing={0.12}
        outlineWidth={0.01}
        outlineColor="#070810"
      >
        FLOOR 0 · CANDLE CAFÉ
      </Text>
    </group>
  );
}
