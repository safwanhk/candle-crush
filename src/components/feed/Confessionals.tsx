"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Avatar } from "@/components/characters/Avatar";
import { CharacterLogo } from "@/components/characters/CharacterLogo";
import {
  CandleGlyph,
  candleFromChange,
} from "@/components/ui/CandleGlyph";
import { SparklinePill } from "@/components/ui/SparklinePill";
import { useWorld } from "@/context/WorldContext";
import { applyCharacterLike } from "@/data/feed";
import {
  MARKET_AS_OF,
  MOCK_MARKET,
  mockSparkline,
  readPersonality,
} from "@/data/market";
import { patchWorld } from "@/lib/worldState";
import type { FeedEvent, FeedKind, LiveDate } from "@/lib/types";

const FILTERS_VILLA: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "dates", label: "Clash" },
  { id: "couples", label: "Allies" },
];

const FILTERS_AFTER: { id: FeedKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "talk", label: "Talk" },
  { id: "life", label: "Life" },
  { id: "couples", label: "Couples" },
];

/** Castoria feed tokens, architectural dark, brand blue */
const X = {
  text: "var(--text)",
  muted: "var(--faint)",
  blue: "var(--accent)",
  like: "var(--accent-hover)",
  repost: "var(--good)",
  border: "var(--line)",
  hover: "rgba(255,255,255,0.03)",
} as const;

function episodeIdForLiveDate(
  d: LiveDate,
  episodes: { id: string; a: string; b: string }[],
): string | null {
  const match = episodes.find(
    (ep) =>
      (ep.a === d.a && ep.b === d.b) || (ep.a === d.b && ep.b === d.a),
  );
  return match?.id ?? episodes[0]?.id ?? null;
}

