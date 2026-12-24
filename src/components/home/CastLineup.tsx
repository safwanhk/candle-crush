"use client";

import Link from "next/link";
import { useState } from "react";
import { CastFigureImage } from "@/components/home/CastFigureImage";
import { CROPPED_LEFT } from "@/components/home/castArt";
import { formatCoinPrice } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { feelingFromMarket, FEELING_META, MOCK_MARKET, pickMoodLine } from "@/data/market";
import { useLiveMarket } from "@/hooks/useLiveMarket";
import type { HomeContent } from "@/lib/homeContent";

/** The cast as a group photo. Whoever you pick steps into the light. */
export function CastLineup({ title, body, ids }: HomeContent["cast"]) {
  const { findCharacter, openCharacter } = useWorld();
  const { market, source } = useLiveMarket();
  const cast = ids.map(findCharacter).filter((c) => c != null);
  const [picked, setPicked] = useState<string | null>(null);
  const star = cast.find((c) => c.id === picked) ?? cast[1] ?? cast[0];
  if (!star) return null;

  const snap = market[star.id] ?? MOCK_MARKET[star.id];
  const feeling = snap ? feelingFromMarket(snap) : null;

  return (
    <section
      id="cast"
      className="cast"
      aria-labelledby="cast-title"
      style={{ ["--star" as string]: star.color }}
    >
      <header className="home-head">
        <h2 id="cast-title">{title}</h2>
        <p>{body}</p>
      </header>

      <div className="cast__stage">
        <div className="cast__row" role="group" aria-label="Housemates">
          {cast.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className="cast__one"
              data-cropped={CROPPED_LEFT.has(c.id) || undefined}
              aria-pressed={c.id === star.id}
              aria-label={c.name}
              style={{ ["--color" as string]: c.color, zIndex: c.id === star.id ? 30 : 20 - i }}
              onClick={() => setPicked(c.id)}
            >
              <CastFigureImage character={c} />
            </button>
          ))}
        </div>
      </div>

      <div className="cast__card" aria-live="polite">
        <div className="cast__who">
          <h3>{star.name}</h3>
          {snap ? (
            <p>
              ${star.ticker} {formatCoinPrice(snap.price)}{" "}
              <b data-up={snap.change24h >= 0}>
                {snap.change24h >= 0 ? "+" : ""}
                {snap.change24h.toFixed(1)}%
              </b>
            </p>
          ) : (
            <p>${star.ticker}</p>
          )}
        </div>
        <blockquote>
          {snap && feeling
            ? pickMoodLine(star.id, star.name, feeling, snap.change24h)
            : star.tagline}
        </blockquote>
        <div className="cast__more">
          <button type="button" className="btn btn--solid" onClick={() => openCharacter(star.id)}>
            Open profile
          </button>
          <Link href="/characters" className="btn btn--ghost">
            See everyone
          </Link>
          <small>
            {feeling ? `Feeling ${FEELING_META[feeling].label.toLowerCase()}. ` : ""}
            {source === "live" ? "Live 24h price." : "Sample price."} Not financial advice.
          </small>
        </div>
      </div>
    </section>
  );
}
