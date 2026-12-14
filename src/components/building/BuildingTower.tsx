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
  const zoomOriginY =
    focusIndex < 0 ? 50 : ((focusIndex + 0.55) / floorCount) * 100;
  const zoomScale = phase === "idle" ? 1 : phase === "zoom" ? 1.55 : 2.15;
  const zoomY =
    focusIndex < 0
      ? 0
      : (0.5 - (focusIndex + 0.5) / floorCount) * (phase === "enter" ? 42 : 28);

  return (
    <section className="building-tower relative overflow-hidden border border-[var(--line)] bg-[var(--panel)]">
      <div
        className="pointer-events-none absolute inset-0 building-sky"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] building-ground"
        aria-hidden
      />

      <div className="relative grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
        <div className="relative min-h-[420px] overflow-hidden p-5 sm:min-h-[520px] sm:p-7">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="label">Elevation · Castoria Tower</p>
              <h2 className="font-display m-0 mt-2 text-[22px] font-semibold tracking-[-0.03em] sm:text-[26px]">
                {world.site.siteName}
              </h2>
            </div>
            <div className="border border-[var(--line2)] bg-[var(--elevated)]/70 px-3 py-1.5 text-[11px] tracking-[0.06em] text-[var(--dim)] uppercase">
              Select a floor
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
              <div className="building-antenna mx-auto mb-1 h-10 w-px bg-[linear-gradient(180deg,var(--castoria-blue-light),transparent)] opacity-80" />
              <div className="building-roof mx-auto mb-[-1px] h-4 w-[86%] border border-b-0 border-[var(--line2)] bg-[linear-gradient(180deg,#16162a,#0e0e18)]" />

              <div className="overflow-hidden border border-[var(--line2)] bg-[linear-gradient(180deg,#12121e_0%,#0c0c14_55%,#08080e_100%)] shadow-[var(--shadow-lg)]">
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
                      className={`building-floor group relative flex w-full items-stretch border-b border-[var(--line)] text-left transition-[background,opacity,filter] duration-300 last:border-b-0 ${
                        dimmed ? "opacity-25" : "opacity-100"
                      }`}
                      style={{
                        minHeight: floor.id === "lobby" ? 72 : 64,
                        background: lit
                          ? `linear-gradient(90deg, ${floor.accent}28, transparent 55%), var(--panel2)`
                          : undefined,
                        boxShadow: lit
                          ? `inset 2px 0 0 ${floor.accent}`
                          : undefined,
                      }}
                    >
                      <div className="flex w-12 shrink-0 flex-col items-center justify-center border-r border-[var(--line)] bg-black/20">
                        <span
                          className="text-[13px] font-medium tracking-[0.06em]"
                          style={{
                            color: lit ? floor.accent : "var(--faint)",
                          }}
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
                        <span className="truncate text-[11px] tracking-[0.04em] text-[var(--faint)]">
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
                            className="building-window h-5 w-3 border border-black/50"
                            style={{
                              background: lit
                                ? `${floor.accent}${wi % 2 === 0 ? "aa" : "66"}`
                                : i % 2 === 0
                                  ? "#1a1a2a"
                                  : "#12121c",
                              boxShadow: lit
                                ? `0 0 12px ${floor.accent}40`
                                : undefined,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mx-auto mt-[-1px] h-3 w-[68%] border border-t-0 border-[var(--line2)] bg-[#0e0e18]" />
              <div className="mx-auto mt-2 h-1.5 w-[40%] bg-[var(--elevated)]" />
            </div>

            {phase !== "idle" && active ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <div
                  className="building-walkthrough max-w-[280px] border bg-[rgba(8,8,14,0.94)] px-5 py-4 text-center shadow-[var(--shadow-lg)] anim-pop"
                  style={{ borderColor: `${active.accent}55` }}
                >
                  <div
                    className="text-[10px] tracking-[0.14em] uppercase"
                    style={{ color: active.accent }}
                  >
                    Walkthrough · Floor {active.index}
                  </div>
                  <div className="font-display mt-2 text-[18px] font-semibold tracking-[-0.02em]">
                    {active.name}
                  </div>
                  <p className="mt-2 mb-0 text-[12.5px] leading-snug text-[var(--dim)]">
                    {active.walkthrough}
                  </p>
                  <div className="mt-3 text-[10px] tracking-[0.1em] text-[var(--faint)] uppercase">
                    {phase === "zoom" ? "Zooming in…" : "Entering…"}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="border-t border-[var(--line)] bg-[var(--elevated)]/80 p-6 sm:p-7 lg:border-t-0 lg:border-l">
          {active ? (
            <div key={active.id} className="anim-in">
              <div
                className="text-[11px] tracking-[0.12em] uppercase"
                style={{ color: active.accent }}
              >
                Floor {active.index} · {active.purpose}
              </div>
              <h3 className="font-display mt-2 mb-0 text-[28px] font-semibold tracking-[-0.03em]">
                {active.name}
              </h3>
              <p className="mt-3 text-[14px] text-[var(--dim)]">{active.blurb}</p>
              <p className="mt-3 text-[13px] text-[var(--castoria-grey-soft)]">
                {active.walkthrough}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {active.activities.map((a) => (
                  <span
                    key={a}
                    className="border border-[var(--line2)] px-3 py-1 text-[11px] tracking-[0.04em] text-[var(--dim)]"
                  >
                    {a}
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={phase !== "idle"}
                onClick={() => enterFloor(active)}
                className="mt-7 inline-flex items-center gap-2 border px-4 py-2.5 text-[13px] font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  borderColor: `${active.accent}66`,
                  background: `${active.accent}18`,
                  color: active.accent,
                }}
              >
                Enter floor walkthrough
                <span aria-hidden>→</span>
              </button>
              <p className="mt-4 mb-0 text-[11px] tracking-[0.06em] text-[var(--faint)]">
                {floorPulse(active.id, ctx)}
              </p>
            </div>
          ) : null}
        </aside>
      </div>
    </section>
  );
}
