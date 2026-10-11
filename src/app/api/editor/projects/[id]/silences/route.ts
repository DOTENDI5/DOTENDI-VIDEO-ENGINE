import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { runSilenceDetection } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lance la détection des silences (FFmpeg silencedetect) avec le seuil enregistré. */
export const POST = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    return ok(startJob(id, "silences", false, (ctx) => runSilenceDetection(id, ctx)), 202);
  });
