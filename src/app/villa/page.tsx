"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Marquee } from "@/components/ui/marquee";
import { formatCoinPrice } from "@/components/ui/SparklinePill";
import type { BuildingFloorIndex } from "@/components/villa/villa3d/floorWalk";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";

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
    <div className="relative grid h-full min-h-[420px] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_40%_30%,rgba(60,60,250,0.22),transparent_58%),#070712]">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[rgba(139,147,255,0.32)] bg-[rgba(60,60,250,0.16)] shadow-[0_0_32px_rgba(60,60,250,0.35)]">
          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#8b93ff]" />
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

interface QuickFloor {
  index: BuildingFloorIndex;
  code: string;
  label: string;
  accent: string;
}

const QUICK_FLOORS: readonly QuickFloor[] = [
  { index: 0, code: "00", label: "Café", accent: "#FFD166" },
  { index: 1, code: "01", label: "Gym", accent: "#14F195" },
  { index: 2, code: "02", label: "Villa", accent: "#3c3cfa" },
  { index: 3, code: "03", label: "Sky", accent: "#8b93ff" },
];

export default function VillaPage() {
  const { dim, setDim, zone, setZone, liveDates, world, openCharacter } =
    useWorld();
  const { market, source } = useLiveMarket();
  const [feedOpen, setFeedOpen] = useState(true);
  const [focusedFloor, setFocusedFloor] = useState<BuildingFloorIndex | null>(
    2,
  );

  const castTape = world.characters.slice(0, 12);

  const handleFloorJump = useCallback(
    (floorIndex: BuildingFloorIndex) => {
      setFocusedFloor(floorIndex);
      if (dim !== "3d") setDim("3d");
      if (zone === "afterglow") setZone("villa");
      if (typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(
            new CustomEvent("cc-enter-building-floor", {
              detail: { floor: floorIndex },
            }),
          );
        });
      }
    },
    [dim, setDim, zone, setZone],
  );

  return (
    <div className="relative flex min-h-[calc(100dvh-var(--top))] w-full flex-col overflow-hidden bg-[#050508] text-[var(--text)]">
      {/* Subtle obsidian-cobalt ambient rim */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-28 bg-[radial-gradient(ellipse_at_50%_0%,rgba(60,60,250,0.2),transparent_72%)]"
        aria-hidden
      />

      {/* Sleek Compact Top Control Strip */}
      <header className="relative z-[4] flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] bg-[linear-gradient(180deg,rgba(14,14,26,0.95)_0%,rgba(7,7,18,0.98)_100%)] px-4 py-2 backdrop-blur-md max-[980px]:px-3">
        {/* Left: Brand Badge + Title + Live Status */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-[rgba(139,147,255,0.35)] bg-[rgba(60,60,250,0.18)] shadow-[0_0_16px_rgba(60,60,250,0.25)]">
              <Image
                src="/castoria-logo.png"
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 object-cover"
                aria-hidden
              />
            </span>
            <h1 className="font-display text-[14px] font-semibold tracking-[-0.02em] text-[var(--text)]">
              The Villa
            </h1>
          </div>

          <span
            className="hidden h-3.5 w-px bg-white/10 sm:block"
            aria-hidden
          />

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(60,60,250,0.36)] bg-[rgba(60,60,250,0.15)] px-2.5 py-0.5 text-[11px] font-medium text-[#d6dbff]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#14F195] shadow-[0_0_8px_#14F195]" />
            <span>{ZONE_LABELS[zone] ?? "Main Villa"}</span>
            <span className="text-white/35">·</span>
            <span className="uppercase text-white/80">
              {dim === "3d" && zone !== "afterglow" ? "3D" : "2D"}
            </span>
          </span>

          {liveDates.length > 0 ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-[rgba(255,209,102,0.24)] bg-[rgba(255,209,102,0.08)] px-2 py-0.5 text-[11px] font-medium text-[#FFD166] xl:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FFD166]" />
              {liveDates.length} live{" "}
              {liveDates.length === 1 ? "clash" : "clashes"}
            </span>
          ) : null}

          <span
            className={
              source === "live"
                ? "hidden items-center gap-1.5 rounded-full border border-[#14F195]/30 bg-[#14F195]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.07em] text-[#14F195] uppercase lg:inline-flex"
                : "hidden items-center gap-1.5 rounded-full border border-[#8b93ff]/30 bg-[#8b93ff]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.07em] text-[#b4c0ff] uppercase lg:inline-flex"
            }
          >
            <span
              className={
                source === "live"
                  ? "h-1.5 w-1.5 rounded-full bg-[#14F195] shadow-[0_0_8px_#14F195]"
                  : "h-1.5 w-1.5 rounded-full bg-[#8b93ff] shadow-[0_0_8px_#8b93ff]"
              }
            />
            {source === "live" ? "LIVE ORACLE" : "LIVE FEED"}
          </span>
        </div>

        {/* Center: Quick Floor Jump Pills */}
        <nav
          aria-label="Quick floor jump"
          className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#050508]/80 p-1"
        >
          {QUICK_FLOORS.map((floor) => {
            const active = focusedFloor === floor.index;
            return (
              <button
                key={floor.index}
                type="button"
                onClick={() => handleFloorJump(floor.index)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-all ${
                  active
                    ? "bg-[rgba(60,60,250,0.28)] text-white shadow-[inset_0_0_0_1px_rgba(139,147,255,0.45)]"
                    : "text-[var(--faint)] hover:bg-white/[0.06] hover:text-[var(--text)]"
                }`}
              >
                <span
                  className="font-mono text-[10px] font-semibold tabular-nums"
                  style={{ color: active ? floor.accent : undefined }}
                >
                  {floor.code}
                </span>
                <span>{floor.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Live Feed Drawer Toggle + Full Building Link */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFeedOpen((v) => !v)}
            aria-pressed={feedOpen}
            className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors ${
              feedOpen
                ? "border-[rgba(139,147,255,0.38)] bg-[rgba(60,60,250,0.2)] text-[#e4e8ff] hover:bg-[rgba(60,60,250,0.3)]"
                : "border-white/[0.1] bg-white/[0.04] text-[var(--dim)] hover:border-[rgba(139,147,255,0.4)] hover:text-white"
            }`}
            title={
              feedOpen
                ? "Collapse live feed for full-bleed cinema width"
                : "Open live confessionals feed"
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                feedOpen ? "bg-[#14F195]" : "bg-white/35"
              }`}
              aria-hidden
            />
            <span>{feedOpen ? "Feed On" : "Feed Off"}</span>
          </button>

          <Link
            href="/building"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[rgba(139,147,255,0.32)] bg-[rgba(60,60,250,0.2)] px-2.5 text-[11.5px] font-medium text-[#e4e8ff] transition-colors hover:bg-[rgba(60,60,250,0.34)]"
          >
            <span>Full Building</span>
            <span aria-hidden>↗</span>
          </Link>
        </div>
      </header>

      {/* Main Full-Bleed Stage */}
      <section
        aria-label="Whole Villa Interactive Stage"
        className="relative z-[2] min-h-0 flex-1 bg-[#070712]"
      >
        <div
          className={`grid h-[calc(100dvh-var(--top)-88px)] min-h-[520px] w-full transition-[grid-template-columns] duration-300 max-[980px]:h-auto max-[980px]:min-h-[calc(100dvh-var(--top)-88px)] max-[980px]:grid-cols-1 ${
            feedOpen
              ? "grid-cols-[1fr_380px] max-[1140px]:grid-cols-[1fr_340px]"
              : "grid-cols-1"
          }`}
        >
          <div className="relative h-full min-h-[520px] min-w-0 max-[980px]:min-h-[68dvh]">
            <VillaStage />
          </div>
          {feedOpen ? (
            <div className="h-full min-h-0 min-w-0">
              <Confessionals />
            </div>
          ) : null}
        </div>
      </section>

      {/* Bottom Live Market Broadcast Ticker Strip */}
      <div className="relative z-[4] flex items-center border-t border-white/[0.08] bg-[#06060d]">
        <div className="flex shrink-0 items-center border-r border-white/[0.08] bg-[#070712] px-3 py-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[#b4c0ff] uppercase">
            <span
              className={
                source === "live"
                  ? "h-1.5 w-1.5 rounded-full bg-[#14F195]"
                  : "h-1.5 w-1.5 rounded-full bg-[#8b93ff]"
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
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.025] px-2.5 py-1 text-[11.5px] tabular-nums transition-colors hover:border-[rgba(139,147,255,0.45)] hover:bg-white/[0.07]"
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
                      ? "font-semibold text-[#14F195]"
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
  );
}
