import type { ClashEpisode, LiveClash } from "@/lib/types";

export const LIVE_CLASHES: LiveClash[] = [
  {
    id: "live-1",
    a: "pepe",
    b: "bonk",
    where: "wick-cafe",
    progress: 0.58,
    latestLine:
      "Pepe: If this café gets any softer I'm going to start charging rent for my feelings.",
    speaker: "pepe",
    kind: "confrontation",
    status: "live",
  },
];

export const CLASH_EPISODES: ClashEpisode[] = [
  {
    id: "ep-1",
    a: "pepe",
    b: "bonk",
    where: "wick-cafe",
    title: "Foam & Violence · Wick Café",
    kind: "confrontation",
    rivalry: "Soft rarity vs cartoon chaos",
    reason: "BONK bonked the sugar jar. PEPE called it mid.",
    narrative:
      "A quiet café became a battlefield of timing. PEPE wanted rare. BONK wanted noise. The foam art never recovered.",
    lines: [
      { who: "pepe", text: "You ordered the foam art on purpose. Admit it." },
      { who: "bonk", text: "I ordered chaos. The foam was collateral." },
      { who: "pepe", text: "Rare. Continue." },
      { who: "bonk", text: "If I bonk the sugar jar, does that count as opening statements?" },
      { who: "pepe", text: "Only if you tip afterward." },
    ],
    verdictA: {
      score: 8,
      again: true,
      text: "Cartoon violence with manners. Rematch approved.",
    },
    verdictB: {
      score: 9,
      again: true,
      text: "He smirked like a limited edition. Bonk sealed.",
    },
  },
  {
    id: "ep-2",
    a: "brett",
    b: "popcat",
    where: "commons",
    title: "Pop Court · The Commons",
    kind: "competition",
    rivalry: "Dry wit vs perfect timing",
    reason: "Who owns the silence between beats.",
    narrative:
      "BRETT brought fries and a worldview. POPCAT answered in pops. The Commons chose rhythm.",
    lines: [
      { who: "brett", text: "Pop once for fries. Twice for fries and a worldview." },
      { who: "popcat", text: "Pop pop." },
      { who: "brett", text: "Based. Extra crispy." },
      { who: "popcat", text: "Pop. That one was for you." },
    ],
    verdictA: {
      score: 8,
      again: true,
      text: "Timing is a personality. I lost politely.",
    },
    verdictB: {
      score: 10,
      again: true,
      text: "Pop. Championship belt. Pop.",
    },
  },
  {
    id: "ep-3",
    a: "doge",
    b: "shib",
    where: "park-bench",
    title: "Spotlight Split · Park Bench",
    kind: "rivalry",
    rivalry: "Legacy fame vs hungry pack energy",
    reason: "Only one can soft-launch the sunset.",
    narrative:
      "DOGE arrived with wow. SHIB arrived with an army of snacks. The bench was not big enough for both myths.",
    lines: [
      { who: "doge", text: "Such sunset. Very exclusive seating." },
      { who: "shib", text: "The pack brought blankets. Democracy wins." },
      { who: "doge", text: "Wow. Negotiation." },
      { who: "shib", text: "Loyalty first. Selfies second." },
    ],
    verdictA: {
      score: 7,
      again: true,
      text: "Shared the light. Kept the brand.",
    },
    verdictB: {
      score: 8,
      again: true,
      text: "Spotlight acquired. Snacks distributed.",
    },
  },
  {
    id: "ep-4",
    a: "mog",
    b: "spx",
    where: "dance-rug",
    title: "Aura vs Belief · Dance Rug",
    kind: "season",
    rivalry: "Selective cool vs loud conviction",
    reason: "Who defines the main character lighting.",
    narrative:
      "MOG refused the mic. SPX turned the rug into a manifesto. The episode cut between silence and sermon.",
    lines: [
      { who: "mog", text: "I don't chase plots. Plots orbit." },
      { who: "spx", text: "Belief is louder than orbit." },
      { who: "mog", text: "…" },
      { who: "spx", text: "That silence? Still content." },
    ],
    verdictA: {
      score: 9,
      again: false,
      text: "Won without speaking. Classic.",
    },
    verdictB: {
      score: 8,
      again: true,
      text: "Converted three bystanders. Rematch on the roof.",
    },
  },
];

/** Back-compat exports while WorldState migrates naming in UI */
export const LIVE_DATES = LIVE_CLASHES;
export const DATE_EPISODES = CLASH_EPISODES;
