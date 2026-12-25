"use client";

import { Component, Suspense, type MutableRefObject, type ReactNode } from "react";
import type { Character } from "@/lib/types";
import { hasCastModel } from "@/components/characters/CastModel";
import type { VillaFigure } from "@/components/villa/villa3d/characters/castFigure";
import { LogoBall } from "@/components/villa/villa3d/characters/LogoBall";
import { ToyAvatar } from "@/components/villa/villa3d/characters/ToyAvatar";

/** If a model cannot load, that character keeps the coin head. */
class ModelBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** The Blender-made model where there is one, the coin head otherwise. */
export function CharacterAvatar({
  character,
  figureRef,
}: {
  character: Character;
  figureRef?: MutableRefObject<VillaFigure | null>;
}) {
  const coin = <LogoBall character={character} figureRef={figureRef} />;
  if (!hasCastModel(character.id)) return coin;
  return (
    <ModelBoundary fallback={coin}>
      <Suspense fallback={null}>
        <ToyAvatar character={character} figureRef={figureRef} />
      </Suspense>
    </ModelBoundary>
  );
}
