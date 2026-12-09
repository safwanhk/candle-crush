"use client";

/* Agent positions are mutated each frame on purpose. */
/* eslint-disable react-hooks/immutability */

import { Html, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  startTransition,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";
import {
  MARKET_AS_OF,
  MOCK_MARKET,
  readPersonality,
} from "@/data/market";
import { BUILDING } from "@/data/venues";
import { noticeLine } from "@/lib/proximityTalk";
import type { Character, CharacterId, LiveDate, VillaRoom } from "@/lib/types";
import { walkPoseRef } from "@/lib/walkPose";
import {
  BeanAvatar,
  preloadBeanLogos,
  type BeanMotion,
} from "@/components/villa/villa3d/BeanAvatar";
import {
  floorBounds,
  type BuildingFloorIndex,
} from "@/components/villa/villa3d/floorWalk";
import {
  ESCALATOR_LINKS,
  floorWanderSpot,
  ELEVATOR,
  elevatorPoint,
  nearElevator,
  type EscalatorLink,
} from "@/components/villa/villa3d/escalators";
import {
  COMMONS_NAV,
  NAV_R,
  pathTo,
  pickInBounds,
  resolveMove,
  roomNavBounds,
  snapSpawn,
  type NavBounds,
} from "@/components/villa/villa3d/loungeNav";
import {
  GYM_RING,
  inRing,
  ringCenterSpot,
  ringCorner,
} from "@/components/villa/villa3d/gymRing";

preloadBeanLogos();

type AgentMode =
  | "wander"
  | "seek"
  | "talk"
  | "clash"
  | "fight"
  | "social"
  | "toEscalator"
  | "ride";

type Waypoint = { x: number; z: number };

type Agent = {
  id: CharacterId;
  x: number;
  z: number;
  tx: number;
  tz: number;
  path: Waypoint[];
  yaw: number;
  speed: number;
  mode: AgentMode;
  withId: CharacterId | null;
  talkUntil: number;
  nextRepath: number;
  cooldownUntil: number;
  nextSocial: number;
  nextTrip: number;
  nextFight: number;
  floor: BuildingFloorIndex;
  ride: {
    link: EscalatorLink;
    from: BuildingFloorIndex;
    to: BuildingFloorIndex;
    t: number;
  } | null;
  tripTo: BuildingFloorIndex | null;
  stall: number;
  bubble: string | null;
  pulse: number;
  moving: boolean;
  /** Bump to force agent rebuild after nav changes */
  navGen: number;
};

const NAV_GEN = 9;

const FIGHT_LINES = [
  "BOOM — that candle just got wicked.",
  "Keep your guard up, meme.",
  "Ring says fight. Chart says louder.",
  "Jab. Cross. Soft launch cancelled.",
  "You're eating canvas vibes.",
  "Gloves talk. Bags listen.",
  "This ain't a group hug.",
  "Corner! Water! Ego check!",
];

function setPath(a: Agent, destX: number, destZ: number) {
  if (a.floor !== 2) {
    a.path = [{ x: destX, z: destZ }];
    a.tx = destX;
    a.tz = destZ;
    return;
  }
  // Never aim at a wall / garden void — snap into walkable floor first
  const dest = snapSpawn(destX, destZ);
  a.path = pathTo(a.x, a.z, dest.x, dest.z);
  const first = a.path[0];
  if (first) {
    a.tx = first.x;
    a.tz = first.z;
  } else {
    a.tx = dest.x;
    a.tz = dest.z;
  }
}

function advancePath(a: Agent) {
  if (!a.path.length) return;
  if (Math.hypot(a.tx - a.x, a.tz - a.z) > 0.28) return;
  a.path.shift();
  const next = a.path[0];
  if (next) {
    a.tx = next.x;
    a.tz = next.z;
  }
}

const LOUNGE_Y = BUILDING.loungeY;
const RIDE_SEC = 2.1;

type Overlay = {
  id: CharacterId;
  text: string;
  kind: "talk" | "clash" | "date" | "fight" | "idle";
};

function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function roomBounds(c: Character): NavBounds {
  return roomNavBounds((c.room as VillaRoom | "commons") ?? "commons");
}

function agentWorldY(a: Agent) {
  if (a.ride) {
    const u = a.ride.t * a.ride.t * (3 - 2 * a.ride.t);
    const p = elevatorPoint(a.ride.from, a.ride.to, u);
    return p.y - LOUNGE_Y;
  }
  let y = a.floor * BUILDING.floorH - LOUNGE_Y;
  if (a.floor === 1 && inRing(a.x, a.z, -0.35)) {
    y += GYM_RING.deckY + 0.08;
  }
  return y;
}

/** Place characters inside their venue / commons using stable offsets */
export function characterWorld(c: Character): [number, number, number] {
  const h = hashId(c.id);
  const fx = 0.22 + ((h % 55) / 55) * 0.56;
  const fz = 0.28 + (((h >> 8) % 55) / 55) * 0.48;
  const b = roomBounds(c);

  let x: number;
  let z: number;
  if (c.room === "commons") {
    const u = typeof c.x === "number" && c.x <= 1 ? c.x : fx;
    const v = typeof c.y === "number" && c.y <= 1 ? c.y : fz;
    x = b.minX + (b.maxX - b.minX) * u;
    z = b.minZ + (b.maxZ - b.minZ) * v;
  } else {
    x = b.minX + (b.maxX - b.minX) * fx;
    z = b.minZ + (b.maxZ - b.minZ) * fz;
  }
  const snapped = snapSpawn(x, z);
  return [snapped.x, 0, snapped.z];
}

function pairKey(a: string, b: string) {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

function chartReading(c: Character) {
  return readPersonality(MOCK_MARKET[c.id], {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: c.id,
    characterName: c.name,
  });
}

function interactionLine(
  self: Character,
  other: Character,
  kind: "talk" | "clash" | "date" | "fight",
  live?: LiveDate,
) {
  const vibe = chartReading(self);
  if (kind === "fight") {
    const line = FIGHT_LINES[hashId(self.id + other.id + "fight") % FIGHT_LINES.length];
    return `🥊 ${line}`;
  }
  if (kind === "clash" && live?.latestLine) {
    if (live.speaker === self.id) {
      return `${vibe.emoji} ${live.latestLine.replace(/^[^:]+:\s*/, "")}`;
    }
    return `${vibe.emoji} ${other.name} is cooking something. Stay sharp.`;
  }
  // Chart mood always colors the bubble — angry coins vent, hyped coins flex
  if (vibe.feeling === "angry" || vibe.feeling === "salty" || vibe.feeling === "ecstatic") {
    return `${vibe.emoji} ${vibe.line}`;
  }
  if (kind === "date") {
    const lines = [
      `Okay but ${other.name} really said that.`,
      "This clash energy is illegal.",
      self.tagline,
      `Don't act cute, ${other.ticker}.`,
    ];
    return `${vibe.emoji} ${lines[hashId(self.id + other.id) % lines.length]}`;
  }
  const lines = [
    vibe.line,
    self.tagline,
    `So… ${other.name}. What's the play?`,
    `${other.ticker} walks in and the room changes.`,
  ];
  return `${vibe.emoji} ${lines[hashId(self.id + other.id + "talk") % lines.length]}`;
}

function DateTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.08, 24]} />
        <meshStandardMaterial color="#2a2420" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.9, 16]} />
        <meshStandardMaterial color="#d9d2c6" roughness={0.25} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh key={s} position={[s * 0.13, 1.18, 0.05]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial
            color="#ff5c39"
            emissive="#ff5c39"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.55, 28]} />
        <meshBasicMaterial
          color="#ff4f7b"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CharacterAgent({
  character,
  agents,
  dating,
  overlay,
  focused,
  onFocus,
}: {
  character: Character;
  agents: MutableRefObject<Map<CharacterId, Agent>>;
  dating: boolean;
  overlay: Overlay | null;
  focused: boolean;
  onFocus: (id: CharacterId) => void;
}) {
  const spawn = useMemo(() => characterWorld(character), [character]);
  const vibe = useMemo(() => chartReading(character), [character]);
  const group = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Group>(null);
  const htmlRef = useRef<HTMLDivElement>(null);
  const walkRef = useRef(false);
  const motionRef = useRef<BeanMotion>("idle");
  const facingYawRef = useRef(0);
  const nearCam = useRef(true);
  const { openCharacter } = useWorld();
  const showBubble = focused || !!overlay;
  const _cam = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const a = agents.current.get(character.id);
    const g = group.current;
    if (!a || !g) return;
    g.position.x = a.x;
    g.position.z = a.z;
    walkRef.current = a.moving || a.mode === "fight";
    facingYawRef.current = a.yaw;
    motionRef.current =
      a.mode === "fight"
        ? "fight"
        : a.mode === "talk" || a.mode === "clash"
          ? "talk"
          : a.moving || a.mode === "seek" || a.mode === "toEscalator"
            ? "walk"
            : "idle";
    const bob =
      a.mode === "ride"
        ? 0
        : a.mode === "fight"
          ? Math.abs(Math.sin(state.clock.elapsedTime * 11 + a.pulse)) * 0.05
          : a.mode === "talk" || a.mode === "clash"
            ? Math.sin(state.clock.elapsedTime * 3 + a.pulse) * 0.01
            : a.moving
              ? Math.sin(state.clock.elapsedTime * 10 + a.pulse) * 0.024
              : Math.sin(state.clock.elapsedTime * 4 + a.pulse) * 0.01;
    g.position.y = agentWorldY(a) + bob;

    // Cull labels / speech DOM when far — biggest FPS win on the cast
    state.camera.getWorldPosition(_cam);
    const dist = _cam.distanceTo(g.position);
    const near = showBubble || dist < 28;
    if (near !== nearCam.current) {
      nearCam.current = near;
      if (labelRef.current) labelRef.current.visible = near;
      if (htmlRef.current) {
        htmlRef.current.style.display = near && showBubble ? "block" : "none";
      }
    } else if (htmlRef.current) {
      htmlRef.current.style.display = near && showBubble ? "block" : "none";
    }
  });

  return (
    <group ref={group} position={spawn}>
      <BeanAvatar
        character={character}
        walkRef={walkRef}
        motionRef={motionRef}
        facingYawRef={facingYawRef}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.22, 0.28, 20]} />
        <meshBasicMaterial
          color={dating ? character.color : vibe.feelingColor}
          transparent
          opacity={dating ? 0.55 : 0.35}
          depthWrite={false}
        />
      </mesh>
      <mesh
        position={[0, 0.65, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onFocus(character.id);
          openCharacter(character.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onFocus(character.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sphereGeometry args={[0.4, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* GPU nameplate — no DOM cost */}
      <group ref={labelRef} position={[0, 1.42, 0]}>
        <Text
          anchorX="center"
          anchorY="middle"
          fontSize={0.14}
          color="#ffffff"
          outlineWidth={0.012}
          outlineColor="#0a0a12"
          maxWidth={1.6}
        >
          {dating ? `${character.name} ♥` : character.name}
        </Text>
        <Text
          position={[0, -0.14, 0]}
          anchorX="center"
          anchorY="middle"
          fontSize={0.09}
          color="#8b93ff"
          outlineWidth={0.008}
          outlineColor="#0a0a12"
        >
          {character.ticker}
        </Text>
      </group>

      {/* Speech only — kept mounted, hidden when idle (avoids drei unmount races) */}
      <Html
        position={[0, 1.7, 0]}
        center
        distanceFactor={10}
        style={{ pointerEvents: showBubble ? "auto" : "none" }}
        zIndexRange={[100, 0]}
        sprite
      >
        <div
          ref={htmlRef}
          className="flex flex-col items-center"
          style={{ display: showBubble ? "block" : "none" }}
        >
          <button
            type="button"
            className="flex flex-col items-center border-0 bg-transparent p-0"
            tabIndex={showBubble ? 0 : -1}
            onClick={() => {
              onFocus(character.id);
              openCharacter(character.id);
            }}
          >
            <div
              className="w-[180px] rounded-2xl border bg-[rgba(12,10,9,0.94)] px-3 py-2 text-left text-[11px] leading-snug text-[#f4efe8]"
              style={{
                borderColor:
                  overlay?.kind === "fight"
                    ? "rgba(255,59,59,.65)"
                    : overlay?.kind === "clash"
                      ? "rgba(255,92,57,.55)"
                      : vibe.feeling === "angry"
                        ? `${vibe.feelingColor}88`
                        : overlay?.kind === "date" || dating
                          ? "rgba(255,79,123,.5)"
                          : overlay?.kind === "talk"
                            ? "rgba(126,200,227,.45)"
                            : character.color,
              }}
            >
              <div
                className="mb-1 font-mono text-[9px] tracking-wider uppercase"
                style={{ color: vibe.feelingColor }}
              >
                {vibe.emoji} {character.name}
                {dating ? " ♥" : ""}
                {" · "}
                {vibe.feelingLabel}
                {overlay?.kind === "talk"
                  ? " · chat"
                  : overlay?.kind === "clash"
                    ? " · clash"
                    : overlay?.kind === "fight"
                      ? " · fight"
                      : ""}
              </div>
              {overlay?.text ?? vibe.line}
            </div>
          </button>
        </div>
      </Html>
    </group>
  );
}

const PLAYER_NOTICE_R = 2.15;

function CharacterSim({
  characters,
  liveDates,
  agents,
  onOverlays,
  onNearby,
}: {
  characters: Character[];
  liveDates: LiveDate[];
  agents: MutableRefObject<Map<CharacterId, Agent>>;
  onOverlays: (next: Overlay[]) => void;
  onNearby?: (id: CharacterId | null) => void;
}) {
  const boundsById = useMemo(() => {
    const m = new Map<CharacterId, NavBounds>();
    for (const c of characters) m.set(c.id, roomBounds(c));
    return m;
  }, [characters]);

  const byId = useMemo(() => {
    const m = new Map<CharacterId, Character>();
    for (const c of characters) m.set(c.id, c);
    return m;
  }, [characters]);

  const clashPairs = useMemo(() => {
    const m = new Map<string, LiveDate>();
    for (const d of liveDates) m.set(pairKey(d.a, d.b), d);
    return m;
  }, [liveDates]);

  const partnerOf = useMemo(() => {
    const m = new Map<CharacterId, CharacterId>();
    for (const d of liveDates) {
      m.set(d.a, d.b);
      m.set(d.b, d.a);
    }
    return m;
  }, [liveDates]);

  // Keep agent map in sync during render so the first frame already has positions
  {
    const map = agents.current;
    const alive = new Set(characters.map((c) => c.id));
    for (const id of [...map.keys()]) {
      if (!alive.has(id)) map.delete(id);
    }
    for (const c of characters) {
      const existing = map.get(c.id);
      // HMR / nav schema bump — rebuild so nobody stays stuck in a wall
      if (existing && existing.navGen === NAV_GEN) continue;
      const h = hashId(c.id);
      const home = boundsById.get(c.id)!;
      // Seed a handful into gym + café so lower floors feel alive
      const startGym = !partnerOf.has(c.id) && h % 5 === 0;
      const startCafe = !partnerOf.has(c.id) && !startGym && h % 5 === 1;
      const startSky =
        !partnerOf.has(c.id) && !startGym && !startCafe && h % 7 === 2;
      const seededFloor: BuildingFloorIndex | null = startGym
        ? 1
        : startCafe
          ? 0
          : startSky
            ? 3
            : null;
      const seedSpot =
        seededFloor != null ? floorWanderSpot(seededFloor, h) : null;
      const [sx, , sz] = characterWorld(c);
      const x = seedSpot?.x ?? sx;
      const z = seedSpot?.z ?? sz;
      const target = seedSpot ?? pickInBounds(home, h, h * 0.01);
      const agent: Agent = {
        id: c.id,
        x,
        z,
        tx: target.x,
        tz: target.z,
        path: [],
        yaw: 0,
        speed: 2.35 + (h % 40) / 40,
        mode: partnerOf.has(c.id) ? "seek" : "wander",
        withId: partnerOf.get(c.id) ?? null,
        talkUntil: 0,
        nextRepath: 0,
        cooldownUntil: 0,
        nextSocial: 4 + (h % 9),
        nextTrip: seededFloor != null ? 18 + (h % 10) : 7 + (h % 14),
        nextFight: startGym ? 1.2 + (h % 4) : 3 + (h % 8),
        floor: seededFloor ?? 2,
        ride: null,
        tripTo: null,
        stall: 0,
        bubble: startGym
          ? "Candle Gym — gloves up."
          : startCafe
            ? "Candle Café — first round's on the chart."
            : null,
        pulse: (h % 100) / 10,
        moving: false,
        navGen: NAV_GEN,
      };
      if (seededFloor != null) agent.talkUntil = 2.2;
      setPath(agent, target.x, target.z);
      map.set(c.id, agent);
    }
  }

  const lastOverlaySig = useRef("");
  const lastNearby = useRef<CharacterId | null>(null);
  const noticedUntil = useRef(new Map<CharacterId, number>());
  const overlayAcc = useRef(0);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const map = agents.current;
    const ids = characters.map((c) => c.id);
    const step = Math.min(dt, 0.05);
    overlayAcc.current += step;

    // keep clash partners seeking each other across rooms (same floor)
    for (const id of ids) {
      const a = map.get(id);
      if (!a || a.mode === "ride" || a.mode === "toEscalator" || a.mode === "fight") {
        continue;
      }
      const partner = partnerOf.get(id);
      if (partner) {
        const other = map.get(partner);
        if (other && other.floor === a.floor) {
          if (a.mode === "wander" || a.mode === "social") {
            a.mode = "seek";
            a.withId = partner;
          }
        } else if (a.mode === "seek") {
          // Partner left the floor — don't freeze waiting
          a.mode = "wander";
          a.withId = null;
          a.nextRepath = t;
          a.nextTrip = Math.min(a.nextTrip, t + 1.2);
        }
      } else if (a.mode === "seek") {
        a.mode = "wander";
        a.withId = null;
      }
    }

    // movement — door-aware paths on lounge floor
    for (const id of ids) {
      const a = map.get(id);
      const home = boundsById.get(id);
      if (!a || !home) continue;
      a.moving = false;

      if (
        a.stall > 0.9 &&
        a.mode !== "ride"
      ) {
        const freed =
          a.floor === 2
            ? snapSpawn(a.x + (hashId(id) % 2 === 0 ? 1.4 : -1.4), a.z)
            : floorWanderSpot(a.floor, hashId(id) + Math.floor(t * 5));
        a.x = freed.x;
        a.z = freed.z;
        a.stall = 0;
        if (a.mode === "toEscalator") {
          a.mode = "wander";
          a.tripTo = null;
          a.nextTrip = t + 5;
        }
        a.path = [];
        a.nextRepath = t;
      }

      if (a.mode === "ride" && a.ride) {
        a.ride.t = Math.min(1, a.ride.t + step / RIDE_SEC);
        const u = a.ride.t * a.ride.t * (3 - 2 * a.ride.t);
        const p = elevatorPoint(a.ride.from, a.ride.to, u);
        a.x = p.x;
        a.z = p.z;
        a.moving = true;
        if (a.ride.t >= 1) {
          a.floor = a.ride.to;
          a.ride = null;
          a.mode = "wander";
          const spot = floorWanderSpot(a.floor, hashId(id) + Math.floor(t));
          setPath(a, spot.x, spot.z);
          a.nextRepath = t + 3;
          a.nextTrip = t + 10 + (hashId(id) % 12);
          a.bubble =
            a.floor === 2
              ? null
              : a.floor === 1
                ? "Candle Gym — gloves up."
                : a.floor === 0
                  ? "Café's open."
                  : "Sky lounge. Quieter up here.";
          if (a.bubble) a.talkUntil = t + 2.4;
          if (a.floor === 1) a.nextFight = t + 2 + (hashId(id) % 5);
        }
        continue;
      }

      if (
        a.bubble &&
        a.mode !== "talk" &&
        a.mode !== "clash" &&
        a.mode !== "fight" &&
        a.mode !== "ride" &&
        t >= a.talkUntil
      ) {
        a.bubble = null;
      }

      if (a.mode === "talk" || a.mode === "clash" || a.mode === "fight") {
        if (t >= a.talkUntil) {
          a.mode = partnerOf.has(id) && a.floor === 2 ? "seek" : "wander";
          a.withId = partnerOf.get(id) ?? null;
          a.bubble = null;
          a.cooldownUntil = t + 3.5 + (hashId(id) % 4);
          a.nextRepath = t + 0.3;
          a.nextSocial = t + 8 + (hashId(id) % 6);
          a.nextFight = t + 6 + (hashId(id) % 7);
        } else if (a.mode === "fight" && a.withId) {
          // Keep circling inside the ring while the bout runs
          const other = map.get(a.withId);
          if (other && t >= a.nextRepath) {
            const spot = ringCenterSpot(hashId(id) + Math.floor(t * 3));
            setPath(a, spot.x, spot.z);
            a.nextRepath = t + 0.85;
            const ca = byId.get(id);
            const cb = byId.get(a.withId);
            if (ca && cb && Math.floor(t * 2) % 2 === hashId(id) % 2) {
              a.bubble = interactionLine(ca, cb, "fight");
            }
          }
        } else if (a.withId && t >= a.nextRepath) {
          // Talk while walking — a short pace, never a freeze
          const other = map.get(a.withId);
          if (other && other.floor === a.floor) {
            const ang = t * 1.1 + hashId(id) * 0.17;
            const px = other.x + Math.cos(ang) * 1.05;
            const pz = other.z + Math.sin(ang) * 1.05;
            const spot =
              a.floor === 2 ? snapSpawn(px, pz) : { x: px, z: pz };
            setPath(a, spot.x, spot.z);
          }
          a.nextRepath = t + 0.65;
        }
      }

      // Floor 1 — challenge someone to the ring
      if (
        a.floor === 1 &&
        a.mode === "wander" &&
        !partnerOf.has(id) &&
        t >= a.nextFight
      ) {
        let best: Agent | null = null;
        let bestD = 99;
        for (const oid of ids) {
          if (oid === id) continue;
          const o = map.get(oid);
          if (!o || o.floor !== 1) continue;
          if (o.mode !== "wander" && o.mode !== "social") continue;
          if (t < o.cooldownUntil) continue;
          const d = Math.hypot(o.x - a.x, o.z - a.z);
          if (d < bestD) {
            bestD = d;
            best = o;
          }
        }
        if (best) {
          const ca = byId.get(id);
          const cb = byId.get(best.id);
          a.mode = "fight";
          best.mode = "fight";
          a.withId = best.id;
          best.withId = id;
          a.talkUntil = t + 7.5;
          best.talkUntil = t + 7.5;
          a.nextFight = t + 16;
          best.nextFight = t + 16;
          const cornerA = ringCorner(hashId(id));
          const cornerB = ringCorner(hashId(best.id) + 1);
          setPath(a, cornerA.x, cornerA.z);
          setPath(best, cornerB.x, cornerB.z);
          a.nextRepath = t + 1.2;
          best.nextRepath = t + 1.2;
          if (ca && cb) {
            a.bubble = interactionLine(ca, cb, "fight");
            best.bubble = interactionLine(cb, ca, "fight");
          }
        } else {
          a.nextFight = t + 4;
        }
      }

      // Schedule floor hops via escalator — bias toward gym
      if (a.mode === "wander" && !partnerOf.has(id) && t >= a.nextTrip) {
        const wantGym =
          a.floor !== 1 && hashId(`${id}:gym:${Math.floor(t / 8)}`) % 3 === 0;
        let toward: "up" | "down" = "up";
        let link = ESCALATOR_LINKS.find((l) => l.from === a.floor);
        if (wantGym && a.floor === 2) {
          toward = "down";
          link = ESCALATOR_LINKS.find((l) => l.to === a.floor && l.from === 1);
        } else if (wantGym && a.floor === 0) {
          toward = "up";
          link = ESCALATOR_LINKS.find((l) => l.from === 0);
        } else {
          const preferUp =
            a.floor < 3 &&
            (a.floor === 0 || hashId(`${id}:${Math.floor(t)}`) % 2 === 0);
          toward =
            preferUp && a.floor < 3 ? "up" : a.floor > 0 ? "down" : "up";
          link =
            toward === "up"
              ? ESCALATOR_LINKS.find((l) => l.from === a.floor)
              : ESCALATOR_LINKS.find((l) => l.to === a.floor);
        }
        if (link) {
          a.mode = "toEscalator";
          a.tripTo = toward === "up" ? link.to : link.from;
          setPath(a, ELEVATOR.x, ELEVATOR.z);
          a.nextRepath = t + 8;
          a.nextTrip = t + 14;
        } else {
          a.nextTrip = t + 8;
        }
      }

      // Arrive at escalator → ride
      if (a.mode === "toEscalator") {
        const atCar =
          nearElevator(a.x, a.z) &&
          Math.hypot(a.x - a.tx, a.z - a.tz) < 0.7 &&
          a.path.length <= 1;
        const dest = a.tripTo;
        if (atCar && dest != null && dest !== a.floor) {
          const link =
            ESCALATOR_LINKS.find((l) => l.from === a.floor && l.to === dest) ??
            ESCALATOR_LINKS.find((l) => l.to === a.floor && l.from === dest) ??
            ESCALATOR_LINKS[0];
          a.mode = "ride";
          a.ride = { link, from: a.floor, to: dest, t: 0 };
          a.tripTo = null;
          a.bubble = `Elevator → ${["Café", "Gym", "Villa", "Sky"][dest]}`;
          continue;
        }
      }

      // Commons stroll through doors (lounge only)
      if (
        a.floor === 2 &&
        a.mode === "wander" &&
        !partnerOf.has(id) &&
        t >= a.nextSocial
      ) {
        a.mode = "social";
        const target = pickInBounds(
          COMMONS_NAV,
          hashId(id) + Math.floor(t),
          t,
        );
        setPath(a, target.x, target.z);
        a.nextRepath = t + 7;
        a.nextSocial = t + 14 + (hashId(id) % 8);
      }

      // Repath / seek targets
      if (a.mode === "seek" && a.withId) {
        const other = map.get(a.withId);
        const arrived =
          a.path.length === 0 && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.35;
        if (other && other.floor === a.floor && (t >= a.nextRepath || arrived)) {
          const dx = other.x - a.x;
          const dz = other.z - a.z;
          const dist = Math.hypot(dx, dz) || 1;
          if (dist < 1.45) {
            let spot =
              a.floor === 2
                ? pickInBounds(home, hashId(id) + Math.floor(t * 3), t)
                : floorWanderSpot(a.floor, hashId(id) + Math.floor(t * 3));
            if (Math.hypot(spot.x - a.x, spot.z - a.z) < 1.8) {
              const ang = t + hashId(id);
              spot =
                a.floor === 2
                  ? snapSpawn(a.x + Math.cos(ang) * 2.6, a.z + Math.sin(ang) * 2.6)
                  : floorWanderSpot(a.floor, hashId(id) + Math.floor(t * 5) + 3);
            }
            setPath(a, spot.x, spot.z);
            a.nextRepath = t + 8;
          } else {
            const mx = (a.x + other.x) * 0.5;
            const mz = (a.z + other.z) * 0.5;
            const side = hashId(id) % 2 === 0 ? 1 : -1;
            setPath(
              a,
              mx + (-dz / dist) * 0.55 * side,
              mz + (dx / dist) * 0.55 * side,
            );
            a.nextRepath = t + 1.1;
          }
        }
      } else if (
        a.mode !== "toEscalator" &&
        a.mode !== "fight" &&
        (t >= a.nextRepath || (a.path.length === 0 && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.3))
      ) {
        if (a.mode === "social") {
          const target = pickInBounds(home, hashId(id), t);
          setPath(a, target.x, target.z);
          a.mode = "wander";
          a.nextRepath = t + 3.5;
        } else if (a.floor !== 2) {
          const spot = floorWanderSpot(
            a.floor,
            hashId(id) + Math.floor(t * 2),
          );
          setPath(a, spot.x, spot.z);
          a.nextRepath = t + 2.8;
        } else {
          const target = pickInBounds(
            home,
            hashId(id) + Math.floor(t * 3),
            t,
          );
          setPath(a, target.x, target.z);
          a.nextRepath = t + 2.4 + (hashId(id) % 30) / 10;
        }
      }

      advancePath(a);

      const dx = a.tx - a.x;
      const dz = a.tz - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.04) {
        const boost =
          a.mode === "seek"
            ? 1.55
            : a.mode === "fight"
              ? 1.85
              : a.mode === "talk" || a.mode === "clash"
                ? 0.85
              : a.mode === "social" || a.mode === "toEscalator"
                ? 1.35
                : 1;
        const sp = a.speed * boost * step;
        const move = Math.min(sp, dist);
        const nx = a.x + (dx / dist) * move;
        const nz = a.z + (dz / dist) * move;
        const resolved =
          a.floor === 2
            ? resolveMove(a.x, a.z, nx, nz, NAV_R)
            : (() => {
                const b = floorBounds(a.floor);
                return {
                  x: Math.min(b.maxX, Math.max(b.minX, nx)),
                  z: Math.min(b.maxZ, Math.max(b.minZ, nz)),
                };
              })();
        a.moving =
          Math.hypot(resolved.x - a.x, resolved.z - a.z) > 0.002;
        a.x = resolved.x;
        a.z = resolved.z;
        a.yaw = Math.atan2(dx, dz);
      }
      if (a.moving) a.stall = 0;
      else if (
        a.mode !== "talk" &&
        a.mode !== "clash" &&
        a.mode !== "ride"
      ) {
        a.stall += step;
      }
    }

    // soft separation (same floor) — keep results walkable
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = map.get(ids[i]);
        const b = map.get(ids[j]);
        if (!a || !b || a.floor !== b.floor) continue;
        if (a.mode === "ride" || b.mode === "ride") continue;
        if (
          (a.mode === "talk" || a.mode === "clash" || a.mode === "fight") &&
          a.withId === b.id
        ) {
          continue;
        }
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const minSep = a.mode === "fight" || b.mode === "fight" ? 0.32 : 0.55;
        if (d > 0.01 && d < minSep) {
          const push = ((minSep - d) / minSep) * 0.45 * step * 4;
          const nx = dx / d;
          const nz = dz / d;
          if (a.floor === 2) {
            const ra = resolveMove(a.x, a.z, a.x - nx * push, a.z - nz * push, NAV_R);
            const rb = resolveMove(b.x, b.z, b.x + nx * push, b.z + nz * push, NAV_R);
            a.x = ra.x;
            a.z = ra.z;
            b.x = rb.x;
            b.z = rb.z;
          } else {
            a.x -= nx * push;
            a.z -= nz * push;
            b.x += nx * push;
            b.z += nz * push;
          }
        }
      }
    }

    // interactions — same floor only
    const started = new Set<string>();
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = map.get(ids[i]);
        const b = map.get(ids[j]);
        const ca = byId.get(ids[i]);
        const cb = byId.get(ids[j]);
        if (!a || !b || !ca || !cb) continue;
        if (a.floor !== b.floor) continue;
        if (a.mode === "ride" || b.mode === "ride") continue;
        if (a.mode === "toEscalator" || b.mode === "toEscalator") continue;
        if (a.mode === "fight" || b.mode === "fight") continue;
        const key = pairKey(a.id, b.id);
        if (started.has(key)) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        const live = clashPairs.get(key);
        const interactDist = live ? 1.7 : 1.25;

        if (dist > interactDist) continue;
        if (a.mode === "talk" || a.mode === "clash") continue;
        if (b.mode === "talk" || b.mode === "clash") continue;
        if (!live && (t < a.cooldownUntil || t < b.cooldownUntil)) continue;

        const kind: AgentMode = live ? "clash" : "talk";
        const duration = live ? 5.5 : 3.6 + (hashId(key) % 20) / 10;
        a.mode = kind;
        b.mode = kind;
        a.withId = b.id;
        b.withId = a.id;
        a.talkUntil = t + duration;
        b.talkUntil = t + duration;
        a.moving = false;
        b.moving = false;
        a.bubble = interactionLine(
          ca,
          cb,
          live ? "clash" : partnerOf.has(a.id) ? "date" : "talk",
          live,
        );
        b.bubble = interactionLine(
          cb,
          ca,
          live ? "clash" : partnerOf.has(b.id) ? "date" : "talk",
          live,
        );
        started.add(key);
      }
    }

    // Visitor proximity — characters notice the player in POV walk
    const pose = walkPoseRef.current;
    let nearest: { id: CharacterId; dist: number } | null = null;
    if (pose) {
      for (const id of ids) {
        const a = map.get(id);
        const ca = byId.get(id);
        if (!a || !ca || a.mode === "ride") continue;
        if (a.floor !== pose.floor) continue;
        const dist = Math.hypot(a.x - pose.x, a.z - pose.z);
        if (dist > PLAYER_NOTICE_R) continue;
        if (!nearest || dist < nearest.dist) nearest = { id, dist };
      }
    }
    const nearId = nearest?.id ?? null;
    if (nearId !== lastNearby.current) {
      lastNearby.current = nearId;
      startTransition(() => onNearby?.(nearId));
    }
    if (nearId) {
      const a = map.get(nearId);
      const ca = byId.get(nearId);
      const until = noticedUntil.current.get(nearId) ?? 0;
      if (a && ca && t > until && a.mode !== "clash" && a.mode !== "fight") {
        a.bubble = noticeLine(ca);
        a.mode = a.mode === "wander" || a.mode === "seek" ? "social" : a.mode;
        a.moving = false;
        a.talkUntil = Math.max(a.talkUntil, t + 2.8);
        noticedUntil.current.set(nearId, t + 8);
      }
    }

    // Throttle React overlay sync — DOM churn was a live-site lag source
    if (overlayAcc.current >= 0.2) {
      overlayAcc.current = 0;
      const overlays: Overlay[] = [];
      for (const id of ids) {
        const a = map.get(id);
        if (!a?.bubble) continue;
        overlays.push({
          id,
          text: a.bubble,
          kind:
            a.mode === "clash"
              ? "clash"
              : a.mode === "fight"
                ? "fight"
                : partnerOf.has(id)
                  ? "date"
                  : a.mode === "talk"
                    ? "talk"
                    : "idle",
        });
      }
      const sig = overlays.map((o) => `${o.id}:${o.kind}:${o.text}`).join("|");
      if (sig !== lastOverlaySig.current) {
        lastOverlaySig.current = sig;
        startTransition(() => onOverlays(overlays));
      }
    }
  });

  return null;
}

