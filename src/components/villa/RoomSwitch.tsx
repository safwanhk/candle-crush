"use client";

import { useWorld } from "@/context/WorldContext";
import type { VillaZone } from "@/lib/types";

const ZONES: { id: VillaZone; label: string }[] = [
  { id: "villa", label: "The Villa" },
  { id: "afterglow", label: "Afterglow" },
  { id: "open-floor", label: "Open Floor" },
];

export function RoomSwitch() {
  const { zone, setZone } = useWorld();

  return (
    <div
      className="pointer-events-auto absolute top-3 left-1/2 z-[3] flex -translate-x-1/2 items-center gap-4 max-[720px]:left-3 max-[720px]:translate-x-0"
      role="tablist"
      aria-label="Villa view"
    >
      {ZONES.map((z) => (
        <button
          key={z.id}
          type="button"
          role="tab"
          aria-selected={zone === z.id}
          onClick={() => setZone(z.id)}
          className={`text-[13px] transition-colors ${
            zone === z.id
              ? "font-medium text-[var(--text)]"
              : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
          }`}
        >
          {z.label}
        </button>
      ))}
    </div>
  );
}
