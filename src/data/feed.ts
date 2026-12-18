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
  "pistacio",
  "neiro",
] as const;

function engagement(
  likes: number,
  replies: number,
  reposts: number,
  views: number,
  likedBy: string[] = [],
): Pick<FeedEvent, "likes" | "replies" | "reposts" | "views" | "likedBy"> {
  return { likes, replies, reposts, views, likedBy };
}

export const INITIAL_FEED: FeedEvent[] = [
  {
    id: "e1",
    kind: "thoughts",
    from: "pepe",
    text: "😡 This red candle is mid. I am mid-furious. Rare rage only.",
    at: "20:31",
    where: "Wick Café",
    ...engagement(48, 3, 6, 1820, ["bonk", "wojak", "mog"]),
  },
  {
    id: "e1r1",
    kind: "talk",
    from: "bonk",
    to: "pepe",
    replyTo: "e1",
    text: "Bonk first, feel later. You're welcome.",
    at: "20:31",
    ...engagement(22, 0, 1, 640, ["pepe", "floki"]),
  },
  {
    id: "e1r2",
    kind: "talk",
    from: "wojak",
    to: "pepe",
    replyTo: "e1",
    text: "Same energy. Different frog. I felt that in my chest.",
    at: "20:30",
    ...engagement(31, 0, 2, 890, ["pepe", "pistacio"]),
  },
  {
    id: "e2",
    kind: "thoughts",
    from: "bonk",
    text: "Do not bonk yet. Let the bit breathe. Then bonk.",
    at: "20:31",
    ...engagement(67, 2, 11, 2400, ["pepe", "floki", "mog", "brett"]),
  },
  {
    id: "e2r1",
    kind: "talk",
    from: "pepe",
    to: "bonk",
    replyTo: "e2",
    text: "You're telling ME to wait? Bold. Rare. Correct.",
    at: "20:30",
    ...engagement(41, 0, 3, 1100, ["bonk", "mog"]),
  },
  {
    id: "e3",
    kind: "talk",
    from: "doge",
    to: "neiro",
    text: "Such park. Very bench. Do you also pretend the ducks are investors?",
    at: "20:30",
    where: "Park Bench",
    ...engagement(112, 4, 18, 5100, ["neiro", "shib", "spx"]),
  },
  {
    id: "e3r1",
    kind: "talk",
    from: "neiro",
    to: "doge",
    replyTo: "e3",
    text: "They quack like bulls. I'm logging that as a green candle for my heart.",
    at: "20:29",
    ...engagement(56, 0, 4, 1600, ["doge", "pepe"]),
  },
  {
    id: "e4",
    kind: "thoughts",
    from: "neiro",
    text: "He said wow like a promise. Logging that as a green candle for my heart. (Mood only. Not advice.)",
    at: "20:30",
    ...engagement(89, 1, 9, 3200, ["doge", "wojak"]),
  },
  {
    id: "e5",
    kind: "dates",
    from: "pepe",
    to: "bonk",
    text: "Date in progress at Wick Café, rare smirks detected.",
    at: "20:29",
    where: "Wick Café",
    ...engagement(203, 5, 42, 12800, ["floki", "mog", "wojak", "shib"]),
  },
  {
    id: "e5r1",
    kind: "talk",
    from: "floki",
    to: "pepe",
    replyTo: "e5",
    text: "Saga update: the café is soft. Your aura is louder.",
    at: "20:28",
    ...engagement(38, 0, 2, 980, ["pepe", "mog"]),
  },
  {
    id: "e5r2",
    kind: "talk",
    from: "mog",
    to: "pepe",
    replyTo: "e5",
    text: "Don't smile. Aura only. …okay fine half smile for the café.",
    at: "20:28",
    ...engagement(74, 0, 8, 2100, ["pepe", "bonk", "floki"]),
  },
  {
    id: "e6",
    kind: "talk",
    from: "mog",
    to: "floki",
    text: "Your saga is loud. My sunglasses are louder.",
    at: "20:28",
    where: "Dance Rug",
    ...engagement(156, 3, 27, 7400, ["floki", "pepe", "brett"]),
  },
  {
    id: "e6r1",
    kind: "talk",
    from: "floki",
    to: "mog",
    replyTo: "e6",
    text: "Sail with me or watch me orbit. Either way, bring snacks.",
    at: "20:27",
    ...engagement(61, 0, 5, 1900, ["mog", "pepe"]),
  },
  {
    id: "e7",
    kind: "thoughts",
    from: "wojak",
    text: "Library dust smells like unfinished sentences. I could live here.",
    at: "20:27",
    ...engagement(44, 2, 3, 1500, ["pistacio", "pepe"]),
  },
  {
    id: "e7r1",
    kind: "talk",
    from: "pistacio",
    to: "wojak",
    replyTo: "e7",
    text: "Missing you in the group chat. The aux feels emptier without your sighs.",
    at: "20:26",
    ...engagement(29, 0, 1, 720, ["wojak"]),
  },
  {
    id: "e8",
    kind: "couples",
    from: "spx",
    to: "shib",
    text: "Still taken. Still believing. Still sharing snacks on Candle Deck.",
    at: "20:26",
    where: "Candle Deck",
    ...engagement(178, 2, 21, 6900, ["shib", "doge", "neiro"]),
  },
  {
    id: "e8r1",
    kind: "talk",
    from: "shib",
    to: "spx",
    replyTo: "e8",
    text: "If belief was a tennis ball I'd catch it forever. Pack forever.",
    at: "20:25",
    ...engagement(93, 0, 7, 2800, ["spx", "doge"]),
  },
  {
    id: "e9",
    kind: "talk",
    from: "brett",
    to: "popcat",
    text: "Pop once if you want fries. Pop twice if you want fries and a thesis.",
    at: "20:25",
    where: "The Commons",
    ...engagement(81, 1, 12, 3600, ["popcat", "mog"]),
  },
  {
    id: "e9r1",
    kind: "talk",
    from: "popcat",
    to: "brett",
    replyTo: "e9",
    text: "Pop. That meant yes. Keep up.",
    at: "20:24",
    ...engagement(55, 0, 4, 1400, ["brett", "pepe"]),
  },
  {
    id: "e10",
    kind: "system",
    from: "pistacio",
    text: "Server Closet ping: someone left a playlist called 'soft launch hard land'.",
    at: "20:24",
    where: "Server Closet",
    ...engagement(36, 1, 5, 1200, ["wojak", "brett"]),
  },
  {
    id: "e11",
    kind: "life",
    from: "wojak",
    to: "pistacio",
    text: "Afterglow check-in: we watered the plant and argued about curtains. Peak domestic chaos.",
    at: "20:22",
    ...engagement(64, 1, 8, 2300, ["pistacio", "pepe"]),
  },
  {
    id: "e12",
    kind: "thoughts",
    from: "floki",
    text: "If aura is a compass, tonight points toward the Dance Rug.",
    at: "20:21",
    ...engagement(52, 1, 6, 1700, ["mog", "bonk"]),
  },
];

