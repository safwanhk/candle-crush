"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";
import { cliffRockTex, grassMeadowTex } from "@/components/villa/villa3d/textures";

/**
 * Floating island under the villa, organic rock mass, meadow grass,
 * pond + falls, soft Solana glow. No flat ground plane.
 */
const TOP_HW = BUILDING.width / 2 + 11;
const TOP_HD = BUILDING.depth / 2 + 9;
const CLIFF_H = 22;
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
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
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

/** Organic meadow outline, noisy ellipse, not a rounded box */
function organicOutline(hw: number, hd: number, n: number): RingPt[] {
  const pts: RingPt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const warp =
      0.78 +
      fbm(ca * 1.8 + 2.1, sa * 1.8) * 0.34 +
      fbm(ca * 4.4, sa * 4.4 + 9) * 0.12;
    // Pinch a few bays so the silhouette feels carved, not rectangular
    const bay = 1 - Math.pow(Math.max(0, Math.cos(a * 3.0 + 0.4)), 8) * 0.08;
    const x = ca * hw * warp * bay;
    const z = sa * hd * warp * bay;
    const nx = ca;
    const nz = sa;
    pts.push({ x, z, nx, nz });
  }
  return pts;
}

function buildIsland() {
  const ring = organicOutline(TOP_HW, TOP_HD, RING_N);
  const n = ring.length;
  const positions: number[] = [];
  const normalsApprox: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const col = new THREE.Color();
  const moss = new THREE.Color("#4f9a42");
  const soil = new THREE.Color("#5a4634");
  const stone = new THREE.Color("#8a9198");
  const ledge = new THREE.Color("#b8c0c6");
  const dark = new THREE.Color("#3d454c");

  for (let layer = 0; layer <= LAYERS; layer++) {
    const t = layer / LAYERS;
    // Tapers to a rough point like the reference cliff
    const taper =
      1 -
      Math.pow(t, 1.15) * 0.78 +
      Math.sin(t * Math.PI) * 0.05 -
      Math.pow(Math.max(0, t - 0.55), 2) * 0.35;
    const shelf = layer % 5 === 0 ? 1.1 : layer % 5 === 2 ? -0.85 : 0.05;
    const topDamp = layer < 2 ? 0.18 : 1;

    for (let i = 0; i < n; i++) {
      const p = ring[i];
      const nse = fbm(p.x * 0.08 + layer * 0.19, p.z * 0.08);
      const fine = fbm(p.x * 0.42 + 8, p.z * 0.42 + layer * 0.3);
      const ridge = fbm(p.x * 0.15 + i * 0.05, layer * 0.4);
      const disp =
        ((nse - 0.28) * (2.4 + t * 4.2) +
          (fine - 0.5) * 1.35 +
          (ridge - 0.5) * 1.8 +
          shelf) *
        topDamp;

      let y = -t * CLIFF_H;
      // Jagged underside tip
      if (t > 0.62) {
        y -= Math.pow(t - 0.62, 1.4) * (4 + nse * 6);
      }
      // Occasional overhang shelves
      if (layer % 5 === 0 && t > 0.12 && t < 0.7) {
        y += 0.35;
      }

      const px = p.x * taper + p.nx * disp;
      const pz = p.z * taper + p.nz * disp;
      positions.push(px, y, pz);
      normalsApprox.push(p.nx, 0.15, p.nz);
      uvs.push(i / n, t);

      if (t < 0.05) col.copy(moss);
      else if (t < 0.12) col.copy(soil).lerp(moss, 0.35);
      else if (t < 0.2) col.copy(soil).lerp(stone, 0.55);
      else col.copy(stone);
      if (layer % 5 === 0 && t > 0.12) col.lerp(ledge, 0.4);
      if (layer % 5 === 2) col.lerp(dark, 0.4);
      if (nse < 0.35) col.lerp(dark, 0.3);
      if (t > 0.75) col.lerp(dark, (t - 0.75) * 2.4);
      if (t < 0.5 && nse > 0.6) col.lerp(moss, 0.35 * (1 - t));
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

  // Pointed tip under the mass
  const tip = positions.length / 3;
  positions.push(0, -CLIFF_H - 5.5, 0);
  colors.push(0.12, 0.13, 0.14);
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

  // Meadow top, denser fan with height noise for grass feel
  const grassSeg = 36;
  const gPos: number[] = [];
  const gUv: number[] = [];
  const gCol: number[] = [];
  const gIdx: number[] = [];
  const pushGrass = (x: number, z: number, yBoost: number) => {
    const h = 0.06 + fbm(x * 0.22, z * 0.22) * 0.12 + yBoost;
    gPos.push(x, h, z);
    gUv.push((x / TOP_HW) * 0.5 + 0.5, (z / TOP_HD) * 0.5 + 0.5);
    const lush = 0.75 + fbm(x * 0.3 + 2, z * 0.3) * 0.35;
    gCol.push(0.28 * lush, 0.55 * lush + 0.08, 0.22 * lush);
  };

  // Grid-ish triangulation inside the ring via polar rings
  const rings = 10;
  for (let r = 0; r <= rings; r++) {
    const rt = r / rings;
    for (let i = 0; i < grassSeg; i++) {
      const p = ring[Math.floor((i / grassSeg) * n) % n];
      pushGrass(p.x * rt * 0.98, p.z * rt * 0.98, r === rings ? 0.02 : 0);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < grassSeg; i++) {
      const i2 = (i + 1) % grassSeg;
      const a = r * grassSeg + i;
      const b = r * grassSeg + i2;
      const c = (r + 1) * grassSeg + i;
      const d = (r + 1) * grassSeg + i2;
      gIdx.push(a, c, b, b, c, d);
    }
  }

  const grass = new THREE.BufferGeometry();
  grass.setAttribute("position", new THREE.Float32BufferAttribute(gPos, 3));
  grass.setAttribute("color", new THREE.Float32BufferAttribute(gCol, 3));
  grass.setAttribute("uv", new THREE.Float32BufferAttribute(gUv, 2));
  grass.setIndex(gIdx);
  grass.computeVertexNormals();

  return { rock, grass, ring };
}

function Falls({ ring }: { ring: RingPt[] }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const g = c.getContext("2d");
    if (!g) return null;
    g.clearRect(0, 0, 64, 256);
    for (let x = 3; x < 64; x += 6) {
      g.fillStyle =
        x % 12 === 3 ? "rgba(255,255,255,0.92)" : "rgba(160,210,235,0.5)";
      g.fillRect(x, 0, x % 12 === 3 ? 2.5 : 1.5, 256);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  const mat = useMemo(() => {
    if (!tex) return null;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: "#a8ddff",
      toneMapped: false,
    });
  }, [tex]);

  useFrame((_, dt) => {
    if (tex) tex.offset.y = (tex.offset.y - dt * 0.95) % 1;
  });

  // Spill near +Z lip (camera-facing) where the pond drains
  const lip = ring[Math.floor(ring.length * 0.12)];
  if (!mat || !lip) return null;

  return (
    <group>
      <mesh
        position={[lip.x * 0.92, -9.2, lip.z * 0.92]}
        rotation={[0.08, Math.atan2(lip.nx, lip.nz), 0]}
        material={mat}
        raycast={() => null}
      >
        <planeGeometry args={[2.1, 17.5, 1, 12]} />
      </mesh>
      <mesh
        position={[lip.x * 0.92 - 1.4, -8.6, lip.z * 0.92 + 0.3]}
        rotation={[0.1, Math.atan2(lip.nx, lip.nz) + 0.15, 0]}
        material={mat}
        raycast={() => null}
      >
        <planeGeometry args={[1.15, 15.8, 1, 10]} />
      </mesh>
      {/* Mist plume at fall base, soft, not a flat floor */}
      <mesh position={[lip.x * 0.7, -18.5, lip.z * 0.7]} raycast={() => null}>
        <sphereGeometry args={[2.8, 14, 10]} />
        <meshBasicMaterial
          color="#d8eef8"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function Pond({ ring }: { ring: RingPt[] }) {
  const waterRef = useRef<THREE.Mesh>(null);
  // Place pond on a quiet meadow bay away from building center
  const spot = useMemo(() => {
    const p = ring[Math.floor(ring.length * 0.18)];
    return {
      x: p.x * 0.55,
      z: p.z * 0.55,
    };
  }, [ring]);

  useFrame(({ clock }) => {
    if (!waterRef.current) return;
    const m = waterRef.current.material as THREE.MeshStandardMaterial;
    m.emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 1.4) * 0.04;
  });

  return (
    <group position={[spot.x, 0.12, spot.z]}>
      {/* Dirt bank */}
      <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[0, 0.01, 0]} raycast={() => null}>
        <circleGeometry args={[3.1, 28]} />
        <meshStandardMaterial color="#5a4634" roughness={0.95} />
      </mesh>
      <mesh
        ref={waterRef}
        rotation={[-Math.PI / 2, 0, 0.2]}
        position={[0, 0.05, 0]}
        raycast={() => null}
      >
        <circleGeometry args={[2.55, 32]} />
        <meshStandardMaterial
          color="#3a9fc8"
          roughness={0.08}
          metalness={0.35}
          transparent
          opacity={0.82}
          emissive="#1a6a88"
          emissiveIntensity={0.14}
        />
      </mesh>
      {/* Soft shore foam */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} raycast={() => null}>
        <ringGeometry args={[2.35, 2.6, 28]} />
        <meshBasicMaterial
          color="#e8f6ff"
          transparent
          opacity={0.35}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Vines({ ring }: { ring: RingPt[] }) {
  const darkRef = useRef<THREE.InstancedMesh>(null);
  const liteRef = useRef<THREE.InstancedMesh>(null);
  const leafA = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2f6a32",
        roughness: 0.82,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const leafB = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#5c9a40",
        roughness: 0.78,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const tube = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.15, -0.9, 0.2),
      new THREE.Vector3(-0.12, -1.9, 0.28),
      new THREE.Vector3(0.18, -3.1, 0.12),
      new THREE.Vector3(0.04, -4.4, 0.02),
    ]);
    return new THREE.TubeGeometry(curve, 8, 0.09, 5, false);
  }, []);

  useLayoutEffect(() => {
    const rng = mulberry32(11);
    const dummy = new THREE.Object3D();
    const place = (mesh: THREE.InstancedMesh | null, count: number) => {
      if (!mesh) return;
      for (let i = 0; i < count; i++) {
        const p = ring[Math.floor(rng() * ring.length)];
        dummy.position.set(
          p.x + p.nx * (0.15 + rng() * 0.7),
          -0.15 - rng() * 2.4,
          p.z + p.nz * (0.15 + rng() * 0.7),
        );
        const len = 0.9 + rng() * 1.3;
        dummy.scale.set(0.7 + rng() * 0.5, len, 0.7 + rng() * 0.5);
        dummy.rotation.set(rng() * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(darkRef.current, 40);
    place(liteRef.current, 28);
  }, [ring]);

  return (
    <group>
      <instancedMesh ref={darkRef} args={[tube, leafA, 40]} raycast={() => null} />
      <instancedMesh ref={liteRef} args={[tube, leafB, 28]} raycast={() => null} />
    </group>
  );
}

function TreesAndRocks({ ring }: { ring: RingPt[] }) {
  const boulders = useRef<THREE.InstancedMesh>(null);
  const tufts = useRef<THREE.InstancedMesh>(null);
  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#7a8288",
        roughness: 0.92,
        map: cliffRockTex(),
      }),
    [],
  );
  const tuftMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#4f9a42",
        roughness: 0.85,
      }),
    [],
  );
  const trunkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: "#6b4a30", roughness: 0.88 }),
    [],
  );
  const canopyA = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: "#3f8a3c", roughness: 0.8 }),
    [],
  );
  const canopyB = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ color: "#6eae4c", roughness: 0.78 }),
    [],
  );

  const trees = useMemo(() => {
    const rng = mulberry32(4);
    const spots: { x: number; z: number; s: number; light: boolean }[] = [];
    const step = Math.floor(ring.length / 6);
    for (let i = 0; i < 6; i++) {
      const p = ring[(i * step + 3) % ring.length];
      spots.push({
        x: p.x - p.nx * (1.0 + rng() * 1.2),
        z: p.z - p.nz * (1.0 + rng() * 1.2),
        s: 1.5 + rng() * 1.2,
        light: rng() > 0.4,
      });
    }
    return spots;
  }, [ring]);

  useLayoutEffect(() => {
    const rng = mulberry32(21);
    const dummy = new THREE.Object3D();
    if (boulders.current) {
      for (let i = 0; i < 16; i++) {
        const p = ring[Math.floor(rng() * ring.length)];
        dummy.position.set(
          p.x - p.nx * rng() * 1.6,
          0.1 + rng() * 0.2,
          p.z - p.nz * rng() * 1.6,
        );
        const s = 0.4 + rng() * 0.95;
        dummy.scale.set(s * (0.7 + rng() * 0.6), s * 0.55, s * (0.7 + rng() * 0.6));
        dummy.rotation.set(rng(), rng() * 3, rng());
        dummy.updateMatrix();
        boulders.current.setMatrixAt(i, dummy.matrix);
      }
      boulders.current.instanceMatrix.needsUpdate = true;
    }
    if (tufts.current) {
      for (let i = 0; i < 56; i++) {
        const p = ring[Math.floor(rng() * ring.length)];
        const inward = rng() * 2.2;
        dummy.position.set(p.x - p.nx * inward, 0.1, p.z - p.nz * inward);
        const h = 0.28 + rng() * 0.5;
        dummy.scale.set(0.18 + rng() * 0.18, h, 0.18 + rng() * 0.18);
        dummy.rotation.set(0, rng() * 6, 0);
        dummy.updateMatrix();
        tufts.current.setMatrixAt(i, dummy.matrix);
      }
      tufts.current.instanceMatrix.needsUpdate = true;
    }
  }, [ring]);

  return (
    <group>
      <instancedMesh ref={boulders} args={[undefined, rockMat, 16]} raycast={() => null}>
        <dodecahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <instancedMesh ref={tufts} args={[undefined, tuftMat, 56]} raycast={() => null}>
        <coneGeometry args={[1, 1, 5]} />
      </instancedMesh>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 0.7, 0]} material={trunkMat} raycast={() => null}>
            <cylinderGeometry args={[0.07, 0.11, 1.35, 7]} />
          </mesh>
          <mesh
            position={[0, 1.55, 0]}
            material={t.light ? canopyB : canopyA}
            raycast={() => null}
          >
            <icosahedronGeometry args={[0.52, 1]} />
          </mesh>
          <mesh
            position={[0.16, 1.9, 0.06]}
            material={t.light ? canopyA : canopyB}
            raycast={() => null}
          >
            <icosahedronGeometry args={[0.34, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Soft Solana glow under the island, static (no per-frame opacity churn) */
function SolanaGlowShadow() {
  return (
    <group position={[0, -20, 0]}>
      <mesh scale={[1.2, 0.35, 1]} raycast={() => null}>
        <sphereGeometry args={[14, 16, 12]} />
        <meshBasicMaterial
          color="#9945FF"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[8, -2, -4]} scale={[1, 0.4, 1.1]} raycast={() => null}>
        <sphereGeometry args={[10, 14, 10]} />
        <meshBasicMaterial
          color="#19C7FF"
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[-6, -1, 5]} scale={[1.1, 0.35, 1]} raycast={() => null}>
        <sphereGeometry args={[9, 14, 10]} />
        <meshBasicMaterial
          color="#14F195"
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function FloatingIsland() {
  const { rock, grass, ring } = useMemo(() => buildIsland(), []);
  const rockMap = useMemo(() => cliffRockTex(), []);
  const grassMap = useMemo(() => grassMeadowTex(), []);

  const rockMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: rockMap,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.04,
        flatShading: false,
        side: THREE.DoubleSide,
        envMapIntensity: 0.35,
      }),
    [rockMap],
  );

  const grassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: grassMap,
        vertexColors: true,
        roughness: 0.94,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    [grassMap],
  );

  return (
    <group position={[BUILDING.cx, 0, BUILDING.cz]}>
      <directionalLight position={[28, 8, 32]} intensity={1.2} color="#e8eef8" />
      <directionalLight position={[-18, 2, 14]} intensity={0.16} color="#9945FF" />
      <directionalLight position={[12, -2, -10]} intensity={0.12} color="#14F195" />
      <hemisphereLight args={["#b0b6d0", "#080a10", 0.28]} />
      <mesh geometry={rock} material={rockMat} raycast={() => null} />
      <mesh geometry={grass} material={grassMat} receiveShadow raycast={() => null} />
      <Pond ring={ring} />
      <Falls ring={ring} />
      <Vines ring={ring} />
      <TreesAndRocks ring={ring} />
      <SolanaGlowShadow />
    </group>
  );
}
