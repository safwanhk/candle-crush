"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FloorRail } from "@/components/building/FloorRail";
import { DimSwitch } from "@/components/villa/DimSwitch";
import { RoomSwitch } from "@/components/villa/RoomSwitch";
import { Villa2D } from "@/components/villa/Villa2D";
import { useClock, useWorld } from "@/context/WorldContext";

const Villa3D = dynamic(
  () => import("@/components/villa/Villa3D").then((m) => m.Villa3D),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 grid place-items-center bg-[#0c0a09] font-mono text-[12px] tracking-[0.08em] text-faint uppercase">
        Loading 3D villa…
      </div>
    ),
  },
);

function UtcClock() {
  const clock = useClock();
  return (
    <div className="cc-glass-tight pointer-events-none absolute top-3.5 right-4 rounded-full px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-dim uppercase max-[900px]:hidden">
      {clock} UTC
    </div>
  );
}

export function VillaStage() {
  const { dim, zone, zoneCharacters, stats, liveDates, world, roomLabel } =
    useWorld();
  const s = world.site;
  const show3d = dim === "3d" && zone !== "afterglow";
  // Keep Canvas mounted after first open so Html portals don't race-unmount on 2D/3D toggle
  const [keep3d, setKeep3d] = useState(show3d);
  useEffect(() => {
    if (show3d) setKeep3d(true);
  }, [show3d]);

  const hero =
    zone === "afterglow"
      ? s.heroAfterglow
      : zone === "open-floor"
        ? s.heroOpenFloor
        : s.heroVilla;

  const empty =
    zoneCharacters.length === 0
      ? zone === "open-floor"
        ? { title: s.emptyOpenFloor, cta: true }
        : zone === "afterglow"
          ? { title: s.emptyAfterglow, cta: true }
          : null
      : null;

  return (
    <div className="relative h-full min-h-[380px] overflow-hidden border-r border-line bg-[#070605] max-[980px]:h-[62vh] max-[980px]:border-r-0 max-[980px]:border-b">
      {keep3d ? (
        <div
          className={`absolute inset-0 ${show3d ? "visible z-[1]" : "invisible pointer-events-none z-0"}`}
          aria-hidden={!show3d}
        >
          <Villa3D />
        </div>
      ) : null}
      {!show3d ? <Villa2D /> : null}

      <DimSwitch />
      <RoomSwitch />
      <UtcClock />

      {empty && (
        <div className="cc-glass absolute top-[46%] left-1/2 z-10 w-[min(360px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-2xl p-[22px_26px] text-center">
          <p className="text-dim">{empty.title}</p>
          {empty.cta && (
            <Link
              href="/enter"
              className="mt-3 inline-flex h-[38px] items-center rounded-[10px] bg-text px-4 font-medium text-[#0b0908]"
            >
              {s.navEnter}
            </Link>
          )}
        </div>
      )}

      <div className="absolute bottom-4 left-4 z-[3] max-w-[min(420px,calc(100%-2rem))] space-y-2 max-[980px]:right-4">
        {dim === "3d" ? (
          <div className="cc-glass rounded-[14px] px-3.5 py-2.5 text-[12px] leading-relaxed text-dim">
            Floors panel or badges → POV · east escalators move coins between
            levels · WASD · E to ride.
          </div>
        ) : (
          <div className="cc-glass rounded-[14px] px-3 py-2">
            <FloorRail compact />
          </div>
        )}
        <div className="cc-glass rounded-[14px] px-[18px] py-3.5">
          <p className="text-[13px] leading-relaxed text-[#d2c8bc]">{hero}</p>
        </div>
      </div>

      <div className="pointer-events-none absolute right-4 bottom-3.5 z-[3] rounded-full border border-white/10 bg-black/50 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-dim uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md max-[980px]:bottom-[auto] max-[980px]:top-[4.5rem] max-[980px]:right-3">
        <span className="text-text">{stats.movedIn}</span> of {stats.residents}{" "}
        moved in · <span className="text-accent">{liveDates.length}</span> in a
        clash · {stats.couples} alliances
        {liveDates[0] ? ` · live @ ${roomLabel(liveDates[0].where)}` : ""}
      </div>
    </div>
  );
}
