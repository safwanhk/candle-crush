"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import type { Material } from "three";
import { BUILDING } from "@/data/venues";
import { EscalatorBank } from "@/components/villa/villa3d/EscalatorBank";
import { ElevatorShaft } from "@/components/villa/villa3d/ElevatorShaft";
import { BoxingGym } from "@/components/villa/villa3d/BoxingGym";
import { CoffeeShop } from "@/components/villa/villa3d/CoffeeShop";
import { Floor3Open } from "@/components/villa/villa3d/OpenFloors";
import {
  champagneGold,
  darkMetal,
  neonCobalt,
  neonGold,
  neonMat,
  neonPeriwinkle,
  neonViolet,
  obsidianFluted,
  obsidianMatte,
  smokedGlass,
  titaniumTrim,
} from "@/components/villa/villa3d/materials";

const { floorH, loungeFloor, x0, x1, z0, z1, cx, cz, width, depth } = BUILDING;

const FLOOR_META = [
  { num: "00", label: "CAFÉ", accent: "#FFD166" },
  { num: "01", label: "GYM", accent: "#14F195" },
  { num: "02", label: "VILLA", accent: "#3c3cfa" },
  { num: "03", label: "SKY", accent: "#9945FF" },
] as const;

const SLAB_W = width + 1.8;
const SLAB_D = depth + 1.8;
const SLAB_H = 0.24;
const BALCONY_EXT = 1.35;

const TOTAL_H = floorH * 4 + 0.9;
const PYLON_Y = (-0.3 + (floorH * 4 + 0.6)) / 2;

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
  material: Material;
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

