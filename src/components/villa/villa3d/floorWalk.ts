import { BUILDING } from "@/data/venues";

export type BuildingFloorIndex = 0 | 1 | 2 | 3;

export interface BuildingFloorMeta {
  index: BuildingFloorIndex;
  labelKey: "floor0Label" | "floor1Label" | "floor2Label" | "floor3Label";
  name: string;
  blurb: string;
  accent: string;
  /** Spawn on that slab */
  spawn: { x: number; z: number; yaw: number };
}

const { floorH, cx, cz, x0, x1, z0, z1 } = BUILDING;

export const BUILDING_FLOORS: BuildingFloorMeta[] = [
  {
    index: 0,
    labelKey: "floor0Label",
    name: "Ground · Café",
    blurb: "Street café, patio lights, and the entrance hall.",
    accent: "#f0b45a",
    spawn: { x: cx, z: z1 - 4.2, yaw: Math.PI },
  },
  {
    index: 1,
    labelKey: "floor1Label",
    name: "Floor 1 · Residences",
    blurb: "Closed residences — quieter hallways above the café.",
    accent: "#7ec8e3",
    spawn: { x: cx - 2, z: cz + 1.5, yaw: -0.35 },
  },
  {
    index: 2,
    labelKey: "floor2Label",
    name: "Floor 2 · The Villa",
    blurb: "The open lounge — rooms, residents, live drama.",
    accent: "#ff5c39",
    spawn: { x: 0, z: 5.2, yaw: Math.PI },
  },
  {
    index: 3,
    labelKey: "floor3Label",
    name: "Floor 3 · Upper",
    blurb: "Upper residences with a cutaway view over the villa.",
    accent: "#d6a3ff",
    spawn: { x: cx - 3.5, z: cz - 1.5, yaw: 0.55 },
  },
];

export function floorY(index: BuildingFloorIndex) {
  return index * floorH;
}

export function floorEyeY(index: BuildingFloorIndex) {
  return floorY(index) + 1.65;
}

export function floorBounds(index: BuildingFloorIndex) {
  // Floors 2–3 are cutaway — keep player on the open / NW side
  if (index === 2) {
    return {
      minX: x0 + 1.2,
      maxX: x1 - 1.2,
      minZ: z0 + 1.2,
      maxZ: z1 - 1.2,
    };
  }
  if (index === 3) {
    const w = (x1 - x0) * 0.55;
    const d = (z1 - z0) * 0.55;
    return {
      minX: x0 + 1.0,
      maxX: x0 + w - 0.6,
      minZ: z0 + 1.0,
      maxZ: z0 + d - 0.6,
    };
  }
  return {
    minX: x0 + 1.4,
    maxX: x1 - 1.4,
    minZ: z0 + 1.4,
    maxZ: z1 - 1.4,
  };
}

export function getBuildingFloor(index: number) {
  return BUILDING_FLOORS.find((f) => f.index === index);
}
