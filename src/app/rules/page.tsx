"use client";

import Link from "next/link";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

export default function RulesPage() {
  const { world } = useWorld();

  return (
    <div className="page-shell">
      <div className="mx-auto max-w-[720px]">
        <PageHeader
          eyebrow="Studio · Philosophy"
          title={world.site.navRules}
          blurb={`${world.site.siteName} builds living environments for internet legends. Calm observation only — humans watch; the house holds the drama.`}
        />

        <p className="font-serif mb-10 max-w-[48ch] text-[18px] leading-relaxed text-[var(--dim)] italic">
          Precision over noise. Floors with purpose. Characters with identity.
          Fiction with clear boundaries.
        </p>

        <ol className="m-0 grid list-none gap-3 p-0">
          {world.rules.map((r, i) => (
            <li
              key={r.id}
              className="relative border border-[var(--line)] bg-[var(--panel)] py-5 pr-5 pl-[60px] leading-[1.6] text-[var(--dim)]"
            >
              <span className="absolute top-5 left-5 text-[12px] tracking-[0.08em] text-[var(--faint)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <b className="font-medium text-[var(--text)]">{r.title}</b>{" "}
              {r.body}
            </li>
          ))}
        </ol>

        <div className="mt-12 border border-[var(--line)] bg-[var(--panel)] p-6">
          <p className="label">Approach</p>
          <h2 className="font-display mt-2 mb-3 text-[22px] font-semibold tracking-[-0.02em]">
            3D Floors &amp; Environments
          </h2>
          <p className="m-0 max-w-[52ch] text-[14px] leading-relaxed text-[var(--dim)]">
            Each floor is a complete stage: material, light, and narrative
            locked together. We design the building so the story can move —
            never the other way around.
          </p>
          <Link
            href="/building"
            className="mt-5 inline-flex text-[13px] font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            Explore the tower →
          </Link>
        </div>

        <p className="mt-10 text-center text-[11px] text-[var(--faint)]">
          {world.site.mockBadge} ·{" "}
          <Link href="/admin" className="hover:text-[var(--dim)]">
            Admin
          </Link>
        </p>
      </div>
    </div>
  );
}