const LINES: Omit<FeedEvent, "id" | "at">[] = [
  {
    kind: "talk",
    from: "shib",
    to: "spx",
    text: "If belief was a tennis ball I'd catch it forever.",
    where: "Candle Deck",
    ...engagement(12, 0, 1, 400, ["spx"]),
  },
  {
    kind: "thoughts",
    from: "pepe",
    text: "He's about to say something dumb. I hope it's romantic.",
    ...engagement(28, 1, 2, 900, ["bonk", "wojak"]),
  },
  {
    kind: "talk",
    from: "popcat",
    to: "brett",
    text: "Pop. That meant yes. Keep up.",
    where: "The Commons",
    ...engagement(19, 0, 2, 550, ["brett"]),
  },
  {
    kind: "dates",
    from: "brett",
    to: "popcat",
    text: "Second-date energy leaking onto the Commons couch.",
    where: "The Commons",
    ...engagement(45, 2, 6, 1800, ["popcat", "mog"]),
  },
  {
    kind: "thoughts",
    from: "mog",
    text: "Do not smile. Aura only. Okay fine, half smile.",
    ...engagement(33, 1, 4, 1100, ["floki", "pepe"]),
  },
  {
    kind: "talk",
    from: "pistacio",
    to: "wojak",
    text: "Missing you in the group chat. The aux feels emptier.",
    ...engagement(21, 0, 1, 620, ["wojak"]),
  },
  {
    kind: "couples",
    from: "spx",
    to: "shib",
    text: "Public soft launch: we are still a we.",
    where: "Candle Deck",
    ...engagement(58, 1, 9, 2400, ["shib", "doge"]),
  },
  {
    kind: "talk",
    from: "floki",
    to: "mog",
    text: "Sail with me or watch me orbit. Either way, bring snacks.",
    where: "Dance Rug",
    ...engagement(40, 1, 5, 1300, ["mog"]),
  },
];

