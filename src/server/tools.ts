import { existsSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./paths.ts";
import { runProcess } from "./proc.ts";

export type ToolStatus = { ok: boolean; path: string | null; version: string | null; message: string };
export type ToolsReport = {
  ffmpeg: ToolStatus;
  ffprobe: ToolStatus;
  whisper: ToolStatus;
  whisperModel: ToolStatus;
  faceModel: ToolStatus;
  encoders: { libx264: boolean; aac: boolean };
  hardware: string[];
};

/** Chemins configurables par variables d'environnement, sinon PATH / dossier du projet. */
export const toolPaths = () => {
  const whisperDir = process.env.DOTENDI_WHISPER_DIR ?? path.join(ROOT, "whisper.cpp");
  const whisperExe =
    process.env.DOTENDI_WHISPER_BIN ??
    [path.join(whisperDir, "whisper-cli.exe"), path.join(whisperDir, "main.exe")].find((p) => existsSync(p)) ??
    path.join(whisperDir, "main.exe");
  const model = process.env.DOTENDI_WHISPER_MODEL ?? path.join(whisperDir, "ggml-medium.bin");
  return {
    ffmpeg: process.env.DOTENDI_FFMPEG ?? "ffmpeg",
    ffprobe: process.env.DOTENDI_FFPROBE ?? "ffprobe",
    whisper: whisperExe,
    whisperModel: model,
    faceModel: process.env.DOTENDI_FACE_MODEL ?? path.join(ROOT, "models", "face_detection_yunet_2023mar.onnx"),
  };
};

const probeVersion = async (bin: string, args: string[], name: string): Promise<ToolStatus> => {
  try {
    const r = await runProcess(bin, args, { keepBytes: 20_000 });
    const first = (r.stdout || r.stderr).split(/\r?\n/)[0] ?? "";
    if (r.code !== 0 && !first) return { ok: false, path: bin, version: null, message: `${name} a répondu avec une erreur.` };
    return { ok: true, path: bin, version: first.trim(), message: "OK" };
  } catch {
    return { ok: false, path: bin, version: null, message: `${name} introuvable. Installez-le ou indiquez son chemin.` };
  }
};

let cache: { at: number; report: ToolsReport } | null = null;

/** Vérifie la présence et la version des outils externes (résultat gardé 60 s). */
export const checkTools = async (force = false): Promise<ToolsReport> => {
  if (!force && cache && Date.now() - cache.at < 60_000) return cache.report;
  const p = toolPaths();
  const [ffmpeg, ffprobe] = await Promise.all([
    probeVersion(p.ffmpeg, ["-hide_banner", "-version"], "FFmpeg"),
    probeVersion(p.ffprobe, ["-hide_banner", "-version"], "FFprobe"),
  ]);
  const whisper: ToolStatus = existsSync(/*turbopackIgnore: true*/ p.whisper)
    ? { ok: true, path: p.whisper, version: path.basename(p.whisper), message: "OK" }
    : { ok: false, path: p.whisper, version: null, message: "Exécutable whisper.cpp introuvable." };
  const whisperModel: ToolStatus = existsSync(/*turbopackIgnore: true*/ p.whisperModel)
    ? { ok: true, path: p.whisperModel, version: path.basename(p.whisperModel), message: "OK" }
    : { ok: false, path: p.whisperModel, version: null, message: "Modèle Whisper introuvable." };
  const faceModel: ToolStatus = existsSync(/*turbopackIgnore: true*/ p.faceModel)
    ? { ok: true, path: p.faceModel, version: path.basename(p.faceModel), message: "OK" }
    : { ok: false, path: p.faceModel, version: null, message: "Modèle de détection introuvable : models\\face_detection_yunet_2023mar.onnx" };

  let encoders = { libx264: false, aac: false };
  let hardware: string[] = [];
  if (ffmpeg.ok) {
    const enc = await runProcess(p.ffmpeg, ["-hide_banner", "-encoders"], { keepBytes: 500_000 });
    encoders = { libx264: /\blibx264\b/.test(enc.stdout), aac: /\baac\b/.test(enc.stdout) };
    const hw = await runProcess(p.ffmpeg, ["-hide_banner", "-hwaccels"], { keepBytes: 20_000 });
    hardware = hw.stdout
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter(Boolean);
  }
  const report = { ffmpeg, ffprobe, whisper, whisperModel, faceModel, encoders, hardware };
  cache = { at: Date.now(), report };
  return report;
};
