"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { cliffRockTex } from "@/components/villa/villa3d/textures";
import {
  champagneGold,
  darkMetal,
  neonCobalt,
  neonEmerald,
  neonGold,
  neonViolet,
  obsidianMarble,
  obsidianMatte,
  obsidianTerrazzo,
  titaniumTrim,
  velvetEmerald,
  walnutDark,
} from "@/components/villa/villa3d/materials";

/**
 * Sculpted volcanic obsidian basalt floating plinth under the Castoria Tower.
 * Zero lights — crisp emissive mineral fissures and architectural plaza accents.
 */
const TOP_HW = BUILDING.width / 2 + 6.5;
const TOP_HD = BUILDING.depth / 2 + 5.5;
const CLIFF_H = 13.5;
const LAYERS = 16;
const RING_N = 48;

function hash(ix: number, iy: number) {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise2(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return (
    a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
  );
}

function fbm(x: number, y: number) {
  return (
    noise2(x, y) * 0.5 +
    noise2(x * 2.1 + 3.2, y * 2.1) * 0.3 +
    noise2(x * 4.2 + 7.1, y * 4.2) * 0.2
  );
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type RingPt = { x: number; z: number; nx: number; nz: number };

/** Sculpted faceted basalt perimeter outline */
function organicOutline(hw: number, hd: number, n: number): RingPt[] {
  const pts: RingPt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const warp =
      0.86 +
      fbm(ca * 1.9 + 2.1, sa * 1.9) * 0.22 +
      fbm(ca * 4.2, sa * 4.2 + 9) * 0.08;
    const bay = 1 - Math.pow(Math.max(0, Math.cos(a * 3.0 + 0.4)), 8) * 0.06;
    const x = ca * hw * warp * bay;
    const z = sa * hd * warp * bay;
    pts.push({ x, z, nx: ca, nz: sa });
  }
  return pts;
}

function buildBasaltIsland() {
  const ring = organicOutline(TOP_HW, TOP_HD, RING_N);
  const n = ring.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const col = new THREE.Color();
  const deepBasalt = new THREE.Color("#0c0e1a");
  const midBasalt = new THREE.Color("#181c2e");
  const ridgeBasalt = new THREE.Color("#262b44");

  const fissureRingA: THREE.Vector3[] = [];
  const fissureRingB: THREE.Vector3[] = [];

  for (let layer = 0; layer <= LAYERS; layer++) {
    const t = layer / LAYERS;
    const taper =
      1 -
      Math.pow(t, 1.18) * 0.8 +
      Math.sin(t * Math.PI) * 0.04 -
      Math.pow(Math.max(0, t - 0.58), 2) * 0.34;
    const shelf = layer % 5 === 0 ? 0.72 : layer % 5 === 2 ? -0.68 : 0.04;
    const topDamp = layer < 2 ? 0.16 : 1;

    for (let i = 0; i < n; i++) {
      const p = ring[i];
      const nse = fbm(p.x * 0.09 + layer * 0.21, p.z * 0.09);
      const fine = fbm(p.x * 0.44 + 8, p.z * 0.44 + layer * 0.32);
      const ridge = fbm(p.x * 0.17 + i * 0.06, layer * 0.42);
      const disp =
        ((nse - 0.32) * (1.8 + t * 3.1) +
          (fine - 0.5) * 1.15 +
          (ridge - 0.5) * 1.4 +
          shelf) *
        topDamp;

      let y = -0.35 - t * CLIFF_H;
      if (t > 0.65) {
        y -= Math.pow(t - 0.65, 1.38) * (3.2 + nse * 3.8);
      }
      if (layer % 5 === 0 && t > 0.12 && t < 0.72) {
        y += 0.24;
      }

      const px = p.x * taper + p.nx * disp;
      const pz = p.z * taper + p.nz * disp;
      positions.push(px, y, pz);
      uvs.push(i / n, t);

      // Capture recessed strata bands for glowing mineral fissure rings
      if (layer === 4) {
        fissureRingA.push(new THREE.Vector3(px * 1.008, y, pz * 1.008));
      } else if (layer === 9) {
        fissureRingB.push(new THREE.Vector3(px * 1.012, y, pz * 1.012));
      }

      // Volcanic obsidian basalt strata vertex coloring
      if (layer % 5 === 0) col.copy(ridgeBasalt);
      else if (layer % 5 === 2) col.copy(deepBasalt);
      else col.copy(midBasalt);

      if (nse > 0.58) col.lerp(ridgeBasalt, 0.45);
      if (nse < 0.36) col.lerp(deepBasalt, 0.5);
      if (t > 0.7) col.lerp(deepBasalt, (t - 0.7) * 2.2);
      colors.push(col.r, col.g, col.b);
    }
  }

  for (let layer = 0; layer < LAYERS; layer++) {
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n;
      const a = layer * n + i;
      const b = layer * n + i2;
      const c = (layer + 1) * n + i;
      const d = (layer + 1) * n + i2;
      indices.push(a, b, d, a, d, c);
    }
  }

  // Tapered obsidian tip
  const tip = positions.length / 3;
  positions.push(0, -CLIFF_H - 3.6, 0);
  colors.push(0.047, 0.055, 0.102);
  uvs.push(0.5, 1);
  const last = LAYERS * n;
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    indices.push(tip, last + i2, last + i);
  }

  const rock = new THREE.BufferGeometry();
  rock.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  rock.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  rock.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  rock.setIndex(indices);
  rock.computeVertexNormals();

  // Top cap under terrace so no gaps show from beneath
  const capPos: number[] = [0, -0.36, 0];
  const capIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    capPos.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
  }
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    capIdx.push(0, i + 1, i2 + 1);
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute("position", new THREE.Float32BufferAttribute(capPos, 3));
  cap.setIndex(capIdx);
  cap.computeVertexNormals();

  const fissureCurveA = new THREE.CatmullRomCurve3(fissureRingA, true);
  const fissureCurveB = new THREE.CatmullRomCurve3(fissureRingB, true);
  const fissureGeoA = new THREE.TubeGeometry(fissureCurveA, 96, 0.09, 6, true);
  const fissureGeoB = new THREE.TubeGeometry(fissureCurveB, 84, 0.08, 6, true);

  return { rock, cap, fissureGeoA, fissureGeoB, ring };
}

