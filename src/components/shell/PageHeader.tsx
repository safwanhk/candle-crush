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
      role="tab"
      aria-selected={zone === id}
      onClick={() => setZone(id)}
      className={`rounded-lg px-3 py-[7px] text-[13px] font-medium transition-colors ${
        zone === id ? "bg-panel2 text-text" : "text-dim hover:text-text"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="page-max mb-7">
      <h1 className="mb-1.5 text-[30px] font-medium tracking-[-0.025em]">
        {title}
      </h1>
      {showRooms && (
        <div
          className="mb-2.5 inline-flex gap-0.5 rounded-[10px] border border-line2 bg-panel p-[3px]"
          role="tablist"
          aria-label="Zone"
        >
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
