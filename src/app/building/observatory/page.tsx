"use client";

import { FloorHero } from "@/components/building/FloorHero";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";

export default function ObservatoryFloorPage() {
  const { characters, openCharacter } = useWorld();
  const floor = getFloor("observatory")!;

  return (
    <div className="page-shell">
      <div className="page-max grid gap-6">
        <FloorHero floor={floor} />
        <p className="m-0 rounded-[14px] border border-line2 bg-panel px-4 py-3 text-[13px] text-dim">
          Personality readings are mapped from{" "}
          <span className="text-gold">MOCK</span> market snapshots for
          entertainment only — not advice, not predictions. Tape as of{" "}
          <span className="font-mono text-faint">
            {new Date(MARKET_AS_OF).toUTCString()}
          </span>
          .
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {characters.map((c) => {
            const snap = MOCK_MARKET[c.id];
            const reading = readPersonality(snap, {
              asOf: MARKET_AS_OF,
              source: "mock",
            });
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="rounded-[16px] border border-line bg-panel p-4 text-left transition-colors hover:border-line2"
              >
                <div className="flex items-center gap-3">
                  <CharacterLogo character={c} size={48} />
                  <div>
                    <div className="text-[16px] font-medium">{c.name}</div>
                    <div className="font-mono text-[11px] text-faint">
                      {c.ticker} · {c.archetype}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <span style={{ color: c.color }} className="text-[15px] font-medium">
                    {reading.behavior}
                  </span>
                  <span className="font-mono text-[11px] text-dim">
                    {reading.intensity}/100
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <i
                    className="block h-full rounded-full"
                    style={{
                      width: `${reading.intensity}%`,
                      background: c.color,
                    }}
                  />
                </div>
                <p className="mt-3 mb-0 text-[13px] text-dim">{reading.blurb}</p>
                <ul className="mt-3 mb-0 list-none space-y-1 p-0">
                  {reading.drivers.map((d) => (
                    <li
                      key={d}
                      className="font-mono text-[10px] tracking-[0.04em] text-faint"
                    >
                      · {d}
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
