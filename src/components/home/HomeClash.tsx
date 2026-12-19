"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GawxClashIllustration } from "@/components/art/GawxIllustrations";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { useWorld } from "@/context/WorldContext";
import type { CharacterId } from "@/lib/types";

interface ClashMatchup {
  id: string;
  tag: string;
  pair: readonly [CharacterId, CharacterId];
  baseVotes: readonly [number, number];
}

const CLASH_MATCHUPS: readonly ClashMatchup[] = [
  {
    id: "pepe-doge",
    tag: "OG Crown",
    pair: ["pepe", "doge"],
    baseVotes: [184, 162],
  },
  {
    id: "bonk-shib",
    tag: "Pack Alpha",
    pair: ["bonk", "shib"],
    baseVotes: [138, 149],
  },
  {
    id: "pistacio-spx",
    tag: "Afterglow Heat",
    pair: ["pistacio", "spx"],
    baseVotes: [112, 127],
  },
];

const POLL_STORAGE_KEY = "castoria_home_clash_poll_v1";

type PollVotesMap = Record<string, CharacterId>;

function parseStoredVotes(raw: string | null): PollVotesMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: PollVotesMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string") clean[k] = v;
    }
    return clean;
  } catch {
    return {};
  }
}

export function HomeClash() {
  const router = useRouter();
  const { findCharacter } = useWorld();
  const reduce = useReducedMotion();

  const [matchupIndex, setMatchupIndex] = useState(0);
  const [votes, setVotes] = useState<PollVotesMap>({});

  // Hydrate persisted votes strictly on the client after mount (SSR-safe)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(POLL_STORAGE_KEY);
      const parsed = parseStoredVotes(saved);
      if (Object.keys(parsed).length > 0) {
        setVotes(parsed);
      }
    } catch {
      // Ignore storage access errors (private browsing / disabled storage)
    }
  }, []);

  const matchup = CLASH_MATCHUPS[matchupIndex] ?? CLASH_MATCHUPS[0];
  const [leftId, rightId] = matchup.pair;
  const leftChar = findCharacter(leftId);
  const rightChar = findCharacter(rightId);

  const userPick = votes[matchup.id];
  const leftVotes = matchup.baseVotes[0] + (userPick === leftId ? 1 : 0);
  const rightVotes = matchup.baseVotes[1] + (userPick === rightId ? 1 : 0);
  const totalVotes = leftVotes + rightVotes;
  const leftPct = Math.round((leftVotes / totalVotes) * 100);
  const rightPct = 100 - leftPct;

  const pickedChar =
    userPick === leftId ? leftChar : userPick === rightId ? rightChar : undefined;

  const castVote = (contenderId: CharacterId) => {
    setVotes((prev) => {
      const next: PollVotesMap = { ...prev, [matchup.id]: contenderId };
      try {
        window.localStorage.setItem(POLL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const nextMatchup = () => {
    setMatchupIndex((i) => (i + 1) % CLASH_MATCHUPS.length);
  };

  return (
    <section className="relative z-[2] px-6 py-16 max-[980px]:px-4 max-[980px]:py-12">
      <BlurFade delay={0.05}>
        <div className="relative mx-auto max-w-[980px] overflow-hidden rounded-[16px] border border-[rgba(60,60,250,0.28)] bg-[linear-gradient(135deg,rgba(60,60,250,0.16),rgba(5,5,8,0.88)_55%,rgba(20,241,149,0.08))] px-7 py-10 max-[980px]:px-5 max-[980px]:py-8">
          <BorderBeam
            size={140}
            duration={11}
            colorFrom="#9945FF"
            colorTo="#14F195"
            borderWidth={1.5}
          />

          <div className="grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="label m-0 mb-3 text-[var(--accent-hover)]">
                Coin Clash
              </p>
              <h2 className="font-display m-0 max-w-[18ch] text-[clamp(1.85rem,4.5vw,2.75rem)] font-semibold tracking-[-0.035em]">
                Confrontation floor. Alliances rewrite the afterglow.
              </h2>
              <p className="mt-4 mb-7 max-w-[48ch] text-[14px] leading-relaxed text-[var(--dim)]">
                When legends collide, the house records it. Watch live clashes,
                track couples, and follow who leaves together.
              </p>
              <div className="flex flex-wrap gap-3">
                <ShimmerButton
                  className="h-11 px-6 text-[13px]"
                  background="var(--castoria-blue)"
                  borderRadius="6px"
                  shimmerColor="#c8cbff"
                  onClick={() => router.push("/clash")}
                >
                  Open Coin Clash
                </ShimmerButton>
                <Link
                  href="/couples"
                  className="inline-flex h-11 items-center rounded-[6px] border border-[rgba(255,255,255,0.12)] bg-[rgba(12,12,20,0.45)] px-5 text-[13px] font-medium backdrop-blur-sm transition-colors hover:border-[rgba(60,60,250,0.4)]"
                >
                  See alliances
                </Link>
              </div>
            </div>

            <motion.div
              className="flex justify-center md:justify-end"
              whileHover={reduce ? undefined : { y: -5, scale: 1.03 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
            >
              <GawxClashIllustration className="w-full max-w-[320px] drop-shadow-[0_18px_40px_rgba(153,69,255,0.3)]" />
            </motion.div>
          </div>

          {/* Embedded Interactive Live Clash Poll Widget */}
          <div className="mt-8 rounded-[12px] border border-white/[0.08] bg-[rgba(7,7,18,0.78)] p-5 backdrop-blur-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14F195]/35 bg-[#14F195]/10 px-2.5 py-0.5 font-display text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#14F195]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-[#14F195] ${
                      reduce ? "" : "animate-pulse"
                    }`}
                    aria-hidden
                  />
                  House Poll
                </span>
                <span className="font-display text-[13px] font-semibold tracking-[-0.01em] text-white">
                  Predict the Next Clash
                </span>
                <span className="hidden text-[12px] text-[var(--dim)] sm:inline">
                  · {matchup.tag}
                </span>
              </div>

              {/* Matchup switcher pills (1 / 3) */}
              <div className="flex items-center gap-1.5">
                {CLASH_MATCHUPS.map((m, idx) => {
                  const active = idx === matchupIndex;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMatchupIndex(idx)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 font-display text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3c3cfa] ${
                        active
                          ? "border-[#8b93ff]/60 bg-[#3c3cfa]/25 text-white"
                          : "border-white/[0.08] bg-[rgba(5,5,8,0.6)] text-[var(--dim)] hover:border-white/20 hover:text-white"
                      }`}
                      aria-label={`Matchup ${idx + 1} of ${CLASH_MATCHUPS.length}: ${m.tag}`}
                      aria-pressed={active}
                    >
                      {idx + 1} / {CLASH_MATCHUPS.length}
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={matchup.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduce ? 0.1 : 0.2 }}
              >
                <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  {/* Left Contender */}
                  {leftChar ? (
                    <button
                      type="button"
                      onClick={() => castVote(leftChar.id)}
                      className={`group relative flex cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-[10px] border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14F195] ${
                        userPick === leftChar.id
                          ? "border-[#14F195]/65 bg-[#14F195]/10 shadow-[0_0_24px_rgba(20,241,149,0.16)]"
                          : "border-white/[0.09] bg-[rgba(5,5,8,0.7)] hover:border-[#14F195]/40 hover:bg-[#14F195]/[0.06]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="rounded-full p-[2px] transition-transform duration-200 group-hover:scale-105"
                          style={{
                            background: `linear-gradient(135deg, ${leftChar.color}, #14F195)`,
                          }}
                        >
                          <CharacterLogo
                            character={leftChar}
                            size={38}
                            rounded="full"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-display text-[14px] font-semibold text-white">
                            {leftChar.name}
                          </div>
                          <div
                            className="font-display text-[11px] font-bold tracking-wider"
                            style={{ color: leftChar.color }}
                          >
                            ${leftChar.ticker}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-[13px] font-semibold text-[#14F195]">
                        {userPick ? `${leftPct}%` : "Back →"}
                      </span>
                    </button>
                  ) : null}

                  <div className="flex items-center justify-center">
                    <span className="rounded-full border border-white/[0.1] bg-[rgba(5,5,8,0.85)] px-2.5 py-1 font-display text-[10.5px] font-bold tracking-[0.18em] text-[#8b93ff]">
                      VS
                    </span>
                  </div>

                  {/* Right Contender */}
                  {rightChar ? (
                    <button
                      type="button"
                      onClick={() => castVote(rightChar.id)}
                      className={`group relative flex cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-[10px] border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9945FF] ${
                        userPick === rightChar.id
                          ? "border-[#9945FF]/70 bg-[#9945FF]/15 shadow-[0_0_24px_rgba(153,69,255,0.2)]"
                          : "border-white/[0.09] bg-[rgba(5,5,8,0.7)] hover:border-[#9945FF]/45 hover:bg-[#9945FF]/[0.07]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="rounded-full p-[2px] transition-transform duration-200 group-hover:scale-105"
                          style={{
                            background: `linear-gradient(135deg, ${rightChar.color}, #9945FF)`,
                          }}
                        >
                          <CharacterLogo
                            character={rightChar}
                            size={38}
                            rounded="full"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-display text-[14px] font-semibold text-white">
                            {rightChar.name}
                          </div>
                          <div
                            className="font-display text-[11px] font-bold tracking-wider"
                            style={{ color: rightChar.color }}
                          >
                            ${rightChar.ticker}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-[13px] font-semibold text-[#c59bff]">
                        {userPick ? `${rightPct}%` : "Back →"}
                      </span>
                    </button>
                  ) : null}
                </div>

                {/* Animated Vote Split Bar + Footer Status */}
                <div className="mt-4">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#14F195] to-[#14F195]/80"
                      initial={false}
                      animate={{ width: `${userPick ? leftPct : 50}%` }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 220, damping: 26 }
                      }
                    />
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#3c3cfa] to-[#9945FF]"
                      initial={false}
                      animate={{ width: `${userPick ? rightPct : 50}%` }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 220, damping: 26 }
                      }
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {pickedChar ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14F195]/40 bg-[#14F195]/12 px-2.5 py-0.5 font-display text-[11px] font-semibold text-[#14F195]">
                          Backed ${pickedChar.ticker} ✓
                        </span>
                      ) : (
                        <span className="text-[var(--dim)]">
                          Tap a contender to lock your prediction
                        </span>
                      )}
                      <span className="text-[11.5px] text-[var(--dim)]">
                        {totalVotes.toLocaleString()} house votes
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={nextMatchup}
                      className="cursor-pointer font-display text-[11.5px] font-semibold text-[#8b93ff] transition-colors hover:text-white"
                    >
                      Next matchup →
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
