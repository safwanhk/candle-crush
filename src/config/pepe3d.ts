/**
 * Pepe real-GLB feature flag + fit / motion knobs.
 * Runtime GLB restored from /models/original/pepe.meshy-backup.glb
 * (was incorrectly identical to wojak.glb).
 * Set ENABLED to false to restore MeshyCharacter / BeanAvatar for Pepe.
 */
export const PEPE_3D = {
  ENABLED: false,
  url: "/models/characters/pepe.glb",
  targetHeight: 2.25,
  yOffset: 0,
  yawOffset: 0,
  lounge: { x: -3.2, z: 5.4, yaw: 0.4 } as {
    x: number;
    z: number;
    yaw?: number;
  } | null,
  motion: {
    breatheAmp: 0.008,
    breatheHz: 0.55,
    swayAmp: 0.012,
    swayHz: 0.22,
    weightShiftAmp: 0.018,
    weightShiftHz: 0.18,
    lookTurnMax: 0.35,
    lookTurnSpeed: 0.04,
    lookDistance: 9,
    clickTilt: 0.12,
    clickSettle: 0.08,
    strideHz: 8.2,
    legSwing: 0.72,
    hipY: 0.5,
  },
} as const;

export type Pepe3dConfig = typeof PEPE_3D;
