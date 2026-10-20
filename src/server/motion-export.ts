// Export des compositions de la Motion Library par le worker de rendu (même processus que l'export du montage).
// Aucune donnée de projet : sortie dans workspace/exports/motion, journal dans workspace/motion/export.log.
// Flou de mouvement : une composition rendue en sous-images est ramenée à sa cadence finale par FFmpeg (tmix).
import { appendFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { defaultSettings } from "../editor/presets.ts";
import { tmixArgs } from "../motion/fx/tmix.ts";
import type { JobContext } from "./jobs.ts";
import { EXPORTS_DIR, UserError, WORKSPACE } from "./paths.ts";
import { encodeAudioAac } from "./media.ts";
import { runProcess } from "./proc.ts";
import { renderPlan } from "./render.ts";
import { toolPaths } from "./tools.ts";

/** Compositions exportables depuis /motion : nom de fichier, composition rendue, sous-images (1 = pas de flou). */
export const MOTION_EXPORTS = {
  StingProduit: { file: "sting-produit", composition: "StingProduit", subframes: 1, fps: 30 },
  ShowreelBoucle: { file: "showreel-boucle", composition: "ShowreelBoucleSousImages", subframes: 3, fps: 30 },
} as const;
export type MotionExportId = keyof typeof MOTION_EXPORTS;

export const MOTION_JOB_OWNER = "motion-library";
const MOTION_DIR = path.join(WORKSPACE, "motion");

export const motionLog = async (message: string) => {
  await mkdir(MOTION_DIR, { recursive: true });
  await appendFile(path.join(MOTION_DIR, "export.log"), `[${new Date().toISOString()}] ${message}\n`, "utf8");
};

export const parseMotionExportId = (raw: unknown): MotionExportId => {
  if (typeof raw === "string" && Object.hasOwn(MOTION_EXPORTS, raw)) return raw as MotionExportId;
  throw new UserError(`Composition non exportable : ${String(raw)}.`);
};

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

/** Rendu final (réglages d'export par défaut : crf 20, medium, AAC 192k) ; un nouveau fichier à chaque export. */
export const runMotionExport = async (id: MotionExportId, ctx: JobContext) => {
  const spec = MOTION_EXPORTS[id];
  const settings = defaultSettings().export;
  const outDir = path.join(EXPORTS_DIR, "motion");
  const emptyProject = path.join(MOTION_DIR, "projet-vide");
  await mkdir(outDir, { recursive: true });
  await mkdir(emptyProject, { recursive: true });
  const output = path.join(outDir, `${spec.file}-${stamp()}.mp4`);
  const blur = spec.subframes > 1;
  // Rendu brut .mov (audio PCM) dans le dossier de travail, puis FFmpeg : tmix si flou, AAC dans tous les cas.
  const rendered = path.join(MOTION_DIR, "travail", `${spec.file}-brut-${stamp()}.mov`);
  await mkdir(path.dirname(rendered), { recursive: true });
  await ctx.log(`export ${id} (${spec.composition}${blur ? `, ${spec.subframes} sous-images par image` : ""}) → ${output}`);
  const result = await renderPlan({
    plan: null,
    compositionId: spec.composition,
    projectDir: emptyProject,
    output: rendered,
    mode: "final",
    exportSettings: settings,
    audioCodec: "pcm-16",
    signal: ctx.signal,
    onProgress: (p, m) => ctx.progress(blur ? p * 0.85 : p, m),
    onLog: ctx.log,
  });
  if (!result) return null;
  if (!blur) {
    const ok = await encodeAudioAac(rendered, output, settings.audioBitrate, ctx.signal);
    await rm(rendered, { force: true });
    return ok ? { output, elapsedMs: result.elapsedMs } : null;
  }

  ctx.progress(0.86, "Flou de mouvement (FFmpeg tmix)…");
  const started = Date.now();
  const r = await runProcess(toolPaths().ffmpeg, tmixArgs(rendered, output, spec.subframes, spec.fps, settings.crf, settings.x264Preset, settings.audioBitrate), { signal: ctx.signal });
  if (r.cancelled) return null;
  if (r.code !== 0) throw new Error(`Flou de mouvement impossible (FFmpeg, code ${r.code}) : ${r.stderr.slice(-400)}`);
  await rm(rendered, { force: true }); // fichier intermédiaire créé par cet export
  await ctx.log(`tmix ${spec.subframes} → 1 en ${((Date.now() - started) / 1000).toFixed(1)} s`);
  return { output, elapsedMs: result.elapsedMs + (Date.now() - started) };
};
