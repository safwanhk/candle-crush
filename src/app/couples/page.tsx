"use client";

import { Avatar } from "@/components/characters/Avatar";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";
import { statusLabel } from "@/lib/format";
import type { Character, RelationEdge } from "@/lib/types";

function CouplesSection({
  title,
  sectionRows,
  openCharacter,
  findCharacter,
}: {
  title: string;
  sectionRows: RelationEdge[];
  openCharacter: (id: string) => void;
  findCharacter: (id: string) => Character | undefined;
}) {
  if (sectionRows.length === 0) return null;
  return (
    <div className="page-max">
      <h2 className="mt-[18px] mb-1.5 text-[14px] font-bold text-[var(--dim)] first:mt-0">
        {title}
      </h2>
      <div className="grid gap-3">
        {sectionRows.map((r) => {
          const a = findCharacter(r.a);
          const b = findCharacter(r.b);
          if (!a || !b) return null;
          return (
            <div
              key={`${r.a}-${r.b}-${r.status}`}
              className="grid grid-cols-[96px_1fr_auto] items-center gap-[18px] rounded-[var(--radius-panel)] border-2 border-[var(--ink)] bg-[var(--panel)] px-[18px] py-4 shadow-[var(--shadow-hard)] max-[980px]:grid-cols-[80px_1fr]"
            >
              <div className="flex">
                <button
                  type="button"
                  onClick={() => openCharacter(a.id)}
                  aria-label={a.name}
                >
                  <Avatar character={a} size={44} />
                </button>
                <button
                  type="button"
                  className="-ml-3"
                  onClick={() => openCharacter(b.id)}
                  aria-label={b.name}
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
                  <div className="mt-2 grid gap-1 font-hand text-[13px] text-[#cfd3d8]">
                    {r.quoteA && (
                      <div>
                        <b className="font-sans">{a.name}:</b> “{r.quoteA}”{" "}
                        {r.score != null && (
                          <span className="font-sans text-dim">{r.score}/10</span>
                        )}
                      </div>
                    )}
                    {r.quoteB && (
                      <div>
                        <b className="font-sans">{b.name}:</b> “{r.quoteB}”{" "}
                        {r.score != null && (
                          <span className="font-sans text-dim">{r.score}/10</span>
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
                      ? "border-[rgba(60, 60, 250,0.4)] text-accent"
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
}

export default function CouplesPage() {
  const { couples, openCharacter, findCharacter, zone } = useWorld();

  const alumni = couples.filter((c) => c.status === "left_together");
  const current = couples.filter((c) => c.status !== "left_together");

  return (
    <div className="page-shell">
      <PageHeader
        title="Alliances"
        blurb="Who is allied, who is talking, and who will never share a season again."
        showRooms
      />
      {zone === "villa" ? (
        <>
          <CouplesSection
            title="Still in The Villa"
            sectionRows={current}
            openCharacter={openCharacter}
            findCharacter={findCharacter}
          />
          {current.length === 0 ? (
            <EmptyState
              title="No active alliances"
              body="When clashes harden into loyalty, they show up here."
            />
          ) : null}
        </>
      ) : zone === "afterglow" ? (
        <>
          <CouplesSection
            title="Left CASTORIA together"
            sectionRows={alumni}
            openCharacter={openCharacter}
            findCharacter={findCharacter}
          />
          {alumni.length === 0 ? (
            <EmptyState
              title="Afterglow is empty"
              body="Allies who leave together settle here."
            />
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Open Floor alliances"
          body="Open Floor agents form alliances after they move in."
          action={{ href: "/enter", label: "Enter the Villa" }}
        />
      )}
    </div>
  );
}
