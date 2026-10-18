/**
 * Historique annuler / rétablir des réglages d'un projet (fonctions pures, testées).
 *
 * - Chaque modification empile l'état PRÉCÉDENT ; une nouvelle modification efface le « rétablir ».
 * - Les modifications rapprochées (glissement d'un curseur, frappe) sont regroupées : une seule étape
 *   tant qu'elles arrivent à moins de `groupMs` les unes des autres.
 * - Taille bornée (`limit`) : les étapes les plus anciennes sont oubliées.
 */
export type History<T> = { past: T[]; future: T[]; lastAt: number | null };

export const HISTORY_GROUP_MS = 800;
export const HISTORY_LIMIT = 100;

export const emptyHistory = <T>(): History<T> => ({ past: [], future: [], lastAt: null });

/** Enregistre une modification : `previous` est l'état avant le changement, `at` l'heure en ms. */
export const recordChange = <T>(h: History<T>, previous: T, at: number, groupMs = HISTORY_GROUP_MS, limit = HISTORY_LIMIT): History<T> => {
  const grouped = h.lastAt !== null && at - h.lastAt >= 0 && at - h.lastAt < groupMs && h.past.length > 0;
  if (grouped) return { past: h.past, future: [], lastAt: at };
  const past = [...h.past, previous];
  return { past: past.length > limit ? past.slice(past.length - limit) : past, future: [], lastAt: at };
};

/** Annule : renvoie l'état à afficher et le nouvel historique, ou null s'il n'y a rien à annuler. */
export const undo = <T>(h: History<T>, current: T): { value: T; history: History<T> } | null => {
  if (!h.past.length) return null;
  const value = h.past[h.past.length - 1];
  return { value, history: { past: h.past.slice(0, -1), future: [current, ...h.future], lastAt: null } };
};

/** Rétablit : inverse de `undo`, ou null s'il n'y a rien à rétablir. */
export const redo = <T>(h: History<T>, current: T): { value: T; history: History<T> } | null => {
  if (!h.future.length) return null;
  const [value, ...future] = h.future;
  return { value, history: { past: [...h.past, current], future, lastAt: null } };
};

/** Raccourci clavier → action, en laissant le texte en cours de saisie à l'annulation native du navigateur. */
export const historyShortcut = (e: { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }, editingText: boolean): "undo" | "redo" | null => {
  if (editingText || e.altKey || !(e.ctrlKey || e.metaKey)) return null;
  const k = e.key.toLowerCase();
  if (k === "z") return e.shiftKey ? "redo" : "undo";
  if (k === "y" && !e.shiftKey) return "redo";
  return null;
};
