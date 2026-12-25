import {
  CAFE_CAST,
  CAFE_SCRIPTS,
  DUOS,
  GYM_BETS,
  GYM_CAST,
  GYM_FIGHT,
  GYM_RESULT,
  ROOM_SCRIPTS,
  SOFA_CAST,
  SOFA_SCRIPTS,
  type Line,
  type Mood,
  type Script,
  type TourRoom,
} from "@/data/villaScenes";
import type { CharacterId } from "@/lib/types";
import {
  SIT_BACK,
  type CastActivity,
  wrapAngle,
} from "@/components/villa/villa3d/characters/castMotion";
import {
  standStill,
  turnToward,
  walkToward,
  type Mover,
} from "@/components/villa/villa3d/characters/castLocomotion";
import type { BuildingFloorIndex } from "@/components/villa/villa3d/floorWalk";
import { GYM_RING } from "@/components/villa/villa3d/gymRing";
import type { WalkPose } from "@/lib/walkPose";

/**
 * Stages life in the villa: a café table, a boxing night with two betting
 * fans, the sofas in the centre, and friends touring the rooms. Positions
 * follow the furniture in blender/tower.py.
 */

/** What the figure should be doing this frame */
export type Stage = {
  activity: CastActivity;
  seated: boolean;
  seatY: number;
  ledge: number;
  speaking: boolean;
  gloves: boolean;
  lookYaw: number | null;
  /** Colours the speech bubble */
  tone: "talk" | "fight";
};

export type Actor = Mover & {
  id: CharacterId;
  speed: number;
  floor: BuildingFloorIndex;
  bubble: string | null;
  moving: boolean;
  stage: Stage | null;
};

type Point = { x: number; z: number };
/** Where to stand, which way to face, and the seat behind if there is one */
type Spot = Point & {
  yaw: number;
  seat?: { y: number; ledge: number };
  activity?: CastActivity;
  /** A clear point to pass between the door and this spot */
  via?: Point;
};

const PI = Math.PI;
const heading = (from: Point, to: Point) =>
  Math.atan2(to.x - from.x, to.z - from.z);
const pick = <T,>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];

export const idleStage = (): Stage => ({
  activity: "idle",
  seated: false,
  seatY: 0.48,
  ledge: 0.2,
  speaking: false,
  gloves: false,
  lookYaw: null,
  tone: "talk",
});

/** A seat with hips at (x, z), facing yaw. Actors stand just in front of it. */
function seatAt(x: number, z: number, yaw: number, y: number, ledge: number): Spot {
  return {
    x: x + Math.sin(yaw) * SIT_BACK,
    z: z + Math.cos(yaw) * SIT_BACK,
    yaw,
    seat: { y, ledge },
  };
}

/** Seat on a sofa placed at (x, z, ry), `side` metres along it */
function onSofa(x: number, z: number, ry: number, side: number): Spot {
  const back = -0.02;
  return seatAt(
    x + Math.cos(ry) * side + Math.sin(ry) * back,
    z - Math.sin(ry) * side + Math.cos(ry) * back,
    ry,
    0.478,
    0.45,
  );
}

/* ------------------------------------------------------------ Conversation */

/** Plays scripts line by line, leaving time to read each one */
class Talk {
  who: number | null = null;
  text = "";
  mood: Mood = "calm";
  /** Nothing left to say */
  done = false;
  private lines: Script = [];
  private i = 0;
  private until = 0;

  start(script: Script, t: number, wait = 0.6) {
    this.lines = script;
    this.i = 0;
    this.who = null;
    this.done = false;
    this.until = t + wait;
  }

  tick(t: number) {
    if (this.done || t < this.until) return;
    if (this.who !== null) {
      // A breath between lines, so replies feel like replies
      this.who = null;
      this.until = t + 0.35 + Math.random() * 0.4;
      this.done = this.i >= this.lines.length;
      return;
    }
    const line: Line | undefined = this.lines[this.i++];
    if (!line) {
      this.done = true;
      return;
    }
    [this.who, this.text] = line;
    this.mood = line[2] ?? "calm";
    this.until = t + 1.5 + this.text.length * 0.062;
  }
}

