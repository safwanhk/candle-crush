"use client";

import { useEffect } from "react";
import { Avatar, BeanSprite } from "@/components/characters/Avatar";
import { useWorld } from "@/context/WorldContext";
import { getCharacter } from "@/data/characters";
import { COUPLES } from "@/data/couples";
import { MOCK_MARKET, moodFromMarket, MOOD_LABEL } from "@/data/market";
import { statusLabel } from "@/lib/format";

export function CharacterModal() {
  const { selectedId, closeCharacter, openCharacter } = useWorld();
  const c = selectedId ? getCharacter(selectedId) : null;

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCharacter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, closeCharacter]);

  if (!c) return null;

  const market = MOCK_MARKET[c.id];
  const mood = moodFromMarket(market);
  const rels = COUPLES.filter((e) => e.a === c.id || e.b === c.id);

  return (
    <div className="fixed inset-0 z-20 grid place-items-center p-5 anim-fade">
      <button
        type="button"
        className="absolute inset-0 bg-black/72 backdrop-blur-[3px]"
        aria-label="Close"
        onClick={closeCharacter}
      />
      <div className="anim-pop relative grid max-h-[min(860px,100%)] w-[min(920px,100%)] overflow-hidden rounded-[18px] border border-line2 bg-panel max-[980px]:grid-cols-1 max-[980px]:overflow-y-auto min-[981px]:grid-cols-[360px_1fr]">
        <button
          type="button"
          className="absolute top-3 right-3 z-[2] grid h-8 w-8 place-items-center rounded-full border border-line2 bg-[rgba(10,10,10,0.7)] text-dim hover:text-text"
          aria-label="Close"
          onClick={closeCharacter}
        >
          ✕
        </button>

        <div className="relative grid min-h-[280px] place-items-center bg-[#0d0b0a] max-[980px]:h-[min(78vw,460px)]">
          <div className="absolute top-3.5 left-1/2 -translate-x-1/2 rounded-full border border-line2 bg-black/40 px-2.5 py-1 font-mono text-[10.5px] tracking-[0.08em] text-faint uppercase">
            Tap for profile lore
          </div>
          <BeanSprite character={c} size={160} />
          <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16">
            <div className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.05]">
              {c.name}
            </div>
            <div className="text-dim">{c.madeBy}&apos;s chaos gremlin</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded-full border border-line2 bg-black/75 px-2 py-1 font-mono text-[10.5px] tracking-[0.05em] text-dim uppercase">
                Made by {c.madeBy}
              </span>
              <span className="rounded-[5px] border border-[rgba(110,217,160,0.4)] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.04em] text-good">
                Gen {c.gen}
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

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Mood from mock market
            </h4>
            <p className="text-[13px] text-dim">
              <span className="text-text">{MOOD_LABEL[mood]}</span> · {market.symbol}{" "}
              {market.change24h >= 0 ? "+" : ""}
              {market.change24h.toFixed(1)}% (24h) ·{" "}
              <span className="text-faint">
                MOCK ONLY — never affects relationships · not advice
              </span>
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
                <div className="mt-1 text-[16px] font-medium tracking-[-0.01em] leading-snug">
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
              Perfect first date
            </h4>
            <p>{c.perfectDate}</p>
          </section>

          <section>
            <h4 className="mb-1.5 font-mono text-[10.5px] font-medium tracking-[0.07em] text-faint uppercase">
              Love life
            </h4>
            <div className="grid gap-2">
              {rels.map((r) => {
                const otherId = r.a === c.id ? r.b : r.a;
                const other = getCharacter(otherId);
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
                      {r.dates} dates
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
      </div>
    </div>
  );
}
