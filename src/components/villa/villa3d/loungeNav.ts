import { ESCALATOR_X } from "@/components/villa/villa3d/escalators";
import { BUILDING, COMMONS_WORLD, VENUES, wx, wz, type VenueRect } from "@/data/venues";
import type { VillaRoom } from "@/lib/types";

/** Agent collision radius on the lounge floor */
export const NAV_R = 0.26;

/** Door opening width matches House RoomShell gap (1.9) */
const DOOR_W = 1.85;
const DOOR_HALF = DOOR_W * 0.5;
/** Keep bodies clear of wall meshes */
const WALL_PAD = 0.38;

export type NavBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

type DoorInfo = {
  id: VillaRoom;
  cx: number;
  doorZ: number;
  /** true = room is north of commons (smaller z) */
  top: boolean;
  inside: { x: number; z: number };
  outside: { x: number; z: number };
  room: NavBounds;
};

function venueBounds(v: VenueRect): NavBounds {
  const x0 = wx(v.x);
  const x1 = wx(v.x + v.w);
  const z0 = wz(v.y);
  const z1 = wz(v.y + v.h);
  return {
    minX: Math.min(x0, x1) + WALL_PAD,
    maxX: Math.max(x0, x1) - WALL_PAD,
    minZ: Math.min(z0, z1) + WALL_PAD,
    maxZ: Math.max(z0, z1) - WALL_PAD,
  };
}

function buildDoors(): DoorInfo[] {
  return VENUES.map((v) => {
    const x0 = wx(v.x);
    const x1 = wx(v.x + v.w);
    const z0 = wz(v.y);
    const z1 = wz(v.y + v.h);
    const cx = (x0 + x1) / 2;
    const top = v.y < 422;
    const doorZ = top ? Math.max(z0, z1) : Math.min(z0, z1);
    const inward = top ? -0.7 : 0.7;
    const outward = top ? 0.7 : -0.7;
    return {
      id: v.id,
      cx,
      doorZ,
      top,
      inside: { x: cx, z: doorZ + inward },
      outside: { x: cx, z: doorZ + outward },
      room: venueBounds(v),
    };
  });
}

export const DOORS = buildDoors();
const DOOR_BY_ID = new Map(DOORS.map((d) => [d.id, d]));

export const COMMONS_NAV: NavBounds = {
  minX: COMMONS_WORLD.x0 + 0.45,
  maxX: Math.max(COMMONS_WORLD.x1 - 0.35, ESCALATOR_X + 1.1),
  minZ: COMMONS_WORLD.z0 + 0.35,
  maxZ: COMMONS_WORLD.z1 - 0.35,
};

function inRect(x: number, z: number, b: NavBounds, r = 0) {
  return (
    x >= b.minX + r &&
    x <= b.maxX - r &&
    z >= b.minZ + r &&
    z <= b.maxZ - r
  );
}

/** Door throat: only the gap is walkable (not the solid wall left/right). */
function inDoorThroat(x: number, z: number, d: DoorInfo) {
  if (Math.abs(x - d.cx) > DOOR_HALF - 0.05) return false;
  if (d.top) {
    // Corridor south of door + first steps into room
    return z >= d.doorZ - 0.85 && z <= COMMONS_WORLD.z0 + 0.15;
  }
  return z <= d.doorZ + 0.85 && z >= COMMONS_WORLD.z1 - 0.15;
}

/**
 * Room interior — door-edge strip is blocked except the centered gap.
 */
function inRoomWalkable(x: number, z: number, d: DoorInfo, r: number) {
  const b = d.room;
  if (!inRect(x, z, b, r * 0.5)) return false;

  // Near the door wall: require door X alignment
  if (d.top) {
    if (z > d.doorZ - 0.75) {
      return Math.abs(x - d.cx) <= DOOR_HALF - 0.1;
    }
  } else if (z < d.doorZ + 0.75) {
    return Math.abs(x - d.cx) <= DOOR_HALF - 0.1;
  }
  return true;
}

/** True if the point sits on walkable lounge floor. */
export function isWalkable(x: number, z: number, r = NAV_R): boolean {
  if (inRect(x, z, COMMONS_NAV, r * 0.25)) return true;
  for (const d of DOORS) {
    if (inDoorThroat(x, z, d)) return true;
    if (inRoomWalkable(x, z, d, r)) return true;
  }
  // Thin escalator approach pad on east bank
  if (
    Math.abs(x - ESCALATOR_X) < 1.3 &&
    z > BUILDING.cz - 4.5 &&
    z < BUILDING.cz + 4.5
  ) {
    return true;
  }
  return false;
}

/**
 * Move with wall sliding. Never tunnels through solid walls —
 * only door gaps connect rooms ↔ commons.
 */
