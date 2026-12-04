"use client";

import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { COMMONS_WORLD, VENUES, wx, wz } from "@/data/venues";
import {
  carpetTex,
  glowMat,
  grassTex,
  mat,
  nightSkyTex,
  planks,
  rugTex,
  stoneTex,
  windowsTex,
} from "@/components/villa/villa3d/textures";
import { CharacterMarkers } from "@/components/villa/villa3d/CharacterMarkers";
import { Building } from "@/components/villa/villa3d/Building";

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
}: {
  args: [number, number, number, number?];
  position?: [number, number, number];
  rotation?: [number, number, number];
  material: THREE.Material;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow material={material}>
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
  const leaf = useMemo(() => mat("#2c5a33", { roughness: 0.8 }), []);
  const trunk = useMemo(() => mat("#4a3322", { roughness: 0.95 }), []);
  return (
    <group position={position} scale={scale}>
      <CY args={[0.08, 0.11, 1.5, 8]} position={[0, 0.75, 0]} material={trunk} />
      {Array.from({ length: 11 }).map((_, k) => {
        const a = (k / 11) * Math.PI * 2;
        const r = 0.15 + (k % 3) * 0.12;
        return (
          <mesh
            key={k}
            position={[Math.cos(a) * r, 1.7 + (k % 4) * 0.12, Math.sin(a) * r]}
            castShadow
            material={leaf}
          >
            <icosahedronGeometry args={[0.35 + (k % 3) * 0.06, 1]} />
          </mesh>
        );
      })}
    </group>
  );
}

function Sofa({
  position,
  rotationY = 0,
  width = 2,
  color = "#56463d",
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  color?: string;
}) {
  const m = useMemo(() => mat(color, { roughness: 0.95 }), [color]);
  const c = useMemo(() => mat(color, { roughness: 0.95 }), [color]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <B args={[width, 0.42, 0.85]} position={[0, 0.27, 0]} material={m} />
      <B args={[width, 0.5, 0.2]} position={[0, 0.67, -0.33]} material={m} />
      <B args={[0.18, 0.3, 0.85]} position={[-width / 2 + 0.09, 0.57, 0]} material={m} />
      <B args={[0.18, 0.3, 0.85]} position={[width / 2 - 0.09, 0.57, 0]} material={m} />
      <B args={[width - 0.4, 0.12, 0.62]} position={[0, 0.54, 0.06]} material={c} />
    </group>
  );
}