/** 2-tier beveled obsidian architectural plaza terrace */
function ArchitecturalPlaza() {
  const lowerW = BUILDING.width + 9.2;
  const lowerD = BUILDING.depth + 7.4;
  const upperW = BUILDING.width + 6.2;
  const upperD = BUILDING.depth + 4.8;

  return (
    <group name="obsidian-plaza-terrace">
      {/* Lower beveled obsidian matte plinth */}
      <mesh position={[0, -0.44, 0]} material={obsidianMatte} receiveShadow>
        <boxGeometry args={[lowerW, 0.36, lowerD]} />
      </mesh>
      <mesh position={[0, -0.66, 0]} material={darkMetal}>
        <boxGeometry args={[lowerW - 0.8, 0.14, lowerD - 0.8]} />
      </mesh>

      {/* Upper obsidian terrazzo plaza deck */}
      <mesh position={[0, -0.18, 0]} material={obsidianTerrazzo} receiveShadow>
        <boxGeometry args={[upperW, 0.24, upperD]} />
      </mesh>

      {/* Champagne-gold perimeter coping */}
      <mesh position={[0, -0.055, -upperD / 2]} material={champagneGold}>
        <boxGeometry args={[upperW + 0.14, 0.055, 0.14]} />
      </mesh>
      <mesh position={[0, -0.055, upperD / 2]} material={champagneGold}>
        <boxGeometry args={[upperW + 0.14, 0.055, 0.14]} />
      </mesh>
      <mesh position={[-upperW / 2, -0.055, 0]} material={champagneGold}>
        <boxGeometry args={[0.14, 0.055, upperD + 0.14]} />
      </mesh>
      <mesh position={[upperW / 2, -0.055, 0]} material={champagneGold}>
        <boxGeometry args={[0.14, 0.055, upperD + 0.14]} />
      </mesh>

      {/* Thin recessed neonCobalt edge wash under upper deck coping */}
      <mesh position={[0, -0.29, upperD / 2 + 0.02]} material={neonCobalt}>
        <boxGeometry args={[upperW - 0.3, 0.04, 0.05]} />
      </mesh>
      <mesh position={[0, -0.29, -upperD / 2 - 0.02]} material={neonCobalt}>
        <boxGeometry args={[upperW - 0.3, 0.04, 0.05]} />
      </mesh>
      <mesh position={[upperW / 2 + 0.02, -0.29, 0]} material={neonCobalt}>
        <boxGeometry args={[0.05, 0.04, upperD - 0.3]} />
      </mesh>
      <mesh position={[-upperW / 2 - 0.02, -0.29, 0]} material={neonCobalt}>
        <boxGeometry args={[0.05, 0.04, upperD - 0.3]} />
      </mesh>
    </group>
  );
}

