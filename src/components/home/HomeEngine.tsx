"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Boxes,
  Cpu,
  Layers,
  MessageSquareQuote,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  MARKET_AS_OF,
  pickMoodLine,
  readPersonality,
} from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { MagicCard } from "@/components/ui/magic-card";
import { cn } from "@/lib/utils";

interface PipelineStage {
  step: string;
  title: string;
  subtitle: string;
  detail: string;
  accent: string;
  Icon: typeof Radar;
}

const PIPELINE_STAGES: readonly PipelineStage[] = [
  {
    step: "01",
    title: "Market Oracle",
    subtitle: "Tape Ingestion",
    detail:
      "Tracks 24h percentage swings, volume surges, and volatility across every cast ticker.",
    accent: "#3c3cfa",
    Icon: Radar,
  },
  {
    step: "02",
    title: "Mood Engine",
    subtitle: "Deterministic State",
    detail:
      "Pure functions translate live snapshots into feeling, behavior, drivers, and intensity (0–100).",
    accent: "#9945FF",
    Icon: Cpu,
  },
  {
    step: "03",
    title: "3D Tower Runtime",
    subtitle: "Walkable WebGL",
    detail:
      "Renders autonomous cast across four interconnected floors with collision and elevator travel.",
    accent: "#14F195",
    Icon: Boxes,
  },
  {
    step: "04",
    title: "Confessional Feed",
    subtitle: "Live Broadcast",
    detail:
      "Emits in-character monologues, proximity dialogue, and Coin Clash confrontations in real time.",
    accent: "#FFD166",
    Icon: MessageSquareQuote,
  },
] as const;

type SimResidentId = "doge" | "pepe" | "bonk" | "wojak";

interface SimResident {
  id: SimResidentId;
  ticker: string;
  name: string;
  archetype: string;
  color: string;
}

const SIM_RESIDENTS: readonly SimResident[] = [
  {
    id: "doge",
    ticker: "DOGE",
    name: "Doge",
    archetype: "Optimist Veteran",
    color: "#FFD166",
  },
  {
    id: "pepe",
    ticker: "PEPE",
    name: "Pepe",
    archetype: "Dramatic Icon",
    color: "#14F195",
  },
  {
    id: "bonk",
    ticker: "BONK",
    name: "Bonk",
    archetype: "Chaos Catalyst",
    color: "#9945FF",
  },
  {
    id: "wojak",
    ticker: "WOJAK",
    name: "Wojak",
    archetype: "Brooding Poet",
    color: "#FF4D6D",
  },
] as const;

interface PillarCard {
  title: string;
  badge: string;
  body: string;
  accent: string;
  beamFrom: string;
  beamTo: string;
  Icon: typeof Layers;
}

const PILLARS: readonly PillarCard[] = [
  {
    title: "Real-Time WebGL World",
    badge: "4 WALKABLE FLOORS",
    body: "Four full 3D floors with collision geometry, elevator floor transitions, proximity chat, and an instant 2D broadcast fallback for low-power devices.",
    accent: "#8b93ff",
    beamFrom: "#3c3cfa",
    beamTo: "#8b93ff",
    Icon: Layers,
  },
  {
    title: "Deterministic Mood Engine",
    badge: "INSPECTABLE LOGIC",
    body: "Price swings, volume spikes, and volatility directly compute each character's attitude, intensity, and confessional lines—reproducible and testable.",
    accent: "#14F195",
    beamFrom: "#9945FF",
    beamTo: "#14F195",
    Icon: Sparkles,
  },
  {
    title: "Transparent Open Floor",
    badge: "PUBLIC STUDIO",
    body: "Community-pitched legends, published studio principles, and live verifiable product architecture—zero black-box hype or vaporware promises.",
    accent: "#FFD166",
    beamFrom: "#3c3cfa",
    beamTo: "#FFD166",
    Icon: ShieldCheck,
  },
] as const;

