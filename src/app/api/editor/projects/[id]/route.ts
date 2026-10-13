import { handle, ok } from "../../../../../server/http.ts";
import { listJobs } from "../../../../../server/jobs.ts";
import { existingDenoised, faceSpeed, projectSfxLibrary, whisperSpeed } from "../../../../../server/pipeline.ts";
import { installedWhisperModels } from "../../../../../server/whisper.ts";
import { listAssets, loadProject, readFace, readSilences, readTranscript, saveProject } from "../../../../../server/projects.ts";
import { sanitizeSettings } from "../../../../../editor/validate.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** État complet du projet pour l'interface (réglages, analyses, transcription, tâches, rendus). */
export const GET = (_req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    const project = await loadProject(id);
    return ok({
      project: { ...project, denoised: existingDenoised(project) },
      silences: project.silenceRun ? await readSilences(id) : null,
      transcript: await readTranscript(id),
      assets: await listAssets(id),
      sfxLibrary: await projectSfxLibrary(id),
      jobs: listJobs(id),
      whisperSecondsPerSecond: await whisperSpeed("precis"),
      whisperSpeeds: { rapide: await whisperSpeed("rapide"), precis: await whisperSpeed("precis") },
      whisperModels: installedWhisperModels(),
      face: project.faceRun ? await readFace(id) : null,
      faceSecondsPerSecond: await faceSpeed(),
    });
  });

/** Enregistre les réglages (validés et bornés côté serveur). */
export const PATCH = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    const body = (await req.json()) as { settings?: unknown; name?: string };
    const project = await loadProject(id);
    if (body.settings !== undefined) project.settings = sanitizeSettings(body.settings);
    if (typeof body.name === "string" && body.name.trim()) project.name = body.name.trim().slice(0, 120);
    await saveProject(project);
    return ok({ settings: project.settings });
  });