function RoomShell({
  venue,
  floorMat,
  wallColor,
  children,
  outdoor,
}: {
  venue: (typeof VENUES)[number];
  floorMat: THREE.Material;
  wallColor: string;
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
  const wallM = useMemo(() => mat(wallColor, { roughness: 0.9 }), [wallColor]);
  const post = useMemo(
    () => mat("#1c1c1e", { metalness: 0.7, roughness: 0.35 }),
    [],
  );
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#bcd4ff",
        roughness: 0.05,
        metalness: 0,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    [],
  );

  return (
    <group position={[cx, 0, top ? z1 : z0]} rotation={[0, top ? 0 : Math.PI, 0]}>
      {/* floor */}
      <mesh
        position={[0, 0.01, -D / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={floorMat}
      >
        <planeGeometry args={[w, D]} />
      </mesh>
      {/* walls */}
      {!outdoor && (
        <>
          <B args={[w, 2.7, 0.14]} position={[0, 1.35, -D + 0.07]} material={wallM} />
          <B args={[0.14, 2.7, D]} position={[-hw + 0.07, 1.35, -D / 2]} material={wallM} />
          <B args={[0.14, 2.7, D]} position={[hw - 0.07, 1.35, -D / 2]} material={wallM} />
          {/* door wall with gap */}
          <B args={[(w - 1.9) / 2, 2.7, 0.14]} position={[-(w + 1.9) / 4, 1.35, -0.07]} material={wallM} />
          <B args={[(w - 1.9) / 2, 2.7, 0.14]} position={[(w + 1.9) / 4, 1.35, -0.07]} material={wallM} />
        </>
      )}
      {outdoor === "rail" && (
        <>
          <B args={[w, 1.0, 0.03]} position={[0, 0.5, -D]} material={glass} castShadow={false} />
          <B args={[w, 0.04, 0.06]} position={[0, 1.0, -D]} material={post} />
          <B args={[0.03, 1.0, D]} position={[-hw, 0.5, -D / 2]} material={glass} castShadow={false} />
          <B args={[0.03, 1.0, D]} position={[hw, 0.5, -D / 2]} material={glass} castShadow={false} />
        </>
      )}
      {children}
      <Html position={[0, 3.05, -D / 2]} center distanceFactor={12} style={{ pointerEvents: "none" }}>
        <div className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[rgba(8,8,10,0.72)] px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-white/85 uppercase backdrop-blur-[4px]">
          <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
          {venue.name}
        </div>
      </Html>
    </group>
  );
}

function CandleDeckRoom() {
  const venue = VENUES[0];
  const floor = useMemo(() => mat("#fff", { map: planks("#6d6256"), roughness: 0.85 }), []);
  const fireRef = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (fireRef.current) {
      const m = fireRef.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 2.2 + 0.6 * Math.sin(s.clock.elapsedTime * 11);
    }
  });
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#2a2a2e" outdoor="rail">
      <Sofa position={[-2.1, 0, -4.2]} color="#e8e2d6" width={1.6} />
      <Sofa position={[2.1, 0, -4.2]} color="#e8e2d6" width={1.6} />
      <B args={[1.2, 0.38, 0.55]} position={[0, 0.19, -4.3]} material={mat("#3b3b3f")} />
      <mesh ref={fireRef} position={[0, 0.5, -4.3]} material={glowMat("#ff6a2a", 2.8)}>
        <coneGeometry args={[0.12, 0.28, 8]} />
      </mesh>
      <pointLight position={[0, 2.3, -2.5]} intensity={16} distance={9} color="#ffc27a" />
      {/* string lights on four corner poles */}
      {(
        [
          [-3.4, -4.8],
          [3.4, -4.8],
          [3.4, -0.3],
          [-3.4, -0.3],
        ] as [number, number][]
      ).map(([x, z]) => (
        <CY key={`${x}-${z}`} args={[0.03, 0.035, 2.7, 10]} position={[x, 1.35, z]} material={mat("#1c1c1e", { metalness: 0.6 })} />
      ))}
      {Array.from({ length: 36 }).map((_, i) => {
        const edge = Math.floor(i / 12);
        const t = (i % 12) / 12;
        const poles: [number, number][] = [
          [-3.4, -4.8],
          [3.4, -4.8],
          [3.4, -0.3],
          [-3.4, -0.3],
        ];
        const a = poles[edge];
        const b = poles[(edge + 1) % 4];
        if (edge === 3) return null;
        return (
          <mesh
            key={i}
            position={[
              a[0] + (b[0] - a[0]) * t,
              2.55 - Math.sin(t * Math.PI) * 0.35,
              a[1] + (b[1] - a[1]) * t,
            ]}
            material={glowMat("#ffd48a", 3)}
          >
            <sphereGeometry args={[0.045, 8, 8]} />
          </mesh>
        );
      })}
      <B args={[0.6, 0.55, 0.6]} position={[-3.2, 0.27, -1.4]} material={mat("#cfc9bd", { roughness: 0.9 })} />
      <Tree position={[-3.2, 0.55, -1.4]} scale={0.62} />
      <B args={[0.6, 0.55, 0.6]} position={[3.2, 0.27, -3.1]} material={mat("#cfc9bd", { roughness: 0.9 })} />
      <Tree position={[3.2, 0.55, -3.1]} scale={0.62} />
    </RoomShell>
  );
}

