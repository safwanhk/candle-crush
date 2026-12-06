"use client";

import { Canvas } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { FloorDef } from "@/data/floors";
import { getFloorSpace } from "@/data/floorSpaces";
import { FloorInterior } from "@/components/walkthrough/FloorInterior";
import { PlayerControls } from "@/components/walkthrough/PlayerControls";
import { WalkHUD } from "@/components/walkthrough/WalkHUD";

export function FloorWalkExperience({ floor }: { floor: FloorDef }) {
  const router = useRouter();
  const space = useMemo(() => getFloorSpace(floor.id), [floor.id]);
  const [zone, setZone] = useState<string | null>(null);
  const [lockedHint, setLockedHint] = useState(true);
  const moveRef = useRef({ x: 0, y: 0 });

  const zoneHint = useMemo(() => {
    if (!space || !zone) return null;
    return space.zones.find((z) => z.name === zone)?.hint ?? null;
  }, [space, zone]);

  const onZone = useCallback((name: string | null) => setZone(name), []);

  useEffect(() => {
    const onLock = () => {
      setLockedHint(document.pointerLockElement == null);
    };
    document.addEventListener("pointerlockchange", onLock);
    return () => document.removeEventListener("pointerlockchange", onLock);
  }, []);

  if (!space) {
    return (
      <div className="grid h-full place-items-center p-8 text-dim">
        Floor space missing.
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#07080b]">
      <WalkHUD
        floor={floor}
        zone={zone}
        zoneHint={zoneHint}
        lockedHint={lockedHint}
        moveRef={moveRef}
        onExit={() => router.push("/building")}
      />

      <Canvas
        dpr={[1, 1.5]}
        camera={{
          fov: 72,
          near: 0.08,
          far: 80,
          position: [space.spawn.x, space.eye, space.spawn.z],
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl, scene, camera }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.15;
          scene.fog = new THREE.Fog(space.fog, 8, 28);
          camera.rotation.order = "YXZ";
          camera.rotation.y = space.spawn.yaw;
        }}
      >
        <color attach="background" args={[space.fog]} />
        <hemisphereLight args={["#6a7488", "#1a120e", 0.95]} />
        <directionalLight
          position={[4, 8, 2]}
          intensity={1.05}
          color="#fff2e0"
        />
        <pointLight
          position={[0, 2.4, 0]}
          intensity={0.55}
          color={space.accent}
          distance={18}
        />
        <Suspense fallback={null}>
          <FloorInterior space={space} />
        </Suspense>
        <PlayerControls
          space={space}
          enabled
          onZone={onZone}
          moveInput={moveRef}
        />
      </Canvas>
    </div>
  );
}
