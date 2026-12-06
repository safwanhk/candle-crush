"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useWorld } from "@/context/WorldContext";

function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function TopNav({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const { stats, world } = useWorld();
  const s = world.site;
  const ready = useHydrated();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: "/building", label: s.navBuilding ?? "Building" },
    { href: "/", label: s.navVilla },
    { href: "/characters", label: s.navCharacters },
    { href: "/couples", label: s.navCouples },
    { href: "/clash", label: s.navClash ?? s.navDates },
  ];
  const extra = [
    { href: "/rules", label: s.navRules },
    { href: "/news", label: s.navNews },
    { href: "/community", label: s.navCommunity },
  ];

  const on = (href: string) => {
    if (!ready) return false;
    return href === "/"
      ? pathname === "/"
      : pathname === href || Boolean(pathname?.startsWith(href + "/"));
  };

  return (
    <header
      className="relative z-5 flex h-[56px] items-center gap-7 border-b border-line bg-[rgba(10,8,7,0.92)] px-5 shadow-[inset_0_-1px_0_rgba(255,255,255,0.03)] backdrop-blur-md max-[980px]:gap-3.5 max-[980px]:px-4"
      style={{ height: "var(--top)" }}
    >
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2.5 text-[16px] font-semibold tracking-[-0.03em] max-[560px]:text-[15px]"
        onClick={() => setMenuOpen(false)}
      >
        <BrandMark />
        {s.siteName}
      </Link>

      <nav
        className="flex shrink-0 items-center gap-0.5 max-[980px]:overflow-x-auto"
        aria-label="Primary"
      >
        {(compact
          ? [
              { href: "/", label: s.navVilla },
              { href: "/enter", label: s.navEnter },
            ]
          : links
        ).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => setMenuOpen(false)}
            className={`rounded-lg px-3 py-[7px] text-[13.5px] font-medium text-dim transition-[color,background,box-shadow] duration-150 hover:text-text max-[560px]:px-2 max-[560px]:text-[13px] ${
              on(l.href)
                ? "bg-panel2 text-text shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                : ""
            }`}
          >
            {l.label}
          </Link>
        ))}
        {!compact && (
          <Link
            href="/enter"
            onClick={() => setMenuOpen(false)}
            className="rounded-lg px-3 py-[7px] text-[13.5px] font-medium text-accent transition-colors duration-150 hover:text-[#ff7a5c] max-[560px]:px-2 max-[560px]:text-[13px]"
          >
            {s.navEnter}
          </Link>
        )}
      </nav>

      {!compact && (
        <>
          <div className="ml-auto hidden items-center gap-1 whitespace-nowrap rounded-full border border-white/8 bg-black/25 px-3 py-1.5 font-mono text-[11.5px] text-dim min-[981px]:flex">
            <span>
              <b className="font-medium text-text">{stats.residents}</b> residents
            </span>
            <span className="mx-1.5 text-white/15">·</span>
            <span>
              <b className="font-medium text-text">{stats.dates}</b> clashes
            </span>
            <span className="mx-1.5 text-white/15">·</span>
            <span>
              <b className="font-medium text-accent">{stats.couples}</b> alliances
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2 min-[981px]:ml-4">
            {extra.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={`hidden rounded-[9px] border border-line2 bg-panel/90 px-3 py-1.5 text-[12px] text-dim transition-colors hover:border-faint hover:text-text sm:inline-flex ${
                  on(l.href)
                    ? "border-white/15 bg-panel2 text-text"
                    : ""
                }`}
              >
                {l.label}
              </Link>
            ))}
            <button
              type="button"
              className="grid h-8 w-8 place-items-center rounded-full border border-line2 bg-panel text-faint hover:text-dim sm:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
            <span className="hidden items-center rounded-[9px] border border-line2 bg-panel/90 px-3 py-1.5 font-mono text-[11px] text-faint min-[981px]:inline-flex">
              {s.disclaimer}
            </span>
            <Link
              href="/admin"
              title="Admin"
              aria-label="Admin control room"
              className="grid h-8 w-8 place-items-center rounded-full border border-line2 bg-panel font-mono text-[12px] text-faint hover:text-dim"
              onClick={() => setMenuOpen(false)}
            >
              ?
            </Link>
          </div>
        </>
      )}
      {compact && <div className="ml-auto" />}

      {menuOpen && !compact ? (
        <div className="absolute top-full right-0 left-0 z-20 border-b border-line bg-panel p-3 shadow-[var(--shadow-md)] sm:hidden anim-pop">
          <nav className="grid gap-1" aria-label="More">
            {[...extra, { href: "/rules", label: s.navRules }].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={`rounded-[10px] px-3 py-2.5 text-[14px] ${
                  on(l.href) ? "bg-panel2 text-text" : "text-dim"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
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
