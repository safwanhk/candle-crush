import {
  CHARACTER_GLB,
  CHARACTER_GLB_IDS,
  type CharacterGlbId,
} from "@/config/characters3d";

const available = new Set<CharacterGlbId>();
let probed = false;

/** HEAD each GLB once so we only mount Meshy models that actually exist. */
export async function probeCharacterGlbs(): Promise<Set<CharacterGlbId>> {
  if (probed) return available;
  probed = true;
  await Promise.all(
    CHARACTER_GLB_IDS.map(async (id) => {
      try {
        const res = await fetch(CHARACTER_GLB[id].url, { method: "HEAD" });
        if (res.ok) available.add(id);
      } catch {
        /* missing — BeanAvatar fallback */
      }
    }),
  );
  return available;
}

export function hasCharacterGlb(id: string): boolean {
  return available.has(id as CharacterGlbId);
}

export function markCharacterGlb(id: CharacterGlbId) {
  available.add(id);
}

export function listAvailableCharacterGlbs(): CharacterGlbId[] {
  return [...available];
}
