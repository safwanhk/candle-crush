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
  ];
  return lines[hash(c.id + "greet" + v.feeling) % lines.length];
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
    ];
    return a[h % a.length];
  }
  if (/love|crush|date|cute|hot/.test(t)) {
    const a = [
      `Slow down. This villa already has enough feelings.`,
      `Flirting on camera? Chaotic. I respect it.`,
      `Save it for the confessional. Or don't.`,
    ];
    return a[h % a.length];
  }
  if (/money|price|invest|buy|sell|pump|dump/.test(t)) {
    const a = [
      `Nope. Fiction only. Ask about alliances instead.`,
      `I don't do advice. I do vibes.`,
      `Mock data only, guest. Try a real question.`,
    ];
    return a[h % a.length];
  }
  if (/why|how|what|who|where/.test(t)) {
    const a = [
      `Because the episode needs a beat. That's why.`,
      `Long story. Short version: ${c.tagline}`,
      `Ask ${c.name} again after the next candle.`,
    ];
    return a[h % a.length];
  }
  if (/bye|later|leave|go/.test(t)) {
    const a = [
      `Fine. Don't trip on the dance rug.`,
      `Leaving already? Soft exit accepted.`,
      `Go. I'll be here being iconic.`,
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
  ];
  return fallback[h % fallback.length];
}
