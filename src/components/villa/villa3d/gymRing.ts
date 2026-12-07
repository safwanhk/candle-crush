import { BUILDING } from "@/data/venues";

const { cx, cz } = BUILDING;

/** Floor 1 boxing ring — shared by gym mesh + fight AI */
export const GYM_RING = {
  /** Ring canvas center */
  cx: cx - 1.2,
  cz: cz + 1.8,
  /** Half-size of walkable canvas inside ropes */
  half: 2.55,
  /** Outer apron / posts */
  apron: 3.15,
  /** Platform height above floor slab */
  deckY: 0.42,
} as const;

export function inRing(x: number, z: number, pad = 0) {
  return (
    Math.abs(x - GYM_RING.cx) <= GYM_RING.half - pad &&
    Math.abs(z - GYM_RING.cz) <= GYM_RING.half - pad
  );
}

export function ringCorner(seed: number): { x: number; z: number } {
  const corners = [
    { x: GYM_RING.cx - GYM_RING.half * 0.55, z: GYM_RING.cz - GYM_RING.half * 0.55 },
    { x: GYM_RING.cx + GYM_RING.half * 0.55, z: GYM_RING.cz - GYM_RING.half * 0.55 },
    { x: GYM_RING.cx - GYM_RING.half * 0.55, z: GYM_RING.cz + GYM_RING.half * 0.55 },
    { x: GYM_RING.cx + GYM_RING.half * 0.55, z: GYM_RING.cz + GYM_RING.half * 0.55 },
  ];
  return corners[Math.abs(seed) % 4];
}

export function ringCenterSpot(seed: number): { x: number; z: number } {
  const a = ((Math.abs(seed) % 628) / 100) * 0.55;
  return {
    x: GYM_RING.cx + Math.cos(a) * 0.9,
    z: GYM_RING.cz + Math.sin(a) * 0.9,
  };
}