function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  if (n < 1_000_000) return `${Math.round(n / 1000)}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

function IconReply({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z"
      />
    </svg>
  );
}

function IconRepost({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l1.568-1.46 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 1.568 1.46V8c0-1.1-.896-2-2-2z"
      />
    </svg>
  );
}

function IconHeart({
  className,
  filled,
}: {
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d={
          filled
            ? "M20.884 13.19c-1.175 1.15-3.26 3.2-5.45 5.19-1.14 1.04-2.075 1.88-2.75 2.48a1.5 1.5 0 0 1-1.968 0c-.675-.6-1.61-1.44-2.75-2.48-2.19-1.99-4.275-4.04-5.45-5.19C.96 11.86 0 10.32 0 8.5 0 5.42 2.42 3 5.5 3c1.74 0 3.41.81 4.5 2.09C11.09 3.81 12.76 3 14.5 3 17.58 3 20 5.42 20 8.5c0 1.82-.96 3.36-2.116 4.69z"
            : "M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.508 2.7.4 4.25.94 1.61 2.904 3.63 5.849 6.01l.357.28.356-.28c2.946-2.38 4.91-4.4 5.85-6.01.908-1.55.952-3.13.4-4.25-.561-1.13-1.667-1.84-2.91-1.91zm4.187 7.69c-1.351 2.22-4.14 4.75-7.458 7.42-.204.18-.435.33-.69.45-.265.11-.55.17-.843.17-.292 0-.578-.06-.842-.17-.255-.12-.486-.27-.69-.45-3.318-2.67-6.107-5.2-7.458-7.42C.566 10.97 0 9.246 0 7.5 0 4.42 2.42 2 5.5 2c1.74 0 3.41.81 4.5 2.09C11.09 2.81 12.76 2 14.5 2 17.58 2 20 4.42 20 7.5c0 1.746-.566 3.47-1.116 5.69z"
        }
      />
    </svg>
  );
}

function IconViews({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10H6v10H4zm9.248 0v-7h2v7h-2z"
      />
    </svg>
  );
}

function IconShare({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"
      />
    </svg>
  );
}

function IconVerified({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 22" className={className} aria-hidden>
      <path
        d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.43-1.217-.848-1.697-.469-.523-1.074-.9-1.748-1.096-.238-.66-.61-1.247-1.09-1.71-.48-.464-1.06-.8-1.71-1-.346-.69-.866-1.26-1.5-1.64C11.72.2 10.87 0 10 0s-1.72.2-2.48.58c-.634.38-1.154.95-1.5 1.64-.65.2-1.23.536-1.71 1-.48.463-.852 1.05-1.09 1.71-.674.196-1.28.573-1.748 1.096-.418.48-.717 1.063-.848 1.697-.13.633-.083 1.29.14 1.897-.586.274-1.084.706-1.438 1.246-.355.541-.552 1.17-.57 1.816.018.646.215 1.275.57 1.816.354.54.852.972 1.438 1.246-.223.607-.27 1.264-.14 1.897.131.634.43 1.217.848 1.697.469.523 1.074.9 1.748 1.096.238.66.61 1.247 1.09 1.71.48.464 1.06.8 1.71 1 .346.69.866 1.26 1.5 1.64.76.38 1.61.58 2.48.58s1.72-.2 2.48-.58c.634-.38 1.154-.95 1.5-1.64.65-.2 1.23-.536 1.71-1 .48-.463.852-1.05 1.09-1.71.674-.196 1.28-.573 1.748-1.096.418-.48.717-1.063.848-1.697.13-.633.083-1.29-.14-1.897.586-.274 1.084-.706 1.438-1.246.355-.541.552-1.17.57-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246-5.683 6.206z"
        fill={X.blue}
      />
    </svg>
  );
}

function ActionButton({
  label,
  count,
  color,
  active,
  onClick,
  children,
}: {
  label: string;
  count?: number;
  color: string;
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={
        count != null ? `${formatCount(count)} ${label}. ${label}` : label
      }
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="group/action flex min-w-0 flex-1 items-center gap-1 text-left"
      style={{ color: active ? color : X.muted }}
    >
      <span
        className="grid h-[34px] w-[34px] place-items-center rounded-full transition-colors"
        style={{}}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = `${color}22`;
          e.currentTarget.style.color = color;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "";
        }}
      >
        {children}
      </span>
      {count != null && count > 0 ? (
        <span
          className="text-[13px] tabular-nums leading-none transition-colors"
          style={{ color: active ? color : undefined }}
        >
          {formatCount(count)}
        </span>
      ) : null}
    </button>
  );
}

function TweetCard({
  ev,
  isReply,
  parentHandle,
  viewerLiked,
  onLike,
  onOpenCharacter,
}: {
  ev: FeedEvent;
  isReply?: boolean;
  parentHandle?: string;
  viewerLiked: boolean;
  onLike: () => void;
  onOpenCharacter: (id: string) => void;
}) {
  const { findCharacter } = useWorld();
  const from = findCharacter(ev.from);
  const to = ev.to ? findCharacter(ev.to) : null;
  if (!from) return null;

  const snap = MOCK_MARKET[from.id];
  const vibe = readPersonality(snap, {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: from.id,
    characterName: from.name,
  });
  const candle = candleFromChange(snap?.change24h ?? 0);
  const handle = `@${from.ticker.toLowerCase()}`;
  const likes = ev.likes ?? ev.likedBy?.length ?? 0;
  const replies = ev.replies ?? 0;
  const reposts = ev.reposts ?? 0;
  const views = ev.views ?? Math.max(likes * 30, 120);

  return (
    <article
      className="relative flex gap-3 px-4 py-3 transition-colors"
      style={{
        borderBottom: isReply ? "none" : `1px solid ${X.border}`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = X.hover;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
      }}
    >
      <div className="relative flex shrink-0 flex-col items-center">
        <button
          type="button"
          onClick={() => onOpenCharacter(from.id)}
          aria-label={`Open ${from.name}`}
          className="shrink-0"
        >
          <Avatar character={from} size={40} showMood={false} />
        </button>
        {isReply ? null : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[15px] leading-5">
          <button
            type="button"
            className="max-w-[40%] truncate font-bold hover:underline"
            style={{ color: X.text }}
            onClick={() => onOpenCharacter(from.id)}
          >
            {from.name}
          </button>
          <IconVerified className="h-[18px] w-[18px] shrink-0" />
          <CandleGlyph
            direction={candle.direction}
            intensity={candle.intensity}
            size={11}
            title={`Mood · mock ${snap?.change24h?.toFixed(1) ?? "-"}%`}
          />
          <button
            type="button"
            className="truncate text-[15px] hover:underline"
            style={{ color: X.muted }}
            onClick={() => onOpenCharacter(from.id)}
          >
            {handle}
          </button>
          <span style={{ color: X.muted }}>·</span>
          <span
            className="shrink-0 text-[15px] tabular-nums"
            style={{ color: X.muted }}
          >
            {ev.at}
          </span>
        </div>

        {(isReply && parentHandle) || (to && !isReply) ? (
          <p className="mt-0.5 text-[15px] leading-5" style={{ color: X.muted }}>
            {isReply && parentHandle ? (
              <>
                Replying to{" "}
                <span style={{ color: X.blue }}>{parentHandle}</span>
              </>
            ) : to ? (
              <>
                with{" "}
                <button
                  type="button"
                  className="hover:underline"
                  style={{ color: X.blue }}
                  onClick={() => onOpenCharacter(to.id)}
                >
                  @{to.ticker.toLowerCase()}
                </button>
                {ev.where ? (
                  <span>
                    {" "}
                    · {ev.where}
                  </span>
                ) : null}
              </>
            ) : null}
          </p>
        ) : ev.where ? (
          <p className="mt-0.5 text-[13px]" style={{ color: X.muted }}>
            {ev.where}
          </p>
        ) : null}

        <p
          className="mt-1 whitespace-pre-wrap text-[15px] leading-5"
          style={{
            color: X.text,
            fontFamily:
              "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          }}
        >
          {ev.text}
        </p>

        {snap ? (
          <div className="mt-2.5">
            <SparklinePill
              id={`${from.id}-${ev.id}`}
              name={from.name}
              ticker={from.ticker}
              price={snap.price}
              changePct={snap.change24h}
              points={mockSparkline(from.id, snap)}
              density="feed"
              expandable
              avatar={
                <CharacterLogo
                  character={from}
                  size={28}
                  rounded="full"
                />
              }
            />
          </div>
        ) : null}

        <div className="mt-3 flex max-w-[425px] items-center justify-between">
          <ActionButton label="Reply" count={replies} color={X.blue}>
            <IconReply className="h-[1.15rem] w-[1.15rem]" />
          </ActionButton>
          <ActionButton label="Repost" count={reposts} color={X.repost}>
            <IconRepost className="h-[1.15rem] w-[1.15rem]" />
          </ActionButton>
          <ActionButton
            label="Like"
            count={likes}
            color={X.like}
            active={viewerLiked}
            onClick={onLike}
          >
            <IconHeart
              className="h-[1.15rem] w-[1.15rem]"
              filled={viewerLiked}
            />
          </ActionButton>
          <ActionButton label="Views" count={views} color={X.blue}>
            <IconViews className="h-[1.15rem] w-[1.15rem]" />
          </ActionButton>
          <ActionButton label="Share" color={X.blue}>
            <IconShare className="h-[1.15rem] w-[1.15rem]" />
          </ActionButton>
        </div>

        {ev.likedBy && ev.likedBy.length > 0 ? (
          <p className="mt-1.5 text-[13px]" style={{ color: X.muted }}>
            Liked by{" "}
            <span style={{ color: X.text }} className="font-medium">
              {ev.likedBy
                .slice(0, 2)
                .map((id) => id.charAt(0).toUpperCase() + id.slice(1))
                .join(", ")}
            </span>
            {ev.likedBy.length > 2
              ? ` and ${ev.likedBy.length - 2} others`
              : null}
          </p>
        ) : null}

        <span className="sr-only">{vibe.feelingLabel}</span>
      </div>
    </article>
  );
}

export function Confessionals() {
  const {
    feed,
    feedFilter,
    setFeedFilter,
    zone,
    liveDates,
    openCharacter,
    openEpisode,
    episodes,
    findCharacter,
    roomLabel,
  } = useWorld();

  const [viewerLikes, setViewerLikes] = useState<Set<string>>(() => new Set());
  const [sheetOpen, setSheetOpen] = useState(false);

  const filters = zone === "afterglow" ? FILTERS_AFTER : FILTERS_VILLA;
  const allowedIds = new Set(filters.map((f) => f.id));
  const activeFilter = allowedIds.has(feedFilter) ? feedFilter : "all";

  const filtered = useMemo(() => {
    return feed.filter((e) => {
      if (activeFilter === "all") {
        return zone === "afterglow" ? true : e.kind !== "life";
      }
      if (activeFilter === "dates" || activeFilter === "clash")
        return e.kind === "dates" || e.kind === "clash" || e.kind === "system";
      return e.kind === activeFilter;
    });
  }, [feed, activeFilter, zone]);

  /** Group replies under parents; orphan replies surface as roots */
  const threads = useMemo(() => {
    const byId = new Map(filtered.map((e) => [e.id, e]));
    const children = new Map<string, FeedEvent[]>();
    const roots: FeedEvent[] = [];

    for (const e of filtered) {
      if (e.replyTo && byId.has(e.replyTo)) {
        const list = children.get(e.replyTo) ?? [];
        list.push(e);
        children.set(e.replyTo, list);
      } else if (!e.replyTo) {
        roots.push(e);
      } else {
        // Parent filtered out, still show reply as standalone
        roots.push(e);
      }
    }

    // Preserve feed order for roots (filtered is newest-first)
    return roots.map((root) => ({
      root,
      replies: (children.get(root.id) ?? []).slice().reverse(),
    }));
  }, [filtered]);

  const toggleLike = (id: string) => {
    setViewerLikes((prev) => {
      const next = new Set(prev);
      const liked = next.has(id);
      if (liked) next.delete(id);
      else next.add(id);

      // Reflect viewer like in world feed counts
      const cur = feed.find((e) => e.id === id);
      if (cur) {
        const updated = liked
          ? {
              ...cur,
              likes: Math.max(0, (cur.likes ?? 0) - 1),
            }
          : applyCharacterLike(cur, "viewer");
        // applyCharacterLike skips if already liked by viewer id, force bump when adding
        const patched = liked
          ? updated
          : {
              ...cur,
              likedBy: [...(cur.likedBy ?? []).filter((x) => x !== "viewer"), "viewer"],
              likes: (cur.likes ?? cur.likedBy?.length ?? 0) + (cur.likedBy?.includes("viewer") ? 0 : 1),
            };
        patchWorld({
          feed: feed.map((e) => (e.id === id ? patched : e)),
        });
      }
      return next;
    });
  };

  return (
    <aside
      className={`flex h-full min-h-0 flex-col border-l max-[980px]:fixed max-[980px]:right-0 max-[980px]:bottom-0 max-[980px]:left-0 max-[980px]:z-30 max-[980px]:border-l-0 max-[980px]:border-t max-[980px]:shadow-[0_-16px_48px_rgba(0,0,0,0.45)] ${
        sheetOpen ? "max-[980px]:h-[72vh]" : "max-[980px]:h-[38vh]"
      }`}
      style={{
        background: "var(--bg)",
        borderColor: X.border,
        fontFamily: "var(--font-sans), system-ui, sans-serif",
      }}
    >
      <button
        type="button"
        className="hidden max-[980px]:flex w-full shrink-0 flex-col items-center gap-1.5 py-2 text-[11px] tracking-[0.12em] text-[var(--faint)] uppercase"
        onClick={() => setSheetOpen((v) => !v)}
        aria-expanded={sheetOpen}
      >
        <span className="h-1 w-10 rounded-full bg-[var(--line2)]" aria-hidden />
        {sheetOpen ? "Takes" : "Confessionals"}
      </button>
      {/* Live clash strip */}
      <div className="px-4 pt-3 pb-2" style={{ borderBottom: `1px solid ${X.border}` }}>
        <p
          className="mb-1 text-[13px] font-medium"
          style={{ color: X.muted }}
        >
          {zone === "afterglow" ? "Happening now" : "In a clash"}
        </p>
        {liveDates.length === 0 ? (
          <p className="text-[14px] leading-5" style={{ color: X.muted }}>
            Nobody is clashing right now. Check back when the Arena lights up.
          </p>
        ) : (
          liveDates.map((d) => {
            const a = findCharacter(d.a);
            const b = findCharacter(d.b);
            const epId = episodeIdForLiveDate(d, episodes);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  if (epId) openEpisode(epId);
                }}
                className="mb-2 w-full rounded-2xl px-3 py-2.5 text-left transition-colors"
                style={{ border: `1px solid ${X.border}` }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = X.hover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <div className="flex items-baseline gap-2 text-[14px]">
                  <span className="font-bold" style={{ color: X.text }}>
                    {a?.name} × {b?.name}
                  </span>
                  <span style={{ color: X.muted }}>{roomLabel(d.where)}</span>
                </div>
                <p className="mt-1 text-[14px] leading-5" style={{ color: X.text }}>
                  {d.latestLine}
                </p>
                <div
                  className="mt-2 h-1 max-w-[140px] overflow-hidden rounded-full"
                  style={{ background: "var(--panel2)" }}
                >
                  <i
                    className="block h-full rounded-full"
                    style={{
                      width: `${d.progress * 100}%`,
                      background: X.blue,
                    }}
                  />
                </div>
              </button>
            );
          })
        )}
      </div>

      <div
        className="sticky top-0 z-[1] backdrop-blur-md"
        style={{
          background: "color-mix(in srgb, var(--bg) 82%, transparent)",
          borderBottom: `1px solid ${X.border}`,
        }}
      >
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <h2
            className="font-display text-[18px] font-semibold tracking-[-0.03em]"
            style={{ color: X.text }}
          >
            Confessionals
          </h2>
        </div>
        <div
          className="flex"
          role="tablist"
          aria-label="Feed filter"
        >
          {filters.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFeedFilter(f.id)}
                className="relative flex-1 px-2 py-3.5 text-[15px] transition-colors"
                style={{
                  color: active ? X.text : X.muted,
                  fontWeight: active ? 700 : 500,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = X.hover;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                {f.label}
                {active ? (
                  <span
                    className="absolute right-1/2 bottom-0 h-1 w-14 translate-x-1/2 rounded-full"
                    style={{ background: X.blue }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {threads.length === 0 ? (
          <p className="p-4 text-[15px] leading-5" style={{ color: X.muted }}>
            Nothing in this filter yet. Switch tabs or wait for a new take.
          </p>
        ) : (
          threads.map(({ root, replies }) => {
            const parent = findCharacter(root.from);
            const parentHandle = parent
              ? `@${parent.ticker.toLowerCase()}`
              : undefined;

            return (
              <div
                key={root.id}
                style={{ borderBottom: `1px solid ${X.border}` }}
              >
                <TweetCard
                  ev={root}
                  viewerLiked={viewerLikes.has(root.id)}
                  onLike={() => toggleLike(root.id)}
                  onOpenCharacter={openCharacter}
                />
                {replies.map((reply, i) => (
                  <div key={reply.id} className="relative">
                    {/* Thread connector */}
                    <div
                      className="pointer-events-none absolute top-0 left-[33px] w-0.5"
                      style={{
                        bottom: i === replies.length - 1 ? "60%" : 0,
                        background: X.border,
                        marginTop: i === 0 ? -8 : 0,
                      }}
                      aria-hidden
                    />
                    <TweetCard
                      ev={reply}
                      isReply
                      parentHandle={parentHandle}
                      viewerLiked={viewerLikes.has(reply.id)}
                      onLike={() => toggleLike(reply.id)}
                      onOpenCharacter={openCharacter}
                    />
                  </div>
                ))}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
