import { handle, ok } from "../../../../server/http.ts";
import { startJob } from "../../../../server/jobs.ts";
import { MOTION_JOB_OWNER, motionLog, parseMotionExportId, runMotionExport } from "../../../../server/motion-export.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lance l'export MP4 d'une composition de la Motion Library : { compositionId: "StingProduit" }. Suivi : /api/editor/jobs/[id]. */
export const POST = (req: Request) =>
  handle(async () => {
    const body = (await req.json().catch(() => ({}))) as { compositionId?: unknown };
    const id = parseMotionExportId(body.compositionId);
    return ok(startJob(MOTION_JOB_OWNER, "rendu-final", true, (ctx) => runMotionExport(id, ctx), motionLog), 202);
  });
