"use client";

/* R3F camera/DOM mutation patterns are intentional for the villa scene. */
/* eslint-disable react-hooks/immutability */

import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment } from "@react-three/drei";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { DoorOpen, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { House } from "@/components/villa/villa3d/House";
import {
  BUILDING_FLOORS,
  floorBounds,
  floorEyeY,
  getBuildingFloor,
  type BuildingFloorIndex,
} from "@/components/villa/villa3d/floorWalk";
import {
  nearLanding,
  ridePoint,
  type EscalatorLink,
} from "@/components/villa/villa3d/escalators";
import { ProximityChat } from "@/components/chat/ProximityChat";
import { useTalkOptional } from "@/context/TalkContext";
import { useClock, useWorld } from "@/context/WorldContext";
import { BUILDING } from "@/data/venues";
import { walkPoseRef } from "@/lib/walkPose";

type CamState = {
  az: number;
  el: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
};

type RideState = {
  link: EscalatorLink;
  from: BuildingFloorIndex;
  to: BuildingFloorIndex;
  t: number;
};

type WalkState = {
  floor: BuildingFloorIndex;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  ride: RideState | null;
  eyeY: number;
};

type Mode = "orbit" | "entering" | "walk";

const LOUNGE_Y = BUILDING.loungeY;
const WALK_SPEED = 13;
const LOOK = 0.0024;
const RIDE_SEC = 1.85;

type Api = {
  reset: () => void;
  zoom: (f: number) => void;
  turn: (d: number) => void;
  enterFloor: (floor: BuildingFloorIndex) => void;
  exitWalk: () => void;
};

function CameraRig({
  mode,
  state,
  walk,
  fitDist,
  enterTarget,
}: {
  mode: Mode;
  state: MutableRefObject<CamState>;
  walk: MutableRefObject<WalkState | null>;
  fitDist: MutableRefObject<number>;
  enterTarget: MutableRefObject<{
    ty: number;
    dist: number;
    tx: number;
    tz: number;
  } | null>;
}) {
  const { camera, size } = useThree();

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.near = 0.08;
    cam.far = 400;
    cam.fov = mode === "walk" || mode === "entering" ? 68 : 22;
    cam.updateProjectionMatrix();
  }, [camera, mode]);

  useEffect(() => {
    if (mode !== "orbit") return;
    const cam = camera as THREE.PerspectiveCamera;
    // Frame only the Singularity lounge deck
    const corners = [
      [-19.2, -11.6],
      [19.3, -11.6],
      [-19.2, 11.7],
      [19.3, 11.7],
    ].flatMap(([x, z]) => [
      new THREE.Vector3(x, LOUNGE_Y, z),
      new THREE.Vector3(x, LOUNGE_Y + 2.6, z),
    ]);
    let lo = 10;
    let hi = 220;
    const place = (dist: number) => {
      const ce = Math.cos(state.current.el);
      cam.position.set(
        state.current.tx + Math.sin(state.current.az) * ce * dist,
        state.current.ty + Math.sin(state.current.el) * dist,
        state.current.tz + Math.cos(state.current.az) * ce * dist,
      );
      cam.lookAt(state.current.tx, state.current.ty, state.current.tz);
      cam.updateMatrixWorld();
    };
    for (let k = 0; k < 28; k++) {
      const mid = (lo + hi) / 2;
      place(mid);
      const ok = corners.every((v) => {
        const q = v.clone().project(cam);
        return Math.abs(q.x) < 0.92 && Math.abs(q.y) < 0.88;
      });
      if (ok) hi = mid;
      else lo = mid;
    }
    fitDist.current = hi;
    const small = size.width < 700;
    state.current.az = 0.82;
    state.current.el = 0.92;
    state.current.ty = LOUNGE_Y + 0.35;
    state.current.tx = 0.4;
    state.current.tz = 0.6;
    state.current.dist = small ? hi * 0.92 : hi * 1.02;
  }, [camera, size.width, size.height, state, fitDist, mode]);

  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    if (mode === "walk" && walk.current) {
      const w = walk.current;
      if (w.ride) {
        w.ride.t = Math.min(1, w.ride.t + dt / RIDE_SEC);
        const p = ridePoint(w.ride.link, w.ride.from, w.ride.t);
        w.x = p.x;
        w.z = p.z;
        w.eyeY = p.y + 1.65;
        if (w.ride.t >= 1) {
          w.floor = w.ride.to;
          w.ride = null;
          w.eyeY = floorEyeY(w.floor);
        }
      } else {
        w.eyeY += (floorEyeY(w.floor) - w.eyeY) * Math.min(1, dt * 8);
      }
      cam.position.set(w.x, w.eyeY, w.z);
      cam.rotation.order = "YXZ";
      cam.rotation.y = w.yaw;
      cam.rotation.x = w.pitch;
      cam.rotation.z = 0;
      return;
    }

    if (mode === "entering" && enterTarget.current) {
      const t = enterTarget.current;
      const s = state.current;
      const k = 1 - Math.pow(0.001, dt);
      s.ty += (t.ty - s.ty) * k;
      s.dist += (t.dist - s.dist) * k;
      s.tx += (t.tx - s.tx) * k;
      s.tz += (t.tz - s.tz) * k;
      s.el += (0.18 - s.el) * k;
    }

    const s = state.current;
    const ce = Math.cos(s.el);
    cam.position.set(
      s.tx + Math.sin(s.az) * ce * s.dist,
      s.ty + Math.sin(s.el) * s.dist,
      s.tz + Math.cos(s.az) * ce * s.dist,
    );
    cam.lookAt(s.tx, s.ty, s.tz);
    cam.rotation.order = "XYZ";
  });

  return null;
}

