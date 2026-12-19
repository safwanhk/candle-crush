"use client";

/* Agent positions are mutated each frame on purpose. */
/* eslint-disable react-hooks/immutability */

import { Billboard, Html, Text } from "@react-three/drei";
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
import { castBanterLine, noticeLine } from "@/lib/proximityTalk";
import type { Character, CharacterId, LiveDate, VillaRoom } from "@/lib/types";
import { walkPoseRef } from "@/lib/walkPose";
import {
  preloadBeanLogos,
  type BeanMotion,
} from "@/components/villa/villa3d/BeanAvatar";
import { CharacterAvatar } from "@/components/villa/villa3d/characters/CharacterAvatar";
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
  pickInBounds,
  roomNavBounds,
  snapSpawn,
  type NavBounds,
} from "@/components/villa/villa3d/loungeNav";
import {
  GYM_RING,
  inRing,
  ringCorner,
} from "@/components/villa/villa3d/gymRing";
import { PEPE_3D } from "@/config/pepe3d";
import { WOJAK_3D } from "@/config/wojak3d";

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

const NAV_GEN = 11;

/** Soft pad, agents ghost through furniture / walls, stay on the slab */
const PAD = 1.15;
/** Solid body radius, balls must not melt into each other */
const AGENT_R = 0.54;
const SOLID_SEP = AGENT_R * 2;

function clampPad(
  x: number,
  z: number,
  floor: BuildingFloorIndex,
): { x: number; z: number } {
  if (floor === 2) {
    return {
      x: Math.min(BUILDING.x1 - PAD, Math.max(BUILDING.x0 + PAD, x)),
      z: Math.min(BUILDING.z1 - PAD, Math.max(BUILDING.z0 + PAD, z)),
    };
  }
  const b = floorBounds(floor);
  return {
    x: Math.min(b.maxX, Math.max(b.minX, x)),
    z: Math.min(b.maxZ, Math.max(b.minZ, z)),
  };
}

/** True random roam across the whole floor, not a hash loop */
function freeWanderSpot(floor: BuildingFloorIndex): { x: number; z: number } {
  if (floor === 2) {
    return clampPad(
      BUILDING.x0 + PAD + Math.random() * (BUILDING.width - PAD * 2),
      BUILDING.z0 + PAD + Math.random() * (BUILDING.depth - PAD * 2),
      2,
    );
  }
  return floorWanderSpot(floor, Math.floor(Math.random() * 1_000_000_000));
}

const FIGHT_LINES = [
  "BOOM. That candle just got wicked.",
  "Keep your guard up, meme.",
  "Ring says fight. Chart says louder.",
  "Jab. Cross. Soft launch cancelled.",
  "You're eating canvas vibes.",
  "Gloves talk. Bags listen.",
  "This ain't a group hug.",
  "Corner! Water! Ego check!",
];

function setPath(a: Agent, destX: number, destZ: number) {
  // Ghost straight-line paths, go through arcade cabinets, walls, props
  const dest = clampPad(destX, destZ, a.floor);
  a.path = [{ x: dest.x, z: dest.z }];
  a.tx = dest.x;
  a.tz = dest.z;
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
  // Slight lift so balls hover through props instead of clipping floors
  return y + 0.12;
}

/** Place characters inside their venue / commons using stable offsets */
export function characterWorld(c: Character): [number, number, number] {
  // Optional art-directed spawn for premium Character3D cast
  if (c.id === "wojak" && WOJAK_3D.ENABLED && WOJAK_3D.lounge) {
    const snapped = snapSpawn(WOJAK_3D.lounge.x, WOJAK_3D.lounge.z);
    return [snapped.x, 0, snapped.z];
  }
  if (c.id === "pepe" && PEPE_3D.ENABLED && PEPE_3D.lounge) {
    const snapped = snapSpawn(PEPE_3D.lounge.x, PEPE_3D.lounge.z);
    return [snapped.x, 0, snapped.z];
  }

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
  beat: 0 | 1 | 2 = 0,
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
  // Chart mood colors beat 0, angry coins vent, hyped coins flex
  if (
    beat === 0 &&
    (vibe.feeling === "angry" ||
      vibe.feeling === "salty" ||
      vibe.feeling === "ecstatic")
  ) {
    return `${vibe.emoji} ${vibe.line}`;
  }
  if (kind === "date") {
    const lines = [
      `Okay but ${other.name} really said that.`,
      "This clash energy is illegal.",
      self.tagline,
      `Don't act cute, ${other.ticker}.`,
      `We're not fighting. We're networking.`,
    ];
    return `${vibe.emoji} ${lines[hashId(self.id + other.id + beat) % lines.length]}`;
  }
  return `${vibe.emoji} ${castBanterLine(self, other, beat)}`;
}

