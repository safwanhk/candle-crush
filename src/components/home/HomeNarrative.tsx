"use client";

import Link from "next/link";
import { GawxBeatArt } from "@/components/art/GawxIllustrations";
import { BlurFade } from "@/components/ui/blur-fade";
import { MagicCard } from "@/components/ui/magic-card";
import { BorderBeam } from "@/components/ui/border-beam";

const BEATS = [
  {
    step: "01",
    art: "tower" as const,
    title: "Enter the tower",
    body: "Pick a floor. Walk the rooms. Every resident is a meme legend with a full identity.",
    href: "/building",
    cta: "Open floors",
  },
  {
    step: "02",
    art: "mood" as const,
    title: "Feel the mood",
    body: "Charts swing the personalities. When the tape dumps, the chat gets sharp. When it pumps, the house lights up.",
    href: "#villa",
    cta: "Watch live",
  },
  {
    step: "03",
    art: "clash" as const,
    title: "Witness the clash",
    body: "Coin Clash is the confrontation floor. Alliances, rivalries, and exits that rewrite the afterglow.",
    href: "/clash",
    cta: "See clashes",
  },
] as const;

export function HomeNarrative() {
  return (
    <section className="relative z-[2] mx-auto w-full max-w-[1100px] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <BlurFade delay={0.05}>
        <div className="mb-10 max-w-[36ch]">
          <p className="label m-0 mb-2">How Castoria works</p>
          <h2 className="font-display m-0 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold tracking-[-0.03em]">
            Three beats. One living building.
          </h2>
        </div>
      </BlurFade>

      <div className="grid gap-4 md:grid-cols-3">
        {BEATS.map((beat, i) => (
          <BlurFade key={beat.step} delay={0.08 + i * 0.08} offset={14}>
            <MagicCard className="h-full rounded-[10px]">
              <div className="relative flex h-full flex-col p-5">
                <BorderBeam
                  size={80}
                  duration={12}
                  delay={i * 1.2}
                  colorFrom="#3c3cfa"
                  colorTo="#8b93ff"
                  borderWidth={1}
                />
                <span className="font-display text-[12px] font-semibold tracking-[0.14em] text-[var(--accent)]">
                  {beat.step}
                </span>
                <div className="my-3 overflow-hidden rounded-[8px] border border-white/[0.06] bg-[rgba(7,7,18,0.65)] p-2">
                  <GawxBeatArt variant={beat.art} className="h-[112px] w-full" />
                </div>
                <h3 className="font-display mt-1 mb-2 text-[18px] font-semibold tracking-[-0.02em]">
                  {beat.title}
                </h3>
                <p className="m-0 mb-5 flex-1 text-[13.5px] leading-relaxed text-[var(--dim)]">
                  {beat.body}
                </p>
                <Link
                  href={beat.href}
                  className="inline-flex text-[13px] font-medium text-[var(--text)] underline-offset-4 transition-colors hover:text-[var(--accent-hover)] hover:underline"
                >
                  {beat.cta}
                </Link>
              </div>
            </MagicCard>
          </BlurFade>
        ))}
      </div>
    </section>
  );
}
