"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { BorderBeam } from "@/components/ui/border-beam";
import { Marquee } from "@/components/ui/marquee";
import { formatCoinPrice } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

const VillaStage = dynamic(
  () => import("@/components/villa/VillaStage").then((m) => m.VillaStage),
  {
    ssr: false,
    loading: () => <VillaPlaceholder label="Initializing 3D Villa…" />,
  },
);

const Confessionals = dynamic(
  () => import("@/components/feed/Confessionals").then((m) => m.Confessionals),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full flex-col gap-3 border-l border-[var(--line)] bg-[#06060b] p-4">
        <div className="h-4 w-28 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
        <div className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
        <div className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
      </div>
    ),
  },
);

function VillaPlaceholder({ label }: { label: string }) {
  return (
    <div className="relative grid h-full place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_40%_30%,rgba(65,88,255,0.22),transparent_58%),#07070e]">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(124,133,255,0.3)] bg-[rgba(60,60,250,0.14)] shadow-[0_0_32px_rgba(60,60,250,0.35)]">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#7c8cff]" />
        </span>
        <span className="text-[13px] font-medium tracking-[-0.01em] text-[var(--dim)]">
          {label}
        </span>
      </div>
    </div>
  );
}

const ZONE_LABELS: Record<string, string> = {
  villa: "Main Villa",
  "open-floor": "Open Floor",
  afterglow: "Afterglow",
};

/**
 * Flagship framed showcase for The Villa.
 * The 3D scene is heavy, so it starts when the visitor asks for it.
 */
