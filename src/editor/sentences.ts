// Phrases du discours (fonction pure). Whisper rend souvent un bloc sans ponctuation : une phrase se termine sur
// la ponctuation finale, sur une pause, ou — heuristique — avant un mot à majuscule initiale qui ne suit ni une
// virgule ni un sigle. Sert aux zooms (un zoom tient jusqu'à la fin de SA phrase) et au découpage des segments
// utilisés par la sélection des inserts (scripts/studio-segments.ts).

export type TimedWord = { id?: string; text: string; start: number; end: number };
export type SentenceCut = "ponctuation" | "pause" | "majuscule" | "fin";
export type Sentence<W extends TimedWord = TimedWord> = { start: number; end: number; words: W[]; cut: SentenceCut };

export const SENTENCE_PAUSE_SEC = 0.3;
const SENTENCE_END = /[.!?…]["»)]?$/;
/** Mot qui commence par une majuscule suivie d'une minuscule (« Montrez ») ; un sigle (« DR ») ne compte pas. */
const capitalStart = (w: string) => /^[A-ZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸ][a-zà-ÿ'’-]/.test(w);
/** Sigle : au moins deux capitales (« DR », « SARL », « PME »). */
export const isAcronym = (w: string) => /^[A-ZÀ-Ü]{2,}[.,]?$/.test(w);

/**
 * La coupe sur majuscule ne sert que si Whisper n'a (presque) pas ponctué : dans un texte ponctué, une majuscule en
 * milieu de phrase est un nom propre (« sur ta page Facebook », mesuré sur VIDEO 16). Seuil : moins d'une fin de
 * phrase ponctuée pour 40 mots.
 */
export const needsCapitalCuts = (words: TimedWord[]) => words.filter((w) => SENTENCE_END.test(w.text)).length < words.length / 40;

export const splitSentences = <W extends TimedWord>(words: W[], pauseSec = SENTENCE_PAUSE_SEC): Sentence<W>[] => {
  const out: Sentence<W>[] = [];
  let cur: W[] = [];
  const capitals = needsCapitalCuts(words);
  const close = (cut: SentenceCut) => {
    if (cur.length) out.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur, cut });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (prev && cur.length) {
      if (w.start - prev.end >= pauseSec) close("pause");
      // Pas de coupe après une virgule ni après un sigle (« DR Studio », « SARL Ndiaye »).
      else if (capitals && capitalStart(w.text) && !/,$/.test(prev.text) && !isAcronym(prev.text)) close("majuscule");
    }
    cur.push(w);
    if (SENTENCE_END.test(w.text)) close("ponctuation");
  });
  close("fin");
  return out;
};

/**
 * Fin de la phrase qui contient l'instant t (ou null si t tombe hors de toute phrase). Un instant pile sur une
 * frontière appartient à la phrase qui COMMENCE (le mot-clé qui ouvre une phrase tient jusqu'à la fin de celle-ci).
 */
export const sentenceEndAt = (sentences: Sentence[], t: number) =>
  (sentences.find((s) => t >= s.start - 1e-6 && t < s.end - 1e-6) ?? sentences.find((s) => Math.abs(t - s.end) <= 1e-6))?.end ?? null;
