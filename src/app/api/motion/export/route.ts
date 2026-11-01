import { handle, ok } from "../../../../server/http.ts";
import { startJob } from "../../../../server/jobs.ts";
import { MOTION_JOB_OWNER, motionLog, parseMotionExportId, runMotionExport, runPresetExport } from "../../../../server/motion-export.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lance l'export MP4 de la Motion Library : { compositionId: "StingProduit" } (film fixe) ou { preset: MotionParams }
 * (preset paramétré, validé avant le rendu ; sonie normalisée s'il y a une musique). Suivi : /api/editor/jobs/[id].
 */
export const POST = (req: Request) =>
  handle(async () => {
    const body = (await req.json().catch(() => ({}))) as { compositionId?: unknown; preset?: unknown };
    if (body.preset !== undefined) {
      const params = body.preset;
      return ok(startJob(MOTION_JOB_OWNER, "rendu-final", true, (ctx) => runPresetExport(params, ctx), motionLog), 202);
    }
    const id = parseMotionExportId(body.compositionId);
    return ok(startJob(MOTION_JOB_OWNER, "rendu-final", true, (ctx) => runMotionExport(id, ctx), motionLog), 202);
  });