/** Every script once before any repeats */
class Playlist {
  private left: Script[] = [];
  constructor(private readonly all: readonly Script[]) {}
  next(): Script {
    if (!this.left.length) this.left = [...this.all];
    return this.left.splice(Math.floor(Math.random() * this.left.length), 1)[0];
  }
}

const moodActivity = (mood: Mood): CastActivity =>
  mood === "calm" ? "talk" : mood;

type Tick = {
  get: (id: CharacterId) => Actor;
  t: number;
  dt: number;
  visitor: WalkPose | null;
  /** What someone says on noticing the visitor */
  notice: (id: CharacterId) => string;
  /** Who the visitor is chatting with */
  talkingTo: CharacterId | null;
};

/** Face the visitor when they come right up, otherwise null */
function glance(a: Actor, visitor: WalkPose | null, range = 2.4) {
  if (!visitor || visitor.floor !== a.floor) return null;
  if (Math.hypot(visitor.x - a.x, visitor.z - a.z) > range) return null;
  const yaw = heading(a, visitor);
  return Math.abs(wrapAngle(yaw - a.yaw)) < 1.5 ? yaw : null;
}

/** Ease onto the exact mark and heading; true once settled */
function settle(a: Actor, s: Point & { yaw: number }, dt: number) {
  const k = Math.min(1, dt * 5);
  a.x += (s.x - a.x) * k;
  a.z += (s.z - a.z) * k;
  a.v = 0;
  if (Math.abs(wrapAngle(s.yaw - a.yaw)) > 0.05) turnToward(a, s.yaw, 2.8, dt);
  else {
    a.w = 0;
    a.yaw += wrapAngle(s.yaw - a.yaw) * k;
  }
  a.moving = false;
  return (
    Math.hypot(s.x - a.x, s.z - a.z) < 0.05 &&
    Math.abs(wrapAngle(s.yaw - a.yaw)) < 0.12
  );
}

/** Ease two bodies apart when they come closer than `gap` */
function keepApart(a: Actor, b: Actor, gap: number, step: number) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz) || 0.001;
  if (d >= gap) return;
  const push = Math.min((gap - d) / 2, step);
  a.x -= (dx / d) * push;
  a.z -= (dz / d) * push;
  b.x += (dx / d) * push;
  b.z += (dz / d) * push;
}

interface Scene {
  readonly cast: readonly CharacterId[];
  place(a: Actor, i: number): void;
  tick(c: Tick): void;
}

function putAt(a: Actor, s: Spot, floor: BuildingFloorIndex) {
  a.floor = floor;
  a.x = s.x;
  a.z = s.z;
  a.yaw = s.yaw;
  a.v = 0;
  a.w = 0;
  a.stage = idleStage();
  if (s.seat) {
    a.stage.seated = true;
    a.stage.seatY = s.seat.y;
    a.stage.ledge = s.seat.ledge;
  }
}

/* ------------------------------------------------- Sitting round a table */

class SeatedScene implements Scene {
  private readonly talk = new Talk();
  private readonly list: Playlist;
  private nextAt = 2;

  constructor(
    readonly cast: readonly CharacterId[],
    private readonly spots: readonly Spot[],
    private readonly floor: BuildingFloorIndex,
    scripts: readonly Script[],
  ) {
    this.list = new Playlist(scripts);
    this.talk.done = true;
  }

  place(a: Actor, i: number) {
    putAt(a, this.spots[i], this.floor);
  }

