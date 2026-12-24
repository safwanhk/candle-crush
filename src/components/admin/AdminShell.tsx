"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchAdminSession,
  lockAdmin,
  unlockAdmin,
} from "@/lib/adminAuth";
import {
  cloneWorld,
  createSeedWorld,
  getWorld,
  markWorldPublished,
  setWorld,
  subscribeWorld,
  type WorldState,
} from "@/lib/worldState";
import { deriveStatsFromWorld, parseWorldState } from "@/lib/worldSchema";
import { publishWorld, worldVersion } from "@/app/admin/actions";
import { AdminPanels, type AdminSection } from "@/components/admin/AdminPanels";
import { HomeEditor } from "@/components/admin/HomeEditor";

const NAV_GROUPS: {
  title: string;
  items: { id: AdminSection; label: string }[];
}[] = [
  {
    title: "Pages",
    items: [{ id: "home", label: "Home page" }],
  },
  {
    title: "World",
    items: [
      { id: "overview", label: "Overview" },
      { id: "site", label: "Site & branding" },
      { id: "enter", label: "Enter page" },
    ],
  },
  {
    title: "Cast",
    items: [
      { id: "characters", label: "Characters" },
      { id: "couples", label: "Couples" },
      { id: "liveDates", label: "Live dates" },
      { id: "episodes", label: "Date episodes" },
    ],
  },
  {
    title: "Broadcast",
    items: [
      { id: "feed", label: "Confessionals" },
      { id: "news", label: "News" },
      { id: "polls", label: "Polls & Events" },
    ],
  },
  {
    title: "House",
    items: [
      { id: "rooms", label: "Rooms" },
      { id: "rules", label: "House Rules" },
      { id: "building", label: "3D / Building" },
    ],
  },
];

const NAV_FLAT = NAV_GROUPS.flatMap((g) => g.items);