function DragControls({
  mode,
  state,
  walk,
  fitDist,
  moveInput,
  onFloorChange,
  onEscalatorHint,
}: {
  mode: Mode;
  state: MutableRefObject<CamState>;
  walk: MutableRefObject<WalkState | null>;
  fitDist: MutableRefObject<number>;
  moveInput: MutableRefObject<{ x: number; y: number }>;
  onFloorChange: (floor: BuildingFloorIndex) => void;
  onEscalatorHint: (hint: string | null) => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const keys: Record<string, boolean> = {};
    let modeDrag: "pan" | "orbit" | null = null;
    let lx = 0;
    let ly = 0;
    let touchId: number | null = null;
    let landingHold = 0;
    let lastHint: string | null = null;

    el.style.touchAction = "none";

    const setHint = (hint: string | null) => {
      if (hint === lastHint) return;
      lastHint = hint;
      onEscalatorHint(hint);
    };

    const startRide = (
      w: WalkState,
      link: EscalatorLink,
      to: BuildingFloorIndex,
    ) => {
      if (w.ride) return;
      w.ride = { link, from: w.floor, to, t: 0 };
      setHint(`Riding escalator → Floor ${to}`);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "KeyE",
        ].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (e.code === "KeyE" && walk.current && !walk.current.ride) {
        const hit = nearLanding(
          walk.current.floor,
          walk.current.x,
          walk.current.z,
        );
        if (hit) startRide(walk.current, hit.link, hit.target);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const down = (e: PointerEvent) => {
      if (mode === "walk") {
        if (e.button === 0) el.requestPointerLock?.();
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      modeDrag = e.button === 2 || e.shiftKey ? "orbit" : "pan";
      lx = e.clientX;
      ly = e.clientY;
      el.style.cursor = "grabbing";
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (mode === "walk") return;
      if (!modeDrag) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      const s = state.current;
      if (modeDrag === "orbit") {
        s.az -= dx * 0.005;
        s.el = Math.min(1.25, Math.max(0.28, s.el + dy * 0.003));
      } else {
        const speed = s.dist * 0.0016;
        const py = -dy;
        s.tx -= (Math.cos(s.az) * dx - Math.sin(s.az) * py) * speed;
        s.tz -= (-Math.sin(s.az) * dx - Math.cos(s.az) * py) * speed;
        s.tx = Math.min(19, Math.max(-19, s.tx));
        s.tz = Math.min(12, Math.max(-12, s.tz));
      }
    };
    const up = () => {
      modeDrag = null;
      el.style.cursor = mode === "walk" ? "crosshair" : "grab";
    };
    const wheel = (e: WheelEvent) => {
      if (mode === "walk") return;
      e.preventDefault();
      const s = state.current;
      s.dist *= e.deltaY > 0 ? 1.08 : 0.92;
      s.dist = Math.min(fitDist.current * 1.12, Math.max(9, s.dist));
    };
    const ctx = (e: Event) => e.preventDefault();
    const onMouseMove = (e: MouseEvent) => {
      if (mode !== "walk" || !walk.current) return;
      if (document.pointerLockElement !== el) return;
      walk.current.yaw -= e.movementX * LOOK;
      walk.current.pitch -= e.movementY * LOOK;
      walk.current.pitch = Math.max(-1.15, Math.min(1.15, walk.current.pitch));
    };
    const onTouchStart = (e: TouchEvent) => {
      if (mode !== "walk") return;
      const t = e.changedTouches[0];
      if (!t || t.clientX < window.innerWidth * 0.4) return;
      touchId = t.identifier;
      lx = t.clientX;
      ly = t.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (mode !== "walk" || !walk.current || touchId == null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== touchId) continue;
        walk.current.yaw -= (t.clientX - lx) * 0.004;
        walk.current.pitch -= (t.clientY - ly) * 0.004;
        walk.current.pitch = Math.max(
          -1.15,
          Math.min(1.15, walk.current.pitch),
        );
        lx = t.clientX;
        ly = t.clientY;
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchId) touchId = null;
      }
    };

    let raf = 0;
    let lastFloor: BuildingFloorIndex | null = null;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (mode !== "walk" || !walk.current) return;
      const w = walk.current;

      if (w.ride) {
        // CameraRig advances ride.t — sync floor badge when finished
        if (lastFloor !== w.floor) {
          lastFloor = w.floor;
          onFloorChange(w.floor);
          setHint(null);
        }
        return;
      }

      if (lastFloor !== w.floor) {
        lastFloor = w.floor;
        onFloorChange(w.floor);
      }

      const hit = nearLanding(w.floor, w.x, w.z);
      if (hit) {
        setHint(
          `Escalator · press E or hold to ride → Floor ${hit.target}`,
        );
        landingHold += 0.016;
        if (landingHold > 0.55) {
          startRide(w, hit.link, hit.target);
          landingHold = 0;
        }
      } else {
        landingHold = 0;
        setHint(null);
      }

      let mx = moveInput.current.x;
      let mz = moveInput.current.y;
      if (keys.KeyW || keys.ArrowUp) mz -= 1;
      if (keys.KeyS || keys.ArrowDown) mz += 1;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
      const len = Math.hypot(mx, mz);
      if (len > 1) {
        mx /= len;
        mz /= len;
      }
      if (mx === 0 && mz === 0) return;
      const sin = Math.sin(w.yaw);
      const cos = Math.cos(w.yaw);
      const forwardX = -sin;
      const forwardZ = -cos;
      const rightX = cos;
      const rightZ = -sin;
      const step = WALK_SPEED * 0.016;
      let nx = w.x + (forwardX * -mz + rightX * mx) * step;
      let nz = w.z + (forwardZ * -mz + rightZ * mx) * step;
      const b = floorBounds(w.floor);
      nx = Math.max(b.minX, Math.min(b.maxX, nx));
      nz = Math.max(b.minZ, Math.min(b.maxZ, nz));
      w.x = nx;
      w.z = nz;
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", ctx);
    document.addEventListener("mousemove", onMouseMove);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    el.style.cursor = mode === "walk" ? "crosshair" : "grab";

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", ctx);
      document.removeEventListener("mousemove", onMouseMove);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      if (document.pointerLockElement === el) document.exitPointerLock?.();
      el.style.cursor = "";
      el.style.touchAction = "";
      onEscalatorHint(null);
    };
  }, [
    gl,
    mode,
    state,
    walk,
    fitDist,
    moveInput,
    onFloorChange,
    onEscalatorHint,
  ]);

  return null;
}

