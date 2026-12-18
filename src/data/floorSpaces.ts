import type { FloorId } from "@/data/floors";

export interface FloorZone {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  hint: string;
}

export interface FloorProp {
  id: string;
  kind: "desk" | "booth" | "stage" | "screen" | "sofa" | "plant" | "bar" | "pillar";
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY?: number;
}

export interface FloorSpace {
  id: FloorId;
  title: string;
  /** Half-extents of playable box */
  halfW: number;
  halfD: number;
  wallH: number;
  eye: number;
  spawn: { x: number; z: number; yaw: number };
  floorColor: string;
  wallColor: string;
  accent: string;
  fog: string;
  zones: FloorZone[];
  props: FloorProp[];
  /** Character ids that hang out here (subset of cast) */
  residents: string[];
}

export const FLOOR_SPACES: Record<FloorId, FloorSpace> = {
  lobby: {
    id: "lobby",
    title: "The Lobby",
    halfW: 10,
    halfD: 8,
    wallH: 3.2,
    eye: 1.65,
    spawn: { x: 0, z: 5.5, yaw: Math.PI },
    floorColor: "#1a1612",
    wallColor: "#2a221c",
    accent: "#f0b45a",
    fog: "#0c0a08",
    residents: ["doge", "neiro", "pistacio"],
    zones: [
      {
        id: "desk",
        name: "Front desk",
        x: 0,
        z: -4.5,
        w: 4,
        d: 2,
        hint: "Directory and tonight’s episode board",
      },
      {
        id: "lounge",
        name: "Waiting lounge",
        x: -5,
        z: 1,
        w: 3.5,
        d: 3.5,
        hint: "Soft seats. Soft launches.",
      },
      {
        id: "lift",
        name: "Lift bank",
        x: 5.5,
        z: -1,
        w: 2.5,
        d: 4,
        hint: "Take a floor when you’re ready",
      },
    ],
    props: [
      { id: "desk1", kind: "desk", x: 0, z: -4.8, w: 3.2, h: 1.05, d: 1.1 },
      { id: "sofa1", kind: "sofa", x: -5.2, z: 1.2, w: 2.4, h: 0.85, d: 1.1 },
      { id: "plant1", kind: "plant", x: 3.8, z: 4.5, w: 0.5, h: 1.4, d: 0.5 },
      { id: "pillar1", kind: "pillar", x: -7.5, z: -5.5, w: 0.55, h: 3, d: 0.55 },
      { id: "pillar2", kind: "pillar", x: 7.5, z: -5.5, w: 0.55, h: 3, d: 0.55 },
      { id: "screen1", kind: "screen", x: 0, z: -7.3, w: 4.5, h: 1.6, d: 0.12 },
    ],
  },
  villa: {
    id: "villa",
    title: "The Villa",
    halfW: 12,
    halfD: 9,
    wallH: 3.1,
    eye: 1.65,
    spawn: { x: 0, z: 6.5, yaw: Math.PI },
    floorColor: "#18140f",
    wallColor: "#262018",
    accent: "#ff5c39",
    fog: "#0b0908",
    residents: ["doge", "pepe", "shib", "bonk", "brett", "popcat", "mog", "floki"],
    zones: [
      {
        id: "commons",
        name: "The Commons",
        x: 0,
        z: 0,
        w: 6,
        d: 5,
        hint: "Main hangout, alliances form here",
      },
      {
        id: "cafe",
        name: "Wick Café",
        x: -7,
        z: -3,
        w: 4,
        d: 4,
        hint: "Foam wars and soft smirks",
      },
      {
        id: "arcade",
        name: "Pump Arcade",
        x: 7,
        z: -3,
        w: 4,
        d: 4,
        hint: "Chaos with a scoreboard",
      },
      {
        id: "library",
        name: "The Library",
        x: 7,
        z: 4,
        w: 4,
        d: 3.5,
        hint: "Quiet plots, loud feelings",
      },
    ],
    props: [
      { id: "sofa-c", kind: "sofa", x: 0, z: 0.5, w: 3.2, h: 0.9, d: 1.2 },
      { id: "bar-cafe", kind: "bar", x: -7, z: -4.2, w: 3, h: 1.1, d: 0.9 },
      { id: "arcade1", kind: "screen", x: 7.5, z: -4.5, w: 2.2, h: 1.5, d: 0.15 },
      { id: "shelf", kind: "desk", x: 7.2, z: 4.5, w: 2.8, h: 1.8, d: 0.55 },
      { id: "plant-v", kind: "plant", x: -3, z: 5.5, w: 0.45, h: 1.3, d: 0.45 },
      { id: "pillar-v1", kind: "pillar", x: -4, z: -2, w: 0.45, h: 2.9, d: 0.45 },
      { id: "pillar-v2", kind: "pillar", x: 4, z: -2, w: 0.45, h: 2.9, d: 0.45 },
    ],
  },
  confessional: {
    id: "confessional",
    title: "The Confessional",
    halfW: 9,
    halfD: 7,
    wallH: 3,
    eye: 1.65,
    spawn: { x: 0, z: 5, yaw: Math.PI },
    floorColor: "#141018",
    wallColor: "#221a28",
    accent: "#d6a3ff",
    fog: "#0a0810",
    residents: ["wojak", "mog", "pepe", "pistacio"],
    zones: [
      {
        id: "booth-a",
        name: "Booth A",
        x: -4.5,
        z: -2,
        w: 3,
        d: 3.5,
        hint: "Private take · red light hot",
      },
      {
        id: "booth-b",
        name: "Booth B",
        x: 0,
        z: -2,
        w: 3,
        d: 3.5,
        hint: "Reactions · no notes",
      },
      {
        id: "booth-c",
        name: "Booth C",
        x: 4.5,
        z: -2,
        w: 3,
        d: 3.5,
        hint: "Episode cuts live here",
      },
      {
        id: "control",
        name: "Control desk",
        x: 0,
        z: 3.5,
        w: 5,
        d: 2,
        hint: "Feed board + timestamps",
      },
    ],
    props: [
      { id: "booth1", kind: "booth", x: -4.5, z: -2.2, w: 2.4, h: 2.4, d: 2.6 },
      { id: "booth2", kind: "booth", x: 0, z: -2.2, w: 2.4, h: 2.4, d: 2.6 },
      { id: "booth3", kind: "booth", x: 4.5, z: -2.2, w: 2.4, h: 2.4, d: 2.6 },
      { id: "ctrl", kind: "desk", x: 0, z: 4, w: 4, h: 1.05, d: 1.2 },
      { id: "mon", kind: "screen", x: 0, z: 5.5, w: 3.5, h: 1.4, d: 0.1 },
    ],
  },
  arena: {
    id: "arena",
    title: "The Arena",
    halfW: 11,
    halfD: 9,
    wallH: 4,
    eye: 1.65,
    spawn: { x: 0, z: 7, yaw: Math.PI },
    floorColor: "#160e10",
    wallColor: "#2a1418",
    accent: "#ff5c8a",
    fog: "#0c0708",
    residents: ["pepe", "bonk", "brett", "popcat", "spx", "shib"],
    zones: [
      {
        id: "ring",
        name: "Clash ring",
        x: 0,
        z: -1,
        w: 7,
        d: 5,
        hint: "Two marks. One storyline.",
      },
      {
        id: "stands-l",
        name: "Left stands",
        x: -7.5,
        z: 1,
        w: 3,
        d: 6,
        hint: "Crowd reactions · fiction only",
      },
      {
        id: "stands-r",
        name: "Right stands",
        x: 7.5,
        z: 1,
        w: 3,
        d: 6,
        hint: "Rival chants",
      },
    ],
    props: [
      { id: "stage", kind: "stage", x: 0, z: -1.2, w: 6.5, h: 0.35, d: 4.5 },
      { id: "mark-a", kind: "pillar", x: -2.2, z: -1.2, w: 0.35, h: 0.15, d: 0.35 },
      { id: "mark-b", kind: "pillar", x: 2.2, z: -1.2, w: 0.35, h: 0.15, d: 0.35 },
      { id: "board", kind: "screen", x: 0, z: -7.5, w: 6, h: 2.2, d: 0.15 },
      { id: "bleacher-l", kind: "desk", x: -8, z: 1, w: 1.2, h: 1.6, d: 5 },
      { id: "bleacher-r", kind: "desk", x: 8, z: 1, w: 1.2, h: 1.6, d: 5 },
    ],
  },
  observatory: {
    id: "observatory",
    title: "The Observatory",
    halfW: 9,
    halfD: 9,
    wallH: 3.6,
    eye: 1.65,
    spawn: { x: 0, z: 6, yaw: Math.PI },
    floorColor: "#0e1418",
    wallColor: "#1a242c",
    accent: "#7ec8e3",
    fog: "#070b10",
    residents: ["spx", "floki", "wojak", "neiro"],
    zones: [
      {
        id: "dome",
        name: "Dome center",
        x: 0,
        z: 0,
        w: 5,
        d: 5,
        hint: "Mood boards orbit here",
      },
      {
        id: "tape",
        name: "Personality tape",
        x: -5.5,
        z: -3,
        w: 3.5,
        d: 3,
        hint: "Mock market → fictional vibes",
      },
      {
        id: "timeline",
        name: "Event timeline",
        x: 5.5,
        z: -3,
        w: 3.5,
        d: 3,
        hint: "Season beats on glass",
      },
    ],
    props: [
      { id: "console", kind: "desk", x: 0, z: 1.5, w: 3.5, h: 1.0, d: 1.3 },
      { id: "scr1", kind: "screen", x: -5.5, z: -5.5, w: 3, h: 1.8, d: 0.12 },
      { id: "scr2", kind: "screen", x: 5.5, z: -5.5, w: 3, h: 1.8, d: 0.12 },
      { id: "scr3", kind: "screen", x: 0, z: -7.5, w: 4, h: 2, d: 0.12 },
      { id: "scope", kind: "pillar", x: 0, z: -1, w: 0.7, h: 2.2, d: 0.7 },
    ],
  },
  rooftop: {
    id: "rooftop",
    title: "The Reunion",
    halfW: 11,
    halfD: 8,
    wallH: 2.2,
    eye: 1.65,
    spawn: { x: 0, z: 5.5, yaw: Math.PI },
    floorColor: "#161210",
    wallColor: "#2a2218",
    accent: "#6ed9a0",
    fog: "#0a0908",
    residents: ["doge", "spx", "shib", "brett", "pepe", "bonk"],
    zones: [
      {
        id: "stage",
        name: "Season stage",
        x: 0,
        z: -3,
        w: 7,
        d: 3.5,
        hint: "Reunions and soft finales",
      },
      {
        id: "rail",
        name: "Sky rail",
        x: 0,
        z: 5.5,
        w: 10,
        d: 1.5,
        hint: "City glow · no trading",
      },
      {
        id: "bar",
        name: "Night bar",
        x: -6.5,
        z: 0,
        w: 3,
        d: 3,
        hint: "Alliances toast here",
      },
    ],
    props: [
      { id: "stage-r", kind: "stage", x: 0, z: -3.2, w: 6.5, h: 0.4, d: 3.2 },
      { id: "bar-r", kind: "bar", x: -6.5, z: 0.2, w: 2.6, h: 1.15, d: 1.1 },
      { id: "sofa-r", kind: "sofa", x: 5.5, z: 1, w: 2.8, h: 0.85, d: 1.1 },
      { id: "plant-r1", kind: "plant", x: -8.5, z: -4, w: 0.5, h: 1.5, d: 0.5 },
      { id: "plant-r2", kind: "plant", x: 8.5, z: -4, w: 0.5, h: 1.5, d: 0.5 },
      { id: "rail-l", kind: "desk", x: -9.5, z: 5.5, w: 0.25, h: 1.1, d: 4 },
      { id: "rail-r", kind: "desk", x: 9.5, z: 5.5, w: 0.25, h: 1.1, d: 4 },
    ],
  },
};

export function getFloorSpace(id: string): FloorSpace | undefined {
  return FLOOR_SPACES[id as FloorId];
}