function formatSignedPct(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function HomeEngine() {
  const [selectedId, setSelectedId] = useState<SimResidentId>("bonk");
  const { market, source, updatedAt } = useLiveMarket();
  const prefersReducedMotion = useReducedMotion();

  const selectedResident = useMemo(
    () => SIM_RESIDENTS.find((r) => r.id === selectedId) ?? SIM_RESIDENTS[0],
    [selectedId],
  );

  const simulation = useMemo(() => {
    const snap = market[selectedResident.id];
    const reading = readPersonality(snap, {
      asOf: updatedAt ?? MARKET_AS_OF,
      source: source === "live" ? "live" : "mock",
      characterId: selectedResident.id,
      characterName: selectedResident.name,
    });
    const moodLine = pickMoodLine(
      selectedResident.id,
      selectedResident.name,
      reading.feeling,
      snap?.change24h ?? 0,
    );
    return { snap, reading, moodLine };
  }, [market, selectedResident, source, updatedAt]);

  const isPositive = (simulation.snap?.change24h ?? 0) >= 0;

  return (
    <section
      aria-labelledby="home-engine-heading"
      className="relative z-[2] mx-auto w-full max-w-[1200px] px-6 py-20 max-[980px]:px-4 max-[980px]:py-14"
    >
      <BlurFade inView delay={0.04}>
        <div className="mb-12 max-w-[62ch]">
          <p className="label m-0 mb-2.5 text-[#8b93ff]">THE ARCHITECTURE</p>
          <h2
            id="home-engine-heading"
            className="font-display m-0 text-[clamp(1.85rem,4vw,2.75rem)] font-semibold tracking-[-0.035em] text-[var(--text)]"
          >
            Built like a game studio. Wired to the live tape.
          </h2>
          <p className="mt-4 mb-0 text-[15px] leading-relaxed text-[var(--dim)]">
            Castoria isn&apos;t a static landing page or a placeholder meme.
            It&apos;s a real-time interactive world where live market energy
            drives autonomous characters across four walkable floors.
          </p>
        </div>
      </BlurFade>

      {/* 4-Stage Pipeline Visualizer */}
      <div className="relative mb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[54px] right-[12%] left-[12%] hidden h-[2px] lg:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(60,60,250,0.65) 0%, rgba(153,69,255,0.65) 35%, rgba(20,241,149,0.65) 70%, rgba(255,209,102,0.65) 100%)",
            boxShadow: "0 0 18px rgba(60, 60, 250, 0.35)",
          }}
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STAGES.map((stage, index) => {
            const Icon = stage.Icon;
            return (
              <BlurFade
                key={stage.step}
                inView
                delay={0.06 + index * 0.06}
                offset={12}
              >
                <div className="group relative h-full overflow-hidden rounded-[12px] border border-white/[0.09] bg-[rgba(7,7,18,0.86)] p-4 backdrop-blur-xl transition-colors duration-200 hover:border-white/[0.18]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${stage.accent}, transparent)`,
                      opacity: 0.75,
                    }}
                  />

                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className="font-display inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em]"
                      style={{ color: stage.accent }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: stage.accent,
                          boxShadow: `0 0 10px ${stage.accent}`,
                        }}
                      />
                      STAGE {stage.step}
                    </span>
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-white/[0.09] bg-white/[0.03]"
                      style={{ color: stage.accent }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="font-display m-0 text-[16px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                    {stage.title}
                  </h3>
                  <p className="mt-0.5 mb-2 text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--faint)]">
                    {stage.subtitle}
                  </p>
                  <p className="m-0 text-[12.5px] leading-relaxed text-[var(--dim)]">
                    {stage.detail}
                  </p>
                </div>
              </BlurFade>
            );
          })}
        </div>
      </div>

      {/* Interactive Live Mood Simulator */}
      <BlurFade inView delay={0.14} offset={14}>
        <div className="relative mb-8 overflow-hidden rounded-[14px] border border-white/[0.09] bg-[rgba(7,7,18,0.86)] p-6 backdrop-blur-xl max-[640px]:p-4">
          {!prefersReducedMotion && (
            <BorderBeam
              size={140}
              duration={13}
              colorFrom="#3c3cfa"
              colorTo="#14F195"
              borderWidth={1}
            />
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-8 h-56 w-56 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(60,60,250,0.2) 0%, rgba(153,69,255,0.08) 55%, transparent 75%)",
            }}
          />

          <div className="relative flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-5">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14F195]/30 bg-[#14F195]/10 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-[0.12em] uppercase text-[#14F195]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#14F195]"
                  />
                  Test the Engine
                </span>
                <span className="text-[11.5px] text-[var(--faint)]">
                  Live `readPersonality()` + `pickMoodLine()` output
                </span>
              </div>
              <h3 className="font-display m-0 text-[20px] font-semibold tracking-[-0.025em] text-[var(--text)]">
                Interactive Mood Simulator
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Select a resident to inspect mood engine output"
              className="flex flex-wrap gap-2"
            >
              {SIM_RESIDENTS.map((resident) => {
                const active = resident.id === selectedResident.id;
                const snap = market[resident.id];
                const up = (snap?.change24h ?? 0) >= 0;
                return (
                  <button
                    key={resident.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(resident.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-[9px] border px-3 py-1.5 text-[12px] font-semibold transition-all duration-150",
                      active
                        ? "border-[#3c3cfa] bg-[#3c3cfa]/20 text-[var(--text)] shadow-[0_0_20px_rgba(60,60,250,0.28)]"
                        : "border-white/[0.09] bg-white/[0.03] text-[var(--dim)] hover:border-white/[0.18] hover:text-[var(--text)]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: resident.color }}
                    />
                    <span className="font-display tracking-[0.04em]">
                      {resident.ticker}
                    </span>
                    <span
                      className={cn(
                        "tabular-nums text-[11px] font-medium",
                        up ? "text-[#14F195]" : "text-[#FF4D6D]",
                      )}
                    >
                      {formatSignedPct(snap?.change24h ?? 0)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.div
            key={selectedResident.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-5 grid gap-5 lg:grid-cols-12"
          >
            {/* Left: Telemetry Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
              <div className="rounded-[10px] border border-white/[0.08] bg-[rgba(5,5,8,0.72)] p-3.5">
                <span className="label text-[10px] text-[var(--faint)]">
                  24h Delta
                </span>
                <div
                  className={cn(
                    "mt-2 flex items-center gap-1.5 font-display text-[20px] font-semibold tabular-nums tracking-[-0.03em]",
                    isPositive ? "text-[#14F195]" : "text-[#FF4D6D]",
                  )}
                >
                  {isPositive ? (
                    <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <TrendingDown
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {formatSignedPct(simulation.snap?.change24h ?? 0)}
                  </span>
                </div>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[rgba(5,5,8,0.72)] p-3.5">
                <span className="label text-[10px] text-[var(--faint)]">
                  Volatility
                </span>
                <div className="mt-2 font-display text-[20px] font-semibold tabular-nums tracking-[-0.03em] text-[var(--text)]">
                  {(simulation.snap?.volatility ?? 0).toFixed(2)}
                </div>
                <span className="text-[11px] text-[var(--faint)]">
                  {((simulation.snap?.volatility ?? 0) >= 0.65
                    ? "High swing"
                    : "Moderate")}
                </span>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[rgba(5,5,8,0.72)] p-3.5">
                <span className="label text-[10px] text-[var(--faint)]">
                  Computed Feeling
                </span>
                <div className="mt-2 flex items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold capitalize"
                    style={{
                      color: simulation.reading.feelingColor,
                      borderColor: `${simulation.reading.feelingColor}44`,
                      backgroundColor: `${simulation.reading.feelingColor}14`,
                    }}
                  >
                    <span aria-hidden="true">{simulation.reading.emoji}</span>
                    {simulation.reading.feelingLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-[10px] border border-white/[0.08] bg-[rgba(5,5,8,0.72)] p-3.5">
                <span className="label text-[10px] text-[var(--faint)]">
                  Behavior
                </span>
                <div className="mt-2 font-display text-[15px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                  {simulation.reading.behavior}
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${simulation.reading.intensity}%`,
                        background:
                          "linear-gradient(90deg, #3c3cfa 0%, #9945FF 60%, #14F195 100%)",
                      }}
                    />
                  </div>
                  <span className="tabular-nums text-[10.5px] text-[var(--faint)]">
                    {simulation.reading.intensity}
                  </span>
                </div>
              </div>

              <div className="col-span-2 rounded-[10px] border border-white/[0.08] bg-[rgba(5,5,8,0.62)] px-3.5 py-2.5 sm:col-span-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label text-[10px] text-[var(--faint)]">
                    Active Drivers
                  </span>
                  {simulation.reading.drivers.map((driver) => (
                    <span
                      key={driver}
                      className="rounded-[5px] border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] tabular-nums text-[var(--dim)]"
                    >
                      {driver}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Generated Live Confessional Output */}
            <div className="flex flex-col justify-between rounded-[11px] border border-[#3c3cfa]/30 bg-[linear-gradient(155deg,rgba(60,60,250,0.12)_0%,rgba(5,5,8,0.88)_65%)] p-4 lg:col-span-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-display text-[12px] font-semibold tracking-[0.06em] uppercase text-[#8b93ff]">
                    {selectedResident.name} · {selectedResident.archetype}
                  </span>
                  <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--faint)]">
                    Mood: {simulation.reading.mood}
                  </span>
                </div>
                <blockquote className="m-0 font-serif text-[16.5px] leading-snug text-[var(--text)]">
                  &ldquo;{simulation.moodLine}&rdquo;
                </blockquote>
                <p className="mt-2.5 mb-0 text-[12px] leading-relaxed text-[var(--dim)]">
                  {simulation.reading.blurb}
                </p>
              </div>

              <p className="mt-4 mb-0 border-t border-white/[0.07] pt-2.5 text-[11px] text-[var(--faint)]">
                Computed deterministically in-browser from Castoria&apos;s
                personality module. Entertainment telemetry only.
              </p>
            </div>
          </motion.div>
        </div>
      </BlurFade>

      {/* 3 Institutional Pillar Bento Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {PILLARS.map((pillar, index) => {
          const Icon = pillar.Icon;
          return (
            <BlurFade
              key={pillar.title}
              inView
              delay={0.08 + index * 0.08}
              offset={14}
            >
              <MagicCard className="h-full rounded-[12px]">
                <div className="relative flex h-full flex-col p-5">
                  {!prefersReducedMotion && (
                    <BorderBeam
                      size={90}
                      duration={12}
                      delay={index * 1.4}
                      colorFrom={pillar.beamFrom}
                      colorTo={pillar.beamTo}
                      borderWidth={1}
                    />
                  )}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border border-white/[0.1] bg-white/[0.04]"
                      style={{ color: pillar.accent }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="label text-[10px] tracking-[0.14em] text-[var(--faint)]">
                      {pillar.badge}
                    </span>
                  </div>
                  <h3 className="font-display m-0 mb-2 text-[18px] font-semibold tracking-[-0.025em] text-[var(--text)]">
                    {pillar.title}
                  </h3>
                  <p className="m-0 flex-1 text-[13.5px] leading-relaxed text-[var(--dim)]">
                    {pillar.body}
                  </p>
                </div>
              </MagicCard>
            </BlurFade>
          );
        })}
      </div>
    </section>
  );
}