export function resolveMove(
  x: number,
  z: number,
  nx: number,
  nz: number,
  r = NAV_R,
): { x: number; z: number } {
  if (isWalkable(nx, nz, r)) return { x: nx, z: nz };
  if (isWalkable(nx, z, r)) return { x: nx, z };
  if (isWalkable(x, nz, r)) return { x, z: nz };
  // Sub-steps toward target
  for (const t of [0.65, 0.4, 0.2]) {
    const sx = x + (nx - x) * t;
    const sz = z + (nz - z) * t;
    if (isWalkable(sx, sz, r)) return { x: sx, z: sz };
  }
  return { x, z };
}

export function clampNav(x: number, z: number, b: NavBounds) {
  return {
    x: Math.min(b.maxX, Math.max(b.minX, x)),
    z: Math.min(b.maxZ, Math.max(b.minZ, z)),
  };
}

export function pickInBounds(b: NavBounds, seed: number, t: number) {
  const u = ((seed % 997) / 997 + Math.sin(t * 0.17 + seed) * 0.5 + 0.5) % 1;
  const v =
    ((((seed >> 4) % 991) / 991 + Math.cos(t * 0.13 + seed) * 0.5 + 0.5) % 1);
  const p = {
    x: b.minX + (b.maxX - b.minX) * (0.18 + u * 0.64),
    z: b.minZ + (b.maxZ - b.minZ) * (0.18 + v * 0.64),
  };
  // Prefer a verified walkable sample
  if (isWalkable(p.x, p.z, NAV_R)) return p;
  for (let i = 0; i < 8; i++) {
    const px = b.minX + ((seed + i * 17) % 100) / 100 * (b.maxX - b.minX);
    const pz = b.minZ + ((seed + i * 31) % 100) / 100 * (b.maxZ - b.minZ);
    if (isWalkable(px, pz, NAV_R)) return { x: px, z: pz };
  }
  return snapSpawn(p.x, p.z);
}

export function roomNavBounds(room: VillaRoom | "commons"): NavBounds {
  if (room === "commons") return COMMONS_NAV;
  return DOOR_BY_ID.get(room)?.room ?? COMMONS_NAV;
}

export function doorFor(room: VillaRoom): DoorInfo | undefined {
  return DOOR_BY_ID.get(room);
}

export function locateZone(
  x: number,
  z: number,
): VillaRoom | "commons" | "corridor" | null {
  for (const d of DOORS) {
    if (inRoomWalkable(x, z, d, 0)) return d.id;
  }
  for (const d of DOORS) {
    if (inDoorThroat(x, z, d)) return "corridor";
  }
  if (inRect(x, z, COMMONS_NAV, 0)) return "commons";
  return null;
}

/**
 * Build a short waypoint path that only crosses walls via doors.
 */
export function pathTo(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): { x: number; z: number }[] {
  const fromZone = locateZone(fromX, fromZ);
  const toZone = locateZone(toX, toZ);

  if (fromZone && toZone && fromZone === toZone && fromZone !== "corridor") {
    return [{ x: toX, z: toZ }];
  }

  const fromDoor =
    fromZone && fromZone !== "commons" && fromZone !== "corridor"
      ? DOOR_BY_ID.get(fromZone)
      : null;
  const toDoor =
    toZone && toZone !== "commons" && toZone !== "corridor"
      ? DOOR_BY_ID.get(toZone)
      : null;

  const pts: { x: number; z: number }[] = [];

  if (fromDoor) {
    pts.push({ ...fromDoor.inside });
    pts.push({ ...fromDoor.outside });
  }

  if (toDoor) {
    const last = pts[pts.length - 1];
    const fromX0 = last?.x ?? fromX;
    const midZ = (COMMONS_WORLD.z0 + COMMONS_WORLD.z1) * 0.5;
    pts.push({
      x: clampNav(fromX0 * 0.35 + toDoor.outside.x * 0.65, midZ, COMMONS_NAV).x,
      z: midZ,
    });
    pts.push({ ...toDoor.outside });
    pts.push({ ...toDoor.inside });
    pts.push({ x: toX, z: toZ });
  } else {
    const midZ = (COMMONS_WORLD.z0 + COMMONS_WORLD.z1) * 0.5;
    if (fromDoor) {
      pts.push({
        x: clampNav(toX, midZ, COMMONS_NAV).x,
        z: midZ,
      });
    }
    pts.push({ x: toX, z: toZ });
  }

  const cleaned: { x: number; z: number }[] = [];
  for (const p of pts) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(prev.x - p.x, prev.z - p.z) > 0.3) cleaned.push(p);
  }
  return cleaned;
}

/** Snap a spawn into walkable interior. */
export function snapSpawn(x: number, z: number): { x: number; z: number } {
  if (isWalkable(x, z, NAV_R)) return { x, z };
  for (let rad = 0.35; rad < 4; rad += 0.35) {
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const sx = x + Math.cos(ang) * rad;
      const sz = z + Math.sin(ang) * rad;
      if (isWalkable(sx, sz, NAV_R)) return { x: sx, z: sz };
    }
  }
  return {
    x: (COMMONS_NAV.minX + COMMONS_NAV.maxX) * 0.5,
    z: (COMMONS_NAV.minZ + COMMONS_NAV.maxZ) * 0.5,
  };
}