  tick({ get, t, visitor }: Tick) {
    const { talk } = this;
    const before = talk.done;
    talk.tick(t);
    if (talk.done && !before) this.nextAt = t + 3 + Math.random() * 5;
    if (talk.done && t >= this.nextAt) talk.start(this.list.next(), t);

    const actors = this.cast.map(get);
    const speaker = talk.who === null ? null : actors[talk.who];
    actors.forEach((a, i) => {
      const s = a.stage!;
      const speaking = talk.who === i;
      s.speaking = speaking;
      s.activity = speaking ? moodActivity(talk.mood) : speaker ? "talk" : "sit";
      s.tone = "talk";
      a.bubble = speaking ? talk.text : null;
      a.moving = false;
      // Listeners watch whoever speaks; the speaker addresses the group
      const other = speaker && !speaking ? speaker : actors[i === 0 ? 1 : 0];
      s.lookYaw =
        glance(a, visitor, 1.7) ?? (speaker ? heading(a, other) : null);
    });
  }
}

/* --------------------------------------------------------- Boxing night */

type Phase = "bets" | "fight" | "result";
const PHASE_SEC: Record<Phase, number> = { bets: 15, fight: 27, result: 11 };
/** Closest two boxers may stand */
const REACH = 1;

class GymScene implements Scene {
  readonly cast = GYM_CAST;
  private readonly talk = new Talk();
  private readonly bets = new Playlist(GYM_BETS);
  private readonly calls = new Playlist(GYM_FIGHT);
  private readonly results = GYM_RESULT.map((r) => new Playlist(r));
  private phase: Phase = "fight";
  private until = PHASE_SEC.fight;
  private winner = 0;
  private started = false;
  private onMark = [false, false];

  private readonly corners: Spot[] = [-1, 1].map((s) => ({
    x: GYM_RING.cx + s * 1.6,
    z: GYM_RING.cz - s * 1.6,
    yaw: heading({ x: s, z: -s }, { x: 0, z: 0 }),
  }));
  /** Ringside, on the side the visitor arrives from */
  private readonly fans: Spot[] = [1.05, -0.45].map((x) => ({
    x: GYM_RING.cx + x + 0.2,
    z: GYM_RING.cz - 3.95,
    yaw: 0,
  }));

  place(a: Actor, i: number) {
    putAt(a, i < 2 ? this.boxerMark(i, 0) : this.fans[i - 2], 1);
    a.stage!.gloves = i < 2;
  }

  /** Circling point of boxer i, always facing the other across the centre */
  private boxerMark(i: number, t: number): Spot {
    const s = i === 0 ? 1 : -1;
    const ang = t * 0.38 + Math.sin(t * 0.23) * 0.9 + 0.6;
    const half = REACH / 2 + Math.max(0, Math.sin(t * 0.9)) * 0.16;
    const x = GYM_RING.cx + Math.cos(t * 0.31) * 0.6;
    const z = GYM_RING.cz + Math.sin(t * 0.37) * 0.6;
    return {
      x: x + Math.cos(ang) * half * s,
      z: z + Math.sin(ang) * half * s,
      yaw: Math.atan2(-Math.cos(ang) * s, -Math.sin(ang) * s),
    };
  }

  private enter(phase: Phase, t: number) {
    this.phase = phase;
    this.until = t + PHASE_SEC[phase];
    this.onMark = [false, false];
    if (phase === "result") this.winner = Math.random() < 0.5 ? 0 : 1;
    const list =
      phase === "bets"
        ? this.bets
        : phase === "fight"
          ? this.calls
          : this.results[this.winner];
    this.talk.start(list.next(), t, phase === "result" ? 0.25 : 0.7);
  }

  tick({ get, t, dt, visitor }: Tick) {
    if (!this.started) {
      this.started = true;
      this.enter("fight", t);
      this.onMark = [true, true];
    } else if (t >= this.until) {
      this.enter(
        this.phase === "bets"
          ? "fight"
          : this.phase === "fight"
            ? "result"
            : "bets",
        t,
      );
    }
    const { talk, phase } = this;
    talk.tick(t);
    if (talk.done && phase === "fight") talk.start(this.calls.next(), t, 0.8);

    const actors = this.cast.map(get);
    for (const i of [0, 1]) this.box(actors[i], actors[1 - i], i, t, dt);
    keepApart(actors[0], actors[1], REACH * 0.92, 1.4 * dt);
    for (const i of [2, 3]) {
      this.watch(actors[i], actors[5 - i], actors, i, dt, visitor);
    }
    actors.forEach((a, i) => {
      const speaking = talk.who === i;
      a.stage!.speaking = speaking;
      a.stage!.tone = "fight";
      a.bubble = speaking ? talk.text : null;
    });
  }

