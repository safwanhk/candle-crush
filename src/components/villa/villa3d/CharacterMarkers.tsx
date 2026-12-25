"use client";

/* Agent positions are mutated each frame on purpose. */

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
import { CharacterAvatar } from "@/components/villa/villa3d/characters/CharacterAvatar";
import type { VillaFigure } from "@/components/villa/villa3d/characters/castFigure";
import {
  standStill,
  walkToward,
  type Neighbour,
} from "@/components/villa/villa3d/characters/castLocomotion";
import {
  Director,
  idleStage,
  type Stage,
} from "@/components/villa/villa3d/director";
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
  /** Forward speed and turn rate, both with inertia */
  v: number;
  w: number;
  /** Personal walking pace */
  speed: number;
  running: boolean;
  /** Smoothed height, so steps up to the ring are not a jump */
  y: number | null;
  /** Standing about before the next stroll */
  pauseUntil: number;
  rested: boolean;
  /** Walking up to the visitor */
  chase: boolean;
  /** Both boxers are on their marks */
  onMark: boolean;
  bout: boolean;
  rideFrom: Waypoint | null;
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
  /** Set while the director runs this character's scene */
  stage: Stage | null;
  /** Bump to force agent rebuild after nav changes */
  navGen: number;
};

const NAV_GEN = 13;

/** Soft pad, agents ghost through furniture / walls, stay on the slab */
const PAD = 1.15;
/** Shoulder-width body radius */
const AGENT_R = 0.42;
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

