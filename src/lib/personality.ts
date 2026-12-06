/**
 * Deterministic personality engine.
 * Maps market snapshots → fictional entertainment states.
 * NEVER trading advice. NEVER matchmaking input.
 */
import type { MarketSnap, Mood } from "@/lib/types";

export type BehaviorLabel =
  | "Confident"
  | "Excited"
  | "Dramatic"
  | "Disappointed"
  | "Unpredictable"
  | "Chaotic"
  | "Quiet"
  | "Disconnected"
  | "Energetic"
  | "Attention-seeking"
  | "Calm"
  | "Comfortable";

export interface PersonalityReading {
  mood: Mood;
  behavior: BehaviorLabel;
  intensity: number; // 0–100
  drivers: string[];
  blurb: string;
  /** ISO timestamp of the snapshot used */
  asOf: string;
  source: "mock" | "live";
  stale: boolean;
}

const VOLUME_HIGH = 250_000_000;
const VOL_HIGH = 0.65;
const STABLE_VOL = 0.4;
const STABLE_CHANGE = 1.5;

export function moodFromMarket(snap: MarketSnap): Mood {
  if (snap.change24h >= 8) return "euphoric";
  if (snap.change24h >= 2) return "pumped";
  if (snap.change24h <= -8) return "rekt";
  if (snap.change24h <= -3) return "copium";
  if (snap.volatility >= VOL_HIGH) return "volatile";
  return "chill";
}

export const MOOD_LABEL: Record<Mood, string> = {
  euphoric: "euphoric",
  pumped: "pumped",
  chill: "chill",
  volatile: "volatile",
  rekt: "rekt",
  copium: "copium",
};

export function readPersonality(
  snap: MarketSnap | undefined,
  opts?: {
    asOf?: string;
    source?: "mock" | "live";
    maxAgeMs?: number;
    /** Pass Date.now() from the client when checking freshness */
    now?: number;
  },
): PersonalityReading {
  const asOf = opts?.asOf ?? "1970-01-01T00:00:00.000Z";
  const source = opts?.source ?? "mock";
  const maxAgeMs = opts?.maxAgeMs ?? 1000 * 60 * 60 * 6;
  const asOfMs = new Date(asOf).getTime();
  const stale =
    opts?.now == null
      ? source !== "mock"
      : !Number.isFinite(asOfMs) || opts.now - asOfMs > maxAgeMs;

  if (!snap) {
    return {
      mood: "chill",
      behavior: "Disconnected",
      intensity: 20,
      drivers: ["No market snapshot available"],
      blurb: "Signal lost — character is improvising off-camera.",
      asOf,
      source,
      stale: true,
    };
  }

  const drivers: string[] = [];
  const mood = moodFromMarket(snap);
  let behavior: BehaviorLabel = "Calm";
  let intensity = 40;

  if (snap.change24h >= 8) {
    behavior = "Excited";
    intensity = 88;
    drivers.push(`Strong upward move (${fmtPct(snap.change24h)})`);
  } else if (snap.change24h >= 2) {
    behavior = "Confident";
    intensity = 70;
    drivers.push(`Upward drift (${fmtPct(snap.change24h)})`);
  } else if (snap.change24h <= -8) {
    behavior = "Dramatic";
    intensity = 86;
    drivers.push(`Sharp drop (${fmtPct(snap.change24h)})`);
  } else if (snap.change24h <= -3) {
    behavior = "Disappointed";
    intensity = 68;
    drivers.push(`Down day (${fmtPct(snap.change24h)})`);
  }

  if (snap.volatility >= VOL_HIGH) {
    behavior = snap.change24h < 0 ? "Unpredictable" : "Chaotic";
    intensity = Math.max(intensity, 78);
    drivers.push(`High volatility (${snap.volatility.toFixed(2)})`);
  }

  if (snap.volume24h >= VOLUME_HIGH * 1.5) {
    behavior = "Attention-seeking";
    intensity = Math.max(intensity, 82);
    drivers.push("Sudden volume surge");
  } else if (snap.volume24h >= VOLUME_HIGH) {
    if (behavior === "Calm") behavior = "Energetic";
    intensity = Math.max(intensity, 62);
    drivers.push("Elevated volume");
  } else if (snap.volume24h < VOLUME_HIGH * 0.25) {
    behavior = "Quiet";
    intensity = Math.min(intensity, 35);
    drivers.push("Low activity");
  }

  if (
    Math.abs(snap.change24h) < STABLE_CHANGE &&
    snap.volatility < STABLE_VOL &&
    snap.volume24h < VOLUME_HIGH
  ) {
    behavior = "Comfortable";
    intensity = 45;
    drivers.push("Extended stability");
  }

  if (drivers.length === 0) drivers.push("Baseline mock tape");

  const blurb = personalityBlurb(behavior, snap.symbol);

  return {
    mood,
    behavior,
    intensity,
    drivers,
    blurb,
    asOf,
    source,
    stale,
  };
}

function personalityBlurb(behavior: BehaviorLabel, symbol: string): string {
  switch (behavior) {
    case "Excited":
      return `${symbol} is spinning victory laps in the hallway.`;
    case "Confident":
      return `${symbol} walked in like the episode already cut to them.`;
    case "Dramatic":
      return `${symbol} slammed a confessional door and left it ajar.`;
    case "Disappointed":
      return `${symbol} is narrating the day in minor key.`;
    case "Unpredictable":
      return `${symbol} keeps changing the channel mid-sentence.`;
    case "Chaotic":
      return `${symbol} turned the Villa into a live remix.`;
    case "Quiet":
      return `${symbol} is watching from the back of the lobby.`;
    case "Disconnected":
      return `${symbol} missed call time — lore pending.`;
    case "Energetic":
      return `${symbol} is collecting audiences like stickers.`;
    case "Attention-seeking":
      return `${symbol} just pulled the fire alarm of vibes.`;
    case "Calm":
      return `${symbol} is holding steady eye contact with destiny.`;
    case "Comfortable":
      return `${symbol} poured tea and refused the plot twist.`;
  }
}

function fmtPct(n: number) {
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
}
