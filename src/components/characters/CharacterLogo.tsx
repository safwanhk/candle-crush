"use client";

import { characterLogoSrc } from "@/data/logos";
import type { Character } from "@/lib/types";

/** Coin medallion — crisp logo on a light plate with a color rim. */
export function CharacterLogo({
  character,
  size = 40,
  className = "",
  rounded = "soft",
  framed = true,
}: {
  character: Pick<Character, "id" | "name" | "color" | "accent">;
  size?: number;
  className?: string;
  rounded?: "soft" | "full";
  /** White plate + rim. Turn off only for nested use. */
  framed?: boolean;
}) {
  const src = characterLogoSrc(character.id);
  const radius = rounded === "full" ? "9999px" : `${Math.max(6, size * 0.18)}px`;
  const pad = framed ? Math.max(2, Math.round(size * 0.06)) : 0;
  // Slight inset so horns/ears survive circular crop without letterboxing
  const coverScale = 0.92;

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: framed ? "#f4f6f3" : character.color,
        boxShadow: framed
          ? `inset 0 0 0 ${Math.max(1.5, size * 0.035)}px ${character.color}, 0 0 0 1px rgba(0,0,0,0.35)`
          : undefined,
        padding: pad,
      }}
      aria-hidden
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-cover"
          style={{
            borderRadius: radius,
            transform: `scale(${coverScale})`,
            transformOrigin: "center",
          }}
          draggable={false}
          decoding="async"
        />
      ) : (
        <span
          className="grid h-full w-full place-items-center font-semibold tracking-tight"
          style={{
            fontSize: Math.max(11, size * 0.36),
            color: "#fff",
            background: character.color,
            borderRadius: radius,
          }}
        >
          {character.name.slice(0, 1)}
        </span>
      )}
    </span>
  );
}
