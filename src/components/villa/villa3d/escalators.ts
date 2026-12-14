import { BUILDING } from "@/data/venues";
import type { BuildingFloorIndex } from "@/components/villa/villa3d/floorWalk";

const { x1, cx, cz, floorH, x0, z0, width, depth } = BUILDING;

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

/** One shaft for every floor — player calls it from the floor panel. */
export const ELEVATOR = {
  x: x1 - 2.15,
  z: cz + 4.6,
  cabin: 1.55,
};

export function elevatorPoint(
  from: BuildingFloorIndex,
  to: BuildingFloorIndex,
  t: number,
) {
  const u = Math.min(1, Math.max(0, t));
  const y0 = floorY(from);
  const y1 = floorY(to);
  return {
    x: ELEVATOR.x,
    y: y0 + (y1 - y0) * u,
    z: ELEVATOR.z,
  };
}

export function nearElevator(x: number, z: number) {
  return Math.hypot(x - ELEVATOR.x, z - ELEVATOR.z) <= ELEVATOR.cabin + 0.35;
}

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

export function floorWanderSpot(floor: BuildingFloorIndex, seed: number) {
  // Fresh random each call so roam never repeats the same loop
  const zonePick = Math.abs(
    (seed * 1103515245 + Math.floor(Math.random() * 1e9)) | 0,
  );
  const u = Math.random();
  const v = Math.random();
  // Floor 0 café — bar stools / tables / entrance
  if (floor === 0) {
    const zones = [
      { x: cx - 1.5, z: cz - 2.2, w: 8, d: 2.5 }, // along bar
      { x: cx - 2, z: cz + 2, w: 7, d: 4 }, // dining rug
      { x: cx - 7, z: cz + 1, w: 3, d: 4 }, // neon wall
      { x: cx + 4, z: cz + 0.5, w: 4, d: 4 }, // east lounge
    ];
    const zone = zones[zonePick % zones.length];
    return {
      x: zone.x - zone.w / 2 + u * zone.w,
      z: zone.z - zone.d / 2 + v * zone.d,
    };
  }
  // Floor 1 gym — roam bags / weights / apron, not just void
  if (floor === 1) {
    const zones = [
      { x: cx - 6, z: cz - 3, w: 8, d: 4 }, // bag wall
      { x: cx + 6, z: cz, w: 6, d: 6 }, // weights
      { x: cx - 1, z: cz + 5.5, w: 8, d: 3 }, // entrance wood
      { x: cx - 1.2, z: cz + 1.8, w: 4, d: 4 }, // near ring
    ];
    const zone = zones[zonePick % zones.length];
    return {
      x: zone.x - zone.w / 2 + u * zone.w,
      z: zone.z - zone.d / 2 + v * zone.d,
    };
  }
  return {
    x: x0 + 2.5 + u * (width - 8),
    z: z0 + 2.2 + v * (depth - 5),
  };
}

export { floorH };
