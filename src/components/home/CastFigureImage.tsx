import Image from "next/image";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { CAST_ART } from "@/components/home/castArt";
import type { Character } from "@/lib/types";

/** Standing cutout, or the coin medallion for anyone added later. */
export function CastFigureImage({ character }: { character: Character }) {
  const size = CAST_ART[character.id];
  if (!size) return <CharacterLogo character={character} size={120} rounded="full" />;
  return (
    <Image
      src={`/home/cast/${character.id}.webp`}
      alt=""
      width={size[0]}
      height={size[1]}
      unoptimized
      draggable={false}
    />
  );
}
