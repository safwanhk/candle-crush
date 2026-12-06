"use client";

/* Agent positions are mutated each frame on purpose. */
/* eslint-disable react-hooks/immutability */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  startTransition,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { useWorld } from "@/context/WorldContext";
import {
  MARKET_AS_OF,
  MOCK_MARKET,
  readPersonality,
} from "@/data/market";
import { COMMONS_WORLD, VENUES, BUILDING, wx, wz } from "@/data/venues";
import type { Character, CharacterId, LiveDate } from "@/lib/types";
import {
  floorBounds,
  type BuildingFloorIndex,
} from "@/components/villa/villa3d/floorWalk";
import {
  ESCALATOR_LINKS,
  ESCALATOR_X,
  floorWanderSpot,
  linkEnds,
  nearLanding,
  ridePoint,
  type EscalatorLink,
} from "@/components/villa/villa3d/escalators";

type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };

type AgentMode =
  | "wander"
  | "seek"
  | "talk"
  | "clash"
  | "social"
  | "toEscalator"
  | "ride";

type Agent = {
  id: CharacterId;
  x: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  speed: number;
  mode: AgentMode;
  withId: CharacterId | null;
  talkUntil: number;
  nextRepath: number;
  cooldownUntil: number;
  nextSocial: number;
  nextTrip: number;
  floor: BuildingFloorIndex;
  ride: {
    link: EscalatorLink;
    from: BuildingFloorIndex;
    to: BuildingFloorIndex;
    t: number;
  } | null;
  bubble: string | null;
  pulse: number;
};

const LOUNGE_Y = BUILDING.loungeY;
const RIDE_SEC = 2.1;

type Overlay = {
  id: CharacterId;
  text: string;
  kind: "talk" | "clash" | "date" | "idle";
};

function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function roomBounds(c: Character): Bounds {
  if (c.room === "commons") {
    const { x0, x1, z0, z1 } = COMMONS_WORLD;
    return {
      minX: x0 + 1.1,
      maxX: x1 - 1.1,
      minZ: z0 + 1.0,
      maxZ: z1 - 1.0,
    };
  }
  const venue = VENUES.find((v) => v.id === c.room) ?? VENUES[0];
  const x0 = wx(venue.x);
  const x1 = wx(venue.x + venue.w);
  const z0 = wz(venue.y);
  const z1 = wz(venue.y + venue.h);
  return {
    minX: Math.min(x0, x1) + 0.9,
    maxX: Math.max(x0, x1) - 0.9,
    minZ: Math.min(z0, z1) + 0.9,
    maxZ: Math.max(z0, z1) - 0.9,
  };
}

/** Whole lounge footprint so partners / social walks can cross rooms */
function socialFloorBounds(): Bounds {
  let minX = COMMONS_WORLD.x0;
  let maxX = COMMONS_WORLD.x1;
  let minZ = COMMONS_WORLD.z0;
  let maxZ = COMMONS_WORLD.z1;
  for (const v of VENUES) {
    const x0 = wx(v.x);
    const x1 = wx(v.x + v.w);
    const z0 = wz(v.y);
    const z1 = wz(v.y + v.h);
    minX = Math.min(minX, x0, x1);
    maxX = Math.max(maxX, x0, x1);
    minZ = Math.min(minZ, z0, z1);
    maxZ = Math.max(maxZ, z0, z1);
  }
  return {
    minX: minX + 0.7,
    maxX: maxX - 0.7,
    minZ: minZ + 0.7,
    maxZ: maxZ - 0.7,
  };
}

const SOCIAL_BOUNDS: Bounds = (() => {
  const b = socialFloorBounds();
  return {
    minX: b.minX,
    maxX: Math.max(b.maxX, ESCALATOR_X + 1.6),
    minZ: Math.min(b.minZ, BUILDING.cz - 4),
    maxZ: Math.max(b.maxZ, BUILDING.cz + 6),
  };
})();
const COMMONS_BOUNDS: Bounds = {
  minX: COMMONS_WORLD.x0 + 1.1,
  maxX: Math.max(COMMONS_WORLD.x1 - 1.1, ESCALATOR_X + 1.4),
  minZ: COMMONS_WORLD.z0 + 1.0,
  maxZ: COMMONS_WORLD.z1 - 1.0,
};

