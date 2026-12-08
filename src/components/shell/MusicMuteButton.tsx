"use client";

import { useMusicOptional } from "@/context/MusicContext";

export function MusicMuteButton() {
  const music = useMusicOptional();
  if (!music) return null;

  const { muted, toggleMute } = music;

  return (
    <button
      type="button"
      onClick={toggleMute}
      className="inline-flex items-center gap-1.5 text-[13px] text-[var(--faint)] transition-colors hover:text-[var(--text)]"
      aria-pressed={muted}
      aria-label={muted ? "Unmute background music" : "Mute background music"}
      title={muted ? "Unmute music" : "Mute music"}
    >
      <span aria-hidden className="inline-grid h-4 w-4 place-items-center">
        {muted ? <IconMuted /> : <IconSound />}
      </span>
      <span className="hidden sm:inline">{muted ? "Muted" : "Music"}</span>
    </button>
  );
}

function IconSound() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path
        d="M2.5 5.2v3.6h2.2L8 12V2L4.7 5.2H2.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 5.1a2.4 2.4 0 0 1 0 3.8M10.9 3.5a4.4 4.4 0 0 1 0 7"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconMuted() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path
        d="M2.5 5.2v3.6h2.2L8 12V2L4.7 5.2H2.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M10 5.5 13 8.5M13 5.5 10 8.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