  private box(a: Actor, other: Actor, i: number, t: number, dt: number) {
    const s = a.stage!;
    s.gloves = true;
    s.lookYaw = null;
    if (this.phase === "result") {
      settle(a, { x: a.x, z: a.z, yaw: heading(a, other) }, dt);
      s.activity = i === this.winner ? "cheer" : "slump";
      return;
    }
    if (this.phase === "fight" && this.onMark[i]) {
      // Footwork: glide with the circle, eyes on the opponent
      const m = this.boxerMark(i, t);
      const dx = m.x - a.x;
      const dz = m.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.001) {
        const step = Math.min(d, Math.min(0.8, d * 2.6) * dt);
        a.x += (dx / d) * step;
        a.z += (dz / d) * step;
      }
      a.v = 0;
      turnToward(a, heading(a, other), 3, dt);
      s.activity = this.onMark[1 - i] ? "fight" : "idle";
      return;
    }
    // To the corner between rounds, back to the middle at the bell
    const goal = this.phase === "bets" ? this.corners[i] : this.boxerMark(i, t);
    s.activity = "idle";
    if (Math.hypot(goal.x - a.x, goal.z - a.z) > (this.phase === "bets" ? 0.2 : 0.4)) {
      a.moving = !walkToward(a, goal.x, goal.z, 1.15, [], dt);
      return;
    }
    if (this.phase === "fight") this.onMark[i] = true;
    else settle(a, goal, dt);
  }

  private watch(
    a: Actor,
    rival: Actor,
    actors: Actor[],
    i: number,
    dt: number,
    visitor: WalkPose | null,
  ) {
    const { talk, phase } = this;
    const s = a.stage!;
    const mark = this.fans[i - 2];
    const speaking = talk.who === i;
    const arguing = talk.who === 5 - i;
    const mid = {
      x: (actors[0].x + actors[1].x) / 2,
      z: (actors[0].z + actors[1].z) / 2,
    };
    const ring = heading(a, mid);
    const toRival = ring + wrapAngle(heading(a, rival) - ring) * 0.62;
    settle(a, { ...mark, yaw: speaking || arguing ? toRival : ring }, dt);
    s.lookYaw =
      speaking || arguing ? heading(a, rival) : glance(a, visitor, 1.8);
    if (phase === "result") {
      s.activity = this.winner === i - 2 ? "cheer" : speaking ? "rage" : "slump";
    } else if (speaking) {
      s.activity = moodActivity(talk.mood);
    } else {
      s.activity = arguing && talk.mood === "rage" ? "rage" : "talk";
    }
  }
}

/* -------------------------------------------------- Friends on a tour */

/** Room centre and which side of the villa its door is on */
const ROOM_AT: Record<TourRoom, { x: number; side: -1 | 1 }> = {
  "candle-deck": { x: -15.22, side: -1 },
  "pump-arcade": { x: 5.26, side: -1 },
  observatory: { x: 15.5, side: -1 },
  "dance-rug": { x: -4.98, side: 1 },
  library: { x: 5.26, side: 1 },
  "park-bench": { x: 15.5, side: 1 },
};
const DOOR_Z = 6.34;
/** Clear aisle between the centre sofas and the gallery benches */
const LANE_Z = 3.1;

/** Spots are written in room space: door at the origin, room toward -z */
function inRoom(room: TourRoom, s: Spot): Spot {
  const { x, side } = ROOM_AT[room];
  const flip = (p: Point): Point =>
    side < 0
      ? { x: x + p.x, z: -DOOR_Z + p.z }
      : { x: x - p.x, z: DOOR_Z - p.z };
  return {
    ...s,
    ...flip(s),
    yaw: side < 0 ? s.yaw : s.yaw + PI,
    via: s.via && flip(s.via),
  };
}

