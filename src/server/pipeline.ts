import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildEditPlan } from "../editor/plan.ts";
import { BUILTIN_SFX, rotateForProject } from "../editor/sfx.ts";
import type { EditPlan, MediaRef, SfxAsset, SfxCategory } from "../editor/types.ts";
import type { JobContext } from "./jobs.ts";
import { qcVideo } from "./qc-video.ts";
import { detectSilences, encodeAudioAac, extractSpeechWav, limitPeaks, measureLoudness, normalizeLoudness, probeMedia, verifyExport } from "./media.ts";
import { EXPORTS_DIR, PUBLIC_DIR, UserError, WORKSPACE, safeFileName } from "./paths.ts";
import { readCatalog } from "../library/catalog-build.ts";
import { ROLE_TO_CATEGORY } from "../library/classify.ts";
import type { SoundRoleCatalog } from "../library/sfx-roles.ts";
import { fontsFromCatalog } from "../library/fonts.ts";
import { type ProjectFile, listAssets, loadProject, projectPaths, readFace, readSilences, readTranscript, saveProject, writeFace, writeJson, writeSilences, writeTranscript } from "./projects.ts";
import { detectFaces } from "./face-detect.ts";
import { renderPlan } from "./render.ts";
import { gradeMedia } from "./grading.ts";
import { applyGrading, gradingNeeds } from "../editor/grading-plan.ts";
import { applyDenoise } from "../editor/denoise.ts";
import { denoiseMedia } from "./denoise.ts";
import { checkTools, toolPaths } from "./tools.ts";
import { resolveWhisperModel, transcribeWav } from "./whisper.ts";
import { type TranscriptionMode, type TranscriptionRequest, TRANSCRIPTION_MODES, estimateWhisperSpeed, isTranscriptCacheHit, pushWhisperSpeed } from "../editor/transcription-mode.ts";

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
  return [...own, ...rotateForProject(await catalogSfx(), id)];
};

/**
 * SFX de la bibliothèque (public/assets) classés par leur rôle le plus probable. Un rôle de faible
 * confiance est indiqué dans le libellé. Sans catalogue, on retombe sur les sons intégrés.
 */
const catalogSfx = async (): Promise<SfxAsset[]> => {
  // Catalogue des rôles sonores (scripts/build-sfx-roles.ts) : rôle choisi par fonction, gain, transitoire, durée utile.
  // Prioritaire sur les rôles devinés par l'analyse automatique (qui classait p. ex. une boucle de frappe en « pop »).
  const roles = await readFile(path.join(PUBLIC_DIR, "assets", "sfx-roles.json"), "utf8")
    .then((t) => JSON.parse(t) as SoundRoleCatalog)
    .catch(() => null);
  if (roles?.entries.length) {
    return roles.entries
      .filter((e) => existsSync(path.join(PUBLIC_DIR, ...e.path.split("/"))))
      // À rôle égal, le fichier qui demande le MOINS de gain passe en premier (signal natif plus propre) : la rotation
      // commence par lui (sinon chime.wav, à −42 dB, ouvrait la révélation du logo).
      .sort((a, b) => a.gainDb - b.gainDb)
      .flatMap((e) =>
        e.categories.map((category) => ({
          id: `role-${e.name}-${category}`,
          category,
          label: `${e.name} (${e.roles.join(", ")})`,
          media: { kind: "builtin" as const, path: e.path },
          durationSec: e.durationSec,
          gainDb: e.gainDb,
          hitSec: e.hitSec,
          ...(e.maxSec !== null ? { maxSec: e.maxSec } : {}),
          ...(e.fadeOutSec !== null ? { fadeOutSec: e.fadeOutSec } : {}),
        })),
      );
  }
  const catalog = await readCatalog(PUBLIC_DIR).catch(() => null);
  const sfx = catalog?.assets.filter((a) => a.type === "sfx" && a.validation.errors.length === 0) ?? [];
  if (!sfx.length) return BUILTIN_SFX;
  return sfx.flatMap((a) => {
    const top = a.roleHypotheses[0];
    if (!top) return [];
    const doubt = top.confidence < 0.6 ? ` (rôle supposé, confiance ${top.confidence})` : "";
    return ROLE_TO_CATEGORY[top.role].map((category) => ({ id: `${a.id}-${category}`, category, label: `${a.name}${doubt}`, media: { kind: "builtin" as const, path: a.path }, durationSec: a.durationSec }));
  });
};

/** Chemin réel d'un média (fichier du projet ou de public/). */
const mediaFile = (projectDirPath: string, m: MediaRef) => (m.kind === "project" ? path.join(projectDirPath, ...m.path.split("/")) : path.join(PUBLIC_DIR, ...m.path.split("/")));

