import { wrapAngle } from "@/components/villa/villa3d/characters/castMotion";

/** A body that walks where it faces: speed and heading both have inertia */
export type Mover = {
  x: number;
  z: number;
  yaw: number;
  /** Forward speed, units per second */
  v: number;
  /** Turn rate, radians per second */
  w: number;
};

export type Neighbour = { x: number; z: number };

const ARRIVE = 0.12;
const PERSONAL = 1.25;

const approach = (from: number, to: number, step: number) =>
  from + Math.sign(to - from) * Math.min(Math.abs(to - from), step);

/** Turn toward a heading with angular acceleration, no snapping */
export function turnToward(m: Mover, yaw: number, maxRate: number, dt: number) {
  const err = wrapAngle(yaw - m.yaw);
  const want = Math.max(-maxRate, Math.min(maxRate, err * 4.5));
  m.w = approach(m.w, want, 16 * dt);
  m.yaw = wrapAngle(m.yaw + m.w * dt);
  return err;
}

/**
 * Walk toward a point: turn first, speed up, ease off, stop on the mark.
 * Movement always follows the facing direction, so bodies never drift sideways.
 */
export function walkToward(
  m: Mover,
  tx: number,
  tz: number,
  maxSpeed: number,
  others: Neighbour[],
  dt: number,
): boolean {
  let dx = tx - m.x;
  let dz = tz - m.z;
  const dist = Math.hypot(dx, dz);
  if (dist < ARRIVE) {
    standStill(m, null, dt);
    return true;
  }
  dx /= dist;
  dz /= dist;

  // Step around people instead of into them
  let ax = 0;
  let az = 0;
  for (const o of others) {
    const ox = m.x - o.x;
    const oz = m.z - o.z;
    const d = Math.hypot(ox, oz);
    if (d > PERSONAL || d < 0.001 || d > dist + 0.3) continue;
    if (-(ox * dx + oz * dz) / d < -0.2) continue;
    const push = ((PERSONAL - d) / PERSONAL) * 1.5;
    const side = ox * dz - oz * dx >= 0 ? 1 : -1;
    ax += (ox / d) * push * 0.6 + dz * side * push;
    az += (oz / d) * push * 0.6 - dx * side * push;
  }

  const running = maxSpeed > 1.6;
  const err = turnToward(
    m,
    Math.atan2(dx + ax, dz + az),
    running ? 2.7 : 3.1,
    dt,
  );
  const aligned = Math.max(0, 1 - Math.abs(err) / 1.3);
  const brake = Math.sqrt(2 * 1.5 * Math.max(0, dist - ARRIVE * 0.5));
  const goal = Math.min(maxSpeed * aligned, brake);
  m.v = approach(m.v, goal, (goal > m.v ? 1.7 : running ? 3.4 : 2.6) * dt);
  m.x += Math.sin(m.yaw) * m.v * dt;
  m.z += Math.cos(m.yaw) * m.v * dt;
  return false;
}

/** Ease to a stop, optionally turning on the spot to face something */
export function standStill(m: Mover, faceYaw: number | null, dt: number) {
  m.v = approach(m.v, 0, 2.8 * dt);
  m.x += Math.sin(m.yaw) * m.v * dt;
  m.z += Math.cos(m.yaw) * m.v * dt;
  if (faceYaw != null && Math.abs(wrapAngle(faceYaw - m.yaw)) > 0.06) {
    turnToward(m, faceYaw, 2.6, dt);
  } else {
    m.w = approach(m.w, 0, 16 * dt);
    m.yaw = wrapAngle(m.yaw + m.w * dt);
  }
}
