import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { prepareGrading } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Prépare les versions étalonnées (FFmpeg) pour que l'aperçu montre exactement le rendu final. */
export const POST = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    return ok(startJob(id, "etalonnage", true, (ctx) => prepareGrading(id, ctx)), 202);
  });
