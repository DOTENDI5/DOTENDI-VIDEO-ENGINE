import { createWriteStream, existsSync } from "node:fs";
import { appendFile, mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import type { FaceTrackInput } from "../editor/face.ts";
import { defaultSettings } from "../editor/presets.ts";
import type { Interval, MediaInfo, ProjectSettings, Transcript } from "../editor/types.ts";
import { sanitizeSettings } from "../editor/validate.ts";
import type { TranscriptionRequest } from "../editor/transcription-mode.ts";
import { AUDIO_EXTENSIONS, IMAGE_EXTENSIONS, PROJECTS_DIR, UserError, VIDEO_EXTENSIONS, newProjectId, projectDir, resolveInside, safeFileName } from "./paths.ts";
import type { ExportCheck, LoudnessReport } from "./media.ts";

export type RenderRecord = {
  id: string;
  mode: "apercu" | "final";
  file: string;
  createdAt: string;
  elapsedMs: number;
  check: ExportCheck | null;
  loudness: LoudnessReport | null;
  normalized: boolean;
  /** Limiteur anti-saturation appliqué (crête trop haute). */
  limited?: boolean;
};

export type ProjectFile = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  sourceFile: string;
  originalName: string;
  info: MediaInfo;
  settings: ProjectSettings;
  silenceRun: { thresholdDb: number; at: string } | null;
  transcriptAt: string | null;
  /** Paramètres de la dernière transcription Whisper (cache : rien n'est recalculé s'ils sont identiques). */
  transcriptRequest?: TranscriptionRequest | null;
  renders: RenderRecord[];
  /** Sonie intégrée de la piste audio source (voix), mesurée à la demande. */
  voiceLufs?: number | null;
  /** Versions étalonnées préparées par FFmpeg (clé = média | LUT | intensité). */
  graded?: { key: string; file: string }[];
  /** Version débruitée de la vidéo principale (clé = média d'entrée | mode). */
  denoised?: { key: string; file: string }[];
  /** Mesures des musiques (clé = type:chemin), faites une fois pour proposer un volume. */
  musicLoudness?: Record<string, { lufs: number; truePeakDb: number; durationSec: number | null }>;
  /** Dernière détection automatique du visage terminée (résultats dans face.json). */
  faceRun?: { at: string; detector: string; frames: number; found: number } | null;
};

export type AssetKind = "musique" | "sfx" | "broll" | "logo";
const ASSET_EXT: Record<AssetKind, string[]> = {
  musique: AUDIO_EXTENSIONS,
  sfx: AUDIO_EXTENSIONS,
  broll: [...VIDEO_EXTENSIONS, ...IMAGE_EXTENSIONS],
  logo: IMAGE_EXTENSIONS,
};

/** Écriture atomique : fichier temporaire puis renommage (pas de JSON à moitié écrit). */
export const writeJson = async (file: string, data: unknown) => {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 1), "utf8");
  await rename(tmp, file);
};

const readJson = async <T>(file: string): Promise<T | null> => {
  if (!existsSync(file)) return null;
  return JSON.parse(await readFile(file, "utf8")) as T;
};

export const projectPaths = (id: string) => {
  const dir = projectDir(id);
  return {
    dir,
    project: path.join(dir, "project.json"),
    silences: path.join(dir, "silences.json"),
    transcript: path.join(dir, "transcript.json"),
    face: path.join(dir, "face.json"),
    work: path.join(dir, "work"),
    assets: path.join(dir, "assets"),
    renders: path.join(dir, "renders"),
    log: path.join(dir, "logs", "projet.log"),
  };
};

export const log = async (id: string, message: string) => {
  const file = projectPaths(id).log;
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `[${new Date().toISOString()}] ${message}\n`, "utf8");
};

export const readLogTail = async (id: string, maxLines = 200) => {
  const file = projectPaths(id).log;
  if (!existsSync(/*turbopackIgnore: true*/ file)) return [];
  return (await readFile(/*turbopackIgnore: true*/ file, "utf8")).trimEnd().split("\n").slice(-maxLines);
};

