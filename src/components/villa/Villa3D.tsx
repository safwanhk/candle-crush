"use client";

import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { House } from "@/components/villa/villa3d/House";
import { useWorld } from "@/context/WorldContext";
import { BUILDING } from "@/data/venues";

type CamState = {
  az: number;
  el: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
};

const LOUNGE_Y = BUILDING.loungeY;

function CameraRig({
  state,
  fitDist,
}: {
  state: React.MutableRefObject<CamState>;
  fitDist: React.MutableRefObject<number>;
}) {
  const { camera, size } = useThree();

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 26;
    cam.near = 0.5;
    cam.far = 400;
    cam.updateProjectionMatrix();

    // fit whole multi-story building, focus on Floor 2 lounge
    const topY = BUILDING.floors * BUILDING.floorH + 3.5;
    const corners = [
      [-20.5, -13.2],
      [20.6, -13.2],
      [-20.5, 13.4],
      [20.6, 13.4],
    ].flatMap(([x, z]) => [
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x, LOUNGE_Y + 2.8, z),
      new THREE.Vector3(x, topY, z),
    ]);
    let lo = 10;
    let hi = 280;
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
        return Math.abs(q.x) < 0.94 && Math.abs(q.y) < 0.9;
      });
      if (ok) hi = mid;
      else lo = mid;
    }
    fitDist.current = hi;
    const small = size.width < 700;
    state.current.ty = LOUNGE_Y - 1.8;
    state.current.dist = small ? hi * 0.85 : hi * 1.05;
    state.current.tz = small ? 1 : 2;
  }, [camera, size.width, size.height, state, fitDist]);

  useFrame(() => {
    const s = state.current;
    const ce = Math.cos(s.el);
    camera.position.set(
      s.tx + Math.sin(s.az) * ce * s.dist,
      s.ty + Math.sin(s.el) * s.dist,
      s.tz + Math.cos(s.az) * ce * s.dist,
    );
    camera.lookAt(s.tx, s.ty, s.tz);
  });

  return null;
}

function DragControls({
  state,
  fitDist,
}: {
  state: React.MutableRefObject<CamState>;
  fitDist: React.MutableRefObject<number>;
}) {
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    let mode: "pan" | "orbit" | null = null;
    let lx = 0;
    let ly = 0;

    el.style.cursor = "grab";
    el.style.touchAction = "none";

    const down = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      mode = e.button === 2 || e.shiftKey ? "orbit" : "pan";
      lx = e.clientX;
      ly = e.clientY;
      el.style.cursor = "grabbing";
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!mode) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      const s = state.current;
      if (mode === "orbit") {
        s.az -= dx * 0.005;
        s.el = Math.min(1.25, Math.max(0.28, s.el + dy * 0.003));
      } else {
        const speed = s.dist * 0.0016;
        // Flip dy so drag-up moves the house up (same direction as the hand)
        const py = -dy;
        s.tx -= (Math.cos(s.az) * dx - Math.sin(s.az) * py) * speed;
        s.tz -= (-Math.sin(s.az) * dx - Math.cos(s.az) * py) * speed;
        s.tx = Math.min(19, Math.max(-19, s.tx));
        s.tz = Math.min(12, Math.max(-12, s.tz));
      }
    };
    const up = () => {
      mode = null;
      el.style.cursor = "grab";
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = state.current;
      s.dist *= e.deltaY > 0 ? 1.08 : 0.92;
      s.dist = Math.min(fitDist.current * 1.12, Math.max(9, s.dist));
    };
    const ctx = (e: Event) => e.preventDefault();

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", ctx);
    return () => {
      el.style.cursor = "";
      el.style.touchAction = "";
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", ctx);
    };
  }, [gl, state, fitDist]);

  return null;
}

export function Villa3D() {
  const { clock, liveDates } = useWorld();
  const cam = useRef<CamState>({
    az: 0.95,
    el: 0.55,
    dist: 85,
    tx: 1,
    ty: LOUNGE_Y - 1.8,
    tz: 2,
  });
  const fitDist = useRef(90);
  const api = useRef({
    reset: () => {
      cam.current.az = 0.95;
      cam.current.el = 0.55;
      cam.current.tx = 1;
      cam.current.ty = LOUNGE_Y - 1.8;
      cam.current.tz = 2;
      cam.current.dist = fitDist.current * 1.05;
    },
    zoom: (f: number) => {
      cam.current.dist = Math.min(
        fitDist.current * 1.2,
        Math.max(12, cam.current.dist * f),
      );
    },
    turn: (d: number) => {
      cam.current.az += d;
    },
  });

  return (
    <div className="absolute inset-0 bg-[#07080b] [&_canvas]:cursor-grab [&_canvas]:active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.25]}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        camera={{ fov: 26, near: 0.5, far: 220, position: [40, 40, 40] }}
        style={{ cursor: "grab" }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.2;
          gl.shadowMap.enabled = false;
          scene.fog = new THREE.Fog("#07080b", 70, 140);
          gl.domElement.style.cursor = "grab";
        }}
      >
        <color attach="background" args={["#07080b"]} />
        <hemisphereLight args={["#5a6690", "#241a12", 1.15]} />
        <directionalLight
          intensity={1.05}
          color="#a9b9ff"
          position={[-22, 40, -14]}
        />
        <ambientLight intensity={0.22} />
        <House />
        <CameraRig state={cam} fitDist={fitDist} />
        <DragControls state={cam} fitDist={fitDist} />
      </Canvas>

      <div className="absolute top-11 right-3.5 z-[2] flex flex-col gap-1.5 max-[900px]:top-auto max-[900px]:right-2.5 max-[900px]:bottom-[120px]">
        {[
          { label: "Reset", icon: <RotateCcw size={14} />, fn: () => api.current.reset() },
          { label: "Rotate left", icon: <span className="font-mono text-[11px]">↺</span>, fn: () => api.current.turn(-0.35) },
          { label: "Rotate right", icon: <span className="font-mono text-[11px]">↻</span>, fn: () => api.current.turn(0.35) },
          { label: "Zoom in", icon: <ZoomIn size={14} />, fn: () => api.current.zoom(0.88) },
          { label: "Zoom out", icon: <ZoomOut size={14} />, fn: () => api.current.zoom(1.12) },
          { label: "Fit", icon: <Maximize2 size={14} />, fn: () => api.current.reset() },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            title={b.label}
            aria-label={b.label}
            onClick={b.fn}
            className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-line2 bg-[rgba(12,12,14,0.82)] text-text backdrop-blur-[6px] hover:border-faint"
          >
            {b.icon}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute top-3.5 right-4 font-mono text-[11.5px] tracking-[0.06em] text-dim uppercase">
        {clock} UTC{liveDates[0] ? ` · ${liveDates.length} live` : ""}
      </div>
      <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full border border-line2 bg-black/40 px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-faint uppercase">
        Floor 2 villa · Drag pan · Shift-drag orbit · Scroll zoom
      </div>
    </div>
  );
}
