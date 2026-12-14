"use client";

/* R3F camera/DOM mutation patterns are intentional for the villa scene. */
/* eslint-disable react-hooks/immutability */

import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { StudioEnvironment } from "@/components/villa/villa3d/StudioEnvironment";
import { SolanaLiquidSky } from "@/components/villa/villa3d/SolanaLiquidSky";
import { VillaPostFX } from "@/components/villa/villa3d/VillaPostFX";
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
  ELEVATOR,
  elevatorPoint,
  nearElevator,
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
  kind: "elevator" | "escalator";
  link: EscalatorLink | null;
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
    cam.far = 2500;
    cam.fov = mode === "walk" || mode === "entering" ? 68 : 22;
    cam.updateProjectionMatrix();
  }, [camera, mode]);

  useEffect(() => {
    if (mode !== "orbit") return;
    const cam = camera as THREE.PerspectiveCamera;
    // Hero shot matches the floating-island reference: roof, cliff, and clouds together
    state.current.az = 0.98;
    state.current.el = 0.72;
    state.current.tx = BUILDING.cx;
    state.current.ty = -4.2;
    state.current.tz = BUILDING.cz;
    const stackTop = BUILDING.floorH * 3 + 2.6;
    const corners = [
      [-32, -24],
      [32, -24],
      [-32, 24],
      [32, 24],
    ].flatMap(([x, z]) => [
      new THREE.Vector3(x, -32, z),
      new THREE.Vector3(x, -8, z),
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x, stackTop, z),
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
    state.current.dist = small ? hi * 1.05 : hi * 1.14;
  }, [camera, size.width, size.height, state, fitDist, mode]);

  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    if (mode === "walk" && walk.current) {
      const w = walk.current;
      if (w.ride) {
        const dur = w.ride.kind === "elevator" ? 2.15 : RIDE_SEC;
        w.ride.t = Math.min(1, w.ride.t + dt / dur);
        const u =
          w.ride.t * w.ride.t * (3 - 2 * w.ride.t);
        const p =
          w.ride.kind === "elevator" || !w.ride.link
            ? elevatorPoint(w.ride.from, w.ride.to, u)
            : ridePoint(w.ride.link, w.ride.from, u);
        w.x = p.x;
        w.z = p.z;
        w.eyeY = p.y + 1.62;
        if (w.ride.t >= 1) {
          w.floor = w.ride.to;
          if (w.ride.kind === "elevator") {
            const meta = getBuildingFloor(w.floor);
            const tx = meta?.spawn.x ?? BUILDING.cx;
            const tz = meta?.spawn.z ?? BUILDING.cz;
            const dx = tx - ELEVATOR.x;
            const dz = tz - ELEVATOR.z;
            const len = Math.hypot(dx, dz) || 1;
            w.x = ELEVATOR.x + (dx / len) * 2.8;
            w.z = ELEVATOR.z + (dz / len) * 2.8;
            w.yaw = Math.atan2(-dx, -dz);
            w.pitch = 0.2;
          } else {
            w.x = p.x;
            w.z = p.z;
          }
          w.ride = null;
          w.eyeY = floorEyeY(w.floor);
        }
      } else {
        w.eyeY += (floorEyeY(w.floor) - w.eyeY) * Math.min(1, dt * 8);
      }
      cam.position.set(w.x, w.eyeY, w.z);
      cam.up.set(0, 1, 0);
      const aheadX = -Math.sin(w.yaw);
      const aheadZ = -Math.cos(w.yaw);
      cam.lookAt(
        w.x + aheadX,
        w.eyeY - Math.tan(w.pitch) * 0.85,
        w.z + aheadZ,
      );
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
    let lastHint: string | null = null;

    el.style.touchAction = "none";

    const setHint = (hint: string | null) => {
      if (hint === lastHint) return;
      lastHint = hint;
      onEscalatorHint(hint);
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
        ].includes(e.code)
      ) {
        e.preventDefault();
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
      s.dist = Math.min(fitDist.current * 1.2, Math.max(fitDist.current * 0.86, s.dist));
    };
    const ctx = (e: Event) => e.preventDefault();
    const onMouseMove = (e: MouseEvent) => {
      if (mode !== "walk" || !walk.current) return;
      if (document.pointerLockElement !== el) return;
      walk.current.yaw -= e.movementX * LOOK;
      // movementY is negative when the cursor goes up. Positive pitch looks down.
      walk.current.pitch += e.movementY * LOOK;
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
        walk.current.pitch += (t.clientY - ly) * 0.004;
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
        setHint(
          w.ride.kind === "elevator"
            ? `Elevator · floor ${w.ride.to}`
            : `Riding · floor ${w.ride.to}`,
        );
        if (lastFloor !== w.floor) {
          lastFloor = w.floor;
          onFloorChange(w.floor);
        }
        return;
      }

      if (lastFloor !== w.floor) {
        lastFloor = w.floor;
        onFloorChange(w.floor);
      }

      setHint(
        nearElevator(w.x, w.z)
          ? "In the elevator · pick a floor"
          : null,
      );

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
  const [dpr, setDpr] = useState(1);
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
      // Tight DPR cap, biggest free FPS win on retina
      setDpr(w < 900 ? 1 : Math.min(1.15, window.devicePixelRatio || 1));
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  const cam = useRef<CamState>({
    az: 0.98,
    el: 0.72,
    dist: 150,
    tx: BUILDING.cx,
    ty: -4.2,
    tz: BUILDING.cz,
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
    cam.current.az = 0.98;
    cam.current.el = 0.72;
    cam.current.tx = BUILDING.cx;
    cam.current.ty = -4.2;
    cam.current.tz = BUILDING.cz;
    cam.current.dist = fitDist.current * 1.02;
    if (document.pointerLockElement) document.exitPointerLock?.();
  }, [talk]);

  const callElevator = useCallback((to: BuildingFloorIndex) => {
    const w = walk.current;
    if (!w || w.ride || w.floor === to) return;
    w.x = ELEVATOR.x;
    w.z = ELEVATOR.z;
    w.ride = { kind: "elevator", link: null, from: w.floor, to, t: 0 };
    setActiveFloor(to);
    setEscalatorHint(`Elevator · floor ${to}`);
  }, []);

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
          pitch: 0.22,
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
        Math.max(fitDist.current * 0.86, cam.current.dist * f),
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
      className={`absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(153,69,255,0.08),transparent_45%),radial-gradient(ellipse_at_75%_65%,rgba(20,241,149,0.05),transparent_40%),#020108] ${
        inWalk
          ? "[&_canvas]:cursor-crosshair"
          : "[&_canvas]:cursor-grab [&_canvas]:active:cursor-grabbing"
      }`}
    >
      <Canvas
        dpr={dpr}
        frameloop={frameloop}
        performance={{ min: 0.5, debounce: 180 }}
        gl={{
          antialias: dpr <= 1.15,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
          alpha: false,
        }}
        camera={{ fov: 22, near: 0.08, far: 2500, position: [45, 55, 45] }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          // No fog, keeps Solana sky clean with no black circle
          scene.fog = null;
        }}
      >
        <PerformanceMonitor
          onDecline={() => setDpr((d) => Math.max(0.75, Number(d) * 0.85))}
          onIncline={() =>
            setDpr((d) =>
              Math.min(
                typeof window !== "undefined" && window.innerWidth < 900
                  ? 1
                  : 1.15,
                Number(d) * 1.05,
              ),
            )
          }
        />
        <color attach="background" args={["#020108"]} />
        <SolanaLiquidSky />
        <hemisphereLight args={["#9aa0c8", "#05060c", 0.32]} />
        <directionalLight
          intensity={1.05}
          color="#e8f0ff"
          position={[-14, LOUNGE_Y + 26, 10]}
          castShadow={!inWalk}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={8}
          shadow-camera-far={72}
          shadow-camera-left={-28}
          shadow-camera-right={28}
          shadow-camera-top={28}
          shadow-camera-bottom={-28}
          shadow-bias={-0.00025}
        />
        <directionalLight
          intensity={0.14}
          color="#14F195"
          position={[18, LOUNGE_Y + 12, -8]}
        />
        <directionalLight
          intensity={0.12}
          color="#9945FF"
          position={[-20, LOUNGE_Y + 8, -12]}
        />
        <ambientLight intensity={0.12} color="#a8aec8" />
        <Suspense fallback={null}>
          <StudioEnvironment rig="villa" />
        </Suspense>
        <VillaPostFX enabled={!inWalk && pageVisible} />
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

      {/* Elevator call panel, top floor first, like a real car */}
      <div className="absolute top-14 left-3 z-[4] w-[148px] rounded-2xl border border-[rgba(60,60,250,0.22)] bg-[rgba(8,8,14,0.92)] p-2 shadow-[0_14px_44px_rgba(0,0,0,0.5)] backdrop-blur-md max-[900px]:top-auto max-[900px]:bottom-[7.5rem]">
        <div className="px-1.5 pb-1.5 text-[10px] font-medium tracking-[0.16em] text-[var(--faint)] uppercase">
          Elevator
        </div>
        {[...BUILDING_FLOORS].reverse().map((f) => {
          const on = activeFloor === f.index && inWalk;
          const short = ["Café", "Gym", "Villa", "Sky"][f.index];
          return (
            <button
              key={f.index}
              type="button"
              onClick={() => {
                if (mode === "walk" && walk.current && !walk.current.ride) {
                  if (walk.current.floor === f.index) return;
                  callElevator(f.index);
                  return;
                }
                enterFloor(f.index);
              }}
              className={`mb-1 flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors last:mb-0 ${
                on
                  ? "bg-white text-[#0a0a12]"
                  : "text-[var(--dim)] hover:bg-white/10 hover:text-white"
              }`}
            >
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-semibold"
                style={{
                  background: on ? f.accent : "rgba(255,255,255,0.06)",
                  color: on ? "#0a0a12" : "#fff",
                }}
              >
                {f.index}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium leading-none">
                  {short}
                </span>
                <span
                  className={`mt-0.5 block truncate text-[10px] leading-none ${on ? "text-black/55" : "text-[var(--faint)]"}`}
                >
                  {world.building[f.labelKey]}
                </span>
              </span>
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
        <div className="pointer-events-none absolute inset-x-0 top-14 z-[5] flex justify-center px-3">
          <div
            className="rounded-[14px] border border-[rgba(60,60,250,0.28)] bg-[rgba(8,8,16,0.92)] px-4 py-2.5 text-center shadow-[0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-md"
            style={{ borderColor: `${floorMeta.accent}44` }}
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
                Click to look · WASD move · elevator on the left · T talk · Esc exit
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
    walkPoseRef.current = {
      floor: w.floor,
      x: w.x,
      z: w.z,
      y: w.eyeY - 1.62,
    };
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
