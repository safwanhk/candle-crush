"use client";

import Link from "next/link";
import type { MutableRefObject } from "react";
import type { FloorDef } from "@/data/floors";
import { FLOORS } from "@/data/floors";

export function WalkHUD({
  floor,
  zone,
  zoneHint,
  lockedHint,
  onExit,
  moveRef,
}: {
  floor: FloorDef;
  zone: string | null;
  zoneHint: string | null;
  lockedHint: boolean;
  onExit: () => void;
  moveRef: MutableRefObject<{ x: number; y: number }>;
}) {
  const setMove = (x: number, y: number) => {
    moveRef.current.x = x;
    moveRef.current.y = y;
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-text">
      {/* Top bar */}
      <div className="pointer-events-auto absolute top-0 right-0 left-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="rounded-[14px] border border-line2 bg-[rgba(10,8,7,0.88)] px-3 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-md">
          <div
            className="font-mono text-[10px] tracking-[0.14em] uppercase"
            style={{ color: floor.accent }}
          >
            POV walkthrough · Floor {floor.index}
          </div>
          <div className="text-[16px] font-semibold tracking-[-0.02em]">
            {floor.name}
          </div>
          <div className="mt-0.5 max-w-[42ch] text-[12px] text-dim">
            {zone ? (
              <>
                <span className="text-text">{zone}</span>
                {zoneHint ? ` · ${zoneHint}` : null}
              </>
            ) : (
              floor.walkthrough
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onExit}
            className="rounded-[11px] border border-line2 bg-[rgba(10,8,7,0.88)] px-3 py-2 text-[12px] text-dim backdrop-blur-md hover:text-text"
          >
            Exit walkthrough
          </button>
          <Link
            href={floor.href}
            className="rounded-[11px] border px-3 py-2 text-[12px] backdrop-blur-md"
            style={{
              borderColor: `${floor.accent}55`,
              color: floor.accent,
              background: `${floor.accent}14`,
            }}
          >
            Floor desk →
          </Link>
        </div>
      </div>

      {/* Crosshair */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2"
        aria-hidden
      >
        <span
          className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2"
          style={{ background: `${floor.accent}99` }}
        />
        <span
          className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2"
          style={{ background: `${floor.accent}99` }}
        />
      </div>

      {/* Click to look */}
      {lockedHint ? (
        <div className="pointer-events-none absolute top-[42%] left-1/2 w-[min(320px,86vw)] -translate-x-1/2 rounded-[14px] border border-line2 bg-[rgba(10,8,7,0.9)] px-4 py-3 text-center text-[13px] text-dim backdrop-blur-md">
          Click the scene to look around ·{" "}
          <span className="text-text">WASD</span> to walk · Esc releases mouse
        </div>
      ) : null}

      {/* Floor switcher */}
      <div className="pointer-events-auto absolute right-3 bottom-3 left-3 flex gap-1.5 overflow-x-auto sm:right-auto sm:left-1/2 sm:max-w-[720px] sm:-translate-x-1/2 sm:justify-center">
        {FLOORS.map((f) => (
          <Link
            key={f.id}
            href={`/building/walk/${f.id}`}
            className={`shrink-0 rounded-[11px] border px-2.5 py-1.5 font-mono text-[10px] tracking-[0.08em] uppercase backdrop-blur-md ${
              f.id === floor.id
                ? "border-white/25 bg-panel2 text-text"
                : "border-line2 bg-[rgba(10,8,7,0.75)] text-dim"
            }`}
            style={
              f.id === floor.id
                ? { boxShadow: `inset 0 -2px 0 ${f.accent}` }
                : undefined
            }
          >
            {f.index} {f.name}
          </Link>
        ))}
      </div>

      {/* Mobile move pad */}
      <div className="pointer-events-auto absolute bottom-20 left-3 grid grid-cols-3 gap-1 sm:hidden">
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
