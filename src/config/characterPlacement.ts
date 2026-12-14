/**
 * Art-directed lounge spawn biases for the cast.
 * Agents still wander after spawn — these only seed intentional first positions
 * when a character starts on the villa lounge floor (index 2).
 *
 * Coordinates are world XZ relative to lounge nav (same space as characterWorld).
 * Leave null fields to keep hash/room-based spawn from CharacterMarkers.
 */
import type { CharacterGlbId } from "@/config/characters3d";
import type { BuildingFloorIndex } from "@/components/villa/villa3d/floorWalk";

export type CharacterPlacement = {
  id: CharacterGlbId;
  /** Preferred lounge spawn (world xz). Null = use room data. */
  lounge?: { x: number; z: number; yaw?: number } | null;
  /** Preferred starting floor when not on a live date. */
  preferFloor?: BuildingFloorIndex | null;
  /** Short art note for QA — not used at runtime. */
  setDressing: string;
};

export const CHARACTER_PLACEMENT: Record<CharacterGlbId, CharacterPlacement> = {
  doge: {
    id: "doge",
    lounge: { x: 6.2, z: 4.8, yaw: -0.4 },
    preferFloor: 2,
    setDressing: "Park bench — confident stand, coin visible to camera.",
  },
  pepe: {
    id: "pepe",
    lounge: { x: -3.2, z: 5.4, yaw: 0.4 },
    preferFloor: 2,
    setDressing: "Commons — real GLB via Character3D (PEPE_3D).",
  },
  shib: {
    id: "shib",
    lounge: { x: -4.5, z: 1.2, yaw: 0.6 },
    preferFloor: 2,
    setDressing: "Commons — red hoodie contrast against lounge seating.",
  },
  bonk: {
    id: "bonk",
    lounge: null,
    preferFloor: 2,
    setDressing: "Pump Arcade side — bat clear of walkways.",
  },
  floki: {
    id: "floki",
    lounge: { x: 1.8, z: -5.2, yaw: 2.4 },
    preferFloor: 2,
    setDressing: "Near maps / myth wall — Viking silhouette, axe away from doors.",
  },
  wojak: {
    id: "wojak",
    lounge: { x: -5.2, z: -4.1, yaw: 0.85 },
    preferFloor: 2,
    setDressing: "Library corner — mug, quieter pacing. Real GLB via Character3D.",
  },
  mog: {
    id: "mog",
    lounge: { x: -2.8, z: 5.4, yaw: 3.1 },
    preferFloor: 2,
    setDressing: "Dance rug — crossed arms, shades catch key light.",
  },
  popcat: {
    id: "popcat",
    lounge: { x: 3.4, z: -1.5, yaw: -1.2 },
    preferFloor: 2,
    setDressing: "Commons mid — megaphone, open-mouth silhouette.",
  },
  neiro: {
    id: "neiro",
    lounge: null,
    preferFloor: 0,
    setDressing: "Café window — soft cream hoodie, bone prop.",
  },
  brett: {
    id: "brett",
    lounge: { x: -1.2, z: 0.4, yaw: 0.2 },
    preferFloor: 2,
    setDressing: "Commons couch lane — skateboard beside feet.",
  },
  andy: {
    id: "andy",
    lounge: { x: 0.6, z: 3.8, yaw: -2.5 },
    preferFloor: 2,
    setDressing: "Commons — green frog explorer, binoculars; NEVER yellow dog.",
  },
  spx: {
    id: "spx",
    lounge: null,
    preferFloor: 3,
    setDressing: "Candle Deck / sky — businessman + red arrow; NOT coin-head.",
  },
};
