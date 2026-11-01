import { handle, ok } from "../../../../../../../server/http.ts";
import { exiger } from "../../../../../../../missions/acces.ts";
import { decider } from "../../../../../../../missions/service.ts";
import { signalerReprise } from "../../../../../../../missions/reveil.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; validation: string }> };

/** Décision HUMAINE (clé humaine obligatoire) ; puis n8n est prévenu pour reprendre la mission (sinon, la surveillance la reprend). */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "humain");
    const { id, validation } = await params;
    const r = await decider(id, validation, await req.json().catch(() => ({})));
    return ok({ ...r, reprise: await signalerReprise(id) });
  });
