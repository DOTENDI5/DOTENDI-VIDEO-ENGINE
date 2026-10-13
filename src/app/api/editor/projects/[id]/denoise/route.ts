import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { prepareDenoise } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Prépare la version débruitée (FFmpeg) pour écouter le résultat dans l'aperçu. */
export const POST = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    return ok(startJob(id, "debruitage", false, (ctx) => prepareDenoise(id, ctx)), 202);
  });
