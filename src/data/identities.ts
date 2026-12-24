/**
 * Fictional character identity bible, entertainment only.
 */
export interface CharacterIdentity {
  archetype: string;
  personality: string;
  storyline: string;
  /** Short bio override used on identity surfaces */
  bio: string;
}

export const IDENTITIES: Record<string, CharacterIdentity> = {
  doge: {
    archetype: "The Popular One",
    personality: "Confident, friendly, unpredictable, wow as a lifestyle.",
    storyline:
      "Everybody knows DOGE, but popularity comes with pressure. The Villa watches every soft launch.",
    bio: "The original hallway celebrity. Kindness with zoomies. Fame is a roommate that never sleeps.",
  },
  pepe: {
    archetype: "The Mysterious One",
    personality: "Quiet, unpredictable, difficult to read, rare on purpose.",
    storyline:
      "Nobody knows what PEPE is thinking. Confessional lights dim when he walks in.",
    bio: "Collector of moods. Speaks softly, lands hard. Screenshots are his love language.",
  },
  shib: {
    archetype: "The Attention Seeker",
    personality: "Social, energetic, competitive, always recruiting the room.",
    storyline:
      "Always trying to stay in the spotlight. Pack loyalty is the brand and the burden.",
    bio: "Snacks, plans, and a chorus. If the episode needs volume, SHIB answers first.",
  },
  bonk: {
    archetype: "The Wild Card",
    personality: "Chaotic, spontaneous, energetic, tension becomes a sound effect.",
    storyline:
      "BONK treats every silence like a setup. Helmets recommended, feelings optional.",
    bio: "Cartoon physics with manners. If the vibe dips, the bat comes out.",
  },
  floki: {
    archetype: "The Adventurer",
    personality: "Curious, bold, myth-minded, horizon over comfort.",
    storyline:
      "FLOKI keeps packing for Valhalla-adjacent side quests. Maps before breakfast.",
    bio: "Viking puppy energy. Love letters that sound like voyage logs.",
  },
  wojak: {
    archetype: "The Feeler",
    personality: "Sincere, sensitive, quietly intense, captions later.",
    storyline:
      "WOJAK carries the emotional B-roll. Hope is not a skill issue, it's a plotline.",
    bio: "Emotionally vintage. Essays arrive without warning. Soft landings preferred.",
  },
  mog: {
    archetype: "The Aura",
    personality: "Cool, selective, magnetic, orbit, don't chase.",
    storyline:
      "MOG enters last and still owns the frame. Small talk is a side quest.",
    bio: "Chronically online, selectively present. The room notices collisions first.",
  },
  popcat: {
    archetype: "The Timing Artist",
    personality: "Rhythmic, playful, suspenseful, communication via pops.",
    storyline:
      "POPCAT turns silence into cliffhangers. Sync or get left in the loop.",
    bio: "Mouth open since forever. Timing is the whole romance.",
  },
  neiro: {
    archetype: "The Soft Launch",
    personality: "Gentle, observant, warm, tiny wins, medium miracles.",
    storyline:
      "NEIRO notices the details everyone else scrolls past. Soft light, hard loyalty.",
    bio: "New dog, old soul. Photographs of ordinary magic welcome.",
  },
  brett: {
    archetype: "The Dry Wit",
    personality: "Based takes, soft delivery, roast with a door held open.",
    storyline:
      "BRETT keeps it light until it matters, then keeps it lighter on purpose.",
    bio: "Blue-hour philosopher. Remembers weird details. No performative cruelty.",
  },
  pistacio: {
    archetype: "The Unbothered Shell",
    personality: "Round, green, quiet conviction, vertical candle energy.",
    storyline:
      "PISTACIO showed up with crazy volume and refused to move. Flies orbit, charts print.",
    bio: "Freshly cracked and somehow everywhere. Holds through the silence.",
  },
  andy: {
    archetype: "The Co-Star",
    personality: "Supportive, awkward-fun, loyal, aux and apology ready.",
    storyline:
      "ANDY refuses background status. Mutual main-character moments only.",
    bio: "Always somehow in the group chat. Looking for a co-star, not an audience.",
  },
  spx: {
    archetype: "The Believer",
    personality: "Convicted, loud-kind, manifesto-coded, wonder over irony.",
    storyline:
      "SPX treats belief like cologne. The Candle Deck is a pulpit and a dance floor.",
    bio: "Conviction as personality. Quiet walks where nobody sells anything.",
  },
};

export function getIdentity(id: string): CharacterIdentity {
  return (
    IDENTITIES[id] ?? {
      archetype: "The Newcomer",
      personality: "Still writing the lore.",
      storyline: "Freshly minted, plot pending.",
      bio: "A new legend entering the building.",
    }
  );
}