const TOUR: Record<TourRoom, readonly [Spot, Spot]> = {
  library: [
    { ...onSofa(-0.95, -3.7, 0.25, 0.05), via: { x: -1.15, z: -1.7 } },
    { ...onSofa(0.95, -3.7, -0.25, -0.05), via: { x: 1.15, z: -1.7 } },
  ],
  "pump-arcade": [
    { x: -2.42, z: -1.67, yaw: -PI / 2, activity: "play" },
    { x: -2.42, z: -2.49, yaw: -PI / 2, activity: "play" },
  ],
  "candle-deck": [
    { ...onSofa(-2.2, -3.9, 0, 0.1), via: { x: -1.95, z: -1.6 } },
    { ...onSofa(2.2, -3.9, 0, -0.1), via: { x: 1.95, z: -1.6 } },
  ],
  "park-bench": [
    { ...seatAt(-1.86, -2.6, PI / 2, 0.488, 0.2), via: { x: 0, z: -1.6 } },
    { ...seatAt(1.86, -2.6, -PI / 2, 0.488, 0.2), via: { x: 0, z: -1.6 } },
  ],
  "dance-rug": [
    { x: -0.75, z: -2.1, yaw: 0.5, activity: "dance" },
    { x: 0.75, z: -2.1, yaw: -0.5, activity: "dance" },
  ],
  observatory: [
    { x: 0.3, z: -2.45, yaw: PI, via: { x: 1.0, z: -1.4 } },
    { x: -0.85, z: -2.7, yaw: PI - 0.7, via: { x: -1.0, z: -1.4 } },
  ],
};
for (const room of Object.keys(TOUR) as TourRoom[]) {
  const [a, b] = TOUR[room];
  TOUR[room] = [inRoom(room, a), inRoom(room, b)];
}

/** From a spot to its door and out into the aisle */
function wayOut(room: TourRoom, s: Spot): Point[] {
  const { x, side } = ROOM_AT[room];
  // The hearth sofa stands right outside the eastern doors
  const lane = x > 12 ? 13 : x;
  return [
    ...(s.via ? [s.via] : []),
    { x, z: side * (DOOR_Z + 0.55) },
    { x, z: side * 5.35 },
    ...(lane === x ? [] : [{ x: lane, z: side * 4.9 }]),
    { x: lane, z: side * LANE_Z },
  ];
}

/** In the open hall, walkers stay clear of the furniture */
function stayInAisle(a: Actor) {
  if (Math.abs(a.z) > 4.6) return;
  const atDoor = Object.values(ROOM_AT).some((r) => Math.abs(a.x - r.x) < 1.2);
  if (atDoor || a.x > 12.6) return;
  a.z = Math.max(-3.65, Math.min(3.65, a.z));
  // ... and of the sofas in the middle
  if (Math.abs(a.x) < 2.6 && Math.abs(a.z) > 1.2) {
    a.z = Math.sign(a.z) * Math.max(2.6, Math.abs(a.z));
  }
}

function route(from: TourRoom, i: 0 | 1, to: TourRoom): Point[] {
  const out = wayOut(from, TOUR[from][i]);
  const back = wayOut(to, TOUR[to][i]).reverse();
  const a = ROOM_AT[from];
  const b = ROOM_AT[to];
  if (a.side === b.side) return [...out, ...back];
  // Round the sofas in the middle, on the shorter side
  const mid = (a.x + b.x) / 2;
  const cross = mid < 0 ? -7.4 : 7.4;
  return [
    ...out,
    { x: cross, z: a.side * LANE_Z },
    { x: cross, z: b.side * LANE_Z },
    ...back,
  ];
}

class DuoScene implements Scene {
  room: TourRoom;
  private readonly talk = new Talk();
  private phase: "stay" | "rise" | "go" = "stay";
  private until = 0;
  private readonly paths: [Point[], Point[]] = [[], []];
  private readonly arrived = [true, true];
  private readonly startAt = [0, 0];
  private readonly blocked = [0, 0];
  private readonly greetUntil = [0, 0];
  private readonly greetAgain = [0, 0];
  private spoken = false;

