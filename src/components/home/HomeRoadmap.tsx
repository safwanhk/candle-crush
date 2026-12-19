"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Compass,
  Flame,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { cn } from "@/lib/utils";

type SeasonStatus = "shipped" | "live" | "next" | "planned";

interface SeasonItem {
  season: string;
  title: string;
  status: SeasonStatus;
  badgeLabel: string;
  accent: string;
  deliverables: readonly string[];
}

const SEASONS: readonly SeasonItem[] = [
  {
    season: "Season 01",
    title: "The Tower",
    status: "shipped",
    badgeLabel: "SHIPPED ✓",
    accent: "#14F195",
    deliverables: [
      "Multi-floor 3D building runtime",
      "12 distinct cast identities",
      "2D & 3D Villa broadcast stages",
      "Live Confessionals feed",
    ],
  },
  {
    season: "Season 02",
    title: "Live Oracle & Clashes",
    status: "live",
    badgeLabel: "LIVE NOW",
    accent: "#3c3cfa",
    deliverables: [
      "Real-time market price integration",
      "Interactive Coin Clash voting",
      "Gawx visual identity system",
      "Elevator floor walkthroughs",
    ],
  },
  {
    season: "Season 03",
    title: "Community Governance",
    status: "next",
    badgeLabel: "NEXT",
    accent: "#9945FF",
    deliverables: [
      "Resident voting on alliances & evictions",
      "Open Floor legend auditions",
      "Creator-submitted storylines",
      "Seasonal leaderboard archives",
    ],
  },
  {
    season: "Season 04",
    title: "Broadcast & Expansion",
    status: "planned",
    badgeLabel: "PLANNED",
    accent: "#FFD166",
    deliverables: [
      "Public Castoria telemetry API",
      "Mobile companion live stream",
      "Seasonal collector drops",
      "Castoria IP & studio licensing",
    ],
  },
] as const;

const TRUST_COMMITMENTS = [
  {
    label: "100% Live Product First",
    detail: "Every season ships playable software before announcements.",
    accent: "#14F195",
    Icon: Flame,
  },
  {
    label: "Verifiable Public Builds",
    detail: "Inspectable 3D floors, mood logic, and open release history.",
    accent: "#8b93ff",
    Icon: Compass,
  },
  {
    label: "Zero Fake Metrics",
    detail: "Honest telemetry clearly labeled—never inflated numbers.",
    accent: "#9945FF",
    Icon: ShieldCheck,
  },
  {
    label: "Community-Driven Cast",
    detail: "Residents, storylines, and rivalries shaped with the floor.",
    accent: "#FFD166",
    Icon: Users,
  },
] as const;