/**
 * Prépare les versions étalonnées manquantes (vidéo principale et B-rolls, chacun avec sa LUT et
 * son intensité). Les originaux ne sont jamais modifiés ; les versions vont dans graded/.
 */
export const prepareGrading = async (id: string, ctx: JobContext) => {
  const proj = await loadProject(id);
  const p = projectPaths(id);
  const needs = gradingNeeds(proj.settings, { kind: "project", path: proj.sourceFile });
  const graded = proj.graded ?? [];
  const todo = needs.filter((n) => !graded.some((g) => g.key === n.key && existsSync(path.join(p.dir, ...g.file.split("/")))));
  let done = 0;
  for (const n of todo) {
    ctx.progress(done / Math.max(1, todo.length), `Étalonnage ${done + 1}/${todo.length}…`);
    const input = mediaFile(p.dir, n.media);
    if (!existsSync(input)) throw new UserError(`Média introuvable pour l'étalonnage : ${n.media.path}`);
    const info = n.target === "principal" ? proj.info : n.mediaType === "video" ? await probeMedia(input).catch(() => null) : null;
    const out = await gradeMedia({ input, kind: n.mediaType, lutFile: mediaFile(p.dir, n.lut), intensity: n.intensity, info, outDir: path.join(p.dir, "graded"), signal: ctx.signal, onLog: ctx.log });
    if (!out) return null; // annulé
    const rel = path.relative(p.dir, out).split(path.sep).join("/");
    const fresh = await loadProject(id);
    fresh.graded = [...(fresh.graded ?? []).filter((g) => g.key !== n.key), { key: n.key, file: rel }];
    await saveProject(fresh);
    done++;
  }
  return { prepared: done, total: needs.length };
};

/**
 * Prépare la version débruitée de la vidéo principale (celle que le plan utilise : originale ou
 * étalonnée). Déjà prête → rien à faire. L'original n'est jamais modifié.
 */
/** Versions débruitées dont le fichier existe encore (une copie supprimée à la main est ignorée). */
export const existingDenoised = (proj: ProjectFile) => (proj.denoised ?? []).filter((d) => existsSync(path.join(projectPaths(proj.id).dir, ...d.file.split("/"))));

export const prepareDenoise = async (id: string, ctx: JobContext) => {
  const proj = await loadProject(id);
  const base = applyGrading(await planForProject(proj), proj.settings, proj.graded ?? []).plan;
  const { missing } = applyDenoise(base, proj.settings, existingDenoised(proj));
  if (!missing) return { prepared: false };
  ctx.progress(0.05, `Réduction de bruit (${missing.mode === "forte" ? "forte" : "modérée"})…`);
  const file = await denoiseMedia({ projectDir: projectPaths(id).dir, need: missing, signal: ctx.signal, onLog: ctx.log });
  if (!file) return null; // annulé
  const fresh = await loadProject(id);
  // Une seule version gardée (les autres fichiers viennent d'être supprimés).
  fresh.denoised = [{ key: missing.key, file }];
  await saveProject(fresh);
  return { prepared: true, file };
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
    // Mêmes polices d'assets que l'aperçu (catalogue de la bibliothèque).
    assetFonts: fontsFromCatalog((await readCatalog(PUBLIC_DIR).catch(() => null))?.assets ?? []),
    // Le plan n'utilise la détection qu'en mode Automatique (choix fait dans buildEditPlan).
    faceInput: proj.faceRun ? await readFace(proj.id) : null,
  });
};

const FACE_SPEED_FILE = path.join(WORKSPACE, "visage-vitesse.json");

/** Secondes de calcul de la détection du visage par seconde de vidéo, mesurées sur ce PC (0,5 par défaut). */
export const faceSpeed = async () => {
  try {
    const r = (JSON.parse(await readFile(FACE_SPEED_FILE, "utf8")) as { ratio?: number }).ratio;
    return r && r > 0 && r < 50 ? r : 0.5;
  } catch {
    return 0.5; // pas encore de mesure
  }
};

