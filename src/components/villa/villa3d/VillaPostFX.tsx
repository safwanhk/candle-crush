"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

/** Restrained bloom on practicals. Disabled in walk mode for FPS. */
export function VillaPostFX({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      <Bloom
        luminanceThreshold={0.88}
        luminanceSmoothing={0.28}
        intensity={0.18}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.32} darkness={0.38} />
    </EffectComposer>
  );
}
