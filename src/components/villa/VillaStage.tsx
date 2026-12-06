"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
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
      <div className="absolute inset-0 grid place-items-center bg-[#0c0a09] font-mono text-[12px] text-faint">
        Loading 3D villa…
      </div>
    ),
  },
);

function UtcClock() {
  const clock = useClock();
  return (
    <div className="pointer-events-none absolute top-3.5 right-4 font-mono text-[11.5px] tracking-[0.06em] text-dim uppercase max-[900px]:hidden">
      {clock} UTC
    </div>
  );
}

export function VillaStage() {
  const { dim, zone, zoneCharacters, stats, liveDates, world, roomLabel } =
    useWorld();
  const s = world.site;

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
    <div className="relative h-full min-h-[380px] overflow-hidden border-r border-line bg-[#080808] max-[980px]:h-[62vh] max-[980px]:border-r-0 max-[980px]:border-b">
      {dim === "3d" && zone !== "afterglow" ? <Villa3D /> : <Villa2D />}

      <DimSwitch />
      <RoomSwitch />
      <UtcClock />

      {empty && (
        <div className="absolute top-[46%] left-1/2 z-10 w-[min(360px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line2 bg-[rgba(10,10,10,0.9)] p-[22px_26px] text-center">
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
          <div className="rounded-[14px] border border-white/10 bg-[rgba(10,8,7,0.82)] px-3 py-2 text-[12px] text-dim shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
            Use the <span className="text-text">Walk floors</span> panel (or
            floor badges on the building) to enter Floor 0–3 in POV.
          </div>
        ) : (
          <div className="rounded-[14px] border border-white/10 bg-[rgba(10,8,7,0.82)] px-3 py-2 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
            <FloorRail compact />
          </div>
        )}
        <div className="rounded-[14px] border border-white/10 bg-[rgba(10,8,7,0.82)] px-[18px] py-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <p className="text-[13px] leading-relaxed text-[#c9c0b4]">{hero}</p>
        </div>
      </div>

      <div className="pointer-events-none absolute right-4 bottom-3.5 z-[3] rounded-full border border-white/8 bg-black/40 px-3 py-1.5 font-mono text-[11px] tracking-[0.06em] text-dim uppercase backdrop-blur-sm max-[980px]:bottom-[auto] max-[980px]:top-[4.5rem] max-[980px]:right-3">
        {stats.movedIn} of {stats.residents} moved in · {liveDates.length} in a
        clash · {stats.couples} alliances
        {liveDates[0] ? ` · live @ ${roomLabel(liveDates[0].where)}` : ""}
      </div>
    </div>
  );
}
