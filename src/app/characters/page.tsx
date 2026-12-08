"use client";

import Link from "next/link";
import { BeanSprite } from "@/components/characters/Avatar";
import {
  CandleGlyph,
  candleFromChange,
} from "@/components/ui/CandleGlyph";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import { statusLabel } from "@/lib/format";
import { ProximityChat } from "@/components/chat/ProximityChat";

export default function CharactersPage() {
  const { zoneCharacters, zone, openCharacter, world } = useWorld();
  const talk = useTalkOptional();
  const list = zoneCharacters;

  return (
    <div className="page-shell relative">
      <PageHeader
        title="Characters"
        blurb="Every meme coin becomes a fictional legend — face, archetype, and storyline."
        showRooms
      />

      {list.length === 0 ? (
        <EmptyState
          title={
            zone === "open-floor"
              ? world.site.emptyOpenFloor
              : zone === "afterglow"
                ? world.site.emptyAfterglow
                : "No residents here"
          }
          body="Pitch a community character when you’re ready."
          action={{ href: "/enter", label: world.site.navEnter }}
        />
      ) : (
        <div className="page-max grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-5 gap-y-8">
          {list.map((c) => {
            const reading = readPersonality(MOCK_MARKET[c.id], {
              asOf: MARKET_AS_OF,
              source: "mock",
              characterId: c.id,
              characterName: c.name,
            });
            const change = MOCK_MARKET[c.id]?.change24h;
            const candle = candleFromChange(change ?? 0);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  if (talk) talk.openTalk(c.id);
                  else openCharacter(c.id);
                }}
                className="group text-left transition-transform hover:-translate-y-1"
              >
                <div className="relative mx-auto grid aspect-square w-[78%] place-items-center">
                  <BeanSprite character={c} size={132} />
                  <span className="absolute top-0 right-0 text-[11px] text-[var(--faint)]">
                    {statusLabel(c.status)}
                  </span>
                  <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full bg-[var(--bg)]/90 px-1.5 py-0.5">
                    <CandleGlyph
                      direction={candle.direction}
                      intensity={candle.intensity}
                      size={12}
                      title={`Mood · mock ${typeof change === "number" ? `${change >= 0 ? "+" : ""}${change.toFixed(1)}%` : "—"}`}
                    />
                    <span className="text-[10px] tabular-nums text-[var(--dim)]">
                      {typeof change === "number"
                        ? `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`
                        : "—"}
                    </span>
                    <span className="sr-only">{reading.feelingLabel}</span>
                  </span>
                </div>
                <div className="mt-3 px-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                      {c.name}
                    </span>
                    <span className="text-[11px] font-medium tabular-nums text-[var(--accent)]">
                      {c.ticker}
                    </span>
                  </div>
                  {c.archetype ? (
                    <div className="mt-0.5 text-[12px] text-[var(--dim)]">
                      {c.archetype}
                    </div>
                  ) : null}
                  <p className="mt-1.5 line-clamp-2 font-serif text-[13px] leading-relaxed text-[var(--faint)]">
                    {reading.line}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {zone === "open-floor" && list.length > 0 ? (
        <p className="page-max mt-8 text-[13px] text-[var(--faint)]">
          Want in?{" "}
          <Link
            href="/enter"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Enter the Villa
          </Link>
        </p>
      ) : null}

      <ProximityChat />
    </div>
  );
}
