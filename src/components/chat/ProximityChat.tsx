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
      <div className="pointer-events-auto absolute bottom-20 left-1/2 z-20 w-[min(360px,calc(100%-1.5rem))] -translate-x-1/2 rounded-[12px] border border-[var(--line)] bg-[var(--panel)]/95 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-sm max-[980px]:bottom-4">
        <div className="flex items-start gap-3">
          <Avatar character={nearby} size={36} showMood={false} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-[var(--faint)]">
              {nearby.name} sees you
            </p>
            <p className="mt-1 font-serif text-[14px] leading-relaxed text-[var(--text)]">
              {talk.noticedText}
            </p>
            <div className="mt-2.5 flex gap-3">
              <button
                type="button"
                onClick={() => talk.openTalk(nearby.id)}
                className="text-[13px] font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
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
    <div className="pointer-events-auto absolute bottom-4 right-4 z-20 flex w-[min(380px,calc(100%-1.5rem))] flex-col overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--panel)] shadow-[0_16px_48px_rgba(0,0,0,0.5)] max-[980px]:right-3 max-[980px]:left-3 max-[980px]:w-auto">
      <div className="flex items-center gap-2.5 border-b border-[var(--line)] px-3 py-2.5">
        <Avatar character={partner} size={32} showMood={false} />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-[var(--text)]">
            {partner.name}
          </div>
          <div className="text-[11px] text-[var(--faint)]">
            Talking · they can see you
          </div>
        </div>
        <button
          type="button"
          onClick={talk.closeTalk}
          className="text-[12px] text-[var(--faint)] hover:text-[var(--text)]"
          aria-label="Close chat"
        >
          Close
        </button>
      </div>

      <div
        ref={listRef}
        className="flex max-h-[240px] min-h-[140px] flex-col gap-2.5 overflow-y-auto px-3 py-3"
      >
        {talk.messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[90%] text-[13px] leading-relaxed ${
              m.from === "you"
                ? "ml-auto rounded-[10px] bg-[var(--accent)] px-2.5 py-1.5 text-[var(--castoria-white)]"
                : "font-serif text-[var(--dim)]"
            }`}
          >
            {m.from === "them" ? (
              <span className="mb-0.5 block text-[11px] font-sans not-italic text-[var(--faint)]">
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
          className="rounded-[8px] bg-[var(--accent)] px-3 py-2 text-[13px] font-medium text-[var(--castoria-white)] disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