function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="block shrink-0"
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

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function AdminShell() {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<AdminSection>("home");
  const [draft, setDraft] = useState<WorldState>(() => createSeedWorld());
  const [savedFlash, setSavedFlash] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const baseVersion = useRef("");
  const [dirty, setDirty] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await fetchAdminSession();
      if (ok) baseVersion.current = await worldVersion();
      if (cancelled) return;
      setUnlocked(ok);
      setDraft(cloneWorld(getWorld()));
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return subscribeWorld(() => {
      if (!dirtyRef.current) setDraft(cloneWorld(getWorld()));
    });
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const onUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const ok = await unlockAdmin(pin);
    if (ok) baseVersion.current = await worldVersion();
    setBusy(false);
    if (ok) {
      setUnlocked(true);
      setDraft(cloneWorld(getWorld()));
    } else {
      setError("Wrong PIN");
    }
  };

  const save = async () => {
    setSaveError("");
    const withStats = {
      ...draft,
      stats: {
        ...draft.stats,
        ...deriveStatsFromWorld(draft),
        dates: draft.stats.dates,
      },
    };
    if (!parseWorldState(withStats)) {
      setSaveError("Draft failed validation, check required fields.");
      return;
    }
    setSaving(true);
    let result: Awaited<ReturnType<typeof publishWorld>>;
    try {
      result = await publishWorld(withStats, baseVersion.current);
    } catch {
      setSaveError("Couldn't reach the server. Nothing was published.");
      return;
    } finally {
      setSaving(false);
    }
    if (!result.ok) {
      setSaveError(result.message);
      return;
    }
    baseVersion.current = result.version;
    markWorldPublished(result.version);
    setWorld(cloneWorld(withStats));
    setDraft(cloneWorld(withStats));
    setDirty(false);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  };

  const discard = () => {
    setDraft(cloneWorld(getWorld()));
    setDirty(false);
  };

  const resetAll = () => {
    if (!confirm("Load the original world into the editor? Visitors see it only after you publish.")) return;
    setDraft(createSeedWorld());
    setDirty(true);
  };

  const updateDraft = (next: WorldState) => {
    setDraft(next);
    setDirty(true);
  };

  const selectSection = (id: AdminSection) => {
    setSection(id);
    setNavOpen(false);
  };

  const counts = useMemo(
    () => ({
      characters: draft.characters.length,
      couples: draft.couples.length,
      live: draft.liveDates.length,
      feed: draft.feed.length,
      news: draft.news.length,
    }),
    [draft],
  );

  const sectionLabel =
    NAV_FLAT.find((n) => n.id === section)?.label ?? "Overview";

  const navBody = (
    <>
      <div className="relative border-b border-line px-4 py-4 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[11px] border border-line bg-panel">
            <BrandMark size={20} />
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
              Control room
            </div>
            <div className="text-[15px] font-semibold tracking-[-0.02em]">
              castoria
            </div>
          </div>
        </div>
      </div>

      <nav className="relative flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-2.5 font-mono text-[10px] tracking-[0.14em] text-faint uppercase">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const on = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`relative w-full rounded-[11px] px-3 py-2.5 text-left text-[13px] font-medium transition-colors sm:py-2 ${
                      on
                        ? "bg-panel2 text-text shadow-[inset_0_0_0_1px_rgba(60,60,250,0.22)]"
                        : "text-dim hover:bg-panel hover:text-text"
                    }`}
                  >
                    {on ? (
                      <span className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                    ) : null}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="relative border-t border-line p-3">
        <Link
          href="/"
          className="mb-1 block rounded-[11px] px-3 py-2.5 text-[12px] text-dim transition-colors hover:bg-panel hover:text-text sm:py-2"
        >
          ← View site
        </Link>
        <button
          type="button"
          onClick={async () => {
            await lockAdmin();
            setUnlocked(false);
            setNavOpen(false);
          }}
          className="w-full rounded-[11px] px-3 py-2.5 text-left text-[12px] text-faint transition-colors hover:bg-panel hover:text-dim sm:py-2"
        >
          Lock admin
        </button>
      </div>
    </>
  );

  if (checking) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg font-mono text-[12px] text-faint">
        Checking admin session…
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg px-4 py-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 50% 20%, rgba(60,60,250,0.16), transparent 60%), radial-gradient(ellipse 50% 40% at 80% 80%, rgba(65,88,255,0.08), transparent 55%)",
          }}
        />
        <div className="candle-grid pointer-events-none absolute inset-0 opacity-40" />
        <form
          onSubmit={onUnlock}
          className="relative w-full max-w-[400px] overflow-hidden rounded-[18px] border border-line bg-panel/95 p-5 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-7"
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-[12px] border border-line bg-[#100e0c]">
              <BrandMark size={22} />
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
                castoria
              </div>
              <div className="text-[13px] text-dim">Control room</div>
            </div>
          </div>
          <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.04em] text-text sm:mt-6 sm:text-[32px]">
            Unlock admin
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-dim">
            Edit the home page and the world, then publish when it looks right.
          </p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN"
            className="mt-5 w-full rounded-[12px] border border-line2 bg-[#100e0c] px-4 py-3 text-[16px] text-text outline-none placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_rgba(60,60,250,0.12)] sm:mt-6 sm:text-[15px]"
            autoFocus
            autoComplete="current-password"
            disabled={busy}
          />
          {error ? (
            <p className="mt-2 text-[12px] text-accent">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="mt-4 h-11 w-full rounded-[12px] bg-accent text-[14px] font-semibold text-[#ffffff] transition-colors hover:bg-[#4158FF] disabled:opacity-50"
          >
            {busy ? "Checking…" : "Unlock"}
          </button>
          <Link
            href="/"
            className="mt-4 block text-center text-[12px] text-faint transition-colors hover:text-dim"
          >
            ← Back to The Villa
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-text">
      {/* Desktop sidebar */}
      <aside className="relative hidden h-full w-[248px] shrink-0 flex-col border-r border-line bg-[#0c0a09] lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(60,60,250,0.12),transparent_70%)]" />
        {navBody}
      </aside>

      {/* Mobile drawer */}
      {navOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
          />
          <aside className="relative flex h-full w-[min(288px,86vw)] flex-col border-r border-line bg-[#0c0a09] shadow-[20px_0_60px_rgba(0,0,0,0.45)] anim-pop">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(60,60,250,0.12),transparent_70%)]" />
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              className="absolute top-3.5 right-3 z-10 grid h-9 w-9 place-items-center rounded-[10px] border border-line2 bg-panel text-dim"
              aria-label="Close"
            >
              <MenuIcon open />
            </button>
            {navBody}
          </aside>
        </div>
      ) : null}

      <div
        className={`min-w-0 flex-1 flex-col ${section === "home" ? "flex" : "hidden"}`}
      >
        <HomeEditor
          characters={draft.characters}
          onOpenMenu={() => setNavOpen(true)}
        />
      </div>

      <div
        className={`min-w-0 flex-1 flex-col ${section === "home" ? "hidden" : "flex"}`}
      >
        <header className="relative shrink-0 border-b border-line bg-[#0d0b0a]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 px-3 py-3 sm:gap-3 sm:px-5 sm:py-3.5 lg:px-6">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] border border-line2 bg-panel text-text lg:hidden"
              aria-label="Open menu"
            >
              <MenuIcon open={false} />
            </button>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[16px] font-medium tracking-[-0.025em] sm:text-[18px]">
                {sectionLabel}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] tracking-[0.04em] text-faint sm:text-[11px]">
                <span>{counts.characters} chars</span>
                <span className="text-line2">·</span>
                <span>{counts.live} live</span>
                <span className="hidden text-line2 xs:inline sm:inline">·</span>
                <span className="hidden sm:inline">{counts.feed} feed</span>
                {dirty ? (
                  <>
                    <span className="text-line2">·</span>
                    <span className="inline-flex items-center gap-1.5 text-gold">
                      <i className="h-1.5 w-1.5 rounded-full bg-gold" />
                      unsaved
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-line2">·</span>
                    <span>synced</span>
                  </>
                )}
              </div>
            </div>

            {saveError ? (
              <span role="alert" className="max-w-[340px] rounded-[12px] border border-[rgba(60,60,250,0.35)] bg-[rgba(60,60,250,0.1)] px-3 py-1.5 text-[12px] text-[#ffb3b3]">
                {saveError}
              </span>
            ) : null}
            {savedFlash ? (
              <span className="hidden rounded-full border border-[rgba(110,217,160,0.35)] bg-[rgba(110,217,160,0.1)] px-3 py-1.5 font-mono text-[11px] text-good sm:inline-flex">
                Published
              </span>
            ) : null}

            {/* Desktop actions */}
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={discard}
                disabled={!dirty}
                className="rounded-[11px] border border-line2 bg-panel px-3.5 py-2 text-[12px] font-medium text-dim transition-colors hover:border-faint hover:text-text disabled:opacity-30"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="rounded-[11px] border border-[rgba(60,60,250,0.28)] bg-[rgba(60,60,250,0.06)] px-3.5 py-2 text-[12px] font-medium text-accent transition-colors hover:bg-[rgba(60,60,250,0.12)]"
              >
                Load originals
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!dirty || saving}
                className="rounded-[11px] bg-accent px-4 py-2 text-[12px] font-semibold text-[#ffffff] shadow-[0_8px_24px_rgba(60,60,250,0.25)] transition-colors hover:bg-[#4158FF] disabled:opacity-30 disabled:shadow-none"
              >
                {saving ? "Publishing…" : "Publish"}
              </button>
            </div>

            {/* Compact mobile save */}
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className="rounded-[11px] bg-accent px-3.5 py-2 text-[12px] font-semibold text-[#ffffff] disabled:opacity-30 md:hidden"
            >
              {saving ? "Publishing…" : "Publish"}
            </button>
          </div>

          {/* Mobile secondary actions */}
          <div className="flex gap-2 border-t border-line px-3 py-2 md:hidden">
            <button
              type="button"
              onClick={discard}
              disabled={!dirty}
              className="flex-1 rounded-[10px] border border-line2 bg-panel px-3 py-2 text-[12px] font-medium text-dim disabled:opacity-30"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="flex-1 rounded-[10px] border border-[rgba(60,60,250,0.28)] bg-[rgba(60,60,250,0.06)] px-3 py-2 text-[12px] font-medium text-accent"
            >
              Load originals
            </button>
          </div>
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              background:
                "radial-gradient(ellipse 60% 40% at 10% 0%, rgba(60,60,250,0.07), transparent 50%), radial-gradient(ellipse 50% 35% at 90% 10%, rgba(65,88,255,0.05), transparent 45%)",
            }}
          />
          <div className="candle-grid pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative p-3 pb-8 sm:p-5 lg:p-6">
            <AdminPanels
              section={section}
              draft={draft}
              setDraft={updateDraft}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

