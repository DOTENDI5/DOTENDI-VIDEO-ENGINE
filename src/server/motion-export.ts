// Export des compositions de la Motion Library par le worker de rendu (même processus que l'export du montage).
// Aucune donnée de projet : sortie dans workspace/exports/motion, journal dans workspace/motion/export.log.
// Flou de mouvement : une composition rendue en sous-images est ramenée à sa cadence finale par FFmpeg (tmix).
import { appendFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultSettings } from "../editor/presets.ts";
import type { AssetEntry } from "../library/types.ts";
import { planFromParams } from "../motion/library.ts";
import { tmixArgs } from "../motion/fx/tmix.ts";
import type { JobContext } from "./jobs.ts";
import { EXPORTS_DIR, PUBLIC_DIR, UserError, WORKSPACE } from "./paths.ts";
import { droitsAudio } from "../library/musique.ts";
import { encodeAudioAac, measureLoudness, normalizeWithCeiling, verifyExport } from "./media.ts";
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

/**
 * Droits d'une musique pour une LIVRAISON. Lèvent le blocage : une licence vérifiée (nom, adresse et `verified: true` dans
 * public/assets/asset-metadata.json) OU une autorisation du propriétaire du projet (`autorisationProprietaire`), qui
 * n'est PAS une vérification juridique et reste signalée comme telle. Le nom du fichier (« mixkit-… ») ne prouve rien.
 */
export const musicRightsProblem = (path: string, entry: Pick<AssetEntry, "license" | "verified" | "autorisationProprietaire"> | undefined): string | null => {
  if (!entry) return `Musique « ${path} » absente du catalogue : droits inconnus.`;
  if (!droitsAudio(entry).utilisable) return `Droits de la musique « ${path} » non vérifiés et non autorisés par le propriétaire (à saisir dans asset-metadata.json).`;
  return null;
};

/** Toute livraison passe par un visionnage et une écoute humains : l'export ne l'autorise jamais seul. */
export const HUMAN_REVIEW = "Visionnage et écoute humains sur téléphone requis avant toute livraison client.";

const readCatalog = async (): Promise<AssetEntry[]> => {
  try {
    return (JSON.parse(await readFile(path.join(PUBLIC_DIR, "assets", "asset-catalog.json"), "utf8")) as { assets: AssetEntry[] }).assets;
  } catch {
    return [];
  }
};

/**
 * Export d'un preset paramétré (composition MotionPreset) : rendu brut .mov (audio PCM), puis, s'il y a une musique,
 * normalisation à la sonie et à la crête des réglages audio par défaut (−14 LUFS, −1,5 dBTP) avec crête MESURÉE après
 * encodage ; sinon AAC simple. Fichier vérifié (ffprobe), rapport écrit à côté (`.controle.json`). La livraison reste
 * bloquée : contrôle humain toujours, droits musicaux tant qu'ils ne sont pas vérifiés.
 */
export const runPresetExport = async (raw: unknown, ctx: JobContext, outDir = path.join(EXPORTS_DIR, "motion")) => {
  const r = planFromParams(raw);
  if ("errors" in r) throw new UserError(`Paramètres refusés : ${r.errors.join(" ")}`);
  const { plan } = r;
  const settings = defaultSettings();
  const presetId = (raw as { presetId: string }).presetId;
  const emptyProject = path.join(MOTION_DIR, "projet-vide");
  await mkdir(outDir, { recursive: true });
  await mkdir(emptyProject, { recursive: true });
  const output = path.join(outDir, `${presetId}-${stamp()}.mp4`);
  const rendered = path.join(MOTION_DIR, "travail", `${presetId}-brut-${stamp()}.mov`);
  await mkdir(path.dirname(rendered), { recursive: true });
  await ctx.log(`export du preset ${presetId} → ${output}`);
  const result = await renderPlan({ plan, compositionId: "MotionPreset", projectDir: emptyProject, output: rendered, mode: "final", exportSettings: settings.export, audioCodec: "pcm-16", signal: ctx.signal, onProgress: (p, m) => ctx.progress(p * 0.88, m), onLog: ctx.log });
  if (!result) return null;
  const problems: string[] = [];
  const a = settings.audio;
  let audio: { targetLufs: number; truePeakDb: number; marginDb: number | null } | null = null;
  try {
    if (plan.music) {
      ctx.progress(0.9, "Normalisation du niveau sonore…");
      const n = await normalizeWithCeiling(rendered, output, a.targetLufs, a.truePeakDb, ctx.signal);
      if (!n.done) return null;
      audio = { targetLufs: a.targetLufs, truePeakDb: a.truePeakDb, marginDb: n.marginDb };
      if (!n.withinTarget) problems.push(`Crête audio ${n.loudness?.truePeakDb ?? "?"} dBTP au-dessus de l'objectif ${a.truePeakDb} dBTP après tous les essais.`);
    } else if (!(await encodeAudioAac(rendered, output, settings.export.audioBitrate, ctx.signal))) return null;
  } finally {
    await rm(rendered, { force: true }); // fichier intermédiaire créé par cet export
  }
  ctx.progress(0.97, "Vérification du fichier exporté…");
  const check = await verifyExport(output, { width: plan.width, height: plan.height, durationSec: plan.durationInFrames / plan.fps, fps: plan.fps, expectAudio: Boolean(plan.music) });
  problems.push(...check.problems);
  const loudness = plan.music ? await measureLoudness(output, ctx.signal) : null;
  if (loudness && Math.abs(loudness.integratedLufs - a.targetLufs) > 1) problems.push(`Sonie ${loudness.integratedLufs} LUFS hors de ±1 LU de l'objectif ${a.targetLufs}.`);
  const entree = plan.music ? (await readCatalog()).find((e) => e.path === plan.music!.path) : undefined;
  const rights = plan.music ? musicRightsProblem(plan.music.path, entree) : null;
  const blocking = [...(rights ? [rights] : []), HUMAN_REVIEW];
  const droitsMusique = plan.music ? droitsAudio(entree) : null;
  const report = { output, presetId, elapsedMs: result.elapsedMs, audio, loudness, check, problems, droitsMusique, livraison: { autorisee: false, raisons: blocking } };
  await writeFile(`${output}.controle.json`, JSON.stringify(report, null, 1), "utf8");
  for (const x of [...problems, ...blocking]) await ctx.log(x);
  return report;
};