function activeBounds(
  mode: AgentMode,
  home: Bounds,
  floor: BuildingFloorIndex,
): Bounds {
  if (floor !== 2) {
    const b = floorBounds(floor);
    return {
      minX: b.minX,
      maxX: b.maxX,
      minZ: b.minZ,
      maxZ: b.maxZ,
    };
  }
  if (
    mode === "seek" ||
    mode === "clash" ||
    mode === "talk" ||
    mode === "social" ||
    mode === "toEscalator"
  ) {
    return SOCIAL_BOUNDS;
  }
  return home;
}

function agentWorldY(a: Agent) {
  if (a.ride) {
    const p = ridePoint(a.ride.link, a.ride.from, a.ride.t);
    return p.y - LOUNGE_Y;
  }
  return a.floor * BUILDING.floorH - LOUNGE_Y;
}

/** Place characters inside their venue / commons using stable offsets */
export function characterWorld(c: Character): [number, number, number] {
  const h = hashId(c.id);
  const fx = 0.22 + ((h % 55) / 55) * 0.56;
  const fz = 0.28 + (((h >> 8) % 55) / 55) * 0.48;
  const b = roomBounds(c);

  if (c.room === "commons") {
    const u = typeof c.x === "number" && c.x <= 1 ? c.x : fx;
    const v = typeof c.y === "number" && c.y <= 1 ? c.y : fz;
    return [
      b.minX + (b.maxX - b.minX) * u,
      0,
      b.minZ + (b.maxZ - b.minZ) * v,
    ];
  }

  return [
    b.minX + (b.maxX - b.minX) * fx,
    0,
    b.minZ + (b.maxZ - b.minZ) * fz,
  ];
}

function clampToBounds(x: number, z: number, b: Bounds) {
  return {
    x: Math.min(b.maxX, Math.max(b.minX, x)),
    z: Math.min(b.maxZ, Math.max(b.minZ, z)),
  };
}

