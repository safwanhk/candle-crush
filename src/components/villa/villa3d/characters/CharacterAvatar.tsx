"use client";

import type { MutableRefObject } from "react";
import type { Character } from "@/lib/types";
import { type BeanMotion } from "@/components/villa/villa3d/BeanAvatar";
import {
  LogoBall,
  preloadLogoBalls,
} from "@/components/villa/villa3d/characters/LogoBall";

preloadLogoBalls();

/**
 * All cast members: glossy 3D ball + coin logo face.
 */
export function CharacterAvatar({
  character,
  walkRef,
  motionRef,
  facingYawRef,
}: {
  character: Character;
  walkRef?: MutableRefObject<boolean>;
  motionRef?: MutableRefObject<BeanMotion>;
  facingYawRef?: MutableRefObject<number>;
}) {
  return (
    <LogoBall
      character={character}
      walkRef={walkRef}
      motionRef={motionRef}
      facingYawRef={facingYawRef}
    />
  );
}
