"use client";

import { characterLogoSrc } from "@/data/logos";
import type { Character } from "@/lib/types";

/** Real coin logo image — never an illustrated SVG substitute. */
export function CharacterLogo({
  character,
  size = 40,
  className = "",
  rounded = "soft",
}: {
  character: Pick<Character, "id" | "name" | "color" | "accent">;
  size?: number;
  className?: string;
  rounded?: "soft" | "full";
}) {
  const src = characterLogoSrc(character.id);
  const radius = rounded === "full" ? "9999px" : "22%";

  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden bg-[#0b0908] ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        boxShadow: `inset 0 0 0 1px ${character.color}66`,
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
          className="h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <span
          className="font-semibold tracking-tight"
          style={{
            fontSize: Math.max(10, size * 0.34),
            color: character.color,
          }}
        >
          {character.name.slice(0, 1)}
        </span>
      )}
    </span>
  );
}
