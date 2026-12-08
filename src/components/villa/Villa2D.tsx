"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BeanSprite } from "@/components/characters/Avatar";
import { ProximityChat } from "@/components/chat/ProximityChat";
import { useTalkOptional } from "@/context/TalkContext";
import { useWorld } from "@/context/WorldContext";
import type { Character, VillaRoom } from "@/lib/types";
import type { RoomDef } from "@/data/rooms";

type LaidOut = Character & { lx: number; ly: number; tilt: number };

const LABEL_BAND = 0.16; // reserved top band for name plate (fraction of room h)
const PAD = 0.06;
const BOTTOM_PAD = 0.22; // sticker + name plate extend below center

/** Pack residents inside room bounds with collision avoidance + label clearance. */
function layoutResidents(
  characters: Character[],
  rooms: RoomDef[],
): LaidOut[] {
  const byRoom = new Map<VillaRoom, Character[]>();
  for (const c of characters) {
    const list = byRoom.get(c.room) ?? [];
    list.push(c);
    byRoom.set(c.room, list);
  }

  const out: LaidOut[] = [];
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  for (const [roomId, list] of byRoom) {
    const room = roomMap.get(roomId);
    if (!room) {
      list.forEach((c, i) =>
        out.push({
          ...c,
          lx: c.x,
          ly: c.y,
          tilt: ((i * 7) % 11) - 5,
        }),
      );
      continue;
    }

    const usableX0 = room.x + PAD * room.w;
    const usableX1 = room.x + room.w * (1 - PAD);
    const usableY0 = room.y + room.h * (LABEL_BAND + 0.08);
    const usableY1 = room.y + room.h * (1 - BOTTOM_PAD);
    const cols = Math.max(1, Math.ceil(Math.sqrt(list.length)));
    const rows = Math.max(1, Math.ceil(list.length / cols));

    list.forEach((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const lx =
        cols === 1
          ? (usableX0 + usableX1) / 2
          : usableX0 + ((col + 0.5) / cols) * (usableX1 - usableX0);
      const ly =
        rows === 1
          ? (usableY0 + usableY1) / 2
          : usableY0 + ((row + 0.5) / rows) * (usableY1 - usableY0);
      out.push({
        ...c,
        lx,
        ly,
        tilt: ((c.id.charCodeAt(0) * 3 + i * 5) % 13) - 6,
      });
    });
  }

  return out;
}

