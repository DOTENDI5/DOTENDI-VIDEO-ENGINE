import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseWhisperJson } from "../editor/transcript.ts";
import type { Transcript } from "../editor/types.ts";
import { type TranscriptionMode, pickWhisperModel, whisperArgs, whisperThreads } from "../editor/transcription-mode.ts";
import { UserError } from "./paths.ts";
import { runProcess } from "./proc.ts";
import { toolPaths } from "./tools.ts";

export type WhisperOptions = {
  language: string;
  /** Texte d'amorce : noms propres à reconnaître (ex. « DOTENDI »). */
  prompt?: string;
  mode: TranscriptionMode;
  /** Durée de l'audio : permet de réduire la fenêtre d'encodage aux fichiers de moins de 30 s. */
  audioSec?: number;
  threads?: number;
  signal?: AbortSignal;
  onProgress?: (p: number) => void;
  onLog?: (line: string) => void;
};

/**
 * Transcription locale avec whisper.cpp. `-ml 1 -sow` produit un segment par mot, avec les
 * horodatages de Whisper (approximatifs). Rien n'est envoyé sur Internet.
 */
/** Modèles ggml installés à côté du modèle configuré (noms de fichiers). */
export const installedWhisperModels = (): string[] => {
  const dir = path.dirname(toolPaths().whisperModel);
  try {
    return readdirSync(/*turbopackIgnore: true*/ dir).filter((n) => /^ggml-.*\.bin$/.test(n));
  } catch {
    return [];
  }
};

/** Chemin du modèle à utiliser pour ce mode (vérifié avant le lancement). */
/** `audioSec` : le mode Rapide choisit q8_0 ou q5_0 selon la durée (voir pickWhisperModel). */
export const resolveWhisperModel = (mode: TranscriptionMode, audioSec?: number) => {
  const p = toolPaths();
  // Un modèle imposé par DOTENDI_WHISPER_MODEL reste prioritaire.
  if (process.env.DOTENDI_WHISPER_MODEL) return { name: path.basename(p.whisperModel), path: p.whisperModel };
  const name = pickWhisperModel(mode, installedWhisperModels(), audioSec);
  return name ? { name, path: path.join(path.dirname(p.whisperModel), name) } : null;
};

export const transcribeWav = async (wav: string, outBase: string, o: WhisperOptions): Promise<Transcript | null> => {
  const p = toolPaths();
  if (!existsSync(p.whisper)) throw new UserError(`whisper.cpp introuvable (${p.whisper}).`);
  const model = resolveWhisperModel(o.mode, o.audioSec);
  if (!model || !existsSync(model.path)) throw new UserError(`Modèle Whisper introuvable dans ${path.dirname(p.whisperModel)} (fichier ggml-*.bin attendu).`);
  const threads = o.threads ?? whisperThreads(os.cpus().length);
  const args = whisperArgs({ mode: o.mode, modelPath: model.path, wav, outBase, language: o.language, threads, prompt: o.prompt ?? "", audioSec: o.audioSec });
  o.onLog?.(`modèle ${model.name}, mode ${o.mode}, ${threads} fils : ${args.filter((a) => a !== wav && a !== outBase && a !== model.path).join(" ")}`);
  const r = await runProcess(p.whisper, args, {
    cwd: path.dirname(p.whisper), // whisper.dll et SDL2.dll sont à côté de l'exécutable
    signal: o.signal,
    onStderr: (chunk) => {
      for (const m of chunk.matchAll(/progress\s*=\s*(\d+)%/g)) o.onProgress?.(Number(m[1]) / 100);
      for (const line of chunk.split(/\r?\n/)) if (/error|failed/i.test(line)) o.onLog?.(line.trim());
    },
  });
  if (r.cancelled) return null;
  const jsonFile = `${outBase}.json`;
  if (r.code !== 0 || !existsSync(jsonFile)) {
    const tail = r.stderr.trim().split(/\r?\n/).slice(-4).join(" | ");
    throw new Error(`whisper.cpp a échoué (code ${r.code}) : ${tail || "aucun détail"}`);
  }
  // whisper.cpp écrit en UTF-8 ; on lit en UTF-8 pour garder les accents.
  const raw = JSON.parse(await readFile(jsonFile, "utf8"));
  return parseWhisperJson(raw);
};
