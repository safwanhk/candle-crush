/**
 * Everything on the home page that can be edited from /admin.
 * The published copy lives in content/home.json; these are the originals.
 */
import { z } from "zod";

const text = (max: number) => z.string().trim().min(1, "Can't be empty").max(max);

/** A page on this site, a place on this page, or a full https address. */
const href = z
  .string()
  .trim()
  .max(300)
  .regex(
    /^(#[\w-]+|\/(?![/\\])[^\s\\]*|https:\/\/[^\s]+)$/,
    "Use /page, #section or https://…",
  );

const link = z.object({ label: text(40), href });

export const SECTION_IDS = [
  "tour",
  "cast",
  "stage",
  "clash",
  "seasons",
  "enter",
] as const;
export type HomeSectionId = (typeof SECTION_IDS)[number];

const floor = z.object({ name: text(40), title: text(60), body: text(220) });

export const homeContentSchema = z.object({
  look: z.enum(["night", "dusk", "aurora"]),
  notice: z.object({
    on: z.boolean(),
    text: z.string().trim().max(120),
    href: z.union([z.literal(""), href]),
  }),
  hero: z.object({
    title: text(12),
    line: text(140),
    primary: link,
    secondary: link,
    powerOn: z.boolean(),
  }),
  order: z
    .array(z.object({ id: z.enum(SECTION_IDS), on: z.boolean() }))
    .length(SECTION_IDS.length)
    .refine((o) => new Set(o.map((s) => s.id)).size === o.length),
  /** Top floor first, the way the camera flies down. */
  tour: z.object({ floors: z.array(floor).length(4) }),
  cast: z.object({
    title: text(60),
    body: text(220),
    ids: z.array(z.string().max(40)).min(1, "Pick at least one").max(16),
  }),
  stage: z.object({ title: text(60), body: text(220), button: text(40) }),
  clash: z.object({
    title: text(60),
    body: text(220),
    matches: z
      .array(z.object({ a: z.string().max(40), b: z.string().max(40), reason: text(90) }))
      .min(1, "Keep at least one match")
      .max(6),
  }),
  seasons: z.object({
    title: text(60),
    items: z
      .array(
        z.object({
          title: text(50),
          status: z.enum(["done", "now", "next", "later"]),
          points: z.array(text(80)).max(5),
        }),
      )
      .min(1)
      .max(6),
  }),
  enter: z.object({ title: text(60), body: text(240), cta: link }),
});

export type HomeContent = z.infer<typeof homeContentSchema>;

export const DEFAULT_HOME: HomeContent = {
  look: "night",
  notice: { on: false, text: "", href: "" },
  hero: {
    title: "CASTORIA",
    line: "Thirteen meme coins share one tower. Their moods follow the market.",
    primary: { label: "Fly inside", href: "#lift" },
    secondary: { label: "Enter the villa", href: "/villa" },
    powerOn: true,
  },
  order: SECTION_IDS.map((id) => ({ id, on: true })),
  tour: {
    floors: [
      {
        name: "Sky Lounge",
        title: "Drinks above the clouds",
        body: "An open deck, a stocked bar and the best view of everyone else's bad decisions.",
      },
      {
        name: "The Villa",
        title: "Where the drama lives",
        body: "Purple sofas, eight rooms, and no wall thick enough to keep a secret.",
      },
      {
        name: "Candle Gym",
        title: "Settle it in the ring",
        body: "A full boxing ring, heavy bags, and housemates who always pick a side.",
      },
      {
        name: "Candle Café",
        title: "Coffee, gossip, repeat",
        body: "The bar opens early. The rumours open earlier.",
      },
    ],
  },
  cast: {
    title: "Meet the housemates",
    body: "Pick someone to see how today's chart is treating them.",
    ids: [
      "doge", "pepe", "bonk", "brett", "popcat", "mog",
      "shib", "floki", "neiro", "wojak", "andy", "spx", "pistacio",
    ],
  },
  stage: {
    title: "Step inside",
    body: "Look around the villa in 3D while the house chat runs beside you.",
    button: "Start the live villa",
  },
  clash: {
    title: "Pick a side",
    body: "Two legends, one grudge. Back your favourite.",
    matches: [
      { a: "pepe", b: "doge", reason: "Who wore the crown first?" },
      { a: "bonk", b: "shib", reason: "One pack. Two alphas." },
      { a: "mog", b: "spx", reason: "Too cool to care against too serious to blink." },
    ],
  },
  seasons: {
    title: "The seasons so far",
    items: [
      {
        title: "The Tower",
        status: "done",
        points: ["Four walkable floors", "Thirteen housemates", "The house chat"],
      },
      {
        title: "Live prices and clashes",
        status: "now",
        points: ["Moods from real market prices", "Coin Clash", "Lift rides between floors"],
      },
      {
        title: "The house votes",
        status: "next",
        points: ["Vote on alliances", "Open Floor auditions", "Storylines from the community"],
      },
      {
        title: "On the air",
        status: "later",
        points: ["Watch from your phone", "Seasonal collections"],
      },
    ],
  },
  enter: {
    title: "One room is still empty",
    body: "Pitch a character for the Open Floor. The form is a demo for now, so nothing you write is sent anywhere.",
    cta: { label: "Pitch a housemate", href: "/enter" },
  },
};

/** Fill in anything an older saved copy doesn't have yet, then check it. */
export function readHomeContent(raw: unknown): HomeContent | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const merged: Record<string, unknown> = { ...DEFAULT_HOME };
  for (const [key, value] of Object.entries(raw)) {
    const base = merged[key];
    merged[key] =
      base && value && [base, value].every((v) => typeof v === "object" && !Array.isArray(v))
        ? { ...(base as object), ...(value as object) }
        : value;
  }
  const result = homeContentSchema.safeParse(merged);
  return result.success ? result.data : null;
}