function CafeRoom() {
  const venue = VENUES[1];
  const floor = useMemo(() => mat("#fff", { map: planks("#8a5a36"), roughness: 0.55 }), []);
  const wood = useMemo(() => mat("#3b2416", { roughness: 0.55 }), []);
  const marble = useMemo(() => mat("#ece8e1", { roughness: 0.25 }), []);
  const cakes = ["#f2d7e6", "#6b3b22", "#fff4d6", "#e9b6a0"];
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#d8c6a6">
      <B args={[3.8, 1.0, 0.62]} position={[0.5, 0.5, -4.5]} material={wood} />
      <B args={[3.9, 0.05, 0.7]} position={[0.5, 1.02, -4.5]} material={marble} />
      <B args={[0.5, 0.42, 0.38]} position={[-0.7, 1.26, -4.55]} material={mat("#b9bdc4", { metalness: 0.8, roughness: 0.25 })} />
      <B args={[0.05, 0.05, 0.02]} position={[-0.82, 1.5, -4.35]} material={glowMat("#ff5a3c", 2)} castShadow={false} />
      <B args={[0.05, 0.05, 0.02]} position={[-0.7, 1.5, -4.35]} material={glowMat("#5cff9a", 2)} castShadow={false} />
      {cakes.map((c, k) => (
        <CY key={c} args={[0.1, 0.1, 0.1, 20]} position={[1.08 + k * 0.28, 1.12, -4.5]} material={mat(c)} />
      ))}
      {[-1, 1].map((sx) =>
        [-1.75, -3.25].map((tz) => (
          <group key={`${sx}-${tz}`}>
            <CY args={[0.025, 0.04, 0.72, 10]} position={[sx * 2.9, 0.36, tz]} material={mat("#202020", { metalness: 0.5 })} />
            <CY args={[0.3, 0.3, 0.035, 28]} position={[sx * 2.9, 0.74, tz]} material={marble} />
            <CY args={[0.04, 0.035, 0.08, 16]} position={[sx * 2.9 + 0.08, 0.8, tz - 0.05]} material={mat("#fff", { roughness: 0.3 })} />
            <B args={[0.28, 0.42, 0.28]} position={[sx * 2.9, 0.21, tz - 0.52]} material={mat("#2a2420")} />
            <B args={[0.28, 0.42, 0.28]} position={[sx * 2.9, 0.21, tz + 0.52]} material={mat("#2a2420")} />
          </group>
        )),
      )}
      <Plant position={[-3.2, 0, -0.45]} />
      <Plant position={[3.2, 0, -0.45]} />
      <pointLight position={[0, 2.5, -2.5]} intensity={22} distance={10} color="#ffc98a" />
    </RoomShell>
  );
}

function ArcadeRoom() {
  const venue = VENUES[2];
  const floor = useMemo(() => mat("#fff", { map: carpetTex(), roughness: 1 }), []);
  const body = useMemo(() => mat("#1b1330", { roughness: 0.5 }), []);
  const colors = ["#ff3fa4", "#2ee6ff", "#ffe14a", "#9b5bff", "#4dff8f"];
  const screens = useRef<THREE.Mesh[]>([]);
  useFrame((s) => {
    screens.current.forEach((m, k) => {
      if (!m) return;
      const matl = m.material as THREE.MeshStandardMaterial;
      matl.emissiveIntensity = 1.6 + 0.5 * Math.sin(s.clock.elapsedTime * 3 + k * 1.3);
    });
  });
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#2a1746">
      {colors.map((c, k) => {
        const x = -1.9 + k * 0.95;
        const gz = -4.4;
        return (
          <group key={c}>
            <B args={[0.74, 1.85, 0.66]} position={[x, 0.92, gz]} material={body} />
            <mesh
              ref={(el) => {
                if (el) screens.current[k] = el;
              }}
              position={[x, 1.12, gz + 0.335]}
              material={glowMat(c, 1.9)}
            >
              <boxGeometry args={[0.56, 0.42, 0.02]} />
            </mesh>
            <B args={[0.66, 0.16, 0.02]} position={[x, 1.66, gz + 0.335]} material={glowMat(colors[(k + 2) % 5], 2.2)} castShadow={false} />
            <B args={[0.7, 0.08, 0.26]} position={[x, 0.92, gz + 0.43]} material={mat("#0d0d12")} />
          </group>
        );
      })}
      {/* claw + photo booth */}
      <B args={[0.8, 0.8, 0.8]} position={[2.9, 0.4, -4.4]} material={mat("#e8e8ee", { roughness: 0.3 })} />
      <B args={[0.82, 0.2, 0.82]} position={[2.9, 1.65, -4.4]} material={glowMat("#ff3fa4", 1.8)} castShadow={false} />
      <B args={[0.9, 2.0, 0.9]} position={[-2.9, 1.0, -4.35]} material={mat("#141019")} />
      <B args={[0.92, 0.12, 0.92]} position={[-2.9, 2.05, -4.35]} material={glowMat("#2ee6ff", 1.6)} castShadow={false} />
      {[-1, 1].map((sx) =>
        [-1.6, -2.9].map((tz) => (
          <group key={`pb-${sx}-${tz}`}>
            <B args={[0.62, 0.85, 1.2]} position={[sx * 3.0, 0.42, tz]} material={mat("#20142f")} />
            <B args={[0.56, 0.02, 1.1]} position={[sx * 3.0, 0.86, tz]} material={glowMat(colors[sx > 0 ? 1 : 3], 1.2)} castShadow={false} />
          </group>
        )),
      )}
      <pointLight position={[0, 2.4, -2.5]} intensity={20} distance={9} color="#b04dff" />
    </RoomShell>
  );
}

