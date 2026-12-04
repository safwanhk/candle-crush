"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";
import { getCharacter } from "@/data/characters";
import { ROOM_LABEL } from "@/data/rooms";

export default function DatesPage() {
  const { episodes, openEpisode } = useWorld();

  return (
    <div className="h-full overflow-y-auto px-8 pt-10 pb-20 max-[980px]:px-4">
      <PageHeader
        title="Date scenes"
        blurb="Some dates get staged as episodes. Every line is from the mock date — pure entertainment."
      />
      <div className="mx-auto mb-6 grid max-w-[1180px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
        {episodes.map((ep) => {
          const a = getCharacter(ep.a);
          const b = getCharacter(ep.b);
          if (!a || !b) return null;
          return (
            <button
              key={ep.id}
              type="button"
              onClick={() => openEpisode(ep.id)}
              className="group relative overflow-hidden rounded-[14px] border border-line bg-panel text-left"
            >
              <div
                className="relative aspect-video opacity-90 transition-opacity duration-200 group-hover:opacity-100"
                style={{
                  background: `linear-gradient(135deg, ${a.accent}, ${b.accent})`,
                }}
              >
                <span className="absolute top-1/2 left-1/2 grid h-[46px] w-[46px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/35 bg-black/60">
                  <span className="ml-0.5 border-y-[7px] border-l-[12px] border-y-transparent border-l-white" />
                </span>
                <span className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/75 to-transparent px-3 pt-[18px] pb-2 text-[12.5px] text-white">
                  {a.name} × {b.name} · {ROOM_LABEL[ep.where]}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
