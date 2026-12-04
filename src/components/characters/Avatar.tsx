import type { Character } from "@/lib/types";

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
    <span
      className={`inline-grid place-items-center overflow-hidden rounded-full border ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: character.color,
        background: `radial-gradient(circle at 35% 30%, #fff6, transparent 45%), ${character.accent}`,
      }}
      aria-hidden
    >
      <span
        className="font-semibold tracking-tight text-[#0b0908]"
        style={{ fontSize: Math.max(10, size * 0.34) }}
      >
        {character.name.slice(0, 1)}
      </span>
    </span>
  );
}

export function BeanSprite({
  character,
  size = 42,
}: {
  character: Character;
  size?: number;
}) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 48 56" aria-hidden>
      <ellipse cx="24" cy="30" rx="16" ry="20" fill={character.color} />
      <ellipse cx="24" cy="28" rx="12" ry="14" fill={character.accent} opacity="0.35" />
      <circle cx="18" cy="26" r="2.2" fill="#0b0908" />
      <circle cx="30" cy="26" r="2.2" fill="#0b0908" />
      <path
        d="M19 33c2.2 2 7.8 2 10 0"
        stroke="#0b0908"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="24" cy="8" r="3" fill={character.accent} />
      <path d="M24 5 V2" stroke={character.accent} strokeWidth="2" />
    </svg>
  );
}
