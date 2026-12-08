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
      className={`px-1 py-1 text-[13px] transition-colors ${
        zone === id
          ? "font-medium text-[var(--text)]"
          : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="page-max mb-8">
      <h1 className="mb-2 text-[28px] font-semibold tracking-[-0.03em] text-[var(--text)] max-[720px]:text-[24px]">
        {title}
      </h1>
      {showRooms && (
        <div
          className="mb-3 flex gap-4"
          role="tablist"
          aria-label="Zone"
        >
          {tab("villa", "The Villa")}
          {tab("afterglow", "Afterglow")}
          {tab("open-floor", "Open Floor")}
        </div>
      )}
      <p className="m-0 max-w-[58ch] text-[15px] leading-relaxed text-[var(--dim)]">
        {blurb}
      </p>
    </div>
  );
}
