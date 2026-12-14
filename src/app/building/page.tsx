"use client";

import Image from "next/image";
import Link from "next/link";
import { BuildingTower } from "@/components/building/BuildingTower";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { FloorRail } from "@/components/building/FloorRail";
import { Reveal } from "@/components/motion/Reveal";
import { FLOORS, getFloor } from "@/data/floors";
import { useWorld } from "@/context/WorldContext";
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";

export default function BuildingLobbyPage() {
  const { characters, episodes, liveDates, world, openCharacter, openEpisode } =
    useWorld();
  const floor = getFloor("lobby")!;
  const featured = characters.slice(0, 6);
  const featuredClash = episodes[0];
  const announcement = world.news[0];
  const s = world.site;

  return (
    <div className="h-full overflow-y-auto">
      {/* —— Cinematic hero —— */}
      <section className="relative flex min-h-[min(92vh,880px)] flex-col justify-end overflow-hidden border-b border-[var(--line)]">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background: `
              radial-gradient(ellipse 55% 50% at 72% 42%, rgba(60,60,250,0.22), transparent 58%),
              radial-gradient(ellipse 40% 35% at 20% 80%, rgba(65,88,255,0.08), transparent 50%),
              linear-gradient(180deg, #050508 0%, #08081a 45%, #050508 100%)
            `,
          }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-[-5%] hidden w-[55%] items-center justify-center lg:flex">
          <Image
            src="/castoria-logo.png"
            alt=""
            width={560}
            height={560}
            priority
            className="h-auto w-[min(520px,42vw)] object-contain opacity-95 anim-hero"
            aria-hidden
          />
        </div>

        <div className="page-wide relative z-[1] grid gap-8 px-6 pb-16 pt-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.55fr)] lg:items-end lg:pb-20">
          <div className="max-w-[36rem]">
            <p className="label anim-hero">
              Floor {floor.index} · {floor.purpose}
            </p>
            <h1 className="font-display anim-hero anim-hero-delay-1 mt-4 text-[clamp(2.5rem,7vw,5rem)] font-semibold tracking-[-0.04em] text-[var(--text)]">
              {s.siteName}
            </h1>
            <p className="anim-hero anim-hero-delay-2 mt-2 text-[15px] font-medium tracking-[0.04em] text-[var(--accent)]">
              3D Floors &amp; Environments
            </p>
            <p className="anim-hero anim-hero-delay-3 mt-5 max-w-[42ch] text-[16px] leading-relaxed text-[var(--dim)]">
              An architectural walkthrough of the Castoria tower. Pick a floor —
              the camera zooms in, then you enter that experience.
            </p>
            <div className="anim-hero anim-hero-delay-3 mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#tower"
                className="inline-flex h-11 items-center border border-[var(--accent)] bg-[var(--accent)] px-5 text-[13px] font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                Explore the tower
              </a>
              <Link
                href="/"
                className="inline-flex h-11 items-center border border-[var(--line2)] px-5 text-[13px] font-medium text-[var(--dim)] transition-colors hover:border-[var(--faint)] hover:text-[var(--text)]"
              >
                Enter the Villa
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:hidden">
            <Image
              src="/castoria-logo.png"
              alt="CASTORIA blue cube mark"
              width={220}
              height={220}
              priority
              className="h-auto w-[180px] object-contain anim-hero anim-hero-delay-2"
            />
          </div>
        </div>

        <div
          className="scroll-cue absolute bottom-6 left-1/2 z-[1] -translate-x-1/2 text-[11px] tracking-[0.14em] text-[var(--faint)] uppercase"
          aria-hidden
        >
          Scroll
        </div>
      </section>

      <div className="page-shell">
        <div className="page-max grid gap-10">
          <div id="tower" className="scroll-mt-8">
            <Reveal className="grid gap-4" delay={0.05}>
              <FloorRail />
              <BuildingTower />
            </Reveal>
          </div>

          <Reveal>
            <section aria-labelledby="floors-heading">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <p className="label">Environments</p>
                  <h2
                    id="floors-heading"
                    className="font-display mt-2 mb-0 text-[28px] font-semibold tracking-[-0.03em]"
                  >
                    Floors &amp; stages
                  </h2>
                </div>
              </div>
              <div className="grid gap-px bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-3">
                {FLOORS.map((f) => (
                  <Link
                    key={f.id}
                    href={f.href}
                    className="group flex flex-col gap-3 bg-[var(--panel)] p-5 transition-colors hover:bg-[var(--panel2)]"
                  >
                    <span
                      className="text-[12px] font-medium tracking-[0.1em]"
                      style={{ color: f.accent }}
                    >
                      {f.index}
                    </span>
                    <span className="font-display text-[20px] font-semibold tracking-[-0.02em] transition-colors group-hover:text-[var(--accent)]">
                      {f.name}
                    </span>
                    <span className="text-[13px] leading-relaxed text-[var(--dim)]">
                      {f.blurb}
                    </span>
                    <span className="mt-auto pt-2 text-[12px] text-[var(--faint)] transition-colors group-hover:text-[var(--dim)]">
                      Enter →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </Reveal>

          <section className="grid gap-px bg-[var(--line)] lg:grid-cols-[1.05fr_0.95fr]">
            <div className="grid gap-px bg-[var(--line)]">
              {featuredClash ? (
                <button
                  type="button"
                  onClick={() => openEpisode(featuredClash.id)}
                  className="bg-[var(--panel)] p-6 text-left transition-colors hover:bg-[var(--panel2)]"
                >
                  <div
                    className="text-[11px] tracking-[0.12em] uppercase"
                    style={{ color: "var(--accent)" }}
                  >
                    Current episode · Coin Clash
                  </div>
                  <div className="font-display mt-3 text-[20px] font-semibold tracking-[-0.02em]">
                    {featuredClash.title}
                  </div>
                  <p className="mt-2 mb-0 text-[13px] text-[var(--dim)]">
                    {featuredClash.narrative ?? featuredClash.rivalry}
                  </p>
                  {liveDates[0] ? (
                    <div className="mt-4 text-[11px] text-[var(--faint)]">
                      Live now · {Math.round(liveDates[0].progress * 100)}%
                      through
                    </div>
                  ) : null}
                </button>
              ) : null}

              {announcement ? (
                <article className="bg-[var(--panel)] p-6">
                  <div className="text-[11px] tracking-[0.1em] text-[var(--gold)] uppercase">
                    {announcement.tag} · {announcement.at}
                  </div>
                  <h3 className="font-display mt-3 mb-0 text-[18px] font-semibold tracking-[-0.02em]">
                    {announcement.headline}
                  </h3>
                  <p className="mt-2 mb-0 text-[13px] text-[var(--dim)]">
                    {announcement.blurb}
                  </p>
                </article>
              ) : null}
            </div>

            <div className="bg-[var(--panel)] p-6">
              <h2 className="label m-0">Services · Experiences</h2>
              <ul className="mt-5 grid list-none gap-4 p-0">
                {[
                  {
                    t: "Floor walkthroughs",
                    d: "First-person movement through each Castoria environment.",
                  },
                  {
                    t: "Live villa map",
                    d: "Residents, rooms, and drama on a living floor plan.",
                  },
                  {
                    t: "Coin Clash arena",
                    d: "Cinematic face-offs between meme legends.",
                  },
                  {
                    t: "Open Floor casting",
                    d: "Pitch an original character — mocked, never submitted.",
                  },
                ].map((item) => (
                  <li key={item.t} className="border-t border-[var(--line)] pt-4 first:border-t-0 first:pt-0">
                    <div className="text-[14px] font-medium text-[var(--text)]">
                      {item.t}
                    </div>
                    <div className="mt-1 text-[13px] text-[var(--dim)]">
                      {item.d}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="border border-[var(--line)] bg-[var(--panel)] p-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="label">Cast</p>
                <h2 className="font-display mt-2 mb-0 text-[22px] font-semibold tracking-[-0.02em]">
                  Featured legends
                </h2>
              </div>
              <Link
                href="/characters"
                className="text-[13px] text-[var(--accent)] hover:text-[var(--accent-hover)]"
              >
                All characters →
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {featured.map((c) => {
                const reading = readPersonality(MOCK_MARKET[c.id], {
                  asOf: MARKET_AS_OF,
                  source: "mock",
                });
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCharacter(c.id)}
                    className="border border-[var(--line)] bg-[var(--elevated)] p-3 text-left transition-colors hover:border-[var(--line2)] hover:bg-[var(--panel2)]"
                  >
                    <CharacterLogo character={c} size={44} rounded="full" />
                    <div className="mt-2 text-[14px] font-medium">{c.name}</div>
                    <div className="text-[10px] tracking-[0.08em] text-[var(--faint)] uppercase">
                      {c.ticker}
                    </div>
                    <div
                      className="mt-2 text-[11px]"
                      style={{ color: c.color }}
                    >
                      {reading.behavior}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
