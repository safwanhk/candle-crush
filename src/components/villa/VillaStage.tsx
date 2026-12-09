"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FloorRail } from "@/components/building/FloorRail";
import { DimSwitch } from "@/components/villa/DimSwitch";
import { RoomSwitch } from "@/components/villa/RoomSwitch";
import { Villa2D } from "@/components/villa/Villa2D";
import { useWorld } from "@/context/WorldContext";

const Villa3D = dynamic(
  () => import("@/components/villa/Villa3D").then((m) => m.Villa3D),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 grid place-items-center bg-[var(--pool-night)] text-[13px] font-semibold text-[var(--dim)]">
        Loading 3D villa…
      </div>
    ),
  },
);

export function VillaStage() {
  const { dim, zone, zoneCharacters, world } = useWorld();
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
    <div className="relative h-full min-h-[380px] overflow-hidden border-r-2 border-[var(--ink)] bg-[var(--pool-night)] max-[980px]:h-[58vh] max-[980px]:border-r-0 max-[980px]:border-b-2">
      {keep3d ? (
        <div
          className={`absolute inset-0 ${show3d ? "visible z-[1]" : "invisible pointer-events-none z-0"}`}
          aria-hidden={!show3d}
        >
          <Villa3D />
        </div>
      ) : null}
      {!show3d ? <Villa2D /> : null}

      <RoomSwitch />
      <DimSwitch />

      {empty && (
        <div className="cc-panel absolute top-[46%] left-1/2 z-10 w-[min(360px,90%)] -translate-x-1/2 -translate-y-1/2 p-5 text-center">
          <p className="text-[var(--dim)]">{empty.title}</p>
          {empty.cta && (
            <Link
              href="/enter"
              className="mt-3 inline-flex h-9 items-center rounded-[var(--radius-chip)] border-2 border-[var(--ink)] bg-[var(--flamingo)] px-4 text-[13px] font-bold text-[var(--accent-ink)] shadow-[var(--shadow-hard-sm)]"
            >
              {s.navEnter}
            </Link>
          )}
        </div>
      )}

      <div className="absolute bottom-3 left-3 z-[3] flex max-w-[min(440px,calc(100%-1.5rem))] flex-col gap-2 max-[980px]:right-3 max-[980px]:max-w-none">
        {dim === "3d" ? (
          <p className="max-w-[40ch] text-[12px] leading-relaxed text-[var(--faint)]">
            Pick a floor to walk in. From inside, the elevator on the left
            takes you to another level. WASD to move.
          </p>
        ) : (
          <FloorRail compact />
        )}
        <p className="max-w-[42ch] text-[13px] leading-relaxed text-[var(--dim)]">
          {hero}
        </p>
      </div>
    </div>
  );
}
