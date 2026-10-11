import { handle, ok } from "../../../../../../server/http.ts";
import { readLogTail } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Dernières lignes du journal technique du projet. */
export const GET = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    return ok(await readLogTail(id, 300));
  });
