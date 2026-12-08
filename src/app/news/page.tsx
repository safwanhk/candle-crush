"use client";

import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

export default function NewsPage() {
  const { world } = useWorld();

  return (
    <div className="page-shell">
      <PageHeader
        title="Breaking News"
        blurb="Villa dispatches, rumors, and official nonsense. All fictional."
      />
      {world.news.length === 0 ? (
        <EmptyState
          title="No dispatches"
          body="When the control room posts news, it lands here."
        />
      ) : (
        <div className="mx-auto grid max-w-[820px] gap-3">
          {world.news.map((n) => (
            <article
              key={n.id}
              className="rounded-[var(--radius-panel)] border-2 border-[var(--ink)] bg-[var(--panel)] px-5 py-4 shadow-[var(--shadow-hard)]"
            >
              <div className="mb-2 flex items-center gap-2">
                {n.tag === "BREAKING" ? (
                  <span className="broadcast-live">Live</span>
                ) : (
                  <span
                    className={`rounded-[var(--radius-chip)] border-2 border-[var(--ink)] px-2 py-0.5 text-[11px] font-bold ${
                      n.tag === "RUMOR"
                        ? "bg-[var(--sun)] text-[var(--ink)]"
                        : "bg-[var(--panel2)] text-[var(--dim)]"
                    }`}
                  >
                    {n.tag === "RUMOR" ? "Rumor" : n.tag}
                  </span>
                )}
                <span className="text-[12px] font-semibold tabular-nums text-[var(--faint)]">
                  {n.at}
                </span>
              </div>
              <h2 className="m-0 text-[20px] font-bold tracking-[-0.01em]">
                {n.headline}
              </h2>
              <p className="mt-2 mb-0 max-w-[62ch] text-[var(--dim)]">
                {n.blurb}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
