/**
 * Deterministic personality engine.
 * Maps market snapshots → fictional entertainment states.
 * NEVER trading advice. NEVER matchmaking input.
 */
import type { CharacterId, MarketSnap, Mood } from "@/lib/types";

export type BehaviorLabel =
  | "Confident"
  | "Excited"
  | "Dramatic"
  | "Disappointed"
  | "Angry"
  | "Unpredictable"
  | "Chaotic"
  | "Quiet"
  | "Disconnected"
  | "Energetic"
  | "Attention-seeking"
  | "Calm"
  | "Comfortable";

/** On-screen feeling driven by the coin chart */
export type ChartFeeling =
  | "ecstatic"
  | "hyped"
  | "chill"
  | "nervous"
  | "salty"
  | "angry";

export interface FeelingMeta {
  feeling: ChartFeeling;
  emoji: string;
  label: string;
  color: string;
  tone: string;
}

export interface PersonalityReading {
  mood: Mood;
  feeling: ChartFeeling;
  emoji: string;
  feelingLabel: string;
  feelingColor: string;
  behavior: BehaviorLabel;
  intensity: number; // 0–100
  drivers: string[];
  blurb: string;
  /** Short in-character line for chat / bubbles */
  line: string;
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

/** Coin down → angry / salty. Coin up → hyped / ecstatic. */
export function feelingFromMarket(snap: MarketSnap): ChartFeeling {
  if (snap.change24h <= -8) return "angry";
  if (snap.change24h <= -3) return "angry";
  if (snap.change24h < -0.5) return "salty";
  if (snap.change24h >= 8) return "ecstatic";
  if (snap.change24h >= 2) return "hyped";
  if (snap.volatility >= VOL_HIGH) return "nervous";
  return "chill";
}

export const FEELING_META: Record<ChartFeeling, FeelingMeta> = {
  ecstatic: {
    feeling: "ecstatic",
    emoji: "🤩",
    label: "ecstatic",
    color: "#6ed9a0",
    tone: "celebrating greens",
  },
  hyped: {
    feeling: "hyped",
    emoji: "😎",
    label: "hyped",
    color: "#7ec8e3",
    tone: "riding the uptick",
  },
  chill: {
    feeling: "chill",
    emoji: "😌",
    label: "chill",
    color: "#c9c0b4",
    tone: "flat tape, soft vibes",
  },
  nervous: {
    feeling: "nervous",
    emoji: "😬",
    label: "nervous",
    color: "#f0b45a",
    tone: "volatility spike",
  },
  salty: {
    feeling: "salty",
    emoji: "😒",
    label: "salty",
    color: "#e8a07a",
    tone: "mild red day",
  },
  angry: {
    feeling: "angry",
    emoji: "😡",
    label: "angry",
    color: "#ff5c39",
    tone: "coin chart in the red",
  },
};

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
    characterId?: CharacterId;
    characterName?: string;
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
    const meta = FEELING_META.chill;
    return {
      mood: "chill",
      feeling: "chill",
      emoji: meta.emoji,
      feelingLabel: meta.label,
      feelingColor: meta.color,
      behavior: "Disconnected",
      intensity: 20,
      drivers: ["No market snapshot available"],
      blurb: "Signal lost, character is improvising off-camera.",
      line: "No tape. No mood. Just vibes pending.",
      asOf,
      source,
      stale: true,
    };
  }

  const drivers: string[] = [];
  const mood = moodFromMarket(snap);
  const feeling = feelingFromMarket(snap);
  const meta = FEELING_META[feeling];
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
    behavior = "Angry";
    intensity = 92;
    drivers.push(`Sharp drop (${fmtPct(snap.change24h)})`);
  } else if (snap.change24h <= -3) {
    behavior = "Angry";
    intensity = 78;
    drivers.push(`Down day (${fmtPct(snap.change24h)})`);
  } else if (snap.change24h < -0.5) {
    behavior = "Disappointed";
    intensity = 58;
    drivers.push(`Soft red (${fmtPct(snap.change24h)})`);
  }

  if (snap.volatility >= VOL_HIGH && feeling !== "angry") {
    behavior = snap.change24h < 0 ? "Unpredictable" : "Chaotic";
    intensity = Math.max(intensity, 78);
    drivers.push(`High volatility (${snap.volatility.toFixed(2)})`);
  }

  if (snap.volume24h >= VOLUME_HIGH * 1.5 && feeling !== "angry") {
    behavior = "Attention-seeking";
    intensity = Math.max(intensity, 82);
    drivers.push("Sudden volume surge");
  } else if (snap.volume24h >= VOLUME_HIGH && feeling !== "angry") {
    if (behavior === "Calm") behavior = "Energetic";
    intensity = Math.max(intensity, 62);
    drivers.push("Elevated volume");
  } else if (snap.volume24h < VOLUME_HIGH * 0.25 && feeling === "chill") {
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

  const name = opts?.characterName ?? snap.symbol;
  const id = opts?.characterId ?? snap.symbol.toLowerCase();
  const blurb = personalityBlurb(behavior, snap.symbol, feeling);
  const line = pickMoodLine(id, name, feeling, snap.change24h);

  return {
    mood,
    feeling,
    emoji: meta.emoji,
    feelingLabel: meta.label,
    feelingColor: meta.color,
    behavior,
    intensity,
    drivers,
    blurb,
    line,
    asOf,
    source,
    stale,
  };
}

