"use client";

import Link from "next/link";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import { statusLabel } from "@/lib/format";

export default function CharactersPage() {
  const { zoneCharacters, zone, openCharacter, world } = useWorld();
  const list = zoneCharacters;

  return (
    <div className="page-shell">
      <PageHeader
        title="Characters"
        blurb="Every meme coin becomes a fictional legend — logo, archetype, personality, and storyline."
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
        <div className="page-max grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3.5">
          {list.map((c) => {
            const reading = readPersonality(MOCK_MARKET[c.id], {
              asOf: MARKET_AS_OF,
              source: "mock",
              characterId: c.id,
              characterName: c.name,
            });
            const change = MOCK_MARKET[c.id]?.change24h;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="overflow-hidden rounded-[14px] border border-line bg-panel text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-line2"
              >
                <div
                  className="relative grid aspect-[4/4.2] place-items-center"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${reading.feelingColor}33, transparent 55%), #100e0c`,
                  }}
                >
                  <span className="absolute top-3 right-3 rounded-full border border-line2 bg-black/75 px-2 py-1 font-mono text-[10px] tracking-[0.05em] text-dim uppercase">
                    {statusLabel(c.status)}
                  </span>
                  <CharacterLogo character={c} size={112} rounded="full" />
                  <span
                    className="absolute bottom-3 left-3 rounded-full border bg-black/70 px-2 py-1 font-mono text-[10px] uppercase backdrop-blur-sm"
                    style={{
                      color: reading.feelingColor,
                      borderColor: `${reading.feelingColor}66`,
                    }}
                  >
                    {reading.emoji} {reading.feelingLabel}
                    {typeof change === "number"
                      ? ` · ${change >= 0 ? "+" : ""}${change.toFixed(1)}%`
                      : ""}
                  </span>
                </div>
                <div className="px-3.5 pt-3 pb-3.5">
                  <div className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.01em]">
                    {c.name}
                    <span className="rounded-[5px] border border-[rgba(110,217,160,0.4)] px-1.5 py-0.5 font-mono text-[10px] text-good">
                      {c.ticker}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12px] text-gold">
                    {c.archetype}
                  </div>
                  <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-dim">
                    {reading.line}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {zone === "open-floor" && list.length > 0 ? (
        <p className="page-max mt-8 text-[13px] text-faint">
          Want in?{" "}
          <Link href="/enter" className="text-accent hover:underline">
            Enter the Villa
          </Link>
        </p>
      ) : null}
    </div>
  );
}
