// Étalonnage dans le plan : quels médias doivent être étalonnés, et substitution par les versions
// préparées par FFmpeg. Fonction pure, utilisée par l'aperçu ET le rendu (même résultat).
import type { ColorGrade, EditPlan, MediaRef, ProjectSettings } from "./types.ts";

/** Intensité arrondie au pour cent : c'est la valeur réellement appliquée (aperçu, cache, rendu). */
export const gradeIntensity = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * 100) / 100;

export const gradeKey = (media: MediaRef, lut: MediaRef, intensity: number) => `${media.kind}:${media.path}|${lut.path}|${gradeIntensity(intensity).toFixed(2)}`;

export type GradedEntry = { key: string; file: string };

export type GradeNeed = { target: "principal" | string; media: MediaRef; mediaType: "video" | "image"; lut: MediaRef; intensity: number; key: string };

const active = (g: ColorGrade | undefined): g is ColorGrade & { lut: MediaRef } => Boolean(g && g.enabled && g.lut && gradeIntensity(g.intensity) > 0);

/** Liste des médias à étalonner (vidéo principale et chaque B-roll, indépendamment). */
export const gradingNeeds = (s: ProjectSettings, source: MediaRef): GradeNeed[] => {
  const needs: GradeNeed[] = [];
  if (active(s.color)) needs.push({ target: "principal", media: source, mediaType: "video", lut: s.color.lut, intensity: gradeIntensity(s.color.intensity), key: gradeKey(source, s.color.lut, s.color.intensity) });
  for (const b of s.brolls) {
    if (active(b.color)) needs.push({ target: b.id, media: b.media, mediaType: b.mediaType, lut: b.color.lut, intensity: gradeIntensity(b.color.intensity), key: gradeKey(b.media, b.color.lut, b.color.intensity) });
  }
  return needs;
};

/**
 * Remplace les médias par leurs versions étalonnées disponibles. Les besoins non préparés sont
 * renvoyés dans `missing` : l'aperçu montre alors l'original (et le dit), le rendu les prépare.
 */
export const applyGrading = (plan: EditPlan, s: ProjectSettings, graded: GradedEntry[]): { plan: EditPlan; missing: GradeNeed[] } => {
  const needs = gradingNeeds(s, plan.source.media);
  const byKey = new Map(graded.map((g) => [g.key, g.file]));
  const missing = needs.filter((n) => !byKey.has(n.key));
  const ref = (n: GradeNeed | undefined): MediaRef | null => (n && byKey.has(n.key) ? { kind: "project", path: byKey.get(n.key)! } : null);
  const main = ref(needs.find((n) => n.target === "principal"));
  return {
    plan: {
      ...plan,
      source: main ? { ...plan.source, media: main } : plan.source,
      brolls: plan.brolls.map((b) => {
        const r = ref(needs.find((n) => n.target === b.id));
        return r ? { ...b, media: r } : b;
      }),
    },
    missing,
  };
};
