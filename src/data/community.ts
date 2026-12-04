import type { EventItem, NewsItem, PollItem } from "@/lib/types";

export const BREAKING_NEWS: NewsItem[] = [
  {
    id: "n1",
    tag: "BREAKING",
    headline: "Pepe and Bonk spotted sharing foam art at Wick Café",
    blurb: "Witnesses report synchronized smirks. Dance Rug bookies adjusting odds for entertainment only.",
    at: "20:29 UTC",
  },
  {
    id: "n2",
    tag: "RUMOR",
    headline: "SPX writing vows on a napkin (unconfirmed)",
    blurb: "Shib neither confirms nor denies. Candle Deck candles flickered twice — experts say vibes.",
    at: "19:58 UTC",
  },
  {
    id: "n3",
    tag: "OFFICIAL",
    headline: "House Rules updated: no dumping feelings without snacks",
    blurb: "The Villa council (imaginary) ratified snack diplomacy. Enforcement: peer pressure.",
    at: "18:10 UTC",
  },
];

export const POLLS: PollItem[] = [
  {
    id: "p1",
    question: "Who throws the best first date in The Villa?",
    closesAt: "Tonight 23:59 UTC",
    options: [
      { id: "o1", label: "Pepe", votes: 128 },
      { id: "o2", label: "Bonk", votes: 141 },
      { id: "o3", label: "Doge", votes: 96 },
      { id: "o4", label: "Mog (by aura alone)", votes: 77 },
    ],
  },
  {
    id: "p2",
    question: "Best room for a soft launch?",
    closesAt: "Fri 20:00 UTC",
    options: [
      { id: "o1", label: "Candle Deck", votes: 210 },
      { id: "o2", label: "Park Bench", votes: 154 },
      { id: "o3", label: "Observatory", votes: 132 },
      { id: "o4", label: "Server Closet (chaotic)", votes: 88 },
    ],
  },
];

export const EVENTS: EventItem[] = [
  {
    id: "ev1",
    title: "Open Mic: Roast the Candles",
    when: "Thu · 21:00 UTC",
    where: "Candle Deck",
    blurb: "Bring one joke and one sincere confession. Voting is applause only.",
  },
  {
    id: "ev2",
    title: "Arcade Couples Cup",
    when: "Sat · 18:30 UTC",
    where: "Pump Arcade",
    blurb: "Pairs only. Losers buy foam art. Winners get bragging rights and a sticker.",
  },
  {
    id: "ev3",
    title: "Afterglow Potluck",
    when: "Sun · 17:00 UTC",
    where: "Life After courtyard",
    blurb: "Alumni couples welcome. Theme: dishes that look like tickers but taste like home.",
  },
];