  constructor(
    readonly cast: readonly CharacterId[],
    private readonly index: 0 | 1,
    first: TourRoom,
    /** Rooms nobody else is using */
    private readonly free: () => TourRoom[],
    /** Everyone else on tour */
    private readonly others: () => CharacterId[],
  ) {
    this.room = first;
    this.talk.done = true;
  }

  place(a: Actor, i: number) {
    putAt(a, TOUR[this.room][i], 2);
  }

  tick(c: Tick) {
    const { t } = c;
    const actors = this.cast.map(c.get);
    if (this.phase === "stay") this.stay(actors, c);
    else if (this.phase === "rise") {
      for (const a of actors) {
        a.stage!.seated = false;
        a.stage!.activity = "idle";
      }
      if (t >= this.until) this.phase = "go";
    } else this.travel(actors, c);
  }

  private stay(actors: Actor[], { t, dt, visitor, talkingTo }: Tick) {
    const { talk } = this;
    if (!this.spoken) {
      this.spoken = true;
      talk.start(ROOM_SCRIPTS[this.room][this.index], t, 2);
      this.until = 0;
    }
    talk.tick(t);
    // Enjoy the room a little longer once the talking is done
    if (talk.done && !this.until) this.until = t + 14 + Math.random() * 16;

    actors.forEach((a, i) => {
      const spot = TOUR[this.room][i];
      const s = a.stage!;
      const speaking = talk.who === i;
      const other = actors[1 - i];
      if (settle(a, spot, dt) && spot.seat) {
        s.seated = true;
        s.seatY = spot.seat.y;
        s.ledge = spot.seat.ledge;
      }
      s.speaking = speaking;
      s.tone = "talk";
      s.activity =
        spot.activity ??
        (speaking ? moodActivity(talk.mood) : talk.who !== null ? "talk" : "idle");
      if (spot.activity && speaking && talk.mood !== "calm") s.activity = talk.mood;
      s.lookYaw =
        glance(a, visitor, 1.7) ??
        (talk.who !== null ? heading(a, other) : null);
      a.bubble = speaking ? talk.text : null;
    });

    // Don't walk off in the middle of a chat with the visitor
    const held = talkingTo !== null && this.cast.includes(talkingTo);
    if (this.until && t >= this.until && !held) {
      const next = pick(this.free());
      const from = this.room;
      this.paths[0] = route(from, 0, next);
      this.paths[1] = route(from, 1, next);
      this.room = next;
      this.spoken = false;
      this.arrived.fill(false);
      this.phase = "rise";
      this.until = t + 1.2;
      // One leads, the other follows a few steps behind
      const lead = Math.random() < 0.5 ? 0 : 1;
      this.startAt[lead] = t + 1.2;
      this.startAt[1 - lead] = t + 2.9;
    }
  }

  /** People from other groups who are up and walking */
  private passers({ get }: Tick) {
    return this.others()
      .map(get)
      .filter((o) => o.moving);
  }