function ObservatoryRoom() {
  const venue = VENUES[3];
  const floor = useMemo(
    () => mat("#fff", { map: stoneTex("#1d2438"), roughness: 0.35, metalness: 0.1 }),
    [],
  );
  const sky = useMemo(() => mat("#fff", { map: nightSkyTex() }), []);
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#18203a">
      <B args={[5.0, 1.55, 0.06]} position={[0, 1.5, -4.85]} material={sky} castShadow={false} />
      <group position={[0.3, 0, -4.2]}>
        <CY args={[0.1, 0.14, 1.5, 28]} position={[0, 1.35, 0.1]} rotation={[-1, 0, 0]} material={mat("#b8913f", { metalness: 0.85, roughness: 0.3 })} />
        <CY args={[0.15, 0.15, 0.06, 16]} position={[0, 1.18, 0]} material={mat("#1c1f27", { metalness: 0.4 })} />
      </group>
      <Sofa position={[2.6, 0, -2.2]} rotationY={-Math.PI / 2} width={0.95} color="#3d4a6b" />
      <pointLight position={[0.5, 2.4, -2.5]} intensity={16} distance={9} color="#8aa8ff" />
    </RoomShell>
  );
}

function ServerRoom() {
  const venue = VENUES[4];
  const floor = useMemo(
    () => mat("#fff", { map: stoneTex("#3a3f47"), roughness: 0.5, metalness: 0.2 }),
    [],
  );
  const rack = useMemo(() => mat("#14181c", { metalness: 0.6, roughness: 0.4 }), []);
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#13262b">
      {[-1, 1].map((s) =>
        [0, 1, 2].map((k) => (
          <group key={`${s}-${k}`}>
            <B args={[0.6, 2.05, 0.9]} position={[s * (1.4 + k * 0.72), 1.02, -0.6]} material={rack} />
            {Array.from({ length: 7 }).map((_, i) => (
              <B
                key={i}
                args={[0.06, 0.025, 0.025]}
                position={[s * (1.4 + k * 0.72) + s * 0.3, 0.35 + i * 0.24, -0.2]}
                material={glowMat(i % 2 ? "#4ef0a8" : "#5aa8ff", 1.4)}
                castShadow={false}
              />
            ))}
          </group>
        )),
      )}
      <B args={[2.4, 0.74, 0.7]} position={[0, 0.37, -4.3]} material={mat("#1e2328")} />
      <pointLight position={[0, 2.5, -2.5]} intensity={16} distance={9} color="#58d8ff" />
    </RoomShell>
  );
}

