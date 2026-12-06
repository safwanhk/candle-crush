"use client";

import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { Character } from "@/lib/types";

/** Circular real-logo avatar — ring + emoji follow that coin's chart mood. */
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

  return (
    <span
      className={`relative inline-grid place-items-center ${className}`}
      style={{ width: size, height: size }}
      title={`${character.name} · ${reading.feelingLabel} ${reading.emoji}`}
    >
      <CharacterLogo character={character} size={size} rounded="full" />
      {showMood ? (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ boxShadow: `0 0 0 2px ${reading.feelingColor}` }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -right-1 -bottom-1 grid place-items-center rounded-full bg-[#0b0908] leading-none"
            style={{ fontSize: Math.max(10, size * 0.32) }}
          >
            {reading.emoji}
          </span>
        </>
      ) : null}
    </span>
  );
}

/**
 * Villa / card portrait — same real logo, slightly larger circular crop.
 * Kept as BeanSprite for call-site compatibility; no illustrated bean anymore.
 */
export function BeanSprite({
  character,
  size = 42,
}: {
  character: Character;
  size?: number;
}) {
  return (
    <span
      className="relative inline-grid place-items-center"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <CharacterLogo character={character} size={size} rounded="full" />
    </span>
  );
}
