import type { VillaRoom } from "@/lib/types";

/** Layout units match the common “lounge dollhouse” grid proportions. */
export const LAYOUT = {
  F: 0.02,
  OX: 21,
  OZ: 13.2,
  commons: { x: 105, y: 422, w: 1903, h: 475 },
};

export function wx(x: number) {
  return x * LAYOUT.F - LAYOUT.OX;
}
export function wz(y: number) {
  return y * LAYOUT.F - LAYOUT.OZ;
}

export interface VenueRect {
  id: VillaRoom;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** CANDLE CRUSH venues — same grid structure, original names */
export const VENUES: VenueRect[] = [
  { id: "candle-deck", name: "Candle Deck", x: 105, y: 92, w: 368, h: 251 },
  { id: "wick-cafe", name: "Wick Café", x: 617, y: 92, w: 368, h: 251 },
  { id: "pump-arcade", name: "Pump Arcade", x: 1129, y: 92, w: 368, h: 251 },
  { id: "observatory", name: "Observatory", x: 1641, y: 92, w: 368, h: 251 },
  { id: "server-closet", name: "Server Closet", x: 105, y: 977, w: 368, h: 251 },
  { id: "dance-rug", name: "Dance Rug", x: 617, y: 977, w: 368, h: 251 },
  { id: "library", name: "The Library", x: 1129, y: 977, w: 368, h: 251 },
  { id: "park-bench", name: "Park Bench", x: 1641, y: 977, w: 368, h: 251 },
];

export const COMMONS_WORLD = {
  x0: wx(LAYOUT.commons.x),
  x1: wx(LAYOUT.commons.x + LAYOUT.commons.w),
  z0: wz(LAYOUT.commons.y),
  z1: wz(LAYOUT.commons.y + LAYOUT.commons.h),
};

/** Multi-story villa shell — current lounge lives on Floor 2 */
export const BUILDING = {
  floorH: 3.45,
  loungeFloor: 2,
  floors: 4, // 0 café · 1 residences · 2 villa · 3 upper
  x0: -19.35,
  x1: 19.45,
  z0: -11.85,
  z1: 11.95,
  get loungeY() {
    return this.loungeFloor * this.floorH;
  },
  get width() {
    return this.x1 - this.x0;
  },
  get depth() {
    return this.z1 - this.z0;
  },
  get cx() {
    return (this.x0 + this.x1) / 2;
  },
  get cz() {
    return (this.z0 + this.z1) / 2;
  },
};
