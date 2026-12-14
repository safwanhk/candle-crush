"use client";

import Link from "next/link";
import type { FloorDef } from "@/data/floors";
import { FloorRail } from "@/components/building/FloorRail";

export function FloorHero({ floor }: { floor: FloorDef }) {
  return (
    <header className="relative overflow-hidden rounded-[20px] border border-line bg-panel">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background: `radial-gradient(ellipse 70% 80% at 10% 0%, ${floor.accent}33, transparent 55%), radial-gradient(ellipse 50% 60% at 90% 100%, rgba(255,92,57,0.08), transparent 50%)`,
        }}
      />
      <div className="relative p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <div className="font-mono text-[11px] tracking-[0.16em] text-faint uppercase">
            Floor {floor.index} · {floor.purpose}
          </div>
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.1em] uppercase"
            style={{
              borderColor: `${floor.accent}55`,
              color: floor.accent,
              background: `${floor.accent}14`,
            }}
          >
            Walkthrough
          </span>
        </div>
        <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.035em] sm:text-[42px]">
          {floor.name}
        </h1>
        <p className="mt-3 max-w-[54ch] text-[15px] text-dim">{floor.blurb}</p>
        <p className="mt-2 max-w-[54ch] text-[13px] text-[var(--dim)]">
          {floor.walkthrough}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {floor.activities.map((a) => (
            <span
              key={a}
              className="rounded-full border border-line2 bg-black/30 px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-dim uppercase"
            >
              {a}
            </span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href="/building"
            className="rounded-[11px] border border-line2 bg-black/30 px-3 py-2 text-[12px] text-dim transition-colors hover:border-faint hover:text-text"
          >
            ← Building overview
          </Link>
          <span className="font-mono text-[10px] tracking-[0.1em] text-faint uppercase">
            Or jump floors
          </span>
        </div>
        <div className="mt-4">
          <FloorRail />
        </div>
      </div>
    </header>
  );
}
