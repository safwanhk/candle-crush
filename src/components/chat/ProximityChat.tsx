"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/characters/Avatar";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";

/** Floating talk panel — open when you approach (3D) or tap a cast member (2D). */
export function ProximityChat() {
  const talk = useTalkOptional();
  const { findCharacter } = useWorld();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const partner = talk?.partnerId ? findCharacter(talk.partnerId) : null;
  const nearby = talk?.nearbyId ? findCharacter(talk.nearbyId) : null;

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [talk?.messages.length]);

  useEffect(() => {
    if (talk?.partnerId) {
      inputRef.current?.focus();
    }
  }, [talk?.partnerId]);

  if (!talk) return null;

  // Prompt when someone is near but chat not open
  if (!partner && nearby && talk.noticedText) {
    return (
      <div className="pointer-events-auto absolute bottom-20 left-1/2 z-20 w-[min(380px,calc(100%-1.5rem))] -translate-x-1/2 overflow-hidden rounded-[6px] border border-[rgba(60,60,250,0.42)] bg-[rgba(8,8,16,0.96)] shadow-[0_20px_56px_rgba(0,0,0,0.58)] max-[980px]:bottom-24">
        <div className="h-[2px] bg-[linear-gradient(90deg,transparent,#3c3cfa,transparent)]" />
        <div className="flex items-start gap-3 p-3.5">
          <Avatar character={nearby} size={40} showMood={false} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.08em] text-[var(--accent)] uppercase">
              {nearby.name} · nearby
            </p>
            <p className="mt-1.5 font-serif text-[14px] leading-relaxed text-[var(--text)]">
              {talk.noticedText}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => talk.openTalk(nearby.id)}
                className="rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-[var(--castoria-white)] hover:bg-[var(--accent-hover)]"
              >
                Talk
              </button>
              <span className="text-[12px] text-[var(--faint)]">
                or press T
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!partner) return null;

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex w-[min(400px,calc(100%-1.5rem))] flex-col overflow-hidden rounded-[6px] border border-[rgba(60,60,250,0.38)] bg-[rgba(8,8,16,0.96)] shadow-[0_22px_64px_rgba(0,0,0,0.62)] max-[980px]:right-3 max-[980px]:bottom-24 max-[980px]:left-3 max-[980px]:w-auto">
      <div className="h-[2px] bg-[linear-gradient(90deg,#2424c8,#3c3cfa,transparent)]" />
      <div className="flex items-center gap-2.5 border-b border-[var(--line)] px-3.5 py-2.5">
        <Avatar character={partner} size={34} showMood={false} />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-[var(--text)]">
            {partner.name}
          </div>
          <div className="text-[11px] text-[var(--faint)]">
            Live talk · confessional rolling
          </div>
        </div>
        <button
          type="button"
          onClick={talk.closeTalk}
          className="rounded-[6px] px-2 py-1 text-[12px] text-[var(--faint)] hover:bg-[var(--panel2)] hover:text-[var(--text)]"
          aria-label="Close chat"
        >
          Close
        </button>
      </div>

      <div
        ref={listRef}
        className="flex max-h-[260px] min-h-[150px] flex-col gap-2.5 overflow-y-auto px-3.5 py-3"
      >
        {talk.messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[92%] text-[13px] leading-relaxed ${
              m.from === "you"
                ? "ml-auto rounded-[12px] bg-[var(--accent)] px-3 py-1.5 text-[var(--castoria-white)]"
                : "rounded-[12px] border border-[var(--line)] bg-[var(--panel2)] px-3 py-1.5 font-serif text-[var(--dim)]"
            }`}
          >
            {m.from === "them" ? (
              <span className="mb-0.5 block text-[10px] font-sans not-italic tracking-[0.06em] text-[var(--faint)] uppercase">
                {partner.name}
              </span>
            ) : null}
            {m.text}
          </div>
        ))}
      </div>

      <form
        className="flex gap-2 border-t border-[var(--line)] p-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          talk.sendMessage(draft);
          setDraft("");
        }}
      >
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Say something to ${partner.name}…`}
          className="min-w-0 flex-1 rounded-[8px] border border-[var(--line)] bg-[var(--elevated)] px-3 py-2 text-[13px] text-[var(--text)] outline-none placeholder:text-[var(--faint)] focus:border-[var(--accent)]"
          maxLength={280}
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="rounded-[8px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-[var(--castoria-white)] disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
