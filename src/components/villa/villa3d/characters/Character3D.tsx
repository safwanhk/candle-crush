"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import * as THREE from "three";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import { upgradeToVinylPhysical } from "@/components/villa/villa3d/vinylMaterial";
import { PEPE_3D } from "@/config/pepe3d";
import { WOJAK_3D } from "@/config/wojak3d";

const _wp = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();

export type Character3DMotion = {
  breatheAmp: number;
  breatheHz: number;
  swayAmp: number;
  swayHz: number;
  weightShiftAmp: number;
  weightShiftHz: number;
  lookTurnMax: number;
  lookTurnSpeed: number;
  lookDistance: number;
  clickTilt: number;
  clickSettle: number;
  strideHz: number;
  legSwing: number;
  hipY: number;
};

const WALK_VERT = /* glsl */ `
float hip = uHip;
float ax = abs(transformed.x);
float legW = smoothstep(hip + 0.02, hip - 0.1, transformed.y)
  * smoothstep(0.22, 0.06, ax);
float side = transformed.x >= 0.0 ? 1.0 : -1.0;
float ang = sin(uTime * uStride) * side * uWalk * uSwing * legW;
float dy = transformed.y - hip;
float dz = transformed.z;
float ca = cos(ang);
float sa = sin(ang);
transformed.y = mix(transformed.y, hip + dy * ca - dz * sa, legW);
transformed.z = mix(transformed.z, dz * ca + dy * sa, legW);
`;

type WalkUniforms = {
  uTime: { value: number };
  uWalk: { value: number };
};

function attachLegWalk(
  std: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  u: WalkUniforms,
  motion: Character3DMotion,
  cacheKey: string,
) {
  const uStride = { value: motion.strideHz };
  const uSwing = { value: motion.legSwing };
  const uHip = { value: motion.hipY };
  std.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uWalk = u.uWalk;
    shader.uniforms.uStride = uStride;
    shader.uniforms.uSwing = uSwing;
    shader.uniforms.uHip = uHip;
    shader.vertexShader =
      "uniform float uTime;\nuniform float uWalk;\nuniform float uStride;\nuniform float uSwing;\nuniform float uHip;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + WALK_VERT,
      );
  };
  std.customProgramCacheKey = () => cacheKey;
  std.needsUpdate = true;
}

export type Character3DProps = {
  url?: string;
  targetHeight?: number;
  yOffset?: number;
  yawOffset?: number;
  motion?: Character3DMotion;
  /** Unique shader cache key per character */
  shaderKey?: string;
  motionRef?: MutableRefObject<BeanMotion>;
  walkRef?: MutableRefObject<boolean>;
  facingYawRef?: MutableRefObject<number>;
  interactive?: boolean;
  onSelect?: () => void;
  debug?: boolean;
};

type Fit = {
  scale: number;
  footY: number;
  triCount: number;
};

function analyzeAndFit(root: THREE.Object3D, targetHeight: number): Fit {
  _box.setFromObject(root);
  _box.getSize(_size);
  const h = Math.max(_size.y, 0.001);
  const scale = targetHeight / h;
  const footY = -_box.min.y * scale;
  let triCount = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    const idx = m.geometry.index;
    const pos = m.geometry.getAttribute("position");
    triCount += idx ? idx.count / 3 : (pos?.count ?? 0) / 3;
  });
  return { scale, footY, triCount: Math.round(triCount) };
}

function prepareGeometry(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const g = mesh.geometry;
    // TRELLIS / image-to-3D often ships without normals — flat lighting vs Wojak/Meshy.
    if (!g.getAttribute("normal")) {
      g.computeVertexNormals();
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
  });
}

