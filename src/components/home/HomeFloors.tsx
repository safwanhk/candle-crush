"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GawxFloorArt } from "@/components/art/GawxIllustrations";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import {
  BUILDING_FLOORS,
  type BuildingFloorIndex,
  type BuildingFloorMeta,
} from "@/components/villa/villa3d/floorWalk";
import { useWorld } from "@/context/WorldContext";

const ELEVATOR_FLOORS: readonly BuildingFloorMeta[] = [...BUILDING_FLOORS].reverse();

function shortFloorName(name: string): string {
  return name.split("·").pop()?.trim() ?? name;
}

export function HomeFloors() {
  const { world, openCharacter } = useWorld();
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<BuildingFloorIndex>(3);

  const activeFloor =
    BUILDING_FLOORS.find((f) => f.index === activeIndex) ?? BUILDING_FLOORS[3];

  const floorResidents = world.characters.slice(
    activeFloor.index * 3,
    activeFloor.index * 3 + 3,
  );

  return (
    <section className="relative z-[2] border-y border-[rgba(60,60,250,0.14)] bg-[rgba(8,8,14,0.35)] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <div className="mx-auto max-w-[1100px]">
        <BlurFade delay={0.04}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[42ch]">
              <p className="label m-0 mb-2">The tower</p>
              <h2 className="font-display m-0 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold tracking-[-0.03em]">
                Four floors. One living stack.
              </h2>
            </div>
            <Link
              href="/building"
              className="text-[13px] font-medium text-[var(--accent-hover)] underline-offset-4 hover:underline"
            >
              Full walkthrough →
            </Link>
          </div>
        </BlurFade>

        <BlurFade delay={0.08} offset={14}>
          <div className="grid items-stretch gap-5 lg:grid-cols-[310px_1fr]">
            {/* Left column: Tower Elevator Shaft */}
            <div className="relative flex flex-col justify-between rounded-[14px] border border-[rgba(60,60,250,0.22)] bg-[rgba(5,5,8,0.72)] p-4 backdrop-blur-md">
              <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      background: activeFloor.accent,
                      boxShadow: `0 0 10px ${activeFloor.accent}`,
                    }}
                    aria-hidden
                  />
                  <span className="font-display text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--dim)]">
                    Elevator Panel
                  </span>
                </div>
                <span className="rounded-full border border-[rgba(60,60,250,0.3)] bg-[rgba(60,60,250,0.12)] px-2 py-0.5 font-display text-[10px] font-semibold tracking-[0.12em] text-[#8b93ff]">
                  LVL 0{activeFloor.index}
                </span>
              </div>

              {/* Floor buttons: grid on mobile, vertical skyscraper stack on desktop */}
              <div
                className="relative grid grid-cols-2 gap-2 lg:flex lg:flex-1 lg:flex-col lg:justify-between lg:gap-2.5"
                role="tablist"
                aria-label="Tower floors"
              >
                {/* Vertical guide rail on desktop */}
                <div
                  className="pointer-events-none absolute bottom-3 left-[15px] top-3 hidden w-px bg-gradient-to-b from-[#d6a3ff]/35 via-[#3c3cfa]/40 to-[#f0b45a]/35 lg:block"
                  aria-hidden
                />

                {ELEVATOR_FLOORS.map((floor) => {
                  const isActive = floor.index === activeFloor.index;
                  const title = shortFloorName(floor.name);

                  return (
                    <button
                      key={floor.index}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIndex(floor.index)}
                      onMouseEnter={() => setActiveIndex(floor.index)}
                      onFocus={() => setActiveIndex(floor.index)}
                      className={`group relative flex w-full cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-[10px] border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3c3cfa] lg:pl-8 ${
                        isActive
                          ? "border-[rgba(139,147,255,0.45)] bg-[rgba(60,60,250,0.14)] text-white"
                          : "border-white/[0.06] bg-[rgba(7,7,18,0.55)] text-[var(--dim)] hover:border-[rgba(60,60,250,0.3)] hover:bg-[rgba(60,60,250,0.07)] hover:text-white"
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="elevator-car"
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 380, damping: 30 }
                          }
                          className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[3px] rounded-full"
                          style={{
                            background: `linear-gradient(180deg, ${floor.accent}, #3c3cfa)`,
                            boxShadow: `0 0 14px ${floor.accent}`,
                          }}
                          aria-hidden
                        />
                      ) : null}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-display text-[10.5px] font-semibold tracking-[0.14em]"
                            style={{ color: isActive ? floor.accent : undefined }}
                          >
                            LVL {floor.index}
                          </span>
                        </div>
                        <div className="truncate font-display text-[14px] font-semibold tracking-[-0.02em] text-white">
                          {title}
                        </div>
                      </div>

                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-110"
                        style={{
                          background: isActive
                            ? floor.accent
                            : "rgba(255,255,255,0.16)",
                          boxShadow: isActive
                            ? `0 0 12px ${floor.accent}`
                            : "none",
                        }}
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 hidden items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-[var(--dim)] lg:flex">
                <span>4 walkable slabs</span>
                <span className="font-display tracking-[0.08em] text-[#8b93ff]">
                  3D READY
                </span>
              </div>
            </div>

            {/* Right column: Live Floor Stage Preview */}
            <div className="relative overflow-hidden rounded-[14px] border border-[rgba(60,60,250,0.28)] bg-[rgba(7,7,18,0.82)] p-6 backdrop-blur-md max-[980px]:p-5">
              <BorderBeam
                size={150}
                duration={10}
                colorFrom={activeFloor.accent}
                colorTo="#3c3cfa"
                borderWidth={1.5}
              />

              {/* Atmospheric radial accent glow */}
              <div
                className="pointer-events-none absolute inset-0 transition-[background] duration-500"
                style={{
                  background: `radial-gradient(ellipse 65% 55% at 75% 22%, ${activeFloor.accent}24, transparent 65%), radial-gradient(ellipse 50% 45% at 15% 88%, rgba(60,60,250,0.16), transparent 62%)`,
                }}
                aria-hidden
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFloor.index}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: reduce ? 0.12 : 0.24, ease: "easeOut" }}
                  className="relative z-[1] flex h-full flex-col justify-between gap-6"
                >
                  <div className="grid items-center gap-6 md:grid-cols-[1.08fr_0.92fr]">
                    {/* Floor art showcase */}
                    <motion.div
                      whileHover={
                        reduce ? undefined : { y: -4, scale: 1.02 }
                      }
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="relative overflow-hidden rounded-[12px] border border-white/[0.08] bg-[rgba(5,5,8,0.78)] p-3 shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
                    >
                      <div
                        className="pointer-events-none absolute -inset-4 opacity-35 blur-2xl"
                        style={{
                          background: `radial-gradient(circle at 50% 50%, ${activeFloor.accent}55, transparent 70%)`,
                        }}
                        aria-hidden
                      />
                      <GawxFloorArt
                        floorIndex={activeFloor.index}
                        accent={activeFloor.accent}
                        className="relative z-[1] h-[165px] w-full sm:h-[185px]"
                      />
                    </motion.div>

                    {/* Floor metadata + copy */}
                    <div>
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-[0.14em]"
                          style={{
                            color: activeFloor.accent,
                            borderColor: `${activeFloor.accent}55`,
                            background: `${activeFloor.accent}18`,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: activeFloor.accent }}
                            aria-hidden
                          />
                          LVL {activeFloor.index}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--dim)]">
                          Live Floor Blueprint
                        </span>
                      </div>

                      <h3 className="font-display m-0 text-[clamp(1.45rem,3vw,2rem)] font-semibold tracking-[-0.03em] text-white">
                        {shortFloorName(activeFloor.name)}
                      </h3>

                      <p className="mt-3 mb-0 text-[14px] leading-relaxed text-[var(--dim)]">
                        {activeFloor.blurb}
                      </p>
                    </div>
                  </div>

                  {/* Residents on this floor + CTAs */}
                  <div className="flex flex-col gap-5 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="m-0 mb-2.5 font-display text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--dim)]">
                        Residents on LVL {activeFloor.index}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {floorResidents.map((resident) => (
                          <button
                            key={resident.id}
                            type="button"
                            onClick={() => openCharacter(resident.id)}
                            className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[rgba(5,5,8,0.75)] py-1 pl-1 pr-3 text-[12px] font-medium text-white transition-colors hover:border-[rgba(139,147,255,0.5)] hover:bg-[rgba(60,60,250,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3c3cfa]"
                            aria-label={`Inspect ${resident.name} ($${resident.ticker})`}
                          >
                            <CharacterLogo
                              character={resident}
                              size={26}
                              rounded="full"
                            />
                            <span className="font-display tracking-wide">
                              ${resident.ticker}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/building/walk/${activeFloor.index}`}
                        className="inline-flex h-10 items-center justify-center rounded-[7px] bg-[#3c3cfa] px-4 text-[13px] font-semibold text-white shadow-[0_0_24px_rgba(60,60,250,0.45)] transition-colors hover:bg-[#4e4eff]"
                      >
                        Walk LVL {activeFloor.index} in 3D →
                      </Link>
                      <Link
                        href="/building"
                        className="inline-flex h-10 items-center justify-center rounded-[7px] border border-white/[0.12] bg-[rgba(12,12,20,0.55)] px-4 text-[13px] font-medium text-white transition-colors hover:border-[rgba(139,147,255,0.45)]"
                      >
                        All Floors
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
