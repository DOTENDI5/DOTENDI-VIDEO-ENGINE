// Modes de transcription whisper.cpp et cache des transcriptions (module pur, testé).
// Options vérifiées sur le binaire installé (whisper.cpp/main.exe, avril 2024) :
//   -bs N beam size [5] · -bo N best-of [5] · -t N threads [4] · -ml N · -sow · -oj · -pp

export type TranscriptionMode = "rapide" | "precis";

export const TRANSCRIPTION_MODES: Record<TranscriptionMode, { label: string; tradeoff: string; beamSize: number; bestOf: number }> = {
  rapide: {
    label: "Rapide",
    tradeoff: "Décodage glouton et modèle medium compressé (q8_0 au-delà de 10 s d'audio, q5_0 en dessous, selon ceux installés). Nettement plus rapide ; quelques mots rares ou noms propres peuvent être moins bien reconnus. Vérifiez la transcription.",
    beamSize: 1,
    bestOf: 1,
  },
  precis: {
    label: "Précis",
    tradeoff: "Modèle medium complet avec recherche en faisceau (5 hypothèses). Meilleure reconnaissance, mais beaucoup plus lent sur ce PC.",
    beamSize: 5,
    bestOf: 5,
  },
};

const MEDIUM = "ggml-medium.bin";
const MEDIUM_Q5 = "ggml-medium-q5_0.bin";
const MEDIUM_Q8 = "ggml-medium-q8_0.bin";
/** Sous cette durée, le mode Rapide garde q5_0 (q8_0 s'est montré instable sur l'audio très court). */
export const Q8_MIN_AUDIO_SEC = 10;

/**
 * Modèle à utiliser parmi les fichiers installés (null si aucun modèle utilisable).
 * Mode Rapide, mesures sur ce PC (whisper.cpp d'avril 2024, 2 fils, glouton), erreurs comptées par
 * rapport au mode Précis : medium q8_0 est 15 à 30 % plus rapide que q5_0 sur les vidéos complètes
 * (VIDEO 10 : 57 → 47 s, VIDEO 08 : 56 → 47 s, 16 s : 44 → 30 s, 30,6 s : 136 → 120 s) avec 22
 * erreurs au total contre 27. Mais sur un extrait de 8 s coupé en plein mot, q8_0 a bouclé (2 reprises
 * du décodage : 63 s au lieu de 28, 6 erreurs au lieu de 3) : q5_0 reste utilisé sous 10 s et quand
 * la durée est inconnue.
 */
export const pickWhisperModel = (mode: TranscriptionMode, installed: string[], audioSec?: number): string | null => {
  if (mode === "rapide") {
    const preferQ8 = audioSec !== undefined && audioSec >= Q8_MIN_AUDIO_SEC;
    const order = preferQ8 ? [MEDIUM_Q8, MEDIUM_Q5] : [MEDIUM_Q5, MEDIUM_Q8];
    const found = order.find((m) => installed.includes(m));
    if (found) return found;
  }
  if (installed.includes(MEDIUM)) return MEDIUM;
  // Secours : un modèle multilingue (pas « .en », qui ne connaît que l'anglais) et pas un modèle VAD.
  return installed.find((m) => /^ggml-.*\.bin$/.test(m) && !/\.en[.-]/.test(m) && !/silero|vad/i.test(m)) ?? null;
};

/** Fenêtre complète de l'encodeur Whisper : 1500 positions = 30 s d'audio. */
const FULL_AUDIO_CTX = 1500;

/**
 * Fenêtre d'encodage réduite à la durée réelle de l'audio (option -ac de whisper.cpp).
 * L'encodeur traite toujours 30 s, même pour 8 s de parole : 92 % du temps mesuré. Mesures sur ce
 * PC (q5_0, glouton, 2 fils), texte comparé mot à mot :
 *   8 s : 62 s → 27 s avec 768 (identique) ; 448 dégradait le texte (« tu prépare », « tu reçoit »)
 *   16 s : 69 s → 39 s avec 896 (identique) ; 24,8 s : 68 s → 58 s avec 1280 (identique)
 * D'où : 10 % de marge, jamais moins de 768. Au-delà d'une fenêtre, -ac s'appliquerait à CHAQUE
 * fenêtre de 30 s et en couperait la fin : aucune réduction (null).
 */
