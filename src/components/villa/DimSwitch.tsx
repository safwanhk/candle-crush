"use client";

import { startTransition } from "react";
import { useClock, useWorld } from "@/context/WorldContext";

function prefetch3D() {
  void import("@/components/villa/Villa3D");
}

export function DimSwitch() {
  const { dim, setDim } = useWorld();
  const clock = useClock();

  return (
    <div className="pointer-events-auto absolute top-3 right-3 z-[3] flex items-center gap-3 max-[900px]:top-2.5 max-[900px]:right-2.5">
      <div
        className="flex items-center gap-2"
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
            className={`text-[12px] transition-colors ${
              dim === d
                ? "font-medium text-[var(--text)]"
                : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
            }`}
          >
            {d === "2d" ? "2D" : "3D"}
          </button>
        ))}
      </div>
      <div
        className="hidden text-[12px] tabular-nums text-[var(--faint)] min-[901px]:inline"
        aria-label="Show clock"
      >
        {clock} UTC
      </div>
    </div>
  );
}
