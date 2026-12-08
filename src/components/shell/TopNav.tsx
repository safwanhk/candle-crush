"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MusicMuteButton } from "@/components/shell/MusicMuteButton";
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
  const { stats, world, liveDates } = useWorld();
  const s = world.site;
  const ready = useHydrated();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isVilla = pathname === "/";
  const brand = /candle\s*crush/i.test(s.siteName) ? "CASTORIA" : s.siteName;

  const links = [
    { href: "/", label: s.navVilla },
    { href: "/characters", label: s.navCharacters },
    { href: "/couples", label: s.navCouples },
    { href: "/clash", label: s.navClash ?? s.navDates },
    { href: "/community", label: s.navCommunity },
  ];

  const menuLinks = [
    { href: "/building", label: s.navBuilding ?? "Building" },
    { href: "/rules", label: s.navRules },
    { href: "/enter", label: s.navEnter },
    { href: "/admin", label: "Help" },
  ];

  const on = (href: string) => {
    if (!ready) return false;
    return href === "/"
      ? pathname === "/"
      : pathname === href || Boolean(pathname?.startsWith(href + "/"));
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header
      className="relative z-20 flex h-[56px] items-center gap-5 border-b border-[var(--line)] bg-[var(--bg)] px-5 max-[980px]:gap-3 max-[980px]:px-4"
      style={{ height: "var(--top)" }}
    >
      <Link
        href="/"
        className="flex shrink-0 items-center gap-2.5"
        onClick={() => setMenuOpen(false)}
      >
        <BrandMark />
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text)]">
          {brand}
        </span>
      </Link>

      {!compact && (
        <nav
          className="flex min-w-0 shrink items-center gap-1 overflow-x-auto"
          aria-label="Primary"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className={`px-2.5 py-1 text-[13px] transition-colors max-[720px]:px-2 ${
                on(l.href)
                  ? "font-medium text-[var(--text)]"
                  : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}

      {compact && (
        <nav className="flex items-center gap-3" aria-label="Primary">
          <Link
            href="/"
            className={`text-[13px] ${
              isVilla
                ? "font-medium text-[var(--text)]"
                : "text-[var(--faint)]"
            }`}
          >
            {s.navVilla}
          </Link>
          <Link
            href="/enter"
            className="text-[13px] font-medium text-[var(--accent)]"
          >
            {s.navEnter}
          </Link>
        </nav>
      )}

      {!compact && (
        <div className="ml-auto flex items-center gap-4">
          <div
            className="scoreboard hidden min-[980px]:flex"
            aria-label="Show scoreboard"
          >
            <div className="scoreboard__cell">
              <span className="scoreboard__value">{stats.residents}</span>
              <span className="scoreboard__label">cast</span>
            </div>
            <div className="scoreboard__cell">
              <span className="scoreboard__value">{stats.dates}</span>
              <span className="scoreboard__label">clashes</span>
            </div>
            <div className="scoreboard__cell">
              <span className="scoreboard__value">{stats.couples}</span>
              <span className="scoreboard__label">alliances</span>
            </div>
          </div>

          {liveDates.length > 0 ? (
            <Link href="/news" className="broadcast-live" title="Breaking news">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                aria-hidden
              />
              Live
            </Link>
          ) : (
            <Link
              href="/news"
              className="hidden text-[13px] text-[var(--faint)] hover:text-[var(--dim)] sm:inline"
            >
              News
            </Link>
          )}

          <span className="mock-tag" title={s.disclaimer}>
            Mock data
          </span>

          <MusicMuteButton />

          {!isVilla && (
            <Link
              href="/enter"
              className="hidden text-[13px] font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] sm:inline"
            >
              {s.navEnter}
            </Link>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              className="grid h-8 w-8 place-items-center text-[16px] leading-none text-[var(--faint)] hover:text-[var(--text)]"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((v) => !v)}
            >
              ···
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute top-[calc(100%+8px)] right-0 z-30 min-w-[168px] overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--panel)] py-1"
              >
                {menuLinks.map((l) => (
                  <Link
                    key={l.href}
                    role="menuitem"
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block px-3.5 py-2 text-[13px] ${
                      on(l.href)
                        ? "bg-[var(--panel2)] text-[var(--text)]"
                        : "text-[var(--dim)] hover:bg-[var(--panel2)] hover:text-[var(--text)]"
                    }`}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {compact && (
        <div className="ml-auto flex items-center gap-3">
          <MusicMuteButton />
        </div>
      )}
    </header>
  );
}

function BrandMark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/castoria-logo.png"
      alt=""
      width={26}
      height={26}
      className="block h-[26px] w-[26px] rounded-[5px] object-cover"
      aria-hidden
    />
  );
}