export const runFaceDetection = async (id: string, ctx: JobContext) => {
  const tools = await checkTools();
  if (!tools.faceModel.ok) throw new UserError(tools.faceModel.message);
  const proj = await loadProject(id);
  const started = Date.now();
  ctx.progress(0, "Détection du visage…");
  const face = await detectFaces({
    input: path.join(projectPaths(id).dir, proj.sourceFile),
    info: proj.info,
    modelPath: toolPaths().faceModel,
    signal: ctx.signal,
    onProgress: (p) => ctx.progress(p, `Détection du visage : ${Math.round(p * 100)} %`),
    onLog: ctx.log,
  });
  // Annulé : l'ancien face.json et faceRun restent intacts.
  if (!face || ctx.signal.aborted) return null;
  const frames = face.samples.length;
  const found = face.samples.filter((s) => !("lost" in s)).length;
  await writeFace(id, face);
  const fresh = await loadProject(id);
  fresh.faceRun = { at: new Date().toISOString(), detector: face.detector ?? "", frames, found };
  await saveProject(fresh);
  await ctx.log(`${found} visage(s) trouvé(s) sur ${frames} image(s)`);
  const ratio = (Date.now() - started) / 1000 / Math.max(1, proj.info.durationSec);
  // Moyenne glissante, comme pour Whisper.
  if (ratio > 0 && ratio < 50) await writeJson(FACE_SPEED_FILE, { ratio: Math.round(((await faceSpeed()) * 0.5 + ratio * 0.5) * 100) / 100, updatedAt: new Date().toISOString() });
  return { frames, found };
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
 * Mesures réelles (secondes de calcul par seconde d'audio), par mode, version 2 : les valeurs de
 * l'ancien format (moyenne glissante, prises avant la fenêtre -ac et en partie pendant d'autres
 * calculs : 29,9 s/s au lieu de 2,6 mesurés au repos) sont ignorées.
 */
type SpeedFile = { version?: number; history?: Partial<Record<TranscriptionMode, number[]>> };
const readSpeeds = async (): Promise<SpeedFile> => {
  try {
    const j = JSON.parse(await readFile(SPEED_FILE, "utf8")) as SpeedFile;
    return j.version === 2 ? j : {};
  } catch {
    return {}; // pas encore de mesure
  }
};

/** Secondes de calcul Whisper par seconde d'audio, estimées pour ce mode (médiane des mesures récentes). */
export const whisperSpeed = async (mode: TranscriptionMode = "precis") => estimateWhisperSpeed((await readSpeeds()).history?.[mode], mode);

const saveWhisperSpeed = async (mode: TranscriptionMode, ratio: number) => {
  const j = await readSpeeds();
  const history = { ...j.history, [mode]: pushWhisperSpeed(j.history?.[mode], ratio) };
  await writeJson(SPEED_FILE, { version: 2, history, updatedAt: new Date().toISOString() });
};

export const runTranscription = async (id: string, ctx: JobContext, opts: { prompt?: string; mode?: TranscriptionMode; force?: boolean }) => {
  const mode: TranscriptionMode = opts.mode ?? "precis";
  const tools = await checkTools();
  if (!tools.whisper.ok) throw new UserError(tools.whisper.message);
  const proj = await loadProject(id);
  // Même choix de modèle ici (clé du cache) que dans transcribeWav : il dépend de la durée.
  const model = resolveWhisperModel(mode, proj.info.durationSec);
  if (!model) throw new UserError("Aucun modèle Whisper (ggml-*.bin) trouvé dans le dossier whisper.cpp.");
  if (!proj.info.hasAudio) throw new UserError("Pas de piste audio : rien à transcrire.");
  // Cache : même vidéo, même modèle, même mode, même langue, même amorce → on réutilise.
  const request: TranscriptionRequest = { mode, model: model.name, language: "fr", prompt: opts.prompt ?? "", sourceFile: proj.sourceFile };
  if (!opts.force && isTranscriptCacheHit(proj.transcriptRequest ?? null, request) && (await readTranscript(id))) {
    await ctx.log(`transcription réutilisée (${model.name}, mode ${mode}) : paramètres identiques, rien à recalculer`);
    return { cached: true, words: (await readTranscript(id))?.words.length ?? 0 };
  }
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
  const estimate = Math.round(proj.info.durationSec * (await whisperSpeed(mode)));
  const label = `${TRANSCRIPTION_MODES[mode].label}, ${model.name}`;
  ctx.progress(0.05, `Transcription Whisper (${label}, environ ${estimate < 120 ? `${Math.max(5, Math.round(estimate / 5) * 5)} s` : `${Math.ceil(estimate / 60)} min`} sur ce PC)…`);
  await ctx.log(`whisper : ${proj.info.durationSec.toFixed(1)} s d'audio, mode ${mode}, estimation ${estimate} s`);
  const transcript = await transcribeWav(wav, path.join(workDir, "whisper"), {
    language: "fr",
    prompt: opts.prompt,
    mode,
    audioSec: proj.info.durationSec,
    signal: ctx.signal,
    onProgress: (x) => ctx.progress(0.05 + x * 0.93, `Transcription Whisper (${label}) : ${Math.round(x * 100)} %`),
    onLog: (l) => void ctx.log(`whisper : ${l}`),
  });
  if (!transcript) return null;
  await saveWhisperSpeed(mode, (Date.now() - started) / 1000 / proj.info.durationSec);
  if (workDir !== p.work) await copyFile(path.join(workDir, "whisper.json"), path.join(p.work, "whisper.json"));
  await writeTranscript(id, transcript);
  const fresh = await loadProject(id);
  fresh.transcriptAt = new Date().toISOString();
  fresh.transcriptRequest = request;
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
  for (let i = 2; existsSync(candidate); i++) candidate = path.join(dir, `${base} (${i}).mp4`);
  return candidate;
};

const proj0NeedsDenoise = (p: ProjectFile) => p.settings.audio.denoise !== "off" && p.info.hasAudio;

export const runRender = async (id: string, mode: "apercu" | "final", ctx: JobContext) => {
  const tools = await checkTools();
  if (!tools.ffmpeg.ok) throw new UserError(tools.ffmpeg.message);
  // Étalonnage d'abord (FFmpeg, versions mises en cache), puis substitution dans le plan.
  if (gradingNeeds((await loadProject(id)).settings, { kind: "project", path: (await loadProject(id)).sourceFile }).length) {
    ctx.progress(0, "Étalonnage (LUT)…");
    if ((await prepareGrading(id, ctx)) === null) return null;
  }
  // Réduction de bruit ensuite (sur la vidéo étalonnée si besoin), puis substitution dans le plan.
  if (proj0NeedsDenoise(await loadProject(id))) {
    ctx.progress(0, "Réduction de bruit…");
    if ((await prepareDenoise(id, ctx)) === null) return null;
  }
  const proj = await loadProject(id);
  const graded = applyGrading(await planForProject(proj), proj.settings, proj.graded ?? []);
  if (graded.missing.length) throw new Error(`Étalonnage incomplet : ${graded.missing.map((m) => m.media.path).join(", ")}`);
  const denoised = applyDenoise(graded.plan, proj.settings, existingDenoised(proj));
  if (denoised.missing) throw new Error("Réduction de bruit non préparée.");
  const plan = denoised.plan;
  for (const w of plan.warnings) await ctx.log(`avertissement plan : ${w}`);
  const p = projectPaths(id);
  const outDir = mode === "apercu" ? p.renders : await resolveOutputDir(proj.settings.export.outputDir);
  const name = mode === "apercu" ? `apercu-${new Date().toISOString().replace(/[:.]/g, "-")}` : proj.settings.export.fileName;
  const output = uniqueOutput(outDir, name);
  // Le rendu brut va d'abord dans le dossier de travail ; le fichier final reçoit la version traitée.
  await mkdir(p.work, { recursive: true });
  // Rendu brut en .mov à audio PCM : l'AAC est encodé ensuite par FFmpeg (voir encodeAudioAac, retard de 43 ms évité).
  const raw = path.join(p.work, `rendu-brut-${Date.now()}.mov`);
  await ctx.log(`rendu ${mode} → ${output} (${plan.width}×${plan.height}, ${plan.durationInFrames} images)`);

  const attempt = () =>
    renderPlan({
      plan,
      projectDir: p.dir,
      output: raw,
      mode,
      exportSettings: proj.settings.export,
      audioCodec: "pcm-16",
      signal: ctx.signal,
      onProgress: (x, m) => ctx.progress(x * 0.9, m),
      onLog: ctx.log,
    });
  let result;
  try {
    result = await attempt();
  } catch (err) {
    // Erreur observée une fois sur ce PC : un fichier temporaire interne de Remotion disparaît
    // pendant le mixage audio (non reproduite au 2e essai). Une seule relance, uniquement dans ce cas.
    const msg = err instanceof Error ? err.message : String(err);
    if (ctx.signal.aborted || !/remotion-[\w-]+[\\/][\s\S]*(No such file or directory|ENOENT)/i.test(msg)) throw err;
    await ctx.log("fichier temporaire de Remotion introuvable : nouvelle tentative automatique");
    await rm(raw, { force: true });
    ctx.progress(0, "Nouvelle tentative du rendu…");
    result = await attempt();
  }
  if (!result) {
    await rm(raw, { force: true }); // annulé : pas de fichier brut abandonné
    return null;
  }

  // Le dossier de destination peut ne pas exister encore (premier aperçu d'un projet) : sans lui,
  // la copie finale échouait en ENOENT après un rendu réussi (défaut présent depuis e07ba91).
  await mkdir(outDir, { recursive: true });

  // Traitement audio final : normalisation demandée, sinon limiteur seulement si la crête dépasse.
  const a = proj.settings.audio;
  let normalized = false;
  let limited = false;
  ctx.progress(0.91, "Mesure du niveau sonore…");
  const rawLoudness = await measureLoudness(raw, ctx.signal);
  if (rawLoudness) await ctx.log(`sonie du rendu brut : ${rawLoudness.integratedLufs} LUFS, crête ${rawLoudness.truePeakDb} dBTP`);
  try {
    if (mode === "final" && a.normalize) {
      ctx.progress(0.93, "Normalisation du niveau sonore…");
      normalized = await normalizeLoudness(raw, output, a.targetLufs, a.truePeakDb, ctx.signal);
      if (!normalized) return null;
    } else if (mode === "final" && a.clipGuard && rawLoudness && rawLoudness.truePeakDb > a.truePeakDb) {
      ctx.progress(0.93, "Limiteur anti-saturation…");
      limited = await limitPeaks(raw, output, a.truePeakDb, ctx.signal);
      if (!limited) return null;
      await ctx.log(`crête ${rawLoudness.truePeakDb} dBTP > ${a.truePeakDb} dBTP : limiteur appliqué`);
    } else {
      if (!(await encodeAudioAac(raw, output, mode === "final" ? proj.settings.export.audioBitrate : "128k", ctx.signal))) return null;
    }
  } finally {
    // Fichier temporaire créé par ce rendu : supprimé aussi en cas d'échec ou d'annulation.
    await rm(raw, { force: true });
  }

  ctx.progress(0.96, "Vérification du fichier exporté…");
  const expectedDuration = plan.durationInFrames / plan.fps;
  const scale = mode === "apercu" ? proj.settings.export.previewScale : 1;
  const check = await verifyExport(output, {
    width: Math.round(plan.width * scale),
    height: Math.round(plan.height * scale),
    durationSec: expectedDuration,
    fps: plan.fps,
    expectAudio: true,
  });
  // Remotion arrondit les dimensions réduites à un nombre pair : tolérance de 1 px en aperçu.
  if (mode === "apercu") check.problems = check.problems.filter((x) => !x.startsWith("Dimensions") || Math.abs(check.width - plan.width * scale) > 2);
  const loudness = await measureLoudness(output, ctx.signal);
  if (loudness && mode === "final" && (normalized || limited) && loudness.truePeakDb > a.truePeakDb + 0.5) {
    check.problems.push(`Crête audio encore à ${loudness.truePeakDb} dBTP après traitement (objectif ${a.truePeakDb} dBTP).`);
  }
  // Contrôle qualité complémentaire (final seulement) : cadence, image noire au début, images figées, silences longs.
  // Les erreurs bloquent (check.problems) ; les avertissements sont journalisés pour un regard humain.
  if (mode === "final") {
    ctx.progress(0.98, "Contrôle qualité (image noire, silences, cadence)…");
    try {
      const qc = await qcVideo(output, { width: plan.width, height: plan.height, fps: plan.fps, durationSec: expectedDuration }, ctx.signal, { skipBase: true });
      for (const i of qc.issues) {
        await ctx.log(`contrôle qualité ${i.level} [${i.where}] : ${i.message}`);
        if (i.level === "erreur") check.problems.push(`${i.where} : ${i.message}`);
      }
    } catch (err) {
      await ctx.log(`contrôle qualité non exécuté : ${(err as Error).message}`);
    }
  }
  check.ok = check.problems.length === 0;
  for (const pb of check.problems) await ctx.log(`vérification : ${pb}`);
  if (loudness) await ctx.log(`sonie finale : ${loudness.integratedLufs} LUFS, crête ${loudness.truePeakDb} dBTP`);
  // Plan exact de cet export (SFX, scènes, zooms, timecodes) à côté du MP4 : le contrôle qualité
  // (scripts/studio-sfx-verif.ts) mesure ce qui a VRAIMENT été rendu, même si les réglages changent ensuite.
  if (mode === "final") await writeJson(`${output}.plan.json`, plan).catch((err) => ctx.log(`plan non enregistré : ${(err as Error).message}`));

  const fresh = await loadProject(id);
  fresh.renders.unshift({ id: path.basename(output), mode, file: output, createdAt: new Date().toISOString(), elapsedMs: result.elapsedMs, check, loudness, normalized, limited });
  fresh.renders = fresh.renders.slice(0, 20);
  await saveProject(fresh);
  return { file: output, check, loudness, rawLoudness, normalized, limited };
};

/** Réanalyse de la source (utilisé à l'import). */
export const analyzeSource = (file: string) => probeMedia(file);
