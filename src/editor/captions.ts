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

/** Petits mots qui ne terminent jamais une page ni une ligne : ils restent avec le mot qui les suit. */
const LEADING_WORDS = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "un", "une", "a", "au", "aux", "et", "en", "ou", "pour", "par", "sur", "avec", "son", "sa", "ses", "ton", "ta", "tes", "votre", "vos", "notre", "nos", "mon", "ma", "mes", "leur", "leurs", "ce", "cet", "cette", "ces", "qui", "que", "plus", "tres"]);
const NUMBER = /^\d+([.,]\d+)?%?$/;
const ACRONYM = /^[A-ZÀ-Ü]{2,}$/;
const CAPITALIZED = /^[A-ZÀ-Ü]/;

/**
 * Marque `glue` sur chaque mot qui doit rester avec le suivant : sigle + nom propre (« DR Studio »), nombre + unité
 * (« 10 secondes »), petit mot + mot qu'il introduit (« de votre »), expressions du projet (`keepTogether`).
 * Jamais à travers une fin de phrase.
 */
export const markGlue = (words: CaptionWord[], keepTogether: string[]) => {
  const norm = words.map((w) => normalizeWord(w.text));
  const exprs = keepTogether.map((e) => e.split(/\s+/).map(normalizeWord).filter(Boolean)).filter((e) => e.length > 1);
  for (let i = 0; i < words.length - 1; i++) {
    const w = words[i];
    const next = words[i + 1];
    if (/[.!?…]$/.test(w.text)) continue;
    const bare = w.text.replace(/[,;:]$/, "");
    if (bare !== w.text) continue; // une virgule est une coupure naturelle
    if ((ACRONYM.test(bare) && CAPITALIZED.test(next.text)) || (NUMBER.test(bare) && /^\p{L}/u.test(next.text)) || LEADING_WORDS.has(norm[i].replace(/'$/, ""))) w.glue = true;
  }
  for (const e of exprs) {
    for (let i = 0; i + e.length <= words.length; i++) {
      if (e.every((x, j) => norm[i + j] === x)) for (let j = 0; j < e.length - 1; j++) words[i + j].glue = true;
    }
  }
  return words;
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
      text: w.text,
      start: iv.start,
      end: iv.end,
      emphasis: isKeyword(w.text, s.keywords),
      estimated: w.timing === "estimated",
    });
  }

  // Soudures calculées sur le texte d'origine (en capitales, tout mot ressemblerait à un sigle), puis casse appliquée.
  markGlue(mapped, s.keepTogether ?? []);
  if (s.uppercase) for (const w of mapped) w.text = w.text.toLocaleUpperCase("fr-FR");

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
    if (prev && w.start - prev.end > PAGE_GAP_SEC) flush();
    else if (prev && tooLong) {
      if (!prev.glue || s.style === "motParMot") flush();
      else {
        // Le mot précédent est soudé à celui-ci : la fin soudée de la page passe sur la page suivante.
        let k = cur.length - 1;
        while (k > 0 && cur[k - 1].glue) k--;
        if (k > 0) {
          const tail = cur.slice(k);
          cur = cur.slice(0, k);
          flush();
          cur = tail;
        }
        // Page entièrement soudée (expression plus longue que la page) : on la laisse dépasser.
      }
    }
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
  const withGlue = splitLinesWith(words, maxChars, true);
  if (withGlue.length <= 2) return withGlue;
  // Règle DOTENDI : deux lignes maximum. Si la soudure des mots fait déborder sur une 3e ligne
  // (ex. « SI / VOTRE ENTREPRISE / EST »), on retombe sur un découpage simple quand il tient en moins de lignes.
  const plain = splitLinesWith(words, maxChars, false);
  return plain.length < withGlue.length ? plain : withGlue;
};

const splitLinesWith = (words: CaptionWord[], maxChars: number, carryGlue: boolean): CaptionWord[][] => {
  const lines: CaptionWord[][] = [];
  let line: CaptionWord[] = [];
  let len = 0;
  for (const w of words) {
    const add = (line.length ? 1 : 0) + w.text.length;
    if (line.length && len + add > maxChars) {
      // Un mot soudé au suivant (« DR » de « DR Studio », « de ») descend avec lui sur la ligne suivante.
      const carried: CaptionWord[] = [];
      while (carryGlue && line.length > 1 && line[line.length - 1].glue) carried.unshift(line.pop()!);
      lines.push(line);
      line = carried;
      len = carried.reduce((n, x, i) => n + (i ? 1 : 0) + x.text.length, 0);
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
