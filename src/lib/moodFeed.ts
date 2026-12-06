/**
 * Build confessional / chat events from each character's coin-chart mood.
 * Entertainment only — never trading advice.
 */
import { MARKET_AS_OF, MOCK_MARKET, readPersonality } from "@/data/market";
import type { Character, FeedEvent, FeedKind, VillaRoom } from "@/lib/types";
import { VENUES } from "@/data/venues";

const ROOM_LABEL: Record<string, string> = Object.fromEntries([
  ...VENUES.map((v) => [v.id, v.name] as const),
  ["commons", "The Commons"],
]);

export function readingForCharacter(c: Character) {
  return readPersonality(MOCK_MARKET[c.id], {
    asOf: MARKET_AS_OF,
    source: "mock",
    characterId: c.id,
    characterName: c.name,
  });
}

export function moodFeedEvent(
  character: Character,
  nowLabel: string,
  opts?: { to?: Character; kind?: FeedKind; id?: string },
): FeedEvent {
  const reading = readingForCharacter(character);
  const kind: FeedKind =
    opts?.kind ??
    (reading.feeling === "angry" || reading.feeling === "salty"
      ? "thoughts"
      : reading.feeling === "ecstatic" || reading.feeling === "hyped"
        ? "talk"
        : "thoughts");

  const where =
    character.room === "commons"
      ? "The Commons"
      : ROOM_LABEL[character.room] ?? character.room;

  return {
    id: opts?.id ?? `mood-${character.id}-${nowLabel.replace(":", "")}`,
    kind,
    from: character.id,
    to: opts?.to?.id,
    text: `${reading.emoji} ${reading.line}`,
    at: nowLabel,
    where,
  };
}

/** Seed the top of the feed with chart-driven feelings for every cast member */
export function buildMoodSeedFeed(
  characters: Character[],
  clockLabel = "LIVE",
): FeedEvent[] {
  // Angriest / most intense first so the chat opens on drama
  const ranked = [...characters].sort((a, b) => {
    const ra = readingForCharacter(a);
    const rb = readingForCharacter(b);
    return rb.intensity - ra.intensity;
  });

  return ranked.map((c, i) =>
    moodFeedEvent(c, clockLabel, {
      id: `mood-seed-${c.id}`,
      kind: i % 3 === 0 ? "talk" : "thoughts",
    }),
  );
}
