"use client";

import { FloorHero } from "@/components/building/FloorHero";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";

export default function ConfessionalFloorPage() {
  const { feed, findCharacter, openCharacter } = useWorld();
  const floor = getFloor("confessional")!;
  const cuts = feed.filter((e) =>
    ["thoughts", "talk", "system", "clash", "dates"].includes(e.kind),
  );

  return (
    <div className="page-shell">
      <div className="page-max grid gap-6">
        <FloorHero floor={floor} />
        <div className="grid gap-3">
          {cuts.length === 0 ? (
            <p className="text-dim">No confessionals yet.</p>
          ) : (
            cuts.slice(0, 24).map((ev) => {
              const from = findCharacter(ev.from);
              if (!from) return null;
              return (
                <article
                  key={ev.id}
                  className="flex gap-3 rounded-[16px] border border-line bg-panel p-4"
                >
                  <button type="button" onClick={() => openCharacter(from.id)}>
                    <CharacterLogo character={from} size={42} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="font-semibold"
                        style={{ color: from.color }}
                        onClick={() => openCharacter(from.id)}
                      >
                        {from.name}
                      </button>
                      <span className="rounded-[5px] border border-line2 px-1.5 py-0.5 font-mono text-[10px] text-dim uppercase">
                        {ev.kind === "dates" ? "clash" : ev.kind}
                      </span>
                      <span className="ml-auto font-mono text-[11px] text-faint">
                        {ev.at}
                      </span>
                    </div>
                    <p className="mt-1 mb-0 text-[14px] leading-snug">{ev.text}</p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
