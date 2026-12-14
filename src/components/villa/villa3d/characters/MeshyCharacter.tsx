"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import {
  CHARACTER_GLB,
  type CharacterGlbId,
} from "@/config/characters3d";
import type { BeanMotion } from "@/components/villa/villa3d/BeanAvatar";

const _wp = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();

function pickClip(
  clips: THREE.AnimationClip[],
  prefer: string[],
): THREE.AnimationClip | null {
  for (const p of prefer) {
    const hit = clips.find((c) => c.name.toLowerCase().includes(p));
    if (hit) return hit;
  }
  return clips[0] ?? null;
}

function prepareVinylMaterials(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.needsUpdate = true;
      }
      if ("envMapIntensity" in std) std.envMapIntensity = 0.65;
      if (typeof std.roughness === "number") {
        // Vinyl-toy: soft plastic, not chrome
        std.roughness = THREE.MathUtils.clamp(std.roughness, 0.42, 0.78);
      }
      if (typeof std.metalness === "number" && std.metalness > 0.45) {
        std.metalness = 0.18;
      }
      std.needsUpdate = true;
    }
  });
}

function fitHeight(root: THREE.Object3D, targetHeight: number) {
  _box.setFromObject(root);
  _box.getSize(_size);
  const h = Math.max(_size.y, 0.001);
  const scale = targetHeight / h;
  const footY = -_box.min.y * scale;
  return { scale, footY };
}

function MeshyCharacterInner({
  id,
  motionRef,
  walkRef,
  facingYawRef,
}: {
  id: CharacterGlbId;
  motionRef?: MutableRefObject<BeanMotion>;
  walkRef?: MutableRefObject<boolean>;
  facingYawRef?: MutableRefObject<number>;
}) {
  const meta = CHARACTER_GLB[id];
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(meta.url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  const fit = useMemo(
    () => fitHeight(clone, meta.targetHeight),
    [clone, meta.targetHeight],
  );
  const { actions, mixer } = useAnimations(animations, root);
  const phase = useMemo(() => (id.charCodeAt(0) % 17) / 17, [id]);

  useEffect(() => {
    prepareVinylMaterials(clone);
  }, [clone]);

  useEffect(() => {
    if (!actions || Object.keys(actions).length === 0) return;
    const clips = Object.values(actions)
      .map((a) => a?.getClip())
      .filter(Boolean) as THREE.AnimationClip[];
    const idle = pickClip(clips, ["idle", "stand", "breath"]);
    const walk = pickClip(clips, ["walk", "run", "locomotion"]);
    const idleAct = idle ? actions[idle.name] : null;
    const walkAct = walk ? actions[walk.name] : null;
    idleAct?.reset().fadeIn(0.25).play();
    return () => {
      idleAct?.fadeOut(0.2);
      walkAct?.fadeOut(0.2);
    };
  }, [actions]);

  useFrame(({ camera, clock }, dt) => {
    const g = root.current;
    const b = body.current;
    if (!g || !b) return;

    const motion: BeanMotion =
      motionRef?.current ?? (walkRef?.current ? "walk" : "idle");

    g.getWorldPosition(_wp);
    const camDist = camera.position.distanceTo(_wp);

    const camYaw = Math.atan2(
      camera.position.x - _wp.x,
      camera.position.z - _wp.z,
    );
    const moving = motion === "walk" || motion === "fight";
    const faceYaw = facingYawRef?.current;
    const targetYaw =
      (moving && typeof faceYaw === "number" ? faceYaw : camYaw) +
      meta.yawOffset;

    let dy = targetYaw - g.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    g.rotation.y += dy * (moving ? 0.55 : camDist > 42 ? 0.08 : 0.16);

    // Clip crossfade when available
    if (actions && Object.keys(actions).length > 0) {
      const clips = Object.values(actions)
        .map((a) => a?.getClip())
        .filter(Boolean) as THREE.AnimationClip[];
      const idle = pickClip(clips, ["idle", "stand", "breath"]);
      const walk = pickClip(clips, ["walk", "run", "locomotion"]);
      const idleAct = idle ? actions[idle.name] : null;
      const walkAct = walk ? actions[walk.name] : null;
      if (moving && walkAct) {
        if (!walkAct.isRunning()) {
          idleAct?.fadeOut(0.2);
          walkAct.reset().fadeIn(0.2).play();
        }
      } else if (idleAct) {
        if (!idleAct.isRunning()) {
          walkAct?.fadeOut(0.2);
          idleAct.reset().fadeIn(0.2).play();
        }
      }
      mixer?.update(dt);
      return;
    }

    // Procedural fallback when Meshy GLB has no clips
    if (camDist > 42 && motion === "idle") return;
    const t = clock.elapsedTime;
    const breathe = Math.sin(t * 2.1 + phase * 6) * 0.012;
    b.position.y = fit.footY + meta.yOffset + breathe;
    if (moving) {
      const swing = Math.sin(t * 8.5 + phase) * 0.04;
      b.rotation.z = swing;
      b.rotation.x = 0.06;
    } else {
      b.rotation.z *= 0.9;
      b.rotation.x *= 0.9;
    }
  });

  return (
    <group ref={root}>
      <group
        ref={body}
        scale={fit.scale}
        position={[0, fit.footY + meta.yOffset, 0]}
      >
        <primitive object={clone} />
      </group>
    </group>
  );
}

/**
 * Loads a Meshy GLB when present. Parent must keep BeanAvatar as fallback
 * via CharacterAvatar switch.
 */
export function MeshyCharacter({
  id,
  motionRef,
  walkRef,
  facingYawRef,
}: {
  id: CharacterGlbId;
  motionRef?: MutableRefObject<BeanMotion>;
  walkRef?: MutableRefObject<boolean>;
  facingYawRef?: MutableRefObject<number>;
}) {
  return (
    <Suspense fallback={null}>
      <MeshyCharacterInner
        id={id}
        motionRef={motionRef}
        walkRef={walkRef}
        facingYawRef={facingYawRef}
      />
    </Suspense>
  );
}

/** Preload known GLBs that exist — call from CharacterMarkers after registry probe */
export function preloadCharacterGlb(id: CharacterGlbId) {
  useGLTF.preload(CHARACTER_GLB[id].url);
}
