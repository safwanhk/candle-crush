"use client";

import { useWorld } from "@/context/WorldContext";

function prefetch3D() {
  void import("@/components/villa/Villa3D");
}

export function DimSwitch() {
  const { dim, setDim } = useWorld();

  return (
    <div
      className="pointer-events-auto absolute top-3.5 left-4 z-[3] flex gap-0.5 rounded-[10px] border border-line2 bg-[rgba(12,12,14,0.82)] p-[3px] backdrop-blur-[6px] max-[900px]:top-2.5 max-[900px]:left-2.5"
      role="group"
      aria-label="Villa dimension"
    >
      {(["2d", "3d"] as const).map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={dim === d}
          onClick={() => setDim(d)}
          onMouseEnter={d === "3d" ? prefetch3D : undefined}
          onFocus={d === "3d" ? prefetch3D : undefined}
          className={`mono h-7 min-w-[38px] rounded-[7px] px-2.5 text-[12px] font-medium transition-[color,background] duration-150 ${
            dim === d ? "bg-text text-[#0b0908]" : "text-dim hover:text-text"
          }`}
        >
          {d.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
