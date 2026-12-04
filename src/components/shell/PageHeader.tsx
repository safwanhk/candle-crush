"use client";

import { useWorld } from "@/context/WorldContext";
import type { VillaZone } from "@/lib/types";

export function PageHeader({
  title,
  blurb,
  showRooms = false,
}: {
  title: string;
  blurb: string;
  showRooms?: boolean;
}) {
  const { zone, setZone } = useWorld();

  const tab = (id: VillaZone, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setZone(id)}
      className={`rounded-lg px-3 py-[7px] text-[13px] font-medium transition-colors ${
        zone === id ? "bg-panel2 text-text" : "text-dim hover:text-text"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto mb-7 max-w-[1180px]">
      <h2 className="mb-1.5 text-[30px] font-medium tracking-[-0.025em]">
        {title}
      </h2>
      {showRooms && (
        <div className="mb-2.5 inline-flex gap-0.5 rounded-[10px] border border-line2 bg-panel p-[3px]">
          {tab("villa", "The Villa")}
          {tab("afterglow", "Afterglow")}
          <span className="mx-2 my-1 w-px bg-line2" aria-hidden />
          {tab("open-floor", "Open Floor")}
        </div>
      )}
      <p className="m-0 text-dim">{blurb}</p>
    </div>
  );
}
