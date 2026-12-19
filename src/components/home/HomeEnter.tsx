"use client";

import Link from "next/link";
import { GawxEnterIllustration } from "@/components/art/GawxIllustrations";
import { BlurFade } from "@/components/ui/blur-fade";
import { useWorld } from "@/context/WorldContext";

export function HomeEnter() {
  const { world } = useWorld();
  const s = world.site;

  return (
    <section className="relative z-[2] mx-auto max-w-[1100px] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <BlurFade delay={0.05}>
        <div className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="label m-0 mb-2">Open Floor</p>
            <h2 className="font-display m-0 text-[clamp(1.75rem,4vw,2.4rem)] font-semibold tracking-[-0.03em]">
              Pitch a legend for the house.
            </h2>
            <p className="mt-3 mb-6 max-w-[46ch] text-[14px] leading-relaxed text-[var(--dim)]">
              {s.enterBlurb}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/enter"
                className="inline-flex h-12 items-center bg-[var(--accent)] px-6 text-[14px] font-medium text-[var(--accent-ink)] shadow-[0_12px_40px_rgba(60,60,250,0.4)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                {s.navEnter}
              </Link>
              <Link
                href="/rules"
                className="text-[13px] text-[var(--faint)] underline-offset-4 hover:text-[var(--dim)] hover:underline"
              >
                Read Studio principles
              </Link>
            </div>
          </div>
          <div className="flex justify-center md:justify-end">
            <GawxEnterIllustration className="w-full max-w-[280px] drop-shadow-[0_16px_36px_rgba(60,60,250,0.28)]" />
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
