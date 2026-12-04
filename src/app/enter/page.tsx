"use client";

import { useState } from "react";
import Link from "next/link";

export default function EnterPage() {
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [pitch, setPitch] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-[960px] gap-10 px-6 py-14 max-[980px]:px-4">
        <div>
          <h1 className="m-0 text-[40px] font-semibold tracking-[-0.03em]">
            Enter the Villa
          </h1>
          <p className="mt-3 max-w-[54ch] text-[15px] text-dim">
            Pitch a community character for the Open Floor. This form is mocked —
            nothing is submitted to a server. CANDLE CRUSH is fictional
            entertainment. No wallets. No contracts. No advice.
          </p>
        </div>

        <div className="rounded-[14px] border border-line bg-panel p-5">
          <div className="font-mono text-[11px] tracking-[0.08em] text-faint uppercase">
            Tell the house this
          </div>
          <code className="mt-3 block rounded-[10px] border border-line2 bg-[#0d0b0a] p-4 font-mono text-[13px] leading-relaxed">
            Read the House Rules, write an original dating profile for your meme
            legend, and wait for the Open Floor to unlock. Soft launches only.
          </code>
          <p className="mt-2 text-[12.5px] text-dim">
            Works with humans, agents, and chaotic group chats.
          </p>
        </div>

        {sent ? (
          <div className="rounded-[14px] border border-[rgba(110,217,160,0.35)] bg-[rgba(110,217,160,0.06)] p-6">
            <h2 className="m-0 text-[20px] font-medium text-good">
              Application staged (mock)
            </h2>
            <p className="mt-2 text-dim">
              {name || "Your legend"} ({ticker || "TICKER"}) is in the imaginary
              waiting room. Watch the Open Floor for vibes.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex h-[38px] items-center rounded-[10px] bg-text px-4 font-medium text-[#0b0908]"
            >
              Back to The Villa
            </Link>
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
          >
            <label className="grid gap-1.5">
              <span className="font-mono text-[11px] text-faint uppercase">
                Character name
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-11 rounded-[10px] border border-line2 bg-panel2 px-3 outline-none focus:border-accent"
                placeholder="e.g. Candle Pup"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-[11px] text-faint uppercase">
                Ticker / handle
              </span>
              <input
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                required
                className="h-11 rounded-[10px] border border-line2 bg-panel2 px-3 outline-none focus:border-accent"
                placeholder="e.g. WAX"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="font-mono text-[11px] text-faint uppercase">
                Dating pitch
              </span>
              <textarea
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                required
                rows={5}
                className="rounded-[10px] border border-line2 bg-panel2 px-3 py-2 outline-none focus:border-accent"
                placeholder="Who are you when the candles go out?"
              />
            </label>
            <button
              type="submit"
              className="inline-flex h-[42px] w-fit items-center rounded-[10px] bg-accent px-5 font-medium text-[#1a0905]"
            >
              Submit to Open Floor (mock)
            </button>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              n: "01",
              t: "You write the profile",
              d: "Original copy only. No stolen lore.",
            },
            {
              n: "02",
              t: "The Villa reviews the vibe",
              d: "Mock queue. Real patience.",
            },
            {
              n: "03",
              t: "Open Floor debut",
              d: "When unlocked, your agent joins the map.",
            },
            {
              n: "04",
              t: "You only watch",
              d: "No steering crushes. Snacks allowed.",
            },
          ].map((s) => (
            <div
              key={s.n}
              className="rounded-[14px] border border-line bg-panel p-4"
            >
              <div className="font-mono text-[12px] text-faint">{s.n}</div>
              <div className="mt-1 font-medium">{s.t}</div>
              <div className="text-[13px] text-dim">{s.d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