function DanceRoom() {
  const venue = VENUES[5];
  const floor = useMemo(() => mat("#0d0d10", { roughness: 0.3, metalness: 0.2 }), []);
  const tiles = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const nx = 7;
  const nz = 4;
  useFrame((s) => {
    const im = tiles.current;
    if (!im) return;
    const step = Math.floor(s.clock.elapsedTime / 0.4);
    let i = 0;
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < nz; b++) {
        const h = ((a * 3 + b * 5 + step) % 7) / 7;
        color.setHSL(h, 0.9, (a + b + step) % 3 ? 0.18 : 0.42);
        im.setColorAt(i, color);
        i++;
      }
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#121216">
      <instancedMesh ref={tiles} args={[undefined, undefined, nx * nz]}>
        <boxGeometry args={[0.73, 0.02, 0.67]} />
        <meshBasicMaterial color="#ffffff" />
        {/* positions set once */}
      </instancedMesh>
      <InitDanceTiles tiles={tiles} dummy={dummy} nx={nx} nz={nz} />
      <B args={[2.2, 1.0, 0.6]} position={[0, 0.5, -4.5]} material={mat("#151518")} />
      <B args={[2.2, 0.04, 0.02]} position={[0, 0.85, -4.8]} material={glowMat("#ff4f7b", 1.6)} castShadow={false} />
      {[-1, 1].map((s) => (
        <group key={`sp-${s}`} position={[s * 2.0, 0, -0.45]}>
          <B args={[0.65, 1.7, 0.5]} position={[0, 0.85, 0]} material={mat("#0e0e10")} />
          <CY args={[0.2, 0.2, 0.04, 24]} position={[0, 0.45, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={mat("#26262b", { roughness: 0.4 })} />
          <CY args={[0.13, 0.13, 0.04, 24]} position={[0, 1.15, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={mat("#26262b", { roughness: 0.4 })} />
        </group>
      ))}
      <DiscoBall />
      <pointLight position={[-1.5, 2.3, -2.5]} intensity={14} distance={8} color="#ff4fa8" />
      <pointLight position={[1.5, 2.3, -2.5]} intensity={14} distance={8} color="#4f8bff" />
    </RoomShell>
  );
}

function DiscoBall() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.8;
  });
  return (
    <mesh ref={ref} position={[0, 2.25, -2.4]} material={mat("#e6e6f0", { metalness: 1, roughness: 0.12 })}>
      <sphereGeometry args={[0.2, 16, 16]} />
    </mesh>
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
  useMemo(() => {
    // deferred to frame 0 via layout effect pattern
  }, []);
  useFrame(() => {
    const im = tiles.current;
    if (!im || im.userData.ready) return;
    const sx = 0.78;
    const sz = 0.72;
    let i = 0;
    for (let a = 0; a < nx; a++) {
      for (let b = 0; b < nz; b++) {
        dummy.position.set(-((nx - 1) / 2) * sx + a * sx, 0.012, -1.0 - sz / 2 - b * sz);
        dummy.updateMatrix();
        im.setMatrixAt(i++, dummy.matrix);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    im.userData.ready = true;
  });
  return null;
}

function LibraryRoom() {
  const venue = VENUES[6];
  const floor = useMemo(() => mat("#fff", { map: planks("#5b3a22", 15), roughness: 0.6 }), []);
  const wood = useMemo(() => mat("#3a2716", { roughness: 0.6 }), []);
  const books = ["#8c3b2e", "#2f4d7a", "#c79a3c", "#3f6b48", "#5b3f78", "#cfc6b4"];
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#1e3a2d">
      {[-2.45, 2.45].map((x) => (
        <group key={x} position={[x, 0, -0.3]} rotation={[0, Math.PI, 0]}>
          <B args={[2.0, 2.3, 0.04]} position={[0, 1.15, -0.17]} material={wood} />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <B key={r} args={[2.0, 0.035, 0.38]} position={[0, 0.08 + r * 0.43, 0]} material={wood} />
          ))}
          {Array.from({ length: 40 }).map((_, i) => (
            <B
              key={i}
              args={[0.05, 0.28, 0.22]}
              position={[-0.85 + (i % 10) * 0.18, 0.3 + Math.floor(i / 10) * 0.43, 0.02]}
              material={mat(books[i % books.length])}
            />
          ))}
        </group>
      ))}
      <Sofa position={[-1.0, 0, -4.2]} width={0.95} color="#6b2f2a" />
      <Sofa position={[1.0, 0, -4.2]} width={0.95} color="#6b2f2a" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2.4]} receiveShadow material={mat("#6b2a2a", { roughness: 1 })}>
        <planeGeometry args={[3.6, 2.2]} />
      </mesh>
      <pointLight position={[0.6, 2.2, -2.5]} intensity={16} distance={9} color="#ffb27a" />
    </RoomShell>
  );
}

