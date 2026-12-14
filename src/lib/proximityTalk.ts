import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { Character } from "@/lib/types";

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function vibe(c: Character) {
  return readPersonality(MOCK_MARKET[c.id], {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: c.id,
    characterName: c.name,
  });
}

/** Spoken when the cast member first notices the visitor. */
export function noticeLine(c: Character): string {
  const v = vibe(c);
  const lines = [
    `Wait — is that a guest? Hey. I'm ${c.name}.`,
    `Oh. You walked right up to me. Bold.`,
    `I see you. Camera's rolling. Don't make it weird.`,
    `${c.name} clocked you. Chart mood: ${v.feelingLabel.toLowerCase()}.`,
    `You look lost in the best way. Come talk.`,
    `Finally, someone who isn't another meme legend. Hi.`,
    `Hold up — new face in the villa. Spill.`,
    `${v.emoji} Guest spotted. ${c.ticker} is watching.`,
  ];
  return lines[hash(c.id + "notice") % lines.length];
}

/** First line when a chat opens. */
export function greetingLine(c: Character): string {
  const v = vibe(c);
  const lines = [
    `Okay, you've got my attention. What's up?`,
    `Speak. ${c.name} is listening — for now.`,
    `Don't ask for financial advice. Ask for drama.`,
    v.line,
    `I'm ${c.name}. ${c.tagline}`,
    `You approached me on purpose. So… talk.`,
    `Pull up a seat. Confessional's always rolling.`,
    `${v.emoji} Live from the villa — hit me.`,
  ];
  return lines[hash(c.id + "greet" + v.feeling) % lines.length];
}

/** Banter when two cast members talk near each other. */
export function castBanterLine(
  self: Character,
  other: Character,
  beat: 0 | 1 | 2 = 0,
): string {
  const v = vibe(self);
  const pools: string[][] = [
    [
      `So… ${other.name}. What's the play?`,
      `${other.ticker} walks in and the room changes.`,
      `Don't act cute, ${other.ticker}.`,
      `Okay but ${other.name} really said that.`,
      `${v.emoji} ${v.line}`,
      self.tagline,
    ],
    [
      `You always show up when the candles get spicy.`,
      `${other.name}, be honest — you checking the board?`,
      `If this ends up in the feed, I'm blaming you.`,
      `Say less. The villa already heard.`,
      `You're lucky I like your vibe today.`,
      `Keep talking. I'm filing this for later.`,
    ],
    [
      `Fine. Truce until the next candle.`,
      `We're not fighting. We're… networking.`,
      `Camera loves us more when we argue.`,
      `Alright ${other.ticker}, walk with me.`,
      `Don't tell the group chat I said this.`,
      `Same floor, same chaos. Respect.`,
    ],
  ];
  const lines = pools[beat] ?? pools[0];
  return lines[hash(self.id + other.id + `b${beat}`) % lines.length];
}

/** Reply to the visitor's message (mock, in-character). */
export function replyToUser(c: Character, userText: string): string {
  const v = vibe(c);
  const t = userText.toLowerCase();
  const h = hash(c.id + userText.slice(0, 40));

  if (/hello|hi\b|hey|yo\b/.test(t)) {
    const a = [
      `Hey. ${c.name} in the flesh — well, in the feed.`,
      `Hi. Don't waste the take.`,
      `Yo. Chart's ${v.feelingLabel.toLowerCase()} today, FYI.`,
      `${v.emoji} What's good, guest?`,
    ];
    return a[h % a.length];
  }
  if (/love|crush|date|cute|hot/.test(t)) {
    const a = [
      `Slow down. This villa already has enough feelings.`,
      `Flirting on camera? Chaotic. I respect it.`,
      `Save it for the confessional. Or don't.`,
      `Chemistry check noted. No promises.`,
    ];
    return a[h % a.length];
  }
  if (/money|price|invest|buy|sell|pump|dump/.test(t)) {
    const a = [
      `Nope. Fiction only. Ask about alliances instead.`,
      `I don't do advice. I do vibes.`,
      `Mock data only, guest. Try a real question.`,
      `Charts talk. I translate. Still not advice.`,
    ];
    return a[h % a.length];
  }
  if (/why|how|what|who|where/.test(t)) {
    const a = [
      `Because the episode needs a beat. That's why.`,
      `Long story. Short version: ${c.tagline}`,
      `Ask ${c.name} again after the next candle.`,
      `Good question. Bad timing. Ask anyway.`,
    ];
    return a[h % a.length];
  }
  if (/pepe|doge|wojak|mog|brett|bonk|shib|floki/.test(t)) {
    const a = [
      `Name-dropping the cast? Bold. They can hear you.`,
      `Careful — alliances shift every candle.`,
      `I'll pretend I didn't hear that rival talk.`,
    ];
    return a[h % a.length];
  }
  if (/bye|later|leave|go/.test(t)) {
    const a = [
      `Fine. Don't trip on the dance rug.`,
      `Leaving already? Soft exit accepted.`,
      `Go. I'll be here being iconic.`,
      `Catch you on the next floor.`,
    ];
    return a[h % a.length];
  }

  const fallback = [
    `${v.emoji} ${v.line}`,
    `Interesting. Say that in the confessional next.`,
    `Noted. ${c.name} files everything.`,
    `You sound like the group chat at 3am.`,
    `Keep talking. The villa is listening.`,
    `That's a take. Not sure it's a good one.`,
    `Say it louder for the sky lounge.`,
  ];
  return fallback[h % fallback.length];
}
