import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { runFaceDetection } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lance la détection automatique du visage (YuNet, en local). Tâche lourde : jamais en même temps que Whisper. */
export const POST = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    return ok(startJob(id, "visage", true, (ctx) => runFaceDetection(id, ctx)), 202);
  });