export function CharacterMarkers() {
  const { zoneCharacters, liveDates } = useWorld();
  const talk = useTalkOptional();
  const [speechId, setSpeechId] = useState<string | null>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const agents = useRef(new Map<CharacterId, Agent>());
  const tableRefs = useRef(new Map<string, THREE.Group>());
  const setNearby = talk?.setNearby;

  const onDate = useMemo(
    () => new Set(liveDates.flatMap((d) => [d.a, d.b])),
    [liveDates],
  );

  const overlayById = useMemo(() => {
    const m = new Map<CharacterId, Overlay>();
    for (const o of overlays) m.set(o.id, o);
    return m;
  }, [overlays]);

  useFrame(() => {
    for (const d of liveDates) {
      const a = agents.current.get(d.a);
      const b = agents.current.get(d.b);
      const g = tableRefs.current.get(d.id);
      if (!a || !b || !g) continue;
      g.position.x = (a.x + b.x) * 0.5;
      g.position.z = (a.z + b.z) * 0.5;
      g.position.y =
        ((a.floor + b.floor) * 0.5) * BUILDING.floorH - LOUNGE_Y;
      g.visible = a.floor === b.floor && a.mode !== "ride" && b.mode !== "ride";
    }
  });

  return (
    <group>
      {liveDates.map((d) => {
        const a = zoneCharacters.find((c) => c.id === d.a);
        const b = zoneCharacters.find((c) => c.id === d.b);
        const fallback =
          a && b
            ? ([
                (characterWorld(a)[0] + characterWorld(b)[0]) / 2,
                0,
                (characterWorld(a)[2] + characterWorld(b)[2]) / 2,
              ] as [number, number, number])
            : ([0, 0, 0] as [number, number, number]);
        return (
          <group
            key={d.id}
            ref={(el) => {
              if (el) tableRefs.current.set(d.id, el);
              else tableRefs.current.delete(d.id);
            }}
            position={fallback}
          >
            <DateTable position={[0, 0, 0]} />
          </group>
        );
      })}

      <CharacterSim
        characters={zoneCharacters}
        liveDates={liveDates}
        agents={agents}
        onOverlays={setOverlays}
        onNearby={setNearby}
      />

      {zoneCharacters.map((c) => (
        <CharacterAgent
          key={c.id}
          character={c}
          agents={agents}
          dating={onDate.has(c.id)}
          overlay={overlayById.get(c.id) ?? null}
          focused={speechId === c.id}
          onFocus={setSpeechId}
        />
      ))}
    </group>
  );
}
