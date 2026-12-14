"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BUILDING } from "@/data/venues";

/**
 * Floating garden cliff under the villa — stratified rock, grass lip,
 * hanging vines, two falls, trees, and the cloud bank from the reference.
 * Sits below floor 0 so walk collision is unchanged.
 */
const TOP_HW = BUILDING.width / 2 + 11;
const TOP_HD = BUILDING.depth / 2 + 9;
const CLIFF_H = 18;
const LAYERS = 16;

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
  return noise2(x, y) * 0.62 + noise2(x * 2.05 + 3.2, y * 2.05) * 0.38;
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

/** Rounded-rect loop, CCW from above. */
function outline(hw: number, hd: number, radius: number, edge: number, corner: number): RingPt[] {
  const pts: RingPt[] = [];
  const iw = hw - radius;
  const id = hd - radius;
  const pushEdge = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    nx: number,
    nz: number,
  ) => {
    for (let i = 0; i < edge; i++) {
      const t = i / edge;
      pts.push({
        x: x0 + (x1 - x0) * t,
        z: z0 + (z1 - z0) * t,
        nx,
        nz,
      });
    }
  };
  const pushCorner = (cx: number, cz: number, a0: number, a1: number) => {
    for (let i = 0; i < corner; i++) {
      const a = a0 + ((a1 - a0) * i) / corner;
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      pts.push({ x: cx + nx * radius, z: cz + nz * radius, nx, nz });
    }
  };
  // +X face, -Z → +Z
  pushEdge(hw, -id, hw, id, 1, 0);
  pushCorner(iw, id, 0, Math.PI / 2);
  // +Z face, +X → -X
  pushEdge(iw, hd, -iw, hd, 0, 1);
  pushCorner(-iw, id, Math.PI / 2, Math.PI);
  // -X face, +Z → -Z
  pushEdge(-hw, id, -hw, -id, -1, 0);
  pushCorner(-iw, -id, Math.PI, Math.PI * 1.5);
  // -Z face, -X → +X
  pushEdge(-iw, -hd, iw, -hd, 0, -1);
  pushCorner(iw, -id, Math.PI * 1.5, Math.PI * 2);
  return pts;
}

function buildIsland() {
  const ring = outline(TOP_HW, TOP_HD, 2.4, 8, 3);
  const n = ring.length;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const col = new THREE.Color();
  const moss = new THREE.Color("#5ea04a");
  const ledge = new THREE.Color("#c5cdc4");
  const stone = new THREE.Color("#9aa3ab");
  const dark = new THREE.Color("#4e585f");
  const soil = new THREE.Color("#3c4634");

  for (let layer = 0; layer <= LAYERS; layer++) {
    const t = layer / LAYERS;
    const taper = 1 - t * 0.46 + Math.sin(t * Math.PI) * 0.07;
    const shelf = layer % 4 === 0 ? 1.35 : layer % 4 === 2 ? -0.7 : 0.12;
    const topDamp = layer < 2 ? 0.12 : 1;
    for (let i = 0; i < n; i++) {
      const p = ring[i];
      const nse = fbm(p.x * 0.09 + layer * 0.17, p.z * 0.09);
      const fine = fbm(p.x * 0.33 + 8, p.z * 0.33 + layer);
      const disp = ((nse - 0.32) * (2.1 + t * 3.6) + (fine - 0.5) * 1.05 + shelf) * topDamp;
      let y = -t * CLIFF_H;
      if (t > 0.72) {
        y -= (t - 0.72) * (1.2 + nse * 3.4);
      }
      positions.push(p.x * taper + p.nx * disp, y, p.z * taper + p.nz * disp);

      if (t < 0.08) col.copy(moss);
      else if (t < 0.16) col.copy(soil).lerp(ledge, 0.45);
      else col.copy(stone);
      if (layer % 4 === 0 && t > 0.1) col.lerp(ledge, 0.55);
      if (layer % 4 === 2) col.lerp(dark, 0.45);
      if (nse < 0.38) col.lerp(dark, 0.35);
      if (t > 0.78) col.lerp(dark, (t - 0.78) * 2.2);
      // moss stains on upper shelves
      if (t < 0.45 && nse > 0.62) col.lerp(moss, 0.4 * (1 - t));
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

  const bottom = positions.length / 3;
  positions.push(0, -CLIFF_H - 2.2, 0);
  colors.push(0.07, 0.08, 0.09);
  const last = LAYERS * n;
  for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n;
    indices.push(bottom, last + i2, last + i);
  }

  const rock = new THREE.BufferGeometry();
  rock.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  rock.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  rock.setIndex(indices);
  rock.computeVertexNormals();
  // Lawn sits on the top ring so the lip matches the cliff exactly
  const gPos: number[] = [0, 0.05, 0];
  const gCol: number[] = [0.29, 0.58, 0.27];
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3];
    const z = positions[i * 3 + 2];
    gPos.push(x, 0.05, z);
    const edgeMix = 0.55 + fbm(x * 0.2, z * 0.2) * 0.45;
    gCol.push(0.32 * edgeMix, 0.62 * edgeMix + 0.08, 0.24);
  }
  const gIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    gIdx.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  const grass = new THREE.BufferGeometry();
  grass.setAttribute("position", new THREE.Float32BufferAttribute(gPos, 3));
  grass.setAttribute("color", new THREE.Float32BufferAttribute(gCol, 3));
  grass.setIndex(gIdx);
  grass.computeVertexNormals();

  return { rock, grass, ring };
}