const FLOOR_GEO = {
  shadow: new THREE.CircleGeometry(0.56, 28),
  aura: new THREE.RingGeometry(0.38, 0.43, 32),
  reticle: new THREE.RingGeometry(0.28, 0.295, 28),
  hitSphere: new THREE.SphereGeometry(0.55, 10, 10),
  plateBg: new THREE.PlaneGeometry(1.18, 0.34),
  plateAccent: new THREE.PlaneGeometry(0.032, 0.34),
};

const HIT_MAT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

const PLATE_BG_MAT = new THREE.MeshBasicMaterial({
  color: "#050508",
  transparent: true,
  opacity: 0.76,
  depthWrite: false,
});

let cachedFloorShadowMat: THREE.MeshBasicMaterial | null = null;

/** SSR-safe cached radial-gradient soft-shadow CanvasTexture */
function getFloorShadowMat(): THREE.MeshBasicMaterial {
  if (cachedFloorShadowMat) return cachedFloorShadowMat;
  if (typeof document === "undefined") {
    return new THREE.MeshBasicMaterial({
      color: "#020206",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
  }
  const size = 128;
  const half = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, "rgba(2, 2, 6, 0.72)");
    grad.addColorStop(0.48, "rgba(2, 2, 6, 0.36)");
    grad.addColorStop(0.78, "rgba(2, 2, 6, 0.1)");
    grad.addColorStop(1, "rgba(2, 2, 6, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedFloorShadowMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  return cachedFloorShadowMat;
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
  const floorShadowMat = useMemo(() => getFloorShadowMat(), []);
  const group = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const auraMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const htmlRef = useRef<HTMLDivElement>(null);
  const walkRef = useRef(false);
  const motionRef = useRef<BeanMotion>("idle");
  const facingYawRef = useRef(0);
  const nearCam = useRef(true);
  const { openCharacter } = useWorld();
  const showBubble = focused || !!overlay;
  const _cam = useMemo(() => new THREE.Vector3(), []);

  const auraColor = focused || dating ? character.color : vibe.feelingColor;
  const pillAccent =
    overlay?.kind === "fight" || overlay?.kind === "clash"
      ? "#FF4D6D"
      : overlay?.kind === "talk"
        ? "#3c3cfa"
        : overlay?.kind === "date" || dating
          ? "#FFD166"
          : vibe.feeling === "ecstatic"
            ? "#14F195"
            : character.color || vibe.feelingColor;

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

    // Subtle neon pulse on outer aura ring when focused, dating, or actively interacting
    if (auraRef.current && auraMatRef.current) {
      const active = focused || dating || !!overlay;
      const pulse = active
        ? Math.sin(state.clock.elapsedTime * 4.2 + a.pulse) * 0.5 + 0.5
        : 0;
      const s = active ? 1 + pulse * 0.08 : 1;
      auraRef.current.scale.set(s, s, 1);
      auraMatRef.current.opacity = active ? 0.58 + pulse * 0.34 : 0.42;
    }

    // Distance & floor culling so faraway rooms never spam POV overlays
    state.camera.getWorldPosition(_cam);
    const dist = _cam.distanceTo(g.position);
    const pose = walkPoseRef.current;
    const sameFloor = !pose || a.floor === pose.floor;
    const nearLabel = sameFloor && (focused || dist < (pose ? 18 : 28));
    const nearBubble = showBubble && sameFloor && dist < (pose ? 8.5 : 32);
    if (nearLabel !== nearCam.current) {
      nearCam.current = nearLabel;
      if (labelRef.current) labelRef.current.visible = nearLabel;
    }
    if (htmlRef.current) {
      htmlRef.current.style.display = nearBubble ? "block" : "none";
    }
  });

  return (
    <group ref={group} position={spawn}>
      <CharacterAvatar
        character={character}
        walkRef={walkRef}
        motionRef={motionRef}
        facingYawRef={facingYawRef}
      />

      {/* 3-Layer Unified Grounded Floor Presence */}
      <mesh
        geometry={FLOOR_GEO.shadow}
        material={floorShadowMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
      />
      <mesh
        ref={auraRef}
        geometry={FLOOR_GEO.aura}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.016, 0]}
      >
        <meshBasicMaterial
          ref={auraMatRef}
          color={auraColor}
          transparent
          opacity={focused || dating ? 0.72 : 0.42}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        geometry={FLOOR_GEO.reticle}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.018, 0]}
      >
        <meshBasicMaterial
          color={auraColor}
          transparent
          opacity={0.22}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={FLOOR_GEO.hitSphere}
        material={HIT_MAT}
        position={[0, 0.5, 0]}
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
      />

      {/* Crisp Always-Facing 3D GPU Nameplate */}
      <group ref={labelRef} position={[0, 1.54, 0]}>
        <Billboard follow>
          <mesh geometry={FLOOR_GEO.plateBg} material={PLATE_BG_MAT} />
          <mesh geometry={FLOOR_GEO.plateAccent} position={[-0.574, 0, 0.002]}>
            <meshBasicMaterial
              color={character.color || "#8b93ff"}
              toneMapped={false}
            />
          </mesh>
          <Text
            position={[0.02, 0.055, 0.004]}
            anchorX="center"
            anchorY="middle"
            fontSize={0.125}
            color="#ffffff"
            outlineWidth={0.008}
            outlineColor="#050508"
            maxWidth={1.06}
          >
            {dating ? `${character.name} ♥` : character.name}
          </Text>
          <Text
            position={[0.02, -0.075, 0.004]}
            anchorX="center"
            anchorY="middle"
            fontSize={0.082}
            color={vibe.feelingColor || "#8b93ff"}
            outlineWidth={0.006}
            outlineColor="#050508"
          >
            {`$${character.ticker}`}
          </Text>
        </Billboard>
      </group>

      {/* Ultra-compact minimal glass chat pill (mounted only when active & capped) */}
      {showBubble ? (
        <Html
          position={[0, 2.28, 0]}
          center
          distanceFactor={10}
          style={{ pointerEvents: "auto" }}
          zIndexRange={[100, 0]}
          sprite
        >
          <div ref={htmlRef} className="flex flex-col items-center">
            <button
              type="button"
              className="border-0 bg-transparent p-0"
              onClick={() => {
                onFocus(character.id);
                openCharacter(character.id);
              }}
            >
              <div
                className="max-w-[184px] rounded-xl border bg-[rgba(7,8,14,0.82)] px-2.5 py-1.5 text-left shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md"
                style={{
                  borderColor: `${pillAccent}44`,
                  borderLeftColor: pillAccent,
                  borderLeftWidth: 2,
                }}
              >
                <p className="m-0 line-clamp-2 text-[11.5px] leading-[1.32] text-[#f4f6ff]">
                  {overlay?.text ?? vibe.line}
                </p>
              </div>
            </button>
          </div>
        </Html>
      ) : null}
    </group>
  );
}

