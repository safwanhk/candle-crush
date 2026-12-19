"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

/** Selective HDR bloom on practicals & neon. Disabled in walk mode for FPS. */
export function VillaPostFX({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      <Bloom
        luminanceThreshold={1.05}
        luminanceSmoothing={0.22}
        intensity={0.42}
        radius={0.62}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.28} darkness={0.32} />
    </EffectComposer>
  );
}
