"use client";

import { useWorld } from "@/context/WorldContext";
import type { VillaZone } from "@/lib/types";

export function PageHeader({
  title,
  blurb,
  eyebrow,
  showRooms = false,
}: {
  title: string;
  blurb: string;
  eyebrow?: string;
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
    <div className="page-max mb-10">
      {eyebrow ? <p className="label mb-3">{eyebrow}</p> : null}
      <h1 className="font-display mb-3 flex items-center gap-3 text-[clamp(1.75rem,4vw,2.75rem)] font-semibold tracking-[-0.035em] text-[var(--text)]">
        <span
          className="hidden h-2.5 w-2.5 shrink-0 rounded-[3px] bg-[var(--castoria-blue)] shadow-[0_0_14px_rgba(60,60,250,0.5)] sm:inline-block"
          aria-hidden
        />
        {title}
      </h1>
      {showRooms && (
        <div className="mb-4 flex gap-5" role="tablist" aria-label="Zone">
          {tab("villa", "The Villa")}
          {tab("afterglow", "Afterglow")}
          {tab("open-floor", "Open Floor")}
        </div>
      )}
      <p className="m-0 max-w-[54ch] text-[15px] leading-relaxed text-[var(--dim)]">
        {blurb}
      </p>
    </div>
  );
}
