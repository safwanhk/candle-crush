"use client";

import { useMemo, useState } from "react";
import { BeanSprite } from "@/components/characters/Avatar";
import { useWorld } from "@/context/WorldContext";
import type { Character, CharacterId, VillaRoom } from "@/lib/types";
import type { RoomDef } from "@/data/rooms";

export function Villa2D() {
  const { zoneCharacters, zone, openCharacter, liveDates, world } = useWorld();
  const [speech, setSpeech] = useState<{
    id: CharacterId;
    text: string;
  } | null>({
    id: "pepe",
    text: "If this café gets any softer I'm going to start charging rent for my feelings.",
  });
  const [hoveredRoom, setHoveredRoom] = useState<VillaRoom | null>(null);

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

  const onDateIds = new Set(liveDates.flatMap((d) => [d.a, d.b]));
  const liveRooms = new Set(liveDates.map((d) => d.where));

  const atmosphere =
    zone === "afterglow"
      ? {
          wash: "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(240,180,90,0.14), transparent 55%), radial-gradient(ellipse 50% 40% at 80% 80%, rgba(255,140,80,0.06), transparent 50%)",
          tint: "#0c0a08",
        }
      : zone === "open-floor"
        ? {
            wash: "radial-gradient(ellipse 70% 50% at 40% 20%, rgba(126,200,227,0.08), transparent 50%), radial-gradient(ellipse 40% 35% at 70% 75%, rgba(255,92,57,0.05), transparent 45%)",
            tint: "#090b0c",
          }
        : {
            wash: "radial-gradient(ellipse 90% 70% at 50% 0%, rgba(255,92,57,0.12), transparent 50%), radial-gradient(ellipse 55% 45% at 15% 85%, rgba(240,180,90,0.07), transparent 50%), radial-gradient(ellipse 40% 35% at 90% 60%, rgba(214,163,255,0.04), transparent 45%)",
            tint: "#0a0807",
          };

  return (
    <div
      className="villa-2d absolute inset-0 overflow-hidden"
      style={{ background: atmosphere.tint }}
      onMouseLeave={() => {
        setHoveredRoom(null);
      }}
    >
      {/* Atmosphere wash */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: atmosphere.wash }}
      />

      {/* Soft floor grain + vignette */}
      <div className="villa-2d-grain pointer-events-none absolute inset-0 opacity-[0.35]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.55)_100%)]" />

      {/* Floor plate */}
      <div className="absolute inset-[2.5%] overflow-hidden rounded-[22px] border border-[rgba(255,255,255,0.08)] bg-[linear-gradient(165deg,#15120f_0%,#0f0c0a_42%,#0a0807_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),inset_0_0_0_1px_rgba(255,255,255,0.02),0_40px_90px_rgba(0,0,0,0.5)]">
        {/* Subtle parquet / board lines */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.09] mix-blend-overlay">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="villa-boards"
                width="48"
                height="12"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 12 H48"
                  stroke="rgba(255,230,200,0.4)"
                  strokeWidth="0.6"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#villa-boards)" />
          </svg>
        </div>

        {/* Corridor glow spine */}
        <div
          className="pointer-events-none absolute left-[26%] top-[32%] h-[22%] w-[48%] rounded-[40px] opacity-70 blur-2xl"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(255,200,140,0.16), transparent)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 50% 45%, rgba(255,140,80,0.06), transparent 70%)",
          }}
        />

        {rooms.map((room) => (
          <RoomPlate
            key={room.id}
            room={room}
            live={liveRooms.has(room.id)}
            active={hoveredRoom === room.id}
            onEnter={() => setHoveredRoom(room.id)}
          />
        ))}

        {zoneCharacters.map((c, i) => (
          <ResidentMarker
            key={c.id}
            character={c}
            index={i}
            onDate={onDateIds.has(c.id)}
            speaking={speech?.id === c.id}
            speechText={speech?.id === c.id ? speech.text : null}
            onOpen={() => openCharacter(c.id)}
            onHover={() =>
              setSpeech({
                id: c.id,
                text:
                  c.id === "pepe"
                    ? "If this café gets any softer I'm going to start charging rent for my feelings."
                    : c.tagline,
              })
            }
          />
        ))}
      </div>

      {/* Edge light rim */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.35)]" />
    </div>
  );
}

