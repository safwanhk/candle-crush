import { CharacterLogo } from "@/components/characters/CharacterLogo";
import type { Character } from "@/lib/types";

/** Circular real-logo avatar used in feeds and lists. */
export function Avatar({
  character,
  size = 36,
  className = "",
}: {
  character: Character;
  size?: number;
  className?: string;
}) {
  return (
    <CharacterLogo
      character={character}
      size={size}
      rounded="full"
      className={className}
    />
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
