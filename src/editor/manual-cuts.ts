// Coupes manuelles : opérations pures sur des listes d'intervalles en temps SOURCE.
// Invariants (assurés par `normalizeManualCuts`) : intervalles finis, ≥ 0, triés, fusionnés, et les
// listes « removed » et « restored » sont disjointes — chaque action efface l'action contraire sur
// son intervalle, donc la dernière action de l'utilisateur gagne toujours.
import { round3 } from "./math.ts";
import type { Interval, ManualCuts, Word } from "./types.ts";

/** Plus petite durée gardée en mémoire (en dessous : clic accidentel, bruit d'arrondi). */
const MIN_LEN = 0.01;
/** Garde-fou contre un fichier de projet corrompu ou démesuré. */
export const MAX_MANUAL_INTERVALS = 500;
/** Durée maximale acceptée pour un instant (24 h). */
const MAX_SEC = 86_400;
/** Un morceau conservé plus court que ceci entre deux coupes serait un flash d'image : il est coupé aussi. */
export const MIN_KEPT_SLIVER_SEC = 0.1;
/** Débord autorisé dans le silence voisin quand on coupe un passage de mots (horodatages approximatifs). */
export const PASSAGE_MARGIN_SEC = 0.15;

export const emptyManualCuts = (): ManualCuts => ({ removed: [], restored: [] });

/** Trie et fusionne des intervalles (copie ; les intervalles qui se touchent sont réunis). */
export const mergeIntervals = (list: Interval[]): Interval[] => {
  const out: Interval[] = [];
  for (const iv of [...list].sort((a, b) => a.start - b.start)) {
    const last = out.at(-1);
    if (last && iv.start <= last.end + 1e-9) last.end = Math.max(last.end, iv.end);
    else out.push({ start: iv.start, end: iv.end });
  }
  return out;
};

/** a − b : parties de a non couvertes par b. */
export const subtractIntervals = (a: Interval[], b: Interval[]): Interval[] => {
  const cut = mergeIntervals(b);
  const out: Interval[] = [];
  for (const iv of mergeIntervals(a)) {
    let start = iv.start;
    for (const c of cut) {
      if (c.end <= start || c.start >= iv.end) continue;
      if (c.start > start) out.push({ start, end: c.start });
      start = Math.max(start, c.end);
      if (start >= iv.end) break;
    }
    if (start < iv.end) out.push({ start, end: iv.end });
  }
  return out;
};

const isInterval = (v: unknown): v is Interval =>
  typeof v === "object" && v !== null && Number.isFinite((v as Interval).start) && Number.isFinite((v as Interval).end);

const cleanList = (raw: unknown): Interval[] =>
  mergeIntervals(
    (Array.isArray(raw) ? raw : [])
      .filter(isInterval)
      .map((iv) => ({ start: round3(Math.min(MAX_SEC, Math.max(0, iv.start))), end: round3(Math.min(MAX_SEC, Math.max(0, iv.end))) }))
      .filter((iv) => iv.end - iv.start >= MIN_LEN),
  ).slice(0, MAX_MANUAL_INTERVALS);

/** Valide des coupes manuelles lues d'un fichier ou reçues de l'interface ; absent ou invalide → listes vides. */
export const normalizeManualCuts = (raw: unknown): ManualCuts => {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Partial<ManualCuts>;
  const restored = cleanList(r.restored);
  // En cas de recouvrement dans un fichier modifié à la main, la restauration l'emporte (on ne jette pas de parole).
  return { removed: subtractIntervals(cleanList(r.removed), restored).filter((iv) => iv.end - iv.start >= MIN_LEN), restored };
};

/** Supprime un passage : il est ajouté aux coupes et retiré des restaurations. */
export const cutPassage = (m: ManualCuts, iv: Interval): ManualCuts =>
  normalizeManualCuts({ removed: [...m.removed, iv], restored: subtractIntervals(m.restored, [iv]) });

/** Restaure un passage : il est retiré des coupes manuelles et protégé des coupes automatiques. */
export const restorePassage = (m: ManualCuts, iv: Interval): ManualCuts =>
  normalizeManualCuts({ removed: subtractIntervals(m.removed, [iv]), restored: [...m.restored, iv] });

/**
 * Coupes finales = (coupes automatiques ∪ coupes manuelles) − restaurations, bornées à [0, durée].
 * Puis : un morceau gardé de moins de MIN_KEPT_SLIVER_SEC coincé entre deux coupes est coupé aussi (sauf
 * s'il a été restauré exprès) ; un reste de coupe plus court qu'une image est abandonné.
 */
export const applyManualCuts = (autoRemoved: Interval[], manual: ManualCuts, duration: number, frameSec = 1 / 30): Interval[] => {
  // Sans action manuelle : coupes automatiques strictement inchangées (anciens projets identiques).
  if (!manual.removed.length && !manual.restored.length) return autoRemoved;
  const clip = (l: Interval[]) => l.map((iv) => ({ start: Math.max(0, iv.start), end: Math.min(duration, iv.end) })).filter((iv) => iv.end > iv.start);
  const restored = clip(manual.restored);
  let removed = subtractIntervals(mergeIntervals(clip([...autoRemoved, ...manual.removed])), restored).filter((iv) => iv.end - iv.start >= frameSec);
  const slivers: Interval[] = [];
  for (let i = 1; i < removed.length; i++) {
    const gap = { start: removed[i - 1].end, end: removed[i].start };
    if (gap.end - gap.start < MIN_KEPT_SLIVER_SEC && !restored.some((r) => r.start < gap.end && r.end > gap.start)) slivers.push(gap);
  }
  if (slivers.length) removed = mergeIntervals([...removed, ...slivers]);
  return removed;
};

/**
 * Intervalle source d'un passage de mots (indices inclus, dans l'ordre de la transcription). Les
 * horodatages au mot étant approximatifs, la coupe déborde dans le silence voisin, jusqu'au milieu de
 * l'écart avec le mot voisin et au plus de PASSAGE_MARGIN_SEC : on ne mord jamais sur un mot gardé.
 */
export const passageInterval = (words: Word[], a: number, b: number, duration: number): Interval | null => {
  const i = Math.max(0, Math.min(a, b));
  const j = Math.min(words.length - 1, Math.max(a, b));
  if (!words.length || i > j) return null;
  const prev = words[i - 1];
  const next = words[j + 1];
  const first = words[i].start;
  const last = words[j].end;
  const start = Math.max(prev ? (prev.end + first) / 2 : 0, first - PASSAGE_MARGIN_SEC, prev ? prev.end : 0);
  const end = Math.min(next ? (last + next.start) / 2 : duration, last + PASSAGE_MARGIN_SEC, next ? next.start : duration);
  return end > start ? { start: round3(start), end: round3(end) } : null;
};

/** Part de l'intervalle couverte par une liste d'intervalles (0..1). */
export const coverage = (iv: Interval, list: Interval[]) => {
  const len = iv.end - iv.start;
  if (len <= 0) return 0;
  const inside = list.reduce((s, r) => s + Math.max(0, Math.min(r.end, iv.end) - Math.max(r.start, iv.start)), 0);
  return Math.min(1, inside / len);
};
