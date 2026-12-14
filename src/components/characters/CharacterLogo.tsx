"use client";

import Image from "next/image";
import { CHARACTER_LOGOS, LOGO_VERSION } from "@/data/logos";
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
  // Path only — next/image rejects local query strings; version via key
  const src = CHARACTER_LOGOS[character.id];
  const radius = rounded === "full" ? "9999px" : `${Math.max(4, size * 0.14)}px`;
  const pad = framed ? Math.max(2, Math.round(size * 0.06)) : 0;
  const coverScale = 0.92;

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: framed ? "#f7f7fb" : character.color,
        boxShadow: framed
          ? `inset 0 0 0 ${Math.max(1.5, size * 0.035)}px ${character.color}, 0 0 0 1px rgba(0,0,0,0.35)`
          : undefined,
        padding: pad,
      }}
      aria-hidden
    >
      {src ? (
        <Image
          key={LOGO_VERSION}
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
