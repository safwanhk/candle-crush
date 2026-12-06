"use client";

import Link from "next/link";
import { BuildingTower } from "@/components/building/BuildingTower";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { FloorRail } from "@/components/building/FloorRail";
import { FLOORS, getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";

export default function BuildingLobbyPage() {
  const { characters, episodes, liveDates, world, openCharacter, openEpisode } =
    useWorld();
  const floor = getFloor("lobby")!;
  const featured = characters.slice(0, 6);
  const featuredClash = episodes[0];
  const announcement = world.news[0];

  return (
    <div className="page-shell">
      <div className="page-max grid gap-6">
        <header className="grid gap-3">
          <div className="font-mono text-[11px] tracking-[0.16em] text-faint uppercase">
            Floor {floor.index} · {floor.purpose}
          </div>
          <h1 className="m-0 text-[34px] font-semibold tracking-[-0.035em] sm:text-[42px]">
            Explore the building
          </h1>
          <p className="m-0 max-w-[58ch] text-[15px] text-dim">
            An architectural walkthrough of the Candle Crush tower. Pick a floor
            — the camera zooms in, then you enter that experience.
          </p>
          <FloorRail />
        </header>

        <BuildingTower />

        <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="grid gap-4">
            {featuredClash ? (
              <button
                type="button"
                onClick={() => openEpisode(featuredClash.id)}
                className="rounded-[18px] border border-[rgba(255,92,138,0.35)] bg-[linear-gradient(160deg,rgba(255,92,138,0.12),rgba(16,14,12,0.95))] p-5 text-left"
              >
                <div className="font-mono text-[10px] tracking-[0.14em] text-[#ff5c8a] uppercase">
                  Current episode · Coin Clash
                </div>
                <div className="mt-2 text-[18px] font-medium">
                  {featuredClash.title}
                </div>
                <p className="mt-2 mb-0 text-[13px] text-dim">
                  {featuredClash.narrative ?? featuredClash.rivalry}
                </p>
                {liveDates[0] ? (
                  <div className="mt-3 font-mono text-[11px] text-faint">
                    Live now · {Math.round(liveDates[0].progress * 100)}% through
                  </div>
                ) : null}
              </button>
            ) : null}

            {announcement ? (
              <article className="rounded-[18px] border border-line bg-panel p-5">
                <div className="font-mono text-[10px] tracking-[0.12em] text-gold uppercase">
                  {announcement.tag} · {announcement.at}
                </div>
                <h3 className="mt-2 mb-0 text-[16px] font-medium">
                  {announcement.headline}
                </h3>
                <p className="mt-2 mb-0 text-[13px] text-dim">
                  {announcement.blurb}
                </p>
              </article>
            ) : null}
          </div>

          <div className="rounded-[18px] border border-line bg-panel p-5">
            <h2 className="m-0 font-mono text-[11px] tracking-[0.12em] text-faint uppercase">
              Floor index
            </h2>
            <div className="mt-4 grid gap-2">
              {FLOORS.map((f) => (
                <Link
                  key={f.id}
                  href={f.href}
                  className="flex items-center gap-3 rounded-[12px] border border-line2 bg-[#100e0c] px-3 py-3 transition-colors hover:border-faint"
                >
                  <span
                    className="grid h-9 w-9 place-items-center rounded-[9px] font-mono text-[12px] font-medium"
                    style={{
                      background: `${f.accent}22`,
                      color: f.accent,
                    }}
                  >
                    {f.index}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium">
                      {f.name}
                    </span>
                    <span className="block truncate text-[12px] text-dim">
                      {f.purpose}
                    </span>
                  </span>
                  <span className="text-faint" aria-hidden>
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[18px] border border-line bg-panel p-5">
          <div className="flex items-end justify-between gap-3">
            <h2 className="m-0 font-mono text-[11px] tracking-[0.12em] text-faint uppercase">
              Featured cast
            </h2>
            <Link href="/characters" className="text-[12px] text-accent">
              All characters →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {featured.map((c) => {
              const reading = readPersonality(MOCK_MARKET[c.id], {
                asOf: MARKET_AS_OF,
                source: "mock",
              });
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCharacter(c.id)}
                  className="rounded-[14px] border border-line2 bg-[#100e0c] p-3 text-left transition-colors hover:border-faint"
                >
                  <CharacterLogo character={c} size={44} rounded="full" />
                  <div className="mt-2 text-[14px] font-medium">{c.name}</div>
                  <div className="font-mono text-[10px] text-faint uppercase">
                    {c.ticker}
                  </div>
                  <div className="mt-2 text-[11px]" style={{ color: c.color }}>
                    {reading.behavior}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
