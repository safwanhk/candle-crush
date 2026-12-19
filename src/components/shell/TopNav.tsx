"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  const brand = /candle\s*crush/i.test(s.siteName) ? "CASTORIA" : s.siteName;

  const links = [
    { href: "/building", label: s.navBuilding ?? "Floors" },
    { href: "/villa", label: s.navVilla },
    { href: "/characters", label: s.navCharacters },
    { href: "/clash", label: s.navClash ?? s.navDates },
    { href: "/couples", label: s.navCouples },
  ];

  const menuLinks = [
    { href: "/community", label: s.navCommunity },
    { href: "/news", label: s.navNews },
    { href: "/rules", label: s.navRules },
    { href: "/enter", label: s.navEnter },
    { href: "/admin", label: "Help" },
  ];

  const on = (href: string) => {
    if (!ready) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || Boolean(pathname?.startsWith(href + "/"));
  };

  const onVilla = ready && Boolean(pathname?.startsWith("/villa"));

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: globalThis.MouseEvent) => {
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
      className="relative z-20 flex items-center gap-6 border-b border-[var(--line)] bg-[rgba(5,5,8,0.94)] px-6 shadow-[0_1px_0_rgba(60,60,250,0.14)] backdrop-blur-md max-[980px]:gap-3 max-[980px]:px-4"
      style={{ height: "var(--top)" }}
    >
      <Link
        href="/"
        className="group flex shrink-0 items-center gap-3"
        onClick={() => setMenuOpen(false)}
        aria-label={`${brand} home, 3D Floors & Environments`}
      >
        <BrandMark highlighted={onVilla} />
        <span className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-[var(--text)]">
            {brand}
          </span>
          <span className="mt-1 hidden text-[10px] font-medium tracking-[0.08em] text-[var(--faint)] uppercase min-[880px]:block">
            3D Floors &amp; Environments
          </span>
        </span>
      </Link>

      {!compact && (
        <nav
          className="flex min-w-0 shrink items-center gap-0.5 overflow-x-auto"
          aria-label="Primary"
        >
          {links.map((l) => {
            const active = on(l.href);
            const isVillaActive = l.href === "/villa" && onVilla;
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 text-[13px] transition-all duration-[var(--dur-fast)] max-[720px]:px-2 ${
                  isVillaActive
                    ? "rounded-full border border-[rgba(124,133,255,0.55)] bg-[rgba(60,60,250,0.22)] font-medium text-white shadow-[0_0_20px_rgba(60,60,250,0.45)]"
                    : active
                      ? "font-medium text-[var(--text)]"
                      : "font-normal text-[var(--faint)] hover:text-[var(--dim)]"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      )}

      {compact && (
        <nav className="flex items-center gap-4" aria-label="Primary">
          <Link
            href="/building"
            className="text-[13px] text-[var(--faint)] hover:text-[var(--dim)]"
          >
            {s.navBuilding ?? "Floors"}
          </Link>
          <Link
            href="/villa"
            onClick={() => setMenuOpen(false)}
            className={`text-[13px] transition-all duration-[var(--dur-fast)] ${
              onVilla
                ? "rounded-full border border-[rgba(124,133,255,0.55)] bg-[rgba(60,60,250,0.22)] px-3 py-1 font-medium text-white shadow-[0_0_20px_rgba(60,60,250,0.45)]"
                : "text-[var(--faint)] hover:text-[var(--dim)]"
            }`}
          >
            {s.navVilla}
          </Link>
        </nav>
      )}

      {!compact && (
        <div className="ml-auto flex items-center gap-4">
          <div
            className="scoreboard hidden min-[1100px]:flex"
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

          <span className="mock-tag hidden sm:inline" title={s.disclaimer}>
            Mock
          </span>

          <MusicMuteButton />

          <Link
            href="/enter"
            className="hidden h-9 items-center border border-[var(--line2)] bg-[var(--accent)] px-3.5 text-[13px] font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] sm:inline-flex"
          >
            {s.navEnter}
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center text-[15px] leading-none text-[var(--faint)] transition-colors hover:text-[var(--text)]"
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
                className="absolute top-[calc(100%+8px)] right-0 z-30 min-w-[176px] overflow-hidden border border-[var(--line)] bg-[var(--panel)] py-1 shadow-[var(--shadow-lift)]"
              >
                {menuLinks.map((l) => (
                  <Link
                    key={l.href}
                    role="menuitem"
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block px-4 py-2.5 text-[13px] ${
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

function BrandMark({ highlighted = false }: { highlighted?: boolean }) {
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={`relative grid h-8 w-8 place-items-center overflow-hidden rounded-[7px] border transition-all duration-[var(--dur-fast)] ${
          highlighted
            ? "border-[#7c85ff]/80 bg-[rgba(60,60,250,0.22)] ring-2 ring-[#7c85ff]/80 shadow-[0_0_24px_rgba(60,60,250,0.7)]"
            : "border-[rgba(65,88,255,0.35)] bg-[rgba(60,60,250,0.12)] shadow-[0_0_0_1px_rgba(60,60,250,0.08)]"
        }`}
      >
        <Image
          src="/castoria-logo.png"
          alt=""
          width={32}
          height={32}
          className="block h-8 w-8 object-cover"
          priority
          aria-hidden
        />
      </span>
      {highlighted ? (
        <span
          aria-hidden
          className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5 items-center justify-center"
        >
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#050508] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
        </span>
      ) : null}
    </span>
  );
}
