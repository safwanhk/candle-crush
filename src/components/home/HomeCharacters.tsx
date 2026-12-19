"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { Floating3DParticles } from "@/components/ui/floating-3d-particles";
import { Marquee } from "@/components/ui/marquee";
import { Meteors } from "@/components/ui/meteors";
import { OrbitingCircles } from "@/components/ui/orbiting-circles";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { SparklinePill } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { MOCK_MARKET, mockSparkline } from "@/data/market";
import type { Character, RelationEdge } from "@/lib/types";

interface RelationMeta {
  kind: "alliance" | "rivalry";
  label: string;
  dotColor: string;
  textColor: string;
  borderColor: string;
  bgColor: string;
}

function classifyRelation(edge: RelationEdge): RelationMeta {
  const isRivalry =
    edge.status === "ex" || (typeof edge.score === "number" && edge.score <= 4);

  if (isRivalry) {
    return {
      kind: "rivalry",
      label: edge.status === "ex" ? "Rivalry · Split" : "Rivalry",
      dotColor: "#FF4D6D",
      textColor: "#FF4D6D",
      borderColor: "rgba(255,77,109,0.4)",
      bgColor: "rgba(255,77,109,0.12)",
    };
  }

  const stageLabel: Record<RelationEdge["status"], string> = {
    left_together: "Alliance · Left Together",
    taken: "Alliance · Locked In",
    dating: "Alliance · Dating",
    on_date: "Alliance · On Date",
    talking: "Alliance · Talking",
    single: "Alliance",
    ex: "Rivalry · Split",
  };

  return {
    kind: "alliance",
    label: stageLabel[edge.status] ?? "Alliance",
    dotColor: "#14F195",
    textColor: "#14F195",
    borderColor: "rgba(20,241,149,0.38)",
    bgColor: "rgba(20,241,149,0.1)",
  };
}

function LogoChip({
  character,
  size = 56,
  active,
  onHover,
  bobDelay = 0,
}: {
  character: Character;
  size?: number;
  active?: boolean;
  onHover?: (c: Character) => void;
  bobDelay?: number;
}) {
  return (
    <Link
      href={`/characters?c=${character.id}`}
      className="group relative shrink-0"
      onMouseEnter={() => onHover?.(character)}
      onFocus={() => onHover?.(character)}
      aria-label={`${character.name} · $${character.ticker}`}
    >
      <motion.span
        className="relative block rounded-full"
        style={{
          animationDelay: `${bobDelay}s`,
        }}
        whileHover={
          active
            ? undefined
            : { scale: 1.18, rotate: [-2, 2, 0], transition: { duration: 0.35 } }
        }
        animate={
          active
            ? {
                scale: [1.08, 1.16, 1.08],
                boxShadow: [
                  `0 0 0 0 ${character.color}00`,
                  `0 0 36px 8px ${character.color}66`,
                  `0 0 0 0 ${character.color}00`,
                ],
              }
            : { scale: 1 }
        }
        transition={
          active
            ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
            : { type: "spring", stiffness: 380, damping: 22 }
        }
      >
        <span
          className={`block rounded-full p-[2px] transition-[filter] duration-300 ${
            active ? "brightness-110" : "group-hover:brightness-110"
          }`}
          style={{
            background: `conic-gradient(from 210deg, ${character.color}, rgba(60,60,250,0.85), ${character.accent || character.color}, ${character.color})`,
          }}
        >
          <CharacterLogo character={character} size={size} rounded="full" />
        </span>
        <span
          className="pointer-events-none absolute inset-0 -z-10 rounded-full opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-70"
          style={{ background: character.color }}
          aria-hidden
        />
      </motion.span>
      <span className="pointer-events-none absolute -bottom-7 left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap rounded-full border border-[rgba(60,60,250,0.35)] bg-[rgba(5,5,8,0.94)] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-opacity group-hover:opacity-100">
        ${character.ticker}
      </span>
    </Link>
  );
}

function GhostLogo({
  character,
  className,
  size,
  delay,
}: {
  character: Character;
  className: string;
  size: number;
  delay: number;
}) {
  return (
    <div
      className={`pointer-events-none absolute opacity-[0.07] blur-[1px] motion-reduce:animate-none ${className}`}
      style={{ animationDelay: `${delay}s` }}
      aria-hidden
    >
      <CharacterLogo
        character={character}
        size={size}
        rounded="full"
        framed={false}
      />
    </div>
  );
}

