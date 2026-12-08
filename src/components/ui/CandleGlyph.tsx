/** Mood as a candlestick: green/red body, wick length = intensity. */

export type CandleDirection = "up" | "down";

const INTENSITY: Record<string, number> = {
  euphoric: 1,
  pumped: 0.85,
  chill: 0.35,
  volatile: 0.7,
  rekt: 1,
  copium: 0.55,
  Angry: 0.95,
  Hyped: 0.9,
  Chill: 0.35,
  Flat: 0.25,
};

export function candleFromChange(change24h: number): {
  direction: CandleDirection;
  intensity: number;
} {
  const direction: CandleDirection = change24h >= 0 ? "up" : "down";
  const intensity = Math.min(1, Math.max(0.25, Math.abs(change24h) / 10));
  return { direction, intensity };
}

export function candleFromLabel(label: string, change24h?: number): {
  direction: CandleDirection;
  intensity: number;
} {
  if (typeof change24h === "number") return candleFromChange(change24h);
  const down =
    /rekt|angry|copium|red|down|mild red/i.test(label) ||
    label === "volatile";
  return {
    direction: down ? "down" : "up",
    intensity: INTENSITY[label] ?? 0.5,
  };
}

export function CandleGlyph({
  direction,
  intensity = 0.6,
  size = 16,
  title,
}: {
  direction: CandleDirection;
  intensity?: number;
  size?: number;
  title?: string;
}) {
  const fill = direction === "up" ? "var(--candle-up)" : "var(--candle-down)";
  const wick = Math.max(2, Math.round(size * 0.2 * (0.4 + intensity)));
  const bodyH = Math.max(6, Math.round(size * (0.35 + intensity * 0.4)));
  const w = Math.max(8, Math.round(size * 0.45));
  const totalH = wick * 2 + bodyH;
  const cx = size / 2;

  return (
    <svg
      width={size}
      height={Math.max(size, totalH)}
      viewBox={`0 0 ${size} ${Math.max(size, totalH)}`}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <line
        x1={cx}
        y1={0}
        x2={cx}
        y2={wick}
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect
        x={(size - w) / 2}
        y={wick}
        width={w}
        height={bodyH}
        rx="1"
        fill={fill}
        stroke="var(--ink)"
        strokeWidth="1.25"
      />
      <line
        x1={cx}
        y1={wick + bodyH}
        x2={cx}
        y2={wick + bodyH + wick}
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
