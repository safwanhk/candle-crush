"use client";

import { Canvas } from "@react-three/fiber";
import { ArrowLeft, Layers, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { FloorInterior } from "@/components/walkthrough/FloorInterior";
import { PlayerControls } from "@/components/walkthrough/PlayerControls";
import { FLOORS, getFloor, type FloorId } from "@/data/floors";
import { getFloorSpace } from "@/data/floorSpaces";

const ELEVATOR_DECK: ReadonlyArray<{
  key: "0" | "1" | "2" | "3";
  code: string;
  name: string;
  accent: string;
  floorId: FloorId;
}> = [
  { key: "3", code: "03", name: "Sky Lounge", accent: "#9945FF", floorId: "rooftop" },
  { key: "2", code: "02", name: "The Villa", accent: "#3c3cfa", floorId: "villa" },
  { key: "1", code: "01", name: "Candle Gym", accent: "#14F195", floorId: "arena" },
  { key: "0", code: "00", name: "Candle Café", accent: "#FFD166", floorId: "lobby" },
];

const EXTRA_FLOORS: ReadonlyArray<FloorId> = ["confessional", "observatory"];

export function FloorWalkClient({ floorId }: { floorId: string }) {
  const router = useRouter();
  const floor = useMemo(() => getFloor(floorId as FloorId), [floorId]);
  const space = useMemo(
    () => (floor ? getFloorSpace(floor.id) : null),
    [floor],
  );
  const [mounted, setMounted] = useState(false);
  const [zone, setZone] = useState<string | null>(null);
  const [floorsOpen, setFloorsOpen] = useState(false);
  const moveRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!floor) router.replace("/building");
  }, [floor, router]);

  // NO-ESC pointer release: free the cursor immediately when the elevator panel opens
  useEffect(() => {
    if (!floorsOpen) return;
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [floorsOpen]);

  const rideToFloor = useCallback(
    (targetId: FloorId) => {
      setFloorsOpen(false);
      if (floor && floor.id === targetId) return;
      router.push(`/building/walk/${targetId}`);
    },
    [floor, router],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "KeyE") {
        e.preventDefault();
        setFloorsOpen((open) => !open);
        return;
      }
      if (e.code === "Escape" && floorsOpen) {
        setFloorsOpen(false);
        return;
      }
      if (floorsOpen) {
        const match = ELEVATOR_DECK.find((d) => d.key === e.key);
        if (match) {
          e.preventDefault();
          rideToFloor(match.floorId);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [floorsOpen, rideToFloor]);

  const onZone = useCallback((name: string | null) => setZone(name), []);
  const setMove = useCallback((x: number, y: number) => {
    moveRef.current.x = x;
    moveRef.current.y = y;
  }, []);

  if (!floor || !space || !mounted) {
    return (
      <div className="grid h-[100dvh] place-items-center bg-[#07080b] text-[13px] text-[var(--dim)]">
        Entering floor…
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#07080b]">
      {/* Minimal floating cinema HUD */}
      <div className="pointer-events-none absolute inset-0 z-10 text-[var(--text)]">
        {/* Top-left: single-row glass pill (LVL badge + elevator toggle + exit) */}
        <div className="pointer-events-auto absolute top-3.5 left-3.5 flex flex-col items-start gap-2">
          <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[rgba(8,8,14,0.72)] p-1 pr-2 shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => router.push("/building")}
              aria-label="Exit walkthrough"
              title="Exit walkthrough"
              className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={14} />
            </button>
            <span className="h-3.5 w-px bg-white/12" aria-hidden />
            <span
              className="ml-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor: floor.accent,
                boxShadow: `0 0 8px ${floor.accent}`,
              }}
              aria-hidden
            />
            <span className="px-1 font-mono text-[10.5px] font-medium tracking-[0.12em] text-white/60 uppercase">
              LVL {floor.index}
            </span>
            <span className="text-[12.5px] font-medium tracking-[-0.01em] text-white">
              {floor.name}
            </span>
            <button
              type="button"
              onClick={() => setFloorsOpen((o) => !o)}
              aria-label="Switch floor"
              aria-expanded={floorsOpen}
              title="Switch floor (E)"
              className={`ml-1 grid h-7 w-7 place-items-center rounded-full transition-colors ${
                floorsOpen
                  ? "bg-white/15 text-white"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Layers size={13} />
            </button>
          </div>
        </div>

        {/* Luxury Elevator Button Panel (centered-right glassmorphic console, no-ESC click) */}
        {floorsOpen ? (
          <aside
            aria-label="Elevator floor selector"
            className="pointer-events-auto absolute right-3.5 bottom-20 z-20 w-[224px] rounded-2xl border border-white/15 bg-[rgba(8,8,15,0.88)] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.68),0_0_0_1px_rgba(255,255,255,0.04)_inset] backdrop-blur-xl sm:top-1/2 sm:right-4 sm:bottom-auto sm:-translate-y-1/2"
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
                  onClick={() => setFloorsOpen(false)}
                  aria-label="Close elevator panel"
                  className="grid h-5 w-5 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {ELEVATOR_DECK.map((d) => {
                const isHere = floor.id === d.floorId;
                return (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => rideToFloor(d.floorId)}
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
                          ? d.accent
                          : "rgba(255,255,255,0.08)",
                        color: isHere ? "#07070c" : d.accent,
                        boxShadow: isHere ? `0 0 12px ${d.accent}88` : "none",
                      }}
                    >
                      {d.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium tracking-[-0.01em]">
                      {d.name}
                    </span>
                    {isHere ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.1em] text-white uppercase">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: d.accent,
                            boxShadow: `0 0 8px ${d.accent}`,
                          }}
                        />
                        HERE
                      </span>
                    ) : (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full opacity-70 transition-opacity group-hover:opacity-100"
                        style={{
                          backgroundColor: d.accent,
                          boxShadow: `0 0 6px ${d.accent}`,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center gap-1 border-t border-white/10 pt-2">
              {EXTRA_FLOORS.map((id) => {
                const extra = FLOORS.find((f) => f.id === id);
                if (!extra) return null;
                const active = floor.id === extra.id;
                return (
                  <Link
                    key={extra.id}
                    href={`/building/walk/${extra.id}`}
                    onClick={() => setFloorsOpen(false)}
                    className={`flex-1 truncate rounded-lg px-2 py-1 text-center text-[10.5px] font-medium transition-colors ${
                      active
                        ? "bg-white text-[#0a0a12]"
                        : "bg-white/5 text-white/65 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {extra.name.replace(/^The\s+/i, "")}
                  </Link>
                );
              })}
            </div>
          </aside>
        ) : null}

        {/* Whisper-thin center reticle */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/45"
          aria-hidden
        />

        {/* Single contextual zone pill (only when standing inside a named zone) */}
        {zone ? (
          <div className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 rounded-full border border-white/12 bg-[rgba(8,8,14,0.72)] px-3 py-1 text-[11.5px] font-medium tracking-[0.02em] text-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md">
            {zone}
          </div>
        ) : null}

        {/* Bottom-center: whisper-thin keycap micro-pill */}
        <div className="pointer-events-auto absolute bottom-3.5 left-1/2 hidden -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/10 bg-[rgba(8,8,14,0.64)] px-3 py-1 text-[11px] text-white/70 opacity-60 backdrop-blur-md transition-opacity hover:opacity-100 sm:flex">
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
            onClick={() => setFloorsOpen((o) => !o)}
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
              ESC
            </kbd>
            <span>Cursor</span>
          </span>
        </div>

        {/* Mobile move pad */}
        <div className="pointer-events-auto absolute bottom-6 left-3.5 grid grid-cols-3 gap-1 sm:hidden">
          <span />
          <Pad
            label="↑"
            onPress={() => setMove(0, -1)}
            onRelease={() => setMove(0, 0)}
          />
          <span />
          <Pad
            label="←"
            onPress={() => setMove(-1, 0)}
            onRelease={() => setMove(0, 0)}
          />
          <Pad
            label="↓"
            onPress={() => setMove(0, 1)}
            onRelease={() => setMove(0, 0)}
          />
          <Pad
            label="→"
            onPress={() => setMove(1, 0)}
            onRelease={() => setMove(0, 0)}
          />
        </div>
      </div>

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
          color={floor.accent}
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
      className="grid h-11 w-11 place-items-center rounded-xl border border-white/12 bg-[rgba(8,8,14,0.78)] text-[14px] text-white backdrop-blur-md"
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