/** Architectural floor slab with champagne-gold fascia, cantilevered dark-glass balcony, and under-slab cove glow */
function FloorSlab({
  index,
  y,
  accent,
}: {
  index: number;
  y: number;
  accent: string;
}) {
  const coveMat = useMemo(() => neonMat(accent, 1.75), [accent]);

  const southStanchions = useMemo(() => {
    const startX = x0 - 0.6;
    const endX = x1 + BALCONY_EXT;
    const pts: number[] = [];
    for (let x = startX; x <= endX + 0.01; x += 6.5) {
      pts.push(Math.min(x, endX));
    }
    if (pts[pts.length - 1] < endX - 1.2) pts.push(endX);
    return pts;
  }, []);

  const eastStanchions = useMemo(() => {
    const startZ = z0 - 0.6;
    const endZ = z1 + BALCONY_EXT;
    const pts: number[] = [];
    for (let z = startZ; z <= endZ + 0.01; z += 6.5) {
      pts.push(Math.min(z, endZ));
    }
    if (pts[pts.length - 1] < endZ - 1.2) pts.push(endZ);
    return pts;
  }, []);

  const slabY = y - SLAB_H / 2;
  const trimY = y - 0.025;
  const coveY = y - SLAB_H - 0.025;

  const southRailZ = z1 + BALCONY_EXT;
  const eastRailX = x1 + BALCONY_EXT;
  const southSpan = eastRailX - (x0 - 0.6);
  const southCenterX = (x0 - 0.6 + eastRailX) / 2;
  const eastSpan = southRailZ - (z0 - 0.6);
  const eastCenterZ = (z0 - 0.6 + southRailZ) / 2;

  return (
    <group name={`floor-slab-${index}`}>
      {/* Primary thick obsidian architectural slab */}
      <Box
        args={[SLAB_W, SLAB_H, SLAB_D]}
        position={[cx, slabY, cz]}
        material={obsidianMatte}
      />

      {/* Hairline champagne-gold fascia trim wrapping all 4 slab edges */}
      <Box
        args={[SLAB_W + 0.08, 0.045, 0.05]}
        position={[cx, trimY, z0 - 0.9 - 0.01]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[SLAB_W + 0.08, 0.045, 0.05]}
        position={[cx, trimY, z1 + 0.9 + 0.01]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.05, 0.045, SLAB_D + 0.08]}
        position={[x0 - 0.9 - 0.01, trimY, cz]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.05, 0.045, SLAB_D + 0.08]}
        position={[x1 + 0.9 + 0.01, trimY, cz]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Cantilevered viewing balcony deck extensions (south & east + SE corner) */}
      <Box
        args={[southSpan, 0.16, BALCONY_EXT - 0.35]}
        position={[southCenterX, y - 0.09, z1 + 0.9 + (BALCONY_EXT - 0.9) / 2]}
        material={obsidianMatte}
      />
      <Box
        args={[BALCONY_EXT - 0.35, 0.16, eastSpan]}
        position={[x1 + 0.9 + (BALCONY_EXT - 0.9) / 2, y - 0.09, eastCenterZ]}
        material={obsidianMatte}
      />

      {/* Outer balcony champagne-gold nosing */}
      <Box
        args={[southSpan + 0.06, 0.045, 0.045]}
        position={[southCenterX, y - 0.02, southRailZ + 0.02]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.045, 0.045, eastSpan + 0.06]}
        position={[eastRailX + 0.02, y - 0.02, eastCenterZ]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Smoked-glass balustrade panels (south & east, h = 0.92) */}
      <mesh
        position={[southCenterX, y + 0.48, southRailZ]}
        material={smokedGlass}
      >
        <boxGeometry args={[southSpan, 0.92, 0.035]} />
      </mesh>
      <mesh
        position={[eastRailX, y + 0.48, eastCenterZ]}
        material={smokedGlass}
      >
        <boxGeometry args={[0.035, 0.92, eastSpan]} />
      </mesh>

      {/* Brushed champagne-gold top handrails */}
      <Box
        args={[southSpan + 0.08, 0.045, 0.07]}
        position={[southCenterX, y + 0.96, southRailZ]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.07, 0.045, eastSpan + 0.08]}
        position={[eastRailX, y + 0.96, eastCenterZ]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Titanium stanchions every 6.5 units */}
      {southStanchions.map((sx, idx) => (
        <Box
          key={`st-s-${idx}`}
          args={[0.055, 0.96, 0.055]}
          position={[sx, y + 0.48, southRailZ]}
          material={titaniumTrim}
          castShadow={false}
        />
      ))}
      {eastStanchions.map((sz, idx) => (
        <Box
          key={`st-e-${idx}`}
          args={[0.055, 0.96, 0.055]}
          position={[eastRailX, y + 0.48, sz]}
          material={titaniumTrim}
          castShadow={false}
        />
      ))}

      {/* Under-slab architectural cove glow tucked beneath south & east overhangs */}
      <Box
        args={[southSpan - 0.4, 0.038, 0.06]}
        position={[southCenterX, coveY, z1 + 0.85]}
        material={coveMat}
        castShadow={false}
        receiveShadow={false}
      />
      <Box
        args={[0.06, 0.038, eastSpan - 0.4]}
        position={[x1 + 0.85, coveY, eastCenterZ]}
        material={coveMat}
        castShadow={false}
        receiveShadow={false}
      />

      {/* Glowing exterior corner balcony accent pods (chamfered champagneGold fairings + vertical neonPeriwinkle uplight blades) */}
      {(
        [
          { x: eastRailX + 0.02, z: southRailZ + 0.02, ry: Math.PI / 4 },
          { x: x0 - 0.62, z: southRailZ + 0.02, ry: -Math.PI / 4 },
          { x: eastRailX + 0.02, z: z0 - 0.62, ry: -Math.PI / 4 },
        ] as const
      ).map((pod, pIdx) => (
        <group
          key={`corner-pod-${pIdx}`}
          position={[pod.x, y, pod.z]}
          rotation={[0, pod.ry, 0]}
        >
          {/* Chamfered obsidian fairing body */}
          <Box
            args={[0.32, 0.28, 0.22]}
            position={[0, -0.06, 0]}
            material={obsidianMatte}
            castShadow={false}
          />
          {/* Champagne-gold beveled corner fairing collar */}
          <Box
            args={[0.36, 0.055, 0.26]}
            position={[0, 0.07, 0]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.34, 0.045, 0.24]}
            position={[0, -0.19, 0]}
            material={champagneGold}
            castShadow={false}
          />
          {/* Subtle vertical neonPeriwinkle corner uplight blade */}
          <Box
            args={[0.042, 0.56, 0.048]}
            position={[0, 0.22, 0.105]}
            material={neonPeriwinkle}
            castShadow={false}
            receiveShadow={false}
          />
        </group>
      ))}
    </group>
  );
}

