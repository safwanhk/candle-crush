"use client";

import { CharacterLogo } from "@/components/characters/CharacterLogo";
import {
  CandleGlyph,
  candleFromChange,
} from "@/components/ui/CandleGlyph";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { Character } from "@/lib/types";

/** Cast portrait — sticker medallion with optional mood candle. */
export function Avatar({
  character,
  size = 36,
  className = "",
  showMood = true,
}: {
  character: Character;
  size?: number;
  className?: string;
  showMood?: boolean;
}) {
  const reading = readPersonality(MOCK_MARKET[character.id], {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: character.id,
    characterName: character.name,
  });
  const change = MOCK_MARKET[character.id]?.change24h ?? 0;
  const candle = candleFromChange(change);
  const glyph = Math.max(10, Math.round(size * 0.34));

  return (
    <span
      className={`relative inline-grid place-items-center ${className}`}
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(2px 2px 0 rgba(0,0,0,0.55))",
      }}
      title={`${character.name} · ${reading.feelingLabel}`}
    >
      <span
        className="absolute inset-0 rounded-full"
        style={{
          boxShadow: `0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,0.85)`,
        }}
        aria-hidden
      />
      <CharacterLogo
        character={character}
        size={size}
        rounded="full"
        framed={false}
      />
      {showMood ? (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-1 -bottom-1 grid place-items-center rounded-full bg-[#0a0a12] p-[2px]"
          style={{
            boxShadow: "0 0 0 1.5px #fff, 0 1px 0 rgba(0,0,0,0.5)",
          }}
        >
          <CandleGlyph
            direction={candle.direction}
            intensity={candle.intensity}
            size={glyph}
          />
        </span>
      ) : null}
    </span>
  );
}

/**
 * Villa map sticker — real logo, die-cut white rim, hard offset shadow.
 */
export function BeanSprite({
  character,
  size = 48,
}: {
  character: Character;
  size?: number;
}) {
  return (
    <span
      className="relative inline-grid place-items-center"
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(3px 3px 0 rgba(0,0,0,0.65))",
      }}
      aria-hidden
    >
      <span
        className="absolute inset-[-4px] rounded-full bg-white"
        style={{ boxShadow: `0 0 0 2.5px ${character.color}` }}
      />
      <CharacterLogo
        character={character}
        size={size}
        rounded="full"
        framed={false}
      />
    </span>
  );
}
