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
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import {
  ArrowLeft,
  Layers,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CastoriaTower } from "@/components/villa/villa3d/CastoriaTower";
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
import { useWorld } from "@/context/WorldContext";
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

/** Overview shot: low enough to see the lit hull under the deck */
const HERO = { az: 0.72, el: 0.4, ty: 1.4 };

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
    // Hero shot: sculpted isometric framing of the Castoria stack
    state.current.az = HERO.az;
    state.current.el = HERO.el;
    state.current.tx = BUILDING.cx;
    state.current.ty = HERO.ty;
    state.current.tz = BUILDING.cz;
    const stackTop = BUILDING.floorH * 3 + 2.6;
    const corners = [
      [-24, -17],
      [24, -17],
      [-24, 17],
      [24, 17],
    ].flatMap(([x, z]) => [
      new THREE.Vector3(x * 0.6, -13, z * 0.6),
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x * 0.85, stackTop + 1.2, z * 0.8),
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
    state.current.dist = small ? hi * 1.02 : hi * 1.06;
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

const MOVE_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

/** Is the keyboard busy filling in a field? */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return (
    !!el &&
    (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? ""))
  );
}

function DragControls({
  mode,
  state,
  walk,
  fitDist,
  moveInput,
  frozen,
  onFloorChange,
  onEscalatorHint,
  onNearElevatorChange,
}: {
  mode: Mode;
  state: MutableRefObject<CamState>;
  walk: MutableRefObject<WalkState | null>;
  fitDist: MutableRefObject<number>;
  moveInput: MutableRefObject<{ x: number; y: number }>;
  /** True while the visitor is busy with a character and must stay put */
  frozen: MutableRefObject<boolean>;
  onFloorChange: (floor: BuildingFloorIndex) => void;
  onEscalatorHint: (hint: string | null) => void;
  onNearElevatorChange: (near: boolean) => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const keys: Record<string, boolean> = {};
    /** Keys already down when a chat opened: their repeats must not type */
    const carried = new Set<string>();
    let wasFrozen = false;
    let modeDrag: "pan" | "orbit" | "look" | null = null;
    let lx = 0;
    let ly = 0;
    let touchId: number | null = null;
    let lastHint: string | null = null;
    let lastNearElev = false;

    el.style.touchAction = "none";

    const setHint = (hint: string | null) => {
      if (hint === lastHint) return;
      lastHint = hint;
      onEscalatorHint(hint);
    };

    const setNearElev = (near: boolean) => {
      if (near === lastNearElev) return;
      lastNearElev = near;
      onNearElevatorChange(near);
    };

    const releaseKeys = () => {
      for (const code of Object.keys(keys)) keys[code] = false;
    };

    /** Drops held keys as a chat opens and starts clean when it ends */
    const syncFrozen = () => {
      if (frozen.current === wasFrozen) return frozen.current;
      wasFrozen = frozen.current;
      carried.clear();
      if (wasFrozen) {
        for (const code of Object.keys(keys)) if (keys[code]) carried.add(code);
      }
      releaseKeys();
      if (modeDrag === "look") modeDrag = null;
      return wasFrozen;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const busy = syncFrozen();
      if (busy && e.repeat && carried.has(e.code)) {
        e.preventDefault();
        return;
      }
      carried.delete(e.code);
      if (busy || isTyping(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      keys[e.code] = true;
      if (MOVE_KEYS.has(e.code)) e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      carried.delete(e.code);
    };
    const onBlur = () => {
      releaseKeys();
      carried.clear();
    };
    // Looking around mid-chat must not take the cursor out of the message box
    const keepFocus = (e: MouseEvent) => {
      if (mode === "walk" && frozen.current) e.preventDefault();
    };

    const look = (dx: number, dy: number, rate: number) => {
      const w = walk.current;
      if (!w) return;
      w.yaw -= dx * rate;
      // dy is negative when the cursor goes up. Positive pitch looks down.
      w.pitch = Math.max(-1.15, Math.min(1.15, w.pitch + dy * rate));
    };

    const down = (e: PointerEvent) => {
      if (mode === "walk") {
        if (e.button !== 0) return;
        if (!frozen.current) {
          // Browsers refuse this for a moment after Escape; the next click works
          Promise.resolve(el.requestPointerLock?.()).catch(() => {});
        } else if (e.pointerType === "mouse") {
          // The cursor stays free for the chat, so drag to look instead
          modeDrag = "look";
          lx = e.clientX;
          ly = e.clientY;
          el.setPointerCapture(e.pointerId);
        }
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
      if (mode === "walk" && modeDrag !== "look") return;
      if (!modeDrag) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      if (modeDrag === "look") {
        look(dx, dy, 0.004);
        return;
      }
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
      s.dist = Math.min(fitDist.current * 1.35, Math.max(fitDist.current * 0.55, s.dist));
    };
    const ctx = (e: Event) => e.preventDefault();
    const onMouseMove = (e: MouseEvent) => {
      if (mode !== "walk" || !walk.current) return;
      if (document.pointerLockElement !== el) return;
      look(e.movementX, e.movementY, LOOK);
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
        look(t.clientX - lx, t.clientY - ly, 0.004);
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
        setNearElev(false);
        setHint(
          w.ride.kind === "elevator"
            ? `Elevator · LVL ${w.ride.to}`
            : `LVL ${w.ride.to}`,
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

      const isNearElev = nearElevator(w.x, w.z);
      setNearElev(isNearElev);
      setHint(isNearElev ? "elevator" : null);

      if (syncFrozen()) return;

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
    window.addEventListener("blur", onBlur);
    el.addEventListener("mousedown", keepFocus);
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
      window.removeEventListener("blur", onBlur);
      el.removeEventListener("mousedown", keepFocus);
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
      onNearElevatorChange(false);
    };
  }, [
    gl,
    mode,
    state,
    walk,
    fitDist,
    moveInput,
    frozen,
    onFloorChange,
    onEscalatorHint,
    onNearElevatorChange,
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

const FLOOR_SHORT = ["Café", "Gym", "Villa", "Sky"] as const;

const ELEVATOR_FLOORS: ReadonlyArray<{
  index: BuildingFloorIndex;
  code: string;
  name: string;
  accent: string;
}> = [
  { index: 3, code: "03", name: "Sky Lounge", accent: "#9945FF" },
  { index: 2, code: "02", name: "The Villa", accent: "#3c3cfa" },
  { index: 1, code: "01", name: "Candle Gym", accent: "#14F195" },
  { index: 0, code: "00", name: "Candle Café", accent: "#FFD166" },
];

export function Villa3D() {
  const { dim, zone, selectedId, selectedEpisode } = useWorld();
  const sceneActive = dim === "3d" && zone !== "afterglow";
  const [mode, setMode] = useState<Mode>("orbit");
  const [activeFloor, setActiveFloor] = useState<BuildingFloorIndex | null>(
    null,
  );
  const [elevatorOpen, setElevatorOpen] = useState(false);
  const [atElevator, setAtElevator] = useState(false);
  const [escalatorHint, setEscalatorHint] = useState<string | null>(null);
  const [pageVisible, setPageVisible] = useState(true);
  const [dpr, setDpr] = useState(1);
  const prevAtElevator = useRef(false);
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
      // Balanced DPR cap: crisp up to 1.5 on desktop, 1 on mobile
      setDpr(w < 900 ? 1 : Math.min(1.5, window.devicePixelRatio || 1));
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  const cam = useRef<CamState>({
    az: HERO.az,
    el: HERO.el,
    dist: 150,
    tx: BUILDING.cx,
    ty: HERO.ty,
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
  const closeTalk = talk?.closeTalk;

  // Chatting with a character, or reading their profile, holds the visitor still
  const busy = !!talk?.partnerId || !!selectedId || !!selectedEpisode;
  const frozen = useRef(false);
  useLayoutEffect(() => {
    frozen.current = busy;
    moveInput.current = { x: 0, y: 0 };
    // Hand the mouse back so the chat can be clicked
    if (busy && document.pointerLockElement) document.exitPointerLock?.();
  }, [busy]);

  const exitWalk = useCallback(() => {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    walk.current = null;
    walkPoseRef.current = null;
    talk?.setNearby(null);
    talk?.closeTalk();
    enterTarget.current = null;
    setMode("orbit");
    setActiveFloor(null);
    setElevatorOpen(false);
    setAtElevator(false);
    prevAtElevator.current = false;
    cam.current.az = HERO.az;
    cam.current.el = HERO.el;
    cam.current.tx = BUILDING.cx;
    cam.current.ty = HERO.ty;
    cam.current.tz = BUILDING.cz;
    cam.current.dist = fitDist.current * 1.06;
    if (document.pointerLockElement) document.exitPointerLock?.();
  }, [talk]);

  const callElevator = useCallback((to: BuildingFloorIndex) => {
    const w = walk.current;
    if (!w || w.ride || w.floor === to) return;
    closeTalk?.();
    w.x = ELEVATOR.x;
    w.z = ELEVATOR.z;
    w.ride = { kind: "elevator", link: null, from: w.floor, to, t: 0 };
    setActiveFloor(to);
    setElevatorOpen(false);
    setEscalatorHint(`Elevator · LVL ${to}`);
  }, [closeTalk]);

  const enterFloor = useCallback((floor: BuildingFloorIndex) => {
    const meta = getBuildingFloor(floor);
    if (!meta) return;
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    walk.current = null;
    closeTalk?.();
    if (document.pointerLockElement) document.exitPointerLock?.();
    setActiveFloor(floor);
    setElevatorOpen(false);
    setMode("entering");
    // Aim from a gentle approach so the lerp ends near eye height, not a top-down stare
    cam.current.az = meta.spawn.yaw;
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
  }, [closeTalk]);

  const rideTo = useCallback(
    (idx: BuildingFloorIndex) => {
      if (mode === "walk" && walk.current) {
        if (walk.current.ride) return;
        if (walk.current.floor === idx) {
          setElevatorOpen(false);
          return;
        }
        callElevator(idx);
        return;
      }
      enterFloor(idx);
    },
    [mode, callElevator, enterFloor],
  );

  const api = useRef<Api>({
    reset: () => exitWalk(),
    zoom: (f: number) => {
      if (mode !== "orbit") return;
      cam.current.dist = Math.min(
        fitDist.current * 1.35,
        Math.max(fitDist.current * 0.55, cam.current.dist * f),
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

  // Auto-open elevator panel on proximity entry (false -> true) and auto-close on leave (true -> false)
  useEffect(() => {
    const wasNear = prevAtElevator.current;
    prevAtElevator.current = atElevator;
    if (mode !== "walk") return;
    if (!wasNear && atElevator && !talk?.partnerId) {
      setElevatorOpen(true);
    } else if (wasNear && !atElevator) {
      setElevatorOpen(false);
    }
  }, [atElevator, mode, talk?.partnerId]);

  // NO-ESC pointer release: free mouse cursor immediately when elevator panel opens
  useEffect(() => {
    if (!elevatorOpen) return;
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [elevatorOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // An open pop-up handles its own keys, Escape included
      if (selectedId || selectedEpisode) return;
      if (e.code === "Escape" && !e.isComposing && mode === "walk" && talk?.partnerId) {
        talk.closeTalk();
        return;
      }
      if (isTyping(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Escape" && (mode === "walk" || mode === "entering")) {
        if (elevatorOpen) {
          setElevatorOpen(false);
          return;
        }
        exitWalk();
        return;
      }
      if (e.code === "KeyE" && mode === "walk" && !talk?.partnerId) {
        e.preventDefault();
        setElevatorOpen((o) => !o);
        return;
      }
      if (
        mode === "walk" &&
        !talk?.partnerId &&
        (atElevator || elevatorOpen) &&
        (e.key === "0" || e.key === "1" || e.key === "2" || e.key === "3")
      ) {
        e.preventDefault();
        rideTo(Number(e.key) as BuildingFloorIndex);
        return;
      }
      if (
        (e.code === "KeyT" || e.key === "t" || e.key === "T") &&
        mode === "walk" &&
        talk?.nearbyId &&
        !talk.partnerId
      ) {
        e.preventDefault();
        talk.openTalk(talk.nearbyId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, exitWalk, talk, selectedId, selectedEpisode, elevatorOpen, atElevator, rideTo]);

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
          antialias: dpr <= 1.5,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
          alpha: false,
        }}
        camera={{ fov: 22, near: 0.08, far: 2500, position: [45, 55, 45] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.12;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <PerformanceMonitor
          onDecline={() => setDpr((d) => Math.max(0.75, Number(d) * 0.85))}
          onIncline={() =>
            setDpr((d) =>
              Math.min(
                typeof window !== "undefined" && window.innerWidth < 900
                  ? 1
                  : 1.5,
                Number(d) * 1.05,
              ),
            )
          }
        />
        <color attach="background" args={["#050508"]} />
        <SolanaLiquidSky />
        <hemisphereLight args={["#6f7cb8", "#070812", 0.34]} />
        <ambientLight intensity={0.04} color="#8b93ff" />
        <directionalLight
          intensity={1.35}
          color="#eef3ff"
          position={[-16, LOUNGE_Y + 28, 18]}
        />
        <directionalLight
          intensity={0.55}
          color="#6d63ff"
          position={[22, LOUNGE_Y + 14, -18]}
        />
        <directionalLight
          intensity={0.38}
          color="#ffd9a8"
          position={[-22, LOUNGE_Y + 6, -14]}
        />
        <Suspense fallback={null}>
          <StudioEnvironment rig="villa" />
        </Suspense>
        <VillaPostFX enabled={!inWalk && pageVisible} />
        <CastoriaTower />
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
          frozen={frozen}
          onFloorChange={setActiveFloor}
          onEscalatorHint={setEscalatorHint}
          onNearElevatorChange={setAtElevator}
        />
        <FloorClickBridge onEnter={enterFloor} />
        <SyncWalkPose walk={walk} />
      </Canvas>

      {/* Top-left HUD: compact floor selector in orbit, single-row cinema pill in walk */}
      {inWalk && floorMeta ? (
        <div className="pointer-events-auto absolute top-12 left-3 z-[5] flex flex-col items-start gap-1.5">
          <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[rgba(8,8,14,0.74)] p-1 pr-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <button
              type="button"
              title="Exit walkthrough"
              aria-label="Exit walkthrough"
              onClick={exitWalk}
              className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={14} />
            </button>
            <span className="h-3.5 w-px bg-white/12" aria-hidden />
            <span
              className="ml-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor: floorMeta.accent,
                boxShadow: `0 0 8px ${floorMeta.accent}`,
              }}
              aria-hidden
            />
            <span className="px-1 font-mono text-[10.5px] font-medium tracking-[0.12em] text-white/60 uppercase">
              LVL {floorMeta.index}
            </span>
            <span className="text-[12.5px] font-medium tracking-[-0.01em] text-white">
              {FLOOR_SHORT[floorMeta.index]}
            </span>
            <button
              type="button"
              title="Elevator (E)"
              aria-label="Elevator floors"
              aria-expanded={elevatorOpen}
              onClick={() => setElevatorOpen((o) => !o)}
              className={`ml-1 grid h-7 w-7 place-items-center rounded-full transition-colors ${
                elevatorOpen
                  ? "bg-white/15 text-white"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Layers size={13} />
            </button>
          </div>
        </div>
      ) : (
        <div className="absolute top-14 left-3 z-[4] w-[114px] rounded-2xl border border-white/10 bg-[rgba(8,8,14,0.78)] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md max-[900px]:top-auto max-[900px]:bottom-4">
          {[...BUILDING_FLOORS].reverse().map((f) => (
            <button
              key={f.index}
              type="button"
              onClick={() => enterFloor(f.index)}
              className="mb-0.5 flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-[12px] text-[var(--dim)] transition-colors last:mb-0 hover:bg-white/10 hover:text-white"
            >
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-white/8 font-mono text-[10px] font-semibold text-white">
                {f.index}
              </span>
              <span className="truncate font-medium">
                {FLOOR_SHORT[f.index]}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Orbit camera controls (hidden in walk mode) */}
      {!inWalk ? (
        <div className="absolute top-11 right-3.5 z-[2] flex flex-col gap-1.5 max-[900px]:top-auto max-[900px]:right-2.5 max-[900px]:bottom-4">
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
        </div>
      ) : null}

      {/* Luxury Elevator Button Panel (centered-right glassmorphic console, no-ESC click) */}
      {inWalk && elevatorOpen ? (
        <aside
          aria-label="Elevator floor selector"
          className="pointer-events-auto absolute right-3.5 bottom-20 z-[6] w-[220px] rounded-2xl border border-white/15 bg-[rgba(8,8,15,0.88)] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.68),0_0_0_1px_rgba(255,255,255,0.04)_inset] backdrop-blur-xl sm:top-1/2 sm:right-4 sm:bottom-auto sm:-translate-y-1/2"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#14F195] shadow-[0_0_8px_#14F195]" />
              <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-white/70 uppercase">
                Elevator
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[9.5px] text-white/55">
                0–3
              </span>
              <button
                type="button"
                onClick={() => setElevatorOpen(false)}
                aria-label="Close elevator panel"
                className="grid h-5 w-5 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X size={12} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {ELEVATOR_FLOORS.map((f) => {
              const isHere = activeFloor === f.index;
              return (
                <button
                  key={f.index}
                  type="button"
                  onClick={() => rideTo(f.index)}
                  className={`group flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all ${
                    isHere
                      ? "border-white/25 bg-white/12 text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)]"
                      : "border-white/6 bg-white/[0.03] text-white/80 hover:border-white/20 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-lg font-mono text-[10.5px] font-bold transition-transform group-hover:scale-105"
                    style={{
                      backgroundColor: isHere
                        ? f.accent
                        : "rgba(255,255,255,0.08)",
                      color: isHere ? "#07070c" : f.accent,
                      boxShadow: isHere ? `0 0 12px ${f.accent}88` : "none",
                    }}
                  >
                    {f.code}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium tracking-[-0.01em]">
                    {f.name}
                  </span>
                  {isHere ? (
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.1em] text-white uppercase">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: f.accent,
                          boxShadow: `0 0 8px ${f.accent}`,
                        }}
                      />
                      HERE
                    </span>
                  ) : (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full opacity-70 transition-opacity group-hover:opacity-100"
                      style={{
                        backgroundColor: f.accent,
                        boxShadow: `0 0 6px ${f.accent}`,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      ) : null}

      {/* Single actionable elevator prompt (never stacked with talk prompts) */}
      {mode === "walk" &&
      escalatorHint &&
      !elevatorOpen &&
      !talk?.partnerId &&
      !(talk?.nearbyId && talk?.noticedText) ? (
        <div className="pointer-events-auto absolute bottom-12 left-1/2 z-[5] -translate-x-1/2">
          {escalatorHint === "elevator" ? (
            <button
              type="button"
              onClick={() => setElevatorOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[rgba(8,8,14,0.82)] px-3 py-1.5 text-[11.5px] font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors hover:bg-white/15"
            >
              <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">
                E
              </kbd>
              <span>Elevator</span>
            </button>
          ) : (
            <div className="rounded-full border border-white/12 bg-[rgba(8,8,14,0.76)] px-3 py-1 font-mono text-[11px] tracking-[0.06em] text-white/90 uppercase shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md">
              {escalatorHint}
            </div>
          )}
        </div>
      ) : null}

      {/* Bottom-center: whisper-thin keycap micro-pill */}
      {mode === "walk" && talk?.partnerId ? (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[5] hidden items-center gap-1.5 rounded-full border border-white/10 bg-[rgba(8,8,14,0.74)] px-3 py-1 text-[11px] text-white/70 backdrop-blur-md sm:flex">
          <span>Movement paused</span>
          <span className="text-white/25" aria-hidden>
            ·
          </span>
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
            Esc
          </kbd>
          <span>End chat</span>
        </div>
      ) : null}
      {mode === "walk" && !busy ? (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-[5] hidden -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/10 bg-[rgba(8,8,14,0.64)] px-3 py-1 text-[11px] text-white/70 opacity-60 backdrop-blur-md transition-opacity hover:opacity-100 sm:flex">
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
              WASD
            </kbd>
            <span>Move</span>
          </span>
          <span className="text-white/25" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={() => setElevatorOpen((o) => !o)}
            className="flex items-center gap-1 text-white/70 transition-colors hover:text-white"
          >
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
              E
            </kbd>
            <span>Elevator</span>
          </button>
          <span className="text-white/25" aria-hidden>
            ·
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
              T
            </kbd>
            <span>Talk</span>
          </span>
        </div>
      ) : null}

      {/* Mobile walk pad */}
      {mode === "walk" && !busy ? (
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
