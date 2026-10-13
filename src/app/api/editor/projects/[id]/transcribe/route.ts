import { handle, ok } from "../../../../../../server/http.ts";
import { startJob } from "../../../../../../server/jobs.ts";
import { runTranscription } from "../../../../../../server/pipeline.ts";
import { loadProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lance la transcription locale whisper.cpp. Corps : { prompt?, mode?: "rapide" | "precis", force? }. */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    const body = (await req.json().catch(() => ({}))) as { prompt?: string; mode?: string; force?: boolean };
    const mode = body.mode === "rapide" ? "rapide" : "precis";
    const prompt = typeof body.prompt === "string" ? body.prompt.slice(0, 300) : undefined;
    return ok(startJob(id, "transcription", true, (ctx) => runTranscription(id, ctx, { prompt, mode, force: body.force === true })), 202);
  });
