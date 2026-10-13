// Modes de transcription whisper.cpp et cache des transcriptions (module pur, testé).
// Options vérifiées sur le binaire installé (whisper.cpp/main.exe, avril 2024) :
//   -bs N beam size [5] · -bo N best-of [5] · -t N threads [4] · -ml N · -sow · -oj · -pp

export type TranscriptionMode = "rapide" | "precis";

export const TRANSCRIPTION_MODES: Record<TranscriptionMode, { label: string; tradeoff: string; beamSize: number; bestOf: number }> = {
  rapide: {
    label: "Rapide",
    tradeoff: "Décodage glouton et modèle medium compressé (q5_0) s'il est installé. Nettement plus rapide ; quelques mots rares ou noms propres peuvent être moins bien reconnus. Vérifiez la transcription.",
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

/** Modèle à utiliser parmi les fichiers installés (null si aucun modèle utilisable). */
export const pickWhisperModel = (mode: TranscriptionMode, installed: string[]): string | null => {
  if (mode === "rapide" && installed.includes(MEDIUM_Q5)) return MEDIUM_Q5;
  if (installed.includes(MEDIUM)) return MEDIUM;
  // Secours : un modèle multilingue (pas « .en », qui ne connaît que l'anglais) et pas un modèle VAD.
  return installed.find((m) => /^ggml-.*\.bin$/.test(m) && !/\.en[.-]/.test(m) && !/silero|vad/i.test(m)) ?? null;
};

export const whisperArgs = (o: { mode: TranscriptionMode; modelPath: string; wav: string; outBase: string; language: string; threads: number; prompt: string }): string[] => {
  const m = TRANSCRIPTION_MODES[o.mode];
  const args = ["-m", o.modelPath, "-f", o.wav, "-l", o.language, "-t", String(o.threads), "-bs", String(m.beamSize), "-bo", String(m.bestOf), "-ml", "1", "-sow", "-oj", "-of", o.outBase, "-pp"];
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
