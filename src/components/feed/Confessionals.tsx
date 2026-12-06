"use client";

import { Avatar } from "@/components/characters/Avatar";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { FeedKind, LiveDate } from "@/lib/types";

const FILTERS_VILLA: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "dates", label: "Clash" },
  { id: "couples", label: "Allies" },
  { id: "thoughts", label: "Thoughts" },
];

const FILTERS_AFTER: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "life", label: "Life" },
  { id: "couples", label: "Couples" },
  { id: "thoughts", label: "Thoughts" },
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
    <aside className="flex h-full min-h-0 flex-col bg-bg max-[980px]:h-[70vh]">
      <div className="flex flex-col border-b border-line">
        <div className="mono flex items-center justify-between gap-2.5 px-4 py-3 text-[11.5px] tracking-[0.06em] text-dim uppercase">
          <span>
            {zone === "afterglow" ? "Happening now" : "In a clash now"}
          </span>
          <span>{liveDates.length}</span>
        </div>
        <div className="px-3 pb-3">
          {liveDates.length === 0 ? (
            <p className="px-1.5 pb-1.5 text-[13px] text-faint">
              Nobody is clashing right now. The Arena will light up soon.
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
                  className="mb-2 w-full rounded-[10px] border border-line bg-panel px-3 py-2.5 text-left transition-colors duration-150 hover:border-line2"
                >
                  <div className="flex items-center gap-2 text-[13px] font-medium">
                    {a?.name}{" "}
                    <span className="text-accent">×</span> {b?.name}
                    <span className="ml-auto text-[12px] text-dim">
                      {roomLabel(d.where)}
                    </span>
                  </div>
                  <div className="mt-1 line-clamp-2 text-[12.5px] text-dim">
                    {d.latestLine}
                  </div>
                  <div className="mt-2 h-0.5 overflow-hidden rounded-sm bg-line">
                    <i
                      className="block h-full bg-accent transition-[width] duration-400"
                      style={{ width: `${d.progress * 100}%` }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mono flex items-center justify-between gap-2.5 px-4 py-3 text-[11.5px] tracking-[0.06em] text-dim uppercase">
          <span>Confessionals</span>
          <div className="flex gap-0.5" role="tablist" aria-label="Feed filter">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.id}
                onClick={() => setFeedFilter(f.id)}
                className={`rounded-md px-[7px] py-1 font-mono text-[10.5px] tracking-[0.05em] uppercase transition-colors duration-150 ${
                  activeFilter === f.id
                    ? "bg-text text-[#0b0908]"
                    : "text-faint hover:text-dim"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-4 text-faint">Nothing in this filter yet.</p>
          ) : (
            filtered.map((ev) => {
              const from = findCharacter(ev.from);
              const to = ev.to ? findCharacter(ev.to) : null;
              if (!from) return null;
              const vibe = readPersonality(MOCK_MARKET[from.id], {
                asOf: MARKET_AS_OF,
                source: "mock",
                characterId: from.id,
                characterName: from.name,
              });
              const chip =
                ev.kind === "thoughts"
                  ? "think"
                  : ev.kind === "dates" || ev.kind === "couples"
                    ? "hot"
                    : ev.kind === "life"
                      ? "gold"
                      : "";
              return (
                <div
                  key={ev.id}
                  className="anim-in flex gap-[11px] border-t border-line px-4 py-[11px] text-[13px]"
                >
                  <button
                    type="button"
                    onClick={() => openCharacter(from.id)}
                    aria-label={`Open ${from.name}`}
                  >
                    <Avatar character={from} size={34} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className="font-semibold"
                        style={{ color: from.color }}
                        onClick={() => openCharacter(from.id)}
                      >
                        {from.name}
                      </button>
                      {to && (
                        <>
                          <span className="text-faint">→</span>
                          <button
                            type="button"
                            className="font-semibold"
                            style={{ color: to.color }}
                            onClick={() => openCharacter(to.id)}
                          >
                            {to.name}
                          </button>
                        </>
                      )}
                      <span
                        className="rounded-[5px] border px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.05em] uppercase"
                        style={{
                          color: vibe.feelingColor,
                          borderColor: `${vibe.feelingColor}55`,
                          background: `${vibe.feelingColor}14`,
                        }}
                        title={`Chart mood · mock ${MOCK_MARKET[from.id]?.change24h?.toFixed(1) ?? "—"}%`}
                      >
                        {vibe.emoji} {vibe.feelingLabel}
                      </span>
                      <span
                        className={`rounded-[5px] border border-line2 bg-panel2 px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.05em] text-dim uppercase ${
                          chip === "hot"
                            ? "border-[rgba(255,92,57,0.4)] bg-[rgba(255,92,57,0.08)] text-accent"
                            : chip === "think"
                              ? "text-faint"
                              : chip === "gold"
                                ? "border-[rgba(240,180,90,0.45)] bg-[rgba(240,180,90,0.08)] text-gold"
                                : ""
                        }`}
                      >
                        {ev.kind === "thoughts"
                          ? "thinks"
                          : ev.kind === "talk"
                            ? "says"
                            : ev.kind}
                      </span>
                      <span className="ml-auto font-mono text-[11px] text-faint">
                        {ev.at}
                      </span>
                    </div>
                    <p
                      className={`mt-1 leading-snug ${
                        ev.kind === "thoughts" ? "text-dim italic" : ""
                      }`}
                    >
                      {ev.text}
                    </p>
                    {ev.where && (
                      <span className="mt-1 inline-block text-[11px] text-faint">
                        @ {ev.where}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
