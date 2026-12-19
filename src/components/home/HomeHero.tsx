"use client";

import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import {
  GawxHeroLeftCluster,
  GawxHeroRightCluster,
} from "@/components/art/GawxIllustrations";
import { LazyVillaSection } from "@/components/home/LazyVillaSection";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { Floating3DParticles } from "@/components/ui/floating-3d-particles";
import { useWorld } from "@/context/WorldContext";

export function HomeHero({
  siteName,
  tagline,
}: {
  siteName: string;
  tagline: string;
}) {
  const reduce = useReducedMotion();
  const { world, stats, openCharacter } = useWorld();

  const avatarIds = ["pistacio", "doge", "pepe", "shib", "bonk"];
  const castAvatars = avatarIds
    .map((id) => world.characters.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const scrollToVilla = () => {
    document.getElementById("villa")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="home-hero relative isolate overflow-x-clip">
      {/* Subtle architectural grid & zenith cobalt-violet atmosphere */}
      <div
        className="hero-architectural-grid pointer-events-none absolute inset-x-0 top-0 z-0 h-[920px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 -top-24 z-0 h-[560px] bg-[radial-gradient(ellipse_70%_58%_at_50%_0%,rgba(65,88,255,0.28),rgba(99,102,241,0.12)_42%,transparent_72%)]"
        aria-hidden
      />
      {!reduce ? (
        <Floating3DParticles
          className="pointer-events-none z-[1] opacity-55"
          color="#5b6bff"
          quantity={56}
          size={2.6}
          opacity={0.26}
          drift={0.32}
          depth={0.5}
        />
      ) : null}

      {/* Centered Hero Header Stack */}
      <section className="relative z-[2] mx-auto flex w-full max-w-[1160px] flex-col items-center px-6 pt-12 pb-12 text-center max-[980px]:px-4 max-[980px]:pt-8 max-[980px]:pb-8">
        {/* Gawx Art flanking doodle clusters (desktop) */}
        <GawxHeroLeftCluster
          className={`pointer-events-none absolute top-6 left-0 hidden w-[210px] drop-shadow-[0_18px_36px_rgba(60,60,250,0.28)] lg:block ${
            reduce ? "" : "animate-logo-drift"
          }`}
        />
        <GawxHeroRightCluster
          className={`pointer-events-none absolute top-8 right-0 hidden w-[210px] drop-shadow-[0_18px_36px_rgba(153,69,255,0.28)] lg:block ${
            reduce ? "" : "animate-logo-drift-alt"
          }`}
        />
        {/* Top Live Badge Pill */}
        <button
          type="button"
          onClick={scrollToVilla}
          className="group mb-7 inline-flex items-center gap-2.5 rounded-full border border-white/[0.11] bg-[rgba(11,11,22,0.72)] py-1 pr-3.5 pl-1.5 shadow-[0_8px_32px_rgba(60,60,250,0.22),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition-colors hover:border-[rgba(124,133,255,0.45)]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#5a66ff_0%,#3c3cfa_100%)] px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-white shadow-[0_0_14px_rgba(60,60,250,0.65)]">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            LIVE
          </span>
          <AnimatedShinyText className="text-[12.5px] font-medium tracking-[-0.01em] text-[var(--dim)]">
            Inside the Castoria Tower · 24/7 Villa Broadcast
          </AnimatedShinyText>
          <span
            className="text-[12px] text-[var(--faint)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--text)]"
            aria-hidden
          >
            ›
          </span>
        </button>

        {/* Monumental Two-Line Display Headline */}
        <h1 className="font-display m-0 max-w-[16ch] text-[clamp(2.55rem,6.4vw,4.65rem)] font-semibold leading-[1.03] tracking-[-0.042em] text-[var(--text)]">
          <span className="block">{siteName}</span>
          <span className="block bg-gradient-to-b from-white via-[#d6dcff] to-[#7d8eff] bg-clip-text text-transparent">
            live villa experience
          </span>
        </h1>

        {/* Crisp Subtitle */}
        <p className="m-0 mx-auto mt-5 max-w-[50ch] text-[15.5px] leading-relaxed text-[var(--dim)] max-[980px]:mt-4 max-[980px]:text-[14px]">
          {tagline}
        </p>

        {/* Overlapping Coin Avatar Stack + Live Telemetry */}
        {castAvatars.length > 0 ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <div className="flex items-center -space-x-2.5">
              {castAvatars.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCharacter(c.id)}
                  title={`${c.name} ($${c.ticker})`}
                  className="relative rounded-full ring-2 ring-[#07070e] transition-transform duration-200 hover:z-10 hover:-translate-y-0.5 focus-visible:z-10"
                >
                  <CharacterLogo character={c} size={34} rounded="full" />
                </button>
              ))}
            </div>
            <p className="m-0 text-[13.5px] font-medium text-[var(--dim)] tabular-nums">
              <span className="font-semibold text-[var(--text)]">
                {stats.residents} coins
              </span>{" "}
              live · {stats.dates} clashes · {stats.couples} alliances
            </p>
          </div>
        ) : null}

        {/* Luminous Primary CTA + Secondary Action */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={scrollToVilla}
            className="group relative inline-flex h-12 items-center gap-2.5 rounded-[12px] bg-gradient-to-b from-white via-[#f5f6ff] to-[#dfe4ff] px-6 text-[14px] font-semibold tracking-[-0.015em] text-[#070712] shadow-[0_0_0_1px_rgba(255,255,255,0.7),0_14px_42px_rgba(74,90,255,0.45),0_4px_12px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.9),0_18px_52px_rgba(92,108,255,0.62)] active:translate-y-0"
          >
            <Image
              src="/castoria-logo.png"
              alt=""
              width={20}
              height={20}
              priority
              className="h-5 w-5 rounded-[5px] object-cover"
              aria-hidden
            />
            <span>Enter the Villa</span>
          </button>

          <Link
            href="/building"
            className="inline-flex h-12 items-center justify-center rounded-[12px] border border-white/[0.12] bg-[rgba(14,14,26,0.6)] px-5 text-[14px] font-medium text-[var(--text)] shadow-[0_8px_28px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition-colors hover:border-[rgba(124,133,255,0.45)] hover:bg-[rgba(60,60,250,0.16)]"
          >
            Explore Floors
          </Link>
        </div>
      </section>

      {/* THE VILLA — Flagship Top Showcase directly beneath CTA */}
      <LazyVillaSection immediate />
    </div>
  );
}
