"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Building2,
  Radio,
  Users,
} from "lucide-react";
import { useWorld } from "@/context/WorldContext";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { NumberTicker } from "@/components/ui/number-ticker";

interface ProofPill {
  label: string;
  color: string;
}

const VERIFICATION_PILLS: readonly ProofPill[] = [
  { label: "SOLANA MEME CULTURE", color: "#14F195" },
  { label: "LIVE 3D WEBGL ENGINE", color: "#3c3cfa" },
  { label: "MARKET-REACTIVE AI MOODS", color: "#9945FF" },
  { label: "SHIPPED PUBLIC STUDIO", color: "#FFD166" },
] as const;

export function HomeProofBar() {
  const { stats } = useWorld();
  const { market, source } = useLiveMarket();
  const prefersReducedMotion = useReducedMotion();

  const trackedVolumeBillions =
    Object.values(market).reduce((sum, snap) => sum + snap.volume24h, 0) /
    1_000_000_000;

  const metrics = [
    {
      label: "Active Residents",
      value: stats.residents,
      decimals: 0,
      prefix: "",
      suffix: "",
      subtitle: "Autonomous 3D & 2D cast",
      accent: "#8b93ff",
      glow: "rgba(60, 60, 250, 0.22)",
      Icon: Users,
    },
    {
      label: "Interactive Floors",
      value: 4,
      decimals: 0,
      prefix: "",
      suffix: "",
      subtitle: "Café · Gym · Villa · Sky Lounge",
      accent: "#9945FF",
      glow: "rgba(153, 69, 255, 0.22)",
      Icon: Building2,
    },
    {
      label: "Tracked 24h Volume",
      value: trackedVolumeBillions,
      decimals: 2,
      prefix: "$",
      suffix: "B",
      subtitle:
        source === "live"
          ? "Live CoinGecko oracle feed"
          : "Real-time market mood input",
      accent: "#14F195",
      glow: "rgba(20, 241, 149, 0.2)",
      Icon: Activity,
    },
    {
      label: "Live Broadcast",
      value: 24,
      decimals: 0,
      prefix: "",
      suffix: "/7",
      subtitle: "Always-on confessionals & clashes",
      accent: "#FFD166",
      glow: "rgba(255, 209, 102, 0.2)",
      Icon: Radio,
    },
  ] as const;

  return (
    <section
      aria-label="Live telemetry and studio proof"
      className="relative z-[2] mx-auto w-full max-w-[1200px] px-6 py-8 max-[980px]:px-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, index) => {
          const Icon = metric.Icon;
          return (
            <BlurFade
              key={metric.label}
              inView
              delay={0.04 + index * 0.05}
              offset={10}
            >
              <div
                className="group relative h-full overflow-hidden rounded-[12px] border border-white/[0.09] bg-[rgba(7,7,18,0.82)] p-4 backdrop-blur-xl transition-colors duration-200 hover:border-white/[0.16]"
                style={{
                  boxShadow:
                    "0 1px 0 rgba(255,255,255,0.05) inset, 0 14px 36px rgba(0,0,0,0.42)",
                }}
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background: metric.glow,
                    opacity: 0.65,
                  }}
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="label text-[10.5px] tracking-[0.14em] text-[var(--faint)]">
                    {metric.label}
                  </span>
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border border-white/[0.08] bg-white/[0.03]"
                    style={{ color: metric.accent }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative mt-3 flex items-baseline gap-1.5">
                  <NumberTicker
                    value={metric.value}
                    decimals={metric.decimals}
                    prefix={metric.prefix}
                    suffix={metric.suffix}
                    delay={0.06 + index * 0.06}
                    className="font-display text-[clamp(1.65rem,2.4vw,2.15rem)] font-semibold tracking-[-0.035em] text-[var(--text)]"
                  />
                </div>

                <p className="relative mt-1.5 mb-0 text-[12px] leading-snug text-[var(--dim)]">
                  {metric.subtitle}
                </p>
              </div>
            </BlurFade>
          );
        })}
      </div>

      <BlurFade inView delay={0.18} offset={8}>
        <div className="relative mt-3 overflow-hidden rounded-[11px] border border-white/[0.09] bg-[rgba(7,7,18,0.74)] px-4 py-3 backdrop-blur-xl">
          {!prefersReducedMotion && (
            <BorderBeam
              size={110}
              duration={14}
              colorFrom="#3c3cfa"
              colorTo="#14F195"
              borderWidth={1}
            />
          )}

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {VERIFICATION_PILLS.map((pill) => (
                <span
                  key={pill.label}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[10.5px] font-medium tracking-[0.11em] text-[var(--dim)]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: pill.color,
                      boxShadow: `0 0 8px ${pill.color}`,
                    }}
                  />
                  {pill.label}
                </span>
              ))}
            </div>

            <Link
              href="/rules"
              className="group inline-flex items-center gap-1 text-[12.5px] font-medium text-[#8b93ff] transition-colors hover:text-[var(--text)]"
            >
              <span>Studio Principles</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
