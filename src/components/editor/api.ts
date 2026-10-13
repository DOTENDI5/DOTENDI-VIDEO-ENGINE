"use client";
import type { TranscriptionRequest } from "../../editor/transcription-mode";
import type { EditPreset } from "../../editor/presets";
import type { FaceTrackInput } from "../../editor/face";
import type { Interval, MediaRef, ProjectSettings, SfxAsset, Transcript } from "../../editor/types";

// Types renvoyés par le serveur (copies légères : l'interface n'importe pas le code serveur).
export type JobStatus = "en-attente" | "en-cours" | "termine" | "annule" | "erreur";
export type Job = {
  id: string;
  projectId: string;
  kind: "silences" | "transcription" | "rendu-apercu" | "rendu-final" | "etalonnage" | "debruitage" | "visage";
  status: JobStatus;
  progress: number;
  message: string;
  error: string | null;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  result: unknown;
};
export type ExportCheck = { ok: boolean; problems: string[]; durationSec: number; videoDurationSec: number | null; audioDurationSec: number | null; width: number; height: number; videoCodec: string | null; audioCodec: string | null; sizeBytes: number };
export type RenderRecord = { id: string; mode: "apercu" | "final"; file: string; createdAt: string; elapsedMs: number; check: ExportCheck | null; loudness: { integratedLufs: number; truePeakDb: number; lraLu: number } | null; normalized: boolean; limited?: boolean };
export type ProjectFile = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  sourceFile: string;
  originalName: string;
  info: import("../../editor/types").MediaInfo;
  settings: ProjectSettings;
  silenceRun: { thresholdDb: number; at: string } | null;
  transcriptAt: string | null;
  transcriptRequest?: TranscriptionRequest | null;
  faceRun?: { at: string; detector: string; frames: number; found: number } | null;
  renders: RenderRecord[];
  voiceLufs?: number | null;
  graded?: { key: string; file: string }[];
  denoised?: { key: string; file: string }[];
  musicLoudness?: Record<string, { lufs: number; truePeakDb: number; durationSec: number | null }>;
};
export type Asset = { kind: "musique" | "sfx" | "broll" | "logo"; path: string; name: string };
export type ProjectState = { project: ProjectFile; silences: Interval[] | null; transcript: Transcript | null; assets: Asset[]; sfxLibrary: SfxAsset[]; jobs: Job[]; whisperSecondsPerSecond: number; whisperSpeeds: { rapide: number; precis: number }; whisperModels: string[]; face: FaceTrackInput | null; faceSecondsPerSecond: number };
export type ToolStatus = { ok: boolean; path: string | null; version: string | null; message: string };
export type ToolsReport = { ffmpeg: ToolStatus; ffprobe: ToolStatus; whisper: ToolStatus; whisperModel: ToolStatus; faceModel: ToolStatus; encoders: { libx264: boolean; aac: boolean }; hardware: string[] };
export type ProjectSummary = { id: string; name: string; updatedAt: string; durationSec: number };

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string };

const call = async <T>(url: string, init?: RequestInit): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("Le serveur local ne répond pas. Vérifiez que « npm run dev » est toujours lancé.");
  }
  let body: Envelope<T>;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    throw new Error(`Réponse invalide du serveur (code ${res.status}).`);
  }
  if (!body.ok) throw new Error(body.error);
  return body.data;
};

const json = (method: string, data?: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) });

export const api = {
  tools: (refresh = false) => call<ToolsReport>(`/api/editor/tools${refresh ? "?refresh" : ""}`),
  projects: () => call<ProjectSummary[]>("/api/editor/projects"),
  project: (id: string) => call<ProjectState>(`/api/editor/projects/${id}`),
  saveSettings: (id: string, settings: ProjectSettings) => call<{ settings: ProjectSettings }>(`/api/editor/projects/${id}`, json("PATCH", { settings })),
  detectSilences: (id: string) => call<Job>(`/api/editor/projects/${id}/silences`, json("POST")),
  transcribe: (id: string, prompt: string, mode: "rapide" | "precis", force = false) => call<Job>(`/api/editor/projects/${id}/transcribe`, json("POST", { prompt, mode, force })),
  importSrt: (id: string, srt: string) => call<Transcript>(`/api/editor/projects/${id}/transcript`, json("PUT", { srt })),
  editWord: (id: string, wordId: string, patch: { text?: string; start?: number; end?: number }) => call<Transcript>(`/api/editor/projects/${id}/transcript`, json("PATCH", { wordId, ...patch })),
  voiceLoudness: (id: string) => call<{ voiceLufs: number }>(`/api/editor/projects/${id}/voice-loudness`, json("POST")),
  musicLoudness: (id: string, media: MediaRef) => call<{ lufs: number; truePeakDb: number; durationSec: number | null }>(`/api/editor/projects/${id}/music-loudness`, json("POST", { media })),
  denoise: (id: string) => call<Job>(`/api/editor/projects/${id}/denoise`, json("POST")),
  detectFace: (id: string) => call<Job>(`/api/editor/projects/${id}/face`, json("POST")),
  grade: (id: string) => call<Job>(`/api/editor/projects/${id}/grade`, json("POST")),
  render: (id: string, mode: "apercu" | "final") => call<Job>(`/api/editor/projects/${id}/render`, json("POST", { mode })),
  job: (jobId: string) => call<Job>(`/api/editor/jobs/${jobId}`),
  cancel: (jobId: string) => call<Job>(`/api/editor/jobs/${jobId}`, json("DELETE")),
  log: (id: string) => call<string[]>(`/api/editor/projects/${id}/log`),
  pickFolder: () => call<{ path: string | null }>("/api/editor/pick-folder", json("POST")),
  open: (id: string, target: "projet" | "exports" | "rendu", renderId?: string) => call<{ opened: boolean }>(`/api/editor/projects/${id}/open`, json("POST", { target, renderId })),
  presets: () => call<EditPreset[]>("/api/editor/presets"),
  savePreset: (name: string, settings: ProjectSettings) => call<EditPreset>("/api/editor/presets", json("POST", { name, settings })),
  deletePreset: (id: string) => call<{ deleted: string }>(`/api/editor/presets?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
};

/**
 * Envoi d'un fichier en flux avec progression (XMLHttpRequest : fetch ne donne pas la
 * progression d'envoi). Le nom est encodé dans un en-tête pour garder les accents.
 */
export const uploadFile = (url: string, file: File, onProgress: (p: number) => void) =>
  new Promise<unknown>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("x-file-name", encodeURIComponent(file.name));
    xhr.setRequestHeader("content-type", "application/octet-stream");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error("Envoi interrompu : le serveur local ne répond pas."));
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as Envelope<unknown>;
        if (body.ok) resolve(body.data);
        else reject(new Error(body.error));
      } catch {
        reject(new Error(`Réponse invalide du serveur (code ${xhr.status}).`));
      }
    };
    xhr.send(file);
  });

export const fmtTime = (sec: number) => {
  if (!Number.isFinite(sec)) return "–";
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
};

export const fmtBytes = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} Go` : n > 1e6 ? `${(n / 1e6).toFixed(1)} Mo` : `${Math.round(n / 1e3)} Ko`);