const ROCK_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  metalness: 0.04,
  flatShading: true,
  side: THREE.DoubleSide,
  emissive: "#2c3338",
  emissiveIntensity: 0.45,
});
const GRASS_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  metalness: 0,
  side: THREE.DoubleSide,
});
const LEAF_MAT_A = new THREE.MeshStandardMaterial({
  color: "#3e7c38",
  roughness: 0.8,
  side: THREE.DoubleSide,
});
const LEAF_MAT_B = new THREE.MeshStandardMaterial({
  color: "#6eae4c",
  roughness: 0.75,
  side: THREE.DoubleSide,
});
const TRUNK_MAT = new THREE.MeshStandardMaterial({
  color: "#6b4a30",
  roughness: 0.85,
});
const CANOPY_A = new THREE.MeshStandardMaterial({
  color: "#3f8a3c",
  roughness: 0.82,
  flatShading: true,
});
const CANOPY_B = new THREE.MeshStandardMaterial({
  color: "#7cbc4a",
  roughness: 0.8,
  flatShading: true,
});
const BOULDER_MAT = new THREE.MeshStandardMaterial({
  color: "#6a7178",
  roughness: 0.92,
  flatShading: true,
});
const WOOD_MAT = new THREE.MeshStandardMaterial({
  color: "#8d5a34",
  roughness: 0.72,
});