function prepareMaterials(
  root: THREE.Object3D,
  walk: WalkUniforms,
  motion: Character3DMotion,
  shaderKey: string,
) {
  prepareGeometry(root);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const source = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const next = source.map((mat) => {
      if (!mat) return mat;
      const base = (mat as THREE.MeshStandardMaterial).clone();
      if (base.map) {
        base.map.colorSpace = THREE.SRGBColorSpace;
        base.map.needsUpdate = true;
        base.map.anisotropy = 8;
      }
      if (base.emissiveMap) {
        base.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }
      // TRELLIS exports metallicFactor unset / roughness 1 — force toy-vinyl like Wojak.
      if (typeof base.metalness !== "number" || base.metalness > 0.35) {
        base.metalness = 0.04;
      }
      if (typeof base.roughness !== "number" || base.roughness > 0.55) {
        base.roughness = 0.32;
      }
      const phys = upgradeToVinylPhysical(base);
      if (
        phys instanceof THREE.MeshStandardMaterial ||
        phys instanceof THREE.MeshPhysicalMaterial
      ) {
        attachLegWalk(phys, walk, motion, shaderKey);
      }
      return phys;
    });
    mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
}

function Character3DInner({
  url = WOJAK_3D.url,
  targetHeight = WOJAK_3D.targetHeight,
  yOffset = WOJAK_3D.yOffset,
  yawOffset = WOJAK_3D.yawOffset,
  motion = WOJAK_3D.motion,
  shaderKey = "character3d-leg-walk",
  motionRef,
  walkRef,
  facingYawRef,
  interactive = true,
  onSelect,
  debug = false,
}: Character3DProps) {
  const root = useRef<THREE.Group>(null);
  const model = useRef<THREE.Group>(null);
  const { scene } = useGLTF(url, true, true);
  const clone = useMemo(() => scene.clone(true), [scene]);
  const fit = useMemo(
    () => analyzeAndFit(clone, targetHeight),
    [clone, targetHeight],
  );
  const [hovered, setHovered] = useState(false);
  const [wire, setWire] = useState(false);
  const clickTilt = useRef(0);
  const phase = 0.37;
  const cfg = motion;
  const helperRef = useRef<THREE.BoxHelper | null>(null);
  const walk = useRef<WalkUniforms>({
    uTime: { value: 0 },
    uWalk: { value: 0 },
  });

  useEffect(() => {
    prepareMaterials(clone, walk.current, motion, shaderKey);
  }, [clone, motion, shaderKey]);

  useEffect(() => {
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (!std?.emissive) continue;
        std.emissive.set(hovered ? "#1a1a66" : "#000000");
        std.emissiveIntensity = hovered ? 0.35 : 0;
      }
    });
  }, [clone, hovered]);

  useEffect(() => {
    if (!debug || !model.current) return;
    const helper = new THREE.BoxHelper(model.current, 0x4158ff);
    helperRef.current = helper;
    model.current.parent?.add(helper);
    return () => {
      helper.parent?.remove(helper);
      helper.geometry.dispose();
      (helper.material as THREE.Material).dispose();
      helperRef.current = null;
    };
  }, [debug, clone]);

  useEffect(() => {
    if (!debug) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "w" && e.altKey) setWire((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [debug]);

  useEffect(() => {
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (mat && "wireframe" in mat) {
          (mat as THREE.MeshStandardMaterial).wireframe = wire;
        }
      }
    });
  }, [clone, wire]);

  useFrame(({ camera, clock }, dt) => {
    const g = root.current;
    const body = model.current;
    if (!g || !body) return;

    helperRef.current?.update();

    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");
    const moving = motion === "walk" || motion === "fight";
    const t = clock.elapsedTime;
    walk.current.uTime.value = t;
    walk.current.uWalk.value = THREE.MathUtils.damp(
      walk.current.uWalk.value,
      moving ? 1 : 0,
      6,
      dt,
    );

    g.getWorldPosition(_wp);
    const camDist = camera.position.distanceTo(_wp);
    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );
    const faceYaw = facingYawRef?.current;
    let targetYaw = g.rotation.y + yawOffset;

    if (moving && typeof faceYaw === "number") {
      targetYaw = faceYaw + yawOffset;
    } else if (!moving && camDist < cfg.lookDistance) {
      let look = camYaw - g.rotation.y;
      while (look > Math.PI) look -= Math.PI * 2;
      while (look < -Math.PI) look += Math.PI * 2;
      look = THREE.MathUtils.clamp(look, -cfg.lookTurnMax, cfg.lookTurnMax);
      targetYaw = g.rotation.y + look;
    }

    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.45 : cfg.lookTurnSpeed);

    if (!moving) {
      const breathe =
        Math.sin(t * cfg.breatheHz * Math.PI * 2 + phase) * cfg.breatheAmp;
      const sway =
        Math.sin(t * cfg.swayHz * Math.PI * 2 + phase * 2) * cfg.swayAmp;
      const shift =
        Math.sin(t * cfg.weightShiftHz * Math.PI * 2 + phase * 3) *
        cfg.weightShiftAmp;
      body.position.y = fit.footY + yOffset + breathe;
      body.rotation.z = sway * 0.35;
      body.rotation.y = shift;
      body.scale.setScalar(1 + breathe * 0.35);
      body.rotation.x = -clickTilt.current;
    } else {
      const swing = Math.sin(t * cfg.strideHz + phase) * 0.012;
      body.position.y =
        fit.footY + yOffset + Math.abs(Math.sin(t * cfg.strideHz)) * 0.02;
      body.rotation.z = THREE.MathUtils.damp(body.rotation.z, swing, 6, dt);
      body.rotation.x = THREE.MathUtils.damp(
        body.rotation.x,
        0.05 - clickTilt.current,
        6,
        dt,
      );
      body.rotation.y = THREE.MathUtils.damp(body.rotation.y, 0, 6, dt);
      body.scale.setScalar(1);
    }

    clickTilt.current = THREE.MathUtils.damp(
      clickTilt.current,
      0,
      cfg.clickSettle * 40,
      dt,
    );
  });

  return (
    <group ref={root}>
      <group
        ref={model}
        scale={fit.scale}
        position={[0, fit.footY + yOffset, 0]}
        onPointerOver={
          interactive
            ? (e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = "pointer";
              }
            : undefined
        }
        onPointerOut={
          interactive
            ? () => {
                setHovered(false);
                document.body.style.cursor = "";
              }
            : undefined
        }
        onClick={
          interactive
            ? (e) => {
                e.stopPropagation();
                clickTilt.current = cfg.clickTilt;
                onSelect?.();
              }
            : undefined
        }
      >
        <primitive object={clone} />
      </group>
      {debug ? <axesHelper args={[0.55]} /> : null}
      {debug ? (
        <DebugLogger tris={fit.triCount} scale={fit.scale} wire={wire} />
      ) : null}
    </group>
  );
}

