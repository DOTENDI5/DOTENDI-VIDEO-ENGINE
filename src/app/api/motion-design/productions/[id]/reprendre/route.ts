import { handle, ok } from "../../../../../../server/http.ts";
import { lancerLocalement } from "../../../../../../motion-pack/execution.ts";
import { signalerReprise } from "../../../../../../missions/reveil.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Reprise après une décision humaine : n8n s'il répond, sinon orchestration locale. */
export const POST = (_req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    const n8n = await signalerReprise(id);
    return ok({ orchestration: n8n === "envoyee" ? "n8n" : lancerLocalement(id) ? "locale" : "deja-en-cours" });
  });
