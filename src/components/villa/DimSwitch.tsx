"use client";

import { startTransition } from "react";
import { useWorld } from "@/context/WorldContext";

function prefetch3D() {
  void import("@/components/villa/Villa3D");
}

export function DimSwitch() {
  const { dim, setDim } = useWorld();

  return (
    <div
      className="cc-pill pointer-events-auto absolute top-3.5 left-4 z-[3] max-[900px]:top-2.5 max-[900px]:left-2.5"
      role="group"
      aria-label="Villa dimension"
    >
      {(["2d", "3d"] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={dim === d}
          onClick={() => startTransition(() => setDim(d))}
          onMouseEnter={d === "3d" ? prefetch3D : undefined}
          onFocus={d === "3d" ? prefetch3D : undefined}
          className={`mono h-7 min-w-[40px] rounded-[8px] px-2.5 text-[12px] font-medium tracking-[0.04em] transition-[color,background,box-shadow] duration-150 ${
            dim === d
              ? "bg-text text-[#0b0908] shadow-[0_2px_10px_rgba(244,239,232,0.18)]"
              : "text-dim hover:bg-white/[0.04] hover:text-text"
          }`}
        >
          {d.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