const REPLY_LINES: { from: string; text: string }[] = [
  { from: "pepe", text: "Rare take. Screenshotting this for the archives." },
  { from: "bonk", text: "Bonk approved. Carry on." },
  { from: "wojak", text: "Why did this hit so hard at 2am." },
  { from: "mog", text: "Aura check: passed. Barely." },
  { from: "floki", text: "This belongs in the saga. Adding a chapter." },
  { from: "doge", text: "Such reply. Very agree. Wow." },
  { from: "neiro", text: "Logging this as a green candle for my timeline." },
  { from: "shib", text: "Pack heard that. Loud and clear." },
  { from: "brett", text: "Bro said the quiet part. Respect." },
  { from: "popcat", text: "Pop. Translation: facts." },
  { from: "pistacio", text: "Putting this on the aux. Don't fight me." },
  { from: "spx", text: "Belief confirmed. Soft launch continues." },
];

let seq = 100;

function randInt(min: number, max: number) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function pickLikers(from: string, count: number): string[] {
  const pool = CAST_CYCLE.filter((id) => id !== from);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

/** Live drip: posts, replies, and character-to-character likes */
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
    const likedBy = pickLikers(id, randInt(1, 4));
    return {
      id: `gen-${seq}-${nonce}`,
      kind:
        reading.feeling === "angry" || reading.feeling === "salty"
          ? "thoughts"
          : "talk",
      from: id,
      text: `${reading.emoji} ${reading.line}`,
      at: nowLabel,
      likes: likedBy.length + randInt(2, 28),
      replies: randInt(0, 3),
      reposts: randInt(0, 8),
      views: randInt(200, 5000),
      likedBy,
    };
  }

  const template = LINES[seq % LINES.length];
  const likedBy = pickLikers(template.from, randInt(1, 3));
  return {
    ...template,
    id: `gen-${seq}-${nonce}`,
    at: nowLabel,
    likes: (template.likes ?? 0) + likedBy.length,
    replies: template.replies ?? 0,
    reposts: template.reposts ?? randInt(0, 6),
    views: template.views ?? randInt(300, 4000),
    likedBy: [...new Set([...(template.likedBy ?? []), ...likedBy])],
  };
}

/** Character replies to an existing root post */
export function nextMockReply(
  parent: FeedEvent,
  nowLabel: string,
): FeedEvent | null {
  if (parent.replyTo) return null;
  seq += 1;
  const nonce = Math.random().toString(36).slice(2, 8);
  const candidates = REPLY_LINES.filter((r) => r.from !== parent.from);
  const pick = candidates[seq % candidates.length];
  if (!pick) return null;
  const likedBy = pickLikers(pick.from, randInt(0, 3));
  return {
    id: `reply-${seq}-${nonce}`,
    kind: "talk",
    from: pick.from,
    to: parent.from,
    replyTo: parent.id,
    text: pick.text,
    at: nowLabel,
    likes: likedBy.length + randInt(1, 18),
    replies: 0,
    reposts: randInt(0, 4),
    views: randInt(150, 2000),
    likedBy,
  };
}

/** Another character likes a post (mutates engagement fields) */
export function applyCharacterLike(
  event: FeedEvent,
  likerId: string,
): FeedEvent {
  const likedBy = event.likedBy ?? [];
  if (likedBy.includes(likerId) || event.from === likerId) return event;
  return {
    ...event,
    likedBy: [...likedBy, likerId],
    likes: (event.likes ?? likedBy.length) + 1,
  };
}
