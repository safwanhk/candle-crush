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
    name: "Ground · Candle Café",
    blurb: "Coffee & cocktail bar — neon west, brick north, stools at the L-bar.",
    accent: "#f0b45a",
    // At the bar, looking south across the tables
    spawn: { x: cx - 0.4, z: cz - 2.4, yaw: Math.PI },
  },
  {
    index: 1,
    labelKey: "floor1Label",
    name: "Floor 1 · Candle Gym",
    blurb: "Boxing club — ring center, bags north, weights east. Fights welcome.",
    accent: "#ff3b3b",
    spawn: { x: cx, z: cz - 1.2, yaw: Math.PI },
  },
  {
    index: 2,
    labelKey: "floor2Label",
    name: "Floor 2 · The Villa",
    blurb: "Main lounge — commons, rooms, live drama.",
    accent: "#ff5c39",
    spawn: { x: 0, z: 5.2, yaw: Math.PI },
  },
  {
    index: 3,
    labelKey: "floor3Label",
    name: "Floor 3 · Sky Lounge",
    blurb: "Sky bar, velvet sofas, city quiet. Elevator on the east.",
    accent: "#d6a3ff",
    spawn: { x: cx - 2, z: cz - 1.2, yaw: Math.PI },
  },
];

export function floorY(index: BuildingFloorIndex) {
  return index * floorH;
}

export function floorEyeY(index: BuildingFloorIndex) {
  return floorY(index) + 1.65;
}

export function floorBounds(_index: BuildingFloorIndex) {
  // All floors are open cutaways — full pad walkable like Floor 2
  return {
    minX: x0 + 1.2,
    maxX: x1 - 1.2,
    minZ: z0 + 1.2,
    maxZ: z1 - 1.2,
  };
}

export function getBuildingFloor(index: number) {
  return BUILDING_FLOORS.find((f) => f.index === index);
}
