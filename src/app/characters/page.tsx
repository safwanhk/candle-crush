"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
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
import {
  hasCharacterGlb,
  probeCharacterGlbs,
} from "@/utils/characterAssets";
import { prefersCharacter3D } from "@/config/characters3d";

export default function CharactersPage() {
  const { zoneCharacters, zone, openCharacter, world } = useWorld();
  const talk = useTalkOptional();
  const list = zoneCharacters;
  const [glbReady, setGlbReady] = useState(false);

  useEffect(() => {
    let alive = true;
    probeCharacterGlbs().then(() => {
      if (alive) setGlbReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page-shell relative">
      <PageHeader
        eyebrow="Cast · Identities"
        title="Characters"
        blurb="Premium vinyl cast — tap a resident for the full 3D preview, archetype, and confessional line."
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
        <div className="page-max grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-6 gap-y-9">
          {list.map((c) => {
            const reading = readPersonality(MOCK_MARKET[c.id], {
              asOf: MARKET_AS_OF,
              source: "mock",
              characterId: c.id,
              characterName: c.name,
            });
            const change = MOCK_MARKET[c.id]?.change24h;
            const candle = candleFromChange(change ?? 0);
            const is3d =
              glbReady &&
              hasCharacterGlb(c.id) &&
              (prefersCharacter3D(c.id) ||
                c.id === "doge" ||
                c.id === "pepe" ||
                c.id === "wojak");
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  openCharacter(c.id);
                  talk?.openTalk(c.id);
                }}
                className="group text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <div
                  className={`relative mx-auto aspect-square w-[86%] overflow-hidden rounded-[6px] border transition-[border-color,box-shadow,transform] duration-200 group-hover:shadow-[0_16px_48px_rgba(60,60,250,0.22)] ${
                    is3d
                      ? "border-[rgba(65,88,255,0.42)] bg-[radial-gradient(ellipse_at_50%_22%,rgba(60,60,250,0.28),transparent_58%),linear-gradient(180deg,#0e0e18,#06060c)] group-hover:border-[rgba(96,112,255,0.65)]"
                      : "border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_28%,rgba(60,60,250,0.14),transparent_62%),#0a0a12] group-hover:border-[rgba(65,88,255,0.38)]"
                  }`}
                >
                  <span
                    className="pointer-events-none absolute top-3 left-3 h-3 w-3 rounded-[3px] border border-[rgba(65,88,255,0.35)] bg-[var(--castoria-blue)]/90 shadow-[0_0_12px_rgba(60,60,250,0.45)]"
                    aria-hidden
                  />
                  <div className="grid h-full place-items-center pb-2">
                    <CharacterLogo character={c} size={118} rounded="soft" />
                  </div>
                  {is3d ? (
                    <span className="absolute top-2.5 right-2.5 rounded-[6px] border border-[rgba(60,60,250,0.55)] bg-black/75 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-[#8b93ff] uppercase">
                      Hero GLB
                    </span>
                  ) : (
                    <span className="absolute top-2.5 right-2.5 rounded-[6px] border border-[rgba(60,60,250,0.22)] bg-black/60 px-2 py-0.5 text-[9px] font-medium tracking-[0.1em] text-[var(--dim)] uppercase">
                      Vinyl toy
                    </span>
                  )}
                  <span className="absolute bottom-2 right-2 text-[9px] tracking-[0.06em] text-[var(--faint)] uppercase">
                    {statusLabel(c.status)}
                  </span>
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--bg)]/90 px-1.5 py-0.5">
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
