import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseWhisperJson } from "../editor/transcript.ts";
import type { Transcript } from "../editor/types.ts";
import { UserError } from "./paths.ts";
import { runProcess } from "./proc.ts";
import { toolPaths } from "./tools.ts";

export type WhisperOptions = {
  language: string;
  /** Texte d'amorce : noms propres à reconnaître (ex. « DOTENDI »). */
  prompt?: string;
  threads?: number;
  signal?: AbortSignal;
  onProgress?: (p: number) => void;
  onLog?: (line: string) => void;
};

/**
 * Transcription locale avec whisper.cpp. `-ml 1 -sow` produit un segment par mot, avec les
 * horodatages de Whisper (approximatifs). Rien n'est envoyé sur Internet.
 */
export const transcribeWav = async (wav: string, outBase: string, o: WhisperOptions): Promise<Transcript | null> => {
  const p = toolPaths();
  if (!existsSync(p.whisper)) throw new UserError(`whisper.cpp introuvable (${p.whisper}).`);
  if (!existsSync(p.whisperModel)) throw new UserError(`Modèle Whisper introuvable (${p.whisperModel}).`);
  const threads = o.threads ?? Math.max(1, Math.min(8, os.cpus().length));
  const args = ["-m", p.whisperModel, "-f", wav, "-l", o.language, "-t", String(threads), "-ml", "1", "-sow", "-oj", "-of", outBase, "-pp"];
  if (o.prompt?.trim()) args.push("--prompt", o.prompt.trim());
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
