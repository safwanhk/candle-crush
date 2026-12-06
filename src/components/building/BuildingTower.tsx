"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FLOORS,
  FLOORS_ELEVATION,
  type FloorDef,
  type FloorId,
} from "@/data/floors";
import { useWorld } from "@/context/WorldContext";

type Phase = "idle" | "zoom" | "enter";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function floorPulse(
  id: FloorId,
  ctx: {
    residents: number;
    liveClashes: number;
    feedLen: number;
    alliances: number;
  },
): string {
  switch (id) {
    case "villa":
      return `${ctx.residents} residents inside`;
    case "confessional":
      return `${Math.min(ctx.feedLen, 24)} open mics`;
    case "arena":
      return ctx.liveClashes > 0
        ? `${ctx.liveClashes} live clash`
        : "Arena standing by";
    case "observatory":
      return "Mood tape live";
    case "rooftop":
      return `${ctx.alliances} alliances on deck`;
    default:
      return "Open for walkthrough";
  }
}

export function BuildingTower() {
  const router = useRouter();
  const { characters, liveDates, feed, couples, world } = useWorld();
  const [hoverId, setHoverId] = useState<FloorId | null>(null);
  const [focusId, setFocusId] = useState<FloorId | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const ctx = useMemo(
    () => ({
      residents: characters.filter((c) => c.zone === "villa").length,
      liveClashes: liveDates.length,
      feedLen: feed.length,
      alliances: couples.filter((c) =>
        ["taken", "dating", "left_together"].includes(c.status),
      ).length,
    }),
    [characters, liveDates, feed, couples],
  );

  const active = focusId
    ? FLOORS.find((f) => f.id === focusId)
    : hoverId
      ? FLOORS.find((f) => f.id === hoverId)
      : FLOORS[0];

  const enterFloor = useCallback(
    (floor: FloorDef) => {
      if (phase !== "idle") return;
      clearTimers();
      setFocusId(floor.id);
      setPhase("zoom");

      const reduced = prefersReducedMotion();
      const zoomMs = reduced ? 80 : 720;
      const enterMs = reduced ? 40 : 520;

      timers.current.push(
        window.setTimeout(() => {
          setPhase("enter");
          timers.current.push(
            window.setTimeout(() => {
              // Enter first-person floor walkthrough
              router.push(`/building/walk/${floor.id}`);
            }, enterMs),
          );
        }, zoomMs),
      );
    },
    [phase, clearTimers, router],
  );

  const focusIndex = focusId
    ? FLOORS_ELEVATION.findIndex((f) => f.id === focusId)
    : -1;
  const floorCount = FLOORS_ELEVATION.length;
  // Zoom toward the selected floor band (0 = rooftop visually at top)
  const zoomOriginY =
    focusIndex < 0
      ? 50
      : ((focusIndex + 0.55) / floorCount) * 100;
  const zoomScale = phase === "idle" ? 1 : phase === "zoom" ? 1.55 : 2.15;
  const zoomY =
    focusIndex < 0
      ? 0
      : (0.5 - (focusIndex + 0.5) / floorCount) * (phase === "enter" ? 42 : 28);

  return (
    <section className="building-tower relative overflow-hidden rounded-[22px] border border-line bg-[#0d0b0a]">
      <div className="pointer-events-none absolute inset-0 building-sky" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] building-ground" aria-hidden />

      <div className="relative grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
        <div className="relative min-h-[420px] overflow-hidden p-4 sm:min-h-[520px] sm:p-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
                Elevation · Candle Crush Tower
              </div>
              <h2 className="m-0 mt-1 text-[22px] font-semibold tracking-[-0.03em] sm:text-[26px]">
                {world.site.siteName} building
              </h2>
            </div>
            <div className="rounded-full border border-line2 bg-black/40 px-3 py-1 font-mono text-[10px] tracking-[0.1em] text-dim uppercase">
              Click a floor to enter
            </div>
          </div>

          <div className="building-stage relative mx-auto flex h-[360px] max-w-[420px] items-end justify-center sm:h-[420px]">
            <div
              className={`building-mass relative w-[min(100%,340px)] origin-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                phase !== "idle" ? "building-mass--zooming" : ""
              }`}
              style={{
                transform: `translateY(${zoomY}%) scale(${zoomScale})`,
                transformOrigin: `50% ${zoomOriginY}%`,
              }}
            >
              {/* Roof cap */}
              <div className="building-roof mx-auto mb-[-1px] h-5 w-[88%] rounded-t-[10px] border border-b-0 border-[#3a322c] bg-[linear-gradient(180deg,#2a2420,#1a1714)]" />
              <div className="building-antenna mx-auto mb-1 h-8 w-[2px] bg-[linear-gradient(180deg,#f0b45a,#3a322c)] opacity-80" />

              <div className="overflow-hidden rounded-[14px] border border-[#3a322c] bg-[linear-gradient(180deg,#1a1714_0%,#12100e_55%,#0e0c0b_100%)] shadow-[0_40px_80px_rgba(0,0,0,0.55)]">
                {FLOORS_ELEVATION.map((floor, i) => {
                  const lit =
                    hoverId === floor.id ||
                    focusId === floor.id ||
                    (phase === "idle" && !hoverId && floor.id === "lobby");
                  const dimmed =
                    phase !== "idle" && focusId !== null && focusId !== floor.id;
                  return (
                    <button
                      key={floor.id}
                      type="button"
                      aria-label={`Enter ${floor.name}, floor ${floor.index}`}
                      disabled={phase !== "idle"}
                      onMouseEnter={() => setHoverId(floor.id)}
                      onMouseLeave={() =>
                        setHoverId((h) => (h === floor.id ? null : h))
                      }
                      onFocus={() => setHoverId(floor.id)}
                      onClick={() => enterFloor(floor)}
                      className={`building-floor group relative flex w-full items-stretch border-b border-[#2a2420] text-left transition-[background,opacity,filter] duration-300 last:border-b-0 ${
                        dimmed ? "opacity-25 blur-[1px]" : "opacity-100"
                      }`}
                      style={{
                        minHeight: floor.id === "lobby" ? 72 : 64,
                        background: lit
                          ? `linear-gradient(90deg, ${floor.accent}22, transparent 55%), #161310`
                          : undefined,
                        boxShadow: lit
                          ? `inset 3px 0 0 ${floor.accent}`
                          : undefined,
                      }}
                    >
                      <div className="flex w-12 shrink-0 flex-col items-center justify-center border-r border-[#2a2420] bg-black/25 font-mono">
                        <span
                          className="text-[13px] font-medium tracking-[0.08em]"
                          style={{ color: lit ? floor.accent : "#6f675e" }}
                        >
                          {floor.index}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-center px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-medium">
                            {floor.name}
                          </span>
                          {lit ? (
                            <span
                              className="building-live-dot h-1.5 w-1.5 rounded-full"
                              style={{ background: floor.accent }}
                            />
                          ) : null}
                        </div>
                        <span className="truncate font-mono text-[10px] tracking-[0.06em] text-faint uppercase">
                          {floor.purpose} · {floorPulse(floor.id, ctx)}
                        </span>
                      </div>

                      <div
                        className="hidden items-center gap-1.5 pr-3 sm:flex"
                        aria-hidden
                      >
                        {Array.from({ length: floor.windows }).map((_, wi) => (
                          <span
                            key={wi}
                            className="building-window h-5 w-3.5 rounded-[3px] border border-black/40"
                            style={{
                              background: lit
                                ? `${floor.accent}${wi % 2 === 0 ? "aa" : "66"}`
                                : i % 2 === 0
                                  ? "#2a2218"
                                  : "#1c1814",
                              boxShadow: lit
                                ? `0 0 10px ${floor.accent}55`
                                : undefined,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Canopy / lobby entrance */}
              <div className="mx-auto mt-[-1px] h-3 w-[70%] rounded-b-[8px] border border-t-0 border-[#3a322c] bg-[#1a1714]" />
              <div className="mx-auto mt-2 h-2 w-[42%] rounded-sm bg-[#0a0807]/40" />
            </div>

            {phase !== "idle" && active ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <div
                  className="building-walkthrough max-w-[280px] rounded-[16px] border bg-[rgba(10,8,7,0.92)] px-4 py-3 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-md anim-pop"
                  style={{ borderColor: `${active.accent}66` }}
                >
                  <div
                    className="font-mono text-[10px] tracking-[0.16em] uppercase"
                    style={{ color: active.accent }}
                  >
                    Walkthrough · Floor {active.index}
                  </div>
                  <div className="mt-1 text-[18px] font-semibold tracking-[-0.02em]">
                    {active.name}
                  </div>
                  <p className="mt-2 mb-0 text-[12.5px] leading-snug text-dim">
                    {active.walkthrough}
                  </p>
                  <div className="mt-3 font-mono text-[10px] tracking-[0.12em] text-faint uppercase">
                    {phase === "zoom" ? "Zooming in…" : "Entering…"}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="border-t border-line bg-[rgba(16,14,12,0.85)] p-5 sm:p-6 lg:border-t-0 lg:border-l">
          {active ? (
            <div key={active.id} className="anim-in">
              <div
                className="font-mono text-[11px] tracking-[0.14em] uppercase"
                style={{ color: active.accent }}
              >
                Floor {active.index} · {active.purpose}
              </div>
              <h3 className="mt-2 mb-0 text-[28px] font-semibold tracking-[-0.03em]">
                {active.name}
              </h3>
              <p className="mt-3 text-[14px] text-dim">{active.blurb}</p>
              <p className="mt-3 text-[13px] text-[#c9c0b4]">
                {active.walkthrough}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {active.activities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full border border-line2 px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-dim uppercase"
                  >
                    {a}
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={phase !== "idle"}
                onClick={() => enterFloor(active)}
                className="mt-6 inline-flex items-center gap-2 rounded-[12px] border px-4 py-2.5 text-[13px] font-medium transition-colors hover:border-faint disabled:opacity-50"
                style={{
                  borderColor: `${active.accent}66`,
                  background: `${active.accent}18`,
                  color: active.accent,
                }}
              >
                Enter floor walkthrough
                <span aria-hidden>→</span>
              </button>
              <p className="mt-4 mb-0 font-mono text-[10px] tracking-[0.08em] text-faint uppercase">
                {floorPulse(active.id, ctx)}
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
