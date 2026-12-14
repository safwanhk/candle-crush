"use client";

import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { ModalFrame } from "@/components/ui/primitives";
import { useWorld } from "@/context/WorldContext";
import { clashKindLabel } from "@/lib/format";

export function ClashModal() {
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
      labelledBy="clash-modal-title"
      className="flex max-h-[min(780px,calc(100vh-40px))] w-[min(720px,100%)] flex-col overflow-hidden border border-[rgba(60,60,250,0.28)] bg-panel"
    >
      <button
        type="button"
        className="absolute top-3 right-3 z-[2] grid h-8 w-8 place-items-center border border-line2 bg-[rgba(8,8,14,0.85)] text-dim"
        aria-label="Close"
        onClick={closeEpisode}
      >
        ✕
      </button>

      <div
        className="relative border-b border-line px-6 pt-6 pb-5"
        style={{
          background: `linear-gradient(135deg, ${a.accent}33, transparent 45%, ${b.accent}33)`,
        }}
      >
        <div className="text-[10px] font-medium tracking-[0.14em] text-accent uppercase">
          Coin Clash · {clashKindLabel(selectedEpisode.kind)}
        </div>
        <h2 id="clash-modal-title" className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">
          {selectedEpisode.title}
        </h2>
        <p className="mt-1 text-dim">
          {roomLabel(selectedEpisode.where)}
          {selectedEpisode.rivalry ? ` · ${selectedEpisode.rivalry}` : ""}
        </p>
        <div className="mt-5 flex items-center justify-center gap-6">
          <button
            type="button"
            className="text-center"
            onClick={() => openCharacter(a.id)}
          >
            <CharacterLogo character={a} size={64} />
            <div className="mt-2 font-medium" style={{ color: a.color }}>
              {a.name}
            </div>
          </button>
          <div className="text-[18px] font-semibold tracking-[0.12em] text-accent">VS</div>
          <button
            type="button"
            className="text-center"
            onClick={() => openCharacter(b.id)}
          >
            <CharacterLogo character={b} size={64} />
            <div className="mt-2 font-medium" style={{ color: b.color }}>
              {b.name}
            </div>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {selectedEpisode.reason ? (
          <p className="m-0 text-[14px] text-dim">
            <span className="text-text">Why it sparked: </span>
            {selectedEpisode.reason}
          </p>
        ) : null}
        {selectedEpisode.narrative ? (
          <p className="m-0 text-[14px] leading-relaxed text-[var(--dim)]">
            {selectedEpisode.narrative}
          </p>
        ) : null}

        <div className="grid gap-2">
          {selectedEpisode.lines.map((line, i) => {
            const who = findCharacter(line.who);
            const right = line.who === b.id;
            return (
              <div
                key={`${line.who}-${i}`}
                className={`max-w-[85%] rounded-2xl border border-line px-3.5 py-2.5 text-[14px] leading-[1.45] ${
                  right ? "self-end bg-[#1d1d21] ml-auto" : "self-start bg-panel2"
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
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-panel2 px-4 py-3 text-[13px]">
            <b style={{ color: a.color }}>{a.name}</b>{" "}
            {selectedEpisode.verdictA.again ? "wants a rematch" : "walks away"} ·{" "}
            {selectedEpisode.verdictA.score}/10
            <div className="mt-1 font-hand text-dim">
              “{selectedEpisode.verdictA.text}”
            </div>
          </div>
          <div className="rounded-xl border border-line bg-panel2 px-4 py-3 text-[13px]">
            <b style={{ color: b.color }}>{b.name}</b>{" "}
            {selectedEpisode.verdictB.again ? "wants a rematch" : "walks away"} ·{" "}
            {selectedEpisode.verdictB.score}/10
            <div className="mt-1 font-hand text-dim">
              “{selectedEpisode.verdictB.text}”
            </div>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}
