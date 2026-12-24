"use client";

import { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { BUILDING, VENUES, wx } from "@/data/venues";
import { CharacterMarkers } from "@/components/villa/villa3d/CharacterMarkers";
import { ElevatorShaft } from "@/components/villa/villa3d/ElevatorShaft";
import { Debug3DHud } from "@/components/villa/villa3d/characters/Debug3DHud";
import { walkPoseRef } from "@/lib/walkPose";

/** Built and light-baked by blender/build.py; edit the scripts there, not the file. */
const MODEL = "/models/castoria-tower.glb";

/** Interior mesh groups by floor index. */
const INTERIORS = ["cafe", "gym", "villa", "sky"] as const;

/* Vertex colours hold finished light: rgb is a square root, alpha the range. */
const VERT = /* glsl */ `
  attribute vec4 color;
  uniform float uGain;
  varying vec3 vLight;
  #ifdef REFLECT
    varying vec3 vN;
    varying vec3 vView;
  #endif
  void main() {
    vLight = color.rgb * color.rgb * color.a * 8.0 * uGain;
    vec4 world = modelMatrix * vec4(position, 1.0);
    #ifdef REFLECT
      vN = normalize(mat3(modelMatrix) * normal);
      vView = world.xyz - cameraPosition;
    #endif
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vLight;
  uniform vec3 uSheen;
  uniform float uOpacity;
  #ifdef REFLECT
    varying vec3 vN;
    varying vec3 vView;
  #endif
  void main() {
    vec3 col = vLight;
    float a = uOpacity;
    #ifdef REFLECT
      vec3 v = normalize(vView);
      vec3 n = normalize(vN);
      float f = pow(1.0 - min(1.0, abs(dot(v, n))), 4.0);
      vec3 r = reflect(v, n);
      float band = smoothstep(-0.5, 0.15, r.y) * (1.0 - 0.6 * smoothstep(0.2, 0.9, r.y));
      col += uSheen * (0.05 + 0.95 * f) * band;
      #ifdef GLASS
        col = uSheen * (0.12 + f) * band;
        a = uOpacity + 0.35 * f;
      #endif
    #endif
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Brightness of the baked light, by part of the model. */
const GAIN: Record<string, number> = {
  ext: 2.4,
  sky: 2.2,
  rocks: 2.4,
  lift: 2.4,
  cafe: 1.45,
  gym: 1.9,
  villa: 2.6,
};

function makeMaterial(part: string, kind: string, inside: boolean) {
  const glass = kind === "glass";
  const reflect = glass || kind === "gloss";
  const gain = kind === "glow" ? 1 : GAIN[part] * (kind === "leaf" ? 2.2 : 1);
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines: {
      ...(reflect ? { REFLECT: "" } : {}),
      ...(glass ? { GLASS: "" } : {}),
    },
    uniforms: {
      uGain: { value: gain },
      uSheen: {
        value: glass
          ? new THREE.Color(0.2, 0.16, 0.5)
          : inside
            ? new THREE.Color(0.2, 0.15, 0.13)
            : new THREE.Color(0.17, 0.11, 0.42),
      },
      uOpacity: { value: glass ? 0.07 : 1 },
    },
    transparent: glass,
    depthWrite: !glass,
    side: glass || kind === "leaf" ? THREE.DoubleSide : THREE.FrontSide,
  });
}

interface TowerParts {
  group: THREE.Group;
  rocks: THREE.Mesh[];
  interiors: THREE.Mesh[][];
  rooms: [THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, number][];
}

/** Dress the loaded geometry in the baked-light materials. */
function assemble(source: THREE.Object3D): TowerParts {
  const parts: TowerParts = {
    group: new THREE.Group(),
    rocks: [],
    interiors: [[], [], [], []],
    rooms: [],
  };
  source.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const [part, kind] = o.name.split("_");
    const floor = INTERIORS.indexOf(part as (typeof INTERIORS)[number]);
    const mesh = new THREE.Mesh(
      o.geometry,
      makeMaterial(part, kind, floor >= 0 && floor < 3),
    );
    mesh.name = o.name;
    mesh.position.copy(o.position);
    mesh.scale.copy(o.scale);
    mesh.renderOrder = kind === "glass" ? 5 : 0;
    parts.group.add(mesh);
    if (part === "rocks") parts.rocks.push(mesh);
    if (floor >= 0 && floor < 3 && kind !== "glow") {
      parts.rooms.push([mesh, mesh.material.uniforms.uGain.value]);
    }
    if (floor >= 0) parts.interiors[floor].push(mesh);
  });
  return parts;
}

function animate(parts: TowerParts, time: number, eye: THREE.Vector3) {
  const visiting = eye.x > BUILDING.x0 && eye.x < BUILDING.x1 && eye.z > BUILDING.z0 && eye.z < BUILDING.z1 && eye.y < BUILDING.floorH * 3;
  for (const [mesh, gain] of parts.rooms) {
    // Rooms glow through the glass from outside; inside, light is natural.
    mesh.material.uniforms.uGain.value = visiting ? gain : gain * 2.2;
  }
  for (const r of parts.rocks) {
    r.userData.baseY ??= r.position.y;
    r.position.y = r.userData.baseY + Math.sin(time * 0.5) * 0.28;
  }
  // Solid ceilings hide the other storeys, so only draw the one being visited.
  const pose = walkPoseRef.current;
  const level = pose ? pose.y / BUILDING.floorH : -1;
  const settled = pose !== null && Math.abs(level - Math.round(level)) < 0.02;
  parts.interiors.forEach((meshes, i) => {
    const show = !settled || Math.round(level) === i;
    for (const m of meshes) m.visible = show;
  });
}

function TowerModel() {
  const { scene } = useGLTF(MODEL, false, false);
  const parts = useMemo(() => assemble(scene), [scene]);
  useFrame((s) => animate(parts, s.clock.elapsedTime, s.camera.position));
  return <primitive object={parts.group} dispose={null} />;
}

/** The lit directory on the front wall: choose a floor to walk into it. */
function DirectoryButtons() {
  const [hover, setHover] = useState(-1);
  const row = 2.125;
  return (
    <group position={[BUILDING.cx + 14.6, 0.75, BUILDING.z1 + 0.27]}>
      {INTERIORS.map((id, i) => (
        <mesh
          key={id}
          position={[0, row * (i + 0.5), 0]}
          onClick={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "";
            window.dispatchEvent(
              new CustomEvent("cc-enter-building-floor", {
                detail: { floor: i },
              }),
            );
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(i);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHover((h) => (h === i ? -1 : h));
            document.body.style.cursor = "";
          }}
        >
          <planeGeometry args={[6.9, row - 0.06]} />
          <meshBasicMaterial
            color="#ff9a4d"
            transparent
            opacity={hover === i ? 0.16 : 0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function RoomLabels() {
  return VENUES.map((v) => {
    const x = wx(v.x + v.w / 2);
    const z = v.y < 422 ? -6.2 : 6.2;
    return (
      <Billboard key={v.id} position={[x, 2.72, z]}>
        <Text
          fontSize={0.19}
          color="#fff0dc"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.05}
          outlineWidth={0.014}
          outlineColor="#1a1018"
        >
          {v.name}
        </Text>
      </Billboard>
    );
  });
}

const flameGeo = new THREE.ConeGeometry(0.06, 0.3, 6).translate(0, 0.15, 0);
const flameMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color(2.6, 0.95, 0.22),
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

/** A row of flickering flames. `along` is the length of the hearth. */
function Flames({
  position,
  along,
  axis,
}: {
  position: [number, number, number];
  along: number;
  axis: "x" | "z";
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = Math.round(along / 0.11);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((s) => {
    const im = ref.current;
    if (!im) return;
    const t = s.clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1) - 0.5) * along;
      dummy.position.set(axis === "x" ? d : 0, 0, axis === "z" ? d : 0);
      dummy.scale.set(
        1,
        0.6 + 0.35 * Math.sin(t * 7.3 + i * 2.1) + 0.22 * Math.sin(t * 12.7 + i * 4.7),
        1,
      );
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[flameGeo, flameMat, n]}
      position={position}
      frustumCulled={false}
    />
  );
}

const DANCE = ["#ff4d8d", "#7d3dff", "#3d6bff", "#ff8a3d"].map(
  (c) => new THREE.Color(c),
);

function DanceFloor() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const ball = useRef<THREE.Mesh>(null);
  const last = useRef(-1);
  const color = useMemo(() => new THREE.Color(), []);
  const nx = 7;
  const nz = 4;

  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const m = new THREE.Matrix4();
    for (let i = 0; i < nx * nz; i++) {
      m.setPosition((Math.floor(i / nx) - 1.5) * 0.74, 0, ((i % nx) - 3) * 0.74);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((s) => {
    if (ball.current) ball.current.rotation.y = s.clock.elapsedTime * 0.75;
    const im = ref.current;
    const step = Math.floor(s.clock.elapsedTime / 0.6);
    if (!im || step === last.current) return;
    last.current = step;
    for (let i = 0; i < nx * nz; i++) {
      const a = i % nx;
      const b = Math.floor(i / nx);
      color
        .copy(DANCE[(a * 2 + b * 3 + step) % DANCE.length])
        .multiplyScalar((a + b + step) % 3 === 0 ? 1.1 : 0.3);
      im.setColorAt(i, color);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });

  return (
    <group position={[-4.98, 0, 8.55]}>
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, nx * nz]}
        rotation={[0, Math.PI / 2, 0]}
        position={[0, 0.014, 0]}
      >
        <boxGeometry args={[0.7, 0.012, 0.7]} />
        <meshBasicMaterial />
      </instancedMesh>
      <mesh ref={ball} position={[0, 2.45, 0]}>
        <icosahedronGeometry args={[0.24, 2]} />
        <meshStandardMaterial color="#dcd8ff" metalness={1} roughness={0.18} flatShading />
      </mesh>
    </group>
  );
}

export function CastoriaTower() {
  // One boundary: nobody appears before there is a floor under them.
  return (
    <Suspense fallback={null}>
      <TowerModel />
      <DirectoryButtons />
      <ElevatorShaft shell={false} />
      <group position={[0, BUILDING.loungeY, 0]}>
        <RoomLabels />
        <DanceFloor />
        <Flames position={[18.57, 0.44, -1.6]} along={2.5} axis="z" />
        <Flames position={[-15.22, 0.39, -8.64]} along={1.2} axis="x" />
        <CharacterMarkers />
        <Debug3DHud />
      </group>
    </Suspense>
  );
}

useGLTF.preload(MODEL, false, false);