export function LazyVillaSection({ title, body, button }: HomeContent["stage"]) {
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const [cinema, setCinema] = useState(false);
  const { dim, zone, liveDates, world, openCharacter } = useWorld();
  const { market, source } = useLiveMarket();
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.25"],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [6, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.88, 1]);

  const tickerIds = ["pistacio", "doge", "pepe"];
  const quickTickers = tickerIds
    .map((id) => world.characters.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const castTape = world.characters.slice(0, 12);

  const stageHeight = cinema
    ? "min(920px, calc(100dvh - var(--top) - 24px))"
    : "min(780px, max(580px, calc(100dvh - var(--top) - 110px)))";

  return (
    <div className="stage">
    <header className="home-head">
      <h2>{title}</h2>
      <p>{body}</p>
    </header>
    <section
      ref={ref}
      id="villa"
      aria-label="The Villa Live Stage"
      style={{ perspective: 1400 }}
      className="relative z-[3] mx-auto w-full max-w-[1260px] scroll-mt-[76px] px-8 pt-12 pb-10 max-[1180px]:px-5 max-[980px]:px-3 max-[980px]:pb-6"
    >
      {/* Volumetric backlight halo rising behind the top rim */}
      <div
        className="villa-showcase-halo pointer-events-none absolute -top-28 right-8 left-8 -z-[1] h-48 blur-[46px] max-[980px]:-top-20 max-[980px]:right-2 max-[980px]:left-2"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-10 left-1/2 -z-[1] h-28 w-[62%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(147,156,255,0.45),rgba(60,60,250,0.18)_55%,transparent_75%)] blur-[28px]"
        aria-hidden
      />

      {/* Scroll-linked 3D cinematic reveal wrapper */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : { rotateX, scale, opacity, transformOrigin: "50% 0%" }
        }
      >
        {/* Outer machined glass bezel */}
        <div className="relative rounded-[22px] bg-gradient-to-b from-[rgba(155,165,255,0.42)] via-[rgba(65,88,255,0.2)] to-[rgba(255,255,255,0.06)] p-[1.5px] shadow-[0_-18px_90px_-14px_rgba(74,88,255,0.45),0_36px_110px_rgba(0,0,0,0.86)] max-[980px]:rounded-[16px]">
          {/* Specular top rim light */}
          <div
            className="pointer-events-none absolute inset-x-12 top-0 z-[5] h-px bg-gradient-to-r from-transparent via-[rgba(210,218,255,0.9)] to-transparent"
            aria-hidden
          />

          {/* Animated border light sweeps */}
          <BorderBeam
            size={180}
            duration={11}
            colorFrom="#a5b4fc"
            colorTo="#3c3cfa"
            borderWidth={1.5}
          />
          <BorderBeam
            size={150}
            duration={11}
            delay={5.5}
            reverse
            colorFrom="#c084fc"
            colorTo="#4158ff"
            borderWidth={1.5}
          />

          {/* Inner application frame */}
          <div className="lounge relative flex flex-col overflow-hidden rounded-[20.5px] bg-[#06060b] max-[980px]:rounded-[14.5px]">
            {/* App Window Chrome Header */}
            <div className="relative z-[4] flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.08)] bg-[linear-gradient(180deg,rgba(18,18,32,0.92)_0%,rgba(10,10,18,0.96)_100%)] px-4 py-2.5 backdrop-blur-md max-[980px]:px-3 max-[980px]:py-2">
              {/* Left: Brand & Live Stage Title */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-[rgba(124,133,255,0.35)] bg-[rgba(60,60,250,0.16)]">
                    <Image
                      src="/castoria-logo.png"
                      alt=""
                      width={24}
                      height={24}
                      className="h-6 w-6 object-cover"
                      aria-hidden
                    />
                  </span>
                  <span className="font-display text-[13.5px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                    The Villa
                  </span>
                </div>

                <span
                  className="hidden h-3.5 w-px bg-white/10 sm:block"
                  aria-hidden
                />

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(65,88,255,0.32)] bg-[rgba(60,60,250,0.14)] px-2.5 py-0.5 text-[11px] font-medium text-[#cfd5ff]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34d399] shadow-[0_0_8px_#34d399]" />
                  <span>{ZONE_LABELS[zone] ?? "Main Villa"}</span>
                  <span className="text-white/35">·</span>
                  <span className="uppercase text-white/75">
                    {dim === "3d" && zone !== "afterglow" ? "3D" : "2D"}
                  </span>
                </span>

                {liveDates.length > 0 ? (
                  <span className="hidden items-center gap-1.5 text-[11.5px] text-[var(--faint)] lg:inline-flex">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-hover)]" />
                    {liveDates.length} live{" "}
                    {liveDates.length === 1 ? "clash" : "clashes"}
                  </span>
                ) : null}
              </div>

              {/* Right: Live Market Status + Ticker Pills + Cinema Mode + Floors */}
              <div className="flex items-center gap-2">
                <span
                  className={
                    source === "live"
                      ? "hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-emerald-300 uppercase xl:inline-flex"
                      : "hidden items-center gap-1.5 rounded-full border border-[#8fa0ff]/25 bg-[#8fa0ff]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#b4c0ff] uppercase xl:inline-flex"
                  }
                >
                  <span
                    className={
                      source === "live"
                        ? "h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"
                        : "h-1.5 w-1.5 rounded-full bg-[#8fa0ff] shadow-[0_0_8px_#8fa0ff]"
                    }
                  />
                  {source === "live" ? "Live prices" : "Sample prices"}
                </span>

                <div className="hidden items-center gap-1.5 md:flex">
                  {quickTickers.map((c) => {
                    const snap = market[c.id] ?? MOCK_MARKET[c.id];
                    const pct = snap?.change24h ?? 0;
                    const pos = pct >= 0;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => openCharacter(c.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11.5px] tabular-nums transition-colors hover:border-[rgba(124,133,255,0.45)] hover:bg-white/[0.07]"
                      >
                        <span className="font-semibold text-[var(--text)]">
                          ${c.ticker}
                        </span>
                        <span
                          className={
                            pos
                              ? "font-semibold text-[#34d399]"
                              : "font-semibold text-[#ff5a5a]"
                          }
                        >
                          {pos ? "+" : ""}
                          {pct.toFixed(1)}%
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setCinema((v) => !v)}
                  className="hidden h-7 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-[var(--dim)] transition-colors hover:border-[rgba(124,133,255,0.45)] hover:bg-white/[0.08] hover:text-[var(--text)] sm:inline-flex"
                  aria-pressed={cinema}
                  title={cinema ? "Standard frame height" : "Expand cinema height"}
                >
                  {cinema ? "Standard" : "Cinema"}
                </button>

                <Link
                  href="/building"
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[rgba(124,133,255,0.3)] bg-[rgba(60,60,250,0.18)] px-2.5 text-[11.5px] font-medium text-[#e0e4ff] transition-colors hover:bg-[rgba(60,60,250,0.3)]"
                >
                  <span>All Floors</span>
                  <span aria-hidden>↗</span>
                </Link>
              </div>
            </div>

            {/* Interactive 3D Stage + Live Coin Chat Feed */}
            <div
              className="relative w-full transition-[height] duration-300 ease-out"
              style={{ height: stageHeight }}
            >
              <div
                className="pointer-events-none absolute inset-0 z-[4] ring-1 ring-inset ring-[rgba(255,255,255,0.04)]"
                aria-hidden
              />
              {ready ? (
                <div className="grid h-full grid-cols-[1fr_380px] max-[1140px]:grid-cols-[1fr_340px] max-[980px]:grid-cols-1">
                  <VillaStage />
                  <Confessionals />
                </div>
              ) : (
                <div className="stage__poster">
                  <Image
                    src="/home/rooms/villa.webp"
                    alt=""
                    fill
                    sizes="(max-width: 1260px) 100vw, 1260px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    className="btn btn--solid"
                    onClick={() => setReady(true)}
                  >
                    {button}
                  </button>
                </div>
              )}
            </div>

            {/* Global Broadcast Ticker Tape */}
            <div className="relative z-[4] flex items-center border-t border-white/[0.08] bg-[rgba(8,8,16,0.95)]">
              <div className="flex shrink-0 items-center border-r border-white/[0.08] bg-[rgba(8,8,16,0.98)] px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[#b4c0ff] uppercase">
                  <span
                    className={
                      source === "live"
                        ? "h-1.5 w-1.5 rounded-full bg-emerald-400"
                        : "h-1.5 w-1.5 rounded-full bg-[#8fa0ff]"
                    }
                  />
                  CAST FEED
                </span>
              </div>

              <Marquee
                pauseOnHover
                repeat={3}
                className="min-w-0 flex-1 py-1.5 [--duration:42s] [--gap:0.75rem]"
              >
                {castTape.map((c) => {
                  const snap = market[c.id] ?? MOCK_MARKET[c.id];
                  const price = snap?.price ?? 0;
                  const pct = snap?.change24h ?? 0;
                  const pos = pct >= 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openCharacter(c.id)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.025] px-2.5 py-1 text-[11.5px] tabular-nums transition-colors hover:border-[rgba(124,133,255,0.42)] hover:bg-white/[0.07]"
                    >
                      <span className="font-semibold tracking-[-0.01em] text-[var(--text)]">
                        ${c.ticker}
                      </span>
                      <span className="font-medium text-[var(--dim)]">
                        {formatCoinPrice(price)}
                      </span>
                      <span
                        className={
                          pos
                            ? "font-semibold text-[#34d399]"
                            : "font-semibold text-[#ff5a5a]"
                        }
                      >
                        {pos ? "+" : ""}
                        {pct.toFixed(2)}%
                      </span>
                    </button>
                  );
                })}
              </Marquee>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
    </div>
  );
}
