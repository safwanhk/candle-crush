"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

/** Restrained bloom on practicals. Disabled in walk mode for FPS. */
export function VillaPostFX({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      <Bloom
        luminanceThreshold={0.88}
        luminanceSmoothing={0.35}
        intensity={0.16}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.2} darkness={0.14} />
    </EffectComposer>
  );
}
