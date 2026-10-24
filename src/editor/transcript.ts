import { round3, stableId } from "./math.ts";
import type { Transcript, TranscriptSegment, Word } from "./types.ts";

/** Durée minimale d'affichage d'un mot (Whisper renvoie parfois 10 ms). */
const MIN_WORD_SEC = 0.08;
/** Au-delà de cet écart entre deux mots, on considère qu'une nouvelle phrase commence. */
const SENTENCE_GAP_SEC = 0.7;

type WhisperEntry = { offsets?: { from: number; to: number }; text?: string; tokens?: { text?: string; p?: number }[] };

/**
 * Sous ce seuil de confiance (moyenne des probabilités des tokens Whisper du mot), le mot est signalé « à vérifier ».
 * Mesuré le 23/10/2026 sur 6 s de VIDEO 23 (medium q5_0) : mots mal reconnus 0,52 à 0,59 (« entrepuille »,
 * « péretrophique »), mots corrects 0,75 à 1,00 sauf le tout premier (« Faire », 0,55 : faux positif accepté).
 */
export const DOUBTFUL_CONFIDENCE = 0.6;
/** Confiance mise sur un mot corrigé ou confirmé à la main. */
export const CONFIRMED_CONFIDENCE = 1;

/** Confiance d'une entrée whisper.cpp (`-ojf`) : moyenne des probabilités de ses tokens de texte, ou null. */
export const tokenConfidence = (tokens: WhisperEntry["tokens"]): number | null => {
  const ps = (tokens ?? []).filter((t) => typeof t.p === "number" && !isSpecialToken(t.text ?? "") && /[\p{L}\p{N}]/u.test(t.text ?? "")).map((t) => t.p as number);
  return ps.length ? Math.round((ps.reduce((a, b) => a + b, 0) / ps.length) * 100) / 100 : null;
};

export type DoubtfulPassage = { firstWordId: string; lastWordId: string; start: number; end: number; text: string; minConfidence: number };

/** Passages consécutifs de mots peu sûrs (confiance mesurée sous le seuil). Rien n'est corrigé : ils sont signalés. */
export const doubtfulPassages = (words: Pick<Word, "id" | "text" | "start" | "end" | "confidence">[], threshold = DOUBTFUL_CONFIDENCE): DoubtfulPassage[] => {
  const out: DoubtfulPassage[] = [];
  let cur: typeof words = [];
  const close = () => {
    if (cur.length) out.push({ firstWordId: cur[0].id, lastWordId: cur[cur.length - 1].id, start: cur[0].start, end: cur[cur.length - 1].end, text: cur.map((w) => w.text).join(" "), minConfidence: Math.min(...cur.map((w) => w.confidence ?? 1)) });
    cur = [];
  };
  for (const w of words) {
    if (w.confidence !== null && w.confidence !== undefined && w.confidence < threshold) cur.push(w);
    else close();
  }
  close();
  return out;
};
type WhisperJson = { result?: { language?: string }; params?: { model?: string }; transcription?: WhisperEntry[] };

const isSpecialToken = (t: string) => /^\[_?[A-Z_]+_?\]$/.test(t.trim()) || /^\[.*\]$/.test(t.trim());

/**
 * Corrige les petites incohérences de timing sans inventer de précision :
 * ordre croissant, pas de chevauchement, durée minimale empruntée sur l'écart suivant si possible.
 */
