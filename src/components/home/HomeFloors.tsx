"use client";

import Link from "next/link";
import { GawxFloorArt } from "@/components/art/GawxIllustrations";
import { BlurFade } from "@/components/ui/blur-fade";
import { BUILDING_FLOORS } from "@/components/villa/villa3d/floorWalk";

export function HomeFloors() {
  return (
    <section className="relative z-[2] border-y border-[rgba(60,60,250,0.14)] bg-[rgba(8,8,14,0.35)] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <div className="mx-auto max-w-[1100px]">
        <BlurFade delay={0.04}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[40ch]">
              <p className="label m-0 mb-2">The tower</p>
              <h2 className="font-display m-0 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold tracking-[-0.03em]">
                Four floors. One living stack.
              </h2>
            </div>
            <Link
              href="/building"
              className="text-[13px] font-medium text-[var(--accent-hover)] underline-offset-4 hover:underline"
            >
              Full walkthrough →
            </Link>
          </div>
        </BlurFade>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BUILDING_FLOORS.map((floor, i) => (
            <BlurFade key={floor.index} delay={0.06 + i * 0.06} offset={12}>
              <Link
                href={`/building/walk/${floor.index}`}
                className="group block rounded-[10px] border border-[var(--line)] bg-[rgba(5,5,8,0.55)] p-4 transition-colors hover:border-[rgba(60,60,250,0.4)] hover:bg-[rgba(60,60,250,0.08)]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className="font-display text-[11px] font-semibold tracking-[0.14em]"
                    style={{ color: floor.accent }}
                  >
                    LVL {floor.index}
                  </span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: floor.accent,
                      boxShadow: `0 0 12px ${floor.accent}`,
                    }}
                  />
                </div>
                <div className="mb-3 overflow-hidden rounded-[8px] border border-white/[0.06] bg-[rgba(7,7,18,0.65)] p-1.5 transition-transform duration-300 group-hover:scale-[1.03]">
                  <GawxFloorArt
                    floorIndex={floor.index}
                    accent={floor.accent}
                    className="h-[76px] w-full"
                  />
                </div>
                <h3 className="font-display m-0 text-[16px] font-semibold tracking-[-0.02em] group-hover:text-[var(--text)]">
                  {floor.name.split("·").pop()?.trim() ?? floor.name}
                </h3>
                <p className="mt-2 mb-0 text-[12.5px] leading-relaxed text-[var(--dim)]">
                  {floor.blurb}
                </p>
              </Link>
            </BlurFade>
          ))}
        </div>
      </div>
    </section>
  );
}
