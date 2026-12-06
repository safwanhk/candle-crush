"use client";

import { useWorld } from "@/context/WorldContext";
import type { VillaZone } from "@/lib/types";

export function RoomSwitch() {
  const { zone, setZone } = useWorld();

  const btn = (id: VillaZone, label: string, after = false) => (
    <button
      type="button"
      role="tab"
      aria-selected={zone === id}
      onClick={() => setZone(id)}
      className={`rounded-[8px] px-4 py-[7px] text-[13.5px] font-medium transition-[color,background,box-shadow] duration-150 max-[720px]:px-2.5 max-[720px]:text-[12.5px] ${
        zone === id
          ? after
            ? "bg-[rgba(240,180,90,0.22)] text-gold shadow-[inset_0_0_0_1px_rgba(240,180,90,0.25)]"
            : "bg-text text-[#0b0908] shadow-[0_2px_10px_rgba(244,239,232,0.16)]"
          : "text-dim hover:bg-white/[0.04] hover:text-text"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      className="pointer-events-auto absolute left-1/2 top-3.5 z-[3] flex -translate-x-1/2 items-center gap-2.5 max-[720px]:gap-2"
      role="tablist"
      aria-label="Room"
    >
      <div className="cc-pill flex items-center">
        <span className="mono hidden px-[9px] text-[9.5px] tracking-[0.14em] text-faint uppercase min-[721px]:inline">
          Our cast
        </span>
        {btn("villa", "The Villa")}
        {btn("afterglow", "Afterglow", true)}
      </div>
      <div className="cc-pill flex items-center">
        <span className="mono hidden px-[9px] text-[9.5px] tracking-[0.14em] text-faint uppercase min-[721px]:inline">
          Your agents
        </span>
        {btn("open-floor", "Open Floor")}
      </div>
    </div>
  );
}
