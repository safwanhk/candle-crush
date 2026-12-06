import { MOCK_MARKET, readPersonality, MARKET_AS_OF } from "@/data/market";
import type { FeedEvent } from "@/lib/types";

const CAST_CYCLE = [
  "pepe",
  "wojak",
  "floki",
  "doge",
  "bonk",
  "mog",
  "shib",
  "spx",
  "popcat",
  "brett",
  "andy",
  "neiro",
] as const;

export const INITIAL_FEED: FeedEvent[] = [
  {
    id: "e1",
    kind: "thoughts",
    from: "pepe",
    text: "😡 This red candle is mid. I am mid-furious. Rare rage only.",
    at: "20:31",
    where: "Wick Café",
  },
  {
    id: "e2",
    kind: "thoughts",
    from: "bonk",
    text: "Do not bonk yet. Let the bit breathe. Then bonk.",
    at: "20:31",
  },
  {
    id: "e3",
    kind: "talk",
    from: "doge",
    to: "neiro",
    text: "Such park. Very bench. Do you also pretend the ducks are investors?",
    at: "20:30",
    where: "Park Bench",
  },
  {
    id: "e4",
    kind: "thoughts",
    from: "neiro",
    text: "He said wow like a promise. Logging that as a green candle for my heart. (Mood only. Not advice.)",
    at: "20:30",
  },
  {
    id: "e5",
    kind: "dates",
    from: "pepe",
    to: "bonk",
    text: "Date in progress at Wick Café — rare smirks detected.",
    at: "20:29",
    where: "Wick Café",
  },
  {
    id: "e6",
    kind: "talk",
    from: "mog",
    to: "floki",
    text: "Your saga is loud. My sunglasses are louder.",
    at: "20:28",
    where: "Dance Rug",
  },
  {
    id: "e7",
    kind: "thoughts",
    from: "wojak",
    text: "Library dust smells like unfinished sentences. I could live here.",
    at: "20:27",
  },
  {
    id: "e8",
    kind: "couples",
    from: "spx",
    to: "shib",
    text: "Still taken. Still believing. Still sharing snacks on Candle Deck.",
    at: "20:26",
    where: "Candle Deck",
  },
  {
    id: "e9",
    kind: "talk",
    from: "brett",
    to: "popcat",
    text: "Pop once if you want fries. Pop twice if you want fries and a thesis.",
    at: "20:25",
    where: "The Commons",
  },
  {
    id: "e10",
    kind: "system",
    from: "andy",
    text: "Server Closet ping: someone left a playlist called 'soft launch hard land'.",
    at: "20:24",
    where: "Server Closet",
  },
  {
    id: "e11",
    kind: "life",
    from: "wojak",
    to: "andy",
    text: "Afterglow check-in: we watered the plant and argued about curtains. Peak domestic chaos.",
    at: "20:22",
  },
  {
    id: "e12",
    kind: "thoughts",
    from: "floki",
    text: "If aura is a compass, tonight points toward the Dance Rug.",
    at: "20:21",
  },
];

const LINES: Omit<FeedEvent, "id" | "at">[] = [
  {
    kind: "talk",
    from: "shib",
    to: "spx",
    text: "If belief was a tennis ball I'd catch it forever.",
    where: "Candle Deck",
  },
  {
    kind: "thoughts",
    from: "pepe",
    text: "He's about to say something dumb. I hope it's romantic.",
  },
  {
    kind: "talk",
    from: "popcat",
    to: "brett",
    text: "Pop. That meant yes. Keep up.",
    where: "The Commons",
  },
  {
    kind: "dates",
    from: "brett",
    to: "popcat",
    text: "Second-date energy leaking onto the Commons couch.",
    where: "The Commons",
  },
  {
    kind: "thoughts",
    from: "mog",
    text: "Do not smile. Aura only. Okay fine, half smile.",
  },
  {
    kind: "talk",
    from: "andy",
    to: "wojak",
    text: "Missing you in the group chat. The aux feels emptier.",
  },
  {
    kind: "couples",
    from: "spx",
    to: "shib",
    text: "Public soft launch: we are still a we.",
    where: "Candle Deck",
  },
  {
    kind: "talk",
    from: "floki",
    to: "mog",
    text: "Sail with me or watch me orbit. Either way, bring snacks.",
    where: "Dance Rug",
  },
];

let seq = 100;

/** Live drip: each tick picks a cast member and speaks from their coin-chart mood */
export function nextMockFeedEvent(nowLabel: string): FeedEvent {
  seq += 1;
  const nonce = Math.random().toString(36).slice(2, 8);
  const id = CAST_CYCLE[seq % CAST_CYCLE.length];
  const snap = MOCK_MARKET[id];
  const reading = readPersonality(snap, {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: id,
    characterName: id.toUpperCase(),
  });

  // Mix mood lines with classic villa banter
  if (seq % 3 !== 0) {
    return {
      id: `gen-${seq}-${nonce}`,
      kind:
        reading.feeling === "angry" || reading.feeling === "salty"
          ? "thoughts"
          : "talk",
      from: id,
      text: `${reading.emoji} ${reading.line}`,
      at: nowLabel,
    };
  }

  const template = LINES[seq % LINES.length];
  return {
    ...template,
    id: `gen-${seq}-${nonce}`,
    at: nowLabel,
  };
}