/** Living portal core, character spotlight with stack depth + shockwave */
function SpotlightPortal({
  featured,
  previous,
  reduce,
}: {
  featured: Character;
  previous: Character | null;
  reduce: boolean | null;
}) {
  const accent = featured.color;
  const accent2 = featured.accent || "#3c3cfa";

  return (
    <div className="relative z-[4] flex flex-col items-center">
      {/* Spinning color corona */}
      <div className="relative size-[148px] max-[980px]:size-[124px]">
        {!reduce ? (
          <>
            <div
              className="animate-corona-spin pointer-events-none absolute -inset-3 rounded-full opacity-80"
              style={{
                background: `conic-gradient(from 0deg, ${accent}, #3c3cfa, ${accent2}, ${accent}, transparent 70%)`,
                mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))",
              }}
              aria-hidden
            />
            <div
              className="animate-corona-spin-rev pointer-events-none absolute -inset-6 rounded-full opacity-40"
              style={{
                background: `conic-gradient(from 180deg, transparent, ${accent}88, transparent 40%, #3c3cfa66, transparent 75%)`,
                mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))",
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1px))",
              }}
              aria-hidden
            />
          </>
        ) : null}

        {/* Shockwave on character change */}
        <AnimatePresence>
          {!reduce ? (
            <motion.span
              key={`wave-${featured.id}`}
              className="pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
              style={{ borderColor: accent }}
              initial={{ scale: 0.4, opacity: 0.85 }}
              animate={{ scale: 2.6, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              aria-hidden
            />
          ) : null}
        </AnimatePresence>

        {/* Aura bloom */}
        <div
          className="pointer-events-none absolute -inset-8 rounded-full blur-2xl transition-[background] duration-500"
          style={{
            background: `radial-gradient(circle, ${accent}66 0%, transparent 68%)`,
          }}
          aria-hidden
        />

        {/* Depth stack, previous peeks behind */}
        {previous && previous.id !== featured.id ? (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-[58%] -translate-y-[42%] scale-[0.82] opacity-35 blur-[0.5px]"
            aria-hidden
          >
            <span
              className="block rounded-full p-[2px]"
              style={{
                background: `linear-gradient(135deg, ${previous.color}, #3c3cfa)`,
              }}
            >
              <CharacterLogo character={previous} size={96} rounded="full" />
            </span>
          </div>
        ) : null}

        {/* Main medallion */}
        <div className="absolute inset-0 z-[1] overflow-hidden rounded-full border border-white/15 bg-[rgba(4,4,10,0.92)] p-2.5 shadow-[0_0_50px_rgba(60,60,250,0.5),inset_0_0_24px_rgba(0,0,0,0.45)] backdrop-blur-md">
          <BorderBeam
            size={80}
            duration={4.5}
            colorFrom={accent}
            colorTo="#7c85ff"
            borderWidth={2}
          />
          <AnimatePresence mode="popLayout">
            <motion.div
              key={featured.id}
              className="grid h-full w-full place-items-center"
              initial={
                reduce
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 0.35,
                      rotateY: -95,
                      filter: "blur(10px)",
                    }
              }
              animate={{
                opacity: 1,
                scale: 1,
                rotateY: 0,
                filter: "blur(0px)",
              }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 1.35,
                      rotateY: 70,
                      filter: "blur(8px)",
                    }
              }
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              style={{ transformStyle: "preserve-3d" }}
            >
              <CharacterLogo character={featured} size={112} rounded="full" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Castoria cube satellite */}
        {!reduce ? (
          <motion.div
            className="pointer-events-none absolute -right-1 -top-1 z-[3]"
            animate={{ y: [0, -5, 0], rotate: [0, 8, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="rounded-full border border-[rgba(60,60,250,0.45)] bg-[rgba(5,5,12,0.95)] p-1 shadow-[0_0_20px_rgba(60,60,250,0.55)]">
              <Image
                src="/castoria-cube.png"
                alt=""
                width={28}
                height={28}
                className="h-7 w-7 object-contain"
                aria-hidden
              />
            </div>
          </motion.div>
        ) : null}

        {/* Tiny orbiting spark dots */}
        {!reduce
          ? [0, 1, 2].map((i) => (
              <span
                key={i}
                className="animate-orbit pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={
                  {
                    "--duration": 6 + i * 2,
                    "--radius": 78 + i * 10,
                    "--angle": i * 120,
                    background: i % 2 === 0 ? accent : "#3c3cfa",
                    boxShadow: `0 0 8px ${accent}`,
                  } as CSSProperties
                }
                aria-hidden
              />
            ))
          : null}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={featured.id}
          initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
          transition={{ duration: 0.3 }}
          className="mt-5 text-center"
        >
          <div className="font-display text-[20px] font-semibold tracking-[-0.03em]">
            {featured.name}
          </div>
          <div
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider"
            style={{
              color: accent,
              borderColor: `${accent}55`,
              background: `${accent}18`,
            }}
          >
            ${featured.ticker}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function HomeCharacters() {
  const { world } = useWorld();
  const router = useRouter();
  const reduce = useReducedMotion();
  const cast = world.characters.slice(0, 12);
  const rowA = cast.slice(0, 6);
  const rowB = cast.slice(6, 12);
  const orbitA = cast.slice(0, 6);
  const orbitB = cast.slice(6, 12);
  const [featured, setFeatured] = useState<Character | null>(cast[0] ?? null);
  const [previous, setPrevious] = useState<Character | null>(null);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const pickFeatured = useCallback((next: Character) => {
    setFeatured((cur) => {
      if (cur && cur.id !== next.id) setPrevious(cur);
      return next;
    });
  }, []);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 18, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 90, damping: 18, mass: 0.4 });

  const onStageMove = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if (reduce || !stageRef.current) return;
      const r = stageRef.current.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      mx.set(px * 28);
      my.set(py * 18);
    },
    [mx, my, reduce],
  );

  const onStageLeave = useCallback(() => {
    mx.set(0);
    my.set(0);
  }, [mx, my]);

  // Keep a featured resident once cast loads
  useEffect(() => {
    if (!featured && cast[0]) setFeatured(cast[0]);
  }, [cast, featured]);

  // Auto-cycle spotlight
  useEffect(() => {
    if (reduce || paused || cast.length < 2) return;
    const id = window.setInterval(() => {
      setFeatured((prev) => {
        const i = cast.findIndex((c) => c.id === prev?.id);
        const next = cast[(i + 1) % cast.length] ?? cast[0];
        if (prev) setPrevious(prev);
        return next;
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, [cast, paused, reduce]);

  const accent = featured?.color ?? "#3c3cfa";

  const featuredRelations = featured
    ? world.couples
        .filter((edge) => edge.a === featured.id || edge.b === featured.id)
        .map((edge) => {
          const otherId = edge.a === featured.id ? edge.b : edge.a;
          const other = world.characters.find((c) => c.id === otherId);
          return other ? { edge, other, meta: classifyRelation(edge) } : null;
        })
        .filter(
          (
            item,
          ): item is {
            edge: RelationEdge;
            other: Character;
            meta: RelationMeta;
          } => item !== null,
        )
        .slice(0, 3)
    : [];

  return (
    <section
      className="relative z-[2] overflow-hidden py-20 max-[980px]:py-14"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Dynamic character-tinted atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 transition-[background] duration-700"
        style={{
          background: `
            radial-gradient(ellipse 55% 45% at 50% 42%, ${accent}33, transparent 62%),
            radial-gradient(ellipse 40% 35% at 18% 70%, rgba(60,60,250,0.14), transparent 55%),
            radial-gradient(ellipse 35% 30% at 88% 25%, ${accent}18, transparent 50%)
          `,
        }}
        aria-hidden
      />

      {!reduce ? (
        <>
          <div className="pointer-events-none absolute inset-0 opacity-50" aria-hidden>
            <Floating3DParticles
              quantity={22}
              color="#8b93ff"
              size={1.6}
              opacity={0.35}
              drift={0.35}
              depth={0.55}
              className="h-full w-full"
            />
          </div>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <Meteors number={14} maxDuration={8} />
          </div>
        </>
      ) : null}

      {/* Giant ghost logos drifting in the void */}
      {!reduce && cast[0] ? (
        <>
          <GhostLogo
            character={cast[0]}
            size={160}
            delay={0}
            className="animate-logo-drift -left-6 top-[8%] max-[980px]:hidden"
          />
          <GhostLogo
            character={cast[1] ?? cast[0]}
            size={120}
            delay={2.2}
            className="animate-logo-drift-alt right-[-2%] top-[18%] max-[980px]:hidden"
          />
          <GhostLogo
            character={cast[2] ?? cast[0]}
            size={100}
            delay={1.1}
            className="animate-logo-drift bottom-[22%] left-[6%] max-[980px]:hidden"
          />
          <GhostLogo
            character={cast[3] ?? cast[0]}
            size={140}
            delay={3.4}
            className="animate-logo-drift-alt bottom-[12%] right-[8%] max-[980px]:hidden"
          />
        </>
      ) : null}

      <div className="relative mx-auto max-w-[1180px] px-6 max-[980px]:px-4">
        <BlurFade delay={0.04}>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[46ch]">
              <p className="label m-0 mb-2">Residents</p>
              <h2 className="font-display m-0 text-[clamp(1.85rem,4.4vw,2.85rem)] font-semibold tracking-[-0.035em]">
                Meme legends with full identities.
              </h2>
              <p className="mt-3 mb-0 text-[14px] leading-relaxed text-[var(--dim)]">
                A living constellation of the cast. Hover to lock a legend and
                watch moods and colors swing with the house.
              </p>
            </div>
            <Link
              href="/characters"
              className="text-[13px] font-medium text-[var(--accent-hover)] underline-offset-4 hover:underline"
            >
              Meet the cast →
            </Link>
          </div>
        </BlurFade>

        {/* Cinematic constellation stage */}
        <BlurFade delay={0.08} offset={18}>
          <div
            ref={stageRef}
            onMouseMove={onStageMove}
            onMouseLeave={onStageLeave}
            className="relative mx-auto mb-10 flex min-h-[440px] w-full max-w-[720px] items-center justify-center max-[980px]:min-h-[340px]"
          >
            {/* Energy rings */}
            {!reduce ? (
              <>
                <div
                  className="animate-pulse-ring pointer-events-none absolute size-[220px] rounded-full border border-[rgba(60,60,250,0.35)] max-[980px]:size-[170px]"
                  aria-hidden
                />
                <div
                  className="animate-pulse-ring pointer-events-none absolute size-[320px] rounded-full border border-[rgba(60,60,250,0.18)] max-[980px]:size-[250px]"
                  style={{ animationDelay: "0.8s" }}
                  aria-hidden
                />
                <div
                  className="animate-pulse-ring pointer-events-none absolute size-[420px] rounded-full border border-[rgba(60,60,250,0.1)] max-[980px]:hidden"
                  style={{ animationDelay: "1.6s" }}
                  aria-hidden
                />
              </>
            ) : null}

            <motion.div
              className="relative flex h-[400px] w-full max-w-[520px] items-center justify-center max-[980px]:h-[300px]"
              style={reduce ? undefined : { x: sx, y: sy }}
            >
              <div
                className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(60,60,250,0.22),transparent_68%)]"
                aria-hidden
              />

              {!reduce ? (
                <>
                  <OrbitingCircles
                    radius={178}
                    iconSize={58}
                    duration={32}
                    path
                    className="z-[2]"
                  >
                    {orbitA.map((c, i) => (
                      <LogoChip
                        key={c.id}
                        character={c}
                        size={52}
                        bobDelay={i * 0.2}
                        active={featured?.id === c.id}
                        onHover={pickFeatured}
                      />
                    ))}
                  </OrbitingCircles>
                  <OrbitingCircles
                    radius={118}
                    iconSize={46}
                    duration={22}
                    reverse
                    speed={1.1}
                    path
                    className="z-[2]"
                  >
                    {(orbitB.length ? orbitB : orbitA).map((c, i) => (
                      <LogoChip
                        key={c.id}
                        character={c}
                        size={40}
                        bobDelay={i * 0.25}
                        active={featured?.id === c.id}
                        onHover={pickFeatured}
                      />
                    ))}
                  </OrbitingCircles>
                </>
              ) : (
                <div className="flex flex-wrap justify-center gap-3">
                  {cast.slice(0, 8).map((c) => (
                    <LogoChip
                      key={c.id}
                      character={c}
                      size={44}
                      onHover={pickFeatured}
                    />
                  ))}
                </div>
              )}

              {featured ? (
                <SpotlightPortal
                  featured={featured}
                  previous={previous}
                  reduce={reduce}
                />
              ) : null}
            </motion.div>
          </div>
        </BlurFade>

        {/* Featured story card */}
        <BlurFade delay={0.14} offset={14}>
          <div className="liquid-glass relative mx-auto max-w-[640px] overflow-hidden p-6 max-[980px]:p-5">
            <BorderBeam
              size={90}
              duration={7}
              delay={1}
              colorFrom={accent}
              colorTo="#7c85ff"
              borderWidth={1.5}
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={featured?.id ?? "empty"}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="relative z-[1]"
              >
                {featured ? (
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="label m-0 mb-2">Now in the spotlight</p>
                      <SparklinePill
                        id={featured.id}
                        name={featured.name}
                        ticker={featured.ticker}
                        price={MOCK_MARKET[featured.id]?.price ?? 0}
                        changePct={MOCK_MARKET[featured.id]?.change24h ?? 0}
                        points={mockSparkline(
                          featured.id,
                          MOCK_MARKET[featured.id],
                        )}
                        density="spotlight"
                        avatar={
                          <CharacterLogo
                            character={featured}
                            size={36}
                            rounded="full"
                          />
                        }
                      />
                      <p className="m-0 mt-3 line-clamp-2 text-[14px] leading-relaxed text-[var(--dim)]">
                        {featured.about}
                      </p>

                      {/* Live House Relations readout */}
                      <div className="mt-3.5 border-t border-white/[0.08] pt-3">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--dim)]">
                            Live House Relations
                          </span>
                        </div>
                        {featuredRelations.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {featuredRelations.map(({ edge, other, meta }) => (
                              <button
                                key={`${edge.a}-${edge.b}`}
                                type="button"
                                onClick={() => pickFeatured(other)}
                                className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[rgba(5,5,8,0.72)] py-1 pl-1 pr-2.5 text-left transition-colors hover:border-[rgba(139,147,255,0.5)] hover:bg-[rgba(60,60,250,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3c3cfa]"
                                aria-label={`Spotlight ${other.name} ($${other.ticker}) — ${meta.label}`}
                              >
                                <CharacterLogo
                                  character={other}
                                  size={22}
                                  rounded="full"
                                />
                                <span className="font-display text-[11.5px] font-semibold text-white">
                                  ${other.ticker}
                                </span>
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10px] font-semibold tracking-[0.04em]"
                                  style={{
                                    color: meta.textColor,
                                    borderColor: meta.borderColor,
                                    background: meta.bgColor,
                                  }}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      reduce ? "" : "animate-pulse"
                                    }`}
                                    style={{
                                      background: meta.dotColor,
                                      boxShadow: `0 0 8px ${meta.dotColor}`,
                                    }}
                                    aria-hidden
                                  />
                                  {meta.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(139,147,255,0.3)] bg-[rgba(60,60,250,0.12)] px-2.5 py-1 font-display text-[11px] font-semibold text-[#8b93ff]">
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-[#FFD166]"
                              style={{ boxShadow: "0 0 8px #FFD166" }}
                              aria-hidden
                            />
                            Solo Wildcard · Open for alliance
                          </span>
                        )}
                      </div>
                    </div>
                    <ShimmerButton
                      className="h-11 shrink-0 px-5 text-[13px] font-medium"
                      background="var(--accent)"
                      shimmerColor="#ffffff"
                      onClick={() => router.push(`/characters?c=${featured.id}`)}
                    >
                      Open profile
                    </ShimmerButton>
                  </div>
                ) : (
                  <p className="m-0 text-[var(--dim)]">
                    Hover a legend to preview their story.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </BlurFade>
      </div>

      {/* Perspective logo highway */}
      <div
        className="relative mt-14 perspective-[900px]"
        style={{ perspective: "900px" }}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-20 bg-gradient-to-r from-[var(--bg)] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-[2] w-20 bg-gradient-to-l from-[var(--bg)] to-transparent" />

        <div
          className="origin-center max-[980px]:[transform:none]"
          style={
            reduce
              ? undefined
              : { transform: "rotateX(12deg) scale(1.02)" }
          }
        >
          <Marquee
            pauseOnHover
            className="[--duration:38s] [--gap:1.75rem]"
          >
            {rowA.map((c, i) => (
              <LogoChip
                key={`a-${c.id}`}
                character={c}
                size={72}
                bobDelay={i * 0.15}
                active={featured?.id === c.id}
                onHover={pickFeatured}
              />
            ))}
          </Marquee>
          <Marquee
            reverse
            pauseOnHover
            className="mt-5 [--duration:44s] [--gap:1.75rem]"
          >
            {(rowB.length ? rowB : rowA).map((c, i) => (
              <LogoChip
                key={`b-${c.id}`}
                character={c}
                size={64}
                bobDelay={i * 0.18}
                active={featured?.id === c.id}
                onHover={pickFeatured}
              />
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}