export function Villa2D() {
  const { zoneCharacters, zone, openCharacter, liveDates, world, findCharacter } =
    useWorld();
  const talk = useTalkOptional();
  const [lit, setLit] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0, scale: 1 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
    null,
  );
  const stageRef = useRef<HTMLDivElement>(null);

  const rooms = useMemo(
    () =>
      world.rooms.filter((r) =>
        r.zones.includes(
          zone === "open-floor"
            ? "open-floor"
            : zone === "afterglow"
              ? "afterglow"
              : "villa",
        ),
      ),
    [zone, world.rooms],
  );

  const laidOut = useMemo(
    () => layoutResidents(zoneCharacters, rooms),
    [zoneCharacters, rooms],
  );

  const onDateIds = new Set(liveDates.flatMap((d) => [d.a, d.b]));
  const liveRooms = new Set(liveDates.map((d) => d.where));
  const liveClash = liveDates[0] ?? null;

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setLit(true);
      return;
    }
    const t = window.setTimeout(() => setLit(true), 40);
    return () => window.clearTimeout(t);
  }, [zone]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      px: pan.x,
      py: pan.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setPan((p) => ({
      ...p,
      x: drag.current!.px + (e.clientX - drag.current!.x),
      y: drag.current!.py + (e.clientY - drag.current!.y),
    }));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setPan((p) => ({
      ...p,
      scale: Math.min(1.8, Math.max(0.75, p.scale - e.deltaY * 0.001)),
    }));
  };

  return (
    <div
      ref={stageRef}
      className={`villa-2d absolute inset-0 overflow-hidden bg-[var(--pool-night)] ${lit ? "villa-lights-on" : ""}`}
      style={
        lit
          ? { animation: "cc-lights-on 0.7s ease-out both" }
          : { filter: "brightness(0.55)" }
      }
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
    >
      <div
        className="absolute inset-[2%] origin-center will-change-transform"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${pan.scale})`,
        }}
      >
        {/* Floor plate */}
        <div className="absolute inset-0 overflow-hidden rounded-[var(--radius-panel)] border-[3px] border-[var(--ink)] bg-[var(--elevated)] shadow-[var(--shadow-hard-lg)]">
          {rooms.map((room, i) => (
            <RoomPlate
              key={room.id}
              room={room}
              live={liveRooms.has(room.id)}
              delay={i * 70}
              lit={lit}
            />
          ))}

          {liveClash ? (
            <ClashBurst
              a={findCharacter(liveClash.a)}
              b={findCharacter(liveClash.b)}
              laidOut={laidOut}
              rooms={rooms}
              where={liveClash.where}
              line={liveClash.latestLine}
            />
          ) : null}

          {laidOut.map((c, i) => (
            <ResidentSticker
              key={c.id}
              character={c}
              index={i}
              onDate={onDateIds.has(c.id)}
              lit={lit}
              onOpen={() => {
                if (talk) talk.openTalk(c.id);
                else openCharacter(c.id);
              }}
            />
          ))}
        </div>
      </div>
      <ProximityChat />
    </div>
  );
}

function RoomPlate({
  room,
  live,
  delay,
  lit,
}: {
  room: RoomDef;
  live: boolean;
  delay: number;
  lit: boolean;
}) {
  const material = ROOM_MATERIAL[room.id];
  return (
    <div
      className="villa-room absolute overflow-hidden"
      style={{
        left: `${room.x * 100}%`,
        top: `${room.y * 100}%`,
        width: `${room.w * 100}%`,
        height: `${room.h * 100}%`,
        borderRadius: material.radius,
        border: `2.5px solid var(--ink)`,
        background: material.floor,
        boxShadow: live
          ? `inset 0 0 0 2px var(--sun), 3px 3px 0 var(--ink)`
          : `3px 3px 0 var(--ink)`,
        opacity: lit ? 1 : 0.4,
        transition: lit ? `opacity 0.35s ease ${delay}ms` : undefined,
        clipPath: material.clip,
      }}
    >
      {/* Floor pattern overlay */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
        preserveAspectRatio="none"
      >
        {material.pattern}
      </svg>

      {/* Props */}
      <div className="pointer-events-none absolute inset-0 top-[18%] opacity-70">
        <RoomProps id={room.id} />
      </div>

      {/* Wall-edge name plate — reserved label zone */}
      <div
        className="absolute top-0 left-0 right-0 z-[2] flex justify-start px-1.5 pt-1.5"
        style={{ height: `${LABEL_BAND * 100}%` }}
      >
        <span
          className="inline-flex max-w-full items-center gap-1.5 truncate rounded-[var(--radius-chip)] border-2 border-[var(--ink)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)] shadow-[2px_2px_0_var(--ink)]"
          style={{ background: material.plate }}
        >
          {live ? (
            <span className="broadcast-live !px-1 !py-0 !text-[9px]">LIVE</span>
          ) : null}
          {room.label}
        </span>
      </div>
    </div>
  );
}

const ROOM_MATERIAL: Record<
  VillaRoom,
  {
    floor: string;
    plate: string;
    radius: string;
    clip?: string;
    pattern: ReactNode;
  }
> = {
  "candle-deck": {
    floor: "#5c3d2e",
    plate: "#e8b86d",
    radius: "12px 12px 4px 4px",
    pattern: (
      <>
        {Array.from({ length: 8 }).map((_, i) => (
          <line
            key={i}
            x1="0"
            y1={`${(i + 1) * 12}%`}
            x2="100%"
            y2={`${(i + 1) * 12}%`}
            stroke="#3d281c"
            strokeWidth="2"
          />
        ))}
      </>
    ),
  },
  "wick-cafe": {
    floor: "#d4c4a8",
    plate: "#f0c674",
    radius: "4px",
    pattern: (
      <>
        {Array.from({ length: 6 }).map((_, row) =>
          Array.from({ length: 8 }).map((_, col) => (
            <rect
              key={`${row}-${col}`}
              x={`${col * 12.5}%`}
              y={`${row * 16.6}%`}
              width="12.5%"
              height="16.6%"
              fill={(row + col) % 2 === 0 ? "#c4b498" : "#e0d4bc"}
            />
          )),
        )}
      </>
    ),
  },
  "pump-arcade": {
    floor: "#1a1a2e",
    plate: "#ff5c8a",
    radius: "8px",
    pattern: (
      <>
        {Array.from({ length: 4 }).map((_, row) =>
          Array.from({ length: 5 }).map((_, col) => (
            <rect
              key={`${row}-${col}`}
              x={`${col * 20}%`}
              y={`${row * 25}%`}
              width="20%"
              height="25%"
              fill={
                (row + col) % 2 === 0
                  ? "#2a1840"
                  : col % 2 === 0
                    ? "#1f6f78"
                    : "#ff5c8a33"
              }
              stroke="#0a1f26"
              strokeWidth="1"
            />
          )),
        )}
      </>
    ),
  },
  observatory: {
    floor: "#0d1b2a",
    plate: "#7ec8e3",
    radius: "50%",
    clip: "ellipse(50% 48% at 50% 50%)",
    pattern: (
      <>
        {[
          [20, 30],
          [70, 25],
          [40, 60],
          [80, 70],
          [15, 75],
          [55, 40],
        ].map(([x, y], i) => (
          <circle key={i} cx={`${x}%`} cy={`${y}%`} r="2" fill="#f4f6f3" opacity="0.7" />
        ))}
      </>
    ),
  },
  "server-closet": {
    floor: "#2a3038",
    plate: "#3ddc84",
    radius: "4px",
    pattern: (
      <>
        {Array.from({ length: 10 }).map((_, i) => (
          <line
            key={`v${i}`}
            x1={`${i * 10}%`}
            y1="0"
            x2={`${i * 10}%`}
            y2="100%"
            stroke="#1a1e24"
            strokeWidth="1"
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line
            key={`h${i}`}
            x1="0"
            y1={`${i * 12.5}%`}
            x2="100%"
            y2={`${i * 12.5}%`}
            stroke="#1a1e24"
            strokeWidth="1"
          />
        ))}
      </>
    ),
  },
  "dance-rug": {
    floor: "#2d1b4e",
    plate: "#d6a3ff",
    radius: "12px",
    pattern: (
      <>
        {Array.from({ length: 4 }).map((_, row) =>
          Array.from({ length: 4 }).map((_, col) => {
            const colors = ["#ff5c8a", "#ffc93c", "#3ddc84", "#1f6f78"];
            return (
              <rect
                key={`${row}-${col}`}
                x={`${col * 25}%`}
                y={`${row * 25}%`}
                width="25%"
                height="25%"
                fill={colors[(row + col) % 4]}
                opacity="0.55"
                stroke="#0a1f26"
                strokeWidth="2"
              />
            );
          }),
        )}
      </>
    ),
  },
  library: {
    floor: "#4a3428",
    plate: "#f0c674",
    radius: "4px 12px 4px 12px",
    pattern: (
      <>
        {Array.from({ length: 6 }).map((_, i) => (
          <line
            key={i}
            x1="0"
            y1={`${(i + 1) * 14}%`}
            x2="100%"
            y2={`${(i + 1) * 14}%`}
            stroke="#3a281e"
            strokeWidth="3"
          />
        ))}
      </>
    ),
  },
  "park-bench": {
    floor: "#3d6b4f",
    plate: "#86efac",
    radius: "16px 16px 4px 4px",
    pattern: (
      <>
        {Array.from({ length: 12 }).map((_, i) => (
          <circle
            key={i}
            cx={`${10 + (i % 4) * 25}%`}
            cy={`${20 + Math.floor(i / 4) * 28}%`}
            r="8"
            fill="#2d5a3f"
            opacity="0.5"
          />
        ))}
      </>
    ),
  },
  commons: {
    floor: "#1f6f78",
    plate: "#ffc93c",
    radius: "20px",
    pattern: (
      <>
        <ellipse
          cx="50%"
          cy="55%"
          rx="38%"
          ry="28%"
          fill="#2a8a94"
          opacity="0.5"
        />
        <ellipse
          cx="50%"
          cy="55%"
          rx="22%"
          ry="14%"
          fill="#3aa0aa"
          opacity="0.4"
        />
      </>
    ),
  },
};

function RoomProps({ id }: { id: VillaRoom }) {
  const stroke = "var(--ink)";
  const fill = "#f4f6f3";
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      {/* One light direction: shadows offset +2,+2 */}
      {id === "candle-deck" && (
        <>
          <rect x="28" y="62" width="44" height="8" rx="1" fill="#3d281c" />
          <rect x="26" y="60" width="44" height="8" rx="1" fill="#c4a574" stroke={stroke} strokeWidth="1.2" />
          {[36, 50, 64].map((x) => (
            <g key={x}>
              <rect x={x - 2} y="42" width="4" height="18" fill="#3d281c" />
              <rect x={x - 3} y="40" width="4" height="18" fill="#e8b86d" stroke={stroke} strokeWidth="1" />
              <path d={`M${x-1} 40 Q${x-4} 32 ${x-1} 26 Q${x+2} 32 ${x-1} 40`} fill="#ffc93c" stroke={stroke} strokeWidth="0.8" />
            </g>
          ))}
        </>
      )}
      {id === "wick-cafe" && (
        <>
          <rect x="20" y="58" width="60" height="14" rx="2" fill="#8b6914" />
          <rect x="18" y="56" width="60" height="14" rx="2" fill="#c4a574" stroke={stroke} strokeWidth="1.2" />
          <rect x="24" y="48" width="14" height="8" rx="1" fill="#eee" stroke={stroke} />
          <rect x="44" y="46" width="16" height="10" rx="1" fill="#eee" stroke={stroke} />
          {[30, 50, 70].map((x) => (
            <circle key={x} cx={x} cy="78" r="4" fill="#5c4030" stroke={stroke} />
          ))}
        </>
      )}
      {id === "pump-arcade" && (
        <>
          {[22, 44, 66].map((x) => (
            <g key={x}>
              <rect x={x + 1} y="38" width="14" height="32" rx="1" fill="#111" />
              <rect x={x} y="36" width="14" height="32" rx="1" fill="#ff5c8a" stroke={stroke} strokeWidth="1.2" />
              <rect x={x + 2} y="40" width="10" height="8" fill="#0f2f3a" stroke={stroke} />
              <circle cx={x + 5} cy="56" r="1.5" fill={fill} />
              <circle cx={x + 9} cy="56" r="1.5" fill={fill} />
            </g>
          ))}
        </>
      )}
      {id === "observatory" && (
        <>
          <circle cx="52" cy="56" r="18" fill="#0a1520" />
          <circle cx="50" cy="54" r="18" fill="none" stroke="#7ec8e3" strokeWidth="2" />
          <circle cx="50" cy="54" r="3" fill="#ffc93c" stroke={stroke} />
          <line x1="50" y1="36" x2="50" y2="72" stroke="#7ec8e3" strokeWidth="1" opacity="0.6" />
          <line x1="32" y1="54" x2="68" y2="54" stroke="#7ec8e3" strokeWidth="1" opacity="0.6" />
        </>
      )}
      {id === "server-closet" && (
        <>
          {[26, 54].map((x) => (
            <g key={x}>
              <rect x={x + 2} y="32" width="20" height="44" rx="1" fill="#111" />
              <rect x={x} y="30" width="20" height="44" rx="1" fill="#4a5560" stroke={stroke} strokeWidth="1.2" />
              {[40, 48, 56, 64].map((y) => (
                <rect key={y} x={x + 3} y={y} width="14" height="3" fill="#3ddc84" opacity="0.7" />
              ))}
            </g>
          ))}
        </>
      )}
      {id === "dance-rug" && (
        <>
          <rect x="30" y="48" width="40" height="6" rx="1" fill="#111" />
          <rect x="28" y="46" width="40" height="6" rx="1" fill="#ffc93c" stroke={stroke} />
          <circle cx="36" cy="70" r="5" fill="#ff5c8a" stroke={stroke} />
          <circle cx="64" cy="70" r="5" fill="#1f6f78" stroke={stroke} />
        </>
      )}
      {id === "library" && (
        <>
          {[40, 55, 70].map((y) => (
            <g key={y}>
              <line x1="14" y1={y + 1} x2="86" y2={y + 1} stroke="#2a1810" strokeWidth="2" />
              <line x1="14" y1={y} x2="86" y2={y} stroke="#8b6914" strokeWidth="2" />
              {[18, 30, 42, 54, 66, 78].map((x, i) => (
                <rect
                  key={x}
                  x={x}
                  y={y - 12}
                  width={5 + (i % 3)}
                  height="12"
                  fill={["#ff5c8a", "#ffc93c", "#3ddc84", "#1f6f78"][i % 4]}
                  stroke={stroke}
                  strokeWidth="0.6"
                />
              ))}
            </g>
          ))}
        </>
      )}
      {id === "park-bench" && (
        <>
          <path d="M24 72 Q50 28 76 72" fill="#2d5a3f" stroke={stroke} strokeWidth="1.5" />
          <rect x="28" y="74" width="44" height="6" rx="1" fill="#5c4030" stroke={stroke} />
          <line x1="32" y1="80" x2="32" y2="88" stroke={stroke} strokeWidth="2" />
          <line x1="68" y1="80" x2="68" y2="88" stroke={stroke} strokeWidth="2" />
        </>
      )}
      {id === "commons" && (
        <>
          <ellipse cx="52" cy="58" rx="28" ry="12" fill="#0c4048" />
          <ellipse cx="50" cy="56" rx="28" ry="12" fill="#f4e4c8" stroke={stroke} strokeWidth="1.5" />
          <rect x="22" y="48" width="18" height="8" rx="1" fill="#c4a574" stroke={stroke} />
          <rect x="60" y="48" width="18" height="8" rx="1" fill="#c4a574" stroke={stroke} />
        </>
      )}
    </svg>
  );
}

function ResidentSticker({
  character,
  index,
  onDate,
  lit,
  onOpen,
}: {
  character: LaidOut;
  index: number;
  onDate: boolean;
  lit: boolean;
  onOpen: () => void;
}) {
  const tilt = Math.max(-4, Math.min(4, character.tilt * 0.45));
  return (
    <button
      type="button"
      className="villa-resident absolute z-[2] text-center outline-none"
      style={{
        left: `${character.lx * 100}%`,
        top: `${character.ly * 100}%`,
        transform: `translate(-50%, -50%) rotate(${tilt}deg)`,
        ["--sticker-tilt" as string]: `${tilt}deg`,
        animation: lit
          ? `cc-sticker-pop 0.45s cubic-bezier(0.2, 0.9, 0.2, 1) ${80 + index * 45}ms both`
          : undefined,
        opacity: lit ? undefined : 0,
      }}
      onClick={onOpen}
      aria-label={`${character.name}, ${character.ticker}`}
    >
      <div className="relative mx-auto transition-transform duration-150 hover:-translate-y-1.5 focus-visible:-translate-y-1.5">
        <BeanSprite character={character} size={56} />
        {onDate ? (
          <span
            className="absolute -top-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)] text-[10px] font-semibold text-white"
            style={{ boxShadow: "0 0 0 2px #fff" }}
            aria-hidden
          >
            ×
          </span>
        ) : null}
      </div>

      <div
        className="mt-1.5 inline-flex min-w-[58px] flex-col items-center rounded-[6px] bg-white/95 px-2 py-1"
        style={{
          transform: `rotate(${-tilt}deg)`,
          boxShadow: "0 2px 0 rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.35)",
        }}
      >
        <span className="text-[12px] font-semibold leading-none tracking-[-0.02em] text-[#0a0a12]">
          {character.name}
        </span>
        <span className="mt-0.5 text-[10px] font-medium tabular-nums leading-none text-[#3c3cfa]">
          {character.ticker}
        </span>
      </div>
    </button>
  );
}

function ClashBurst({
  a,
  b,
  laidOut,
  rooms,
  where,
  line,
}: {
  a: Character | undefined;
  b: Character | undefined;
  laidOut: LaidOut[];
  rooms: RoomDef[];
  where: VillaRoom;
  line: string;
}) {
  if (!a || !b) return null;
  const la = laidOut.find((c) => c.id === a.id);
  const lb = laidOut.find((c) => c.id === b.id);
  const room = rooms.find((r) => r.id === where);
  const mx =
    la && lb
      ? (la.lx + lb.lx) / 2
      : room
        ? room.x + room.w / 2
        : 0.5;
  const my =
    la && lb
      ? Math.min(la.ly, lb.ly) - 0.04
      : room
        ? room.y + room.h * 0.42
        : 0.3;

  return (
    <div
      className="clash-burst pointer-events-none absolute z-[4] w-[min(220px,40%)] -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${mx * 100}%`,
        top: `${my * 100}%`,
        animation: "cc-clash-shake 0.5s ease-in-out 2",
      }}
    >
      <div
        className="relative border-2 border-[var(--castoria-white)] bg-[var(--accent)] px-3 py-2 text-left text-[12px] font-semibold leading-snug text-[var(--castoria-white)] shadow-[3px_3px_0_var(--ink)]"
        style={{
          clipPath:
            "polygon(0% 8%, 6% 0%, 14% 6%, 22% 0%, 30% 7%, 40% 1%, 48% 8%, 58% 0%, 68% 7%, 78% 1%, 88% 8%, 100% 2%, 100% 92%, 94% 100%, 86% 94%, 78% 100%, 68% 93%, 58% 100%, 48% 92%, 38% 100%, 28% 93%, 18% 100%, 8% 94%, 0% 100%)",
        }}
      >
        <div className="text-[10px] font-extrabold uppercase tracking-wide">
          {a.name} × {b.name}
        </div>
        <p className="m-0 mt-0.5 line-clamp-3">{line}</p>
      </div>
    </div>
  );
}