function FloorClickBridge({
  onEnter,
}: {
  onEnter: (floor: BuildingFloorIndex) => void;
}) {
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { floor?: number };
      if (detail?.floor == null) return;
      if (detail.floor < 0 || detail.floor > 3) return;
      onEnter(detail.floor as BuildingFloorIndex);
    };
    window.addEventListener("cc-enter-building-floor", handler);
    return () => window.removeEventListener("cc-enter-building-floor", handler);
  }, [onEnter]);
  return null;
}

export function Villa3D() {
  const { liveDates, world, dim, zone } = useWorld();
  const sceneActive = dim === "3d" && zone !== "afterglow";
  const [mode, setMode] = useState<Mode>("orbit");
  const [activeFloor, setActiveFloor] = useState<BuildingFloorIndex | null>(
    null,
  );
  const [escalatorHint, setEscalatorHint] = useState<string | null>(null);
  const [pageVisible, setPageVisible] = useState(true);
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.15]);
  const frameloop =
    sceneActive && pageVisible ? ("always" as const) : ("never" as const);

  useEffect(() => {
    const onVis = () => setPageVisible(!document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    const apply = () => {
      const w = window.innerWidth;
      // Sharper on desktop, keep mobile light
      setDpr(w < 900 ? [1, 1.25] : [1, 1.75]);
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  const cam = useRef<CamState>({
    az: 0.82,
    el: 0.92,
    dist: 55,
    tx: 0.4,
    ty: LOUNGE_Y + 0.35,
    tz: 0.6,
  });
  const walk = useRef<WalkState | null>(null);
  const fitDist = useRef(90);
  const enterTarget = useRef<{
    ty: number;
    dist: number;
    tx: number;
    tz: number;
  } | null>(null);
  const moveInput = useRef({ x: 0, y: 0 });
  const enterTimer = useRef<number | null>(null);

  const talk = useTalkOptional();

  const exitWalk = useCallback(() => {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    walk.current = null;
    walkPoseRef.current = null;
    talk?.setNearby(null);
    talk?.closeTalk();
    enterTarget.current = null;
    setMode("orbit");
    setActiveFloor(null);
    cam.current.az = 0.82;
    cam.current.el = 0.92;
    cam.current.tx = 0.4;
    cam.current.ty = LOUNGE_Y + 0.35;
    cam.current.tz = 0.6;
    cam.current.dist = fitDist.current * 1.02;
    if (document.pointerLockElement) document.exitPointerLock?.();
  }, [talk]);

  const enterFloor = useCallback((floor: BuildingFloorIndex) => {
    const meta = getBuildingFloor(floor);
    if (!meta) return;
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    walk.current = null;
    if (document.pointerLockElement) document.exitPointerLock?.();
    setActiveFloor(floor);
    setMode("entering");
    // Aim from a gentle approach so the lerp ends near eye height, not a top-down stare
    cam.current.az = meta.spawn.yaw + Math.PI;
    cam.current.el = 0.12;
    enterTarget.current = {
      ty: floorEyeY(floor),
      dist: 3.2,
      tx: meta.spawn.x,
      tz: meta.spawn.z,
    };
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    enterTimer.current = window.setTimeout(
      () => {
        walk.current = {
          floor,
          x: meta.spawn.x,
          z: meta.spawn.z,
          yaw: meta.spawn.yaw,
          pitch: -0.05,
          ride: null,
          eyeY: floorEyeY(floor),
        };
        setMode("walk");
        enterTarget.current = null;
      },
      reduced ? 80 : 900,
    );
  }, []);

  const api = useRef<Api>({
    reset: () => exitWalk(),
    zoom: (f: number) => {
      if (mode !== "orbit") return;
      cam.current.dist = Math.min(
        fitDist.current * 1.2,
        Math.max(12, cam.current.dist * f),
      );
    },
    turn: (d: number) => {
      if (mode !== "orbit") return;
      cam.current.az += d;
    },
    enterFloor,
    exitWalk,
  });
  api.current.enterFloor = enterFloor;
  api.current.exitWalk = exitWalk;

  useEffect(() => () => {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape" && (mode === "walk" || mode === "entering")) {
        if (talk?.partnerId) {
          talk.closeTalk();
          return;
        }
        exitWalk();
      }
      if (
        (e.code === "KeyT" || e.key === "t" || e.key === "T") &&
        mode === "walk" &&
        talk?.nearbyId &&
        !talk.partnerId
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        e.preventDefault();
        talk.openTalk(talk.nearbyId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, exitWalk, talk]);

  const floorMeta = activeFloor != null ? getBuildingFloor(activeFloor) : null;
  const inWalk = mode === "walk" || mode === "entering";

  return (
    <div
      className={`absolute inset-0 bg-[#07080b] ${
        inWalk
          ? "[&_canvas]:cursor-crosshair"
          : "[&_canvas]:cursor-grab [&_canvas]:active:cursor-grabbing"
      }`}
    >
      <Canvas
        dpr={dpr}
        frameloop={frameloop}
        performance={{ min: 0.45, debounce: 200 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
          alpha: false,
        }}
        camera={{ fov: 22, near: 0.08, far: 320, position: [45, 55, 45] }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.shadowMap.enabled = false;
          scene.fog = new THREE.FogExp2("#0a0b10", 0.0065);
        }}
      >
        <color attach="background" args={["#0a0b10"]} />
        {/* Singularity void + soft key wash */}
        <hemisphereLight args={["#c8d0e0", "#12141c", 0.55]} />
        <directionalLight
          intensity={1.15}
          color="#fff2e0"
          position={[-18, LOUNGE_Y + 28, 12]}
        />
        <directionalLight
          intensity={0.55}
          color="#ffc8a0"
          position={[22, LOUNGE_Y + 14, 18]}
        />
        <directionalLight
          intensity={0.35}
          color="#8aa4d0"
          position={[4, LOUNGE_Y + 10, -28]}
        />
        <ambientLight intensity={0.22} />
        {/* Warm lounge pools */}
        <pointLight
          position={[-4, LOUNGE_Y + 2.4, 0]}
          intensity={3.8}
          distance={14}
          decay={2}
          color="#ffd4a0"
        />
        <pointLight
          position={[6, LOUNGE_Y + 2.2, 1.5]}
          intensity={3.2}
          distance={12}
          decay={2}
          color="#ffc090"
        />
        <pointLight
          position={[8, LOUNGE_Y + 2.0, -7]}
          intensity={3.4}
          distance={10}
          decay={2}
          color="#ff5ec8"
        />
        <pointLight
          position={[14, LOUNGE_Y + 2.1, -7]}
          intensity={2.8}
          distance={9}
          decay={2}
          color="#6ec8ff"
        />
        <Suspense fallback={null}>
          <Environment preset="night" environmentIntensity={0.22} />
        </Suspense>
        <ContactShadows
          position={[0, LOUNGE_Y - 0.01, 0]}
          opacity={0.48}
          scale={58}
          blur={2.8}
          far={18}
          resolution={512}
          color="#050508"
        />
        <House />
        <CameraRig
          mode={mode}
          state={cam}
          walk={walk}
          fitDist={fitDist}
          enterTarget={enterTarget}
        />
        <DragControls
          mode={mode}
          state={cam}
          walk={walk}
          fitDist={fitDist}
          moveInput={moveInput}
          onFloorChange={setActiveFloor}
          onEscalatorHint={setEscalatorHint}
        />
        <FloorClickBridge onEnter={enterFloor} />
        <SyncWalkPose walk={walk} />
      </Canvas>

      {/* Building floor elevator */}
      <div className="absolute top-12 left-3 z-[4] flex flex-col gap-1.5 max-[900px]:top-auto max-[900px]:bottom-[7.5rem]">
        <div className="cc-glass-tight mb-1 rounded-[10px] px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] text-faint uppercase">
          Floors · escalator east
        </div>
        {BUILDING_FLOORS.map((f) => {
          const on = activeFloor === f.index && inWalk;
          const label = world.building[f.labelKey];
          return (
            <button
              key={f.index}
              type="button"
              onClick={() => enterFloor(f.index)}
              className={`rounded-[11px] border px-2.5 py-2 text-left backdrop-blur-md transition-colors ${
                on
                  ? "border-white/25 bg-panel2 text-text shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  : "border-white/10 bg-[rgba(12,10,8,0.82)] text-dim hover:border-faint hover:text-text"
              }`}
              style={on ? { boxShadow: `inset 3px 0 0 ${f.accent}` } : undefined}
            >
              <div
                className="font-mono text-[10px] tracking-[0.12em] uppercase"
                style={{ color: on ? f.accent : undefined }}
              >
                F{f.index}
              </div>
              <div className="max-w-[120px] truncate text-[11px] font-medium">
                {label}
              </div>
            </button>
          );
        })}
      </div>

      <div className="absolute top-11 right-3.5 z-[2] flex flex-col gap-1.5 max-[900px]:top-auto max-[900px]:right-2.5 max-[900px]:bottom-[120px]">
        {inWalk ? (
          <button
            type="button"
            title="Exit walkthrough"
            aria-label="Exit walkthrough"
            onClick={exitWalk}
            className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-[rgba(255,92,57,0.45)] bg-[rgba(12,12,14,0.9)] text-accent backdrop-blur-[6px]"
          >
            <DoorOpen size={14} />
          </button>
        ) : (
          <>
            <button
              type="button"
              title="Reset"
              aria-label="Reset"
              onClick={() => api.current.reset()}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              title="Rotate left"
              aria-label="Rotate left"
              onClick={() => api.current.turn(-0.35)}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <span className="font-mono text-[11px]">↺</span>
            </button>
            <button
              type="button"
              title="Rotate right"
              aria-label="Rotate right"
              onClick={() => api.current.turn(0.35)}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <span className="font-mono text-[11px]">↻</span>
            </button>
            <button
              type="button"
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => api.current.zoom(0.88)}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => api.current.zoom(1.12)}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              title="Fit"
              aria-label="Fit"
              onClick={() => api.current.reset()}
              className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
            >
              <Maximize2 size={14} />
            </button>
          </>
        )}
      </div>

      {/* Walk HUD */}
      {inWalk && floorMeta ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-[5] flex justify-center px-3">
          <div
            className="rounded-[14px] border bg-[rgba(10,8,7,0.88)] px-4 py-2.5 text-center shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-md"
            style={{ borderColor: `${floorMeta.accent}55` }}
          >
            <div
              className="font-mono text-[10px] tracking-[0.14em] uppercase"
              style={{ color: floorMeta.accent }}
            >
              {mode === "entering" ? "Walking in…" : "POV walkthrough"} · Floor{" "}
              {floorMeta.index}
            </div>
            <div className="text-[15px] font-semibold tracking-[-0.02em]">
              {world.building[floorMeta.labelKey]}
            </div>
            <div className="mt-0.5 text-[12px] text-dim">{floorMeta.blurb}</div>
            {mode === "walk" ? (
              <div className="mt-1 text-[11px] text-[var(--faint)]">
                Click to look · WASD move · E escalator · T talk · Esc exit
              </div>
            ) : null}
            {escalatorHint ? (
              <div
                className="mt-1.5 rounded-[8px] border px-2 py-1 font-mono text-[10px] tracking-[0.08em] uppercase"
                style={{
                  color: floorMeta.accent,
                  borderColor: `${floorMeta.accent}55`,
                  background: `${floorMeta.accent}14`,
                }}
              >
                {escalatorHint}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Mobile walk pad */}
      {mode === "walk" ? (
        <div className="pointer-events-auto absolute bottom-24 left-3 z-[5] grid grid-cols-3 gap-1 sm:hidden">
          <span />
          <Pad
            label="↑"
            onPress={() => {
              moveInput.current = { x: 0, y: -1 };
            }}
            onRelease={() => {
              moveInput.current = { x: 0, y: 0 };
            }}
          />
          <span />
          <Pad
            label="←"
            onPress={() => {
              moveInput.current = { x: -1, y: 0 };
            }}
            onRelease={() => {
              moveInput.current = { x: 0, y: 0 };
            }}
          />
          <Pad
            label="↓"
            onPress={() => {
              moveInput.current = { x: 0, y: 1 };
            }}
            onRelease={() => {
              moveInput.current = { x: 0, y: 0 };
            }}
          />
          <Pad
            label="→"
            onPress={() => {
              moveInput.current = { x: 1, y: 0 };
            }}
            onRelease={() => {
              moveInput.current = { x: 0, y: 0 };
            }}
          />
        </div>
      ) : null}

      <VillaClockBadge liveCount={liveDates.length} />
      {!inWalk ? (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full border border-line2 bg-black/40 px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-faint uppercase">
          Pick a floor · east escalators link F0–F3 · drag pan · shift orbit
        </div>
      ) : null}

      {mode === "walk" ? <ProximityChat /> : null}
    </div>
  );
}

function SyncWalkPose({
  walk,
}: {
  walk: MutableRefObject<WalkState | null>;
}) {
  useFrame(() => {
    const w = walk.current;
    if (!w) {
      walkPoseRef.current = null;
      return;
    }
    const prev = walkPoseRef.current;
    if (
      prev &&
      prev.floor === w.floor &&
      prev.x === w.x &&
      prev.z === w.z
    ) {
      return;
    }
    walkPoseRef.current = { floor: w.floor, x: w.x, z: w.z };
  });
  return null;
}

function VillaClockBadge({ liveCount }: { liveCount: number }) {
  const clock = useClock();
  return (
    <div className="pointer-events-none absolute top-3.5 right-4 font-mono text-[11.5px] tracking-[0.06em] text-dim uppercase">
      {clock} UTC{liveCount ? ` · ${liveCount} live` : ""}
    </div>
  );
}

function Pad({
  label,
  onPress,
  onRelease,
}: {
  label: string;
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
    <button
      type="button"
      className="grid h-12 w-12 place-items-center rounded-[12px] border border-line2 bg-[rgba(10,8,7,0.85)] text-[14px] text-text"
      onTouchStart={(e) => {
        e.preventDefault();
        onPress();
      }}
      onTouchEnd={(e) => {
        e.preventDefault();
        onRelease();
      }}
      onMouseDown={onPress}
      onMouseUp={onRelease}
      onMouseLeave={onRelease}
    >
      {label}
    </button>
  );
}
