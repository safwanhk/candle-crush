"use client";

import type { MutableRefObject } from "react";
import type { Character } from "@/lib/types";
import type { CastFigure } from "@/components/villa/villa3d/characters/castFigure";
import {
  LogoBall,
  preloadLogoBalls,
} from "@/components/villa/villa3d/characters/LogoBall";

preloadLogoBalls();

/** All cast members: coin-logo face on the shared skinned body. */
export function CharacterAvatar({
  character,
  figureRef,
}: {
  character: Character;
  figureRef?: MutableRefObject<CastFigure | null>;
}) {
  return <LogoBall character={character} figureRef={figureRef} />;
}
