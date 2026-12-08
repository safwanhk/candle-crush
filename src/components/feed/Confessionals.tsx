"use client";

import { Avatar } from "@/components/characters/Avatar";
import {
  CandleGlyph,
  candleFromChange,
} from "@/components/ui/CandleGlyph";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { FeedKind, LiveDate } from "@/lib/types";

const FILTERS_VILLA: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "dates", label: "Clash" },
  { id: "couples", label: "Allies" },
];

const FILTERS_AFTER: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "life", label: "Life" },
  { id: "couples", label: "Couples" },
];

function episodeIdForLiveDate(
  d: LiveDate,
  episodes: { id: string; a: string; b: string }[],
): string | null {
  const match = episodes.find(
    (ep) =>
      (ep.a === d.a && ep.b === d.b) || (ep.a === d.b && ep.b === d.a),
  );
  return match?.id ?? episodes[0]?.id ?? null;
}

export function Confessionals() {
  const {
    feed,
    feedFilter,
    setFeedFilter,
    zone,
    liveDates,
    openCharacter,
    openEpisode,
    episodes,
    findCharacter,
    roomLabel,
  } = useWorld();

  const filters = zone === "afterglow" ? FILTERS_AFTER : FILTERS_VILLA;

  const allowedIds = new Set(filters.map((f) => f.id));
  const activeFilter = allowedIds.has(feedFilter) ? feedFilter : "all";

  const filtered = feed.filter((e) => {
    if (activeFilter === "all") {
      return zone === "afterglow" ? true : e.kind !== "life";
    }
    if (activeFilter === "dates" || activeFilter === "clash")
      return e.kind === "dates" || e.kind === "clash" || e.kind === "system";
    return e.kind === activeFilter;
  });

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-[var(--line)] bg-[var(--bg)] max-[980px]:h-[42vh] max-[980px]:border-l-0 max-[980px]:border-t">
      <div className="border-b border-[var(--line)] px-4 pt-4 pb-3">
        <p className="mb-2 text-[12px] text-[var(--faint)]">
          {zone === "afterglow" ? "Happening now" : "In a clash"}
        </p>
        {liveDates.length === 0 ? (
          <p className="text-[13px] leading-relaxed text-[var(--dim)]">
            Nobody is clashing right now. Check back when the Arena lights up.
          </p>
        ) : (
          liveDates.map((d) => {
            const a = findCharacter(d.a);
            const b = findCharacter(d.b);
            const epId = episodeIdForLiveDate(d, episodes);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  if (epId) openEpisode(epId);
                }}
                className="mb-2 w-full text-left"
              >
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="font-medium text-[var(--text)]">
                    {a?.name} × {b?.name}
                  </span>
                  <span className="text-[var(--faint)]">
                    {roomLabel(d.where)}
                  </span>
                </div>
                <p className="mt-1.5 font-serif text-[14px] leading-relaxed text-[var(--dim)]">
                  {d.latestLine}
                </p>
                <div className="cc-live-bar mt-3 max-w-[140px]">
                  <i style={{ width: `${d.progress * 100}%` }} />
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="sticky top-0 z-[1] flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg)] px-4 py-3">
          <h2 className="text-[13px] font-medium tracking-[-0.01em] text-[var(--text)]">
            Confessionals
          </h2>
          <div
            className="flex gap-3 overflow-x-auto"
            role="tablist"
            aria-label="Feed filter"
          >
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.id}
                onClick={() => setFeedFilter(f.id)}
                className={`shrink-0 text-[12px] transition-colors ${
                  activeFilter === f.id
                    ? "font-medium text-[var(--text)]"
                    : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-4 text-[13px] leading-relaxed text-[var(--faint)]">
              Nothing in this filter yet. Switch tabs or wait for a new take.
            </p>
          ) : (
            filtered.map((ev) => {
              const from = findCharacter(ev.from);
              const to = ev.to ? findCharacter(ev.to) : null;
              if (!from) return null;
              const snap = MOCK_MARKET[from.id];
              const vibe = readPersonality(snap, {
                asOf: MARKET_AS_OF,
                source: "mock",
                characterId: from.id,
                characterName: from.name,
              });
              const candle = candleFromChange(snap?.change24h ?? 0);
              const isThought = ev.kind === "thoughts";

              return (
                <article
                  key={ev.id}
                  className="flex gap-3 border-b border-[var(--line)] px-4 py-4"
                >
                  <button
                    type="button"
                    onClick={() => openCharacter(from.id)}
                    aria-label={`Open ${from.name}`}
                    className="mt-0.5 shrink-0"
                  >
                    <Avatar character={from} size={30} showMood={false} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <button
                        type="button"
                        className="text-[13px] font-medium text-[var(--text)]"
                        onClick={() => openCharacter(from.id)}
                      >
                        {from.name}
                      </button>
                      {to && (
                        <>
                          <span className="text-[12px] text-[var(--faint)]">
                            with
                          </span>
                          <button
                            type="button"
                            className="text-[13px] font-medium text-[var(--text)]"
                            onClick={() => openCharacter(to.id)}
                          >
                            {to.name}
                          </button>
                        </>
                      )}
                      <CandleGlyph
                        direction={candle.direction}
                        intensity={candle.intensity}
                        size={12}
                        title={`Mood · mock ${snap?.change24h?.toFixed(1) ?? "—"}%`}
                      />
                      <span className="ml-auto text-[11px] tabular-nums text-[var(--faint)]">
                        {ev.at}
                      </span>
                    </div>

                    {isThought ? (
                      <p className="mt-1.5 max-w-[38ch] font-serif text-[14px] leading-relaxed text-[var(--dim)] italic">
                        {ev.text}
                      </p>
                    ) : (
                      <p className="mt-1.5 max-w-[40ch] font-serif text-[14px] leading-relaxed text-[var(--text)]">
                        {ev.text}
                      </p>
                    )}

                    {ev.where ? (
                      <p className="mt-1.5 text-[11px] text-[var(--faint)]">
                        {ev.where}
                      </p>
                    ) : null}

                    <span className="sr-only">{vibe.feelingLabel}</span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