function ParkRoom() {
  const venue = VENUES[7];
  const floor = useMemo(() => mat("#fff", { map: grassTex(), roughness: 1 }), []);
  const wood = useMemo(() => mat("#7a5230", { roughness: 0.8 }), []);
  const iron = useMemo(() => mat("#1d1d1f", { metalness: 0.6, roughness: 0.4 }), []);
  const hedge = useMemo(() => mat("#2a4f30", { roughness: 1 }), []);
  const flowers = ["#ff6b8a", "#ffd166", "#f4f1ea", "#b57bff", "#ff8c42"];
  return (
    <RoomShell venue={venue} floorMat={floor} wallColor="#1a2a1a" outdoor="hedge">
      <B args={[7.2, 0.72, 0.42]} position={[0, 0.36, -4.8]} material={hedge} />
      <B args={[0.42, 0.72, 4.8]} position={[-3.5, 0.36, -2.5]} material={hedge} />
      <B args={[0.42, 0.72, 4.8]} position={[3.5, 0.36, -2.5]} material={hedge} />
      <B args={[1.4, 0.015, 4.6]} position={[0, 0.02, -2.5]} material={mat("#8b8173", { roughness: 1 })} castShadow={false} />
      <group position={[-2.0, 0, -0.85]} rotation={[0, Math.PI, 0]}>
        {[0, 1, 2, 3].map((k) => (
          <B key={k} args={[1.7, 0.035, 0.09]} position={[0, 0.44, -0.16 + k * 0.11]} material={wood} />
        ))}
        {[0, 1, 2].map((k) => (
          <B
            key={`bk-${k}`}
            args={[1.7, 0.09, 0.035]}
            position={[0, 0.55 + k * 0.12, -0.25]}
            rotation={[-0.15, 0, 0]}
            material={wood}
          />
        ))}
        <B args={[0.05, 0.44, 0.45]} position={[-0.75, 0.22, 0]} material={iron} />
        <B args={[0.05, 0.44, 0.45]} position={[0.75, 0.22, 0]} material={iron} />
      </group>
      <Tree position={[2.6, 0, -1.0]} scale={1.05} />
      <Tree position={[2.6, 0, -3.4]} scale={0.85} />
      <CY args={[0.04, 0.06, 2.5, 12]} position={[-3.0, 1.25, -2.6]} material={iron} />
      <mesh position={[-3.0, 2.55, -2.6]} material={glowMat("#ffe2a8", 2.5)}>
        <sphereGeometry args={[0.13, 12, 12]} />
      </mesh>
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh
          key={i}
          position={[-2.8 + (i % 8) * 0.7, 0.12, -4.55 + Math.floor(i / 8) * 0.18]}
          material={mat(flowers[i % flowers.length], { roughness: 0.8 })}
        >
          <sphereGeometry args={[0.06, 8, 6]} />
        </mesh>
      ))}
      <pointLight position={[-3.0, 2.4, -2.6]} intensity={12} distance={7} color="#ffd89a" />
    </RoomShell>
  );
}