export const sanitizeWords = (words: Word[]): Word[] => {
  const out = words
    .filter((w) => w.text.trim().length > 0 && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map((w) => ({ ...w, start: Math.max(0, w.start), end: Math.max(w.start, w.end) }))
    .sort((a, b) => a.start - b.start);
  for (let i = 0; i < out.length; i++) {
    const w = out[i];
    const prev = out[i - 1];
    const next = out[i + 1];
    if (next && w.end > next.start) w.end = next.start;
    if (w.end - w.start < MIN_WORD_SEC) {
      // 1. Allonger dans l'écart libre qui suit.
      const limit = next ? next.start : w.start + MIN_WORD_SEC;
      w.end = Math.max(w.end, Math.min(w.start + MIN_WORD_SEC, limit));
    }
    if (w.end - w.start < MIN_WORD_SEC && prev && w.start > prev.end) {
      // 2. Sinon reculer le début dans l'écart libre qui précède.
      w.start = Math.max(prev.end, w.end - MIN_WORD_SEC);
    }
    if (w.end - w.start < MIN_WORD_SEC && next && next.end - next.start > 2 * MIN_WORD_SEC) {
      // 3. Sinon partager le mot suivant : Whisper a collé deux mots au même instant.
      w.end = w.start + MIN_WORD_SEC;
      next.start = w.end;
      w.timing = "estimated";
      next.timing = next.timing === "manual" ? "manual" : "estimated";
    }
    w.start = round3(w.start);
    w.end = round3(w.end);
  }
  return out;
};

/** Répartit la durée d'un bloc de texte entre ses mots, proportionnellement au nombre de lettres. */
export const estimateWords = (text: string, start: number, end: number, idSeed: string): Word[] => {
  // Typographie française : « parti ! » → le signe isolé est rattaché au mot précédent.
  const tokens: string[] = [];
  for (const t of text.split(/\s+/).filter(Boolean)) {
    if (/^[\p{P}]+$/u.test(t) && tokens.length) tokens[tokens.length - 1] += ` ${t}`;
    else tokens.push(t);
  }
  if (tokens.length === 0) return [];
  const weights = tokens.map((t) => Math.max(1, t.replace(/[^\p{L}\p{N}]/gu, "").length));
  const total = weights.reduce((a, b) => a + b, 0);
  const span = Math.max(0, end - start);
  let cursor = start;
  return tokens.map((t, i) => {
    const d = (span * weights[i]) / total;
    const w: Word = {
      id: stableId("w", idSeed, i, t),
      text: t,
      start: round3(cursor),
      end: round3(cursor + d),
      confidence: null,
      timing: "estimated",
    };
    cursor += d;
    return w;
  });
};

/** Regroupe les mots en phrases (ponctuation forte ou longue pause). */
export const buildSegments = (words: Word[]): TranscriptSegment[] => {
  const segs: TranscriptSegment[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    segs.push({
      start: cur[0].start,
      end: cur[cur.length - 1].end,
      text: cur.map((w) => w.text).join(" "),
      wordIds: cur.map((w) => w.id),
    });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    if (prev && w.start - prev.end > SENTENCE_GAP_SEC) flush();
    cur.push(w);
    if (/[.!?…]$/.test(w.text)) flush();
  }
  flush();
  return segs;
};

/**
 * Lit le JSON de whisper.cpp (`-oj`). Avec `-ml 1 -sow`, chaque entrée est un mot avec ses
 * horodatages : on les garde (timing "whisper"). Si une entrée contient plusieurs mots
 * (transcription sans découpage au mot), leurs timings sont ESTIMÉS et signalés comme tels.
 */
export const parseWhisperJson = (raw: unknown): Transcript => {
  const json = raw as WhisperJson;
  if (!json || !Array.isArray(json.transcription)) {
    throw new Error("Fichier de transcription Whisper illisible : champ « transcription » absent.");
  }
  const words: Word[] = [];
  let estimated = 0;
  json.transcription.forEach((entry, idx) => {
    const text = (entry.text ?? "").trim();
    if (!text || isSpecialToken(text) || !entry.offsets) return;
    const start = entry.offsets.from / 1000;
    const end = entry.offsets.to / 1000;
    const parts = text.split(/\s+/).filter(Boolean);
    const prev = words[words.length - 1];
    if (/^[\p{P}]+$/u.test(text) && prev) {
      // Ponctuation isolée : rattachée au mot précédent (« rien » + « , » → « rien, »).
      prev.text += text;
      return;
    }
    const confidence = tokenConfidence(entry.tokens);
    if (parts.length === 1) {
      words.push({ id: stableId("w", idx, text, start), text, start, end, confidence, timing: "whisper" });
    } else {
      estimated += parts.length;
      words.push(...estimateWords(text, start, end, `seg${idx}`).map((w) => ({ ...w, confidence })));
    }
  });
  const clean = sanitizeWords(words);
  const warnings: string[] = [];
  if (clean.length === 0) warnings.push("Aucune parole reconnue dans l'audio.");
  if (estimated > 0) {
    warnings.push(`${estimated} mot(s) ont un timing estimé (Whisper n'a donné que le début et la fin de la phrase).`);
  }
  warnings.push("Les horodatages au mot de whisper.cpp sont approximatifs (souvent ± 0,1 à 0,3 s).");
  return {
    version: 1,
    language: json.result?.language ?? "fr",
    source: "whisper",
    model: json.params?.model ?? null,
    words: clean,
    segments: buildSegments(clean),
    edited: false,
    warnings,
    createdAt: new Date().toISOString(),
  };
};

const srtTime = (s: string) => {
  const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s.trim());
  if (!m) throw new Error(`Horodatage SRT invalide : « ${s} »`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, "0").slice(0, 3)) / 1000;
};