/** A nearby place to stroll to, rather than a hike across the building */
function strollSpot(a: Agent): Waypoint {
  let best = freeWanderSpot(a.floor);
  for (let i = 0; i < 8; i++) {
    const d = Math.hypot(best.x - a.x, best.z - a.z);
    if (d > 2.5 && d < 10) break;
    best = freeWanderSpot(a.floor);
  }
  return best;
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

/** Visible floor finish above each structural slab */
const FLOOR_SURFACE = [0.031, 0.026, 0.012, 0.03] as const;

function agentWorldY(a: Agent) {
  if (a.ride) {
    const u = a.ride.t * a.ride.t * (3 - 2 * a.ride.t);
    const p = elevatorPoint(a.ride.from, a.ride.to, u);
    return p.y - LOUNGE_Y + FLOOR_SURFACE[a.ride.to];
  }
  const y = a.floor * BUILDING.floorH - LOUNGE_Y;
  if (a.floor === 1 && inRing(a.x, a.z, -0.35)) {
    return y + GYM_RING.deckY + 0.07;
  }
  return y + FLOOR_SURFACE[a.floor];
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
  shadow: new THREE.CircleGeometry(0.44, 28),
  aura: new THREE.RingGeometry(0.38, 0.43, 32),
  reticle: new THREE.RingGeometry(0.28, 0.295, 28),
  hitBody: new THREE.CapsuleGeometry(0.34, 1.12, 4, 10),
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

const _bubble = new THREE.Vector3();

/** Above the speaker's head, but never past the edges of the view */
function bubblePosition(
  el: THREE.Object3D,
  camera: THREE.Camera,
  size: { width: number; height: number },
): [number, number] {
  _bubble.setFromMatrixPosition(el.matrixWorld).project(camera);
  const x = (_bubble.x * 0.5 + 0.5) * size.width;
  const y = (-_bubble.y * 0.5 + 0.5) * size.height - 34;
  const side = Math.min(118, size.width / 2);
  const top = Math.min(104, size.height / 3);
  return [
    Math.min(size.width - side, Math.max(side, x)),
    Math.max(top, y),
  ];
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
  const figureRef = useRef<VillaFigure | null>(null);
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

  useFrame((state, dt) => {
    const a = agents.current.get(character.id);
    const g = group.current;
    if (!a || !g) return;
    const step = Math.min(dt, 0.05);
    const visitor = walkPoseRef.current;
    // Ceilings hide the other storeys, so nobody there needs drawing
    const level = visitor ? visitor.y / BUILDING.floorH : 0;
    g.visible =
      !visitor ||
      a.floor === visitor.floor ||
      a.mode === "ride" ||
      Math.abs(level - Math.round(level)) > 0.02;
    if (!g.visible) {
      // The bubble is plain HTML, so it has to be put away by hand
      if (htmlRef.current) htmlRef.current.style.display = "none";
      return;
    }
    const floorY = agentWorldY(a);
    a.y =
      a.y == null || a.ride || Math.abs(floorY - a.y) > 1
        ? floorY
        : THREE.MathUtils.damp(a.y, floorY, 9, step);
    g.position.set(a.x, a.y, a.z);

    const talking = a.mode === "talk" || a.mode === "clash";
    const turn = Math.floor(state.clock.elapsedTime / 3.4) % 2;
    const stage = a.stage;
    figureRef.current?.update(
      stage ? { ...stage, x: a.x, z: a.z, yaw: a.yaw } : {
        x: a.x,
        z: a.z,
        yaw: a.yaw,
        activity:
          a.mode === "fight" && a.bout ? "fight" : talking ? "talk" : "idle",
        speaking: !a.withId || (a.id < a.withId ? turn === 0 : turn === 1),
        lookYaw:
          a.chase && visitor
            ? Math.atan2(visitor.x - a.x, visitor.z - a.z)
            : null,
        carried: a.mode === "ride",
      },
      step,
    );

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
    const pose = visitor;
    const sameFloor = !pose || a.floor === pose.floor;
    const nearLabel = sameFloor && (focused || dist < (pose ? 18 : 28));
    const nearBubble = showBubble && sameFloor && dist < (pose ? 9.5 : 32);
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
        figureRef={figureRef}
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
        geometry={FLOOR_GEO.hitBody}
        material={HIT_MAT}
        position={[0, 0.9, 0]}
        onClick={(e) => {
          e.stopPropagation();
          // Letting go after dragging the view is not a click
          if (e.delta > 6) return;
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
      <group ref={labelRef} position={[0, 2.1, 0]}>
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
          position={[0, 2.4, 0]}
          center
          calculatePosition={bubblePosition}
          style={{ pointerEvents: "auto" }}
          zIndexRange={[30, 0]}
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
                className="w-max max-w-[212px] rounded-xl border bg-[rgba(7,8,14,0.82)] px-2.5 py-1.5 text-left shadow-[0_10px_28px_rgba(0,0,0,0.5)] backdrop-blur-md"
                style={{
                  borderColor: `${pillAccent}44`,
                  borderLeftColor: pillAccent,
                  borderLeftWidth: 2,
                }}
              >
                <p className="m-0 line-clamp-3 text-[13px] leading-[1.35] text-[#f4f6ff]">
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
/** Someone busy with their friends offers to chat from closer up */
const STAGE_NOTICE_R = 2.2;
const PLAYER_TALK_R = 1.05;
/** After a chat, step this far away before walking up opens another */
const PLAYER_REARM_R = 1.8;
/** Where cast members stop when they come over to the visitor */
const VISITOR_GAP = 2.5;

function CharacterSim({
  characters,
  liveDates,
  agents,
  onOverlays,
  onNearby,
  onOpenTalk,
  talkingTo,
}: {
  characters: Character[];
  liveDates: LiveDate[];
  agents: MutableRefObject<Map<CharacterId, Agent>>;
  onOverlays: (next: Overlay[]) => void;
  onNearby?: (id: CharacterId | null) => void;
  onOpenTalk?: (id: CharacterId) => void;
  /** Who the visitor is chatting with */
  talkingTo: CharacterId | null;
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

  // Rebuilt only when the cast changes, not on every feed update
  const castKey = characters.map((c) => c.id).join("|");
  const director = useMemo(() => new Director(new Set(castKey.split("|"))), [castKey]);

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
      const staged = director.has(c.id);
      if (existing?.navGen === NAV_GEN && !!existing.stage === staged) continue;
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
        yaw: Math.atan2(target.x - x, target.z - z),
        v: 0,
        w: 0,
        speed: 0.86 + ((h % 40) / 40) * 0.26,
        running: false,
        y: null,
        pauseUntil: 0,
        rested: false,
        chase: false,
        onMark: false,
        bout: false,
        rideFrom: null,
        mode: partnerOf.has(c.id) ? "seek" : "wander",
        withId: partnerOf.get(c.id) ?? null,
        talkUntil: 0,
        nextRepath: 0,
        cooldownUntil: 0,
        nextSocial: 4 + (h % 9),
        nextTrip: 20 + (h % 70),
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
        stage: staged ? idleStage() : null,
        navGen: NAV_GEN,
      };
      if (staged) agent.bubble = null;
      if (seededFloor != null) agent.talkUntil = 2.2;
      setPath(agent, target.x, target.z);
      map.set(c.id, agent);
    }
  }

  const lastOverlaySig = useRef("");
  const lastNearby = useRef<CharacterId | null>(null);
  const noticedUntil = useRef(new Map<CharacterId, number>());
  const chasedTalkUntil = useRef(new Map<CharacterId, number>());
  /** Already chatted with, and the visitor hasn't stepped away since */
  const chatted = useRef(new Set<CharacterId>());
  /** A chat was just asked for and may not be on screen yet */
  const openingUntil = useRef(0);
  const overlayAcc = useRef(0);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const map = agents.current;
    const allIds = characters.map((c) => c.id);
    const step = Math.min(dt, 0.05);
    overlayAcc.current += step;

    director.tick({
      get: (id) => map.get(id)!,
      t,
      dt: step,
      visitor: walkPoseRef.current,
      notice: (id) => noticeLine(byId.get(id)!),
      talkingTo,
    });
    // Everyone without a part in a scene wanders the building
    const ids = allIds.filter((id) => !map.get(id)?.stage);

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
      } else if (a.mode === "seek" && !a.chase) {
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

      // Blocked for a while: choose somewhere else to go, never relocate
      if (a.stall > 2.5 && a.mode !== "ride") {
        const next = strollSpot(a);
        a.stall = 0;
        if (a.mode === "toEscalator") {
          a.mode = "wander";
          a.tripTo = null;
          a.nextTrip = t + 5;
        }
        setPath(a, next.x, next.z);
        a.nextRepath = t + 40;
      }

      if (a.mode === "ride" && a.ride) {
        a.ride.t = Math.min(1, a.ride.t + step / RIDE_SEC);
        const u = a.ride.t * a.ride.t * (3 - 2 * a.ride.t);
        const p = elevatorPoint(a.ride.from, a.ride.to, u);
        // Settle into the middle of the car as the doors close
        const settle = Math.min(1, a.ride.t / 0.3);
        const from = a.rideFrom ?? p;
        a.x = from.x + (p.x - from.x) * settle;
        a.z = from.z + (p.z - from.z) * settle;
        a.v = 0;
        if (a.ride.t >= 1) {
          a.floor = a.ride.to;
          a.ride = null;
          a.mode = "wander";
          const spot = floorWanderSpot(a.floor, hashId(id) + Math.floor(t));
          setPath(a, spot.x, spot.z);
          a.nextRepath = t + 40;
          a.rested = false;
          a.nextTrip = t + 40 + Math.random() * 50;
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
          a.bout = false;
          a.onMark = false;
          a.mode = partnerOf.has(id) && a.floor === 2 ? "seek" : "wander";
          a.withId = partnerOf.get(id) ?? null;
          a.bubble = null;
          a.cooldownUntil = t + 3.5 + (hashId(id) % 4);
          a.nextRepath = t + 0.3;
          a.nextSocial = t + 8 + (hashId(id) % 6);
          a.nextFight = t + 6 + (hashId(id) % 7);
        } else if (a.mode === "fight" && a.withId) {
          // Circle each other inside punching range
          const other = map.get(a.withId);
          if (other && other.floor === a.floor) {
            const pKey = pairKey(id, other.id);
            const pSeed = hashId(pKey);
            const side = id < other.id ? 1 : -1;
            const orbitDir = pSeed % 2 === 0 ? 1 : -1;
            const orbitAng = t * 0.4 * orbitDir + (pSeed % 628) * 0.01;
            const halfSep = 0.42 + Math.sin(t * 1.4 + pSeed) * 0.025;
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
            a.onMark = Math.hypot(a.x - targetX, a.z - targetZ) < 0.55;
            if (!a.bout && a.onMark && other.onMark) {
              a.bout = true;
              other.bout = true;
              a.talkUntil = t + 9;
              other.talkUntil = t + 9;
            }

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
          // Stand and talk at a comfortable distance
          const other = map.get(a.withId);
          if (other && other.floor === a.floor) {
            const ox = a.x - other.x;
            const oz = a.z - other.z;
            const gap = Math.hypot(ox, oz) || 1;
            if (gap > 1.75) {
              const spot = clampPad(
                other.x + (ox / gap) * 1.3,
                other.z + (oz / gap) * 1.3,
                a.floor,
              );
              setPath(a, spot.x, spot.z);
            } else {
              setPath(a, a.x, a.z);
            }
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
        t >= a.nextFight &&
        // One ring, one bout at a time
        !ids.some((oid) => map.get(oid)?.mode === "fight")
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
          // Time to reach the ring; the bout clock starts once both are set
          a.talkUntil = t + 26;
          best.talkUntil = t + 26;
          a.nextFight = t + 34;
          best.nextFight = t + 34;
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
          a.nextTrip = t + 60;
        } else {
          a.nextTrip = t + 8;
        }
      }

      // Arrive at escalator → ride
      if (a.mode === "toEscalator") {
        const atCar =
          nearElevator(a.x, a.z) &&
          Math.hypot(a.x - a.tx, a.z - a.tz) < 0.4 &&
          a.path.length <= 1;
        const dest = a.tripTo;
        if (atCar && dest != null && dest !== a.floor) {
          const link =
            ESCALATOR_LINKS.find((l) => l.from === a.floor && l.to === dest) ??
            ESCALATOR_LINKS.find((l) => l.to === a.floor && l.from === dest) ??
            ESCALATOR_LINKS[0];
          a.mode = "ride";
          a.ride = { link, from: a.floor, to: dest, t: 0 };
          a.rideFrom = { x: a.x, z: a.z };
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
        a.rested = false;
        a.nextRepath = t + 45;
        a.nextSocial = t + 24 + Math.random() * 20;
      }

      // Repath / seek targets
      const visitor = walkPoseRef.current;
      const chasingPlayer =
        a.chase &&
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
            visitor.x + Math.cos(ang) * VISITOR_GAP,
            visitor.z + Math.sin(ang) * VISITOR_GAP,
          );
          a.nextRepath = t + 0.3;
        }
      } else if (
        a.mode !== "toEscalator" &&
        a.mode !== "fight" &&
        a.mode !== "talk" &&
        a.mode !== "clash"
      ) {
        const arrived =
          a.path.length === 0 && Math.hypot(a.tx - a.x, a.tz - a.z) < 0.3;
        if (arrived && !a.rested) {
          // Take a moment here: breathe, look around
          a.rested = true;
          a.pauseUntil = t + 2 + Math.random() * 5;
          a.nextRepath = Math.max(a.nextRepath, a.pauseUntil);
        }
        if (arrived ? t >= a.pauseUntil : t >= a.nextRepath) {
          const spot = strollSpot(a);
          setPath(a, spot.x, spot.z);
          a.rested = false;
          if (a.mode === "social") a.mode = "wander";
          a.nextRepath = t + 40;
        }
      }

      advancePath(a);

      const dist = Math.hypot(a.tx - a.x, a.tz - a.z);
      const fromX = a.x;
      const fromZ = a.z;
      const partner = a.withId ? map.get(a.withId) : undefined;
      const faceable = partner && partner.floor === a.floor ? partner : null;
      const partnerYaw = faceable
        ? Math.atan2(faceable.x - a.x, faceable.z - a.z)
        : null;
      const talking = a.mode === "talk" || a.mode === "clash";
      let wantsMove = false;

      if (a.mode === "fight" && a.bout && partnerYaw != null) {
        // Footwork: circle while facing the opponent
        const pace = Math.min(0.75, dist * 2.4) * step;
        if (dist > 0.001) {
          a.x += ((a.tx - a.x) / dist) * Math.min(pace, dist);
          a.z += ((a.tz - a.z) / dist) * Math.min(pace, dist);
        }
        a.v = 0;
        standStill(a, partnerYaw, step);
      } else if (chasingPlayer && visitor && dist < 0.35) {
        standStill(a, Math.atan2(visitor.x - a.x, visitor.z - a.z), step);
      } else if (talking && dist < 0.35) {
        standStill(
          a,
          partnerYaw ??
            (visitor ? Math.atan2(visitor.x - a.x, visitor.z - a.z) : null),
          step,
        );
      } else {
        // Jog only when there is somewhere to be; slow to a walk on approach
        const hurry = a.mode === "fight" || a.mode === "seek";
        a.running = hurry && dist > (a.running ? 2 : 5);
        const others: Neighbour[] = [];
        for (const oid of ids) {
          if (oid === id || oid === a.withId) continue;
          const o = map.get(oid);
          if (o && o.floor === a.floor && o.mode !== "ride") others.push(o);
        }
        const top = a.running ? a.speed + 1.35 : a.speed;
        wantsMove = !walkToward(a, a.tx, a.tz, top, others, step);
        const kept = clampPad(a.x, a.z, a.floor);
        a.x = kept.x;
        a.z = kept.z;
      }

      const moved = Math.hypot(a.x - fromX, a.z - fromZ);
      a.moving = moved > 0.08 * step;
      if (wantsMove && moved < 0.12 * step && Math.abs(a.w) < 0.3) {
        a.stall += step;
      } else {
        a.stall = 0;
      }
    }

    // Bodies ease apart when they overlap, at a pace feet can follow
    for (let iter = 0; iter < 2; iter++) {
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
          // Talkers keep arm's length, boxers stay in punching range, everyone else is solid
          const minSep = partners
            ? a.mode === "fight"
              ? 0.78
              : 1.0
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
          const overlap = Math.min((minSep - d) * 0.5, 0.45 * step);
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
        const push = Math.min(1.1 * step, (keep - d) * 0.55);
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
        const interactDist = live ? 1.9 : 1.5;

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
        setPath(a, a.x, a.z);
        setPath(b, b.x, b.z);
        a.rested = false;
        b.rested = false;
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
    for (const a of map.values()) a.chase = false;
    if (talkingTo) chatted.current.add(talkingTo);
    // Nobody cuts into a chat, or starts one as soon as the last has ended
    const mayOpen = () =>
      !talkingTo && t > openingUntil.current && chatted.current.size === 0;
    const open = (id: CharacterId) => {
      openingUntil.current = t + 1.5;
      chatted.current.add(id);
      startTransition(() => onOpenTalk?.(id));
    };
    if (pose) {
      for (const id of chatted.current) {
        const a = map.get(id);
        const away =
          !a ||
          a.floor !== pose.floor ||
          Math.hypot(a.x - pose.x, a.z - pose.z) > PLAYER_REARM_R;
        if (id !== talkingTo && away) chatted.current.delete(id);
      }
      for (const id of allIds) {
        const a = map.get(id);
        const ca = byId.get(id);
        if (!a || !ca || a.mode === "ride" || a.mode === "toEscalator") continue;
        if (a.floor !== pose.floor) continue;
        if (a.mode === "clash" || a.mode === "fight") continue;
        const dist = Math.hypot(a.x - pose.x, a.z - pose.z);
        if (dist > PLAYER_NOTICE_R) continue;
        // Let scenes be watched from a distance without a chat prompt over them
        if (
          (!a.stage || dist < STAGE_NOTICE_R) &&
          (!nearest || dist < nearest.dist)
        ) {
          nearest = { id, dist };
        }
        if (a.stage) {
          // Scenes play on; walking right up to someone opens a chat
          if (
            dist <= PLAYER_TALK_R &&
            mayOpen() &&
            t > (chasedTalkUntil.current.get(id) ?? 0)
          ) {
            chasedTalkUntil.current.set(id, t + 30);
            open(id);
          }
          continue;
        }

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
            a.chase = true;
            if (t >= a.nextRepath) {
              // Walk up and stop at a natural speaking distance
              const ang = Math.atan2(a.z - pose.z, a.x - pose.x);
              const stopX = pose.x + Math.cos(ang) * VISITOR_GAP;
              const stopZ = pose.z + Math.sin(ang) * VISITOR_GAP;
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
          setPath(a, a.x, a.z);
          const talkCd = chasedTalkUntil.current.get(id) ?? 0;
          if (mayOpen() && t > talkCd) {
            a.bubble = noticeLine(ca);
            chasedTalkUntil.current.set(id, t + 12);
            open(id);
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
      for (const id of allIds) {
        const a = map.get(id);
        if (!a?.bubble) continue;
        const kind: Overlay["kind"] = a.stage
          ? a.stage.tone
          : a.mode === "clash"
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
          if (dist > (a.stage ? 9 : 6.2)) continue;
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
        talkingTo={talk?.partnerId ?? null}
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
