"use client";

import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo, type MutableRefObject } from "react";
import { DRACO } from "@/components/characters/CastModel";
import type { VillaFigure } from "@/components/villa/villa3d/characters/castFigure";
import { ToyFigure } from "@/components/villa/villa3d/characters/toyFigure";
import { useWorld } from "@/context/WorldContext";
import type { Character } from "@/lib/types";

const modelUrl = (id: string) => `/models/cast/walk/${id}.glb`;

/** A Blender-made character, driven by the villa through `figureRef`. */
export function ToyAvatar({
  character,
  figureRef,
}: {
  character: Character;
  figureRef?: MutableRefObject<VillaFigure | null>;
}) {
  const { openCharacter } = useWorld();
  const { id, color } = character;
  const { scene } = useGLTF(modelUrl(id), DRACO, false, undefined);
  const figure = useMemo(
    () => new ToyFigure(id, scene, color || "#8b93ff"),
    [id, scene, color],
  );

  useEffect(() => {
    if (figureRef) figureRef.current = figure;
    return () => {
      if (figureRef?.current === figure) figureRef.current = null;
      figure.dispose();
    };
  }, [figure, figureRef]);

  return (
    <primitive
      object={figure.group}
      onClick={(e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        openCharacter(id);
      }}
    />
  );
}
