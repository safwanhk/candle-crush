"use client";

import { Environment, Lightformer } from "@react-three/drei";

type Rig = "villa" | "studio";

/** Product-shot IBL: overhead cool softbox, cobalt-violet & champagne rims, emerald under-horizon, razor hairlines. */
export function StudioEnvironment({
  rig = "villa",
  intensity,
}: {
  rig?: Rig;
  /** Overrides the rig's overall strength */
  intensity?: number;
}) {
  const villa = rig === "villa";
  return (
    <Environment
      resolution={villa ? 128 : 256}
      frames={1}
      background={false}
      environmentIntensity={intensity ?? (villa ? 0.78 : 1.05)}
    >
      {/* Overhead cool softbox */}
      <Lightformer
        intensity={villa ? 3.8 : 4.6}
        position={[0, villa ? 12 : 6.5, villa ? 1.5 : 1.5]}
        rotation-x={Math.PI / 2}
        scale={villa ? [24, 15, 1] : [11, 6.5, 1]}
        color="#dde4ff"
      />
      {/* Cobalt-violet architectural left rim */}
      <Lightformer
        intensity={villa ? 4.4 : 5.2}
        position={villa ? [-15, 4.5, -7] : [-5.5, 1.8, -2.5]}
        rotation-y={1.25}
        scale={villa ? [11, 7.5, 1] : [6.5, 4.2, 1]}
        color={villa ? "#6a5cff" : "#9945FF"}
      />
      <Lightformer
        intensity={villa ? 2.6 : 3.2}
        position={villa ? [-13, 6.5, 5] : [-4.8, 2.4, 2]}
        rotation-y={1.9}
        scale={villa ? [8, 5, 1] : [4.5, 3, 1]}
        color="#9945FF"
      />
      {/* Champagne-gold warm right key strip */}
      <Lightformer
        intensity={villa ? 3.4 : 4.0}
        position={villa ? [15, 4.2, -5] : [5.5, 1.8, -2.2]}
        rotation-y={-1.25}
        scale={villa ? [10, 6.5, 1] : [6, 4, 1]}
        color="#ffdfa0"
      />
      {/* Subtle emerald under-horizon accent */}
      <Lightformer
        intensity={villa ? 1.45 : 1.85}
        position={[0, villa ? -4.5 : -2.6, villa ? -10 : -4.5]}
        rotation-x={-Math.PI / 3}
        scale={villa ? [20, 4.5, 1] : [10, 2.5, 1]}
        color="#14F195"
      />
      {/* Twin razor white specular hairline strips */}
      <Lightformer
        intensity={5.2}
        position={villa ? [-4.2, 3.2, 16] : [-2.4, 1.6, 6]}
        rotation-y={Math.PI}
        scale={villa ? [0.42, 13, 1] : [0.35, 8.5, 1]}
        color="#ffffff"
      />
      <Lightformer
        intensity={3.6}
        position={villa ? [5.2, 3.2, 16] : [2.8, 1.6, 6]}
        rotation-y={Math.PI}
        scale={villa ? [0.24, 11, 1] : [0.2, 8, 1]}
        color="#ffffff"
      />
    </Environment>
  );
}