  private travel(actors: Actor[], c: Tick) {
    const { t, dt, visitor, notice, talkingTo } = c;
    actors.forEach((a, i) => {
      const s = a.stage!;
      s.activity = "idle";
      s.speaking = false;
      s.lookYaw = null;
      const path = this.paths[i as 0 | 1];
      const spot = TOUR[this.room][i];

      if (visitor && visitor.floor === a.floor && !this.arrived[i]) {
        const d = Math.hypot(visitor.x - a.x, visitor.z - a.z);
        if (d < 2.6 && t > this.greetAgain[i]) {
          // Stop and say hello, once in a while
          this.greetUntil[i] = t + 3.6;
          this.greetAgain[i] = t + 40;
          a.bubble = notice(a.id);
        }
      }
      const held = talkingTo === a.id && !this.arrived[i];
      if ((held || t < this.greetUntil[i]) && visitor) {
        if (held) a.bubble = null;
        standStill(a, heading(a, visitor), dt);
        s.activity = "talk";
        s.speaking = true;
        a.moving = false;
        return;
      }
      a.bubble = null;

      if (this.arrived[i]) {
        settle(a, spot, dt);
        return;
      }
      if (t < this.startAt[i]) return;

      while (path.length && Math.hypot(path[0].x - a.x, path[0].z - a.z) < 0.55) {
        path.shift();
      }
      const goal = path[0] ?? spot;
      const other = actors[1 - i];
      const fromX = a.x;
      const fromZ = a.z;
      const done = walkToward(
        a,
        goal.x,
        goal.z,
        a.speed,
        this.blocked[i] > 1.5 ? [] : [other, ...this.passers(c)],
        dt,
      );
      const moved = Math.hypot(a.x - fromX, a.z - fromZ);
      a.moving = moved > 0.08 * dt;
      // Never stand politely in each other's way for long
      this.blocked[i] =
        moved < 0.15 * dt ? this.blocked[i] + dt : Math.max(0, this.blocked[i] - dt * 0.5);
      if (!path.length && (done || Math.hypot(spot.x - a.x, spot.z - a.z) < 0.16)) {
        this.arrived[i] = true;
        this.blocked[i] = 0;
      }
    });
    if (!this.arrived[0] && !this.arrived[1]) {
      keepApart(actors[0], actors[1], 0.72, 0.7 * dt);
    }
    for (const [i, a] of actors.entries()) if (!this.arrived[i]) stayInAisle(a);
    if (this.arrived[0] && this.arrived[1]) this.phase = "stay";
  }
}

/* ------------------------------------------------------------- Director */

/** Café table by the south windows, with the bar behind it */
const CAFE_TABLE = { x: -1.1, z: 7.0 };
const CAFE_SEATS: readonly Spot[] = [-1, 1].map((s) =>
  seatAt(
    CAFE_TABLE.x + s * 0.8,
    CAFE_TABLE.z,
    s < 0 ? PI / 2 : -PI / 2,
    0.469,
    0.2,
  ),
);

/** The two sofas facing each other in the middle of the villa */
const SOFA_SEATS: readonly Spot[] = [
  onSofa(0.05, -1.75, 0, -0.35),
  onSofa(0.05, 1.75, PI, 0.55),
  onSofa(0.05, 1.75, PI, -0.6),
];

export class Director {
  private readonly scenes: Scene[] = [];
  private readonly staged = new Set<CharacterId>();
  private placed = false;

  constructor(present: ReadonlySet<CharacterId>) {
    const duos: DuoScene[] = [];
    const rooms = Object.keys(TOUR) as TourRoom[];
    const free = () => rooms.filter((r) => duos.every((d) => d.room !== r));
    const firsts: TourRoom[] = ["library", "pump-arcade"];
    DUOS.forEach((cast, i) => {
      const others = () =>
        DUOS.filter((d) => d !== cast)
          .flat()
          .filter((id) => this.staged.has(id));
      duos.push(new DuoScene(cast, i as 0 | 1, firsts[i], free, others));
    });
    const all: Scene[] = [
      new SeatedScene(CAFE_CAST, CAFE_SEATS, 0, CAFE_SCRIPTS),
      new GymScene(),
      new SeatedScene(SOFA_CAST, SOFA_SEATS, 2, SOFA_SCRIPTS),
      ...duos,
    ];
    // A scene needs its whole cast; anyone left over wanders as before
    for (const scene of all) {
      if (!scene.cast.every((id) => present.has(id))) continue;
      this.scenes.push(scene);
      for (const id of scene.cast) this.staged.add(id);
    }
  }

  has(id: CharacterId) {
    return this.staged.has(id);
  }

  tick(c: Tick) {
    if (!this.placed) {
      this.placed = true;
      for (const s of this.scenes) s.cast.forEach((id, i) => s.place(c.get(id), i));
    }
    for (const s of this.scenes) s.tick(c);
  }
}
