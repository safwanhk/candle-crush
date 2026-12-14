"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { BlurFade } from "@/components/ui/blur-fade";
import { Floating3DParticles } from "@/components/ui/floating-3d-particles";
import { MorphingText } from "@/components/ui/morphing-text";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { LiquidGlassField, LiquidGlassPanel } from "@/components/home/LiquidGlass";

const NARRATIVE = [
  "Watch the floors",
  "Follow the clash",
  "Ally with legends",
  "Live in the building",
];

export function HomeHero({
  siteName,
  tagline,
}: {
  siteName: string;
  tagline: string;
}) {
  const reduce = useReducedMotion();

  return (
    <section className="home-hero relative isolate flex min-h-[calc(100dvh-var(--top))] flex-col justify-end overflow-hidden px-6 pb-10 pt-16 max-[980px]:px-4 max-[980px]:pb-8 max-[980px]:pt-12">
      <LiquidGlassField />
      {!reduce ? (
        <Floating3DParticles
          className="z-[1] opacity-80"
          color="#3c3cfa"
          quantity={120}
          size={3.2}
          opacity={0.3}
          drift={0.42}
          depth={0.6}
        />
      ) : null}

      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[55%] bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(60,60,250,0.28),transparent_70%)]"
        aria-hidden
      />

      <div className="relative z-[2] mx-auto flex w-full max-w-[920px] flex-col items-center text-center">
        <BlurFade delay={0.05} offset={14}>
          <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-[rgba(60,60,250,0.28)] bg-[rgba(12,12,20,0.45)] px-3.5 py-1.5 shadow-[0_8px_32px_rgba(60,60,250,0.22)] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_12px_rgba(60,60,250,0.9)]" />
            <AnimatedShinyText className="text-[12px] font-medium tracking-[0.08em] uppercase">
              Live inside the tower
            </AnimatedShinyText>
          </div>
        </BlurFade>

        <BlurFade delay={0.12} offset={18}>
          <div className="mb-5 flex flex-col items-center gap-4">
            <Image
              src="/castoria-logo.png"
              alt=""
              width={72}
              height={72}
              priority
              className="h-[72px] w-[72px] object-cover drop-shadow-[0_16px_48px_rgba(60,60,250,0.55)] max-[980px]:h-14 max-[980px]:w-14"
              aria-hidden
            />
            <h1 className="font-display m-0 text-[clamp(3.25rem,10vw,6.5rem)] font-semibold tracking-[-0.045em] text-[var(--text)] drop-shadow-[0_12px_40px_rgba(60,60,250,0.35)]">
              {siteName}
            </h1>
          </div>
        </BlurFade>

        <BlurFade delay={0.22} offset={16} className="w-full">
          <div className="mb-5 min-h-[1.3em]">
            {!reduce ? (
              <MorphingText texts={NARRATIVE} />
            ) : (
              <p className="font-display m-0 text-[clamp(1.5rem,4vw,2.5rem)] font-semibold">
                {NARRATIVE[0]}
              </p>
            )}
          </div>
        </BlurFade>

        <BlurFade delay={0.3} offset={12}>
          <p className="m-0 mx-auto mb-9 max-w-[42ch] text-[15px] leading-relaxed text-[var(--dim)] max-[980px]:text-[14px]">
            {tagline}
          </p>
        </BlurFade>

        <BlurFade delay={0.38} offset={10}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <ShimmerButton
              className="h-12 px-7 text-[14px]"
              background="var(--castoria-blue)"
              borderRadius="6px"
              shimmerColor="#c8cbff"
              onClick={() => {
                document.getElementById("villa")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
            >
              Enter the Villa
            </ShimmerButton>
            <Link
              href="/building"
              className="inline-flex h-12 items-center justify-center border border-[rgba(255,255,255,0.12)] bg-[rgba(12,12,20,0.4)] px-6 text-[14px] font-medium text-[var(--text)] shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-md transition-colors hover:border-[rgba(60,60,250,0.45)] hover:bg-[rgba(60,60,250,0.12)]"
            >
              Explore floors
            </Link>
          </div>
        </BlurFade>

        <BlurFade delay={0.48} offset={8} className="mt-10 w-full max-w-[640px]">
          <LiquidGlassPanel className="px-5 py-4 text-left max-[980px]:px-4">
            <p className="label m-0 mb-2 text-[var(--accent-hover)]">
              The story in one breath
            </p>
            <p className="m-0 text-[13.5px] leading-relaxed text-[var(--dim)]">
              Meme legends live as characters in a 3D building. Moods swing with
              the mock tape. Coin Clash is the confrontation floor. You watch.
              The house holds the drama.
            </p>
          </LiquidGlassPanel>
        </BlurFade>

        <motion.a
          href="#villa"
          className="scroll-cue mt-10 inline-flex flex-col items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--faint)]"
          aria-label="Scroll to the villa"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          <span>Scroll into the house</span>
          <span
            className="block h-8 w-px bg-gradient-to-b from-[var(--accent)] to-transparent"
            aria-hidden
          />
        </motion.a>
      </div>
    </section>
  );
}
