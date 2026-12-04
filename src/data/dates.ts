import type { DateEpisode, LiveDate } from "@/lib/types";

export const LIVE_DATES: LiveDate[] = [
  {
    id: "live-1",
    a: "pepe",
    b: "bonk",
    where: "wick-cafe",
    progress: 0.58,
    latestLine:
      "Pepe: If this café gets any softer I'm going to start charging rent for my feelings.",
    speaker: "pepe",
  },
];

export const DATE_EPISODES: DateEpisode[] = [
  {
    id: "ep-1",
    a: "pepe",
    b: "bonk",
    where: "wick-cafe",
    title: "First date · Wick Café",
    lines: [
      {
        who: "pepe",
        text: "You ordered the foam art on purpose. Admit it.",
      },
      {
        who: "bonk",
        text: "I ordered chaos. The foam was collateral.",
      },
      {
        who: "pepe",
        text: "Rare. Continue.",
      },
      {
        who: "bonk",
        text: "If I bonk the sugar jar, does that count as flirting?",
      },
      {
        who: "pepe",
        text: "Only if you tip afterward.",
      },
    ],
    verdictA: {
      score: 8,
      again: true,
      text: "Cartoon violence with manners. I'll allow a sequel.",
    },
    verdictB: {
      score: 9,
      again: true,
      text: "He smirked like a limited edition. Bonk approved.",
    },
  },
  {
    id: "ep-2",
    a: "brett",
    b: "popcat",
    where: "commons",
    title: "Second date · The Commons",
    lines: [
      {
        who: "brett",
        text: "Pop once for fries. Twice for fries and a worldview.",
      },
      {
        who: "popcat",
        text: "Pop pop.",
      },
      {
        who: "brett",
        text: "Based. Extra crispy.",
      },
      {
        who: "popcat",
        text: "Pop. That one was for you.",
      },
    ],
    verdictA: {
      score: 8,
      again: true,
      text: "Timing immaculate. Conversation surprisingly deep.",
    },
    verdictB: {
      score: 8,
      again: true,
      text: "He kept the rhythm. Rare skill.",
    },
  },
  {
    id: "ep-3",
    a: "spx",
    b: "shib",
    where: "candle-deck",
    title: "Third date · Candle Deck",
    lines: [
      {
        who: "spx",
        text: "I brought a manifesto and a blanket. Priorities.",
      },
      {
        who: "shib",
        text: "I brought snacks and loyalty. We might be dangerous.",
      },
      {
        who: "spx",
        text: "Belief looks better when shared.",
      },
      {
        who: "shib",
        text: "Then stop whispering it to the candles and tell me.",
      },
    ],
    verdictA: {
      score: 9,
      again: true,
      text: "Soft launch complete. Hard feelings invited.",
    },
    verdictB: {
      score: 9,
      again: true,
      text: "He believes out loud. I can work with that.",
    },
  },
  {
    id: "ep-4",
    a: "floki",
    b: "mog",
    where: "dance-rug",
    title: "First date · Dance Rug",
    lines: [
      {
        who: "floki",
        text: "Is this a raid or a waltz?",
      },
      {
        who: "mog",
        text: "Yes.",
      },
      {
        who: "floki",
        text: "Your aura has GPS.",
      },
      {
        who: "mog",
        text: "Don't compliment me where the spotlight can hear.",
      },
    ],
    verdictA: {
      score: 7,
      again: true,
      text: "Mysterious. Possibly seaworthy.",
    },
    verdictB: {
      score: 7,
      again: true,
      text: "He talks like a legend. I stayed anyway.",
    },
  },
];
