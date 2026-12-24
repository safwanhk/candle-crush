"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { CAST_ART } from "@/components/home/castArt";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { EmptyState } from "@/components/ui/primitives";
import { SparklinePill } from "@/components/ui/SparklinePill";
import { PageHeader } from "@/components/shell/PageHeader";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";
import {
  MARKET_AS_OF,
  MOCK_MARKET,
  mockSparkline,
  readPersonality,
} from "@/data/market";
import { statusLabel } from "@/lib/format";
import { ProximityChat } from "@/components/chat/ProximityChat";

function CharacterQueryOpener() {
  const { openCharacter, world } = useWorld();
  const searchParams = useSearchParams();
  const openedRef = useRef<string | null>(null);

  useEffect(() => {
    const cId = searchParams?.get("c");
    if (!cId || openedRef.current === cId) return;
    const exists = world.characters.some((ch) => ch.id === cId);
    if (exists) {
      openedRef.current = cId;
      openCharacter(cId);
    }
  }, [searchParams, world.characters, openCharacter]);

  return null;
}

export default function CharactersPage() {
  const { zoneCharacters, zone, openCharacter, world } = useWorld();
  const talk = useTalkOptional();
  const list = zoneCharacters;

  return (
    <div className="page-shell relative">
      <Suspense fallback={null}>
        <CharacterQueryOpener />
      </Suspense>
      <PageHeader
        eyebrow="Cast · Identities"
        title="Characters"
        blurb="Tap any resident for their 3D preview, live mock chart, archetype, and confessional line."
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
        <div className="page-max grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-6 gap-y-8">
          {list.map((c) => {
            const snap = MOCK_MARKET[c.id];
            const reading = readPersonality(snap, {
              asOf: MARKET_AS_OF,
              source: "mock",
              characterId: c.id,
              characterName: c.name,
            });
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  openCharacter(c.id);
                  talk?.openTalk(c.id);
                }}
                className="group flex flex-col text-left transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[12px] border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_28%,rgba(60,60,250,0.16),transparent_62%),#0a0a12] transition-[border-color,box-shadow] duration-200 group-hover:border-[rgba(65,88,255,0.45)] group-hover:shadow-[0_16px_48px_rgba(60,60,250,0.22)]">
                  <span
                    className="pointer-events-none absolute top-3 left-3 h-3 w-3 rounded-[3px] border border-[rgba(65,88,255,0.35)] bg-[var(--castoria-blue)]/90 shadow-[0_0_12px_rgba(60,60,250,0.45)]"
                    aria-hidden
                  />
                  <div className="grid h-full place-items-center pb-2">
                    {CAST_ART[c.id] ? (
                      <Image
                        src={CAST_ART[c.id].src}
                        alt=""
                        width={CAST_ART[c.id].width}
                        height={CAST_ART[c.id].height}
                        unoptimized
                        draggable={false}
                        className="absolute inset-x-0 bottom-[6%] mx-auto h-[84%] w-auto max-w-none transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <CharacterLogo character={c} size={126} rounded="soft" />
                    )}
                  </div>
                  <span className="absolute top-2.5 right-2.5 rounded-[6px] border border-[rgba(60,60,250,0.24)] bg-black/65 px-2 py-0.5 text-[9px] font-medium tracking-[0.1em] text-[var(--dim)] uppercase">
                    {statusLabel(c.status)}
                  </span>
                </div>

                <div className="mt-2.5 w-full">
                  <SparklinePill
                    id={c.id}
                    name={c.name}
                    ticker={c.ticker}
                    price={snap?.price ?? 0}
                    changePct={snap?.change24h ?? 0}
                    points={mockSparkline(c.id, snap)}
                    density="card"
                    avatar={
                      <CharacterLogo character={c} size={34} rounded="full" />
                    }
                  />
                </div>

                <div className="mt-2 px-1">
                  {c.archetype ? (
                    <div className="text-[12px] font-medium text-[var(--dim)]">
                      {c.archetype}
                    </div>
                  ) : null}
                  <p className="mt-1 line-clamp-2 font-serif text-[13px] leading-relaxed text-[var(--faint)]">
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
            Pitch a legend
          </Link>
        </p>
      ) : null}

      <ProximityChat />
    </div>
  );
}