export const audioContextFor = (audioSec: number): number | null => {
  if (!(audioSec > 0)) return null;
  const needed = Math.ceil(((audioSec / 30) * FULL_AUDIO_CTX * 1.1) / 64) * 64;
  const ctx = Math.max(768, needed);
  return ctx >= FULL_AUDIO_CTX ? null : ctx;
};

export const whisperArgs = (o: { mode: TranscriptionMode; modelPath: string; wav: string; outBase: string; language: string; threads: number; prompt: string; audioSec?: number }): string[] => {
  const m = TRANSCRIPTION_MODES[o.mode];
  // « -ojf » ajoute la probabilité de chaque token au JSON : elle donne la confiance des mots (passages à vérifier).
  const args = ["-m", o.modelPath, "-f", o.wav, "-l", o.language, "-t", String(o.threads), "-bs", String(m.beamSize), "-bo", String(m.bestOf), "-ml", "1", "-sow", "-oj", "-ojf", "-of", o.outBase, "-pp"];
  const ctx = o.audioSec === undefined ? null : audioContextFor(o.audioSec);
  if (ctx !== null) args.push("-ac", String(ctx));
  if (o.prompt.trim()) args.push("--prompt", o.prompt.trim());
  return args;
};

/** Ce qui détermine le contenu d'une transcription : si rien ne change, on la réutilise. */
export type TranscriptionRequest = { mode: TranscriptionMode; model: string; language: string; prompt: string; sourceFile: string };

export const isTranscriptCacheHit = (previous: TranscriptionRequest | null, next: TranscriptionRequest): boolean =>
  !!previous &&
  previous.mode === next.mode &&
  previous.model === next.model &&
  previous.language === next.language &&
  previous.sourceFile === next.sourceFile &&
  previous.prompt.trim() === next.prompt.trim();

/**
 * Fils de calcul whisper.cpp : un par cœur PHYSIQUE (moitié des processeurs logiques). Mesuré sur
 * ce PC (i5-7200U, 2 cœurs / 4 fils, extrait de 8 s) : q5 glouton 114 s avec 2 fils, 149 s avec 4 ;
 * l'hyper-threading ralentit whisper.cpp.
 */
export const whisperThreads = (logicalCpus: number) => Math.max(1, Math.min(8, Math.floor(logicalCpus / 2)));

/**
 * Secondes de calcul par seconde d'audio, mesurées sur ce PC le 13/10/2026 (machine au repos, 24,9 s
 * d'audio, chemin réel de l'éditeur, fenêtre -ac) : rapide 56,4 s (medium q8_0 ; 63,8 s avec q5_0),
 * précis 99,6 s. Remplacées par les
 * mesures des transcriptions suivantes.
 */
export const DEFAULT_WHISPER_SPEED: Record<TranscriptionMode, number> = { rapide: 2.3, precis: 4 };
/** Nombre de mesures récentes conservées par mode. */
export const SPEED_HISTORY = 5;

/**
 * Estimation : MÉDIANE des dernières mesures. Une transcription ralentie par un autre programme
 * (mesuré : 638 s au lieu de 64 s pendant un rendu) ne fausse plus toutes les estimations suivantes,
 * contrairement à la moyenne glissante utilisée auparavant.
 */
export const estimateWhisperSpeed = (history: number[] | undefined, mode: TranscriptionMode): number => {
  const v = (history ?? []).filter((x) => Number.isFinite(x) && x > 0 && x < 200).sort((a, b) => a - b);
  if (!v.length) return DEFAULT_WHISPER_SPEED[mode];
  const mid = Math.floor(v.length / 2);
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return Math.round(median * 10) / 10;
};

/** Ajoute une mesure à l'historique (les plus anciennes sortent). Mesure aberrante ignorée. */
export const pushWhisperSpeed = (history: number[] | undefined, ratio: number): number[] =>
  Number.isFinite(ratio) && ratio > 0 && ratio < 200 ? [...(history ?? []), Math.round(ratio * 100) / 100].slice(-SPEED_HISTORY) : [...(history ?? [])];
