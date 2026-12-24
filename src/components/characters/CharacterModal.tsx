"use client";

import dynamic from "next/dynamic";
import { Avatar } from "@/components/characters/Avatar";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import { ModalFrame } from "@/components/ui/primitives";
import { SparklinePill } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import {
  MARKET_AS_OF,
  MOCK_MARKET,
  MOOD_LABEL,
  mockSparkline,
  readPersonality,
} from "@/data/market";
import { statusLabel } from "@/lib/format";

const CharacterPreview3D = dynamic(
  () =>
    import("@/components/characters/CharacterPreview3D").then(
      (m) => m.CharacterPreview3D,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 grid place-items-center bg-[#08080e] text-[13px] text-[var(--dim)]">
        Loading 3D…
      </div>
    ),
  },
);

export function CharacterModal() {
  const { selectedId, closeCharacter, openCharacter, findCharacter, couples } =
    useWorld();
  const c = selectedId ? findCharacter(selectedId) : null;

  if (!c) return null;

  const market = MOCK_MARKET[c.id];
  const reading = readPersonality(market, {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: c.id,
    characterName: c.name,
  });
  const mood = reading.mood;
  const rels = couples.filter((e) => e.a === c.id || e.b === c.id);

  return (
    <ModalFrame
      open
      onClose={closeCharacter}
      labelledBy="character-modal-title"
      className="grid max-h-[min(900px,100%)] w-[min(980px,100%)] overflow-hidden border border-[rgba(65,88,255,0.22)] bg-[var(--panel)] max-[980px]:grid-cols-1 max-[980px]:overflow-y-auto min-[981px]:grid-cols-[420px_1fr] min-[981px]:grid-rows-[minmax(0,1fr)]"
    >
        <button
          type="button"
          className="absolute top-3 right-3 z-[2] grid h-8 w-8 place-items-center border border-[var(--line2)] bg-black/75 text-[var(--dim)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]"
          aria-label="Close"
          onClick={closeCharacter}
        >
          ✕
        </button>

        <div className="relative min-h-[340px] overflow-hidden bg-[#07070c] max-[980px]:h-[min(78vw,500px)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[2px] bg-[linear-gradient(90deg,transparent,var(--castoria-blue),transparent)]" />
          <CharacterPreview3D key={c.id} character={c} />
          <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-[1] bg-gradient-to-t from-black/92 via-black/50 to-transparent p-5 pt-24">
            <div className="mb-3">
              <CharacterLogo character={c} size={42} rounded="full" />
            </div>
            <div
              id="character-modal-title"
              className="font-display text-[30px] font-semibold tracking-[-0.03em] leading-[1.05]"
            >
              {c.name}
            </div>
            <div className="text-[var(--dim)]">
              {c.archetype ?? `${c.madeBy}'s chaos gremlin`}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="border border-[rgba(65,88,255,0.4)] bg-black/75 px-2 py-1 text-[10.5px] tracking-[0.05em] text-[var(--castoria-blue-light)] uppercase">
                {c.ticker}
              </span>
              <span className="border border-[rgba(110,201,160,0.4)] px-1.5 py-0.5 text-[10px] tracking-[0.04em] text-[var(--good)]">
                Gen {c.gen}
              </span>
              <span className="border border-[var(--line2)] bg-black/60 px-1.5 py-0.5 text-[10px] tracking-[0.04em] text-[var(--faint)] uppercase">
                Vinyl 3D
              </span>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-[18px] overflow-y-auto px-6 py-[22px]">
          <div className="flex items-center gap-2 text-[13px] text-dim">
            <span className="h-2 w-2 rounded-full bg-good" />
            {statusLabel(c.status)} · {c.room.replace("-", " ")}
          </div>
          <div className="text-[19px] font-medium tracking-[-0.015em] leading-[1.3]">
            {c.tagline}
          </div>

          {c.personality ? (
            <section>
              <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
                Personality
              </h4>
              <p className="m-0">{c.personality}</p>
            </section>
          ) : null}

          {c.storyline ? (
            <section>
              <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
                Current storyline
              </h4>
              <p className="m-0">{c.storyline}</p>
            </section>
          ) : null}

          <section
            className="rounded-[14px] border px-3.5 py-3"
            style={{
              borderColor: `${reading.feelingColor}55`,
              background: `${reading.feelingColor}12`,
            }}
          >
            <h4 className="mb-2 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Chart personality · mock tape
            </h4>
            {market ? (
              <div className="mb-3">
                <SparklinePill
                  id={c.id}
                  name={c.name}
                  ticker={c.ticker}
                  price={market.price}
                  changePct={market.change24h}
                  points={mockSparkline(c.id, market)}
                  density="modal"
                  expandable
                  avatar={
                    <CharacterLogo character={c} size={36} rounded="full" />
                  }
                />
              </div>
            ) : null}
            <p className="m-0 text-[22px] leading-none">
              {reading.emoji}{" "}
              <span
                className="text-[16px] font-semibold tracking-[-0.02em] capitalize"
                style={{ color: reading.feelingColor }}
              >
                {reading.feelingLabel}
              </span>
            </p>
            <p className="mt-2 mb-0 font-hand text-[14px] leading-snug text-text">
              “{reading.line}”
            </p>
            <p className="mt-2 mb-0 text-[13px] text-dim">
              <span className="text-text">{reading.behavior}</span>
              {" · "}
              <span className="uppercase">{MOOD_LABEL[mood]}</span>
              {market ? (
                <>
                  {" · "}
                  {market.symbol} {market.change24h >= 0 ? "+" : ""}
                  {market.change24h.toFixed(1)}% (24h)
                </>
              ) : null}
            </p>
            <p className="mt-1 mb-0 text-[12px] text-faint">{reading.blurb}</p>
            <p className="mt-1 mb-0 font-mono text-[10px] text-faint">
              {reading.source.toUpperCase()} · as of{" "}
              {new Date(reading.asOf).toUTCString()}
              {reading.stale ? " · stale" : ""} · never advice
            </p>
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              About me
            </h4>
            <p>{c.about}</p>
          </section>
          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Looking for
            </h4>
            <p>{c.lookingFor}</p>
          </section>

          <section className="grid gap-2">
            {c.prompts.map((p) => (
              <div
                key={p.q}
                className="rounded-xl border border-line bg-panel2 px-4 py-3.5"
              >
                <div className="text-[12px] text-dim">{p.q}</div>
                <div className="mt-1 font-hand text-[16px] font-medium tracking-[-0.01em] leading-snug">
                  {p.a}
                </div>
              </div>
            ))}
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Into
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {c.into.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-line2 px-2.5 py-1 text-[12.5px] text-[#d6d9dd]"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Dealbreakers
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {c.dealbreakers.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-line2 px-2.5 py-1 text-[12.5px] text-dim"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Perfect stage
            </h4>
            <p>{c.perfectDate}</p>
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Alliances & rivalries
            </h4>
            <div className="grid gap-2">
              {rels.map((r) => {
                const otherId = r.a === c.id ? r.b : r.a;
                const other = findCharacter(otherId);
                if (!other) return null;
                return (
                  <div
                    key={`${r.a}-${r.b}`}
                    className="grid grid-cols-[1fr_auto_auto] items-center gap-2.5 text-[13px]"
                  >
                    <button
                      type="button"
                      className="flex items-center gap-2 text-left"
                      onClick={() => openCharacter(other.id)}
                    >
                      <Avatar character={other} size={22} />
                      <span className="font-medium">{other.name}</span>
                      <span className="rounded-full border border-line2 px-2 py-0.5 font-mono text-[10px] text-dim uppercase">
                        {statusLabel(r.status)}
                      </span>
                    </button>
                    <span className="relative inline-block h-1 w-[70px] overflow-hidden rounded bg-line">
                      <i
                        className="absolute top-0 h-full bg-accent"
                        style={{
                          left: "50%",
                          width: `${Math.min(100, (r.dates + 1) * 25)}%`,
                        }}
                      />
                    </span>
                    <span className="font-mono text-[11px] text-dim">
                      {r.dates} encounters
                    </span>
                  </div>
                );
              })}
              {rels.length === 0 && (
                <p className="text-faint">No plotlines yet. The villa is watching.</p>
              )}
            </div>
          </section>
        </div>
    </ModalFrame>
  );
}