/** Copie en flux (sans tout charger en mémoire) d'un envoi HTTP vers un fichier. */
export const streamToFile = async (body: WebReadableStream<Uint8Array> | ReadableStream<Uint8Array>, dest: string, maxBytes: number) => {
  await mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.upload`;
  let size = 0;
  const source = Readable.fromWeb(body as WebReadableStream<Uint8Array>);
  source.on("data", (chunk: Buffer) => {
    size += chunk.length;
    if (size > maxBytes) source.destroy(new UserError("Fichier trop volumineux.", 413));
  });
  await pipeline(source, createWriteStream(tmp));
  await rename(tmp, dest);
  return size;
};

export const createProject = async (originalName: string, body: ReadableStream<Uint8Array>) => {
  const ext = path.extname(originalName).toLowerCase();
  if (!VIDEO_EXTENSIONS.includes(ext)) {
    throw new UserError(`Format non pris en charge (${ext || "sans extension"}). Formats acceptés : ${VIDEO_EXTENSIONS.join(", ")}.`, 415);
  }
  const id = newProjectId();
  const p = projectPaths(id);
  await mkdir(p.dir, { recursive: true });
  // La source est COPIÉE dans le projet sous un nom ASCII simple : l'original n'est jamais touché
  // et les outils externes (whisper.cpp) reçoivent un chemin sans accents.
  const sourceFile = `source${ext}`;
  await streamToFile(body, path.join(p.dir, sourceFile), 20 * 1024 ** 3);
  return { id, sourceFile, dir: p.dir };
};

export const saveProject = async (proj: ProjectFile) => {
  proj.updatedAt = new Date().toISOString();
  await writeJson(projectPaths(proj.id).project, proj);
};

export const loadProject = async (id: string): Promise<ProjectFile> => {
  const proj = await readJson<ProjectFile>(projectPaths(id).project);
  if (!proj) throw new UserError("Projet introuvable.", 404);
  // Projets créés avec une ancienne version : les nouveaux réglages prennent leur valeur par défaut.
  proj.settings = sanitizeSettings(proj.settings);
  return proj;
};

export const listProjects = async () => {
  if (!existsSync(PROJECTS_DIR)) return [];
  const out: { id: string; name: string; updatedAt: string; durationSec: number }[] = [];
  for (const d of await readdir(PROJECTS_DIR)) {
    try {
      const proj = await readJson<ProjectFile>(path.join(PROJECTS_DIR, d, "project.json"));
      if (proj) out.push({ id: proj.id, name: proj.name, updatedAt: proj.updatedAt, durationSec: proj.info.durationSec });
    } catch {
      // projet incomplet (import interrompu) : ignoré dans la liste
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
};

export const newProjectFile = (id: string, sourceFile: string, originalName: string, info: MediaInfo): ProjectFile => {
  const settings = defaultSettings();
  settings.export.fileName = safeFileName(originalName.replace(/\.[^.]+$/, ""), "montage") + " - montage";
  settings.fps = info.fps > 0 && info.fps <= 60 ? Math.round(info.fps) : 30;
  const now = new Date().toISOString();
  return { id, name: originalName, createdAt: now, updatedAt: now, sourceFile, originalName, info, settings, silenceRun: null, transcriptAt: null, renders: [] };
};

export const readSilences = (id: string) => readJson<Interval[]>(projectPaths(id).silences);
export const readTranscript = (id: string) => readJson<Transcript>(projectPaths(id).transcript);
export const writeSilences = (id: string, s: Interval[]) => writeJson(projectPaths(id).silences, s);
export const writeTranscript = (id: string, t: Transcript) => writeJson(projectPaths(id).transcript, t);
export const readFace = (id: string) => readJson<FaceTrackInput>(projectPaths(id).face);
export const writeFace = (id: string, f: FaceTrackInput) => writeJson(projectPaths(id).face, f);

export const saveAsset = async (id: string, kind: AssetKind, originalName: string, body: ReadableStream<Uint8Array>) => {
  const name = safeFileName(originalName, kind);
  const ext = path.extname(name).toLowerCase();
  if (!ASSET_EXT[kind].includes(ext)) throw new UserError(`Format ${ext || "inconnu"} refusé pour ${kind}. Acceptés : ${ASSET_EXT[kind].join(", ")}.`, 415);
  const dir = path.join(projectPaths(id).assets, kind);
  let target = resolveInside(dir, name);
  // Ne jamais écraser un fichier existant : on numérote.
  for (let i = 2; existsSync(target); i++) target = resolveInside(dir, name.replace(/(\.[^.]+)$/, ` (${i})$1`));
  await streamToFile(body, target, 4 * 1024 ** 3);
  return { relPath: path.relative(projectPaths(id).dir, target).split(path.sep).join("/"), size: (await stat(target)).size };
};

export const listAssets = async (id: string) => {
  const base = projectPaths(id).assets;
  const out: { kind: AssetKind; path: string; name: string }[] = [];
  for (const kind of Object.keys(ASSET_EXT) as AssetKind[]) {
    const dir = path.join(base, kind);
    if (!existsSync(dir)) continue;
    for (const f of await readdir(dir)) {
      if (f.endsWith(".upload")) continue;
      out.push({ kind, name: f, path: `assets/${kind}/${f}` });
    }
  }
  return out;
};
