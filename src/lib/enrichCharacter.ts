import { getIdentity } from "@/data/identities";
import type { Character } from "@/lib/types";

export function enrichCharacter(c: Character): Character {
  const id = getIdentity(c.id);
  return {
    ...c,
    archetype: c.archetype ?? id.archetype,
    personality: c.personality ?? id.personality,
    storyline: c.storyline ?? id.storyline,
    about: c.about || id.bio,
  };
}

export function enrichCast(list: Character[]): Character[] {
  return list.map(enrichCharacter);
}
