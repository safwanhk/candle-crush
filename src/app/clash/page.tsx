"use client";

import { useMemo, useState } from "react";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { FloorRail } from "@/components/building/FloorRail";
import { EmptyState } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";
import { clashKindLabel } from "@/lib/format";
import type { ClashKind } from "@/lib/types";

export default function ClashPage() {
  const {
    episodes,
    liveDates,
    openEpisode,
    openCharacter,
    findCharacter,
    roomLabel,
  } = useWorld();
  const [filter, setFilter] = useState<ClashKind | "all">("all");

  const live = liveDates[0];
  const liveA = live ? findCharacter(live.a) : null;
  const liveB = live ? findCharacter(live.b) : null;

  const filtered = useMemo(
    () =>
      filter === "all"
        ? episodes
        : episodes.filter((e) => (e.kind ?? "confrontation") === filter),
    [episodes, filter],
  );

  const kinds: (ClashKind | "all")[] = [
    "all",
    "confrontation",
    "rivalry",
    "competition",
    "season",
    "alliance",
    "special",
  ];

  return (
    <div className="page-shell">
      <div className="page-max grid gap-6">
        <div>
          <p className="label">Floor 03 · The Arena</p>
          <h1 className="font-display mt-3 flex items-center gap-3 text-[clamp(2rem,5vw,2.75rem)] font-semibold tracking-[-0.035em] text-[var(--text)]">
            <span
              className="hidden h-2.5 w-2.5 shrink-0 rounded-[3px] bg-[var(--castoria-blue)] sm:inline-block"
              aria-hidden
            />
            Coin Clash
          </h1>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-dim">
            Meme legends face off in cinematic confrontations. Fiction only —
            never financial advice.
          </p>
          <div className="mt-5">
            <FloorRail />
          </div>
        </div>

        {live && liveA && liveB ? (
          <section className="relative overflow-hidden border border-[var(--line)] bg-[var(--panel)]">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(110deg, ${liveA.accent}28 0%, transparent 42%, ${liveB.accent}28 100%)`,
              }}
            />
            <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
              <button
                type="button"
                className="text-center lg:text-left"
                onClick={() => openCharacter(liveA.id)}
              >
                <CharacterLogo character={liveA} size={88} className="mx-auto lg:mx-0" />
                <div
                  className="mt-3 text-[28px] font-semibold tracking-[-0.03em]"
                  style={{ color: liveA.color }}
                >
                  {liveA.name}
                </div>
                <div className="font-mono text-[12px] text-faint">{liveA.ticker}</div>
                <div className="mt-1 text-[13px] text-dim">{liveA.archetype}</div>
              </button>

              <div className="text-center">
                <div className="inline-flex border border-accent/40 bg-accent/10 px-3 py-1 text-[11px] tracking-[0.14em] text-accent uppercase">
                  Live clash
                </div>
                <div className="mt-3 text-[40px] font-semibold tracking-[-0.04em] text-text">
                  VS
                </div>
                <div className="mt-2 text-[13px] text-dim">
                  {roomLabel(live.where)}
                </div>
                <div className="mx-auto mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-line">
                  <i
                    className="block h-full bg-accent"
                    style={{ width: `${live.progress * 100}%` }}
                  />
                </div>
                <p className="mx-auto mt-4 max-w-[36ch] text-[13px] text-[var(--dim)]">
                  {live.latestLine}
                </p>
                <button
                  type="button"
                  className="mt-4 inline-flex h-10 items-center bg-accent px-4 text-[13px] font-semibold text-[var(--accent-ink)]"
                  onClick={() => {
                    const match = episodes.find(
                      (e) =>
                        (e.a === live.a && e.b === live.b) ||
                        (e.a === live.b && e.b === live.a),
                    );
                    openEpisode(match?.id ?? episodes[0]?.id ?? "");
                  }}
                >
                  Open clash
                </button>
              </div>

              <button
                type="button"
                className="text-center lg:text-right"
                onClick={() => openCharacter(liveB.id)}
              >
                <CharacterLogo
                  character={liveB}
                  size={88}
                  className="mx-auto lg:ml-auto lg:mr-0"
                />
                <div
                  className="mt-3 text-[28px] font-semibold tracking-[-0.03em]"
                  style={{ color: liveB.color }}
                >
                  {liveB.name}
                </div>
                <div className="font-mono text-[12px] text-faint">{liveB.ticker}</div>
                <div className="mt-1 text-[13px] text-dim">{liveB.archetype}</div>
              </button>
            </div>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-1.5">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`border px-3 py-1.5 text-[10px] tracking-[0.08em] uppercase ${
                filter === k
                  ? "border-accent bg-accent text-[var(--accent-ink)]"
                  : "border-line2 text-dim hover:text-text"
              }`}
            >
              {k === "all" ? "All" : clashKindLabel(k)}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No clashes in this filter"
            body="Season events land here when the Arena lights up."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((ep) => {
              const a = findCharacter(ep.a);
              const b = findCharacter(ep.b);
              if (!a || !b) return null;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => openEpisode(ep.id)}
                  className="overflow-hidden border border-line bg-panel text-left transition-colors hover:border-[rgba(60,60,250,0.35)]"
                >
                  <div
                    className="relative aspect-[16/7]"
                    style={{
                      background: `linear-gradient(120deg, ${a.accent}, ${b.accent})`,
                    }}
                  >
                    <div className="absolute inset-0 flex items-center justify-between px-6">
                      <CharacterLogo character={a} size={56} />
                      <span className="text-[13px] tracking-[0.2em] text-white/90">
                        VS
                      </span>
                      <CharacterLogo character={b} size={56} />
                    </div>
                    <span className="absolute top-3 left-3 border border-white/20 bg-black/45 px-2.5 py-1 text-[10px] tracking-[0.1em] text-white uppercase">
                      {clashKindLabel(ep.kind)}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="text-[16px] font-medium">{ep.title}</div>
                    <div className="mt-1 text-[12.5px] text-dim">
                      {a.name} × {b.name} · {roomLabel(ep.where)}
                    </div>
                    <p className="mt-2 mb-0 line-clamp-2 text-[13px] text-[var(--dim)]">
                      {ep.narrative ?? ep.reason ?? ep.rivalry}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
