/**
 * Premium Meshy / Character3D cast registry — paths under public/models/characters/
 */
export const CHARACTER_GLB_IDS = [
  "doge",
  "pepe",
  "shib",
  "bonk",
  "floki",
  "wojak",
  "mog",
  "popcat",
  "neiro",
  "brett",
  "andy",
  "spx",
] as const;

export type CharacterGlbId = (typeof CHARACTER_GLB_IDS)[number];

export type CharacterGlbMeta = {
  id: CharacterGlbId;
  /** Absolute-from-public path */
  url: string;
  /** Uniform scale so feet plant and height matches villa cast (MeshyCharacter) */
  scale: number;
  /** Y offset after scale (meters) if origin isn't at feet */
  yOffset: number;
  /** Yaw offset in radians (model forward vs villa -Z) */
  yawOffset: number;
  /** Whether a walk/idle clip is expected on the GLB */
  hasClips: boolean;
  /**
   * Prefer Character3D (foot-fit + leg-walk shader + vinyl materials)
   * over MeshyCharacter. Toggle false to fall back to Meshy / Bean.
   */
  useCharacter3D: boolean;
  /** Target standing height for Character3D auto-fit */
  targetHeight: number;
};

/** Shared idle / walk — matched to Wojak (WOJAK_3D.motion) */
export const CAST_3D_MOTION = {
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
} as const;

/** Per-character fit knobs — tuned after each Meshy import */
export const CHARACTER_GLB: Record<CharacterGlbId, CharacterGlbMeta> = {
  doge: {
    id: "doge",
    url: "/models/characters/doge.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: true,
    useCharacter3D: true,
    targetHeight: 2.2,
  },
  pepe: {
    id: "pepe",
    url: "/models/characters/pepe.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  shib: {
    id: "shib",
    url: "/models/characters/shib.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  bonk: {
    id: "bonk",
    url: "/models/characters/bonk.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  floki: {
    id: "floki",
    url: "/models/characters/floki.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  wojak: {
    id: "wojak",
    url: "/models/characters/wojak.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  mog: {
    id: "mog",
    url: "/models/characters/mog.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  popcat: {
    id: "popcat",
    url: "/models/characters/popcat.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  neiro: {
    id: "neiro",
    url: "/models/characters/neiro.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  brett: {
    id: "brett",
    url: "/models/characters/brett.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  andy: {
    id: "andy",
    url: "/models/characters/andy.glb",
    scale: 1.35,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: true,
    targetHeight: 2.25,
  },
  spx: {
    id: "spx",
    url: "/models/characters/spx.glb",
    scale: 1.45,
    yOffset: 0,
    yawOffset: 0,
    hasClips: false,
    useCharacter3D: false,
    targetHeight: 2.35,
  },
};

export function characterGlbUrl(id: string): string | null {
  const meta = CHARACTER_GLB[id as CharacterGlbId];
  return meta?.url ?? null;
}

export function characterGlbMeta(id: string): CharacterGlbMeta | null {
  return CHARACTER_GLB[id as CharacterGlbId] ?? null;
}

/** True when this cast member should mount Character3D (flag + file probed). */
export function prefersCharacter3D(id: string): boolean {
  const meta = characterGlbMeta(id);
  return !!meta?.useCharacter3D;
}
