import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { runRender } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lance un rendu : { mode: "apercu" } (rapide, réduit) ou { mode: "final" }. */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    const body = (await req.json().catch(() => ({}))) as { mode?: string };
    const mode = body.mode === "final" ? "final" : "apercu";
    return ok(startJob(id, mode === "final" ? "rendu-final" : "rendu-apercu", true, (ctx) => runRender(id, mode, ctx)), 202);
  });
