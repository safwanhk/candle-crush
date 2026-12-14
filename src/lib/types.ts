/** Built-in cast ids plus admin-created legends */
export type CharacterId = string;

export type RelationshipStatus =
  | "single"
  | "talking"
  | "dating"
  | "taken"
  | "on_date"
  | "left_together"
  | "ex";

export type Mood =
  | "euphoric"
  | "pumped"
  | "chill"
  | "volatile"
  | "rekt"
  | "copium";

export type VillaRoom =
  | "candle-deck"
  | "wick-cafe"
  | "pump-arcade"
  | "observatory"
  | "server-closet"
  | "dance-rug"
  | "library"
  | "park-bench"
  | "commons";

export type VillaZone = "villa" | "afterglow" | "open-floor";

export type FeedKind =
  | "talk"
  | "dates"
  | "clash"
  | "couples"
  | "thoughts"
  | "life"
  | "system";

export type ClashKind =
  | "rivalry"
  | "alliance"
  | "competition"
  | "confrontation"
  | "season"
  | "special";

export interface MarketSnap {
  /** MOCK ONLY — fictional entertainment numbers, not advice */
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  volatility: number;
}

export interface Character {
  id: CharacterId;
  name: string;
  ticker: string;
  gen: number;
  ageLine: string;
  tagline: string;
  about: string;
  lookingFor: string;
  prompts: { q: string; a: string }[];
  into: string[];
  dealbreakers: string[];
  perfectDate: string;
  status: RelationshipStatus;
  color: string;
  accent: string;
  room: VillaRoom;
  x: number;
  y: number;
  madeBy: string;
  zone: VillaZone;
  /** Identity system */
  archetype?: string;
  personality?: string;
  storyline?: string;
}

export interface RelationEdge {
  a: CharacterId;
  b: CharacterId;
  status: RelationshipStatus;
  dates: number;
  score?: number;
  quoteA?: string;
  quoteB?: string;
  leftAt?: string;
}

export interface FeedEvent {
  id: string;
  kind: FeedKind;
  from: CharacterId;
  to?: CharacterId;
  text: string;
  at: string;
  where?: string;
  /** Parent post id when this is a reply */
  replyTo?: string;
  /** Character ids who liked this post */
  likedBy?: CharacterId[];
  likes?: number;
  replies?: number;
  reposts?: number;
  views?: number;
}

export interface LiveClash {
  id: string;
  a: CharacterId;
  b: CharacterId;
  where: VillaRoom;
  progress: number;
  latestLine: string;
  speaker: CharacterId;
  kind?: ClashKind;
  status?: "live" | "upcoming" | "ended";
}

/** @deprecated prefer LiveClash — kept for WorldState field name liveDates */
export type LiveDate = LiveClash;

export interface ClashEpisode {
  id: string;
  a: CharacterId;
  b: CharacterId;
  where: VillaRoom;
  title: string;
  kind?: ClashKind;
  rivalry?: string;
  reason?: string;
  narrative?: string;
  lines: { who: CharacterId; text: string }[];
  verdictA: { score: number; text: string; again: boolean };
  verdictB: { score: number; text: string; again: boolean };
}

/** @deprecated prefer ClashEpisode */
export type DateEpisode = ClashEpisode;

export interface NewsItem {
  id: string;
  headline: string;
  blurb: string;
  at: string;
  tag: "BREAKING" | "RUMOR" | "OFFICIAL";
}

export interface PollItem {
  id: string;
  question: string;
  options: { id: string; label: string; votes: number }[];
  closesAt: string;
}

export interface EventItem {
  id: string;
  title: string;
  when: string;
  where: string;
  blurb: string;
}

export interface WorldSnapshot {
  residents: number;
  dates: number;
  couples: number;
  movedIn: number;
  onDate: number;
  zone: VillaZone;
}
