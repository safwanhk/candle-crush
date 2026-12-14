"use client";

/* InstancedMesh matrix updates are intentional in the villa scene. */
/* eslint-disable react-hooks/immutability */

import { Billboard, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { COMMONS_WORLD, VENUES, wx, wz } from "@/data/venues";
import { paintDark, plasterWarm } from "@/components/villa/villa3d/materials";
import {
  arcadeFloorTex,
  checkerTex,
  glowMat,
  grassTex,
  mat,
  nightSkyTex,
  planks,
  stoneTex,
} from "@/components/villa/villa3d/textures";
import { CharacterMarkers } from "@/components/villa/villa3d/CharacterMarkers";
import { Debug3DHud } from "@/components/villa/villa3d/characters/Debug3DHud";
import { Building } from "@/components/villa/villa3d/Building";
import { FloatingIsland } from "@/components/villa/villa3d/FloatingIsland";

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
  const leaf = useMemo(() => mat("#3d8a48", { roughness: 0.78 }), []);
  const trunk = useMemo(() => mat("#5a3d28", { roughness: 0.95 }), []);
  // Cloud-cluster canopy — Singularity stylized trees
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
      <CY args={[0.07, 0.1, 1.15, 8]} position={[0, 0.58, 0]} material={trunk} />
      {blobs.map(([x, y, z, r], k) => (
        <mesh key={k} position={[x, y, z]} castShadow material={leaf}>
          <sphereGeometry args={[r, 14, 14]} />
        </mesh>
      ))}
    </group>
  );
}