function makeLeafMap() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 160;
  const g = c.getContext("2d");
  if (!g) return null;
  g.clearRect(0, 0, 64, 160);
  for (let i = 0; i < 7; i++) {
    const y = 8 + i * 22;
    g.fillStyle = i % 2 ? "#2f6a32" : "#5c9a40";
    g.beginPath();
    g.ellipse(32, y, 7 + (i % 3), 12, (i - 3) * 0.25, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#214c28";
  g.fillRect(30, 4, 3, 150);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFallMap() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "rgba(210,228,238,0)";
  g.clearRect(0, 0, 64, 256);
  for (let x = 4; x < 64; x += 7) {
    g.fillStyle = x % 14 === 4 ? "rgba(255,255,255,0.95)" : "rgba(186,214,230,0.55)";
    const w = x % 14 === 4 ? 3 : 2;
    g.fillRect(x, 0, w, 256);
    g.fillStyle = "rgba(255,255,255,0.35)";
    for (let y = (x * 13) % 40; y < 256; y += 46) {
      g.fillRect(x - 1, y, w + 2, 18);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Falls() {
  const tex = useMemo(() => makeFallMap(), []);
  const mat = useMemo(() => {
    if (!tex) return null;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
      color: "#9fd4ff",
    });
  }, [tex]);
  useFrame((_, dt) => {
    if (tex) tex.offset.y = (tex.offset.y - dt * 0.85) % 1;
  });
  if (!mat) return null;
  // Sit on the near lip (camera looks from +X/+Z) so the falls stay in frame
  const lipZ = TOP_HD - 0.4;
  const lipX = TOP_HW - 0.4;
  return (
    <group>
      <mesh position={[-8.2, -8.1, lipZ]} material={mat} raycast={() => null}>
        <planeGeometry args={[2.4, 15.8, 1, 10]} />
      </mesh>
      <mesh position={[5.6, -7.6, lipZ]} material={mat} raycast={() => null}>
        <planeGeometry args={[1.55, 14.6, 1, 10]} />
      </mesh>
      <mesh
        position={[lipX, -7.8, 1.4]}
        rotation={[0, Math.PI / 2, 0]}
        material={mat}
        raycast={() => null}
      >
        <planeGeometry args={[1.7, 15.2, 1, 10]} />
      </mesh>
      <mesh
        position={[-8.2, -16.1, lipZ + 0.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <circleGeometry args={[2.4, 18]} />
        <meshBasicMaterial color="#f4fbff" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh
        position={[5.6, -15.1, lipZ + 0.15]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <circleGeometry args={[1.7, 16]} />
        <meshBasicMaterial color="#f4fbff" transparent opacity={0.42} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Vines({ ring }: { ring: RingPt[] }) {
  const darkRef = useRef<THREE.InstancedMesh>(null);
  const liteRef = useRef<THREE.InstancedMesh>(null);
  const cardRef = useRef<THREE.InstancedMesh>(null);
  const leafMap = useMemo(() => makeLeafMap(), []);
  const cardMat = useMemo(() => {
    if (!leafMap) return LEAF_MAT_A;
    return new THREE.MeshStandardMaterial({
      map: leafMap,
      alphaMap: leafMap,
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      side: THREE.DoubleSide,
      color: "#d7ffc4",
    });
  }, [leafMap]);

  const tube = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.15, -0.9, 0.2),
      new THREE.Vector3(-0.12, -1.9, 0.28),
      new THREE.Vector3(0.18, -3.1, 0.12),
      new THREE.Vector3(0.04, -4.4, 0.02),
    ]);
    return new THREE.TubeGeometry(curve, 6, 0.11, 4, false);
  }, []);
  const card = useMemo(() => new THREE.PlaneGeometry(0.95, 2.4), []);

  useLayoutEffect(() => {
    const rng = mulberry32(11);
    const dummy = new THREE.Object3D();
    const n = ring.length;
    const place = (mesh: THREE.InstancedMesh | null, count: number, scaleMul: number) => {
      if (!mesh) return;
      for (let i = 0; i < count; i++) {
        const p = ring[Math.floor(rng() * n)];
        const len = 0.85 + rng() * 1.15;
        dummy.position.set(
          p.x + p.nx * (0.2 + rng() * 0.8),
          -0.2 - rng() * 2.2,
          p.z + p.nz * (0.2 + rng() * 0.8),
        );
        dummy.scale.set(0.85 + rng() * 0.7, len * scaleMul, 0.85 + rng() * 0.7);
        dummy.rotation.set(rng() * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.4);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(darkRef.current, 70, 1);
    place(liteRef.current, 48, 0.85);
    if (cardRef.current) {
      for (let i = 0; i < 64; i++) {
        const p = ring[Math.floor(rng() * n)];
        dummy.position.set(
          p.x + p.nx * 0.55,
          -0.6 - rng() * 4.2,
          p.z + p.nz * 0.55,
        );
        dummy.scale.set(0.9 + rng() * 1.1, 1.1 + rng() * 1.8, 1);
        dummy.rotation.set(0, Math.atan2(p.nx, p.nz), (rng() - 0.5) * 0.5);
        dummy.updateMatrix();
        cardRef.current.setMatrixAt(i, dummy.matrix);
      }
      cardRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [ring]);

  return (
    <group>
      <instancedMesh ref={darkRef} args={[tube, LEAF_MAT_A, 70]} raycast={() => null} />
      <instancedMesh ref={liteRef} args={[tube, LEAF_MAT_B, 48]} raycast={() => null} />
      <instancedMesh ref={cardRef} args={[card, cardMat, 64]} raycast={() => null} />
    </group>
  );
}

function TreesAndRocks({ ring }: { ring: RingPt[] }) {
  const boulders = useRef<THREE.InstancedMesh>(null);
  const tufts = useRef<THREE.InstancedMesh>(null);
  const trees = useMemo(() => {
    const rng = mulberry32(4);
    const spots: { x: number; z: number; s: number; light: boolean }[] = [];
    const step = Math.floor(ring.length / 9);
    for (let i = 0; i < 9; i++) {
      const p = ring[(i * step + 2) % ring.length];
      spots.push({
        x: p.x - p.nx * (0.7 + rng() * 0.8),
        z: p.z - p.nz * (0.7 + rng() * 0.8),
        s: 1.7 + rng() * 1.15,
        light: rng() > 0.45,
      });
    }
    return spots;
  }, [ring]);

  useLayoutEffect(() => {
    const rng = mulberry32(21);
    const dummy = new THREE.Object3D();
    const n = ring.length;
    if (boulders.current) {
      for (let i = 0; i < 22; i++) {
        const p = ring[Math.floor(rng() * n)];
        dummy.position.set(
          p.x - p.nx * rng() * 1.4,
          0.12 + rng() * 0.15,
          p.z - p.nz * rng() * 1.4,
        );
        const s = 0.45 + rng() * 0.85;
        dummy.scale.set(s * (0.8 + rng() * 0.5), s * 0.65, s * (0.8 + rng() * 0.5));
        dummy.rotation.set(rng(), rng() * 3, rng());
        dummy.updateMatrix();
        boulders.current.setMatrixAt(i, dummy.matrix);
      }
      boulders.current.instanceMatrix.needsUpdate = true;
    }
    if (tufts.current) {
      for (let i = 0; i < 90; i++) {
        const p = ring[Math.floor(rng() * n)];
        const inward = rng() * 1.6;
        dummy.position.set(p.x - p.nx * inward, 0.12, p.z - p.nz * inward);
        const h = 0.35 + rng() * 0.55;
        dummy.scale.set(0.22 + rng() * 0.2, h, 0.22 + rng() * 0.2);
        dummy.rotation.set(0, rng() * 6, 0);
        dummy.updateMatrix();
        tufts.current.setMatrixAt(i, dummy.matrix);
      }
      tufts.current.instanceMatrix.needsUpdate = true;
    }
  }, [ring]);

  return (
    <group>
      <instancedMesh
        ref={boulders}
        args={[undefined, BOULDER_MAT, 22]}
        raycast={() => null}
      >
        <dodecahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <instancedMesh ref={tufts} args={[undefined, CANOPY_B, 90]} raycast={() => null}>
        <coneGeometry args={[1, 1, 5]} />
      </instancedMesh>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 0.55, 0]} material={TRUNK_MAT} raycast={() => null}>
            <cylinderGeometry args={[0.08, 0.12, 1.1, 6]} />
          </mesh>
          <mesh
            position={[0, 1.25, 0]}
            material={t.light ? CANOPY_B : CANOPY_A}
            raycast={() => null}
          >
            <icosahedronGeometry args={[0.55, 0]} />
          </mesh>
          <mesh
            position={[0.18, 1.55, 0.05]}
            material={t.light ? CANOPY_A : CANOPY_B}
            raycast={() => null}
          >
            <icosahedronGeometry args={[0.38, 0]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Clouds() {
  const puff = useMemo(() => {
    const rng = mulberry32(90);
    return Array.from({ length: 11 }, () => ({
      x: (rng() - 0.5) * 78,
      y: -26 - rng() * 12,
      z: (rng() - 0.5) * 56,
      s: 6 + rng() * 7,
      o: 0.28 + rng() * 0.22,
    }));
  }, []);
  return (
    <group>
      {puff.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} scale={[1, 0.28, 1]} raycast={() => null}>
          <sphereGeometry args={[c.s, 12, 8]} />
          <meshBasicMaterial
            color={i % 2 ? "#c9d2dc" : "#e7edf2"}
            transparent
            opacity={c.o}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function GardenProps() {
  const z = TOP_HD - 2.35;
  return (
    <group>
      {/* Square hedge bed on the near lip, like the reference terrace */}
      <group position={[-3.2, 0.08, z]}>
        {[
          [0, 0, 1.7, 0.28],
          [0, 1.5, 1.7, 0.28],
          [-0.85, 0.75, 0.28, 1.5],
          [0.85, 0.75, 0.28, 1.5],
        ].map(([x, dz, w, d], i) => (
          <mesh key={i} position={[x, 0.28, dz]} material={CANOPY_A} raycast={() => null}>
            <boxGeometry args={[w, 0.42, d]} />
          </mesh>
        ))}
        <mesh position={[0, 0.04, 0.75]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[1.4, 1.2]} />
          <meshStandardMaterial color="#4f9a42" roughness={0.9} />
        </mesh>
      </group>
      <group position={[8.4, 0.08, z + 0.3]}>
        <mesh position={[0, 0.28, 0]} material={WOOD_MAT} raycast={() => null}>
          <boxGeometry args={[1.15, 0.08, 0.36]} />
        </mesh>
        <mesh position={[-0.48, 0.14, 0]} material={WOOD_MAT} raycast={() => null}>
          <boxGeometry args={[0.08, 0.28, 0.32]} />
        </mesh>
        <mesh position={[0.48, 0.14, 0]} material={WOOD_MAT} raycast={() => null}>
          <boxGeometry args={[0.08, 0.28, 0.32]} />
        </mesh>
        <mesh position={[0, 0.48, -0.14]} material={WOOD_MAT} raycast={() => null}>
          <boxGeometry args={[1.15, 0.32, 0.06]} />
        </mesh>
      </group>
    </group>
  );
}

export function FloatingIsland() {
  const { rock, grass, ring } = useMemo(() => buildIsland(), []);
  return (
    <group position={[BUILDING.cx, 0, BUILDING.cz]}>
      <directionalLight position={[28, 4, 32]} intensity={1.65} color="#e4ebf2" />
      <directionalLight position={[-22, -4, 18]} intensity={0.55} color="#9eb0c0" />
      <hemisphereLight args={["#d5ddd4", "#1a1e24", 0.55]} />
      <mesh geometry={rock} material={ROCK_MAT} raycast={() => null} />
      <mesh geometry={grass} material={GRASS_MAT} raycast={() => null} />
      <Vines ring={ring} />
      <TreesAndRocks ring={ring} />
      <Falls />
      <GardenProps />
      <Clouds />
    </group>
  );
}
