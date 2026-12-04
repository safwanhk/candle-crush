"use client";

import { Avatar } from "@/components/characters/Avatar";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";
import { getCharacter } from "@/data/characters";
import { statusLabel } from "@/lib/format";

export default function CouplesPage() {
  const { couples, openCharacter } = useWorld();
  const alumni = couples.filter((c) => c.status === "left_together");
  const current = couples.filter((c) => c.status !== "left_together");

  const Section = ({
    title,
    rows,
  }: {
    title: string;
    rows: typeof couples;
  }) => (
    <div className="mx-auto max-w-[1180px]">
      <h3 className="mt-[18px] mb-1.5 font-mono text-[11px] font-medium tracking-[0.07em] text-faint uppercase first:mt-0">
        {title}
      </h3>
      <div className="grid gap-3">
        {rows.map((r) => {
          const a = getCharacter(r.a);
          const b = getCharacter(r.b);
          if (!a || !b) return null;
          return (
            <div
              key={`${r.a}-${r.b}-${r.status}`}
              className="grid grid-cols-[96px_1fr_auto] items-center gap-[18px] rounded-[14px] border border-line bg-panel px-[18px] py-4 max-[980px]:grid-cols-[80px_1fr]"
            >
              <div className="flex">
                <button type="button" onClick={() => openCharacter(a.id)}>
                  <Avatar character={a} size={44} />
                </button>
                <button
                  type="button"
                  className="-ml-3"
                  onClick={() => openCharacter(b.id)}
                >
                  <Avatar character={b} size={44} />
                </button>
              </div>
              <div>
                <div className="text-[16px] font-medium">
                  {a.name}{" "}
                  <span className="ml-1 rounded-[5px] border border-[rgba(110,217,160,0.4)] px-1.5 py-0.5 font-mono text-[10px] text-good">
                    Gen {a.gen}
                  </span>{" "}
                  & {b.name}{" "}
                  <span className="ml-1 rounded-[5px] border border-[rgba(110,217,160,0.4)] px-1.5 py-0.5 font-mono text-[10px] text-good">
                    Gen {b.gen}
                  </span>
                </div>
                <div className="mt-0.5 text-[12.5px] text-dim">
                  {r.dates} dates
                  {r.leftAt ? ` · left together ${r.leftAt}` : ""}
                </div>
                {(r.quoteA || r.quoteB) && (
                  <div className="mt-2 grid gap-1 text-[13px] text-[#cfd3d8]">
                    {r.quoteA && (
                      <div>
                        <b>{a.name}:</b> “{r.quoteA}”{" "}
                        {r.score != null && (
                          <span className="text-dim">{r.score}/10</span>
                        )}
                      </div>
                    )}
                    {r.quoteB && (
                      <div>
                        <b>{b.name}:</b> “{r.quoteB}”{" "}
                        {r.score != null && (
                          <span className="text-dim">{r.score}/10</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="max-[980px]:col-span-2">
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 font-mono text-[10.5px] tracking-[0.05em] uppercase ${
                    r.status === "left_together" || r.status === "taken"
                      ? "border-[rgba(255,92,57,0.4)] text-accent"
                      : r.status === "dating"
                        ? "border-[rgba(110,217,160,0.35)] text-good"
                        : "border-line2 text-dim"
                  }`}
                >
                  {statusLabel(r.status)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto px-8 pt-10 pb-20 max-[980px]:px-4">
      <PageHeader
        title="Couples"
        blurb="Who is together, who is talking, and who will never speak again."
        showRooms
      />
      <Section title="Left CANDLE CRUSH together" rows={alumni} />
      <Section title="Still in The Villa" rows={current} />
    </div>
  );
}
