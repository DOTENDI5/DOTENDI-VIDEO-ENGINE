import { handle, ok } from "../../../../../server/http.ts";
import { cancelJob, getJob } from "../../../../../server/jobs.ts";
import { UserError } from "../../../../../server/paths.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ jobId: string }> };

export const GET = (_req: Request, { params }: Ctx) =>
  handle(async () => {
    const { jobId } = await params;
    const job = getJob(jobId);
    if (!job) throw new UserError("Tâche introuvable (le serveur a peut-être redémarré).", 404);
    return ok(job);
  });

/** Annule une tâche en attente ou en cours. */
export const DELETE = (_req: Request, { params }: Ctx) =>
  handle(async () => {
    const { jobId } = await params;
    return ok(cancelJob(jobId));
  });
