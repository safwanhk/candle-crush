"use client";

import { ModalFrame } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";

export function DateModal() {
  const {
    selectedEpisode,
    closeEpisode,
    openCharacter,
    findCharacter,
    roomLabel,
  } = useWorld();

  if (!selectedEpisode) return null;
  const a = findCharacter(selectedEpisode.a);
  const b = findCharacter(selectedEpisode.b);
  if (!a || !b) return null;

  return (
    <ModalFrame
      open
      onClose={closeEpisode}
      labelledBy="date-modal-title"
      className="flex max-h-[min(720px,calc(100vh-40px))] w-[min(640px,100%)] flex-col overflow-hidden rounded-[18px] border border-line2 bg-panel"
    >
      <button
        type="button"
        className="absolute top-3 right-3 z-[2] grid h-8 w-8 place-items-center rounded-full border border-line2 bg-[rgba(10,10,10,0.7)] text-dim"
        aria-label="Close"
        onClick={closeEpisode}
      >
        ✕
      </button>
      <div className="border-b border-line px-6 py-5">
        <h2 id="date-modal-title" className="m-0 text-[20px] font-medium">
          <button
            type="button"
            className="hover:underline"
            style={{ color: a.color }}
            onClick={() => openCharacter(a.id)}
          >
            {a.name}
          </button>{" "}
          ×{" "}
          <button
            type="button"
            className="hover:underline"
            style={{ color: b.color }}
            onClick={() => openCharacter(b.id)}
          >
            {b.name}
          </button>
        </h2>
        <p className="text-dim">
          {roomLabel(selectedEpisode.where)} · {selectedEpisode.title}
        </p>
      </div>

      <div
        className="relative mx-4 mt-4 aspect-video overflow-hidden rounded-xl border border-line"
        style={{
          background: `linear-gradient(135deg, ${a.accent}55, ${b.accent}55), #12100e`,
        }}
      >
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div>
            <div className="mb-2 font-mono text-[11px] tracking-[0.08em] text-faint uppercase">
              Stylized date scene · mock episode
            </div>
            <div className="text-[18px] font-medium">
              {a.name} & {b.name}
            </div>
            <div className="mt-1 text-dim">
              No filmed assets — dialogue is the show
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        {selectedEpisode.lines.map((line, i) => {
          const who = findCharacter(line.who);
          const right = line.who === b.id;
          return (
            <div
              key={`${line.who}-${i}`}
              className={`max-w-[82%] rounded-2xl border border-line px-3.5 py-2.5 text-[14px] leading-[1.45] ${
                right ? "self-end bg-[#1d1d21]" : "self-start bg-panel2"
              }`}
            >
              <small
                className="mb-1 block font-mono text-[10px] uppercase"
                style={{ color: who?.color }}
              >
                {who?.name}
              </small>
              {line.text}
            </div>
          );
        })}
        <div className="mt-2 rounded-xl border border-line bg-panel2 px-4 py-3 text-[13px]">
          <b>{a.name}</b>{" "}
          {selectedEpisode.verdictA.again
            ? "wants to see them again"
            : "is not sure"}{" "}
          · {selectedEpisode.verdictA.score}/10 ·{" "}
          <span className="font-hand">
            “{selectedEpisode.verdictA.text}”
          </span>
        </div>
        <div className="mt-2 rounded-xl border border-line bg-panel2 px-4 py-3 text-[13px]">
          <b>{b.name}</b>{" "}
          {selectedEpisode.verdictB.again
            ? "wants to see them again"
            : "is not sure"}{" "}
          · {selectedEpisode.verdictB.score}/10 ·{" "}
          <span className="font-hand">
            “{selectedEpisode.verdictB.text}”
          </span>
        </div>
      </div>
    </ModalFrame>
  );
}