function RoomPlate({
  room,
  live,
  active,
  onEnter,
}: {
  room: RoomDef;
  live: boolean;
  active: boolean;
  onEnter: () => void;
}) {
  return (
    <div
      className="villa-room absolute overflow-hidden rounded-[15px] transition-[transform,box-shadow,border-color] duration-300"
      style={{
        left: `${room.x * 100}%`,
        top: `${room.y * 100}%`,
        width: `${room.w * 100}%`,
        height: `${room.h * 100}%`,
        border: `1px solid ${active || live ? `${room.color}77` : "rgba(255,255,255,0.1)"}`,
        background: `
          linear-gradient(160deg, ${room.color}22 0%, transparent 44%),
          linear-gradient(20deg, rgba(255,255,255,0.045), transparent 42%),
          rgba(18,15,13,0.94)
        `,
        boxShadow: live
          ? `inset 0 1px 0 rgba(255,255,255,0.08), inset 0 0 0 1px ${room.color}45, 0 0 34px ${room.color}28, inset 0 18px 40px rgba(0,0,0,0.28)`
          : active
            ? `inset 0 1px 0 rgba(255,255,255,0.08), inset 0 0 0 1px ${room.color}38, 0 14px 36px rgba(0,0,0,0.4), inset 0 18px 40px rgba(0,0,0,0.22)`
            : `inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -22px 44px rgba(0,0,0,0.4)`,
        transform: active ? "translateY(-1px) scale(1.005)" : undefined,
      }}
      onMouseEnter={onEnter}
    >
      {/* Corner notches */}
      <span
        className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 border-t border-l opacity-60"
        style={{ borderColor: room.color }}
      />
      <span
        className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 border-t border-r opacity-60"
        style={{ borderColor: room.color }}
      />
      <span
        className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l opacity-45"
        style={{ borderColor: room.color }}
      />
      <span
        className="pointer-events-none absolute right-2 bottom-2 h-2.5 w-2.5 border-r border-b opacity-45"
        style={{ borderColor: room.color }}
      />

      <div className="absolute top-2.5 left-2.5 z-[1] flex max-w-[calc(100%-12px)] items-center gap-1.5 rounded-full border border-white/12 bg-black/60 px-2.5 py-1 shadow-[0_6px_16px_rgba(0,0,0,0.35)] backdrop-blur-md">
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
            live ? "hot-dot" : ""
          }`}
          style={
            live
              ? undefined
              : { background: `${room.color}99`, boxShadow: `0 0 8px ${room.color}66` }
          }
        />
        <span className="truncate font-mono text-[10px] tracking-[0.12em] text-white/90 uppercase">
          {room.label}
        </span>
      </div>

      <RoomArt id={room.id} color={room.color} />

      {/* Floor sheen */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] opacity-50"
        style={{
          background: `linear-gradient(to top, ${room.color}18, transparent)`,
        }}
      />
      <div className="pointer-events-none absolute inset-x-[12%] top-[18%] h-[28%] rounded-full opacity-30 blur-xl"
        style={{ background: `radial-gradient(circle, ${room.color}33, transparent 70%)` }}
      />
    </div>
  );
}

function ResidentMarker({
  character,
  index,
  onDate,
  speaking,
  speechText,
  onOpen,
  onHover,
}: {
  character: Character;
  index: number;
  onDate: boolean;
  speaking: boolean;
  speechText: string | null;
  onOpen: () => void;
  onHover: () => void;
}) {
  return (
    <button
      type="button"
      className="villa-resident absolute z-[2] -translate-x-1/2 -translate-y-1/2 text-center outline-none"
      style={{
        left: `${character.x * 100}%`,
        top: `${character.y * 100}%`,
        animationDelay: `${(index % 7) * 0.18}s`,
      }}
      onClick={onOpen}
      onMouseEnter={onHover}
      onFocus={onHover}
      aria-label={`${character.name}, ${character.ticker}`}
    >
      {speaking && speechText ? (
        <div
          className="anim-pop absolute bottom-[118%] left-1/2 z-10 w-[min(210px,52vw)] -translate-x-1/2 rounded-[16px] border bg-[rgba(10,8,7,0.96)] px-3.5 py-2.5 text-left text-[12px] leading-snug backdrop-blur-md"
          style={{
            borderColor: `${character.color}77`,
            boxShadow: `0 18px 44px rgba(0,0,0,0.5), 0 0 0 1px ${character.color}28, 0 0 24px ${character.color}18`,
          }}
        >
          <div
            className="mb-1 font-mono text-[10px] tracking-[0.14em] uppercase"
            style={{ color: character.color }}
          >
            {character.name}
          </div>
          <p className="m-0 text-[#efe6dc]">{speechText}</p>
          <span
            className="absolute top-full left-1/2 -mt-px h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b bg-[rgba(10,8,7,0.96)]"
            style={{ borderColor: `${character.color}77` }}
          />
        </div>
      ) : null}

      <div className="relative mx-auto inline-grid place-items-center">
        {/* Ground shadow */}
        <span className="pointer-events-none absolute -bottom-1.5 left-1/2 h-2.5 w-10 -translate-x-1/2 rounded-[100%] bg-black/55 blur-[4px]" />
        {/* Aura */}
        <span
          className="pointer-events-none absolute inset-[-12px] rounded-full opacity-80 blur-md transition-opacity"
          style={{
            background: `radial-gradient(circle, ${character.color}40 0%, transparent 70%)`,
          }}
        />
        <span
          className="relative rounded-[18px] p-0.5"
          style={{
            boxShadow: speaking
              ? `0 0 0 2px ${character.color}99, 0 10px 28px ${character.color}40`
              : `0 0 0 1.5px ${character.color}55, 0 6px 16px rgba(0,0,0,0.35)`,
          }}
        >
          <BeanSprite character={character} size={46} />
        </span>
        {onDate ? (
          <span
            className="absolute -top-1 -right-1 grid h-5 w-5 place-items-center rounded-full border border-white/15 bg-[rgba(20,10,8,0.94)] text-[10px] shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
            style={{ color: "var(--accent)" }}
            aria-hidden
          >
            ♥
          </span>
        ) : null}
      </div>

      <div className="mt-1.5 flex flex-col items-center">
        <span className="rounded-md border border-white/8 bg-black/60 px-1.5 py-0.5 text-[11.5px] font-semibold leading-none tracking-[-0.01em] text-[#f6f1ea] shadow-[0_4px_10px_rgba(0,0,0,0.3)] backdrop-blur-sm">
          {character.name}
        </span>
        <span
          className="mt-0.5 font-mono text-[9.5px] tracking-[0.08em] uppercase"
          style={{ color: `${character.color}dd` }}
        >
          {character.ticker}
        </span>
      </div>
    </button>
  );
}

function RoomArt({ id, color }: { id: VillaRoom; color: string }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.62]"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {id === "candle-deck" && (
        <>
          <ellipse cx="50" cy="72" rx="28" ry="6" fill={color} opacity="0.12" />
          <rect
            x="22"
            y="58"
            width="56"
            height="10"
            rx="2"
            fill={`url(#g-${id})`}
            stroke={color}
            strokeWidth="0.8"
          />
          {[32, 50, 68].map((x) => (
            <g key={x}>
              <line
                x1={x}
                y1="42"
                x2={x}
                y2="58"
                stroke={color}
                strokeWidth="1.2"
              />
              <path
                d={`M${x} 42 Q${x - 3} 34 ${x} 28 Q${x + 3} 34 ${x} 42`}
                fill={color}
                opacity="0.85"
              />
              <circle cx={x} cy="26" r="1.6" fill="#fff4d6" opacity="0.9" />
            </g>
          ))}
        </>
      )}

      {id === "wick-cafe" && (
        <>
          <rect
            x="18"
            y="48"
            width="64"
            height="16"
            rx="3"
            fill={`url(#g-${id})`}
            stroke={color}
            strokeWidth="0.8"
          />
          <rect
            x="26"
            y="40"
            width="12"
            height="8"
            rx="1"
            stroke={color}
            fill="none"
          />
          <rect
            x="46"
            y="38"
            width="14"
            height="10"
            rx="1"
            stroke={color}
            fill="none"
          />
          <circle cx="30" cy="72" r="3.5" stroke={color} fill="none" />
          <circle cx="48" cy="72" r="3.5" stroke={color} fill="none" />
          <circle cx="66" cy="72" r="3.5" stroke={color} fill="none" />
          <path
            d="M62 46h10v4c0 3-2 5-5 5s-5-2-5-5v-4z"
            fill={color}
            opacity="0.35"
          />
        </>
      )}

      {id === "pump-arcade" && (
        <>
          {[22, 43, 64].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="36"
                width="16"
                height="34"
                rx="2"
                fill={`url(#g-${id})`}
                stroke={color}
                strokeWidth="0.8"
              />
              <rect
                x={x + 2.5}
                y="40"
                width="11"
                height="8"
                rx="1"
                fill="#0b0908"
                stroke={color}
                opacity="0.7"
              />
              <circle cx={x + 5} cy="56" r="1.6" fill={color} />
              <circle cx={x + 11} cy="56" r="1.6" fill={color} />
              <rect
                x={x + 3}
                y="62"
                width="10"
                height="2"
                rx="1"
                fill={color}
                opacity="0.5"
              />
            </g>
          ))}
        </>
      )}

      {id === "observatory" && (
        <>
          <circle
            cx="50"
            cy="54"
            r="22"
            fill={`url(#g-${id})`}
            stroke={color}
            strokeWidth="0.9"
          />
          <circle cx="50" cy="54" r="14" stroke={color} fill="none" opacity="0.5" />
          <circle cx="50" cy="54" r="3" fill={color} />
          <line x1="50" y1="32" x2="50" y2="76" stroke={color} opacity="0.35" />
          <line x1="28" y1="54" x2="72" y2="54" stroke={color} opacity="0.35" />
          {[
            [38, 40],
            [62, 42],
            [58, 66],
            [36, 62],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.2" fill="#fff" opacity="0.7" />
          ))}
        </>
      )}

      {id === "server-closet" && (
        <>
          {[24, 52].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="28"
                width="24"
                height="48"
                rx="2"
                fill={`url(#g-${id})`}
                stroke={color}
                strokeWidth="0.8"
              />
              {[36, 44, 52, 60].map((y) => (
                <rect
                  key={y}
                  x={x + 4}
                  y={y}
                  width="16"
                  height="3"
                  rx="0.5"
                  fill={color}
                  opacity="0.45"
                />
              ))}
              <circle cx={x + 12} cy="32" r="1.4" fill="#6ed9a0" />
            </g>
          ))}
        </>
      )}

      {id === "dance-rug" && (
        <>
          <rect
            x="18"
            y="34"
            width="64"
            height="40"
            rx="8"
            fill={`url(#g-${id})`}
            stroke={color}
            strokeWidth="0.9"
          />
          <rect
            x="28"
            y="42"
            width="44"
            height="24"
            rx="4"
            stroke={color}
            fill="none"
            opacity="0.55"
          />
          <path
            d="M40 54h20M50 44v20"
            stroke={color}
            strokeWidth="1.2"
            opacity="0.4"
          />
          <circle cx="36" cy="48" r="2" fill={color} opacity="0.5" />
          <circle cx="64" cy="60" r="2" fill={color} opacity="0.5" />
        </>
      )}

      {id === "library" && (
        <>
          {[34, 48, 62].map((y) => (
            <g key={y}>
              <line
                x1="16"
                y1={y}
                x2="84"
                y2={y}
                stroke={color}
                strokeWidth="1.4"
                opacity="0.55"
              />
              {[20, 30, 40, 50, 60, 70].map((x, i) => (
                <rect
                  key={x}
                  x={x}
                  y={y - 10}
                  width={5 + (i % 3)}
                  height="10"
                  fill={color}
                  opacity={0.25 + (i % 4) * 0.08}
                />
              ))}
            </g>
          ))}
        </>
      )}

      {id === "park-bench" && (
        <>
          <path
            d="M22 70 Q50 18 78 70"
            stroke={color}
            strokeWidth="1.4"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M30 70 Q50 32 70 70"
            stroke={color}
            strokeWidth="0.8"
            fill="none"
            opacity="0.35"
          />
          <rect
            x="26"
            y="72"
            width="48"
            height="5"
            rx="1.5"
            fill={`url(#g-${id})`}
            stroke={color}
          />
          <line x1="30" y1="77" x2="30" y2="84" stroke={color} />
          <line x1="70" y1="77" x2="70" y2="84" stroke={color} />
          <circle cx="42" cy="36" r="1.5" fill="#fff" opacity="0.5" />
          <circle cx="58" cy="28" r="1" fill="#fff" opacity="0.4" />
        </>
      )}

      {id === "commons" && (
        <>
          <ellipse
            cx="50"
            cy="55"
            rx="34"
            ry="18"
            fill={`url(#g-${id})`}
            stroke={color}
            strokeWidth="0.8"
            opacity="0.85"
          />
          <ellipse
            cx="50"
            cy="55"
            rx="18"
            ry="9"
            stroke={color}
            fill="none"
            opacity="0.4"
          />
          <circle cx="50" cy="55" r="3" fill={color} opacity="0.5" />
        </>
      )}
    </svg>
  );
}
