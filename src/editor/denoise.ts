// Réduction du bruit de fond de la voix (non destructive). Fonction pure partagée par l'aperçu et
// le rendu : quel traitement appliquer, et substitution de la vidéo principale par sa version
// traitée (même vidéo, piste audio filtrée par FFmpeg). L'original n'est jamais modifié.
import type { EditPlan, MediaRef, ProjectSettings } from "./types.ts";

export type DenoiseMode = "off" | "moderee" | "forte";

/**
 * Filtres FFmpeg (afftdn, intégré à FFmpeg : aucun modèle à télécharger). Mesuré sur une voix réelle
 * + bruit rose à -40 dB (bruit pendant les silences / niveau de la voix) :
 *   original -40,4 / -16,1 dB · modéré -50,5 / -16,2 dB · fort -60,4 / -16,3 dB.
 * Un traitement fort peut adoucir les consonnes et créer des artefacts : à écouter.
 */
export const DENOISE_FILTERS: Record<Exclude<DenoiseMode, "off">, string> = {
  moderee: "highpass=f=80,afftdn=nr=12:nf=-35:tn=1",
  forte: "highpass=f=90,afftdn=nr=40:nf=-25:tn=1,lowpass=f=12000",
};

export const DENOISE_LABELS: Record<DenoiseMode, string> = {
  off: "Désactivée (son original)",
  moderee: "Modérée (bruit de fond -10 dB environ)",
  forte: "Forte (bruit de fond -20 dB environ)",
};

export const denoiseKey = (media: MediaRef, mode: Exclude<DenoiseMode, "off">) => `${media.kind}:${media.path}|${mode}`;

export type DenoiseNeed = { media: MediaRef; mode: Exclude<DenoiseMode, "off">; key: string };
export type DenoisedEntry = { key: string; file: string };

/** Traitement nécessaire pour la vidéo principale (entrée = originale ou version étalonnée). */
export const denoiseNeed = (s: ProjectSettings, main: MediaRef, hasAudio: boolean): DenoiseNeed | null => {
  const mode = s.audio.denoise;
  if (mode === "off" || !hasAudio) return null;
  return { media: main, mode, key: denoiseKey(main, mode) };
};

/** Remplace la vidéo principale par sa version traitée si elle est prête ; sinon la signale. */
export const applyDenoise = (plan: EditPlan, s: ProjectSettings, done: DenoisedEntry[]): { plan: EditPlan; missing: DenoiseNeed | null } => {
  const need = denoiseNeed(s, plan.source.media, plan.source.info.hasAudio);
  if (!need) return { plan, missing: null };
  const file = done.find((d) => d.key === need.key)?.file;
  if (!file) return { plan, missing: need };
  return { plan: { ...plan, source: { ...plan.source, media: { kind: "project", path: file } } }, missing: null };
};
