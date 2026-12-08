"use client";

import { useMemo, useSyncExternalStore } from "react";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/shell/PageHeader";
import { useWorld } from "@/context/WorldContext";

const VOTES_KEY = "candle-crush.poll-votes.v1";
const VOTES_EVENT = "candle-crush-poll-votes";

function readVotesRaw(): string {
  try {
    return localStorage.getItem(VOTES_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function subscribeVotes(onStoreChange: () => void) {
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(VOTES_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(VOTES_EVENT, handler);
  };
}

function writeVotes(next: Record<string, string>) {
  try {
    localStorage.setItem(VOTES_KEY, JSON.stringify(next));
  } catch {
    // storage full / private mode
  }
  window.dispatchEvent(new Event(VOTES_EVENT));
}

export default function CommunityPage() {
  const { world, patch } = useWorld();
  const votesRaw = useSyncExternalStore(subscribeVotes, readVotesRaw, () => "{}");
  const votes = useMemo(() => {
    try {
      return JSON.parse(votesRaw) as Record<string, string>;
    } catch {
      return {};
    }
  }, [votesRaw]);

  const totals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of world.polls) {
      map[p.id] = p.options.reduce((s, o) => s + o.votes, 0);
    }
    return map;
  }, [world.polls]);

  const castVote = (pollId: string, optionId: string) => {
    if (votes[pollId]) return;
    writeVotes({ ...votes, [pollId]: optionId });
    patch({
      polls: world.polls.map((poll) =>
        poll.id !== pollId
          ? poll
          : {
              ...poll,
              options: poll.options.map((opt) =>
                opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt,
              ),
            },
      ),
    });
  };

  return (
    <div className="page-shell">
      <PageHeader
        title={world.site.navCommunity}
        blurb="Community chaos in the same visual language. Votes update the live world."
      />

      <div className="page-max grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-[14px] font-bold text-[var(--dim)]">
            Community polls
          </h2>
          {world.polls.length === 0 ? (
            <EmptyState title="No polls open" body="Check back after soft launch." />
          ) : (
            <div className="grid gap-4">
              {world.polls.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[var(--radius-panel)] border-2 border-[var(--ink)] bg-[var(--panel)] p-5 shadow-[var(--shadow-hard)]"
                >
                  <div className="text-[16px] font-bold">{p.question}</div>
                  <div className="mt-1 text-[12px] font-semibold text-[var(--faint)]">
                    Closes {p.closesAt}
                  </div>
                  <div className="mt-4 grid gap-2">
                    {p.options.map((o) => {
                      const pct = Math.round(
                        (o.votes / Math.max(1, totals[p.id])) * 100,
                      );
                      const mine = votes[p.id] === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          disabled={Boolean(votes[p.id])}
                          onClick={() => castVote(p.id, o.id)}
                          className={`relative overflow-hidden rounded-[var(--radius-chip)] border-2 border-[var(--ink)] px-3 py-2.5 text-left shadow-[var(--shadow-hard-sm)] transition-colors ${
                            mine
                              ? "bg-[var(--flamingo)]/20"
                              : "bg-[var(--elevated)] hover:bg-[var(--panel2)]"
                          }`}
                        >
                          <span
                            className="absolute inset-y-0 left-0 bg-[var(--flamingo)]/25"
                            style={{ width: `${pct}%` }}
                          />
                          <span className="relative flex justify-between gap-3 text-[13px] font-semibold">
                            <span>{o.label}</span>
                            <span className="tabular-nums text-[var(--dim)]">
                              {pct}%
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-[14px] font-bold text-[var(--dim)]">
            Upcoming events
          </h2>
          {world.events.length === 0 ? (
            <EmptyState title="No events scheduled" />
          ) : (
            <div className="grid gap-3">
              {world.events.map((e) => (
                <article
                  key={e.id}
                  className="rounded-[var(--radius-panel)] border-2 border-[var(--ink)] bg-[var(--panel)] p-5 shadow-[var(--shadow-hard)]"
                >
                  <div className="text-[12px] font-bold text-[var(--sun)]">
                    {e.when} · {e.where}
                  </div>
                  <h3 className="mt-1 mb-0 text-[17px] font-bold">{e.title}</h3>
                  <p className="mt-2 mb-0 text-[var(--dim)]">{e.blurb}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
