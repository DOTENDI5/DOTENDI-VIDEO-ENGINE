import { applyManualCuts, emptyManualCuts } from "./manual-cuts.ts";
import { round3 } from "./math.ts";
import type { CutPlan, Interval, ManualCuts, SilenceMode, SilenceSettings } from "./types.ts";

/** Réglages de départ de chaque mode. "personnalise" garde les valeurs saisies. */
export const SILENCE_MODES: Record<Exclude<SilenceMode, "personnalise">, Omit<SilenceSettings, "enabled" | "mode">> = {
  // Conserve les pauses naturelles : seuls les longs silences sont raccourcis.
  prudent: {
    thresholdDb: -38,
    minSilenceSec: 0.7,
    paddingBeforeSec: 0.18,
    paddingAfterSec: 0.28,
    minKeepSec: 0.5,
    minCutSec: 0.15,
  },
  // Rythme serré pour les formats courts, avec des marges qui protègent quand même les mots.
  dynamique: {
    thresholdDb: -35,
    minSilenceSec: 0.32,
    paddingBeforeSec: 0.08,
    paddingAfterSec: 0.12,
    minKeepSec: 0.3,
    minCutSec: 0.1,
  },
};

/**
 * Lit la sortie de `ffmpeg -af silencedetect`. Un silence ouvert sans fin (il dure jusqu'à la fin
 * du fichier) est fermé sur la durée de la source.
 */
export const parseSilenceDetect = (stderr: string, sourceDuration: number): Interval[] => {
  const out: Interval[] = [];
  let open: number | null = null;
  const re = /silence_(start|end):\s*(-?[\d.]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stderr))) {
    const value = Math.max(0, Number(m[2]));
    if (!Number.isFinite(value)) continue;
    if (m[1] === "start") {
      open = value;
    } else if (open !== null) {
      if (value > open) out.push({ start: open, end: Math.min(value, sourceDuration) });
      open = null;
    }
  }
  if (open !== null && open < sourceDuration) out.push({ start: open, end: sourceDuration });
  return out;
};

const EPS = 0.001;

/** Complément d'une liste d'intervalles triés et disjoints dans [0, duration]. */
export const complement = (intervals: Interval[], duration: number): Interval[] => {
  const out: Interval[] = [];
  let cursor = 0;
  for (const iv of intervals) {
    if (iv.start > cursor + EPS) out.push({ start: cursor, end: iv.start });
    cursor = Math.max(cursor, iv.end);
  }
  if (cursor < duration - EPS) out.push({ start: cursor, end: duration });
  return out;
};

const sortMerge = (intervals: Interval[]): Interval[] => {
  const sorted = [...intervals].filter((i) => i.end > i.start).sort((a, b) => a.start - b.start);
  const out: Interval[] = [];
  for (const iv of sorted) {
    const last = out[out.length - 1];
    if (last && iv.start <= last.end + EPS) last.end = Math.max(last.end, iv.end);
    else out.push({ ...iv });
  }
  return out;
};

/**
 * Transforme les silences détectés en plan de coupe.
 * - Un silence en début de vidéo est coupé jusqu'à `paddingBefore` avant la parole.
 * - Un silence en fin de vidéo est coupé à partir de `paddingAfter` après la parole.
 * - Ailleurs, on garde `paddingAfter` après la fin de parole et `paddingBefore` avant la reprise.
 * - Un segment conservé trop court est fusionné avec le suivant (on annule la coupe entre eux)
 *   plutôt que supprimé : on ne jette jamais de parole pour respecter une durée minimale.
 * - Les coupes manuelles s'appliquent ENSUITE (même si la suppression automatique est désactivée) :
 *   aucune règle automatique ne peut annuler une action de l'utilisateur.
 */
export const computeCutPlan = (silences: Interval[], sourceDuration: number, s: SilenceSettings, manual: ManualCuts = emptyManualCuts(), frameSec = 1 / 30): CutPlan => {
  const full: CutPlan = { kept: [{ start: 0, end: sourceDuration }], removed: [], sourceDuration };
  if (sourceDuration <= 0) return full;
  const auto = s.enabled ? autoCuts(silences, sourceDuration, s) : [];
  const removed = applyManualCuts(auto, manual, sourceDuration, frameSec);
  const kept = complement(removed, sourceDuration);
  // Aucune coupe : durée exacte, non arrondie (comportement d'avant les coupes manuelles).
  // Tout serait coupé (fichier sans parole détectée, ou tout supprimé à la main) : pas de vidéo vide.
  if (removed.length === 0 || kept.length === 0) return full;
  return {
    kept: kept.map((k) => ({ start: round3(k.start), end: round3(k.end) })),
    removed: removed.map((r) => ({ start: round3(r.start), end: round3(r.end) })),
    sourceDuration,
  };
};

/** Coupes automatiques seules (silences + marges + fusion des segments trop courts). */
const autoCuts = (silences: Interval[], sourceDuration: number, s: SilenceSettings): Interval[] => {
  let removed: Interval[] = [];
  for (const sil of sortMerge(silences)) {
    const start = Math.max(0, sil.start);
    const end = Math.min(sourceDuration, sil.end);
    if (end - start < s.minSilenceSec) continue;
    const atStart = start <= EPS;
    const atEnd = end >= sourceDuration - EPS;
    const cutStart = atStart ? 0 : start + s.paddingAfterSec;
    const cutEnd = atEnd ? sourceDuration : end - s.paddingBeforeSec;
    if (cutEnd - cutStart >= s.minCutSec) removed.push({ start: cutStart, end: cutEnd });
  }
  removed = sortMerge(removed);

  // Fusion des segments conservés trop courts avec leur voisin.
  let changed = true;
  while (changed) {
    changed = false;
    const kept = complement(removed, sourceDuration);
    for (const k of kept) {
      if (k.end - k.start >= s.minKeepSec) continue;
      // Coupe qui suit ce segment (sinon celle qui le précède).
      const nextCut = removed.findIndex((r) => Math.abs(r.start - k.end) < EPS);
      const prevCut = removed.findIndex((r) => Math.abs(r.end - k.start) < EPS);
      const idx = nextCut >= 0 && removed[nextCut].end < sourceDuration - EPS ? nextCut : prevCut >= 0 && removed[prevCut].start > EPS ? prevCut : -1;
      if (idx >= 0) {
        removed.splice(idx, 1);
        changed = true;
        break;
      }
    }
  }

  // Tout serait coupé (fichier sans parole détectée) : aucune coupe automatique.
  return complement(removed, sourceDuration).length ? removed : [];
};
