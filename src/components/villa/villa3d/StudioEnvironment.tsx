"use client";

import { Environment, Lightformer } from "@react-three/drei";

type Rig = "villa" | "studio";

/** Product-shot IBL: overhead softbox, dual rims, thin highlight strips. */
export function StudioEnvironment({
  rig = "villa",
}: {
  rig?: Rig;
}) {
  const villa = rig === "villa";
  return (
    <Environment
      resolution={villa ? 128 : 160}
      frames={1}
      background={false}
      environmentIntensity={villa ? 0.62 : 0.88}
    >
      <Lightformer
        intensity={villa ? 3.6 : 4.4}
        position={[0, villa ? 10 : 6, villa ? 1.2 : 1.5]}
        rotation-x={Math.PI / 2}
        scale={villa ? [22, 14, 1] : [10, 6, 1]}
        color="#e8ecff"
      />
      <Lightformer
        intensity={villa ? 0.7 : 0.85}
        position={[0, villa ? 5 : 3.2, villa ? 14 : 6]}
        rotation-x={Math.PI / 6}
        scale={villa ? [16, 5, 1] : [9, 3, 1]}
        color="#ffffff"
      />
      <Lightformer
        intensity={villa ? 4.2 : 5}
        position={villa ? [-14, 4, -8] : [-5, 1.6, -2.5]}
        rotation-y={1.25}
        scale={villa ? [10, 7, 1] : [6, 4, 1]}
        color={villa ? "#9945FF" : "#3c3cfa"}
      />
      <Lightformer
        intensity={villa ? 2.8 : 3.4}
        position={villa ? [14, 3.5, -6] : [5, 1.6, -2.5]}
        rotation-y={-1.25}
        scale={villa ? [9, 6, 1] : [6, 4, 1]}
        color={villa ? "#14F195" : "#ffd8b8"}
      />
      <Lightformer
        intensity={4.4}
        position={villa ? [-4, 3, 16] : [-2.4, 1.6, 6]}
        rotation-y={Math.PI}
        scale={villa ? [0.55, 12, 1] : [0.45, 8, 1]}
      />
      <Lightformer
        intensity={2.2}
        position={villa ? [5, 3, 16] : [2.8, 1.6, 6]}
        rotation-y={Math.PI}
        scale={villa ? [0.28, 10, 1] : [0.22, 8, 1]}
      />
    </Environment>
  );
}
