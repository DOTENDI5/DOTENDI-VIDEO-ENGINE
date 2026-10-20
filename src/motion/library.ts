// DR STUDIO Motion Library — point d'entrée unique : références (consultables), presets (exécutables),
// validation et plan d'animation. Frontière claire :
//   bibliothèque (références + définitions de presets)  →  personnalisation (MotionParams validés)
//   →  plan déterministe (MotionPlan)  →  rendu (composition Remotion « MotionPreset », ScenesLayer existant).
import type { AssetFont } from "../editor/asset-fonts.ts";
import { type MotionPlan, RECETTE_PRESET, planRecette, recetteDefaults } from "./presets/recette-etapes.ts";
import { MOTION_REFERENCES, type MotionReference } from "./references.ts";
import { type MotionFont, type MotionParams, type ValidationResult, validateMotionParams } from "./schema.ts";

export type { MotionPlan } from "./presets/recette-etapes.ts";

export type MotionPresetDefinition = {
  id: string;
  /** Référence dont le preset est tiré ; null = preset maison DR STUDIO. */
  referenceId: string | null;
  name: string;
  durationSec: [number, number];
  texts: Record<string, { max: number; required: boolean; label: string }>;
  items: { min: number; max: number; label: string } | null;
  defaults: () => MotionParams;
  plan: (p: MotionParams) => MotionPlan;
};

/** Presets réellement exécutables. Ajouter un preset = ajouter une entrée ici (données + plan pur testé). */
export const MOTION_PRESETS: MotionPresetDefinition[] = [{ ...RECETTE_PRESET, defaults: recetteDefaults, plan: planRecette }];

export const referenceById = (id: string): MotionReference | undefined => MOTION_REFERENCES.find((r) => r.id === id);
export const presetById = (id: string): MotionPresetDefinition | undefined => MOTION_PRESETS.find((p) => p.id === id);

/** En dessous de cet écart, deux apparitions successives ne se distinguent plus à l'œil. */
export const MIN_ITEM_GAP_SEC = 0.25;

/** Valide des paramètres pour leur preset ; preset inconnu → refus. */
export const validateForPreset = (raw: unknown): ValidationResult => {
  const id = typeof raw === "object" && raw !== null ? (raw as { presetId?: unknown }).presetId : undefined;
  const preset = typeof id === "string" ? presetById(id) : undefined;
  if (!preset) return { ok: false, errors: [`Preset inconnu ou non exécutable : ${String(id)}.`] };
  return validateMotionParams(raw, preset);
};

/** Plan d'animation à partir de paramètres NON vérifiés : validation obligatoire avant tout rendu. */
export const planFromParams = (raw: unknown): { plan: MotionPlan; warnings: string[] } | { errors: string[] } => {
  const v = validateForPreset(raw);
  if (!v.ok) return { errors: v.errors };
  const plan = presetById(v.params.presetId)!.plan(v.params);
  const warnings = [...v.warnings];
  // Écart minimal entre deux apparitions : en dessous, la liste semble apparaître d'un bloc.
  for (const sc of plan.scenes) {
    const t = sc.itemTimes ?? [];
    if (t.some((x, i) => i > 0 && x - t[i - 1] < MIN_ITEM_GAP_SEC)) warnings.push(`Les éléments apparaissent presque en même temps (moins de ${MIN_ITEM_GAP_SEC} s d'écart) : allongez la durée ou réduisez la liste.`);
  }
  return { plan, warnings };
};

/** Fichiers des polices autorisées (public/assets/fonts, OFL), chargés par AssetFonts avant le dessin. */
const FACES: Record<MotionFont, [string, number][]> = {
  Archivo: [["Archivo/Archivo-Regular.ttf", 400], ["Archivo/Archivo-Medium.ttf", 500], ["Archivo/Archivo-SemiBold.ttf", 600], ["Archivo/Archivo-Bold.ttf", 700], ["Archivo/Archivo-ExtraBold.ttf", 800], ["Archivo/Archivo-Black.ttf", 900]],
  "Archivo Condensed": [["Archivo/Archivo_Condensed-Medium.ttf", 500], ["Archivo/Archivo_Condensed-Bold.ttf", 700]],
  Anton: [["Anton/Anton-Regular.ttf", 400]],
  "Playfair Display": [["Playfair.ttf", 400]],
  Cinzel: [["Cinzel/Cinzel-Regular.ttf", 400], ["Cinzel/Cinzel-SemiBold.ttf", 600], ["Cinzel/Cinzel-Bold.ttf", 700]],
};
export const motionFontFaces = (families: string[]): AssetFont[] =>
  [...new Set(families)].flatMap((f) => (FACES[f as MotionFont] ?? []).map(([file, weight]) => ({ family: f, weight, style: "normal" as const, path: `assets/fonts/dr-studio/${file}`, measured: true })));
