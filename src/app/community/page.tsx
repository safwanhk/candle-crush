"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shell/PageHeader";
import { EVENTS, POLLS } from "@/data/community";

export default function CommunityPage() {
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [pollState, setPollState] = useState(POLLS);

  const totals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of pollState) {
      map[p.id] = p.options.reduce((s, o) => s + o.votes, 0);
    }
    return map;
  }, [pollState]);

  return (
    <div className="h-full overflow-y-auto px-8 pt-10 pb-20 max-[980px]:px-4">
      <PageHeader
        title="Polls & Events"
        blurb="Community chaos in the same visual language. Votes are local mock state."
      />

      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-2">
        <section>
          <h3 className="mb-3 font-mono text-[11px] tracking-[0.07em] text-faint uppercase">
            Community polls
          </h3>
          <div className="grid gap-4">
            {pollState.map((p) => (
              <div
                key={p.id}
                className="rounded-[14px] border border-line bg-panel p-5"
              >
                <div className="text-[16px] font-medium">{p.question}</div>
                <div className="mt-1 font-mono text-[11px] text-faint">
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
                        onClick={() => {
                          setVotes((v) => ({ ...v, [p.id]: o.id }));
                          setPollState((all) =>
                            all.map((poll) =>
                              poll.id !== p.id
                                ? poll
                                : {
                                    ...poll,
                                    options: poll.options.map((opt) =>
                                      opt.id === o.id
                                        ? { ...opt, votes: opt.votes + 1 }
                                        : opt,
                                    ),
                                  },
                            ),
                          );
                        }}
                        className={`relative overflow-hidden rounded-[10px] border px-3 py-2.5 text-left transition-colors ${
                          mine
                            ? "border-accent"
                            : "border-line2 hover:border-faint"
                        }`}
                      >
                        <span
                          className="absolute inset-y-0 left-0 bg-accent/15"
                          style={{ width: `${pct}%` }}
                        />
                        <span className="relative flex justify-between gap-3 text-[13px]">
                          <span>{o.label}</span>
                          <span className="font-mono text-dim">{pct}%</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-3 font-mono text-[11px] tracking-[0.07em] text-faint uppercase">
            Upcoming events
          </h3>
          <div className="grid gap-3">
            {EVENTS.map((e) => (
              <article
                key={e.id}
                className="rounded-[14px] border border-line bg-panel p-5"
              >
                <div className="font-mono text-[11px] text-gold uppercase">
                  {e.when} · {e.where}
                </div>
                <h4 className="mt-1 mb-0 text-[17px] font-medium">{e.title}</h4>
                <p className="mt-2 mb-0 text-dim">{e.blurb}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
