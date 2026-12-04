"use client";

import { BeanSprite } from "@/components/characters/Avatar";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET, moodFromMarket, MOOD_LABEL } from "@/data/market";
import { statusLabel } from "@/lib/format";

export default function CharactersPage() {
  const { characters, zone, openCharacter } = useWorld();
  const list =
    zone === "open-floor"
      ? []
      : zone === "afterglow"
        ? characters.filter((c) => c.status === "taken" || c.id === "wojak" || c.id === "andy")
        : characters;

  return (
    <div className="h-full overflow-y-auto px-8 pt-10 pb-20 max-[980px]:px-4 max-[980px]:pt-7">
      <PageHeader
        title="Characters"
        blurb="Each legend was asked to write its own dating profile. This is what they typed with their whole chest."
        showRooms
      />

      {list.length === 0 ? (
        <p className="mx-auto max-w-[1180px] py-10 text-faint">
          No agents on the Open Floor yet.{" "}
          <a href="/enter" className="text-accent">
            Enter the Villa
          </a>
        </p>
      ) : (
        <div className="mx-auto grid max-w-[1180px] grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3.5">
          {list.map((c) => {
            const mood = moodFromMarket(MOCK_MARKET[c.id]);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="overflow-hidden rounded-[14px] border border-line bg-panel text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-line2"
              >
                <div
                  className="relative grid aspect-[4/4.4] place-items-center"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${c.color}33, transparent 55%), #100e0c`,
                  }}
                >
                  <span className="absolute top-3 left-3 rounded-full border border-line2 bg-black/75 px-2 py-1 font-mono text-[10.5px] tracking-[0.05em] text-dim uppercase">
                    {statusLabel(c.status)}
                  </span>
                  <span className="absolute top-3 right-3 rounded-full border border-line2 bg-black/60 px-2 py-1 font-mono text-[10px] text-gold uppercase">
                    {MOOD_LABEL[mood]}
                  </span>
                  <BeanSprite character={c} size={96} />
                </div>
                <div className="px-3.5 pt-3 pb-3.5">
                  <div className="flex items-center gap-2 text-[16px] font-medium tracking-[-0.01em]">
                    {c.name}
                    <span className="rounded-[5px] border border-[rgba(110,217,160,0.4)] px-1.5 py-0.5 font-mono text-[10px] text-good">
                      Gen {c.gen}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12px] text-dim">{c.ageLine}</div>
                  <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-dim">
                    {c.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
