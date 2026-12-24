"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function formatCoinPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return "$0.00";
  if (price >= 1) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(3)}`;
  if (price >= 0.0001) return `$${price.toFixed(6).replace(/0+$/, "")}`;
  if (price >= 0.000001) return `$${price.toFixed(8).replace(/0+$/, "")}`;
  return `$${price.toFixed(10).replace(/0+$/, "")}`;
}

function buildPath(points: number[], width: number, height: number, pad = 3) {
  if (points.length < 2) return { line: "", area: "" };
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const coords = points.map((v, i) => {
    const x = pad + (i / (points.length - 1)) * innerW;
    const y = pad + (1 - (v - min) / span) * innerH;
    return [x, y] as const;
  });

  const line = coords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const last = coords[coords.length - 1];
  const first = coords[0];
  const area = `${line} L${last[0].toFixed(1)},${height} L${first[0].toFixed(1)},${height} Z`;
  return { line, area };
}

export function Sparkline({
  points,
  positive,
  width = 96,
  height = 30,
  idSuffix = "spark",
  className,
}: {
  points: number[];
  positive: boolean;
  width?: number;
  height?: number;
  idSuffix?: string;
  className?: string;
}) {
  const stroke = positive ? "#34d399" : "#ff5a5a";
  const { line, area } = buildPath(points, width, height);
  const gradId = `spark-grad-${idSuffix}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0 overflow-visible", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area ? <path d={area} fill={`url(#${gradId})`} /> : null}
      {line ? (
        <>
          <path
            d={line}
            fill="none"
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.28}
          />
          <path
            d={line}
            fill="none"
            stroke={stroke}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : null}
    </svg>
  );
}

function MiniChartIcon({ active }: { active?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      className={cn(
        "shrink-0 transition-colors",
        active ? "text-[#34d399]" : "text-[var(--faint)] group-hover:text-[var(--text)]",
      )}
      aria-hidden
    >
      <path
        d="M2 12.5V3.5M2 12.5H14M4.5 9.5L7 6.5L9.5 8.5L13 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type SparklinePillProps = {
  id: string;
  name: string;
  ticker: string;
  price: number;
  changePct: number;
  points: number[];
  avatar: ReactNode;
  density?: "card" | "spotlight" | "modal" | "hero" | "feed";
  expandable?: boolean;
  className?: string;
};

export function SparklinePill({
  id,
  name,
  ticker,
  price,
  changePct,
  points,
  avatar,
  density = "card",
  expandable = false,
  className,
}: SparklinePillProps) {
  const [expanded, setExpanded] = useState(false);
  const positive = changePct >= 0;
  const sparkW =
    density === "modal"
      ? 132
      : density === "spotlight"
        ? 112
        : density === "hero"
          ? 84
          : density === "feed"
            ? 64
            : 82;
  const sparkH = density === "modal" ? 34 : density === "feed" ? 24 : 28;

  const row = (
    <div
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-[14px] border border-[rgba(255,255,255,0.09)] bg-[#0b0b12]/95 px-3 transition-colors hover:border-[rgba(65,88,255,0.42)]",
        density === "card"
          ? "h-[56px]"
          : density === "hero"
            ? "h-[54px]"
            : density === "feed"
              ? "h-[54px] gap-2 px-2.5"
              : "h-[64px] px-3.5",
        className,
      )}
    >
      <div className="shrink-0">{avatar}</div>
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-baseline gap-1.5 truncate">
          <span className="truncate text-[13px] font-semibold tracking-[-0.015em] text-[var(--text)]">
            {name}
          </span>
          <span className="shrink-0 text-[10.5px] font-medium text-[var(--faint)] uppercase">
            {ticker}
          </span>
        </div>
        <div className="mt-0.5 flex items-baseline gap-1.5 text-[11.5px] tabular-nums">
          <span className="font-medium text-[var(--dim)]">
            {formatCoinPrice(price)}
          </span>
          <span
            className={cn(
              "font-semibold",
              positive ? "text-[#34d399]" : "text-[#ff5a5a]",
            )}
          >
            {positive ? "+" : ""}
            {changePct.toFixed(2)}%
          </span>
        </div>
      </div>

      <Sparkline
        points={points}
        positive={positive}
        width={sparkW}
        height={sparkH}
        idSuffix={`${id}-${density}`}
      />

      {expandable ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-[var(--line)] bg-white/[0.03] transition-colors hover:border-[rgba(65,88,255,0.45)] hover:bg-white/[0.07]"
          aria-label={expanded ? "Collapse chart" : "Expand chart"}
          aria-expanded={expanded}
          title={expanded ? "Hide chart" : "Expand chart"}
        >
          <MiniChartIcon active={expanded} />
        </button>
      ) : (
        <span className="pl-0.5" title="24h mock chart">
          <MiniChartIcon />
        </span>
      )}
    </div>
  );

  if (!expandable) return row;

  return (
    <div className="w-full">
      {row}
      {expanded ? (
        <div className="mt-2 rounded-[14px] border border-[rgba(255,255,255,0.08)] bg-[#07070d] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--faint)]">
            <span>24h mock tape · ${ticker}</span>
            <span className={positive ? "text-[#34d399]" : "text-[#ff5a5a]"}>
              {formatCoinPrice(price)} ({positive ? "+" : ""}
              {changePct.toFixed(2)}%)
            </span>
          </div>
          <Sparkline
            points={points}
            positive={positive}
            width={340}
            height={110}
            idSuffix={`${id}-expanded`}
            className="h-[110px] w-full"
          />
        </div>
      ) : null}
    </div>
  );
}