/** Dark mirror obsidian infinity reflection moat (SW rim) + cyber-waterfall veil (SE basalt edge) */
function ReflectionMoatAndFalls({ ring }: { ring: RingPt[] }) {
  const mirrorWaterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#070b18",
        roughness: 0.05,
        metalness: 0.85,
        envMapIntensity: 2.1,
      }),
    [],
  );

  const fallTex = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const g = c.getContext("2d");
    if (!g) return null;
    g.clearRect(0, 0, 64, 256);
    for (let x = 2; x < 64; x += 5) {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      if (x % 15 === 2) {
        grad.addColorStop(0, "rgba(20, 241, 149, 0.92)");
        grad.addColorStop(0.5, "rgba(139, 147, 255, 0.78)");
        grad.addColorStop(1, "rgba(60, 60, 250, 0.15)");
      } else {
        grad.addColorStop(0, "rgba(139, 147, 255, 0.55)");
        grad.addColorStop(0.6, "rgba(60, 60, 250, 0.4)");
        grad.addColorStop(1, "rgba(20, 241, 149, 0.08)");
      }
      g.fillStyle = grad;
      g.fillRect(x, 0, x % 15 === 2 ? 2.4 : 1.4, 256);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  const fallMat = useMemo(() => {
    if (!fallTex) return null;
    return new THREE.MeshBasicMaterial({
      map: fallTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: "#a2c8ff",
      toneMapped: false,
    });
  }, [fallTex]);

  useFrame((_, dt) => {
    if (fallTex) fallTex.offset.y = (fallTex.offset.y - dt * 1.1) % 1;
  });

  // Spill off the south-east basalt edge (angle ~ +0.16 * 2π => +X, +Z)
  const lip = ring[Math.floor(ring.length * 0.14)];

  const southZ = BUILDING.depth / 2 + 3.05;
  const westX = -(BUILDING.width / 2 + 3.85);

  return (
    <group name="reflection-moat-and-falls">
      {/* South infinity reflection channel */}
      <group position={[-2.2, -0.24, southZ]}>
        <mesh position={[0, -0.04, 0]} material={obsidianMatte}>
          <boxGeometry args={[BUILDING.width + 1.8, 0.14, 1.55]} />
        </mesh>
        <mesh
          position={[0, 0.045, 0]}
          material={mirrorWaterMat}
          raycast={() => null}
        >
          <boxGeometry args={[BUILDING.width + 1.5, 0.03, 1.32]} />
        </mesh>
        <mesh position={[0, 0.035, 0.74]} material={champagneGold}>
          <boxGeometry args={[BUILDING.width + 1.84, 0.05, 0.08]} />
        </mesh>
        <mesh position={[0, 0.02, 0.62]} material={neonCobalt}>
          <boxGeometry args={[BUILDING.width + 1.3, 0.022, 0.04]} />
        </mesh>
      </group>

      {/* West infinity reflection channel */}
      <group position={[westX, -0.24, 1.2]}>
        <mesh position={[0, -0.04, 0]} material={obsidianMatte}>
          <boxGeometry args={[1.55, 0.14, BUILDING.depth + 3.6]} />
        </mesh>
        <mesh
          position={[0, 0.045, 0]}
          material={mirrorWaterMat}
          raycast={() => null}
        >
          <boxGeometry args={[1.32, 0.03, BUILDING.depth + 3.3]} />
        </mesh>
        <mesh position={[-0.74, 0.035, 0]} material={champagneGold}>
          <boxGeometry args={[0.08, 0.05, BUILDING.depth + 3.64]} />
        </mesh>
        <mesh position={[-0.62, 0.02, 0]} material={neonViolet}>
          <boxGeometry args={[0.04, 0.022, BUILDING.depth + 3.1]} />
        </mesh>
      </group>

      {/* Luminous translucent cyber-waterfall veil spilling off SE basalt edge */}
      {fallMat && lip && (
        <group>
          {/* Overflow weir lip */}
          <mesh
            position={[lip.x * 0.9, -0.32, lip.z * 0.9]}
            rotation={[0, Math.atan2(lip.nx, lip.nz), 0]}
            material={neonEmerald}
            raycast={() => null}
          >
            <boxGeometry args={[2.5, 0.06, 0.16]} />
          </mesh>
          <mesh
            position={[lip.x * 0.92, -6.2, lip.z * 0.92]}
            rotation={[0.08, Math.atan2(lip.nx, lip.nz), 0]}
            material={fallMat}
            raycast={() => null}
          >
            <planeGeometry args={[2.25, 12.2, 1, 10]} />
          </mesh>
          <mesh
            position={[lip.x * 0.92 - 1.35, -5.8, lip.z * 0.92 + 0.32]}
            rotation={[0.1, Math.atan2(lip.nx, lip.nz) + 0.14, 0]}
            material={fallMat}
            raycast={() => null}
          >
            <planeGeometry args={[1.1, 11.2, 1, 8]} />
          </mesh>
          {/* Luminous mist plume at base */}
          <mesh position={[lip.x * 0.72, -12.6, lip.z * 0.72]} raycast={() => null}>
            <sphereGeometry args={[2.1, 14, 10]} />
            <meshBasicMaterial
              color="#78a8ff"
              transparent
              opacity={0.16}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** 4 architectural obsidian planters with warm gold rim glow and sculptural dark-bronze bonsai/cypress */
function ArchitecturalPlanters() {
  const px = BUILDING.width / 2 + 2.35;
  const pz = BUILDING.depth / 2 + 1.85;
  const spots: [number, number, number][] = [
    [-px, -0.06, -pz],
    [px, -0.06, -pz],
    [-px, -0.06, pz],
    [px, -0.06, pz],
  ];

  return (
    <group name="architectural-planters">
      {spots.map(([x, y, z], idx) => (
        <group key={`planter-${idx}`} position={[x, y, z]}>
          {/* Stepped obsidian planter plinth */}
          <mesh position={[0, 0.28, 0]} material={obsidianMatte}>
            <boxGeometry args={[1.45, 0.56, 1.45]} />
          </mesh>
          <mesh position={[0, 0.58, 0]} material={champagneGold}>
            <boxGeometry args={[1.52, 0.045, 1.52]} />
          </mesh>
          {/* Warm gold rim glow */}
          <mesh position={[0, 0.54, 0]} material={neonGold}>
            <boxGeometry args={[1.48, 0.025, 1.48]} />
          </mesh>
          {/* Sculptural dark-bronze cypress/bonsai trunk & layered canopy discs */}
          <mesh position={[0, 1.35, 0]} rotation={[0.06, idx * 1.1, -0.05]} material={walnutDark}>
            <cylinderGeometry args={[0.055, 0.11, 1.65, 8]} />
          </mesh>
          <mesh position={[0.14, 1.72, 0.06]} material={velvetEmerald}>
            <cylinderGeometry args={[0.42, 0.56, 0.24, 12]} />
          </mesh>
          <mesh position={[-0.12, 2.12, -0.08]} material={velvetEmerald}>
            <cylinderGeometry args={[0.32, 0.46, 0.22, 12]} />
          </mesh>
          <mesh position={[0.04, 2.48, 0.02]} material={champagneGold}>
            <coneGeometry args={[0.28, 0.42, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 18 floating fractured basalt satellite shards gently bobbing around the lower perimeter */
function FloatingBasaltShards() {
  const shardRef = useRef<THREE.InstancedMesh>(null);
  const accentRef = useRef<THREE.InstancedMesh>(null);

  const shardGeo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const accentGeo = useMemo(() => new THREE.OctahedronGeometry(0.32, 0), []);

  const shardMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#15192b",
        roughness: 0.78,
        metalness: 0.24,
        flatShading: true,
      }),
    [],
  );

  const accentMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        toneMapped: false,
      }),
    [],
  );

  const shards = useMemo(() => {
    const rng = mulberry32(7331);
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (i / 18) * Math.PI * 2 + (rng() - 0.5) * 0.22;
      const rx = TOP_HW * (0.72 + rng() * 0.34);
      const rz = TOP_HD * (0.72 + rng() * 0.34);
      const baseY = -3.8 - rng() * 7.8;
      const sx = 0.45 + rng() * 0.75;
      const sy = 0.65 + rng() * 1.15;
      const sz = 0.45 + rng() * 0.75;
      return {
        x: Math.cos(angle) * rx,
        z: Math.sin(angle) * rz,
        baseY,
        sx,
        sy,
        sz,
        rotX: rng() * Math.PI,
        rotY: rng() * Math.PI * 2,
        rotZ: rng() * Math.PI,
        speed: 0.45 + rng() * 0.55,
        amp: 0.28 + rng() * 0.34,
        phase: rng() * Math.PI * 2,
        isEmerald: i % 2 === 0,
      };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const accMesh = accentRef.current;
    if (!accMesh) return;
    const violet = new THREE.Color("#9945FF");
    const emerald = new THREE.Color("#14F195");
    for (let i = 0; i < shards.length; i++) {
      accMesh.setColorAt(i, shards[i].isEmerald ? emerald : violet);
    }
    if (accMesh.instanceColor) accMesh.instanceColor.needsUpdate = true;
  }, [shards]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const sMesh = shardRef.current;
    const aMesh = accentRef.current;
    if (!sMesh || !aMesh) return;

    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const y = s.baseY + Math.sin(t * s.speed + s.phase) * s.amp;
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(s.rotX, s.rotY + t * 0.08, s.rotZ);
      dummy.scale.set(s.sx, s.sy, s.sz);
      dummy.updateMatrix();
      sMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, y + s.sy * 0.72, s.z);
      dummy.rotation.set(0, s.rotY + t * 0.35, 0);
      dummy.scale.set(0.65, 1.15, 0.65);
      dummy.updateMatrix();
      aMesh.setMatrixAt(i, dummy.matrix);
    }
    sMesh.instanceMatrix.needsUpdate = true;
    aMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="floating-basalt-shards">
      <instancedMesh
        ref={shardRef}
        args={[shardGeo, shardMat, 18]}
        raycast={() => null}
      />
      <instancedMesh
        ref={accentRef}
        args={[accentGeo, accentMat, 18]}
        raycast={() => null}
      />
    </group>
  );
}

/** Cantilevered octagonal VIP Sky-Pad / Arrival Terrace extending from the west plaza edge */
function VipSkyPad() {
  const anchorX = -TOP_HW + 1.2;
  const padX = anchorX - 4.7;
  const padY = -0.14;
  const padRadius = 4.65;

  // Twin angled titanium underside struts anchoring pad hull diagonally into the basalt cliff
  const struts = useMemo(() => {
    const pairs: Array<{
      start: [number, number, number];
      end: [number, number, number];
    }> = [
      { start: [padX + 1.3, padY - 0.34, -2.35], end: [-20.8, -5.8, -3.1] },
      { start: [padX + 1.3, padY - 0.34, 2.35], end: [-20.8, -5.8, 3.1] },
    ];
    const up = new THREE.Vector3(0, 1, 0);
    return pairs.map(({ start, end }) => {
      const a = new THREE.Vector3(...start);
      const b = new THREE.Vector3(...end);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(
        up,
        dir.normalize(),
      );
      return {
        pos: [mid.x, mid.y, mid.z] as [number, number, number],
        quat,
        len,
      };
    });
  }, [padX, padY]);

  // 4 corner approach beacons at diagonal vertices of the octagon
  const beacons = useMemo(() => {
    const r = padRadius - 0.42;
    return [
      Math.PI / 4,
      (3 * Math.PI) / 4,
      (5 * Math.PI) / 4,
      (7 * Math.PI) / 4,
    ].map((a) => ({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
    }));
  }, [padRadius]);

  const bridgeStartX = -(BUILDING.width / 2 + 3.05);
  const bridgeEndX = padX + padRadius - 0.55;
  const bridgeLen = bridgeStartX - bridgeEndX;
  const bridgeCenterX = (bridgeStartX + bridgeEndX) / 2;

  return (
    <group name="vip-sky-pad">
      {/* Arrival sky-bridge linking west upper plaza across the reflection moat */}
      <group position={[bridgeCenterX, padY, 0]}>
        <mesh position={[0, -0.04, 0]} material={obsidianMatte} receiveShadow>
          <boxGeometry args={[bridgeLen, 0.24, 3.25]} />
        </mesh>
        <mesh position={[0, 0.09, 0]} material={obsidianMarble} receiveShadow>
          <boxGeometry args={[bridgeLen - 0.08, 0.04, 2.88]} />
        </mesh>
        {/* Champagne-gold & cobalt edge runners */}
        <mesh position={[0, 0.11, -1.56]} material={champagneGold}>
          <boxGeometry args={[bridgeLen, 0.06, 0.12]} />
        </mesh>
        <mesh position={[0, 0.11, 1.56]} material={champagneGold}>
          <boxGeometry args={[bridgeLen, 0.06, 0.12]} />
        </mesh>
        <mesh position={[0, 0.115, -1.36]} material={neonCobalt}>
          <boxGeometry args={[bridgeLen - 0.2, 0.025, 0.045]} />
        </mesh>
        <mesh position={[0, 0.115, 1.36]} material={neonCobalt}>
          <boxGeometry args={[bridgeLen - 0.2, 0.025, 0.045]} />
        </mesh>
      </group>

      {/* Octagonal cantilevered landing pad */}
      <group position={[padX, padY, 0]}>
        {/* Tapered obsidian structural hull */}
        <mesh
          position={[0, -0.18, 0]}
          rotation={[0, Math.PI / 8, 0]}
          material={obsidianMatte}
          receiveShadow
        >
          <cylinderGeometry args={[padRadius + 0.18, padRadius - 0.72, 0.42, 8]} />
        </mesh>
        {/* Polished octagonal obsidianMarble landing deck */}
        <mesh
          position={[0, 0.06, 0]}
          rotation={[0, Math.PI / 8, 0]}
          material={obsidianMarble}
          receiveShadow
        >
          <cylinderGeometry args={[padRadius - 0.06, padRadius - 0.06, 0.08, 8]} />
        </mesh>
        {/* Champagne-gold octagonal coping rim */}
        <mesh
          position={[0, 0.095, 0]}
          rotation={[Math.PI / 2, 0, Math.PI / 8]}
          material={champagneGold}
        >
          <torusGeometry args={[padRadius - 0.02, 0.055, 8, 8]} />
        </mesh>
        {/* Recessed underside cobalt halo */}
        <mesh
          position={[0, -0.36, 0]}
          rotation={[Math.PI / 2, 0, Math.PI / 8]}
          material={neonCobalt}
        >
          <torusGeometry args={[padRadius - 0.78, 0.04, 6, 8]} />
        </mesh>

        {/* Recessed glowing concentric landing pad rings */}
        <mesh
          position={[0, 0.106, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={neonCobalt}
          raycast={() => null}
        >
          <ringGeometry args={[3.42, 3.56, 48]} />
        </mesh>
        <mesh
          position={[0, 0.107, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={champagneGold}
          raycast={() => null}
        >
          <ringGeometry args={[2.52, 2.66, 48]} />
        </mesh>
        <mesh
          position={[0, 0.106, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={neonGold}
          raycast={() => null}
        >
          <ringGeometry args={[2.32, 2.39, 48]} />
        </mesh>

        {/* Crisp subtle "C" Castoria emblem lines on the deck (opening toward +X tower) */}
        <mesh
          position={[0, 0.109, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={champagneGold}
          raycast={() => null}
        >
          <ringGeometry
            args={[1.18, 1.44, 40, 1, Math.PI * 0.22, Math.PI * 1.56]}
          />
        </mesh>
        <mesh
          position={[0, 0.11, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={neonCobalt}
          raycast={() => null}
        >
          <ringGeometry
            args={[1.54, 1.61, 40, 1, Math.PI * 0.26, Math.PI * 1.48]}
          />
        </mesh>
        {/* Subtle horizontal alignment ticks */}
        <mesh position={[-1.92, 0.108, 0]} material={champagneGold} raycast={() => null}>
          <boxGeometry args={[0.52, 0.012, 0.09]} />
        </mesh>
        <mesh position={[1.88, 0.108, 0]} material={neonCobalt} raycast={() => null}>
          <boxGeometry args={[0.42, 0.012, 0.07]} />
        </mesh>

        {/* 4 glowing corner approach beacons (neonEmerald) */}
        {beacons.map((b, idx) => (
          <group key={`pad-beacon-${idx}`} position={[b.x, 0.12, b.z]}>
            <mesh position={[0, 0.09, 0]} material={darkMetal}>
              <cylinderGeometry args={[0.14, 0.2, 0.18, 8]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={champagneGold}>
              <cylinderGeometry args={[0.15, 0.15, 0.03, 8]} />
            </mesh>
            <mesh position={[0, 0.26, 0]} material={neonEmerald}>
              <cylinderGeometry args={[0.09, 0.11, 0.09, 8]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Twin angled titaniumTrim underside struts anchored into the basalt cliff */}
      {struts.map((s, idx) => (
        <group key={`pad-strut-${idx}`} position={s.pos} quaternion={s.quat}>
          <mesh material={titaniumTrim}>
            <cylinderGeometry args={[0.22, 0.28, s.len, 8]} />
          </mesh>
          <mesh position={[0, s.len * 0.28, 0]} material={darkMetal}>
            <cylinderGeometry args={[0.31, 0.31, 0.42, 8]} />
          </mesh>
          <mesh position={[0, -s.len * 0.28, 0]} material={champagneGold}>
            <cylinderGeometry args={[0.33, 0.33, 0.24, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 4 vertical basalt anchor pylons embedded around the upper cliff shoulder beneath the tower's 4 megacolumns */
function BasaltAnchorPylons() {
  const px = BUILDING.width / 2 + 1.85;
  const pz = BUILDING.depth / 2 + 1.35;
  const corners = [
    { x: -px, z: -pz, glow: neonViolet },
    { x: px, z: -pz, glow: neonCobalt },
    { x: -px, z: pz, glow: neonViolet },
    { x: px, z: pz, glow: neonCobalt },
  ] as const;

  const pylonH = 6.2;

  return (
    <group name="basalt-anchor-pylons">
      {corners.map((c, idx) => (
        <group
          key={`anchor-pylon-${idx}`}
          position={[c.x, -3.55, c.z]}
          rotation={[0, Math.atan2(c.x, c.z), 0]}
        >
          {/* Primary dark-titanium anchor fin embedded into basalt shoulder */}
          <mesh material={darkMetal}>
            <boxGeometry args={[0.68, pylonH, 0.68]} />
          </mesh>
          {/* Upper & lower brushed titanium clamping collars */}
          <mesh position={[0, 2.25, 0]} material={titaniumTrim}>
            <boxGeometry args={[0.88, 0.48, 0.88]} />
          </mesh>
          <mesh position={[0, -0.45, 0]} material={titaniumTrim}>
            <boxGeometry args={[0.82, 0.36, 0.82]} />
          </mesh>
          {/* Champagne-gold top flange cap locking under the plaza rim */}
          <mesh position={[0, pylonH / 2 + 0.06, 0]} material={champagneGold}>
            <boxGeometry args={[0.96, 0.12, 0.96]} />
          </mesh>
          {/* Continuous recessed radial-outward vertical architectural uplight blade */}
          <mesh
            position={[0, 0.1, 0.37]}
            material={c.glow}
            raycast={() => null}
          >
            <boxGeometry args={[0.14, pylonH - 0.45, 0.08]} />
          </mesh>
          <mesh
            position={[-0.36, 0.1, 0.14]}
            material={c.glow}
            raycast={() => null}
          >
            <boxGeometry args={[0.055, pylonH - 0.7, 0.08]} />
          </mesh>
          <mesh
            position={[0.36, 0.1, 0.14]}
            material={c.glow}
            raycast={() => null}
          >
            <boxGeometry args={[0.055, pylonH - 0.7, 0.08]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Refined subtle Solana Nebula Under-Glow + rotating holographic containment ring beneath the tapered basalt tip */
function SolanaNebulaUnderGlow() {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.38;
    }
  });

  return (
    <group position={[0, -15, 0]}>
      {/* Lightweight rotating holographic containment ring orbiting the energy core */}
      <mesh
        ref={ringRef}
        position={[0, 0.35, 0]}
        rotation={[Math.PI / 2 + 0.14, 0.08, 0]}
        material={neonCobalt}
        raycast={() => null}
      >
        <torusGeometry args={[6.4, 0.065, 10, 64]} />
      </mesh>
      <mesh scale={[1.25, 0.32, 1.05]} raycast={() => null}>
        <sphereGeometry args={[12.5, 16, 12]} />
        <meshBasicMaterial
          color="#9945FF"
          transparent
          opacity={0.13}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[6.5, -1.2, -3.5]} scale={[1, 0.35, 1]} raycast={() => null}>
        <sphereGeometry args={[8.5, 14, 10]} />
        <meshBasicMaterial
          color="#3c3cfa"
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-5.5, -0.8, 4.2]} scale={[1.1, 0.3, 1]} raycast={() => null}>
        <sphereGeometry args={[8, 14, 10]} />
        <meshBasicMaterial
          color="#14F195"
          transparent
          opacity={0.11}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function FloatingIsland() {
  const { rock, cap, fissureGeoA, fissureGeoB, ring } = useMemo(
    () => buildBasaltIsland(),
    [],
  );
  const rockMap = useMemo(() => cliffRockTex(), []);

  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: rockMap,
        vertexColors: true,
        roughness: 0.84,
        metalness: 0.18,
        flatShading: true,
        side: THREE.DoubleSide,
        envMapIntensity: 0.55,
      }),
    [rockMap],
  );

  return (
    <group position={[BUILDING.cx, 0, BUILDING.cz]}>
      {/* Volcanic obsidian basalt body + cap */}
      <mesh geometry={rock} material={rockMat} raycast={() => null} />
      <mesh geometry={cap} material={obsidianMatte} raycast={() => null} />

      {/* 2 glowing mineral fissure accent rings wrapping recessed strata bands */}
      <mesh geometry={fissureGeoA} material={neonCobalt} raycast={() => null} />
      <mesh geometry={fissureGeoB} material={neonViolet} raycast={() => null} />

      {/* 2-tier beveled obsidian architectural plaza terrace */}
      <ArchitecturalPlaza />

      {/* Cantilevered octagonal VIP Sky-Pad / Arrival Terrace on the west edge */}
      <VipSkyPad />

      {/* 4 vertical basalt anchor pylons locking the tower megacolumns into the cliff */}
      <BasaltAnchorPylons />

      {/* Infinity reflection moat + cyber-waterfall veil */}
      <ReflectionMoatAndFalls ring={ring} />

      {/* 4 architectural obsidian planters with bronze bonsai silhouettes */}
      <ArchitecturalPlanters />

      {/* 18 floating fractured basalt satellite shards */}
      <FloatingBasaltShards />

      {/* Refined Solana Nebula Under-Glow */}
      <SolanaNebulaUnderGlow />
    </group>
  );
}