function pickWanderTarget(b: Bounds, seed: number, t: number) {
  const u = ((seed % 997) / 997 + Math.sin(t * 0.17 + seed) * 0.5 + 0.5) % 1;
  const v = ((((seed >> 4) % 991) / 991 + Math.cos(t * 0.13 + seed) * 0.5 + 0.5) %
    1);
  return {
    x: b.minX + (b.maxX - b.minX) * (0.12 + u * 0.76),
    z: b.minZ + (b.maxZ - b.minZ) * (0.12 + v * 0.76),
  };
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
  kind: "talk" | "clash" | "date",
  live?: LiveDate,
) {
  const vibe = chartReading(self);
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

/** Real coin logo as a billboard disc — no illustrated bean mesh. */
/** Singularity-style body: colored sphere + skinny legs */
function SphereAvatar({ character }: { character: Character }) {
  const body = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: character.color,
        emissive: character.color,
        emissiveIntensity: 0.22,
        roughness: 0.38,
        metalness: 0.12,
        envMapIntensity: 0.55,
      }),
    [character.color],
  );
  const leg = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1a1816",
        roughness: 0.65,
        metalness: 0.15,
      }),
    [],
  );

  return (
    <group>
      <mesh position={[0, 0.72, 0]} castShadow material={body}>
        <sphereGeometry args={[0.36, 28, 28]} />
      </mesh>
      {/* Accent ring at equator */}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.37, 0.018, 8, 32]} />
        <meshBasicMaterial color={character.accent} toneMapped={false} />
      </mesh>
      {/* Skinny legs */}
      <mesh position={[-0.1, 0.22, 0.02]} material={leg} castShadow>
        <cylinderGeometry args={[0.028, 0.035, 0.44, 8]} />
      </mesh>
      <mesh position={[0.1, 0.22, 0.02]} material={leg} castShadow>
        <cylinderGeometry args={[0.028, 0.035, 0.44, 8]} />
      </mesh>
      {/* Soft contact blob */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.26, 20]} />
        <meshBasicMaterial
          color="#000"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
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
  const { openCharacter } = useWorld();
  const showBubble = focused || !!overlay;

  useFrame((state) => {
    const a = agents.current.get(character.id);
    const g = group.current;
    if (!a || !g) return;
    g.position.x = a.x;
    g.position.z = a.z;
    const bob =
      a.mode === "ride"
        ? 0
        : a.mode === "talk" || a.mode === "clash"
          ? Math.sin(state.clock.elapsedTime * 3 + a.pulse) * 0.015
          : Math.sin(state.clock.elapsedTime * 6 + a.pulse) * 0.035;
    g.position.y = agentWorldY(a) + bob;
  });

  return (
    <group ref={group} position={spawn}>
      <SphereAvatar character={character} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.28, 0.34, 40]} />
        <meshBasicMaterial
          color={dating ? character.color : vibe.feelingColor}
          transparent
          opacity={dating ? 0.5 : 0.32}
          depthWrite={false}
        />
      </mesh>
      {/* Invisible click target */}
      <mesh
        position={[0, 0.7, 0]}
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
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Single stable Html portal — never remount (avoids drei unmount race) */}
      <Html
        position={[0, 1.45, 0]}
        center
        distanceFactor={14}
        style={{ pointerEvents: showBubble ? "auto" : "none" }}
        zIndexRange={[100, 0]}
        sprite
      >
        <div className="flex flex-col items-center">
          <button
            type="button"
            className="mb-1.5 flex flex-col items-center border-0 bg-transparent p-0 transition-opacity"
            style={{
              opacity: showBubble ? 1 : 0,
              pointerEvents: showBubble ? "auto" : "none",
              height: showBubble ? "auto" : 0,
              overflow: "hidden",
            }}
            tabIndex={showBubble ? 0 : -1}
            onClick={() => {
              onFocus(character.id);
              openCharacter(character.id);
            }}
          >
            <div
              className="w-[190px] rounded-2xl border bg-[rgba(12,10,9,0.94)] px-3 py-2 text-left text-[11px] leading-snug text-[#f4efe8]"
              style={{
                borderColor:
                  overlay?.kind === "clash"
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
                    : ""}
              </div>
              {overlay?.text ?? vibe.line}
            </div>
          </button>
          <div className="whitespace-nowrap text-[12px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.95)]">
            {character.name}
            {dating ? <span className="ml-1 text-[#ff4f7b]">♥</span> : null}
          </div>
          <div className="mt-0.5 font-mono text-[9px] tracking-[0.06em] text-[#a8a29a] uppercase">
            {character.ticker}
          </div>
        </div>
      </Html>
    </group>
  );
}