/** Importe un fichier SRT ou VTT. Les timings au mot sont estimés à l'intérieur de chaque bloc. */
export const parseSrt = (content: string): Transcript => {
  const blocks = content.replace(/\r/g, "").replace(/^WEBVTT.*\n/, "").split(/\n\s*\n/);
  const words: Word[] = [];
  blocks.forEach((block, bi) => {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx < 0) return;
    const [a, b] = lines[timeIdx].split("-->");
    const text = lines
      .slice(timeIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (text) words.push(...estimateWords(text, srtTime(a), srtTime(b.split(" ").filter(Boolean)[0]), `srt${bi}`));
  });
  if (words.length === 0) throw new Error("Aucun sous-titre trouvé dans le fichier importé.");
  const clean = sanitizeWords(words);
  return {
    version: 1,
    language: "fr",
    source: "import-srt",
    model: null,
    words: clean,
    segments: buildSegments(clean),
    edited: false,
    warnings: ["Transcription importée : les timings au mot sont estimés à l'intérieur de chaque sous-titre."],
    createdAt: new Date().toISOString(),
  };
};

/**
 * Applique une correction manuelle du texte d'un mot. Un mot vide est supprimé ; un texte qui
 * contient plusieurs mots est redécoupé dans le même intervalle (timings estimés).
 */
export const editWord = (t: Transcript, wordId: string, patch: { text?: string; start?: number; end?: number }): Transcript => {
  const words: Word[] = [];
  for (const w of t.words) {
    if (w.id !== wordId) {
      words.push(w);
      continue;
    }
    const start = patch.start ?? w.start;
    const end = patch.end ?? w.end;
    if (end < start) throw new Error("La fin d'un mot ne peut pas précéder son début.");
    const text = (patch.text ?? w.text).trim();
    if (!text) continue;
    const timing = patch.start !== undefined || patch.end !== undefined ? "manual" : w.timing;
    // Texte corrigé ou confirmé tel quel par l'utilisateur : il n'est plus « à vérifier ». L'identifiant et les
    // horodatages du mot sont conservés (un mot redécoupé reçoit des identifiants dérivés du sien).
    const confidence = patch.text !== undefined ? CONFIRMED_CONFIDENCE : w.confidence;
    const parts = text.split(/\s+/);
    if (parts.length === 1) words.push({ ...w, text, start, end, timing, confidence });
    else words.push(...estimateWords(text, start, end, w.id).map((x) => ({ ...x, confidence })));
  }
  const clean = sanitizeWords(words);
  return { ...t, words: clean, segments: buildSegments(clean), edited: true };
};
