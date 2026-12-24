import Image from "next/image";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { CAST_ART } from "@/components/home/castArt";
import type { Character } from "@/lib/types";

/** Standing cutout, or the coin medallion for anyone added later. */
export function CastFigureImage({ character }: { character: Character }) {
  const art = CAST_ART[character.id];
  if (!art) return <CharacterLogo character={character} size={120} rounded="full" />;
  return (
    <Image
      src={art.src}
      alt=""
      width={art.width}
      height={art.height}
      unoptimized
      draggable={false}
    />
  );
}