function DebugLogger({
  tris,
  scale,
  wire,
}: {
  tris: number;
  scale: number;
  wire: boolean;
}) {
  const frames = useRef(0);
  const acc = useRef(0);
  const [fps, setFps] = useState(0);

  useFrame((_, dt) => {
    frames.current += 1;
    acc.current += dt;
    if (acc.current >= 0.5) {
      setFps(Math.round(frames.current / acc.current));
      frames.current = 0;
      acc.current = 0;
    }
  });

  useEffect(() => {
    console.info(
      `[Character3D debug] tris=${tris} scale=${scale.toFixed(3)} fps≈${fps} wire=${wire} (Alt+W toggles wireframe)`,
    );
  }, [tris, scale, fps, wire]);

  return null;
}

function Character3DFallback() {
  return (
    <mesh position={[0, 0.7, 0]} castShadow>
      <capsuleGeometry args={[0.28, 0.7, 4, 8]} />
      <meshStandardMaterial color="#2a2a42" roughness={0.85} metalness={0.05} />
    </mesh>
  );
}

function Character3DError() {
  return (
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[0.4, 1, 0.4]} />
      <meshStandardMaterial color="#5a2030" wireframe />
    </mesh>
  );
}

class LoadErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (this.state.error) return this.props.fallback;
    return this.props.children;
  }
}

/** Real GLB character — meshopt via drei useGLTF; scene cloned for instances. */
export function Character3D(props: Character3DProps) {
  return (
    <LoadErrorBoundary fallback={<Character3DError />}>
      <Suspense fallback={<Character3DFallback />}>
        <Character3DInner {...props} />
      </Suspense>
    </LoadErrorBoundary>
  );
}

useGLTF.preload(WOJAK_3D.url, true, true);
useGLTF.preload(PEPE_3D.url, true, true);
useGLTF.preload("/models/characters/doge.glb", true, true);
