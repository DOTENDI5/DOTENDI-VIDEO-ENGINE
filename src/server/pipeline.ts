import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildEditPlan } from "../editor/plan.ts";
import { BUILTIN_SFX } from "../editor/sfx.ts";
import type { EditPlan, SfxAsset, SfxCategory } from "../editor/types.ts";
import type { JobContext } from "./jobs.ts";
import { detectSilences, extractSpeechWav, measureLoudness, normalizeLoudness, probeMedia, verifyExport } from "./media.ts";
import { EXPORTS_DIR, UserError, WORKSPACE, safeFileName } from "./paths.ts";
import { type ProjectFile, listAssets, loadProject, projectPaths, readSilences, readTranscript, saveProject, writeJson, writeSilences, writeTranscript } from "./projects.ts";
import { renderPlan } from "./render.ts";
import { checkTools } from "./tools.ts";
import { transcribeWav } from "./whisper.ts";

/** Les SFX importés sont rangés par catégorie selon le préfixe du nom : « impact - coup sec.wav ». */
export const projectSfxLibrary = async (id: string): Promise<SfxAsset[]> => {
  const assets = await listAssets(id);
  const cats: SfxCategory[] = ["whoosh", "impact", "pop", "click", "transition", "riser", "hit", "swoosh", "notification", "ambiance", "revelation", "validation"];
  const own = assets
    .filter((a) => a.kind === "sfx")
    .flatMap((a): SfxAsset[] => {
      const lower = a.name.toLowerCase();
      const category = cats.find((c) => lower.startsWith(c));
      return category ? [{ id: `p-${a.name}`, category, label: a.name, media: { kind: "project", path: a.path }, durationSec: null }] : [];
    });
  return [...own, ...BUILTIN_SFX];
};

/** Construit le plan à partir de l'état enregistré du projet (même fonction que l'aperçu). */
export const planForProject = async (proj: ProjectFile): Promise<EditPlan> => {
  const silences = proj.silenceRun ? await readSilences(proj.id) : null;
  const transcript = await readTranscript(proj.id);
  return buildEditPlan({
    settings: proj.settings,
    source: { kind: "project", path: proj.sourceFile },
    info: proj.info,
    silences,
    transcript,
    sfxLibrary: await projectSfxLibrary(proj.id),
  });
};

export const runSilenceDetection = async (id: string, ctx: JobContext) => {
  const proj = await loadProject(id);
  if (!proj.info.hasAudio) throw new UserError("Pas de piste audio : impossible de détecter les silences.");
  const src = path.join(projectPaths(id).dir, proj.sourceFile);
  const threshold = proj.settings.silence.thresholdDb;
  await ctx.log(`silencedetect seuil ${threshold} dB`);
  const silences = await detectSilences(src, threshold, proj.info.durationSec, {
    signal: ctx.signal,
    onProgress: (p) => ctx.progress(p, "Analyse de l'audio…"),
  });
  if (!silences) return null;
  await writeSilences(id, silences);
  const fresh = await loadProject(id);
  fresh.silenceRun = { thresholdDb: threshold, at: new Date().toISOString() };
  await saveProject(fresh);
  await ctx.log(`${silences.length} silence(s) détecté(s)`);
  return { count: silences.length };
};

const isAscii = (s: string) => /^[\x20-\x7e]*$/.test(s);

const SPEED_FILE = path.join(WORKSPACE, "whisper-vitesse.json");

/**
 * Secondes de calcul Whisper par seconde d'audio, MESURÉES sur ce PC lors des transcriptions
 * précédentes (17 au premier essai avec le modèle medium sur 4 cœurs). Sert aux estimations.
 */
export const whisperSpeed = async () => {
  try {
    const j = JSON.parse(await readFile(SPEED_FILE, "utf8")) as { ratio: number };
    if (j.ratio > 0 && j.ratio < 200) return j.ratio;
  } catch {
    // pas encore de mesure
  }
  return 17;
};

const saveWhisperSpeed = async (ratio: number) => {
  if (!(ratio > 0 && ratio < 200)) return;
  const prev = await whisperSpeed();
  // Moyenne glissante : une transcription isolée plus lente ne fausse pas tout.
  await writeJson(SPEED_FILE, { ratio: Math.round((prev * 0.5 + ratio * 0.5) * 10) / 10, updatedAt: new Date().toISOString() });
};