/** Spot player → chase → converse */
const PLAYER_NOTICE_R = 5.8;
const PLAYER_CHASE_R = 5.2;
const PLAYER_TALK_R = 1.05;

function CharacterSim({
  characters,
  liveDates,
  agents,
  onOverlays,
  onNearby,
  onOpenTalk,
}: {
  characters: Character[];
  liveDates: LiveDate[];
  agents: MutableRefObject<Map<CharacterId, Agent>>;
  onOverlays: (next: Overlay[]) => void;
  onNearby?: (id: CharacterId | null) => void;
  onOpenTalk?: (id: CharacterId) => void;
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
      // HMR / nav schema bump, rebuild so nobody stays stuck in a wall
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
          ? "Candle Gym. Gloves up."
          : startCafe
            ? "Candle Café. First round's on the chart."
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
  const chasedTalkUntil = useRef(new Map<CharacterId, number>());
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
          // Partner left the floor, don't freeze waiting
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

    // movement, door-aware paths on lounge floor
    for (const id of ids) {
      const a = map.get(id);
      const home = boundsById.get(id);
      if (!a || !home) continue;
      a.moving = false;

      // Stuck / same-spot glitch, kick to a fresh random place
      if (a.stall > 0.55 && a.mode !== "ride") {
        const freed = freeWanderSpot(a.floor);
        const next = freeWanderSpot(a.floor);
        a.x = freed.x;
        a.z = freed.z;
        a.stall = 0;
        if (a.mode === "toEscalator") {
          a.mode = "wander";
          a.tripTo = null;
          a.nextTrip = t + 5;
        }
        setPath(a, next.x, next.z);
        a.nextRepath = t + 1.2 + Math.random() * 2;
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
                ? "Candle Gym. Gloves up."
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
          // Authentic boxing ring choreography: close range (1.12-1.30) with lateral circling & footwork
          const other = map.get(a.withId);
          if (other && other.floor === a.floor) {
            const pKey = pairKey(id, other.id);
            const pSeed = hashId(pKey);
            const side = id < other.id ? 1 : -1;
            const orbitDir = pSeed % 2 === 0 ? 1 : -1;
            const orbitAng = t * 0.52 * orbitDir + (pSeed % 628) * 0.01;
            // Half-separation breathes cleanly between 0.57 and 0.64 -> 1.14..1.28 units apart
            const halfSep = 0.605 + Math.sin(t * 2.1 + pSeed) * 0.035;
            const ringSafe = Math.max(0.7, GYM_RING.half - 0.72);
            const driftX = Math.cos(t * 0.34 + pSeed) * 0.45;
            const driftZ = Math.sin(t * 0.41 + pSeed) * 0.45;
            const targetX = Math.min(
              GYM_RING.cx + ringSafe,
              Math.max(
                GYM_RING.cx - ringSafe,
                GYM_RING.cx + driftX + Math.cos(orbitAng) * halfSep * side,
              ),
            );
            const targetZ = Math.min(
              GYM_RING.cz + ringSafe,
              Math.max(
                GYM_RING.cz - ringSafe,
                GYM_RING.cz + driftZ + Math.sin(orbitAng) * halfSep * side,
              ),
            );
            setPath(a, targetX, targetZ);

            if (t >= a.nextRepath) {
              a.nextRepath = t + 1.45;
              const ca = byId.get(id);
              const cb = byId.get(a.withId);
              if (ca && cb && Math.floor(t * 1.5) % 2 === hashId(id) % 2) {
                a.bubble = interactionLine(ca, cb, "fight");
              }
            }
          }
        } else if (a.withId && t >= a.nextRepath) {
          // Talk while walking, a short pace, never a freeze
          const other = map.get(a.withId);
          if (other && other.floor === a.floor) {
            const ang = t * 1.1 + hashId(id) * 0.17;
            const px = other.x + Math.cos(ang) * 1.05;
            const pz = other.z + Math.sin(ang) * 1.05;
            const spot = clampPad(px, pz, a.floor);
            setPath(a, spot.x, spot.z);
          }
          // Rotate banter mid-conversation so bubbles feel like a real exchange
          if (a.mode === "talk" || a.mode === "clash") {
            const ca = byId.get(id);
            const cb = byId.get(a.withId);
            if (ca && cb) {
              const beat = (Math.floor(t * 0.55 + hashId(id)) % 3) as 0 | 1 | 2;
              a.bubble = interactionLine(
                ca,
                cb,
                a.mode === "clash"
                  ? "clash"
                  : partnerOf.has(id)
                    ? "date"
                    : "talk",
                undefined,
                beat,
              );
            }
          }
          a.nextRepath = t + 0.65;
        }
      }

      // Floor 1, challenge someone to the ring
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

      // Schedule floor hops via escalator, bias toward gym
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

      // Occasional long roam through rooms (arcade, café, etc.)
      if (
        a.floor === 2 &&
        a.mode === "wander" &&
        !partnerOf.has(id) &&
        t >= a.nextSocial
      ) {
        a.mode = "social";
        const target = freeWanderSpot(2);
        setPath(a, target.x, target.z);
        a.nextRepath = t + 4 + Math.random() * 5;
        a.nextSocial = t + 10 + Math.random() * 12;
      }

      // Repath / seek targets
      const visitor = walkPoseRef.current;
      const chasingPlayer =
        a.mode === "seek" &&
        !a.withId &&
        !!visitor &&
        a.floor === visitor.floor &&
        Math.hypot(a.x - visitor.x, a.z - visitor.z) <= PLAYER_CHASE_R;

      if (a.mode === "seek" && a.withId) {
        const other = map.get(a.withId);
        const arrived =
          a.path.length === 0 && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.35;
        if (other && other.floor === a.floor && (t >= a.nextRepath || arrived)) {
          const dx = other.x - a.x;
          const dz = other.z - a.z;
          const dist = Math.hypot(dx, dz) || 1;
          if (dist < 1.45) {
            let spot = freeWanderSpot(a.floor);
            if (Math.hypot(spot.x - a.x, spot.z - a.z) < 1.8) {
              const ang = Math.random() * Math.PI * 2;
              const distOut = 2.2 + Math.random() * 2.4;
              spot = clampPad(
                a.x + Math.cos(ang) * distOut,
                a.z + Math.sin(ang) * distOut,
                a.floor,
              );
            }
            setPath(a, spot.x, spot.z);
            a.nextRepath = t + 5 + Math.random() * 5;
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
      } else if (chasingPlayer && visitor) {
        // Keep path locked on the visitor, don't wander away mid-chase
        if (t >= a.nextRepath) {
          const ang = Math.atan2(a.z - visitor.z, a.x - visitor.x);
          setPath(
            a,
            visitor.x + Math.cos(ang) * 0.85,
            visitor.z + Math.sin(ang) * 0.85,
          );
          a.nextRepath = t + 0.3;
        }
      } else if (
        a.mode !== "toEscalator" &&
        a.mode !== "fight" &&
        a.mode !== "talk" &&
        (t >= a.nextRepath || (a.path.length === 0 && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.3))
      ) {
        // Random roam across the whole floor (rooms included), no hash loops
        const spot = freeWanderSpot(a.floor);
        setPath(a, spot.x, spot.z);
        if (a.mode === "social") a.mode = "wander";
        a.nextRepath = t + 1.6 + Math.random() * 3.4;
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
        // Block walking through other solid agents
        let resolved = clampPad(nx, nz, a.floor);
        for (const oid of ids) {
          if (oid === id) continue;
          const o = map.get(oid);
          if (!o || o.floor !== a.floor || o.mode === "ride") continue;
          if (a.withId === oid && (a.mode === "talk" || a.mode === "clash" || a.mode === "fight")) {
            continue;
          }
          const od = Math.hypot(resolved.x - o.x, resolved.z - o.z);
          if (od >= SOLID_SEP) continue;
          // Slide along contact, prefer axis that stays clear
          const sx = clampPad(nx, a.z, a.floor);
          const sz = clampPad(a.x, nz, a.floor);
          const okX = Math.hypot(sx.x - o.x, sx.z - o.z) >= SOLID_SEP * 0.92;
          const okZ = Math.hypot(sz.x - o.x, sz.z - o.z) >= SOLID_SEP * 0.92;
          if (okX && !okZ) resolved = sx;
          else if (okZ && !okX) resolved = sz;
          else if (okX && okZ) {
            resolved =
              Math.hypot(sx.x - a.x, sx.z - a.z) >=
              Math.hypot(sz.x - a.x, sz.z - a.z)
                ? sx
                : sz;
          } else {
            resolved = { x: a.x, z: a.z };
          }
        }
        a.moving =
          Math.hypot(resolved.x - a.x, resolved.z - a.z) > 0.002;
        a.x = resolved.x;
        a.z = resolved.z;
        a.yaw = Math.atan2(dx, dz);
      }
      // Lock boxers face-to-face dead-on throughout the bout
      if (a.mode === "fight" && a.withId) {
        const opponent = map.get(a.withId);
        if (opponent && opponent.floor === a.floor) {
          a.yaw = Math.atan2(opponent.x - a.x, opponent.z - a.z);
        }
      }
      if (a.moving) a.stall = 0;
      else if (
        a.mode !== "talk" &&
        a.mode !== "clash" &&
        a.mode !== "fight" &&
        a.mode !== "ride"
      ) {
        a.stall += step;
      }
    }

    // Hard solid bodies, push fully apart (multi-pass so piles don't melt)
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = map.get(ids[i]);
          const b = map.get(ids[j]);
          if (!a || !b || a.floor !== b.floor) continue;
          if (a.mode === "ride" || b.mode === "ride") continue;
          const partners =
            a.withId === b.id &&
            (a.mode === "talk" ||
              a.mode === "clash" ||
              a.mode === "fight");
          // Talk partners stand close; boxers maintain clean close punching range (1.12); everyone else is solid
          const minSep = partners
            ? a.mode === "fight"
              ? 1.12
              : AGENT_R * 1.65
            : SOLID_SEP;
          let dx = b.x - a.x;
          let dz = b.z - a.z;
          let d = Math.hypot(dx, dz);
          if (d >= minSep) continue;
          if (d < 0.001) {
            const ang = (hashId(a.id) + iter * 17) * 0.41;
            dx = Math.cos(ang);
            dz = Math.sin(ang);
            d = 1;
          }
          const overlap = (minSep - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          const ra = clampPad(a.x - nx * overlap, a.z - nz * overlap, a.floor);
          const rb = clampPad(b.x + nx * overlap, b.z + nz * overlap, b.floor);
          a.x = ra.x;
          a.z = ra.z;
          b.x = rb.x;
          b.z = rb.z;
        }
      }
    }

    // Keep the walk camera far enough back that the whole figure stays in frame
    const pose = walkPoseRef.current;
    if (pose) {
      const keep = 2.45;
      for (const id of ids) {
        const a = map.get(id);
        if (!a || a.floor !== pose.floor || a.mode === "ride") continue;
        const dx = a.x - pose.x;
        const dz = a.z - pose.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.05 || d >= keep) continue;
        const push = Math.min(0.18, (keep - d) * 0.55);
        const nx = dx / d;
        const nz = dz / d;
        const r = clampPad(a.x + nx * push, a.z + nz * push, a.floor);
        a.x = r.x;
        a.z = r.z;
      }
    }

    // interactions, same floor only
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
        // Longer exchanges so speech bubbles read as conversation, not flash cards
        const duration = live ? 6.8 : 5.2 + (hashId(key) % 28) / 10;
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
          0,
        );
        b.bubble = interactionLine(
          cb,
          ca,
          live ? "clash" : partnerOf.has(b.id) ? "date" : "talk",
          live,
          1,
        );
        started.add(key);
      }
    }

    // Visitor proximity, see player → run over → converse
    let nearest: { id: CharacterId; dist: number } | null = null;
    if (pose) {
      for (const id of ids) {
        const a = map.get(id);
        const ca = byId.get(id);
        if (!a || !ca || a.mode === "ride" || a.mode === "toEscalator") continue;
        if (a.floor !== pose.floor) continue;
        if (a.mode === "clash" || a.mode === "fight") continue;
        const dist = Math.hypot(a.x - pose.x, a.z - pose.z);
        if (dist > PLAYER_NOTICE_R) continue;
        if (!nearest || dist < nearest.dist) nearest = { id, dist };

        // Chase the player when spotted
        if (dist <= PLAYER_CHASE_R && dist > PLAYER_TALK_R) {
          if (
            a.mode === "wander" ||
            a.mode === "social" ||
            a.mode === "seek" ||
            a.mode === "talk"
          ) {
            a.mode = "seek";
            a.withId = null;
            a.speed = Math.max(a.speed, 3.1);
            if (t >= a.nextRepath || Math.hypot(a.tx - pose.x, a.tz - pose.z) > 0.9) {
              // Aim just in front of the player so they push into conversation
              const ang = Math.atan2(a.z - pose.z, a.x - pose.x);
              const stopX = pose.x + Math.cos(ang) * 0.85;
              const stopZ = pose.z + Math.sin(ang) * 0.85;
              setPath(a, stopX, stopZ);
              a.nextRepath = t + 0.35;
            }
            if (t > (noticedUntil.current.get(id) ?? 0)) {
              a.bubble = noticeLine(ca);
              noticedUntil.current.set(id, t + 5);
            }
          }
        }

        // Close enough → open chat (push into conversation)
        if (dist <= PLAYER_TALK_R) {
          a.mode = "talk";
          a.moving = false;
          a.talkUntil = Math.max(a.talkUntil, t + 4);
          a.yaw = Math.atan2(pose.x - a.x, pose.z - a.z);
          const talkCd = chasedTalkUntil.current.get(id) ?? 0;
          if (t > talkCd) {
            a.bubble = noticeLine(ca);
            chasedTalkUntil.current.set(id, t + 12);
            startTransition(() => onOpenTalk?.(id));
          }
        }
      }
    }
    const nearId = nearest?.id ?? null;
    if (nearId !== lastNearby.current) {
      lastNearby.current = nearId;
      startTransition(() => onNearby?.(nearId));
    }

    // Throttle React overlay sync and cap to max 1-2 nearby bubbles (no POV flood)
    if (overlayAcc.current >= 0.2) {
      overlayAcc.current = 0;
      const candidates: Array<Overlay & { score: number }> = [];
      for (const id of ids) {
        const a = map.get(id);
        if (!a?.bubble) continue;
        const kind: Overlay["kind"] =
          a.mode === "clash"
            ? "clash"
            : a.mode === "fight"
              ? "fight"
              : partnerOf.has(id)
                ? "date"
                : a.mode === "talk"
                  ? "talk"
                  : "idle";
        if (pose) {
          if (a.floor !== pose.floor) continue;
          const dist = Math.hypot(a.x - pose.x, a.z - pose.z);
          if (dist > 6.2) continue;
          candidates.push({ id, text: a.bubble, kind, score: dist });
        } else {
          const priority =
            kind === "fight" || kind === "clash"
              ? 0
              : kind === "date" || kind === "talk"
                ? 1
                : 2;
          candidates.push({ id, text: a.bubble, kind, score: priority });
        }
      }
      candidates.sort((x, y) => x.score - y.score);
      const overlays: Overlay[] = candidates
        .slice(0, 2)
        .map(({ id, text, kind }) => ({ id, text, kind }));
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
  const setNearby = talk?.setNearby;
  const openTalk = talk?.openTalk;

  const onDate = useMemo(
    () => new Set(liveDates.flatMap((d) => [d.a, d.b])),
    [liveDates],
  );

  const overlayById = useMemo(() => {
    const m = new Map<CharacterId, Overlay>();
    for (const o of overlays) m.set(o.id, o);
    return m;
  }, [overlays]);

  return (
    <group>
      <CharacterSim
        characters={zoneCharacters}
        liveDates={liveDates}
        agents={agents}
        onOverlays={setOverlays}
        onNearby={setNearby}
        onOpenTalk={openTalk}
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
