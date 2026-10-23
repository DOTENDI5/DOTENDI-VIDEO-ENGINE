import { normalizeWord } from "./math.ts";
import { mapInterval } from "./timeline.ts";
import type { CaptionPage, CaptionSettings, CaptionWord, Timeline, Word } from "./types.ts";

/** Une pause plus longue que ceci (dans le montage) commence une nouvelle page de sous-titres. */
const PAGE_GAP_SEC = 0.45;

export const isKeyword = (text: string, keywords: string[]) => {
  const n = normalizeWord(text);
  if (!n) return false;
  if (/\d/.test(n)) return true; // chiffres et montants
  if (/!$/.test(text.trim())) return true;
  return keywords.some((k) => normalizeWord(k) === n);
};

/**
 * Convertit les mots (chronologie source) vers le montage, puis les regroupe en pages courtes.
 * Les mots entièrement coupés disparaissent ; le nombre est renvoyé pour être signalé.
 */
export const buildCaptionPages = (
  words: Word[],
  tl: Timeline,
  s: CaptionSettings,
): { pages: CaptionPage[]; droppedWords: number } => {
  const mapped: CaptionWord[] = [];
  let droppedWords = 0;
  for (const w of words) {
    const iv = mapInterval(tl, w.start, w.end);
    if (!iv) {
      droppedWords++;
      continue;
    }
    mapped.push({
      text: s.uppercase ? w.text.toLocaleUpperCase("fr-FR") : w.text,
      start: iv.start,
      end: iv.end,
      emphasis: isKeyword(w.text, s.keywords),
      estimated: w.timing === "estimated",
    });
  }

  const maxWords = s.style === "motParMot" ? 1 : Math.max(1, s.maxWordsPerPage);
  const pages: CaptionPage[] = [];
  let cur: CaptionWord[] = [];
  const chars = (ws: CaptionWord[]) => ws.reduce((n, w) => n + w.text.length + 1, 0) - 1;
  const flush = () => {
    if (cur.length) pages.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur });
    cur = [];
  };
  for (const w of mapped) {
    const prev = cur[cur.length - 1];
    const tooLong =
      cur.length >= maxWords ||
      (cur.length > 0 && chars([...cur, w]) > s.maxCharsPerLine * 2) ||
      (cur.length > 0 && w.end - cur[0].start > s.maxPageDurationSec);
    if (prev && (tooLong || w.start - prev.end > PAGE_GAP_SEC)) flush();
    cur.push(w);
    if (/[.!?…]$/.test(w.text)) flush();
  }
  flush();

  // Chaque page reste affichée jusqu'à la suivante si l'écart est court (évite le clignotement).
  for (let i = 0; i < pages.length - 1; i++) {
    const gap = pages[i + 1].start - pages[i].end;
    if (gap > 0 && gap < 0.3) pages[i].end = pages[i + 1].start;
  }
  return { pages, droppedWords };
};

/** Découpe une page en lignes d'au plus `maxChars` caractères (un mot trop long reste seul). */
export const splitLines = (words: CaptionWord[], maxChars: number): CaptionWord[][] => {
  const lines: CaptionWord[][] = [];
  let line: CaptionWord[] = [];
  let len = 0;
  for (const w of words) {
    const add = (line.length ? 1 : 0) + w.text.length;
    if (line.length && len + add > maxChars) {
      lines.push(line);
      line = [];
      len = 0;
    }
    line.push(w);
    len += (line.length > 1 ? 1 : 0) + w.text.length;
  }
  if (line.length) lines.push(line);
  return lines;
};

/** Zones de sécurité (fraction de l'image) couvertes par l'interface des applications. */
export const SAFE_ZONES = {
  vertical: { top: 0.1, bottom: 0.2, left: 0.06, right: 0.12 },
  horizontal: { top: 0.06, bottom: 0.1, left: 0.05, right: 0.05 },
  carre: { top: 0.06, bottom: 0.12, left: 0.06, right: 0.06 },
} as const;

/** Ramène la position verticale demandée dans la zone sûre. */
export const clampCaptionY = (positionY: number, zone: { top: number; bottom: number }, blockFraction: number) =>
  Math.min(1 - zone.bottom - blockFraction / 2, Math.max(zone.top + blockFraction / 2, positionY));

/**
 * Découpage d'une page pour le style « éditorial » : mots avant le mot clé (petite ligne), mot clé (très grand),
 * mots après (italique qui chevauche). Mot clé = premier mot mis en évidence ; sans mot mis en évidence, pas de mot
 * clé (ligne sobre) : on n'invente pas d'importance.
 */
export const editorialParts = (words: CaptionWord[]): { before: CaptionWord[]; key: CaptionWord | null; after: CaptionWord[] } => {
  const i = words.findIndex((w) => w.emphasis);
  if (i < 0) return { before: words, key: null, after: [] };
  return { before: words.slice(0, i), key: words[i], after: words.slice(i + 1) };
};
