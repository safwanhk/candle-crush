"use client";

import Link from "next/link";
import { FloorHero } from "@/components/building/FloorHero";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";

export default function RooftopFloorPage() {
  const { couples, episodes, findCharacter, openCharacter, openEpisode, world } =
    useWorld();
  const floor = getFloor("rooftop")!;
  const alumni = couples.filter((c) => c.status === "left_together");
  const highlights = episodes.slice(0, 3);

  return (
    <div className="page-shell">
      <div className="page-max grid gap-6">
        <FloorHero floor={floor} />

        <section className="rounded-[18px] border border-line bg-panel p-5">
          <h2 className="m-0 font-mono text-[11px] tracking-[0.12em] text-faint uppercase">
            Season highlights
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {highlights.map((ep) => {
              const a = findCharacter(ep.a);
              const b = findCharacter(ep.b);
              if (!a || !b) return null;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => openEpisode(ep.id)}
                  className="rounded-[14px] border border-line2 bg-[#100e0c] p-4 text-left hover:border-faint"
                >
                  <div className="flex items-center gap-2">
                    <CharacterLogo character={a} size={32} />
                    <span className="text-accent">×</span>
                    <CharacterLogo character={b} size={32} />
                  </div>
                  <div className="mt-3 text-[15px] font-medium">{ep.title}</div>
                  <p className="mt-1 mb-0 text-[12.5px] text-dim">
                    {ep.rivalry ?? ep.narrative}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-[18px] border border-line bg-panel p-5">
          <h2 className="m-0 font-mono text-[11px] tracking-[0.12em] text-faint uppercase">
            Reunion circle
          </h2>
          {alumni.length === 0 ? (
            <p className="mt-4 text-dim">
              No alumni reunions yet.{" "}
              <Link href="/couples" className="text-accent">
                Watch alliances
              </Link>
            </p>
          ) : (
            <div className="mt-4 grid gap-3">
              {alumni.map((r) => {
                const a = findCharacter(r.a);
                const b = findCharacter(r.b);
                if (!a || !b) return null;
                return (
                  <div
                    key={`${r.a}-${r.b}`}
                    className="flex flex-wrap items-center gap-3 rounded-[14px] border border-line2 bg-[#100e0c] px-4 py-3"
                  >
                    <button type="button" onClick={() => openCharacter(a.id)}>
                      <CharacterLogo character={a} size={36} />
                    </button>
                    <button type="button" onClick={() => openCharacter(b.id)}>
                      <CharacterLogo character={b} size={36} />
                    </button>
                    <div className="min-w-0">
                      <div className="font-medium">
                        {a.name} & {b.name}
                      </div>
                      <div className="text-[12px] text-dim">
                        Left together {r.leftAt ?? "—"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-center font-mono text-[11px] text-faint">
          {world.site.mockBadge}
        </p>
      </div>
    </div>
  );
}
