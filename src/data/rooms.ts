import type { VillaRoom, VillaZone } from "@/lib/types";

export interface RoomDef {
  id: VillaRoom;
  label: string;
  /** Normalized 0–1 bounds inside the 2D field */
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  zones: VillaZone[];
}

export const ROOMS: RoomDef[] = [
  {
    id: "candle-deck",
    label: "Candle Deck",
    x: 0.04,
    y: 0.06,
    w: 0.22,
    h: 0.28,
    color: "#ff8a4c",
    zones: ["villa", "open-floor"],
  },
  {
    id: "wick-cafe",
    label: "Wick Café",
    x: 0.28,
    y: 0.06,
    w: 0.22,
    h: 0.28,
    color: "#e8b86d",
    zones: ["villa", "open-floor"],
  },
  {
    id: "pump-arcade",
    label: "Pump Arcade",
    x: 0.52,
    y: 0.06,
    w: 0.22,
    h: 0.28,
    color: "#ff5c8a",
    zones: ["villa", "open-floor"],
  },
  {
    id: "observatory",
    label: "Observatory",
    x: 0.76,
    y: 0.06,
    w: 0.2,
    h: 0.28,
    color: "#7ec8e3",
    zones: ["villa", "open-floor"],
  },
  {
    id: "server-closet",
    label: "Server Closet",
    x: 0.04,
    y: 0.52,
    w: 0.18,
    h: 0.34,
    color: "#9ae6b4",
    zones: ["villa", "open-floor"],
  },
  {
    id: "dance-rug",
    label: "Dance Rug",
    x: 0.26,
    y: 0.52,
    w: 0.24,
    h: 0.34,
    color: "#d6a3ff",
    zones: ["villa", "open-floor"],
  },
  {
    id: "library",
    label: "The Library",
    x: 0.54,
    y: 0.52,
    w: 0.22,
    h: 0.34,
    color: "#f0c674",
    zones: ["villa", "open-floor"],
  },
  {
    id: "park-bench",
    label: "Park Bench",
    x: 0.78,
    y: 0.52,
    w: 0.18,
    h: 0.34,
    color: "#86efac",
    zones: ["villa", "open-floor", "afterglow"],
  },
  {
    id: "commons",
    label: "The Commons",
    x: 0.28,
    y: 0.36,
    w: 0.4,
    h: 0.14,
    color: "#faf3e8",
    zones: ["villa", "open-floor", "afterglow"],
  },
];

export const ROOM_LABEL: Record<VillaRoom, string> = Object.fromEntries(
  ROOMS.map((r) => [r.id, r.label]),
) as Record<VillaRoom, string>;
