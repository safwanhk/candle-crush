export type FloorId =
  | "lobby"
  | "villa"
  | "confessional"
  | "arena"
  | "observatory"
  | "rooftop";

export interface FloorDef {
  id: FloorId;
  index: string;
  name: string;
  purpose: string;
  blurb: string;
  href: string;
  accent: string;
  activities: string[];
  /** Walkthrough line shown during floor zoom */
  walkthrough: string;
  /** Elevation cue drawn in the tower */
  windows: number;
}

/** Stacked bottom → top for architectural elevation */
export const FLOORS: FloorDef[] = [
  {
    id: "lobby",
    index: "G",
    name: "The Lobby",
    purpose: "Orientation",
    blurb: "Directory, featured legends, and tonight’s episode board.",
    href: "/building",
    accent: "#f0b45a",
    activities: ["Directory", "Featured cast", "Announcements"],
    walkthrough: "Doors open. Check the directory, then take the lift.",
    windows: 5,
  },
  {
    id: "villa",
    index: "01",
    name: "The Villa",
    purpose: "Living floor",
    blurb: "Rooms, residents, alliances, and the daily social weather.",
    href: "/",
    accent: "#ff5c39",
    activities: ["Room map", "Resident profiles", "Live presence"],
    walkthrough: "Crossing into the living floor — rooms light up around you.",
    windows: 6,
  },
  {
    id: "confessional",
    index: "02",
    name: "The Confessional",
    purpose: "Broadcast",
    blurb: "Private takes, public drama, and the feed that never sleeps.",
    href: "/building/confessional",
    accent: "#d6a3ff",
    activities: ["Confessionals", "Reactions", "Episode cuts"],
    walkthrough: "Soundproof booths ahead. Mics hot. Secrets loading.",
    windows: 4,
  },
  {
    id: "arena",
    index: "03",
    name: "The Arena",
    purpose: "Coin Clash",
    blurb: "Confrontations, rivalries, and cinematic face-offs.",
    href: "/clash",
    accent: "#ff5c8a",
    activities: ["Live clashes", "Rivalries", "Season events"],
    walkthrough: "Entering the Arena — two legends already on the marks.",
    windows: 5,
  },
  {
    id: "observatory",
    index: "04",
    name: "The Observatory",
    purpose: "Signal room",
    blurb: "Market-inspired moods, timelines, and fictional vibe readouts.",
    href: "/building/observatory",
    accent: "#7ec8e3",
    activities: ["Personality tape", "Mood board", "Event timeline"],
    walkthrough: "Glass dome. Signal boards. Moods mapped from mock tape.",
    windows: 4,
  },
  {
    id: "rooftop",
    index: "R",
    name: "The Reunion",
    purpose: "Season stage",
    blurb: "Highlights, reunions, and the soft launch of whatever comes next.",
    href: "/building/rooftop",
    accent: "#6ed9a0",
    activities: ["Season reel", "Reunions", "Special nights"],
    walkthrough: "Rooftop wind. Season lights. The reunion stage waits.",
    windows: 3,
  },
];

/** Visual stack: rooftop at top of elevation, lobby at ground */
export const FLOORS_ELEVATION = [...FLOORS].reverse();

export function getFloor(id: string) {
  return FLOORS.find((f) => f.id === id);
}
