import { fork } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, statfs } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { EditPlan, ExportSettings } from "../editor/types.ts";
import type { MotionPlan } from "../motion/library.ts";
import { PUBLIC_DIR, ROOT, WORKSPACE } from "./paths.ts";

export type RenderRequest = {
  /** Plan de montage (AutoEdit), plan d'un preset paramétré (MotionPreset), ou null pour les films fixes de la Motion Library. */
  plan: EditPlan | MotionPlan | null;
  /** Composition à exporter ; absente = AutoEdit (le worker refuse tout identifiant hors de sa liste, qui inclut MotionPreset). */
  compositionId?: "StingProduit" | "ShowreelBoucleSousImages" | "MotionPreset";
  projectDir: string;
  output: string;
  mode: "apercu" | "final";
  exportSettings: ExportSettings;
  /** "pcm-16" : rendu brut .mov à audio non compressé (AAC encodé ensuite par FFmpeg, sans retard). */
  audioCodec?: "aac" | "pcm-16";
  signal: AbortSignal;
  onProgress: (p: number, message: string) => void;
  onLog: (m: string) => Promise<void>;
};

/** Espace libre minimal avant un rendu : Chrome, les fichiers audio temporaires et la vidéo de sortie. */
const MIN_FREE_BYTES = 2 * 1024 ** 3;

const freeBytes = async (dir: string) => {
  try {
    const s = await statfs(dir);
    return s.bavail * s.bsize;
  } catch {
    return null; // Mesure impossible : on n'empêche pas le rendu.
  }
};

/**
 * Refuse un rendu qui échouerait faute de place (Chrome rejette alors ses requêtes et FFmpeg
 * ne peut plus écrire ses fichiers temporaires, avec des messages peu compréhensibles).
 */
export const checkDiskSpace = async (dirs: string[]) => {
  for (const dir of new Set(dirs)) {
    const free = await freeBytes(dir);
    if (free !== null && free < MIN_FREE_BYTES) {
      const go = (free / 1024 ** 3).toFixed(1);
      throw new Error(`Espace disque insuffisant (${go} Go libres sur le disque de ${dir}, 2 Go minimum). Libérez de la place puis relancez le rendu.`);
    }
  }
};

/** Traduit les erreurs de rendu typiques d'un disque plein. */
const explainRenderError = (message: string) =>
  /disk space is low|No space left|ENOSPC|remotion-audio-mixing.*No such file/is.test(message)
    ? `Rendu impossible : disque presque plein ou fichiers temporaires supprimés pendant le rendu. Libérez de la place puis relancez. (Détail : ${message.slice(0, 200)})`
    : `Rendu impossible : ${message}`;

/**
 * Lance le rendu Remotion dans un processus séparé (scripts/render-worker.mjs).
 * L'annulation passe par IPC : le worker arrête Chrome et FFmpeg proprement.
 */
export const renderPlan = async (r: RenderRequest): Promise<{ output: string; elapsedMs: number } | null> => {
  await mkdir(path.dirname(r.output), { recursive: true });
  if (existsSync(r.output)) throw new Error(`Le fichier de sortie existe déjà : ${r.output}`);
  const worker = path.join(ROOT, "scripts", "render-worker.mjs");
  if (!existsSync(worker)) throw new Error("Script de rendu introuvable (scripts/render-worker.mjs).");
  await checkDiskSpace([os.tmpdir(), path.dirname(r.output)]);

  const preview = r.mode === "apercu";
  const payload = {
    plan: r.plan,
    ...(r.compositionId ? { compositionId: r.compositionId } : {}),
    root: ROOT,
    cacheDir: path.join(WORKSPACE, "cache"),
    projectDir: r.projectDir,
    publicDir: PUBLIC_DIR,
    output: r.output,
    crf: preview ? 28 : r.exportSettings.crf,
    x264Preset: preview ? "veryfast" : r.exportSettings.x264Preset,
    audioBitrate: preview ? "128k" : r.exportSettings.audioBitrate,
    ...(r.audioCodec ? { audioCodec: r.audioCodec } : {}),
    scale: preview ? r.exportSettings.previewScale : 1,
    // Moitié des cœurs : laisse de la marge au système (8 Go de RAM, GPU intégré ; mémoire libre mesurée à 0,37 Go au plus bas pendant un export à 2 onglets le 20/10).
    concurrency: Math.max(1, Math.floor(os.cpus().length / 2)),
  };

  return new Promise((resolve, reject) => {
    // Script exécuté tel quel par Node : Turbopack ne doit pas tenter de l'empaqueter.
    const child = fork(/*turbopackIgnore: true*/ worker, [], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe", "ipc"] });
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      r.signal.removeEventListener("abort", onAbort);
      fn();
    };
    const onAbort = () => {
      child.send({ type: "cancel" });
      // Si le worker ne répond pas, on le force à s'arrêter.
      setTimeout(() => child.kill(), 15000).unref();
    };
    r.signal.addEventListener("abort", onAbort, { once: true });
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (d: string) => void r.onLog(`[rendu] ${d.trim()}`));
    child.stdout?.on("data", () => {});
    child.on("message", (msg: { type: string; progress?: number; message?: string; stage?: string; result?: { output: string; elapsedMs: number }; stack?: string }) => {
      if (msg.type === "ready") child.send({ type: "render", payload });
      else if (msg.type === "progress") {
        // Le bundle compte pour 10 % de la barre, le rendu pour 90 %.
        const p = msg.stage === "bundle" ? (msg.progress ?? 0) * 0.1 : 0.1 + (msg.progress ?? 0) * 0.9;
        r.onProgress(p, msg.message ?? "");
      } else if (msg.type === "log") void r.onLog(`[rendu] ${msg.message ?? ""}`);
      else if (msg.type === "done") finish(() => resolve(msg.result ?? null));
      else if (msg.type === "cancelled") finish(() => resolve(null));
      else if (msg.type === "error") {
        void r.onLog(`[rendu] ${msg.stack ?? msg.message}`);
        finish(() => reject(new Error(explainRenderError(msg.message ?? ""))));
      }
    });
    child.on("error", (err) => finish(() => reject(err)));
    child.on("exit", (code) => finish(() => (r.signal.aborted ? resolve(null) : reject(new Error(`Le processus de rendu s'est arrêté (code ${code}).`)))));
  });
};