function Plant({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const pot = useMemo(() => mat("#3a3530", { roughness: 0.9 }), []);
  const leaf = useMemo(() => mat("#2f6b3a", { roughness: 0.75 }), []);
  return (
    <group position={position} scale={scale}>
      <CY args={[0.14, 0.18, 0.28, 12]} position={[0, 0.14, 0]} material={pot} />
      <mesh position={[0, 0.55, 0]} castShadow material={leaf}>
        <icosahedronGeometry args={[0.28, 1]} />
      </mesh>
      <mesh position={[0.12, 0.7, -0.05]} castShadow material={leaf}>
        <icosahedronGeometry args={[0.18, 1]} />
      </mesh>
    </group>
  );
}

function Commons() {
  const stone = useMemo(
    () =>
      mat("#fff", {
        map: stoneTex("#3d3935"),
        roughness: 0.38,
        metalness: 0.05,
      }),
    [],
  );
  const rug = useMemo(() => mat("#fff", { map: rugTex(), roughness: 1 }), []);
  const wallM = useMemo(() => mat("#2c2a2e", { roughness: 0.9 }), []);
  const { x0, x1, z0, z1 } = COMMONS_WORLD;
  const cz = (z0 + z1) / 2;
  const cx = (x0 + x1) / 2;
  const hallW = x1 - x0;
  const hallD = z1 - z0;
  const fireRef = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (fireRef.current) {
      const m = fireRef.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity =
        2.2 + 0.6 * Math.sin(s.clock.elapsedTime * 9) * Math.sin(s.clock.elapsedTime * 4.1);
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
      <mesh
        position={[cx, 0.005, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={stone}
      >
        <planeGeometry args={[hallW, hallD]} />
      </mesh>

      {VENUES.map((v) => {
        const vcx = (wx(v.x) + wx(v.x + v.w)) / 2;
        const top = v.y < 422;
        const za = top ? wz(v.y + v.h) : z1;
        const zb = top ? z0 : wz(v.y);
        return (
          <mesh
            key={v.id}
            position={[vcx, 0.006, (za + zb) / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
            material={stone}
          >
            <planeGeometry args={[1.9, Math.abs(zb - za) + 0.02]} />
          </mesh>
        );
      })}

      {/* south entrance path */}
      <mesh
        position={[0.14, -0.005, z1 + 4.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={mat("#2e2b28", { roughness: 0.9 })}
      >
        <planeGeometry args={[2.4, 9]} />
      </mesh>

      {/* concentric lounge rug */}
      <mesh
        position={[0, 0.01, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={rug}
      >
        <circleGeometry args={[3.4, 64]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, cz]}>
        <ringGeometry args={[3.15, 3.35, 64]} />
        <meshBasicMaterial color="#c9b4ff" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, cz]}>
        <ringGeometry args={[2.35, 2.5, 64]} />
        <meshBasicMaterial color="#9b6dff" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 2.8, cz]} intensity={6} distance={7} color="#b794ff" />

      {/* west end wall + bottle shelves */}
      <B args={[0.18, 2.7, hallD]} position={[x0 + 0.09, 1.35, cz]} material={wallM} />
      {[0, 1, 2, 3].map((k) => (
        <B
          key={`sh-${k}`}
          args={[0.26, 0.04, 4.2]}
          position={[x0 + 0.28, 0.95 + k * 0.32, cz]}
          material={mat("#3a2a1e", { roughness: 0.6 })}
          castShadow={false}
        />
      ))}
      {Array.from({ length: 28 }).map((_, i) => {
        const row = i % 4;
        const col = Math.floor(i / 4);
        const colors = ["#7fd1b9", "#e2b15b", "#b8453a", "#9fb7e0", "#efe6d0"];
        return (
          <CY
            key={`bt-${i}`}
            args={[0.03, 0.035, 0.24, 8]}
            position={[
              x0 + 0.28,
              0.99 + row * 0.32 + 0.12,
              cz - 1.9 + col * 0.55,
            ]}
            material={mat(colors[i % 5], { roughness: 0.15, transparent: true, opacity: 0.85 })}
          />
        );
      })}
      <B
        args={[0.02, 0.02, 4.2]}
        position={[x0 + 0.22, 2.3, cz]}
        material={glowMat("#ffb070", 1.4)}
        castShadow={false}
      />

      {/* bar + stools */}
      <group position={[x0 + 1.75, 0, cz]}>
        <B args={[0.7, 1.05, 4.6]} position={[0, 0.525, 0]} material={mat("#20160f", { roughness: 0.5 })} />
        <B args={[0.8, 0.05, 4.7]} position={[0, 1.075, 0]} material={mat("#d9d2c6", { roughness: 0.2 })} />
        <B
          args={[0.02, 0.03, 4.5]}
          position={[0.36, 0.95, 0]}
          material={glowMat("#ffb070", 1.2)}
          castShadow={false}
        />
        {Array.from({ length: 5 }).map((_, k) => {
          const z = -1.8 + k * 0.9;
          return (
            <group key={k}>
              <CY args={[0.03, 0.03, 0.75, 10]} position={[0.75, 0.375, z]} material={mat("#1a1a1a", { metalness: 0.6 })} />
              <CY args={[0.19, 0.19, 0.06, 20]} position={[0.75, 0.78, z]} material={mat("#b8875a", { roughness: 0.5 })} />
            </group>
          );
        })}
        {[0, 1, 2].map((k) => (
          <CY
            key={`gl-${k}`}
            args={[0.035, 0.03, 0.12, 12]}
            position={[0, 1.16, -1.2 + k * 1.1]}
            material={mat("#fff", { transparent: true, opacity: 0.5, roughness: 0.05 })}
          />
        ))}
      </group>
      <pointLight position={[x0 + 2.2, 2.6, cz]} intensity={22} distance={10} color="#ffb070" />

      {/* east fireplace wall + sofas */}
      <B args={[0.18, 2.7, hallD]} position={[x1 - 0.09, 1.35, cz]} material={wallM} />
      <B
        args={[0.35, 1.2, 2.2]}
        position={[x1 - 0.35, 0.6, cz]}
        material={mat("#8d877e", { roughness: 0.95 })}
      />
      <B
        args={[0.05, 0.6, 1.2]}
        position={[x1 - 0.55, 0.5, cz]}
        material={mat("#141210")}
        castShadow={false}
      />
      <mesh ref={fireRef} position={[x1 - 0.58, 0.42, cz]} material={glowMat("#ff7a2a", 2.6)}>
        <boxGeometry args={[0.05, 0.28, 1.0]} />
      </mesh>
      <Sofa position={[x1 - 2.0, 0, cz - 1.9]} rotationY={0} width={2.2} color="#4a4f5a" />
      <Sofa position={[x1 - 2.0, 0, cz + 1.9]} rotationY={Math.PI} width={2.2} color="#4a4f5a" />
      <B args={[1.2, 0.36, 0.7]} position={[x1 - 2.0, 0.18, cz]} material={mat("#2a2420", { roughness: 0.4 })} />
      <CY args={[0.08, 0.06, 0.14, 16]} position={[x1 - 1.9, 0.43, cz]} material={mat("#e9e3d8", { roughness: 0.3 })} />
      <pointLight position={[x1 - 2.0, 2.6, cz]} intensity={18} distance={10} color="#ffcc90" />
      <CY args={[0.04, 0.05, 1.6, 10]} position={[x1 - 0.5, 0.8, cz - 3.4]} material={mat("#1d1d1f", { metalness: 0.5 })} />
      <mesh position={[x1 - 0.5, 1.75, cz - 3.4]} material={glowMat("#ffe2a8", 2)}>
        <sphereGeometry args={[0.09, 10, 10]} />
      </mesh>
      <CY args={[0.04, 0.05, 1.6, 10]} position={[x1 - 0.5, 0.8, cz + 3.4]} material={mat("#1d1d1f", { metalness: 0.5 })} />
      <mesh position={[x1 - 0.5, 1.75, cz + 3.4]} material={glowMat("#ffe2a8", 2)}>
        <sphereGeometry args={[0.09, 10, 10]} />
      </mesh>

      {/* benches + plants between corridors */}
      {topCxs.slice(0, -1).map((mx, k) => {
        const mid = (mx + topCxs[k + 1]) / 2;
        return (
          <group key={`bn-${k}`}>
            <Sofa position={[mid, 0, z0 + 0.5]} rotationY={0} width={2.2} color="#3a3530" />
            <Sofa position={[mid, 0, z1 - 0.5]} rotationY={Math.PI} width={2.2} color="#3a3530" />
            <Plant position={[mid - 1.75, 0, z0 + 0.5]} scale={1.15} />
            <Plant position={[mid + 1.75, 0, z0 + 0.5]} scale={1.15} />
            <Plant position={[mid - 1.75, 0, z1 - 0.5]} scale={1.15} />
            <Plant position={[mid + 1.75, 0, z1 - 0.5]} scale={1.15} />
          </group>
        );
      })}

      <pointLight position={[0, 3.3, cz]} intensity={28} distance={18} color="#ffd7a8" />

      <Html
        position={[x0 + 7.5, 0.05, cz - 3.7]}
        center
        distanceFactor={14}
        style={{ pointerEvents: "none" }}
      >
        <div className="font-mono text-[11px] tracking-[0.12em] text-white/40 uppercase">
          The Commons
        </div>
      </Html>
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

function CityGrounds() {
  const win = useMemo(() => windowsTex(3), []);
  const city = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; a: number }[] = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + (k % 5) * 0.04;
      const r = 64 + (k % 5) * 5;
      out.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        w: 7 + (k % 4) * 1.2,
        h: 16 + (k % 6) * 3.2,
        a: -a,
      });
    }
    return out;
  }, []);

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.28, 0]}
        receiveShadow
        material={mat("#07080b", { roughness: 1 })}
      >
        <planeGeometry args={[400, 400]} />
      </mesh>
      {city.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, b.h / 2 - 0.14, b.z]}
          rotation={[0, b.a, 0]}
          castShadow={false}
          receiveShadow={false}
        >
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial
            color="#0b0d12"
            emissive="#ffffff"
            emissiveMap={win}
            emissiveIntensity={0.55}
            roughness={0.9}
          />
        </mesh>
      ))}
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
      <CharacterMarkers />
    </group>
  );
}

export function House() {
  return (
    <group>
      <CityGrounds />
      <Building>
        <Lounge />
      </Building>
    </group>
  );
}