export const runTranscription = async (id: string, ctx: JobContext, opts: { prompt?: string }) => {
  const tools = await checkTools();
  if (!tools.whisper.ok || !tools.whisperModel.ok) throw new UserError(`${tools.whisper.message} ${tools.whisperModel.message}`.trim());
  const proj = await loadProject(id);
  if (!proj.info.hasAudio) throw new UserError("Pas de piste audio : rien à transcrire.");
  const p = projectPaths(id);
  await mkdir(p.work, { recursive: true });
  // whisper.cpp (2024) lit les chemins en ANSI sous Windows : on lui donne un chemin ASCII.
  const workDir = isAscii(p.work) ? p.work : await (async () => {
    const d = path.join(os.tmpdir(), `dotendi-${id}`);
    await mkdir(d, { recursive: true });
    return d;
  })();
  const wav = path.join(workDir, "voix-16k.wav");
  const started = Date.now();
  ctx.progress(0.02, "Extraction de l'audio…");
  if (!(await extractSpeechWav(path.join(p.dir, proj.sourceFile), wav, ctx.signal))) return null;
  const estimate = Math.round(proj.info.durationSec * (await whisperSpeed()));
  ctx.progress(0.05, `Transcription Whisper (modèle medium, environ ${Math.ceil(estimate / 60)} min sur ce PC)…`);
  await ctx.log(`whisper : ${proj.info.durationSec.toFixed(1)} s d'audio, estimation ${estimate} s`);
  const transcript = await transcribeWav(wav, path.join(workDir, "whisper"), {
    language: "fr",
    prompt: opts.prompt,
    signal: ctx.signal,
    onProgress: (x) => ctx.progress(0.05 + x * 0.93, "Transcription Whisper en cours…"),
    onLog: (l) => void ctx.log(`whisper : ${l}`),
  });
  if (!transcript) return null;
  await saveWhisperSpeed((Date.now() - started) / 1000 / proj.info.durationSec);
  if (workDir !== p.work) await copyFile(path.join(workDir, "whisper.json"), path.join(p.work, "whisper.json"));
  await writeTranscript(id, transcript);
  const fresh = await loadProject(id);
  fresh.transcriptAt = new Date().toISOString();
  await saveProject(fresh);
  await ctx.log(`${transcript.words.length} mot(s) transcrit(s)`);
  return { words: transcript.words.length, warnings: transcript.warnings };
};

/** Dossier de sortie : celui choisi par l'utilisateur (doit exister) ou le dossier exports. */
const resolveOutputDir = async (dir: string | null) => {
  if (!dir) {
    await mkdir(EXPORTS_DIR, { recursive: true });
    return EXPORTS_DIR;
  }
  if (!path.isAbsolute(dir)) throw new UserError("Le dossier d'export doit être un chemin complet, par exemple C:\\Users\\PC\\Videos.");
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new UserError(`Le dossier d'export n'existe pas : ${dir}`);
  return dir;
};

/** Nom de fichier libre : « montage.mp4 », sinon « montage (2).mp4 »… jamais d'écrasement. */
export const uniqueOutput = (dir: string, baseName: string) => {
  const base = safeFileName(baseName, "montage").replace(/\.mp4$/i, "");
  let candidate = path.join(dir, `${base}.mp4`);
  for (let i = 2; existsSync(candidate) || existsSync(candidate.replace(/\.mp4$/, ".normalise.mp4")); i++) candidate = path.join(dir, `${base} (${i}).mp4`);
  return candidate;
};

export const runRender = async (id: string, mode: "apercu" | "final", ctx: JobContext) => {
  const tools = await checkTools();
  if (!tools.ffmpeg.ok) throw new UserError(tools.ffmpeg.message);
  const proj = await loadProject(id);
  const plan = await planForProject(proj);
  for (const w of plan.warnings) await ctx.log(`avertissement plan : ${w}`);
  const p = projectPaths(id);
  const outDir = mode === "apercu" ? p.renders : await resolveOutputDir(proj.settings.export.outputDir);
  const name = mode === "apercu" ? `apercu-${new Date().toISOString().replace(/[:.]/g, "-")}` : proj.settings.export.fileName;
  const output = uniqueOutput(outDir, name);
  await ctx.log(`rendu ${mode} → ${output} (${plan.width}×${plan.height}, ${plan.durationInFrames} images)`);

  const result = await renderPlan({
    plan,
    projectDir: p.dir,
    output,
    mode,
    exportSettings: proj.settings.export,
    signal: ctx.signal,
    onProgress: (x, m) => ctx.progress(x * 0.92, m),
    onLog: ctx.log,
  });
  if (!result) return null;

  let finalFile = output;
  let normalized = false;
  ctx.progress(0.93, "Vérification du fichier exporté…");
  if (mode === "final" && proj.settings.audio.normalize) {
    ctx.progress(0.94, "Normalisation du niveau sonore…");
    const norm = output.replace(/\.mp4$/, ".normalise.mp4");
    if (await normalizeLoudness(output, norm, proj.settings.audio.targetLufs, proj.settings.audio.truePeakDb, ctx.signal)) {
      finalFile = norm;
      normalized = true;
    }
  }
  const expectedDuration = plan.durationInFrames / plan.fps;
  const scale = mode === "apercu" ? proj.settings.export.previewScale : 1;
  const check = await verifyExport(finalFile, {
    width: Math.round(plan.width * scale),
    height: Math.round(plan.height * scale),
    durationSec: expectedDuration,
    fps: plan.fps,
    expectAudio: true,
  });
  // Remotion arrondit les dimensions réduites à un nombre pair : tolérance de 1 px en aperçu.
  if (mode === "apercu") check.problems = check.problems.filter((x) => !x.startsWith("Dimensions") || Math.abs(check.width - plan.width * scale) > 2);
  check.ok = check.problems.length === 0;
  const loudness = await measureLoudness(finalFile, ctx.signal);
  for (const pb of check.problems) await ctx.log(`vérification : ${pb}`);
  if (loudness) await ctx.log(`sonie : ${loudness.integratedLufs} LUFS, true peak ${loudness.truePeakDb} dBTP`);

  const fresh = await loadProject(id);
  fresh.renders.unshift({ id: path.basename(finalFile), mode, file: finalFile, createdAt: new Date().toISOString(), elapsedMs: result.elapsedMs, check, loudness, normalized });
  fresh.renders = fresh.renders.slice(0, 20);
  await saveProject(fresh);
  return { file: finalFile, check, loudness };
};

/** Réanalyse de la source (utilisé à l'import). */
export const analyzeSource = (file: string) => probeMedia(file);