/** Sculpted open-perimeter rooftop cornice rim, cantilevered halo crown, twin sky-spires, and monumental CASTORIA crown sign */
function RooftopCornice() {
  const y = floorH * 4;
  const beamW = 0.72;
  const beamH = 0.28;
  const outerW = SLAB_W + 0.9;
  const outerD = SLAB_D + 0.9;
  const spireH = 3.6;

  // Local emissive beacon materials for smooth 60fps pulsing without mutating shared cache
  const nwBeaconMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#14F195",
        emissive: "#14F195",
        emissiveIntensity: 2.5,
        roughness: 0.15,
        metalness: 0.1,
        toneMapped: false,
      }),
    [],
  );
  const neBeaconMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#3c3cfa",
        emissive: "#3c3cfa",
        emissiveIntensity: 2.6,
        roughness: 0.15,
        metalness: 0.1,
        toneMapped: false,
      }),
    [],
  );

  const nwOrbRef = useRef<THREE.Mesh>(null);
  const neOrbRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pulseA = 0.5 + 0.5 * Math.sin(t * 2.4);
    const pulseB = 0.5 + 0.5 * Math.sin(t * 2.4 + Math.PI * 0.65);
    nwBeaconMat.emissiveIntensity = 1.9 + pulseA * 1.8;
    neBeaconMat.emissiveIntensity = 2.0 + pulseB * 1.9;
    if (nwOrbRef.current) {
      const s = 0.94 + pulseA * 0.16;
      nwOrbRef.current.scale.setScalar(s);
    }
    if (neOrbRef.current) {
      const s = 0.94 + pulseB * 0.16;
      neOrbRef.current.scale.setScalar(s);
    }
  });

  const northRibs = useMemo(() => {
    const pts: number[] = [];
    for (let x = x0 - 0.5; x <= x1 + 0.51; x += 6.4) pts.push(x);
    return pts;
  }, []);

  const westRibs = useMemo(() => {
    const pts: number[] = [];
    for (let z = z0 - 0.5; z <= z1 + 0.51; z += 5.8) pts.push(z);
    return pts;
  }, []);

  const spires = [
    {
      key: "nw",
      x: x0 - 0.65,
      z: z0 - 0.65,
      beaconMat: nwBeaconMat,
      orbRef: nwOrbRef,
      collarGlow: neonGold,
    },
    {
      key: "ne",
      x: x1 + 0.65,
      z: z0 - 0.65,
      beaconMat: neBeaconMat,
      orbRef: neOrbRef,
      collarGlow: neonCobalt,
    },
  ] as const;

  return (
    <group name="rooftop-cornice">
      {/* North, South, West, East sculpted cornice beams */}
      <Box
        args={[outerW, beamH, beamW]}
        position={[cx, y, z0 - 0.95]}
        material={obsidianMatte}
      />
      <Box
        args={[outerW, beamH, beamW]}
        position={[cx, y, z1 + 0.95]}
        material={obsidianMatte}
      />
      <Box
        args={[beamW, beamH, outerD]}
        position={[x0 - 0.95, y, cz]}
        material={obsidianMatte}
      />
      <Box
        args={[beamW, beamH, outerD]}
        position={[x1 + 0.95, y, cz]}
        material={obsidianMatte}
      />

      {/* Champagne-gold hairline crown fascia */}
      <Box
        args={[outerW + 0.08, 0.045, 0.05]}
        position={[cx, y + beamH / 2 - 0.02, z0 - 0.95 - beamW / 2]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[outerW + 0.08, 0.045, 0.05]}
        position={[cx, y + beamH / 2 - 0.02, z1 + 0.95 + beamW / 2]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.05, 0.045, outerD + 0.08]}
        position={[x0 - 0.95 - beamW / 2, y + beamH / 2 - 0.02, cz]}
        material={champagneGold}
        castShadow={false}
      />
      <Box
        args={[0.05, 0.045, outerD + 0.08]}
        position={[x1 + 0.95 + beamW / 2, y + beamH / 2 - 0.02, cz]}
        material={champagneGold}
        castShadow={false}
      />

      {/* Subtle cobalt/violet under-cornice architectural accent */}
      <Box
        args={[outerW - 1.2, 0.035, 0.05]}
        position={[cx, y - beamH / 2 - 0.02, z1 + 0.95]}
        material={neonViolet}
        castShadow={false}
        receiveShadow={false}
      />
      <Box
        args={[0.05, 0.035, outerD - 1.2]}
        position={[x1 + 0.95, y - beamH / 2 - 0.02, cz]}
        material={neonCobalt}
        castShadow={false}
        receiveShadow={false}
      />

      {/* Cantilevered Architectural Halo Crown framing North & West rooflines */}
      <group name="sky-halo-crown">
        {/* North cantilevered beveled wing blade */}
        <group position={[cx, y + 0.88, z0 - 1.38]} rotation={[0.26, 0, 0]}>
          <Box
            args={[outerW + 1.4, 0.22, 1.35]}
            material={obsidianMatte}
          />
          {/* Leading & trailing champagne-gold blade trim */}
          <Box
            args={[outerW + 1.48, 0.055, 0.075]}
            position={[0, 0.1, -0.68]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[outerW + 1.44, 0.045, 0.065]}
            position={[0, -0.09, 0.67]}
            material={champagneGold}
            castShadow={false}
          />
          {/* Recessed cobalt sky-rim light strip */}
          <Box
            args={[outerW + 0.8, 0.045, 0.085]}
            position={[0, -0.125, -0.24]}
            material={neonCobalt}
            castShadow={false}
            receiveShadow={false}
          />
        </group>

        {/* West cantilevered beveled wing blade */}
        <group position={[x0 - 1.38, y + 0.88, cz]} rotation={[0, 0, -0.26]}>
          <Box
            args={[1.35, 0.22, outerD + 1.4]}
            material={obsidianMatte}
          />
          {/* Leading & trailing champagne-gold blade trim */}
          <Box
            args={[0.075, 0.055, outerD + 1.48]}
            position={[-0.68, 0.1, 0]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.065, 0.045, outerD + 1.44]}
            position={[0.67, -0.09, 0]}
            material={champagneGold}
            castShadow={false}
          />
          {/* Recessed violet sky-rim light strip */}
          <Box
            args={[0.085, 0.045, outerD + 0.8]}
            position={[-0.24, -0.125, 0]}
            material={neonViolet}
            castShadow={false}
            receiveShadow={false}
          />
        </group>

        {/* Titanium structural ribs tying halo wing blades down to cornice */}
        {northRibs.map((rx, idx) => (
          <Box
            key={`halo-n-rib-${idx}`}
            args={[0.12, 0.78, 0.34]}
            position={[rx, y + 0.44, z0 - 1.08]}
            rotation={[0.24, 0, 0]}
            material={titaniumTrim}
            castShadow={false}
          />
        ))}
        {westRibs.map((rz, idx) => (
          <Box
            key={`halo-w-rib-${idx}`}
            args={[0.34, 0.78, 0.12]}
            position={[x0 - 1.08, y + 0.44, rz]}
            rotation={[0, 0, -0.24]}
            material={titaniumTrim}
            castShadow={false}
          />
        ))}
      </group>

      {/* Twin Tapered Titanium & Obsidian Sky-Spires (+3.6 units above roofline at NW & NE) */}
      <group name="twin-sky-spires">
        {spires.map((sp) => (
          <group key={`spire-${sp.key}`} position={[sp.x, y + 0.16, sp.z]}>
            {/* Stepped obsidian & dark-metal octagonal pedestal */}
            <mesh position={[0, 0.22, 0]} material={obsidianMatte} castShadow>
              <cylinderGeometry args={[0.32, 0.44, 0.44, 8]} />
            </mesh>
            <mesh position={[0, 0.48, 0]} material={champagneGold}>
              <cylinderGeometry args={[0.35, 0.35, 0.06, 8]} />
            </mesh>
            {/* Lower tapered obsidian shaft */}
            <mesh position={[0, 1.32, 0]} material={darkMetal} castShadow>
              <cylinderGeometry args={[0.14, 0.28, 1.65, 8]} />
            </mesh>
            {/* Upper slender tapered titanium spire needle */}
            <mesh position={[0, 2.74, 0]} material={titaniumTrim} castShadow>
              <cylinderGeometry args={[0.032, 0.13, 1.48, 8]} />
            </mesh>
            {/* 4 vertical champagne-gold aerodynamic fins */}
            {[0, Math.PI / 2].map((rotY, fIdx) => (
              <Box
                key={`spire-fin-${fIdx}`}
                args={[0.42, 1.45, 0.04]}
                position={[0, 1.12, 0]}
                rotation={[0, rotY, 0]}
                material={champagneGold}
                castShadow={false}
              />
            ))}
            {/* 2 glowing champagne-gold structural collars */}
            {[1.45, 2.48].map((cy, cIdx) => {
              const r = cIdx === 0 ? 0.24 : 0.16;
              return (
                <group key={`collar-${cIdx}`} position={[0, cy, 0]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={champagneGold}>
                    <torusGeometry args={[r, 0.032, 8, 24]} />
                  </mesh>
                  <mesh
                    position={[0, 0.045, 0]}
                    rotation={[Math.PI / 2, 0, 0]}
                    material={sp.collarGlow}
                  >
                    <torusGeometry args={[r + 0.012, 0.016, 6, 24]} />
                  </mesh>
                </group>
              );
            })}
            {/* Pulsing aviation beacon orb at tip (+3.6 above roofline) */}
            <mesh
              ref={sp.orbRef}
              position={[0, spireH - 0.16, 0]}
              material={sp.beaconMat}
            >
              <sphereGeometry args={[0.135, 16, 12]} />
            </mesh>
            <mesh
              position={[0, spireH - 0.16, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={champagneGold}
            >
              <torusGeometry args={[0.22, 0.018, 8, 24]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Monumental Backlit Crown Signage: sculpted CASTORIA monolith on north rooftop */}
      <group position={[cx, y + 0.52, z0 - 0.65]} name="castoria-crown-monolith">
        {/* Wider chamfered obsidianFluted backing fin */}
        <Box
          args={[13.8, 1.62, 0.28]}
          position={[0, 0.52, 0]}
          material={obsidianFluted}
        />
        {/* Sculpted chamfered side monolith wings */}
        <Box
          args={[0.58, 1.44, 0.34]}
          position={[-7.12, 0.52, -0.02]}
          rotation={[0, 0.24, 0]}
          material={obsidianMatte}
        />
        <Box
          args={[0.58, 1.44, 0.34]}
          position={[7.12, 0.52, -0.02]}
          rotation={[0, -0.24, 0]}
          material={obsidianMatte}
        />
        {/* Crisp champagne-gold top & bottom trim rails */}
        <Box
          args={[14.7, 0.065, 0.34]}
          position={[0, 1.35, 0]}
          material={champagneGold}
          castShadow={false}
        />
        <Box
          args={[14.7, 0.065, 0.34]}
          position={[0, -0.31, 0]}
          material={champagneGold}
          castShadow={false}
        />
        {/* Titanium stepped reveal channels */}
        <Box
          args={[14.1, 0.04, 0.3]}
          position={[0, 1.24, 0.02]}
          material={titaniumTrim}
          castShadow={false}
        />
        <Box
          args={[14.1, 0.04, 0.3]}
          position={[0, -0.2, 0.02]}
          material={titaniumTrim}
          castShadow={false}
        />
        {/* Flanking vertical neonCobalt accent bars */}
        <Box
          args={[0.08, 1.32, 0.075]}
          position={[-6.48, 0.52, 0.16]}
          material={neonCobalt}
          castShadow={false}
          receiveShadow={false}
        />
        <Box
          args={[0.08, 1.32, 0.075]}
          position={[6.48, 0.52, 0.16]}
          material={neonCobalt}
          castShadow={false}
          receiveShadow={false}
        />
        {/* Cobalt neon underline & subtle upper halo bar */}
        <Box
          args={[11.4, 0.065, 0.065]}
          position={[0, -0.08, 0.16]}
          material={neonCobalt}
          castShadow={false}
          receiveShadow={false}
        />
        <Box
          args={[11.4, 0.04, 0.055]}
          position={[0, 1.13, 0.16]}
          material={neonCobalt}
          castShadow={false}
          receiveShadow={false}
        />
        <Text
          position={[0, 0.54, 0.18]}
          fontSize={0.94}
          letterSpacing={0.32}
          color="#f6ead0"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.018}
          outlineColor="#3c3cfa"
        >
          CASTORIA
        </Text>
      </group>
    </group>
  );
}

/** 4 corner structural megacolumns with continuous vertical neon fins + 2 north-wall pilasters */
function StructuralExoskeleton() {
  const corners = [
    { x: x0 - 0.65, z: z0 - 0.65, finMat: neonViolet, finX: -0.29, finZ: -0.29 },
    { x: x1 + 0.65, z: z0 - 0.65, finMat: neonCobalt, finX: 0.29, finZ: -0.29 },
    { x: x0 - 0.65, z: z1 + 0.65, finMat: neonViolet, finX: -0.29, finZ: 0.29 },
    { x: x1 + 0.65, z: z1 + 0.65, finMat: neonCobalt, finX: 0.29, finZ: 0.29 },
  ] as const;

  const pilasters = [cx - 9.5, cx + 9.5] as const;

  return (
    <group name="structural-exoskeleton">
      {corners.map((c, idx) => (
        <group key={`megacolumn-${idx}`} position={[c.x, PYLON_Y, c.z]}>
          {/* Dark titanium structural pylon core */}
          <Box
            args={[0.52, TOTAL_H, 0.52]}
            material={darkMetal}
          />
          {/* Brushed titanium architectural flanges */}
          <Box
            args={[0.58, TOTAL_H - 0.2, 0.14]}
            material={titaniumTrim}
            castShadow={false}
          />
          <Box
            args={[0.14, TOTAL_H - 0.2, 0.58]}
            material={titaniumTrim}
            castShadow={false}
          />
          {/* Continuous vertical neon light fin */}
          <Box
            args={[0.06, TOTAL_H, 0.14]}
            position={[c.finX, 0, c.finZ * 0.45]}
            material={c.finMat}
            castShadow={false}
            receiveShadow={false}
          />
          {/* Crown cap */}
          <Box
            args={[0.64, 0.1, 0.64]}
            position={[0, TOTAL_H / 2 + 0.05, 0]}
            material={champagneGold}
            castShadow={false}
          />
        </group>
      ))}

      {/* 2 intermediate north-wall pilasters with champagne-gold reveal strips */}
      {pilasters.map((px, idx) => (
        <group
          key={`north-pilaster-${idx}`}
          position={[px, PYLON_Y, z0 - 0.65]}
        >
          <Box args={[0.42, TOTAL_H - 0.2, 0.36]} material={darkMetal} />
          <Box
            args={[0.045, TOTAL_H - 0.4, 0.04]}
            position={[0, 0, -0.19]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.045, TOTAL_H - 0.4, 0.04]}
            position={[0, 0, 0.19]}
            material={champagneGold}
            castShadow={false}
          />
        </group>
      ))}

      {/* Central west-wall pilaster anchoring the west exo-bracing bays */}
      <group position={[x0 - 0.65, PYLON_Y, cz]}>
        <Box args={[0.36, TOTAL_H - 0.2, 0.42]} material={darkMetal} />
        <Box
          args={[0.04, TOTAL_H - 0.4, 0.045]}
          position={[-0.19, 0, 0]}
          material={champagneGold}
          castShadow={false}
        />
        <Box
          args={[0.04, TOTAL_H - 0.4, 0.045]}
          position={[0.19, 0, 0]}
          material={champagneGold}
          castShadow={false}
        />
      </group>
    </group>
  );
}

/**
 * Diagonal architectural X-truss exo-bracing & vertical smoked-glass louver fins
 * strictly along the closed North (z0) & West (x0) facades so South/East cutaway stays open.
 */
function FacadeExoBracing() {
  const tierH = floorH * 2;
  const tiers = [floorH, floorH * 3] as const;

  const northBays = useMemo(() => {
    const edges = [x0 - 0.65, cx - 9.5, cx + 9.5, x1 + 0.65];
    return [0, 1, 2].map((i) => {
      const span = edges[i + 1] - edges[i] - 0.55;
      const center = (edges[i] + edges[i + 1]) / 2;
      const diagLen = Math.hypot(span, tierH - 0.32);
      const angle = Math.atan2(tierH - 0.32, span);
      return { center, diagLen, angle };
    });
  }, [tierH]);

  const westBays = useMemo(() => {
    const edges = [z0 - 0.65, cz, z1 + 0.65];
    return [0, 1].map((i) => {
      const span = edges[i + 1] - edges[i] - 0.55;
      const center = (edges[i] + edges[i + 1]) / 2;
      const diagLen = Math.hypot(span, tierH - 0.32);
      const angle = Math.atan2(tierH - 0.32, span);
      return { center, diagLen, angle };
    });
  }, [tierH]);

  // Vertical smoked-glass architectural louver fins (north & west exterior)
  const northFins = useMemo(() => {
    const pts: number[] = [];
    for (let x = x0 + 1.4; x <= x1 - 1.3; x += 3.6) {
      if (Math.abs(x - (cx - 9.5)) < 1.1 || Math.abs(x - (cx + 9.5)) < 1.1) {
        continue;
      }
      pts.push(x);
    }
    return pts;
  }, []);

  const westFins = useMemo(() => {
    const pts: number[] = [];
    for (let z = z0 + 1.6; z <= z1 - 1.5; z += 3.4) {
      if (Math.abs(z - cz) < 1.0) continue;
      pts.push(z);
    }
    return pts;
  }, []);

  const finH = floorH * 4 - 0.25;
  const finY = floorH * 2;
  const northZ = z0 - 0.88;
  const westX = x0 - 0.88;

  return (
    <group name="facade-exo-bracing">
      {/* North facade X-truss cross-bracing */}
      {tiers.map((ty, tIdx) =>
        northBays.map((bay, bIdx) => (
          <group key={`n-truss-${tIdx}-${bIdx}`} position={[bay.center, ty, northZ]}>
            {/* Ascending diagonal strut (dark titanium + flush champagne-gold outer face) */}
            <group rotation={[0, 0, bay.angle]}>
              <Box
                args={[bay.diagLen, 0.2, 0.16]}
                material={darkMetal}
                castShadow={false}
              />
              <Box
                args={[bay.diagLen - 0.1, 0.055, 0.04]}
                position={[0, 0, -0.095]}
                material={champagneGold}
                castShadow={false}
              />
            </group>
            {/* Descending diagonal strut */}
            <group rotation={[0, 0, -bay.angle]}>
              <Box
                args={[bay.diagLen, 0.2, 0.16]}
                material={darkMetal}
                castShadow={false}
              />
              <Box
                args={[bay.diagLen - 0.1, 0.055, 0.04]}
                position={[0, 0, -0.095]}
                material={champagneGold}
                castShadow={false}
              />
            </group>
            {/* Central gusset node */}
            <Box
              args={[0.42, 0.42, 0.22]}
              rotation={[0, 0, Math.PI / 4]}
              material={titaniumTrim}
              castShadow={false}
            />
            <Box
              args={[0.24, 0.24, 0.25]}
              rotation={[0, 0, Math.PI / 4]}
              material={champagneGold}
              castShadow={false}
            />
          </group>
        )),
      )}

      {/* West facade X-truss cross-bracing */}
      {tiers.map((ty, tIdx) =>
        westBays.map((bay, bIdx) => (
          <group key={`w-truss-${tIdx}-${bIdx}`} position={[westX, ty, bay.center]}>
            {/* Ascending diagonal strut */}
            <group rotation={[bay.angle, 0, 0]}>
              <Box
                args={[0.16, 0.2, bay.diagLen]}
                material={darkMetal}
                castShadow={false}
              />
              <Box
                args={[0.04, 0.055, bay.diagLen - 0.1]}
                position={[-0.095, 0, 0]}
                material={champagneGold}
                castShadow={false}
              />
            </group>
            {/* Descending diagonal strut */}
            <group rotation={[-bay.angle, 0, 0]}>
              <Box
                args={[0.16, 0.2, bay.diagLen]}
                material={darkMetal}
                castShadow={false}
              />
              <Box
                args={[0.04, 0.055, bay.diagLen - 0.1]}
                position={[-0.095, 0, 0]}
                material={champagneGold}
                castShadow={false}
              />
            </group>
            {/* Central gusset node */}
            <Box
              args={[0.22, 0.42, 0.42]}
              rotation={[Math.PI / 4, 0, 0]}
              material={titaniumTrim}
              castShadow={false}
            />
            <Box
              args={[0.25, 0.24, 0.24]}
              rotation={[Math.PI / 4, 0, 0]}
              material={champagneGold}
              castShadow={false}
            />
          </group>
        )),
      )}

      {/* Vertical smoked-glass architectural louver fins with neonCobalt edge strips (North) */}
      {northFins.map((fx, idx) => (
        <group key={`n-fin-${idx}`} position={[fx, finY, northZ - 0.34]}>
          <mesh material={smokedGlass}>
            <boxGeometry args={[0.05, finH, 0.62]} />
          </mesh>
          <Box
            args={[0.028, finH, 0.032]}
            position={[0, 0, -0.32]}
            material={neonCobalt}
            castShadow={false}
            receiveShadow={false}
          />
        </group>
      ))}

      {/* Vertical smoked-glass architectural louver fins with neonViolet edge strips (West) */}
      {westFins.map((fz, idx) => (
        <group key={`w-fin-${idx}`} position={[westX - 0.34, finY, fz]}>
          <mesh material={smokedGlass}>
            <boxGeometry args={[0.62, finH, 0.05]} />
          </mesh>
          <Box
            args={[0.032, finH, 0.028]}
            position={[-0.32, 0, 0]}
            material={neonViolet}
            castShadow={false}
            receiveShadow={false}
          />
        </group>
      ))}
    </group>
  );
}

/** Illuminated clickable architectural floor totems mounted to the SE corner pylon */
function FloorTotems() {
  const statusMats = useMemo(
    () => FLOOR_META.map((m) => neonMat(m.accent, 2.2)),
    [],
  );

  return (
    <group name="floor-totems">
      {FLOOR_META.map((meta, i) => (
        <group
          key={`totem-${meta.num}`}
          position={[x1 + 1.05, i * floorH + 1.15, z1 + 1.05]}
          rotation={[0, -Math.PI / 4, 0]}
          onClick={(e) => {
            e.stopPropagation();
            window.dispatchEvent(
              new CustomEvent("cc-enter-building-floor", {
                detail: { floor: i },
              }),
            );
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          {/* Obsidian plaque */}
          <Box
            args={[0.12, 0.85, 1.65]}
            material={obsidianMatte}
            castShadow={false}
          />
          {/* Champagne-gold perimeter frame */}
          <Box
            args={[0.14, 0.04, 1.71]}
            position={[0, 0.425, 0]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.14, 0.04, 1.71]}
            position={[0, -0.425, 0]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.14, 0.89, 0.04]}
            position={[0, 0, -0.835]}
            material={champagneGold}
            castShadow={false}
          />
          <Box
            args={[0.14, 0.89, 0.04]}
            position={[0, 0, 0.835]}
            material={champagneGold}
            castShadow={false}
          />
          {/* Vertical neon status bar */}
          <Box
            args={[0.04, 0.66, 0.075]}
            position={[0.065, 0, -0.66]}
            material={statusMats[i]}
            castShadow={false}
            receiveShadow={false}
          />
          {/* Floor numeral */}
          <Text
            position={[0.072, 0.12, 0.08]}
            rotation={[0, Math.PI / 2, 0]}
            fontSize={0.34}
            letterSpacing={0.08}
            color="#f6efe2"
            anchorX="center"
            anchorY="middle"
          >
            {meta.num}
          </Text>
          {/* Floor subtitle */}
          <Text
            position={[0.072, -0.22, 0.08]}
            rotation={[0, Math.PI / 2, 0]}
            fontSize={0.145}
            letterSpacing={0.2}
            color={meta.accent}
            anchorX="center"
            anchorY="middle"
          >
            {meta.label}
          </Text>
        </group>
      ))}
    </group>
  );
}

export function Building({ children }: { children: ReactNode }) {
  const loungeY = loungeFloor * floorH;

  return (
    <group>
      {/* Invisible walk slabs on other floors, gameplay only */}
      {[0, 1, 3].map((i) => (
        <mesh
          key={`walk-slab-${i}`}
          position={[cx, i * floorH - 0.05, cz]}
          visible={false}
        >
          <boxGeometry args={[width, 0.1, depth]} />
          <meshBasicMaterial />
        </mesh>
      ))}

      {/* Castoria Tower Exoskeleton */}
      {FLOOR_META.map((meta, i) => (
        <FloorSlab
          key={`slab-${meta.num}`}
          index={i}
          y={i * floorH}
          accent={meta.accent}
        />
      ))}
      <RooftopCornice />
      <StructuralExoskeleton />
      <FacadeExoBracing />
      <FloorTotems />

      {/* Floor 0 café + Floor 1 boxing gym + Floor 3 sky lounge */}
      <CoffeeShop />
      <BoxingGym />
      <Floor3Open />

      {/* Floor 2 Singularity lounge */}
      <group position={[0, loungeY, 0]}>{children}</group>

      <ElevatorShaft />

      {/* Cast still hops on the old bank, kept out of the shot */}
      <group visible={false}>
        <EscalatorBank />
      </group>
    </group>
  );
}
