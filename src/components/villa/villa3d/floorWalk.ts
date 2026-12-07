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
    // Enter from south cutaway looking north at the bar
    spawn: { x: cx - 1.5, z: cz + 3.2, yaw: Math.PI },
  },
  {
    index: 1,
    labelKey: "floor1Label",
    name: "Floor 1 · Candle Gym",
    blurb: "Boxing club — ring center, bags north, weights east. Fights welcome.",
    accent: "#ff3b3b",
    spawn: { x: cx - 1, z: cz + 6.5, yaw: Math.PI },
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
    name: "Floor 3 · Upper",
    blurb: "Upper lounge — sky bar north, sofas, escalator east.",
    accent: "#d6a3ff",
    spawn: { x: cx, z: cz + 3.2, yaw: 0 },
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
