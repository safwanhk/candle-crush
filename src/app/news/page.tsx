"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { BREAKING_NEWS } from "@/data/community";

export default function NewsPage() {
  return (
    <div className="h-full overflow-y-auto px-8 pt-10 pb-20 max-[980px]:px-4">
      <PageHeader
        title="Breaking News"
        blurb="Villa dispatches, rumors, and official nonsense. All fictional."
      />
      <div className="mx-auto grid max-w-[820px] gap-3">
        {BREAKING_NEWS.map((n) => (
          <article
            key={n.id}
            className="rounded-[14px] border border-line bg-panel px-5 py-4"
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase ${
                  n.tag === "BREAKING"
                    ? "border-[rgba(255,92,57,0.45)] text-accent"
                    : n.tag === "RUMOR"
                      ? "border-[rgba(240,180,90,0.45)] text-gold"
                      : "border-line2 text-dim"
                }`}
              >
                {n.tag}
              </span>
              <span className="font-mono text-[11px] text-faint">{n.at}</span>
            </div>
            <h3 className="m-0 text-[18px] font-medium tracking-[-0.015em]">
              {n.headline}
            </h3>
            <p className="mt-2 mb-0 text-dim">{n.blurb}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
