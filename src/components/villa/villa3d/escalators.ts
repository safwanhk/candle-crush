import { BUILDING } from "@/data/venues";
import type { BuildingFloorIndex } from "@/components/villa/villa3d/floorWalk";

const { x1, cz, floorH, x0, z0, width, depth } = BUILDING;

function floorY(index: BuildingFloorIndex) {
  return index * floorH;
}

/** East-bank escalators — visible in the cutaway */
export const ESCALATOR_X = x1 - 3.2;
export const ESCALATOR_WIDTH = 2.4;
export const ESCALATOR_RUN = 5.6;

export type EscalatorLink = {
  id: string;
  from: BuildingFloorIndex;
  to: BuildingFloorIndex;
  accent: string;
  /** Start Z at lower floor; run goes +Z while rising */
  zStart: number;
};

export const ESCALATOR_LINKS: EscalatorLink[] = [
  {
    id: "esc-0-1",
    from: 0,
    to: 1,
    accent: "#7ec8e3",
    zStart: cz - 3.4,
  },
  {
    id: "esc-1-2",
    from: 1,
    to: 2,
    accent: "#ff5c39",
    zStart: cz - 1.2,
  },
  {
    id: "esc-2-3",
    from: 2,
    to: 3,
    accent: "#d6a3ff",
    zStart: cz + 0.6,
  },
];

export function linkEnds(link: EscalatorLink) {
  return {
    z0: link.zStart,
    z1: link.zStart + ESCALATOR_RUN,
    y0: floorY(link.from),
    y1: floorY(link.to),
  };
}

/** t=0 lower floor, t=1 upper floor (always). Flip with goingUp. */
export function escalatorPoint(link: EscalatorLink, t: number) {
  const { z0, z1, y0, y1 } = linkEnds(link);
  const u = Math.min(1, Math.max(0, t));
  return {
    x: ESCALATOR_X,
    y: y0 + (y1 - y0) * u,
    z: z0 + (z1 - z0) * u,
  };
}

export function ridePoint(
  link: EscalatorLink,
  from: BuildingFloorIndex,
  t: number,
) {
  const goingUp = from === link.from;
  const u = goingUp ? t : 1 - t;
  return escalatorPoint(link, u);
}

const LANDING_R = 1.7;

export function nearLanding(
  floor: BuildingFloorIndex,
  x: number,
  z: number,
): {
  link: EscalatorLink;
  toward: "up" | "down";
  target: BuildingFloorIndex;
} | null {
  for (const link of ESCALATOR_LINKS) {
    const { z0, z1 } = linkEnds(link);
    if (link.from === floor) {
      if (Math.hypot(x - ESCALATOR_X, z - z0) <= LANDING_R) {
        return { link, toward: "up", target: link.to };
      }
    }
    if (link.to === floor) {
      if (Math.hypot(x - ESCALATOR_X, z - z1) <= LANDING_R) {
        return { link, toward: "down", target: link.from };
      }
    }
  }
  return null;
}

export function floorWanderSpot(_floor: BuildingFloorIndex, seed: number) {
  const h = Math.abs(seed);
  const u = (h % 97) / 97;
  const v = ((h >> 3) % 89) / 89;
  // All floors are open — roam the full pad, leave room for escalator east
  return {
    x: x0 + 2.5 + u * (width - 8),
    z: z0 + 2.2 + v * (depth - 5),
  };
}

export { floorH };
