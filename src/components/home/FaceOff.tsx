"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { useWorld } from "@/context/WorldContext";
import type { HomeContent } from "@/lib/homeContent";

const KEY = "castoria_home_clash_poll_v1";
const CHANGED = "castoria:pick";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}
function readRaw() {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
}
function parsePicks(raw: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Two rivals split the screen; the side you back takes it over. */
export function FaceOff({ title, body, matches }: HomeContent["clash"]) {
  const { findCharacter } = useWorld();
  const [index, setIndex] = useState(0);
  const picks = parsePicks(useSyncExternalStore(subscribe, readRaw, () => "{}"));

  const playable = matches.flatMap((m) => {
    const a = findCharacter(m.a);
    const b = findCharacter(m.b);
    return a && b && a !== b ? [{ ...m, a, b, id: `${a.id}-${b.id}` }] : [];
  });
  const match = playable[index % Math.max(1, playable.length)];
  if (!match) return null;
  const pick = picks[match.id];
  const backed = [match.a, match.b].find((c) => c.id === pick);

  const back = (id: string) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...picks, [match.id]: id }));
      window.dispatchEvent(new Event(CHANGED));
    } catch {
      /* private mode: the pick just isn't remembered */
    }
  };

  return (
    <section id="clash" className="faceoff" aria-labelledby="faceoff-title">
      <header className="home-head">
        <h2 id="faceoff-title">{title}</h2>
        <p>{body}</p>
      </header>

      <div className="faceoff__ring" data-pick={backed ? (backed === match.a ? "a" : "b") : ""}>
        {[match.a, match.b].map((c, i) => (
          <button
            key={c.id}
            type="button"
            className={`faceoff__side faceoff__side--${i ? "b" : "a"}`}
            style={{ ["--color" as string]: c.color }}
            aria-pressed={pick === c.id}
            onClick={() => back(c.id)}
          >
            <span className="faceoff__name">{c.name}</span>
            <CastFigureImage character={c} />
          </button>
        ))}
      </div>

      <div className="faceoff__foot">
        <p aria-live="polite">
          <b>{match.reason}</b>{" "}
          {backed ? `You're backing ${backed.name}. Saved on this device.` : "Tap a side to back it."}
        </p>
        <div>
          {playable.length > 1 ? (
            <button type="button" className="btn btn--ghost" onClick={() => setIndex((i) => i + 1)}>
              Next match
            </button>
          ) : null}
          <Link href="/clash" className="btn btn--solid">
            Watch Coin Clash
          </Link>
        </div>
      </div>
    </section>
  );
}
