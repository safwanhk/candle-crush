"use client";

/* Agent positions are mutated each frame on purpose. */
/* eslint-disable react-hooks/immutability */

import { Billboard, Html, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  startTransition,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { CHARACTER_LOGOS } from "@/data/logos";
import { useWorld } from "@/context/WorldContext";
import { COMMONS_WORLD, VENUES, wx, wz } from "@/data/venues";
import type { Character, CharacterId, LiveDate } from "@/lib/types";

type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };

type AgentMode = "wander" | "seek" | "talk" | "clash" | "social";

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
  bubble: string | null;
  pulse: number;
};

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

const SOCIAL_BOUNDS = socialFloorBounds();
const COMMONS_BOUNDS: Bounds = {
  minX: COMMONS_WORLD.x0 + 1.1,
  maxX: COMMONS_WORLD.x1 - 1.1,
  minZ: COMMONS_WORLD.z0 + 1.0,
  maxZ: COMMONS_WORLD.z1 - 1.0,
};

function activeBounds(mode: AgentMode, home: Bounds): Bounds {
  if (mode === "seek" || mode === "clash" || mode === "talk" || mode === "social") {
    return SOCIAL_BOUNDS;
  }
  return home;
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

function interactionLine(
  self: Character,
  other: Character,
  kind: "talk" | "clash" | "date",
  live?: LiveDate,
) {
  if (kind === "clash" && live?.latestLine) {
    if (live.speaker === self.id) return live.latestLine.replace(/^[^:]+:\s*/, "");
    return `${other.name} is cooking something. Stay sharp.`;
  }
  if (kind === "date") {
    const lines = [
      `Okay but ${other.name} really said that.`,
      "This clash energy is illegal.",
      self.tagline,
      `Don't act cute, ${other.ticker}.`,
    ];
    return lines[hashId(self.id + other.id) % lines.length];
  }
  const lines = [
    self.tagline,
    `So… ${other.name}. What's the play?`,
    `${other.ticker} walks in and the room changes.`,
    self.lookingFor ? `Looking for: ${self.lookingFor}` : self.about.slice(0, 72),
    "We should not be this entertaining.",
  ];
  return lines[hashId(self.id + other.id + "talk") % lines.length];
}

/** Real coin logo as a billboard disc — no illustrated bean mesh. */
function LogoMesh({ character }: { character: Character }) {
  const src = CHARACTER_LOGOS[character.id] ?? CHARACTER_LOGOS.doge;
  const texture = useTexture(src);
  texture.colorSpace = THREE.SRGBColorSpace;

  return (
    <group>
      <Billboard follow>
        <mesh position={[0, 0.55, 0]} castShadow>
          <circleGeometry args={[0.38, 48]} />
          <meshBasicMaterial
            map={texture}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.55, -0.01]}>
          <ringGeometry args={[0.38, 0.44, 48]} />
          <meshBasicMaterial
            color={character.color}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </Billboard>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.28, 20]} />
        <meshBasicMaterial
          color="#000"
          transparent
          opacity={0.22}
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
  const group = useRef<THREE.Group>(null);
  const { openCharacter } = useWorld();
  const show = focused || !!overlay;

  useFrame((state) => {
    const a = agents.current.get(character.id);
    const g = group.current;
    if (!a || !g) return;
    g.position.x = a.x;
    g.position.z = a.z;
    const bob =
      a.mode === "talk" || a.mode === "clash"
        ? Math.sin(state.clock.elapsedTime * 3 + a.pulse) * 0.015
        : Math.sin(state.clock.elapsedTime * 6 + a.pulse) * 0.04;
    g.position.y = bob;
  });

  return (
    <group ref={group} position={spawn}>
      <LogoMesh character={character} />
      {dating && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.3, 0.36, 48]} />
          <meshBasicMaterial
            color={character.color}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      )}
      {(overlay?.kind === "talk" || overlay?.kind === "clash") && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <ringGeometry args={[0.42, 0.5, 40]} />
          <meshBasicMaterial
            color={overlay.kind === "clash" ? "#ff5c39" : "#7ec8e3"}
            transparent
            opacity={0.45}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Invisible click target — cheaper than always-on Html */}
      <mesh
        position={[0, 0.55, 0]}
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
        <sphereGeometry args={[0.55, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {show ? (
        <Html
          position={[0, 1.15, 0]}
          center
          distanceFactor={12}
          style={{ pointerEvents: "auto" }}
          zIndexRange={[100, 0]}
        >
          <button
            type="button"
            className="flex flex-col items-center border-0 bg-transparent p-0"
            onClick={() => {
              onFocus(character.id);
              openCharacter(character.id);
            }}
          >
            <div
              className="mb-1.5 w-[190px] rounded-2xl border bg-[rgba(12,10,9,0.94)] px-3 py-2 text-left text-[11px] leading-snug text-[#f4efe8]"
              style={{
                borderColor:
                  overlay?.kind === "clash"
                    ? "rgba(255,92,57,.55)"
                    : overlay?.kind === "date" || dating
                      ? "rgba(255,79,123,.5)"
                      : overlay?.kind === "talk"
                        ? "rgba(126,200,227,.45)"
                        : character.color,
              }}
            >
              <div
                className="mb-1 font-mono text-[9px] tracking-wider uppercase"
                style={{ color: character.color }}
              >
                {character.name}
                {dating ? " ♥" : ""}
                {overlay?.kind === "talk"
                  ? " · chatting"
                  : overlay?.kind === "clash"
                    ? " · clashing"
                    : ""}
              </div>
              {overlay?.text ?? character.tagline}
            </div>
            <div className="whitespace-nowrap text-[11.5px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.95)]">
              {character.name}
              {dating ? <span className="ml-1 text-[#ff4f7b]">♥</span> : null}
            </div>
          </button>
        </Html>
      ) : null}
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

    // keep clash partners seeking each other across rooms
    for (const id of ids) {
      const a = map.get(id);
      if (!a) continue;
      const partner = partnerOf.get(id);
      if (partner) {
        if (a.mode !== "talk" && a.mode !== "clash") {
          a.mode = "seek";
          a.withId = partner;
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

      if (a.mode === "talk" || a.mode === "clash") {
        if (t >= a.talkUntil) {
          a.mode = partnerOf.has(id) ? "seek" : "wander";
          a.withId = partnerOf.get(id) ?? null;
          a.bubble = null;
          a.cooldownUntil = t + 3.5 + (hashId(id) % 4);
          a.nextRepath = t + 0.3;
          a.nextSocial = t + 8 + (hashId(id) % 6);
        } else {
          continue;
        }
      }

      // leave room for a commons stroll so strangers meet
      if (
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
        if (other) {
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
        t >= a.nextRepath ||
        Math.hypot(a.tx - a.x, a.tz - a.z) < 0.35
      ) {
        if (a.mode === "social") {
          // head home after the commons lap
          const target = pickWanderTarget(home, hashId(id), t);
          a.tx = target.x;
          a.tz = target.z;
          a.mode = "wander";
          a.nextRepath = t + 3.2;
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

      const bounds = activeBounds(a.mode, home);
      const dx = a.tx - a.x;
      const dz = a.tz - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const boost =
          a.mode === "seek" ? 1.7 : a.mode === "social" ? 1.35 : 1;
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

    // soft separation
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = map.get(ids[i]);
        const b = map.get(ids[j]);
        if (!a || !b) continue;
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

    // interactions — any nearby pair can chat; clash pairs always can
    const started = new Set<string>();
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = map.get(ids[i]);
        const b = map.get(ids[j]);
        const ca = byId.get(ids[i]);
        const cb = byId.get(ids[j]);
        if (!a || !b || !ca || !cb) continue;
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
