import type { CharacterGlbId } from "@/config/characters3d";

/** Manual QA checklist keys — filled after each Meshy import. */
export type CharacterQaStatus =
  | "missing"
  | "needs_revision"
  | "approved"
  | "integrated";

export type CharacterQa = {
  id: CharacterGlbId;
  identityCorrect: boolean | null;
  modelQuality: CharacterQaStatus;
  propPresent: boolean | null;
  animation: "none" | "procedural" | "clips" | null;
  notes: string;
};

/**
 * Living QA board. Update after visual review — never mark approved without
 * comparing to assets/character-references/{id}/front.png.
 */
export const CHARACTER_QA: Record<CharacterGlbId, CharacterQa> = {
  doge: {
    id: "doge",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Benchmark character. Black/yellow hoodie + gold coin required.",
  },
  pepe: {
    id: "pepe",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Green frog + upward arrow.",
  },
  shib: {
    id: "shib",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Red hoodie + Shiba coin.",
  },
  bonk: {
    id: "bonk",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Wooden bat prop required.",
  },
  floki: {
    id: "floki",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Viking helmet + axe silhouette.",
  },
  wojak: {
    id: "wojak",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Human only — mug prop.",
  },
  mog: {
    id: "mog",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Rainbow reflective sunglasses.",
  },
  popcat: {
    id: "popcat",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Wide open mouth + megaphone.",
  },
  neiro: {
    id: "neiro",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Distinct from Doge outfit — cream hoodie + bone.",
  },
  brett: {
    id: "brett",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Blue frog + skateboard.",
  },
  andy: {
    id: "andy",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "MUST be green frog. Reject yellow dog.",
  },
  spx: {
    id: "spx",
    identityCorrect: null,
    modelQuality: "missing",
    propPresent: null,
    animation: null,
    notes: "Businessman + red arrow. Reject coin-head variant.",
  },
};

export function qaSummaryTable(): string {
  const rows = Object.values(CHARACTER_QA).map(
    (q) =>
      `| ${q.id} | ${q.identityCorrect ?? "—"} | ${q.modelQuality} | ${q.propPresent ?? "—"} | ${q.animation ?? "—"} |`,
  );
  return [
    "| Character | Correct Identity | Model Quality | Prop | Animation |",
    "|---|---|---|---|---|",
    ...rows,
  ].join("\n");
}