/** Mesh text zone chip — no Html portals (avoids unmount races) */
function ZoneLabel({
  position,
  label,
}: {
  position: [number, number, number];
  label: string;
}) {
  return (
    <Billboard follow position={position}>
      <Text
        fontSize={0.22}
        color="#f4efe8"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#0a0a0c"
        fillOpacity={0.95}
      >
        {`• ${label.toUpperCase()}`}
      </Text>
    </Billboard>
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
  const m = useMemo(
    () => mat(color, { roughness: 0.88, envMapIntensity: 0.45 }),
    [color],
  );
  const cushion = useMemo(
    () =>
      mat(color, {
        roughness: 0.78,
        metalness: 0.02,
        envMapIntensity: 0.5,
      }),
    [color],
  );
  const leg = useMemo(
    () => mat("#2a2420", { roughness: 0.55, metalness: 0.2 }),
    [],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <B args={[width, 0.42, 0.85]} position={[0, 0.27, 0]} material={m} />
      <B args={[width, 0.5, 0.2]} position={[0, 0.67, -0.33]} material={m} />
      <B args={[0.18, 0.3, 0.85]} position={[-width / 2 + 0.09, 0.57, 0]} material={m} />
      <B args={[0.18, 0.3, 0.85]} position={[width / 2 - 0.09, 0.57, 0]} material={m} />
      <B args={[width - 0.4, 0.12, 0.62]} position={[0, 0.54, 0.06]} material={cushion} />
      <B args={[0.08, 0.22, 0.08]} position={[-width / 2 + 0.16, 0.11, 0.32]} material={leg} />
      <B args={[0.08, 0.22, 0.08]} position={[width / 2 - 0.16, 0.11, 0.32]} material={leg} />
      <B args={[0.08, 0.22, 0.08]} position={[-width / 2 + 0.16, 0.11, -0.32]} material={leg} />
      <B args={[0.08, 0.22, 0.08]} position={[width / 2 - 0.16, 0.11, -0.32]} material={leg} />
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
  const wallM = useMemo(
    () =>
      mat(wallColor, {
        roughness: 0.82,
        metalness: 0.04,
        envMapIntensity: 0.55,
      }),
    [wallColor],
  );
  const baseTrim = useMemo(
    () => mat("#1a1816", { roughness: 0.55, metalness: 0.18, envMapIntensity: 0.7 }),
    [],
  );
  const post = useMemo(
    () => mat("#1c1c1e", { metalness: 0.7, roughness: 0.35 }),
    [],
  );
  const glass = useMemo(
    () =>
      outdoor === "rail"
        ? new THREE.MeshStandardMaterial({
            color: "#c5d8f0",
            roughness: 0.12,
            metalness: 0.15,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
            envMapIntensity: 1.1,
          })
        : null,
    [outdoor],
  );
  const wash = useMemo(() => glowMat("#ffe0bc", 0.95), []);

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
          {/* baseboard trim — reads as interior architecture */}
          <B
            args={[w - 0.2, 0.08, 0.04]}
            position={[0, 0.06, -D + 0.12]}
            material={baseTrim}
            castShadow={false}
          />
          <B
            args={[0.04, 0.08, D - 0.2]}
            position={[-hw + 0.12, 0.06, -D / 2]}
            material={baseTrim}
            castShadow={false}
          />
          <B
            args={[0.04, 0.08, D - 0.2]}
            position={[hw - 0.12, 0.06, -D / 2]}
            material={baseTrim}
            castShadow={false}
          />
          {/* baked ceiling wash replaces per-room pointLights */}
          <B
            args={[w * 0.72, 0.05, D * 0.58]}
            position={[0, 2.55, -D / 2]}
            material={wash}
            castShadow={false}
          />
          {/* secondary rim wash for depth */}
          <B
            args={[w * 0.35, 0.03, D * 0.2]}
            position={[0, 2.48, -D * 0.72]}
            material={glowMat("#fff2e0", 0.55)}
            castShadow={false}
          />
        </>
      )}
      {outdoor === "rail" && glass && (
        <>
          <B args={[w, 1.0, 0.03]} position={[0, 0.5, -D]} material={glass} castShadow={false} />
          <B args={[w, 0.04, 0.06]} position={[0, 1.0, -D]} material={post} />
          <B args={[0.03, 1.0, D]} position={[-hw, 0.5, -D / 2]} material={glass} castShadow={false} />
          <B args={[0.03, 1.0, D]} position={[hw, 0.5, -D / 2]} material={glass} castShadow={false} />
          <B
            args={[w * 0.55, 0.04, 0.04]}
            position={[0, 2.4, -D / 2]}
            material={glowMat("#ffd48a", 1.4)}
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
    </RoomShell>
  );
}

function ArcadeRoom() {
  const venue = VENUES[2];
  const floor = useMemo(
    () => mat("#fff", { map: arcadeFloorTex(), roughness: 0.85 }),
    [],
  );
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
      <ZoneLabel position={[0, 2.85, -2.2]} label="Pump Arcade" />
      {/* Neon wall wash */}
      <B
        args={[6.8, 0.08, 0.08]}
        position={[0, 2.35, -4.7]}
        material={glowMat("#ff3fa4", 2.8)}
        castShadow={false}
      />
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
      <ZoneLabel position={[0, 2.85, -2.2]} label="Observatory" />
      <B args={[5.0, 1.55, 0.06]} position={[0, 1.5, -4.85]} material={sky} castShadow={false} />
      <B
        args={[5.0, 0.06, 0.06]}
        position={[0, 2.35, -4.82]}
        material={glowMat("#8ec8ff", 1.8)}
        castShadow={false}
      />
      <group position={[0.3, 0, -4.2]}>
        <CY args={[0.1, 0.14, 1.5, 28]} position={[0, 1.35, 0.1]} rotation={[-1, 0, 0]} material={mat("#b8913f", { metalness: 0.85, roughness: 0.3 })} />
        <CY args={[0.15, 0.15, 0.06, 16]} position={[0, 1.18, 0]} material={mat("#1c1f27", { metalness: 0.4 })} />
      </group>
      <Sofa position={[2.6, 0, -2.2]} rotationY={-Math.PI / 2} width={0.95} color="#3d4a6b" />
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
      <ZoneLabel position={[0, 2.85, -2.2]} label="The Library" />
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
      <ZoneLabel position={[0, 2.4, -2.0]} label="Park Bench" />
      <B args={[7.2, 0.72, 0.42]} position={[0, 0.36, -4.8]} material={hedge} />
      <B args={[0.42, 0.72, 4.8]} position={[-3.5, 0.36, -2.5]} material={hedge} />
      <B args={[0.42, 0.72, 4.8]} position={[3.5, 0.36, -2.5]} material={hedge} />
      <B args={[1.4, 0.015, 4.6]} position={[0, 0.02, -2.5]} material={mat("#e8e4dc", { roughness: 1 })} castShadow={false} />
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
  const pot = useMemo(() => mat("#f2f0ec", { roughness: 0.55 }), []);
  const leaf = useMemo(() => mat("#3d8a48", { roughness: 0.72 }), []);
  return (
    <group position={position} scale={scale}>
      <CY args={[0.13, 0.16, 0.26, 12]} position={[0, 0.13, 0]} material={pot} />
      <mesh position={[0, 0.48, 0]} castShadow material={leaf}>
        <sphereGeometry args={[0.22, 12, 12]} />
      </mesh>
      <mesh position={[0.1, 0.62, -0.04]} castShadow material={leaf}>
        <sphereGeometry args={[0.14, 10, 10]} />
      </mesh>
      <mesh position={[-0.08, 0.58, 0.06]} castShadow material={leaf}>
        <sphereGeometry args={[0.12, 10, 10]} />
      </mesh>
    </group>
  );
}

function Commons() {
  const check = useMemo(
    () =>
      mat("#fff", {
        map: checkerTex("#6a6a74", "#3d3d46"),
        roughness: 0.22,
        metalness: 0.18,
        envMapIntensity: 0.85,
      }),
    [],
  );
  const corridor = useMemo(
    () =>
      mat("#fff", {
        map: checkerTex("#62626c", "#383840"),
        roughness: 0.24,
        metalness: 0.14,
        envMapIntensity: 0.8,
      }),
    [],
  );
  const wallM = paintDark;
  const wainscot = useMemo(
    () =>
      mat("#14121a", {
        roughness: 0.55,
        metalness: 0.14,
        envMapIntensity: 0.7,
      }),
    [],
  );
  const plasterTrim = plasterWarm;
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
      <ZoneLabel position={[cx, 2.9, cz]} label="Central Lounge" />
      <mesh
        position={[cx, 0.005, cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        material={check}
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
            material={corridor}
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

      {/* Soft floor glow discs — Singularity light pools */}
      {[
        [-3.5, cz - 1.2],
        [2.2, cz + 0.8],
        [x1 - 3.5, cz],
        [0, cz + 2.2],
      ].map(([px, pz], i) => (
        <mesh
          key={`pool-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[px, 0.012, pz]}
        >
          <circleGeometry args={[1.35 + (i % 2) * 0.25, 28]} />
          <meshBasicMaterial
            color={i % 2 === 0 ? "#3c3cfa" : "#8b93ff"}
            transparent
            opacity={i % 2 === 0 ? 0.1 : 0.05}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Lounge key / fill / brand rim — local only, no architecture rebuild */}
      <pointLight
        position={[x0 + 2.4, 2.6, cz]}
        intensity={2.8}
        distance={12}
        decay={2}
        color="#3c3cfa"
      />
      <spotLight
        position={[cx, 3.4, cz - 3.5]}
        angle={0.42}
        penumbra={0.72}
        intensity={1.2}
        distance={18}
        decay={2}
        color="#fff6ee"
        castShadow={false}
      />

      {/* commons ceiling wash */}
      <B
        args={[hallW * 0.62, 0.07, hallD * 0.55]}
        position={[cx, 3.06, cz]}
        material={glowMat("#d8dcf8", 0.72)}
        castShadow={false}
      />
      <B
        args={[hallW * 0.1, 0.04, hallD * 0.88]}
        position={[cx - hallW * 0.24, 3.02, cz]}
        material={glowMat("#4158ff", 0.55)}
        castShadow={false}
      />
      <B
        args={[hallW * 0.1, 0.04, hallD * 0.88]}
        position={[cx + hallW * 0.24, 3.02, cz]}
        material={glowMat("#4158ff", 0.55)}
        castShadow={false}
      />

      {/* west end wall + bottle shelves */}
      <B args={[0.18, 2.7, hallD]} position={[x0 + 0.09, 1.35, cz]} material={wallM} />
      <B
        args={[0.14, 1.05, hallD - 0.4]}
        position={[x0 + 0.22, 0.52, cz]}
        material={wainscot}
        castShadow={false}
      />
      <B
        args={[0.06, 2.55, hallD - 0.5]}
        position={[x0 + 0.24, 2.55, cz]}
        material={plasterTrim}
        castShadow={false}
      />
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

      {/* east fireplace wall + sofas */}
      <B args={[0.18, 2.7, hallD]} position={[x1 - 0.09, 1.35, cz]} material={wallM} />
      <B
        args={[0.14, 1.05, hallD - 0.4]}
        position={[x1 - 0.22, 0.52, cz]}
        material={wainscot}
        castShadow={false}
      />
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
      <Sofa position={[x1 - 2.0, 0, cz - 1.9]} rotationY={0} width={2.2} color="#484e5c" />
      <Sofa position={[x1 - 2.0, 0, cz + 1.9]} rotationY={Math.PI} width={2.2} color="#484e5c" />
      <B args={[1.2, 0.36, 0.7]} position={[x1 - 2.0, 0.18, cz]} material={mat("#2a2420", { roughness: 0.4 })} />
      <CY args={[0.08, 0.06, 0.14, 16]} position={[x1 - 1.9, 0.43, cz]} material={mat("#e9e3d8", { roughness: 0.3 })} />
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
            <Sofa position={[mid, 0, z0 + 0.5]} rotationY={0} width={2.2} color="#3f4552" />
            <Sofa position={[mid, 0, z1 - 0.5]} rotationY={Math.PI} width={2.2} color="#3f4552" />
            <Plant position={[mid - 1.75, 0, z0 + 0.5]} scale={1.15} />
            <Plant position={[mid + 1.75, 0, z0 + 0.5]} scale={1.15} />
            <Plant position={[mid - 1.75, 0, z1 - 0.5]} scale={1.15} />
            <Plant position={[mid + 1.75, 0, z1 - 0.5]} scale={1.15} />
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
            <meshBasicMaterial color="#ff4f7b" wireframe />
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
      {/* Void sits under the cloud bank so the cliff can float */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -70, 0]}
        receiveShadow
        material={mat("#0a0b10", { roughness: 1 })}
      >
        <planeGeometry args={[220, 220]} />
      </mesh>
      <FloatingIsland />
      <Building>
        <Lounge />
      </Building>
    </group>
  );
}
