"use client";

import { useMemo, useState } from "react";
import { BeanSprite } from "@/components/characters/Avatar";
import { useWorld } from "@/context/WorldContext";
import { ROOMS } from "@/data/rooms";
import type { CharacterId } from "@/lib/types";

export function Villa2D() {
  const { zoneCharacters, zone, openCharacter, liveDates } = useWorld();
  const [speech, setSpeech] = useState<{
    id: CharacterId;
    text: string;
  } | null>({
    id: "pepe",
    text: "If this café gets any softer I'm going to start charging rent for my feelings.",
  });

  const rooms = useMemo(
    () => ROOMS.filter((r) => r.zones.includes(zone === "open-floor" ? "open-floor" : zone === "afterglow" ? "afterglow" : "villa")),
    [zone],
  );

  const onDateIds = new Set(
    liveDates.flatMap((d) => [d.a, d.b]),
  );

  return (
    <div className="candle-grid absolute inset-0 overflow-hidden bg-[#0c0a09]">
      {rooms.map((room) => (
        <div
          key={room.id}
          className="absolute rounded-md border border-[rgba(255,255,255,0.08)]"
          style={{
            left: `${room.x * 100}%`,
            top: `${room.y * 100}%`,
            width: `${room.w * 100}%`,
            height: `${room.h * 100}%`,
            boxShadow: `inset 0 0 0 1px ${room.color}33`,
          }}
        >
          <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-full border border-[rgba(255,255,255,0.12)] bg-[rgba(8,8,10,0.62)] px-2.5 py-1 font-mono text-[10.5px] tracking-[0.1em] text-white/80 uppercase backdrop-blur-[4px]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                liveDates.some((d) => d.where === room.id) ? "hot-dot" : "bg-faint"
              }`}
            />
            {room.label}
          </div>
          <RoomDoodle id={room.id} color={room.color} />
        </div>
      ))}

      {zoneCharacters.map((c) => (
        <button
          key={c.id}
          type="button"
          className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
          style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
          onClick={() => {
            openCharacter(c.id);
          }}
          onMouseEnter={() =>
            setSpeech({
              id: c.id,
              text:
                c.id === "pepe"
                  ? "If this café gets any softer I'm going to start charging rent for my feelings."
                  : `${c.tagline}`,
            })
          }
        >
          {speech?.id === c.id && (
            <div
              className="absolute bottom-[110%] left-1/2 z-10 w-48 -translate-x-1/2 rounded-2xl border border-line2 bg-[rgba(12,10,9,0.92)] px-3 py-2 text-left text-[12px] leading-snug shadow-lg anim-pop"
              style={{ borderColor: c.color }}
            >
              <div className="mb-1 font-mono text-[10px] tracking-wider text-[color:var(--accent)] uppercase" style={{ color: c.color }}>
                {c.name}
              </div>
              {speech.text}
            </div>
          )}
          <div className="relative mx-auto">
            <BeanSprite character={c} />
            {onDateIds.has(c.id) && (
              <span className="absolute -top-1 -right-1 text-[10px]">♥</span>
            )}
          </div>
          <div className="mt-0.5 text-[12px] font-semibold leading-tight">{c.name}</div>
          <div className="font-mono text-[10px] text-dim">{c.ticker}</div>
        </button>
      ))}
    </div>
  );
}

function RoomDoodle({ id, color }: { id: string; color: string }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {id === "candle-deck" && (
        <>
          <rect x="15" y="55" width="30" height="12" rx="2" stroke={color} fill="none" />
          <line x1="20" y1="40" x2="20" y2="55" stroke={color} />
          <line x1="40" y1="40" x2="40" y2="55" stroke={color} />
        </>
      )}
      {id === "wick-cafe" && (
        <>
          <rect x="20" y="45" width="55" height="18" rx="2" stroke={color} fill="none" />
          <circle cx="30" cy="70" r="3" stroke={color} fill="none" />
          <circle cx="45" cy="70" r="3" stroke={color} fill="none" />
        </>
      )}
      {id === "pump-arcade" && (
        <>
          <rect x="18" y="40" width="14" height="28" stroke={color} fill="none" />
          <rect x="40" y="40" width="14" height="28" stroke={color} fill="none" />
          <rect x="62" y="40" width="14" height="28" stroke={color} fill="none" />
        </>
      )}
      {id === "observatory" && (
        <circle cx="50" cy="55" r="18" stroke={color} fill="none" />
      )}
      {id === "library" && (
        <>
          <line x1="20" y1="35" x2="80" y2="35" stroke={color} />
          <line x1="20" y1="50" x2="80" y2="50" stroke={color} />
          <line x1="20" y1="65" x2="80" y2="65" stroke={color} />
        </>
      )}
      {id === "dance-rug" && (
        <rect x="25" y="40" width="50" height="30" rx="4" stroke={color} fill="none" />
      )}
      {id === "server-closet" && (
        <>
          <rect x="25" y="30" width="20" height="45" stroke={color} fill="none" />
          <rect x="55" y="30" width="20" height="45" stroke={color} fill="none" />
        </>
      )}
      {id === "park-bench" && (
        <>
          <path d="M30 70 Q50 20 70 70" stroke={color} fill="none" />
          <line x1="25" y1="78" x2="75" y2="78" stroke={color} />
        </>
      )}
    </svg>
  );
}
