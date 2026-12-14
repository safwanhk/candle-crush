import { z } from "zod";

const relationshipStatus = z.enum([
  "single",
  "talking",
  "dating",
  "taken",
  "on_date",
  "left_together",
  "ex",
]);

const villaRoom = z.enum([
  "candle-deck",
  "wick-cafe",
  "pump-arcade",
  "observatory",
  "server-closet",
  "dance-rug",
  "library",
  "park-bench",
  "commons",
]);

const villaZone = z.enum(["villa", "afterglow", "open-floor"]);

const feedKind = z.enum([
  "talk",
  "dates",
  "clash",
  "couples",
  "thoughts",
  "life",
  "system",
]);

const clashKind = z
  .enum([
    "rivalry",
    "alliance",
    "competition",
    "confrontation",
    "season",
    "special",
  ])
  .optional();

const characterSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  ticker: z.string(),
  gen: z.number(),
  ageLine: z.string(),
  tagline: z.string(),
  about: z.string(),
  lookingFor: z.string(),
  prompts: z.array(z.object({ q: z.string(), a: z.string() })),
  into: z.array(z.string()),
  dealbreakers: z.array(z.string()),
  perfectDate: z.string(),
  status: relationshipStatus,
  color: z.string(),
  accent: z.string(),
  room: villaRoom,
  x: z.number(),
  y: z.number(),
  madeBy: z.string(),
  zone: villaZone,
  archetype: z.string().optional(),
  personality: z.string().optional(),
  storyline: z.string().optional(),
});

const relationEdgeSchema = z.object({
  a: z.string(),
  b: z.string(),
  status: relationshipStatus,
  dates: z.number(),
  score: z.number().optional(),
  quoteA: z.string().optional(),
  quoteB: z.string().optional(),
  leftAt: z.string().optional(),
});

const feedEventSchema = z.object({
  id: z.string(),
  kind: feedKind,
  from: z.string(),
  to: z.string().optional(),
  text: z.string(),
  at: z.string(),
  where: z.string().optional(),
  replyTo: z.string().optional(),
  likedBy: z.array(z.string()).optional(),
  likes: z.number().optional(),
  replies: z.number().optional(),
  reposts: z.number().optional(),
  views: z.number().optional(),
});

const liveDateSchema = z.object({
  id: z.string(),
  a: z.string(),
  b: z.string(),
  where: villaRoom,
  progress: z.number(),
  latestLine: z.string(),
  speaker: z.string(),
  kind: clashKind,
  status: z.enum(["live", "upcoming", "ended"]).optional(),
});

const dateEpisodeSchema = z.object({
  id: z.string(),
  a: z.string(),
  b: z.string(),
  where: villaRoom,
  title: z.string(),
  kind: clashKind,
  rivalry: z.string().optional(),
  reason: z.string().optional(),
  narrative: z.string().optional(),
  lines: z.array(z.object({ who: z.string(), text: z.string() })),
  verdictA: z.object({
    score: z.number(),
    text: z.string(),
    again: z.boolean(),
  }),
  verdictB: z.object({
    score: z.number(),
    text: z.string(),
    again: z.boolean(),
  }),
});

const newsItemSchema = z.object({
  id: z.string(),
  headline: z.string(),
  blurb: z.string(),
  at: z.string(),
  tag: z.enum(["BREAKING", "RUMOR", "OFFICIAL"]),
});

const pollItemSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(
    z.object({ id: z.string(), label: z.string(), votes: z.number() }),
  ),
  closesAt: z.string(),
});

const eventItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  when: z.string(),
  where: z.string(),
  blurb: z.string(),
});

const roomDefSchema = z.object({
  id: villaRoom,
  label: z.string(),
  color: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  zones: z.array(villaZone).default(["villa"]),
});

