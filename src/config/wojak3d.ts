/**
 * Wojak real-GLB feature flag + fit / motion knobs.
 * Set ENABLED to false to revert Wojak to BeanAvatar / MeshyCharacter path.
 */
export const WOJAK_3D = {
  /** Master switch — false restores prior Wojak rendering */
  ENABLED: false,

  /** Optimized runtime asset (original kept at /models/original/wojak.glb) */
  url: "/models/characters/wojak.glb",

  /** Target standing height in villa world units */
  targetHeight: 2.25,

  /** Extra Y after foot-normalize (positive = lift) */
  yOffset: 0,

  /** Yaw bias (radians) if model forward ≠ villa -Z */
  yawOffset: 0,

  /**
   * Prefer lounge spawn (library / quiet couch).
   * Null = keep CharacterMarkers room spawn.
   */
  lounge: { x: -5.2, z: -4.1, yaw: 0.85 } as {
    x: number;
    z: number;
    yaw?: number;
  } | null,

  /** Tired / sad / calm procedural idle — whole-body only (no fake limbs) */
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
    /** Opposite-phase leg swing while walking (object-space, no skeleton) */
    strideHz: 8.2,
    legSwing: 0.72,
    hipY: 0.5,
  },
} as const;

export type Wojak3dConfig = typeof WOJAK_3D;