function personalityBlurb(
  behavior: BehaviorLabel,
  symbol: string,
  feeling: ChartFeeling,
): string {
  if (feeling === "angry") {
    return `${symbol} chart is bleeding, ${symbol} is furious in the villa.`;
  }
  switch (behavior) {
    case "Excited":
      return `${symbol} is spinning victory laps in the hallway.`;
    case "Confident":
      return `${symbol} walked in like the episode already cut to them.`;
    case "Dramatic":
      return `${symbol} slammed a confessional door and left it ajar.`;
    case "Disappointed":
      return `${symbol} is narrating the day in minor key.`;
    case "Angry":
      return `${symbol} is red-candle raging through the lounge.`;
    case "Unpredictable":
      return `${symbol} keeps changing the channel mid-sentence.`;
    case "Chaotic":
      return `${symbol} turned the Villa into a live remix.`;
    case "Quiet":
      return `${symbol} is watching from the back of the lobby.`;
    case "Disconnected":
      return `${symbol} missed call time, lore pending.`;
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

/** In-character confessional / bubble lines from chart feeling */
export function pickMoodLine(
  characterId: string,
  name: string,
  feeling: ChartFeeling,
  change24h = 0,
): string {
  const pct = `${change24h >= 0 ? "+" : ""}${change24h.toFixed(1)}%`;
  const pool = MOOD_LINES[feeling];
  const personal = PERSONAL_MOOD_LINES[characterId]?.[feeling] ?? [];
  const lines = [...personal, ...pool];
  const h = hashId(`${characterId}:${feeling}:${Math.round(change24h * 10)}`);
  return lines[h % lines.length]
    .replaceAll("{name}", name)
    .replaceAll("{pct}", pct);
}

const MOOD_LINES: Record<ChartFeeling, string[]> = {
  ecstatic: [
    "GREEN CANDLE ENERGY. Do not talk to me unless you're celebrating.",
    "{pct} and I am legally required to flex.",
    "The chart said yes. I said louder.",
  ],
  hyped: [
    "Feeling myself. Chart agrees. Next.",
    "{pct} today, soft launch my confidence.",
    "Uptick mood: snacks, swagger, zero apologies.",
  ],
  chill: [
    "Flat tape, flat vibes. I'm just vibing in the hallway.",
    "No plot twist yet. Pour the tea.",
    "Stable candle. Stable me. Weirdly peaceful.",
  ],
  nervous: [
    "Volatility is doing cardio in my chest.",
    "Chart's shaking. I'm shaking. We match.",
    "Someone hold the aux before I spiral.",
  ],
  salty: [
    "Mild red and somehow personal.",
    "{pct}. Don't @ me with optimism.",
    "I'm not mad. I'm documenting the disrespect.",
  ],
  angry: [
    "I am NOT okay. The chart is bullying me. 😡",
    "{pct}?! Who authorized this red candle chaos?!",
    "Angry mode unlocked. Soft feelings cancelled.",
    "If one more person says 'it's healthy' I will flip a table.",
    "Confessional voice: I am furious and photogenic about it.",
  ],
};

const PERSONAL_MOOD_LINES: Partial<
  Record<string, Partial<Record<ChartFeeling, string[]>>>
> = {
  pepe: {
    angry: [
      "This red candle is mid. I am mid-furious. Rare rage only. 😡",
      "{pct} on PEPE and you want me to smile? Absolutely not.",
      "Wick Café better have strong foam, my chart is a war crime.",
    ],
    hyped: ["Rare greens. Rare smirk. Do not ruin it."],
    salty: ["Soft red. Soft rage. Still not talking soft."],
  },
  doge: {
    angry: [
      "Such red. Very angry. Wow. 😡",
      "{pct} is not fetch. I refuse this timeline.",
    ],
    ecstatic: ["Such moon. Very wow. I am a golden retriever of gains."],
  },
  wojak: {
    angry: [
      "The library cannot contain this {pct} grief-rage. 😡",
      "I wrote a poem about the dump. It was all caps.",
    ],
    salty: ["Quietly furious in the stacks. Caption later."],
  },
  floki: {
    angry: [
      "My saga just took a red chapter. I am NOT sailing calm. 😡",
      "{pct}. The horizon owes me an apology.",
    ],
  },
  bonk: {
    angry: [
      "I will bonk the chart. Respectfully. Violently. 😡",
      "{pct}?! Bonk first, cope later.",
    ],
    ecstatic: ["BONK the ceiling. Chart said chaos yes."],
  },
  mog: {
    angry: [
      "Aura only. Angry aura. Do not smile at me. 😡",
      "{pct} and still cooler than your cope, somehow furious.",
    ],
  },
  shib: {
    angry: [
      "Pack mood: protective and pissed. {pct} hurts. 😡",
      "Army energy but the candle is a rival.",
    ],
  },
  spx: {
    angry: [
      "Conviction does not mean I enjoy {pct}. I am loud-mad. 😡",
      "Manifesto addendum: red candles are personal.",
    ],
    ecstatic: ["Belief paid rent today. {pct}. Wonder unlocked."],
  },
  popcat: {
    angry: ["Pop. That meant NO. Chart ruined the bit. 😡"],
    hyped: ["Pop pop, greens. Keep up."],
  },
  brett: {
    angry: [
      "Based take: this dump is rude and I am roasting it live. 😡",
    ],
  },
  pistacio: {
    angry: [
      "Awkward-furious. Aux off. Chart on thin ice. 😡",
    ],
  },
  andy: {
    angry: ["Took the group photo without me and dumped {pct}? Rude. 😡"],
  },
  neiro: {
    angry: [
      "Tiny wins cancelled. Medium rage active. {pct}. 😡",
    ],
  },
};

export function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function fmtPct(n: number) {
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
}