const siteCopySchema = z.object({
  siteName: z.string(),
  tagline: z.string(),
  disclaimer: z.string(),
  mockBadge: z.string(),
  navVilla: z.string(),
  navBuilding: z.string().default("Building"),
  navCharacters: z.string(),
  navCouples: z.string(),
  navDates: z.string(),
  navClash: z.string().default("Coin Clash"),
  navRules: z.string(),
  navEnter: z.string(),
  navNews: z.string(),
  navCommunity: z.string(),
  heroVilla: z.string(),
  heroAfterglow: z.string(),
  heroOpenFloor: z.string(),
  emptyOpenFloor: z.string(),
  emptyAfterglow: z.string(),
  enterTitle: z.string(),
  enterBlurb: z.string(),
  enterPrompt: z.string(),
  enterPromptHint: z.string(),
  enterSuccessTitle: z.string(),
  enterSuccessBody: z.string(),
});

export const worldStateSchema = z.object({
  version: z.literal(1),
  site: siteCopySchema,
  stats: z.object({
    residents: z.number(),
    dates: z.number(),
    couples: z.number(),
    movedIn: z.number(),
  }),
  feedDrip: z.boolean(),
  characters: z.array(characterSchema),
  couples: z.array(relationEdgeSchema),
  liveDates: z.array(liveDateSchema),
  episodes: z.array(dateEpisodeSchema),
  feed: z.array(feedEventSchema),
  news: z.array(newsItemSchema),
  polls: z.array(pollItemSchema),
  events: z.array(eventItemSchema),
  rooms: z.array(roomDefSchema),
  rules: z.array(
    z.object({ id: z.string(), title: z.string(), body: z.string() }),
  ),
  building: z.object({
    floor2Label: z.string(),
    floor0Label: z.string(),
    floor1Label: z.string(),
    floor3Label: z.string(),
    showCity: z.boolean(),
    showSnow: z.boolean(),
    showCar: z.boolean(),
    showStreetLamps: z.boolean(),
  }),
});

export type ParsedWorldState = z.infer<typeof worldStateSchema>;

export function parseWorldState(raw: unknown): ParsedWorldState | null {
  const result = worldStateSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Clamp numerics that commonly drift from admin edits */
export function sanitizeWorldNumerics<T extends ParsedWorldState>(state: T): T {
  return {
    ...state,
    characters: state.characters.map((c) => ({
      ...c,
      x: clamp01(c.x),
      y: clamp01(c.y),
      gen: Math.max(0, Math.round(c.gen)),
    })),
    liveDates: state.liveDates.map((d) => ({
      ...d,
      progress: clamp01(d.progress),
    })),
    couples: state.couples.map((edge) => ({
      ...edge,
      dates: Math.max(0, Math.round(edge.dates)),
      score:
        edge.score == null
          ? undefined
          : Math.min(10, Math.max(0, Math.round(edge.score))),
    })),
    episodes: state.episodes.map((ep) => ({
      ...ep,
      verdictA: {
        ...ep.verdictA,
        score: Math.min(10, Math.max(0, Math.round(ep.verdictA.score))),
      },
      verdictB: {
        ...ep.verdictB,
        score: Math.min(10, Math.max(0, Math.round(ep.verdictB.score))),
      },
    })),
    stats: {
      residents: Math.max(0, Math.round(state.stats.residents)),
      dates: Math.max(0, Math.round(state.stats.dates)),
      couples: Math.max(0, Math.round(state.stats.couples)),
      movedIn: Math.max(0, Math.round(state.stats.movedIn)),
    },
  };
}

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

/** Remove orphan references after character deletion */
export function purgeCharacterRefs<T extends ParsedWorldState>(
  state: T,
  id: string,
): T {
  return {
    ...state,
    couples: state.couples.filter((e) => e.a !== id && e.b !== id),
    liveDates: state.liveDates.filter((d) => d.a !== id && d.b !== id),
    episodes: state.episodes.filter((e) => e.a !== id && e.b !== id),
    feed: state.feed.filter((f) => f.from !== id && f.to !== id),
  };
}

export function deriveStatsFromWorld(state: {
  characters: { id: string }[];
  couples: { status: string }[];
  episodes: unknown[];
  stats: { dates: number };
}) {
  const coupleCount = state.couples.filter((c) =>
    ["taken", "dating", "left_together"].includes(c.status),
  ).length;
  return {
    residents: state.characters.length,
    couples: coupleCount,
    movedIn: state.characters.length,
    dates: Math.max(state.stats.dates, state.episodes.length),
  };
}