function CharacterSim({
  characters,
  liveDates,
  agents,
  onOverlays,
}: {
  characters: Character[];
  liveDates: LiveDate[];
  agents: MutableRefObject<Map<CharacterId, Agent>>;
  onOverlays: (next: Overlay[]) => void;
}) {
  const boundsById = useMemo(() => {
    const m = new Map<CharacterId, Bounds>();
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
      if (map.has(c.id)) continue;
      const [x, , z] = characterWorld(c);
      const h = hashId(c.id);
      const home = boundsById.get(c.id)!;
      const target = pickWanderTarget(home, h, h * 0.01);
      map.set(c.id, {
        id: c.id,
        x,
        z,
        tx: target.x,
        tz: target.z,
        yaw: 0,
        speed: 2.1 + (h % 50) / 40,
        mode: partnerOf.has(c.id) ? "seek" : "wander",
        withId: partnerOf.get(c.id) ?? null,
        talkUntil: 0,
        nextRepath: 0,
        cooldownUntil: 0,
        nextSocial: 4 + (h % 9),
        nextTrip: 7 + (h % 14),
        floor: 2,
        ride: null,
        bubble: null,
        pulse: (h % 100) / 10,
      });
    }
  }

  const lastOverlaySig = useRef("");

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const map = agents.current;
    const ids = characters.map((c) => c.id);
    const step = Math.min(dt, 0.05);

    // keep clash partners seeking each other across rooms (same floor)
    for (const id of ids) {
      const a = map.get(id);
      if (!a || a.mode === "ride" || a.mode === "toEscalator") continue;
      const partner = partnerOf.get(id);
      if (partner) {
        const other = map.get(partner);
        if (other && other.floor === a.floor) {
          if (a.mode !== "talk" && a.mode !== "clash") {
            a.mode = "seek";
            a.withId = partner;
          }
        }
      } else if (a.mode === "seek") {
        a.mode = "wander";
        a.withId = null;
      }
    }

    // movement
    for (const id of ids) {
      const a = map.get(id);
      const home = boundsById.get(id);
      if (!a || !home) continue;

      // Escalator ride
      if (a.mode === "ride" && a.ride) {
        a.ride.t = Math.min(1, a.ride.t + step / RIDE_SEC);
        const p = ridePoint(a.ride.link, a.ride.from, a.ride.t);
        a.x = p.x;
        a.z = p.z;
        if (a.ride.t >= 1) {
          a.floor = a.ride.to;
          a.ride = null;
          a.mode = "wander";
          const spot = floorWanderSpot(a.floor, hashId(id) + Math.floor(t));
          a.tx = spot.x;
          a.tz = spot.z;
          a.nextRepath = t + 3;
          a.nextTrip = t + 10 + (hashId(id) % 12);
          a.bubble = a.floor === 2 ? null : `Floor ${a.floor} vibes.`;
          if (a.bubble) {
            a.talkUntil = t + 2.2;
          }
        }
        continue;
      }

      if (
        a.bubble &&
        a.mode !== "talk" &&
        a.mode !== "clash" &&
        a.mode !== "ride" &&
        t >= a.talkUntil
      ) {
        a.bubble = null;
      }

      if (a.mode === "talk" || a.mode === "clash") {
        if (t >= a.talkUntil) {
          a.mode = partnerOf.has(id) && a.floor === 2 ? "seek" : "wander";
          a.withId = partnerOf.get(id) ?? null;
          a.bubble = null;
          a.cooldownUntil = t + 3.5 + (hashId(id) % 4);
          a.nextRepath = t + 0.3;
          a.nextSocial = t + 8 + (hashId(id) % 6);
        } else {
          continue;
        }
      }

      // Schedule floor hops via escalator
      if (
        a.mode === "wander" &&
        !partnerOf.has(id) &&
        t >= a.nextTrip
      ) {
        const preferUp =
          a.floor < 3 &&
          (a.floor === 0 ||
            hashId(`${id}:${Math.floor(t)}`) % 2 === 0);
        const toward: "up" | "down" =
          preferUp && a.floor < 3 ? "up" : a.floor > 0 ? "down" : "up";
        const link =
          toward === "up"
            ? ESCALATOR_LINKS.find((l) => l.from === a.floor)
            : ESCALATOR_LINKS.find((l) => l.to === a.floor);
        if (link) {
          const ends = linkEnds(link);
          a.mode = "toEscalator";
          a.tx = ESCALATOR_X;
          a.tz = toward === "up" ? ends.z0 : ends.z1;
          a.nextRepath = t + 8;
          a.nextTrip = t + 18;
        } else {
          a.nextTrip = t + 8;
        }
      }

      // Arrive at escalator → ride
      if (a.mode === "toEscalator") {
        const hit = nearLanding(a.floor, a.x, a.z);
        if (hit && Math.hypot(a.x - a.tx, a.z - a.tz) < 0.55) {
          a.mode = "ride";
          a.ride = {
            link: hit.link,
            from: a.floor,
            to: hit.target,
            t: 0,
          };
          a.bubble = `Escalator → F${hit.target}`;
          continue;
        }
      }

      // leave room for a commons stroll so strangers meet (lounge only)
      if (
        a.floor === 2 &&
        a.mode === "wander" &&
        !partnerOf.has(id) &&
        t >= a.nextSocial
      ) {
        a.mode = "social";
        const target = pickWanderTarget(
          COMMONS_BOUNDS,
          hashId(id) + Math.floor(t),
          t,
        );
        a.tx = target.x;
        a.tz = target.z;
        a.nextRepath = t + 6;
        a.nextSocial = t + 14 + (hashId(id) % 8);
      }

      if (a.mode === "seek" && a.withId) {
        const other = map.get(a.withId);
        if (other && other.floor === a.floor) {
          const mx = (a.x + other.x) * 0.5;
          const mz = (a.z + other.z) * 0.5;
          const dx = other.x - a.x;
          const dz = other.z - a.z;
          const dist = Math.hypot(dx, dz) || 1;
          const side = hashId(id) % 2 === 0 ? 1 : -1;
          a.tx = mx + (-dz / dist) * 0.55 * side;
          a.tz = mz + (dx / dist) * 0.55 * side;
        }
      } else if (
        a.mode !== "toEscalator" &&
        (t >= a.nextRepath || Math.hypot(a.tx - a.x, a.tz - a.z) < 0.35)
      ) {
        if (a.mode === "social") {
          const target = pickWanderTarget(home, hashId(id), t);
          a.tx = target.x;
          a.tz = target.z;
          a.mode = "wander";
          a.nextRepath = t + 3.2;
        } else if (a.floor !== 2) {
          const spot = floorWanderSpot(
            a.floor,
            hashId(id) + Math.floor(t * 2),
          );
          a.tx = spot.x;
          a.tz = spot.z;
          a.nextRepath = t + 2.8;
        } else {
          const target = pickWanderTarget(
            home,
            hashId(id) + Math.floor(t * 3),
            t,
          );
          a.tx = target.x;
          a.tz = target.z;
          a.nextRepath = t + 2.2 + (hashId(id) % 30) / 10;
        }
      }

      const bounds = activeBounds(a.mode, home, a.floor);
      const dx = a.tx - a.x;
      const dz = a.tz - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const boost =
          a.mode === "seek"
            ? 1.7
            : a.mode === "social" || a.mode === "toEscalator"
              ? 1.45
              : 1;
        const sp = a.speed * boost * step;
        const move = Math.min(sp, dist);
        a.x += (dx / dist) * move;
        a.z += (dz / dist) * move;
        a.yaw = Math.atan2(dx, dz);
      }
      const clamped = clampToBounds(a.x, a.z, bounds);
      a.x = clamped.x;
      a.z = clamped.z;
    }

    // soft separation (same floor only)
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = map.get(ids[i]);
        const b = map.get(ids[j]);
        if (!a || !b || a.floor !== b.floor) continue;
        if (a.mode === "ride" || b.mode === "ride") continue;
        if (
          (a.mode === "talk" || a.mode === "clash") &&
          a.withId === b.id
        ) {
          continue;
        }
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 0.85) {
          const push = ((0.85 - d) / 0.85) * 0.5 * step * 4;
          const nx = dx / d;
          const nz = dz / d;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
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
        const key = pairKey(a.id, b.id);
        if (started.has(key)) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        const live = clashPairs.get(key);
        const interactDist = live ? 2.6 : 2.05;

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
  });

  return null;
}

export function CharacterMarkers() {
  const { zoneCharacters, liveDates } = useWorld();
  const [speechId, setSpeechId] = useState<string | null>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const agents = useRef(new Map<CharacterId, Agent>());
  const tableRefs = useRef(new Map<string, THREE.Group>());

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
