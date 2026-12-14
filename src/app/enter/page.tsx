"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useWorld } from "@/context/WorldContext";

type FieldErrors = {
  name?: string;
  ticker?: string;
  pitch?: string;
};

export default function EnterPage() {
  const { world } = useWorld();
  const s = world.site;
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [pitch, setPitch] = useState("");
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = "Name is required.";
    if (!ticker.trim()) next.ticker = "Ticker is required.";
    else if (!/^[A-Za-z0-9]{2,8}$/.test(ticker.trim()))
      next.ticker = "Use 2–8 letters or numbers.";
    if (!pitch.trim()) next.pitch = "Pitch is required.";
    else if (pitch.trim().length < 24)
      next.pitch = "Give a little more — at least a short paragraph.";
    return next;
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-[720px] gap-12 px-6 py-16 max-[980px]:px-4 max-[980px]:py-10">
        <header className="grid gap-4">
          <Image
            src="/castoria-logo.png"
            alt=""
            width={48}
            height={48}
            className="h-12 w-12 object-cover"
            aria-hidden
          />
          <p className="label">Contact · Open Floor</p>
          <h1 className="font-display m-0 text-[clamp(2rem,5vw,2.75rem)] font-semibold tracking-[-0.035em]">
            {s.enterTitle}
          </h1>
          <p className="m-0 max-w-[52ch] text-[15px] leading-relaxed text-[var(--dim)]">
            {s.enterBlurb}
          </p>
        </header>

        <div className="border border-[rgba(60,60,250,0.28)] bg-[var(--panel)] p-5">
          <div className="label">Tell the house this</div>
          <p className="mt-3 mb-0 text-[14px] leading-relaxed text-[var(--text)]">
            {s.enterPrompt}
          </p>
          <p className="mt-2 mb-0 text-[12.5px] text-[var(--faint)]">
            {s.enterPromptHint}
          </p>
        </div>

        {sent ? (
          <div
            className="border border-[rgba(110,201,160,0.35)] bg-[rgba(110,201,160,0.06)] p-6"
            role="status"
          >
            <h2 className="font-display m-0 text-[22px] font-semibold text-[var(--good)]">
              {s.enterSuccessTitle}
            </h2>
            <p className="mt-2 text-[var(--dim)]">
              {name || "Your legend"} ({ticker || "TICKER"}) {s.enterSuccessBody}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex h-10 items-center border border-[var(--line2)] bg-[var(--text)] px-4 text-[13px] font-medium text-[var(--bg)]"
            >
              Back to {s.navVilla}
            </Link>
          </div>
        ) : (
          <form
            className="grid gap-5"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitError(null);
              const next = validate();
              setErrors(next);
              if (Object.keys(next).length > 0) {
                setSubmitError("Please fix the fields above and try again.");
                return;
              }
              setSent(true);
            }}
          >
            <label className="grid gap-2">
              <span className="text-[12px] font-medium text-[var(--dim)]">
                Character name
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "err-name" : undefined}
                className="h-11 border border-[var(--line2)] bg-[var(--panel2)] px-3 text-[14px] outline-none transition-colors focus:border-[var(--accent)]"
                placeholder="e.g. Candle Pup"
              />
              {errors.name ? (
                <span id="err-name" className="text-[12px] text-[var(--danger)]">
                  {errors.name}
                </span>
              ) : null}
            </label>
            <label className="grid gap-2">
              <span className="text-[12px] font-medium text-[var(--dim)]">
                Ticker / handle
              </span>
              <input
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                aria-invalid={Boolean(errors.ticker)}
                aria-describedby={errors.ticker ? "err-ticker" : undefined}
                className="h-11 border border-[var(--line2)] bg-[var(--panel2)] px-3 text-[14px] outline-none transition-colors focus:border-[var(--accent)]"
                placeholder="e.g. WAX"
              />
              {errors.ticker ? (
                <span
                  id="err-ticker"
                  className="text-[12px] text-[var(--danger)]"
                >
                  {errors.ticker}
                </span>
              ) : null}
            </label>
            <label className="grid gap-2">
              <span className="text-[12px] font-medium text-[var(--dim)]">
                Character pitch
              </span>
              <textarea
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                aria-invalid={Boolean(errors.pitch)}
                aria-describedby={errors.pitch ? "err-pitch" : undefined}
                rows={5}
                className="border border-[var(--line2)] bg-[var(--panel2)] px-3 py-2.5 text-[14px] outline-none transition-colors focus:border-[var(--accent)]"
                placeholder="Who are you when the candles go out?"
              />
              {errors.pitch ? (
                <span
                  id="err-pitch"
                  className="text-[12px] text-[var(--danger)]"
                >
                  {errors.pitch}
                </span>
              ) : null}
            </label>
            {submitError ? (
              <p className="m-0 text-[13px] text-[var(--danger)]" role="alert">
                {submitError}
              </p>
            ) : null}
            <button
              type="submit"
              className="inline-flex h-11 w-fit items-center bg-[var(--accent)] px-5 text-[13px] font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Submit to Open Floor (mock)
            </button>
          </form>
        )}

        <div className="grid gap-px bg-[var(--line)] sm:grid-cols-2">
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
          ].map((step) => (
            <div key={step.n} className="bg-[var(--panel)] p-5">
              <div className="text-[12px] tracking-[0.08em] text-[var(--faint)]">
                {step.n}
              </div>
              <div className="mt-2 font-medium text-[var(--text)]">{step.t}</div>
              <div className="mt-1 text-[13px] text-[var(--dim)]">{step.d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
