"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useWorld } from "@/context/WorldContext";

const LINKS = [
  { href: "/", label: "The Villa" },
  { href: "/characters", label: "Characters" },
  { href: "/couples", label: "Couples" },
  { href: "/dates", label: "Date scenes" },
  { href: "/rules", label: "House Rules" },
];

const EXTRA = [
  { href: "/news", label: "Breaking" },
  { href: "/community", label: "Polls & Events" },
];

export function TopNav({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const { stats } = useWorld();
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  const on = (href: string) => {
    if (!ready) return false;
    return href === "/"
      ? pathname === "/"
      : pathname === href || Boolean(pathname?.startsWith(href + "/"));
  };

  return (
    <header
      className="relative z-5 flex h-[56px] items-center gap-7 border-b border-line bg-bg px-5 max-[980px]:gap-3.5 max-[980px]:overflow-x-auto max-[980px]:px-4"
      style={{ height: "var(--top)" }}
    >
      <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[16px] font-semibold tracking-[-0.02em] max-[560px]:text-[15px]">
        <BrandMark />
        candle crush
      </Link>

      <nav className="flex shrink-0 items-center gap-0.5">
        {(compact
          ? [
              { href: "/", label: "The Villa" },
              { href: "/enter", label: "Enter the Villa" },
            ]
          : LINKS
        ).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-[7px] text-[13.5px] font-medium text-dim transition-[color,background] duration-150 hover:text-text max-[560px]:px-2 max-[560px]:text-[13px] ${
              on(l.href) ? "bg-panel2 text-text" : ""
            }`}
          >
            {l.label}
          </Link>
        ))}
        {!compact && (
          <Link
            href="/enter"
            className="rounded-lg px-3 py-[7px] text-[13.5px] font-medium text-accent transition-colors duration-150 hover:text-[#ff7a5c] max-[560px]:px-2 max-[560px]:text-[13px]"
          >
            Enter the Villa
          </Link>
        )}
      </nav>

      {!compact && (
        <>
          <div className="ml-auto hidden items-center gap-4 whitespace-nowrap font-mono text-[12px] text-dim min-[981px]:flex">
            <span>
              <b className="font-medium text-text">{stats.residents}</b> residents
            </span>
            <span>
              <b className="font-medium text-text">{stats.dates}</b> dates
            </span>
            <span>
              <b className="font-medium text-accent">{stats.couples}</b> couples
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2 min-[981px]:ml-4">
            {EXTRA.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`hidden rounded-[9px] border border-line2 bg-panel px-3 py-1.5 text-[12px] text-dim transition-colors hover:border-faint hover:text-text sm:inline-flex ${
                  on(l.href) ? "text-text" : ""
                }`}
              >
                {l.label}
              </Link>
            ))}
            <span className="hidden items-center rounded-[9px] border border-line2 bg-panel px-3 py-1.5 font-mono text-[11px] text-faint min-[981px]:inline-flex">
              MOCK DATA · NOT ADVICE
            </span>
          </div>
        </>
      )}
      {compact && <div className="ml-auto" />}
    </header>
  );
}

function BrandMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="block"
    >
      <path
        d="M12 2c1.2 2.4 2 4.2 2 6.2A2.2 2.2 0 0 1 12 10.4 2.2 2.2 0 0 1 10 8.2C10 6.2 10.8 4.4 12 2Z"
        fill="var(--accent)"
      />
      <path
        d="M8.2 11.2c0-1.7.7-3.2 1.8-4.4-.2 2.1.5 3.5 1.8 4.6 1.4 1.1 2.2 2.5 2.2 4.2 0 2.4-1.9 4.4-4.2 4.4S5.6 18 5.6 15.6c0-1.8.9-3.3 2.6-4.4Z"
        fill="var(--gold)"
        opacity="0.95"
      />
      <path
        d="M15.8 11.2c1.7 1.1 2.6 2.6 2.6 4.4 0 2.4-1.9 4.4-4.2 4.4-1.2 0-2.3-.5-3.1-1.3 2.2-.3 3.7-1.8 3.7-3.9 0-1.5-.7-2.7-1.8-3.7 1-.3 2-.8 2.8-1.9Z"
        fill="var(--text)"
        opacity="0.9"
      />
    </svg>
  );
}