export function HomeRoadmap() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="home-roadmap-heading"
      className="relative z-[2] border-t border-white/[0.07] bg-[rgba(7,7,18,0.42)] px-6 py-20 max-[980px]:px-4 max-[980px]:py-14"
    >
      <div className="mx-auto w-full max-w-[1200px]">
        <BlurFade inView delay={0.04}>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[54ch]">
              <p className="label m-0 mb-2.5 text-[#8b93ff]">CASTORIA SEASONS</p>
              <h2
                id="home-roadmap-heading"
                className="font-display m-0 text-[clamp(1.85rem,4vw,2.75rem)] font-semibold tracking-[-0.035em] text-[var(--text)]"
              >
                Shipped first. Scaled in public.
              </h2>
              <p className="mt-3 mb-0 text-[14.5px] leading-relaxed text-[var(--dim)]">
                Four seasonal chapters expanding Castoria from a playable 3D
                tower into an open, community-directed live entertainment
                network.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-[rgba(5,5,8,0.75)] px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--dim)]">
              <Radio className="h-3.5 w-3.5 text-[#14F195]" aria-hidden="true" />
              <span>Currently broadcasting Season 02</span>
            </div>
          </div>
        </BlurFade>

        {/* Glowing Season Progress Rail (Desktop) */}
        <div
          aria-hidden="true"
          className="relative mb-5 hidden h-5 items-center lg:flex"
        >
          <div className="h-[2px] w-full rounded-full bg-white/[0.08]" />
          <div
            className="absolute left-0 h-[2px] w-[42%] rounded-full"
            style={{
              background:
                "linear-gradient(90deg, #14F195 0%, #3c3cfa 72%, #8b93ff 100%)",
              boxShadow: "0 0 16px rgba(60, 60, 250, 0.55)",
            }}
          />
          <div className="absolute inset-0 grid grid-cols-4 items-center px-[12%]">
            {SEASONS.map((s) => (
              <div key={s.season} className="flex justify-center">
                <span
                  className={cn(
                    "h-3 w-3 rounded-full border-2",
                    s.status === "live" && !prefersReducedMotion
                      ? "animate-pulse"
                      : "",
                  )}
                  style={{
                    backgroundColor:
                      s.status === "shipped" || s.status === "live"
                        ? s.accent
                        : "#070712",
                    borderColor: s.accent,
                    boxShadow:
                      s.status === "shipped" || s.status === "live"
                        ? `0 0 14px ${s.accent}`
                        : "none",
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 4-Column Season Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEASONS.map((item, index) => {
            const isLive = item.status === "live";
            const isShipped = item.status === "shipped";
            return (
              <BlurFade
                key={item.season}
                inView
                delay={0.06 + index * 0.06}
                offset={12}
              >
                <article
                  className={cn(
                    "relative flex h-full flex-col overflow-hidden rounded-[12px] border p-5 backdrop-blur-xl transition-colors duration-200",
                    isLive
                      ? "border-[#3c3cfa]/50 bg-[linear-gradient(160deg,rgba(60,60,250,0.14)_0%,rgba(7,7,18,0.9)_60%)]"
                      : "border-white/[0.09] bg-[rgba(7,7,18,0.82)] hover:border-white/[0.16]",
                  )}
                  style={{
                    boxShadow: isLive
                      ? "0 0 0 1px rgba(60,60,250,0.22), 0 18px 44px rgba(60,60,250,0.16)"
                      : "0 1px 0 rgba(255,255,255,0.04) inset, 0 12px 32px rgba(0,0,0,0.38)",
                  }}
                >
                  {isLive && !prefersReducedMotion && (
                    <BorderBeam
                      size={95}
                      duration={10}
                      colorFrom="#3c3cfa"
                      colorTo="#14F195"
                      borderWidth={1.2}
                    />
                  )}

                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="label text-[10.5px] tracking-[0.14em] text-[var(--faint)]">
                      {item.season}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.11em] uppercase",
                        isLive &&
                          "border-[#14F195]/40 bg-[#3c3cfa]/25 text-[#14F195]",
                        isShipped &&
                          "border-[#14F195]/35 bg-[#14F195]/12 text-[#14F195]",
                        item.status === "next" &&
                          "border-[#9945FF]/40 bg-[#9945FF]/15 text-[#c79bff]",
                        item.status === "planned" &&
                          "border-[#FFD166]/35 bg-[#FFD166]/12 text-[#FFD166]",
                      )}
                    >
                      {isLive && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full bg-[#14F195]",
                            !prefersReducedMotion && "animate-pulse",
                          )}
                        />
                      )}
                      {item.badgeLabel}
                    </span>
                  </div>

                  <h3 className="font-display m-0 mb-3 text-[18px] font-semibold tracking-[-0.025em] text-[var(--text)]">
                    {item.title}
                  </h3>

                  <ul className="m-0 flex flex-1 list-none flex-col gap-2.5 p-0">
                    {item.deliverables.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-[12.5px] leading-snug text-[var(--dim)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04]"
                          style={{ color: item.accent }}
                        >
                          {isShipped ? (
                            <Check className="h-2.5 w-2.5" />
                          ) : (
                            <Sparkles className="h-2.5 w-2.5" />
                          )}
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </BlurFade>
            );
          })}
        </div>

        {/* Bottom Trust & Transparency Card */}
        <BlurFade inView delay={0.22} offset={12}>
          <div className="relative mt-6 overflow-hidden rounded-[14px] border border-white/[0.09] bg-[rgba(5,5,8,0.88)] p-6 backdrop-blur-xl max-[640px]:p-4">
            {!prefersReducedMotion && (
              <BorderBeam
                size={130}
                duration={14}
                colorFrom="#3c3cfa"
                colorTo="#9945FF"
                borderWidth={1}
              />
            )}

            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {TRUST_COMMITMENTS.map((commitment) => {
                  const Icon = commitment.Icon;
                  return (
                    <div
                      key={commitment.label}
                      className="flex items-start gap-3"
                    >
                      <span
                        className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-white/[0.09] bg-white/[0.03]"
                        style={{ color: commitment.accent }}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display m-0 text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--text)]">
                          {commitment.label}
                        </p>
                        <p className="mt-0.5 mb-0 text-[12px] leading-snug text-[var(--faint)]">
                          {commitment.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-white/[0.07] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                <Link
                  href="/rules"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-medium text-[var(--text)] transition-colors hover:border-[#8b93ff]/50 hover:bg-[#3c3cfa]/15"
                >
                  <span>Studio Rules</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/community"
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#3c3cfa]/60 bg-[#3c3cfa] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#4158ff]"
                >
                  <span>Join Community</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
